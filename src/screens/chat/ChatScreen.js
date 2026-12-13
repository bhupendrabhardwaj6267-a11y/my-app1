import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, useWindowDimensions, StatusBar, StyleSheet, Modal, Share, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import * as Crypto from 'expo-crypto';
import { getChats, getAllUsers } from '../../api';
import { getProfile } from '../../ProfileStore';

const STORAGE_KEY = '@myapp_chats_v1';
const ADDED_KEY = '@myapp_added_friends_v1';

// ✅ E2EE - ChatDetail wala hi same - Lock kholne ke liye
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

const makeUsername = (item) => {
  if (!item) return '';
  if (item.username) return item.username.startsWith('@') ? item.username : `@${item.username}`;
  if (item.handle) return item.handle.startsWith('@') ? item.handle : `@${item.handle}`;
  if (item.userId) return `@${String(item.userId)}`;
  return `@${String(item.name || '').toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
};
// ✅ FIX - Real naam nikalne wala helper - username se nahi, profile name se
const getRealName = (username, usersMap) => {
  const cleanName = String(username || '').replace(/@/g, '').toLowerCase();
  const u = usersMap?.[cleanName];
  if (u?.name && String(u.name).trim()) return String(u.name).trim();
  if (u?.fullName && String(u.fullName).trim()) return String(u.fullName).trim();
  return '';
};
const isUserMonetized = (u) => {
  if (!u) return false;
  if (u.isMonetized === true) return true;
  if (u.monetized === true) return true;
  if (u.monetizationStatus === 'approved') return true;
  if (u.isVerified === true) return true;
  return false;
};
const isRecentlyActive = (createdAt) => {
  if (!createdAt) return false;
  return Date.now() - Number(createdAt) < 2 * 60 * 1000;
};

export default function ChatsScreen({ navigation, route }) {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [added, setAdded] = useState({});
  const [chats, setChats] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [usersMap, setUsersMap] = useState({});
  const [loading, setLoading] = useState(true);
  const { width } = useWindowDimensions();
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#B026A0';
  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    card2: isDark ? '#1C1C1E' : '#FFFFFF',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
    sub2: isDark ? '#D0D0D0' : '#5A5A5E',
    placeholder: isDark ? '#B0B0B0' : '#8A8A8A',
  };
  const styles = makeStyles(isDark, ACCENT, C);

  const me = (() => { try { return getProfile(); } catch(e){ return {}; } })();
  const myUsername = String(me?.username || me?.handle || '').replace(/@/g, '').toLowerCase();

  const loadChats = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        const local = JSON.parse(saved);
        const unlocked = [];
        for (const c of local) {
          const other = String(c.username || c.name || '').replace(/@/g, '');
          unlocked.push({ ...c, msg: await decryptText(c.msg || '', myUsername, other) });
        }
        setChats(unlocked);
      }
      const savedAdded = await AsyncStorage.getItem(ADDED_KEY);
      if (savedAdded) setAdded(JSON.parse(savedAdded));

      if (myUsername) {
        // ✅ FIX 1 - Pehle users load karo, taaki real naam ka map ban jaye
        let localUsersMap = usersMap;
        try {
          const users = await getAllUsers();
          const map = {};
          (users || []).forEach(u => {
            const k = String(u.username || u.handle || '').replace(/@/g, '').toLowerCase();
            if (k) map[k] = u;
          });
          localUsersMap = map;
          setUsersMap(map);
          const list = (users || []).filter(u => String(u.username || '').toLowerCase() !== myUsername.toLowerCase()).slice(0, 10).map(u => ({
            id: u.id || u.username,
            name: u.name || u.username,
            username: '@' + String(u.username || '').replace(/@/g, ''),
            mutual: u.followers ? `${u.followers} followers` : 'NEXO User',
            photo: u.photo || u.avatar || null,
            isMonetized: isUserMonetized(u),
            verified: isUserMonetized(u),
          }));
          if (list.length > 0) setSuggested(list);
        } catch(e){}

        try {
          const backendChats = await getChats(myUsername);
          const list = Array.isArray(backendChats) ? backendChats : (backendChats?.chats || []);
          if (list.length > 0) {
            const decryptedList = [];
            for (const c of list) {
              const from = String(c.from || '').replace(/@/g, '').toLowerCase();
              const to = String(c.to || '').replace(/@/g, '').toLowerCase();
              const other = from === myUsername ? to : from;
              const plain = await decryptText(c.text || c.message || '', myUsername, other);
              decryptedList.push({ ...c, text: plain, message: plain });
            }

            const grouped = {};
            for (const c of decryptedList) {
              const from = String(c.from || '').replace(/@/g, '').toLowerCase();
              const to = String(c.to || '').replace(/@/g, '').toLowerCase();
              const other = from === myUsername ? to : from;
              if (!other) continue;
              const key = other;
              const createdAt = Number(c.createdAt || c.id || 0);
              if (!grouped[key] || createdAt >= Number(grouped[key].createdAt || 0)) {
                // ✅ FIX 2 - Naam ab username se nahi, usersMap ke real name se aayega
                const realName = getRealName(other, localUsersMap) || c.senderName || c.fromName || c.name || other;
                const otherUser = localUsersMap[other];
                grouped[key] = {
                  id: other,
                  userId: other,
                  username: '@' + other,
                  handle: '@' + other,
                  name: realName,
                  msg: c.text || c.message || 'Say Hi 👋',
                  time: c.time || 'Now',
                  unread: c.from !== myUsername && !c.seen ? 1 : 0,
                  verified: isUserMonetized(otherUser || c),
                  isMonetized: isUserMonetized(otherUser || c),
                  online: isRecentlyActive(createdAt),
                  lastSeen: createdAt,
                  createdAt,
                };
              } else {
                if (c.from !== myUsername && !c.seen) grouped[key].unread = (grouped[key].unread || 0) + 1;
                if (isRecentlyActive(createdAt)) grouped[key].online = true;
              }
            }
            const mapped = Object.values(grouped).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
            setChats(prev => {
              const map = {};
              for (const x of prev) {
                const k = String(x.username || x.name || '').replace(/@/g, '').toLowerCase();
                if (k) map[k] = { ...x, online: isRecentlyActive(x.lastSeen || x.createdAt) };
              }
              for (const x of mapped) {
                const k = String(x.username || '').replace(/@/g, '').toLowerCase();
                if (map[k] && map[k].msg && !String(map[k].msg).startsWith('E2EE::') && String(map[k].msg) !== 'Say Hi 👋') {
                  map[k] = { ...map[k], ...x, msg: map[k].msg, time: x.time || map[k].time };
                } else {
                  map[k] = { ...(map[k] || {}), ...x };
                }
              }
              return Object.values(map).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
            });
          }
        } catch(e){}
      }
    } catch (e) {}
    setLoading(false);
  };

  useEffect(() => { loadChats(); }, []);
  useFocusEffect(useCallback(() => { loadChats(); }, []));
  useEffect(() => { if (!loading) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(chats)).catch(() => {}); }, [chats, loading]);
  useEffect(() => { if (!loading) AsyncStorage.setItem(ADDED_KEY, JSON.stringify(added)).catch(() => {}); }, [added, loading]);

  useEffect(() => {
    const newChat = route?.params?.newChat;
    if (newChat?.name && !loading) {
      const username = makeUsername(newChat);
      const userId = newChat.userId || newChat.id || username.replace('@', '');
      const monetized = isUserMonetized(newChat);
      // ✅ FIX 3 - newChat me bhi real naam lo, username wala nahi
      const realName = getRealName(username, usersMap) || newChat.name;
      setChats(prev => {
        const exists = prev.find(c => c.name.toLowerCase() === realName.toLowerCase() || (c.username && c.username.toLowerCase() === username.toLowerCase()));
        if (exists) {
          const updated = { ...exists, name: realName, username, userId, handle: username, msg: newChat.msg || exists.msg, time: 'Now', unread: 0, createdAt: Date.now(), lastSeen: Date.now(), online: false, isMonetized: monetized, verified: monetized };
          return [updated, ...prev.filter(c => c.name.toLowerCase() !== realName.toLowerCase())];
        }
        return [{ id: userId, userId, username, handle: username, name: realName, msg: newChat.msg || 'Say Hi 👋', time: 'Now', unread: 0, verified: monetized, isMonetized: monetized, online: false, lastSeen: Date.now(), createdAt: Date.now() }, ...prev];
      });
      navigation.setParams({ newChat: undefined });
    }
  }, [route?.params?.newChat, loading]);

  const filteredChats = useMemo(() => {
    if (!search.trim()) return chats;
    return chats.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || (c.username || '').toLowerCase().includes(search.toLowerCase()) || String(c.msg || '').toLowerCase().includes(search.toLowerCase()));
  }, [search, chats]);

  const inviteFriend = async () => {
    try { await Share.share({ message: 'Hey! Join me on this app - best chatting app 🔥 https://yourapp.link/invite' }); } catch (e) {}
  };

  const openChat = (item) => {
    setChats(prev => prev.map(c => c.id === item.id ? { ...c, unread: 0 } : c));
    const username = makeUsername(item);
    const userId = item.userId || item.id || username.replace('@', '');
    const sharedVideo = route?.params?.sharedVideo || route?.params?.sharedPost || route?.params?.sendVideo || null;
    navigation.navigate('ChatDetail', {
      name: item.name,
      username: username,
      toUsername: username,
      userId: userId,
      handle: username,
      phone: item.phone,
      isMonetized: isUserMonetized(item),
      monetized: isUserMonetized(item),
      isVerified: isUserMonetized(item),
      lastSeen: item.lastSeen || item.createdAt || null,
      online: !!item.online,
      ...(sharedVideo ? { sharedVideo } : {}),
    });
  };

  const startChatWith = (itemOrName) => {
    const item = typeof itemOrName === 'string' ? { name: itemOrName } : itemOrName;
    const username = makeUsername(item);
    const userId = item.userId || item.id || username.replace('@', '');
    const sharedVideo = route?.params?.sharedVideo || route?.params?.sharedPost || route?.params?.sendVideo || null;
    const monetized = isUserMonetized(item);
    const realName = getRealName(username, usersMap) || item.name;
    setChats(prev => {
      if (prev.find(c => c.name === realName || (c.username && c.username.toLowerCase() === username.toLowerCase()))) return prev;
      return [{ id: userId, userId, username, handle: username, name: realName, msg: 'Say Hi 👋', time: 'Now', unread: 0, verified: monetized, isMonetized: monetized, online: false, lastSeen: Date.now(), createdAt: Date.now() }, ...prev];
    });
    navigation.navigate('ChatDetail', {
      name: realName,
      username: username,
      toUsername: username,
      userId: userId,
      handle: username,
      isMonetized: monetized,
      monetized: monetized,
      isVerified: monetized,
      lastSeen: Date.now(),
      online: false,
      ...(sharedVideo ? { sharedVideo } : {}),
    });
  };

  const deleteChat = (id, name) => {
    Alert.alert('Delete Chat', `${name} ki chat delete kare?`, [
      { text: 'Cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => setChats(prev => prev.filter(c => c.id !== id)) }
    ]);
  };

  const renderSuggested = ({ item }) => {
    const isAdded = added[item.id];
    return (
      <View style={[styles.suggestCard, { backgroundColor: C.card }]}>
        <TouchableOpacity activeOpacity={0.8} onPress={() => startChatWith(item)} style={{ alignItems: 'center' }}>
          <View style={styles.suggestAvatar}><Ionicons name="person" size={24} color="#8A8A8A" /></View>
          <Text style={[styles.suggestName, { color: C.text }]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.suggestMutual, { color: C.sub }]}>{item.username || item.mutual}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.addBtn, { backgroundColor: ACCENT }, isAdded && styles.addedBtn]} onPress={() => setAdded(p => ({ ...p, [item.id]: !p[item.id] }))}>
          <Text style={styles.addBtnText}>{isAdded ? 'Added ✓' : '+ Add Friend'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.msgBtn} onPress={() => startChatWith(item)}><Text style={[styles.msgBtnText, { color: ACCENT }]}>Message →</Text></TouchableOpacity>
      </View>
    );
  };

  const renderChat = ({ item }) => {
    const showOnline = !!item.online && isRecentlyActive(item.lastSeen || item.createdAt);
    const displayMsg = String(item.msg || '').startsWith('E2EE::') ? '🔒 Encrypted message' : item.msg;
    return (
    <TouchableOpacity style={styles.chatRow} activeOpacity={0.7} onPress={() => openChat(item)} onLongPress={() => deleteChat(item.id, item.name)}>
      <View style={styles.avatarWrap}>
        <View style={styles.avatar}><Ionicons name="person" size={26} color="#8A8A8A" /></View>
        {showOnline && <View style={[styles.onlineDot, { borderColor: C.bg }]} />}
      </View>
      <View style={styles.chatTextWrap}>
        <View style={styles.chatTop}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <Text numberOfLines={1} style={[styles.chatName, { color: C.text }]}>{item.name}</Text>
            {isUserMonetized(item) && <MaterialIcons name="verified" size={16} color="#1D9BF0" style={{ marginLeft: 4 }} />}
          </View>
          <Text style={[styles.chatTime, { color: C.sub }]}>{item.time}</Text>
        </View>
        <View style={styles.chatBottom}>
          <Text numberOfLines={1} style={[styles.chatMsg, { color: C.sub2, fontWeight: item.unread > 0 ? '700' : '400' }]}>{displayMsg}</Text>
          {item.unread > 0 && (<View style={[styles.badge, { backgroundColor: ACCENT }]}><Text style={styles.badgeText}>{item.unread}</Text></View>)}
        </View>
      </View>
    </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyBox}>
      <View style={[styles.emptyCircle, { backgroundColor: C.card }]}><Ionicons name="chatbubbles-outline" size={48} color={ACCENT} /></View>
      <Text style={[styles.emptyTitle, { color: C.text }]}>No chats yet</Text>
      <Text style={[styles.emptySub, { color: C.sub }]}>Kisi dost ko message karo,{'\n'}yaha pe sabse upar dikhega.</Text>
      <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: ACCENT }]} onPress={() => navigation.navigate('NewChat')}><Text style={styles.emptyBtnText}>+ Start Chatting</Text></TouchableOpacity>
      <TouchableOpacity style={[styles.emptyBtn2, { backgroundColor: C.card }]} onPress={inviteFriend}><Text style={[styles.emptyBtn2Text, { color: C.text }]}>Invite Friends</Text></TouchableOpacity>
    </View>
  );

  if (loading) return <SafeAreaView style={[styles.safe, { backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: C.sub }}>Loading chats...</Text></SafeAreaView>;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={C.bg} />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: C.text }]}>Chats</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: C.card }]} onPress={() => setShowAdd(true)}><Ionicons name="person-add" size={21} color={C.text} /></TouchableOpacity>
            <TouchableOpacity style={[styles.iconBtn, { backgroundColor: C.card }]} onPress={() => navigation.navigate('NewChat')}><Feather name="edit-3" size={20} color={C.text} /></TouchableOpacity>
          </View>
        </View>
        <TouchableOpacity activeOpacity={0.8} style={styles.searchWrap} onPress={() => navigation.navigate('ChatSearch')}>
          <View style={[styles.searchBox, { backgroundColor: C.card }]}>
            <Ionicons name="search" size={19} color={C.placeholder} />
            <Text style={[styles.searchPlaceholder, { color: C.placeholder }]}>Search messages, friends</Text>
            <Ionicons name="qr-code-outline" size={20} color={C.placeholder} />
          </View>
        </TouchableOpacity>
        <FlatList
          data={filteredChats}
          ListHeaderComponent={
            <>
              <View style={[styles.inviteCard, { backgroundColor: isDark ? '#1A0F1F' : '#F3EFFC', borderColor: ACCENT }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inviteTitle, { color: C.text }]}>Invite Friends & Earn</Text>
                  <Text style={[styles.inviteSub, { color: C.sub }]}>Har friend pe 50 Coins + 7 Days Premium FREE</Text>
                </View>
                <TouchableOpacity style={[styles.inviteBtn, { backgroundColor: ACCENT }]} onPress={inviteFriend}><Text style={styles.inviteBtnText}>Invite</Text></TouchableOpacity>
              </View>
              <TouchableOpacity style={[styles.premiumCard, { backgroundColor: C.card }]} activeOpacity={0.9}>
                <Ionicons name="diamond" size={22} color="#FFD700" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.premiumTitle, { color: C.text }]}>Go Premium - ₹99/mo</Text>
                  <Text style={[styles.premiumSub, { color: C.sub }]}>No Ads • Blue Tick • HD Video • Extra Features</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={C.text} />
              </TouchableOpacity>
              <View style={styles.sectionHead}>
                <Text style={[styles.sectionTitle, { color: C.text }]}>People You May Know</Text>
                <Text style={[styles.seeAll, { color: ACCENT }]}>See All</Text>
              </View>
              <FlatList data={suggested} renderItem={renderSuggested} keyExtractor={(i, index) => String(i.id || i.username || '') + '-' + index} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 10 }} />
              <Text style={[styles.sectionTitle, { paddingHorizontal: 16, marginTop: 8, color: C.text }]}>Recent Chats</Text>
              {filteredChats.length === 0 && !search.trim() && renderEmpty()}
              {filteredChats.length === 0 && search.trim() !== '' && (<View style={styles.emptyBox}><Text style={[styles.emptyTitle, { color: C.text }]}>No results</Text><Text style={[styles.emptySub, { color: C.sub }]}>"{search}" se koi chat nahi mili</Text></View>)}
            </>
          }
          renderItem={renderChat}
          keyExtractor={(item, index) => String(item.id || item.username || '') + '-' + index}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
        <Modal visible={showAdd} transparent animationType="slide">
          <View style={styles.modalBg}>
            <View style={[styles.modalBox, { backgroundColor: C.card2 }]}>
              <View style={styles.modalHandle} />
              <Text style={[styles.modalTitle, { color: C.text }]}>Add New Friend</Text>
              <Text style={[styles.modalSub, { color: C.sub }]}>Apne dost ko kaise jodna chahte ho?</Text>
              <TouchableOpacity style={[styles.modalOption, { backgroundColor: C.card }]} onPress={() => { setShowAdd(false); navigation.navigate('NewChat'); }}>
                <Ionicons name="call" size={22} color={C.text} />
                <View style={{ flex: 1, marginLeft: 12 }}><Text style={[styles.optTitle, { color: C.text }]}>From Contacts</Text><Text style={[styles.optSub, { color: C.sub }]}>Phone contacts se dhoondho</Text></View>
                <Ionicons name="chevron-forward" size={18} color="#888" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalOption, { backgroundColor: C.card }]} onPress={() => { setShowAdd(false); navigation.navigate('NewChat'); }}>
                <Ionicons name="at" size={22} color={C.text} />
                <View style={{ flex: 1, marginLeft: 12 }}><Text style={[styles.optTitle, { color: C.text }]}>By Username</Text><Text style={[styles.optSub, { color: C.sub }]}>WhatsApp / Instagram pe bhejo</Text></View>
                <Ionicons name="chevron-forward" size={18} color="#888" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalOption, { backgroundColor: C.card }]} onPress={() => { setShowAdd(false); inviteFriend(); }}>
                <Ionicons name="share-social" size={22} color={C.text} />
                <View style={{ flex: 1, marginLeft: 12 }}><Text style={[styles.optTitle, { color: C.text }]}>Invite Link</Text><Text style={[styles.optSub, { color: C.sub }]}>WhatsApp / Instagram pe bhejo</Text></View>
                <Ionicons name="chevron-forward" size={18} color="#888" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalOption, { backgroundColor: C.card }]} onPress={() => { setShowAdd(false); Alert.alert('QR', 'QR Scan karo'); }}>
                <Ionicons name="qr-code" size={22} color={C.text} />
                <View style={{ flex: 1, marginLeft: 12 }}><Text style={[styles.optTitle, { color: C.text }]}>Scan QR Code</Text><Text style={[styles.optSub, { color: C.sub }]}>Samne wale ka QR scan karo</Text></View>
                <Ionicons name="chevron-forward" size={18} color="#888" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.closeBtn, { backgroundColor: C.card }]} onPress={() => setShowAdd(false)}><Text style={[styles.closeText, { color: C.text }]}>Close</Text></TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, ACCENT, C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 720 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 14 },
  title: { color: C.text, fontSize: 30, fontWeight: '800' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  searchWrap: { paddingHorizontal: 16, marginBottom: 14 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 12, height: 48, gap: 8 },
  searchPlaceholder: { flex: 1, color: C.placeholder, fontSize: 15 },
  inviteCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? '#1A0F1F' : '#F3EFFC', borderWidth: 1, borderColor: ACCENT, marginHorizontal: 16, borderRadius: 16, padding: 14, marginBottom: 10 },
  inviteTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  inviteSub: { color: C.sub, fontSize: 12, marginTop: 3 },
  inviteBtn: { backgroundColor: ACCENT, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 20 },
  inviteBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  premiumCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, marginHorizontal: 16, borderRadius: 16, padding: 14, marginBottom: 16 },
  premiumTitle: { color: C.text, fontSize: 15, fontWeight: '700' },
  premiumSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 10 },
  sectionTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  seeAll: { color: ACCENT, fontSize: 13, fontWeight: '600' },
  suggestCard: { width: 140, backgroundColor: C.card, borderRadius: 16, padding: 12, marginRight: 10, alignItems: 'center' },
  suggestAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#D9D9D9', alignItems: 'center', justifyContent: 'center' },
  suggestName: { color: C.text, fontSize: 14, fontWeight: '600', marginTop: 8 },
  suggestMutual: { color: C.sub, fontSize: 11, marginTop: 2 },
  addBtn: { backgroundColor: ACCENT, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginTop: 10 },
  addedBtn: { backgroundColor: '#2E2E2E' },
  addBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  msgBtn: { marginTop: 8 },
  msgBtnText: { fontSize: 12, fontWeight: '700' },
  chatRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13 },
  avatarWrap: { position: 'relative' },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#D9D9D9', alignItems: 'center', justifyContent: 'center' },
  onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 13, height: 13, borderRadius: 7, backgroundColor: '#34C759', borderWidth: 2, borderColor: C.bg },
  chatTextWrap: { flex: 1, marginLeft: 14 },
  chatTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chatName: { color: C.text, fontSize: 17, fontWeight: '700' },
  chatTime: { color: C.sub, fontSize: 12, marginLeft: 8 },
  chatBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  chatMsg: { color: C.sub2, fontSize: 14, flex: 1 },
  badge: { backgroundColor: ACCENT, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 30, paddingHorizontal: 20 },
  emptyCircle: { width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 19, fontWeight: '800', marginTop: 14 },
  emptySub: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 18 },
  emptyBtn: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 25, marginTop: 16 },
  emptyBtnText: { color: '#fff', fontWeight: '800' },
  emptyBtn2: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 25, marginTop: 10 },
  emptyBtn2Text: { fontWeight: '700' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: C.card2, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 30 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#444', alignSelf: 'center', marginBottom: 16 },
  modalTitle: { color: C.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  modalSub: { color: C.sub, fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 18 },
  modalOption: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 10 },
  optTitle: { color: C.text, fontSize: 15, fontWeight: '600' },
  optSub: { color: C.sub, fontSize: 12 },
  closeBtn: { backgroundColor: C.card, borderRadius: 12, padding: 13, alignItems: 'center', marginTop: 6 },
  closeText: { color: C.text, fontWeight: '700' },
});