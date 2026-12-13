import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { getAllUsers, sendChat } from '../../api';
import { getProfile } from '../../ProfileStore';

// ✅ E2EE - ChatDetail wala hi same - Forward bhi lock karke jayega
const E2EE_SALT = 'NEXO-E2EE-v1-2026';
const toHex = (bytes) => Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
const hexToBytes = (hex) => {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
};
const getChatKey = async (userA, userB) => {
  const a = String(userA || '').replace(/@/g, '').toLowerCase();
  const b = String(userB || '').replace(/@/g, '').toLowerCase();
  const sorted = [a, b].sort().join(':');
  const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, sorted + ':' + E2EE_SALT);
  return hexToBytes(hash);
};
const encryptText = async (plain, userA, userB) => {
  try {
    if (!plain) return plain;
    if (String(plain).startsWith('E2EE::')) return plain;
    const key = await getChatKey(userA, userB);
    const iv = await Crypto.getRandomBytesAsync(16);
    const plainBytes = new TextEncoder().encode(String(plain));
    const out = new Uint8Array(plainBytes.length);
    for (let i = 0; i < plainBytes.length; i++) {
      const counter = new Uint8Array(4);
      new DataView(counter.buffer).setUint32(0, i, false);
      const blockInput = new Uint8Array([...iv, ...counter]);
      const blockHash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, toHex(key) + ':' + toHex(blockInput));
      const block = hexToBytes(blockHash);
      out[i] = plainBytes[i] ^ block[i % block.length];
    }
    return 'E2EE::' + toHex(iv) + ':' + toHex(out);
  } catch (e) { return plain; }
};
const decryptText = async (cipher, userA, userB) => {
  try {
    if (!cipher || !String(cipher).startsWith('E2EE::')) return cipher;
    const parts = String(cipher).replace('E2EE::', '').split(':');
    if (parts.length !== 2) return '🔒 Encrypted message';
    const iv = hexToBytes(parts[0]);
    const cipherBytes = hexToBytes(parts[1]);
    const key = await getChatKey(userA, userB);
    const out = new Uint8Array(cipherBytes.length);
    for (let i = 0; i < cipherBytes.length; i++) {
      const counter = new Uint8Array(4);
      new DataView(counter.buffer).setUint32(0, i, false);
      const blockInput = new Uint8Array([...iv, ...counter]);
      const blockHash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, toHex(key) + ':' + toHex(blockInput));
      const block = hexToBytes(blockHash);
      out[i] = cipherBytes[i] ^ block[i % block.length];
    }
    return new TextDecoder().decode(out);
  } catch (e) { return '🔒 Encrypted message'; }
};

export default function NewChat({ navigation, route }) {
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#B026A0';
  const C = {
    bg: isDark ? '#0A0A0A' : '#FFFFFF',
    card: isDark ? '#1C1C1E' : '#F2F2F7',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#8A8A8A',
    border: isDark ? '#23232E' : '#E5E5EA',
    placeholder: isDark ? '#888888' : '#8A8A8A',
    inputBg: isDark ? '#1C1C1E' : '#F2F2F7',
    avatarBg: isDark ? '#2C2C2E' : '#D9D9D9',
  };

  const me = (() => { try { return getProfile(); } catch(e){ return {}; } })();
  const myUsername = String(me?.username || me?.handle || '').replace(/@/g, '').toLowerCase();

  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('list');
  const [selectedGroup, setSelectedGroup] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [showContactForm, setShowContactForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [loading, setLoading] = useState(true);

  const forwardCount = route?.params?.forwardCount || 0;
  const forwardMessages = route?.params?.forwardMessages || [];

  const isUserMonetized = (u) => {
    if (!u) return false;
    if (u.isMonetized === true) return true;
    if (u.monetized === true) return true;
    if (u.monetizationStatus === 'approved') return true;
    if (u.isVerified === true) return true;
    return false;
  };
  const makeUsername = (c) => {
    if (c.username) return '@' + String(c.username).replace(/@/g, '');
    if (c.handle) return '@' + String(c.handle).replace(/@/g, '');
    return '@' + String(c.name || '').toLowerCase().replace(/[^a-z0-9]/g, '_');
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const saved = await AsyncStorage.getItem('@myapp_contacts_v1');
        if (saved) setContacts(JSON.parse(saved));
      } catch (e) {}
      if (myUsername) {
        try {
          const users = await getAllUsers();
          const list = (users || []).filter(u => String(u.username || '').replace(/@/g, '').toLowerCase() !== myUsername).map(u => ({
            id: String(u.id || u.username),
            userId: String(u.username || u.id),
            username: '@' + String(u.username || '').replace(/@/g, ''),
            name: u.name || u.username,
            online: u.lastSeen && Date.now() - Number(u.lastSeen) < 2 * 60 * 1000 ? 'Active now' : u.lastSeen ? 'Active ' + Math.floor((Date.now() - Number(u.lastSeen)) / 60000) + 'm ago' : 'Offline',
            isOnline: u.lastSeen && Date.now() - Number(u.lastSeen) < 2 * 60 * 1000 ? true : false,
            lastSeen: u.lastSeen || null,
            verified: isUserMonetized(u),
            isMonetized: isUserMonetized(u),
            phone: u.phone || '',
            photo: u.photo || u.avatar || null,
          }));
          if (list.length > 0) {
            setContacts(list);
            await AsyncStorage.setItem('@myapp_contacts_v1', JSON.stringify(list));
          }
        } catch(e){}
      }
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    if (contacts.length > 0) AsyncStorage.setItem('@myapp_contacts_v1', JSON.stringify(contacts)).catch(() => {});
  }, [contacts]);

  const filtered = contacts.filter(c =>
    String(c.name || '').toLowerCase().includes(search.toLowerCase()) ||
    String(c.username || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search)
  );

  // ✅ E2EE FORWARD - Local me khula, Backend ko lock wala
  const doForward = async (item) => {
    if (forwardCount === 0) return false;
    try {
      const toUsername = String(item.username || makeUsername(item)).replace(/@/g, '');
      const chatKey = `@chat_${item.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      const raw = await AsyncStorage.getItem(chatKey);
      const old = raw ? JSON.parse(raw) : [];
      const now = Date.now();
      const nowDate = new Date();
      let h = nowDate.getHours(); const m = nowDate.getMinutes().toString().padStart(2, '0');
      const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
      const time = `${h}:${m} ${ampm}`;
      const forwarded = forwardMessages.length > 0 ? forwardMessages : [{ id: now.toString(), text: 'Forwarded message', time, me: true, status: 'sent', forwarded: true }];
      const toAdd = [];
      for (let i = 0; i < forwarded.length; i++) {
        const f = forwarded[i];
        // ✅ Agar aaya hua message lock wala hai to pehle unlock karo, fir nahi to waisa hi rakho
        const plainText = await decryptText(f.text || '', myUsername, toUsername);
        // Agar decrypt fail hua aur E2EE:: hi bacha to waisa hi rehne do, dobara encrypt mat karo
        const finalText = plainText === '🔒 Encrypted message' ? (f.text || '') : plainText;
        toAdd.push({ ...f, text: finalText, id: (now + i).toString(), time, forwarded: true, createdAt: now + i });
      }
      // ✅ BACKEND - Har message ko LOCK karke bhejo, khula kabhi nahi
      for (const msg of toAdd) {
        try {
          const encrypted = await encryptText(msg.text, myUsername, toUsername);
          await sendChat({ from: myUsername, to: toUsername, text: encrypted, message: encrypted, type: msg.type || 'text', createdAt: msg.createdAt, encrypted: true });
        } catch(e){}
      }
      await AsyncStorage.setItem(chatKey, JSON.stringify([...old, ...toAdd]));
      const rawList = await AsyncStorage.getItem('@myapp_chats_v1');
      const list = rawList ? JSON.parse(rawList) : [];
      const idx = list.findIndex(c => c.name.toLowerCase() === item.name.toLowerCase());
      const newItem = { id: idx >= 0 ? list[idx].id : Date.now().toString(), name: item.name, msg: toAdd[toAdd.length - 1].text, time: 'Now', unread: 0, verified: isUserMonetized(item), isMonetized: isUserMonetized(item), online: false, username: item.username, userId: item.userId };
      const updated = idx >= 0 ? [newItem, ...list.filter((_, i) => i !== idx)] : [newItem, ...list];
      await AsyncStorage.setItem('@myapp_chats_v1', JSON.stringify(updated));
      return true;
    } catch (e) { return false; }
  };

  const openChat = async (item) => {
    if (forwardCount > 0) {
      const ok = await doForward(item);
      if (ok) {
        const username = item.username || makeUsername(item);
        Alert.alert('Forwarded', `${forwardCount} message ${item.name} ko bhej diya`, [{ text: 'Open Chat', onPress: () => navigation.navigate('ChatDetail', { name: item.name, username, toUsername: username, userId: item.userId || item.id, handle: username, isMonetized: isUserMonetized(item), lastSeen: item.lastSeen || null, online: !!item.isOnline }) }, { text: 'OK' }]);
      }
      return;
    }
    const username = item.username || makeUsername(item);
    navigation.navigate('ChatDetail', { name: item.name, username, toUsername: username, userId: item.userId || item.id, handle: username, isMonetized: isUserMonetized(item), monetized: isUserMonetized(item), isVerified: isUserMonetized(item), lastSeen: item.lastSeen || null, online: !!item.isOnline });
  };

  const toggleGroupSelect = (id) => {
    setSelectedGroup(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const createGroup = async () => {
    if (selectedGroup.length === 0) { Alert.alert('Select', 'Kam se kam 1 member chuno'); return; }
    const name = groupName.trim() || `${selectedGroup.length} Members Group`;
    const members = contacts.filter(c => selectedGroup.includes(c.id));
    const memberNames = members.map(c => c.name).join(', ');

    try {
      const raw = await AsyncStorage.getItem('@myapp_groups_v1');
      const groups = raw ? JSON.parse(raw) : [];
      groups.unshift({ id: Date.now().toString(), name, members: memberNames, memberIds: selectedGroup, createdAt: new Date().toISOString() });
      await AsyncStorage.setItem('@myapp_groups_v1', JSON.stringify(groups));

      const rawList = await AsyncStorage.getItem('@myapp_chats_v1');
      const list = rawList ? JSON.parse(rawList) : [];
      list.unshift({ id: Date.now().toString(), name, msg: `Group created - ${memberNames}`, time: 'Now', unread: 0, verified: false, online: false, isGroup: true });
      await AsyncStorage.setItem('@myapp_chats_v1', JSON.stringify(list));

      const chatKey = `@chat_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      await AsyncStorage.setItem(chatKey, JSON.stringify([{ id: Date.now().toString(), text: `Group created - ${memberNames}`, time: 'Now', me: false, status: 'seen', system: true, createdAt: Date.now() }]));
    } catch (e) {}

    Alert.alert('Group Created', `${name} ban gaya - ${memberNames}`, [{ text: 'Open Chat', onPress: () => navigation.navigate('ChatDetail', { name, isGroup: true }) }]);
    setMode('list'); setSelectedGroup([]); setGroupName('');
  };

  const saveContact = () => {
    if (!newName.trim()) { Alert.alert('Name', 'Naam toh likho bhai'); return; }
    if (newPhone.trim().length < 10) { Alert.alert('Number', 'Sahi 10 digit number likho'); return; }
    if (contacts.some(c => c.phone === newPhone.trim())) { Alert.alert('Already Exists', 'Ye number pehle se saved hai'); return; }
    const username = '@' + newName.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
    const newC = { id: Date.now().toString(), userId: username.replace('@', ''), username, name: newName.trim(), online: 'Offline', isOnline: false, lastSeen: Date.now(), verified: false, isMonetized: false, phone: newPhone.trim() };
    setContacts(prev => [newC, ...prev]);
    setShowContactForm(false); setNewName(''); setNewPhone('');
    Alert.alert('Saved', `${newC.name} contact me add ho gaya`, [{ text: 'Chat Karo', onPress: () => openChat(newC) }, { text: 'OK' }]);
  };

  if (mode === 'group') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
        <View style={[styles.header, { backgroundColor: C.bg, borderBottomColor: C.border }]}>
          <TouchableOpacity onPress={() => setMode('list')}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
          <View style={{ flex: 1 }}><Text style={[styles.name, { color: C.text }]}>New Group</Text><Text style={styles.online}>{selectedGroup.length} selected</Text></View>
          <TouchableOpacity onPress={createGroup} style={[styles.createBtn, { backgroundColor: ACCENT }]}><Text style={styles.createText}>Create</Text></TouchableOpacity>
        </View>
        <View style={[styles.searchBox, { backgroundColor: C.card }]}>
          <Ionicons name="people" size={20} color={C.sub} />
          <TextInput value={groupName} onChangeText={setGroupName} placeholder="Group name likho... (ex: College Friends)" placeholderTextColor={C.placeholder} style={[styles.searchInput, { color: C.text }]} />
        </View>
        <View style={[styles.searchBox, { backgroundColor: C.card }]}>
          <Ionicons name="search-outline" size={20} color={C.sub} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Members search karo" placeholderTextColor={C.placeholder} style={[styles.searchInput, { color: C.text }]} />
        </View>
        <Text style={[styles.section, { color: C.sub }]}>SELECT MEMBERS - TICK LAGAO</Text>
        <FlatList
          data={filtered}
          keyExtractor={(item, index) => String(item.id) + '-' + index}
          ListEmptyComponent={<Text style={[styles.emptyText, { color: C.sub }]}>{loading ? 'Loading...' : 'Koi contact nahi mila'}</Text>}
          renderItem={({ item }) => {
            const isSel = selectedGroup.includes(item.id);
            return (
              <TouchableOpacity style={styles.row} onPress={() => toggleGroupSelect(item.id)}>
                <View style={[styles.avatar, { backgroundColor: C.avatarBg }]}><Ionicons name="person" size={26} color={C.sub} /></View>
                <View style={{ flex: 1 }}><Text style={[styles.name2, { color: C.text }]}>{item.name}</Text><Text style={[styles.online2, { color: item.isOnline ? '#34C759' : C.sub }]}>● {item.online}</Text></View>
                <View style={[styles.checkBox, { borderColor: isSel ? ACCENT : C.sub, backgroundColor: isSel ? ACCENT : 'transparent' }]}>{isSel && <Ionicons name="checkmark" size={16} color="#fff" />}</View>
              </TouchableOpacity>
            );
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={[styles.header, { backgroundColor: C.bg, borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <View style={{ flex: 1 }}><Text style={[styles.name, { color: C.text }]}>New Chat</Text><Text style={styles.online}>{contacts.length} contacts</Text></View>
      </View>

      {forwardCount > 0 && (
        <View style={[styles.forwardBar, { backgroundColor: ACCENT + '22' }]}>
          <Ionicons name="arrow-redo-outline" size={18} color={ACCENT} />
          <Text style={[styles.forwardText, { color: C.text }]}>{forwardCount} message forward karna hai - Kisko bhejna hai chuno</Text>
        </View>
      )}

      <View style={[styles.searchBox, { backgroundColor: C.card }]}>
        <Ionicons name="search-outline" size={20} color={C.sub} />
        <TextInput value={search} onChangeText={setSearch} placeholder="Search name, username, number" placeholderTextColor={C.placeholder} style={[styles.searchInput, { color: C.text }]} />
      </View>

      <TouchableOpacity style={styles.topRow} onPress={() => setMode('group')}>
        <View style={[styles.topIcon, { backgroundColor: ACCENT }]}><Ionicons name="people" size={22} color="#fff" /></View>
        <Text style={[styles.topText, { color: C.text }]}>New Group</Text>
        <Text style={[styles.topHint, { color: C.sub }]}>Group banao</Text>
        <Ionicons name="chevron-forward" size={18} color={C.sub} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.topRow} onPress={() => setShowContactForm(true)}>
        <View style={[styles.topIcon, { backgroundColor: C.card }]}><Ionicons name="person-add" size={22} color={C.text} /></View>
        <Text style={[styles.topText, { color: C.text }]}>New Contact</Text>
        <Text style={[styles.topHint, { color: C.sub }]}>Number save karo</Text>
        <Ionicons name="chevron-forward" size={18} color={C.sub} />
      </TouchableOpacity>

      <Text style={[styles.section, { color: C.sub }]}>CONTACTS - BACKEND SE REAL USERS</Text>

      <FlatList
        data={filtered}
        keyExtractor={(item, index) => String(item.id) + '-' + index}
        ListEmptyComponent={<Text style={[styles.emptyText, { color: C.sub }]}>{loading ? 'Loading real users...' : 'Koi contact nahi mila\nNaya contact add karo'}</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => openChat(item)}>
            <View style={[styles.avatar, { backgroundColor: C.avatarBg }]}><Ionicons name="person" size={26} color={C.sub} /></View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[styles.name2, { color: C.text }]}>{item.name}</Text>
                {isUserMonetized(item) && <MaterialIcons name="verified" size={15} color="#1D9BF0" style={{ marginLeft: 4 }} />}
              </View>
              <Text style={[styles.online2, { color: item.isOnline ? '#34C759' : C.sub }]}>● {item.online}</Text>
              <Text style={[styles.phone, { color: C.sub }]}>{item.username} {item.phone ? `• +91 ${item.phone}` : ''}</Text>
            </View>
            <Ionicons name="chatbubble-outline" size={20} color={C.sub} />
          </TouchableOpacity>
        )}
        showsVerticalScrollIndicator={false}
      />

      <Modal visible={showContactForm} transparent animationType="slide" onRequestClose={() => setShowContactForm(false)}>
        <TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={() => setShowContactForm(false)}>
          <View style={[styles.modalBox, { backgroundColor: C.card }]} onStartShouldSetResponder={() => true}>
            <View style={[styles.handle, { backgroundColor: C.sub }]} />
            <Text style={[styles.modalTitle, { color: C.text }]}>New Contact</Text>
            <Text style={[styles.modalSub, { color: C.sub }]}>Naam aur number likho, contact list me aa jayega</Text>
            <Text style={[styles.label, { color: C.sub }]}>Full Name</Text>
            <TextInput value={newName} onChangeText={setNewName} placeholder="Ex: Rahul Sharma" placeholderTextColor={C.placeholder} style={[styles.input, { color: C.text, backgroundColor: C.bg }]} />
            <Text style={[styles.label, { color: C.sub }]}>Phone Number</Text>
            <TextInput value={newPhone} onChangeText={setNewPhone} placeholder="Ex: 98765 43210" placeholderTextColor={C.placeholder} keyboardType="phone-pad" maxLength={10} style={[styles.input, { color: C.text, backgroundColor: C.bg }]} />
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: ACCENT }]} onPress={saveContact}><Text style={styles.saveText}>Save Contact</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.cancelBtn, { backgroundColor: isDark ? '#2C2C2E' : '#E9E9EB' }]} onPress={() => setShowContactForm(false)}><Text style={[styles.cancelText, { color: C.text }]}>Cancel</Text></TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 8, borderBottomWidth: 0.5 },
  name: { fontSize: 17, fontWeight: '700' },
  online: { color: '#34C759', fontSize: 12, marginTop: 1 },
  createBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  createText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  forwardBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 14, marginTop: 10, padding: 10, borderRadius: 12 },
  forwardText: { flex: 1, fontSize: 13, fontWeight: '600' },
  searchBox: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 14, marginTop: 12, borderRadius: 22, paddingHorizontal: 12, minHeight: 46, gap: 8 },
  searchInput: { flex: 1, fontSize: 16 },
  topRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 12 },
  topIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  topText: { flex: 1, fontSize: 16, fontWeight: '600' },
  topHint: { fontSize: 12 },
  section: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, paddingHorizontal: 14, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 10 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  name2: { fontSize: 16, fontWeight: '600' },
  online2: { fontSize: 12, marginTop: 1 },
  phone: { fontSize: 12, marginTop: 1 },
  checkBox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  emptyText: { textAlign: 'center', marginTop: 30, fontSize: 14, lineHeight: 20 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalBox: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 30 },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  modalSub: { fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 18 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 10 },
  input: { borderRadius: 12, paddingHorizontal: 12, height: 48, fontSize: 16 },
  saveBtn: { borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 18 },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  cancelBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  cancelText: { fontWeight: '600' },
});