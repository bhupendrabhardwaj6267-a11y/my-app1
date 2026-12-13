import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import * as Crypto from 'expo-crypto';
import { getChats, getAllUsers } from '../../api';
import { getProfile } from '../../ProfileStore';

// ✅ E2EE - ChatDetail wala hi same function - Lock kholne ke liye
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

export default function ChatSearch({ navigation }) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('All');
  const [recent, setRecent] = useState([]);
  const [allChats, setAllChats] = useState([]);
  const [backendMessages, setBackendMessages] = useState([]);

  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#B026A0';
  const C = {
    bg: isDark ? '#000000' : '#FFFFFF',
    card: isDark ? '#1C1C1E' : '#F2F2F7',
    card2: isDark ? '#2C2C2E' : '#E9E9EB',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#AAAAAA' : '#6A6A6A',
    placeholder: isDark ? '#B0B0B0' : '#8A8A8A',
    border: isDark ? '#23232E' : '#E5E5EA',
  };

  const me = (() => { try { return getProfile(); } catch(e){ return {}; } })();
  const myUsername = String(me?.username || me?.handle || '').replace(/@/g, '').toLowerCase();

  const isUserMonetized = (u) => {
    if (!u) return false;
    if (u.isMonetized === true) return true;
    if (u.monetized === true) return true;
    if (u.monetizationStatus === 'approved') return true;
    if (u.isVerified === true) return true;
    return false;
  };
  const isRecentlyActive = (t) => {
    if (!t) return false;
    return Date.now() - Number(t) < 2 * 60 * 1000;
  };

  const loadChats = async () => {
    try {
      const raw = await AsyncStorage.getItem('@myapp_chats_v1');
      if (raw) {
        // ✅ Local me bhi agar lock wala padi ho to usko unlock karke dikhao
        const local = JSON.parse(raw);
        const unlockedLocal = [];
        for (const c of local) {
          const other = String(c.username || c.name || '').replace(/@/g, '');
          unlockedLocal.push({ ...c, msg: await decryptText(c.msg || '', myUsername, other) });
        }
        setAllChats(unlockedLocal);
      } else setAllChats([]);
      const r = await AsyncStorage.getItem('@myapp_recent_search_v1');
      if (r) setRecent(JSON.parse(r));

      if (myUsername) {
        try {
          const backend = await getChats(myUsername);
          const list = Array.isArray(backend) ? backend : (backend?.chats || []);
          if (list.length > 0) {
            // ✅ FIX - Pehle saare Backend message ko UNLOCK karo, fir list banao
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
              const createdAt = Number(c.createdAt || c.id || 0);
              if (!grouped[other] || createdAt >= Number(grouped[other].createdAt || 0)) {
                grouped[other] = {
                  id: other,
                  userId: other,
                  username: '@' + other,
                  name: c.name || other.charAt(0).toUpperCase() + other.slice(1),
                  msg: c.text || c.message || '',
                  time: c.time || 'Now',
                  unread: c.from !== myUsername && !c.seen ? 1 : 0,
                  verified: isUserMonetized(c),
                  isMonetized: isUserMonetized(c),
                  online: isRecentlyActive(createdAt),
                  lastSeen: createdAt,
                  createdAt,
                  isGroup: false,
                };
              }
            }
            const backendChats = Object.values(grouped);
            setAllChats(prev => {
              const map = {};
              for (const x of prev) {
                const k = String(x.username || x.name || '').replace(/@/g, '').toLowerCase();
                if (k) map[k] = x;
              }
              for (const x of backendChats) {
                const k = String(x.username || '').replace(/@/g, '').toLowerCase();
                // ✅ Local wali khuli hui hi rakho, Backend wali lock wali se overwrite mat karo
                if (map[k] && map[k].msg && !String(map[k].msg).startsWith('E2EE::')) {
                  map[k] = { ...map[k], ...x, msg: map[k].msg };
                } else {
                  map[k] = { ...(map[k] || {}), ...x };
                }
              }
              return Object.values(map);
            });
            // ✅ Search ke liye UNLOCK kiya hua message rakho, lock wala nahi
            setBackendMessages(decryptedList.map(c => ({
              id: String(c.id),
              from: String(c.from || '').replace(/@/g, '').toLowerCase(),
              to: String(c.to || '').replace(/@/g, '').toLowerCase(),
              text: c.text || c.message || '',
              createdAt: Number(c.createdAt || c.id || 0),
            })));
          }
        } catch(e){}

        try {
          const users = await getAllUsers();
          const userList = (users || []).filter(u => String(u.username || '').toLowerCase() !== myUsername).map(u => ({
            id: String(u.username || u.id),
            userId: String(u.username || u.id),
            username: '@' + String(u.username || '').replace(/@/g, ''),
            name: u.name || u.username,
            msg: 'Say Hi 👋',
            time: '',
            unread: 0,
            verified: isUserMonetized(u),
            isMonetized: isUserMonetized(u),
            online: false,
            lastSeen: null,
            createdAt: 0,
            isGroup: false,
            isUserOnly: true,
          }));
          if (userList.length > 0) {
            setAllChats(prev => {
              const existing = new Set(prev.map(p => String(p.username || p.name || '').replace(/@/g, '').toLowerCase()));
              const fresh = userList.filter(u => !existing.has(String(u.username || '').replace(/@/g, '').toLowerCase()));
              return [...prev, ...fresh];
            });
          }
        } catch(e){}
      }
    } catch (e) { setAllChats([]); }
  };

  useEffect(() => { loadChats(); }, []);
  useFocusEffect(useCallback(() => { loadChats(); }, []));

  useEffect(() => {
    AsyncStorage.setItem('@myapp_recent_search_v1', JSON.stringify(recent)).catch(() => {});
  }, [recent]);

  const filtered = useMemo(() => {
    let list = allChats;
    if (tab === 'Unread') list = list.filter(c => c.unread > 0);
    if (tab === 'Groups') list = list.filter(c => c.isGroup);
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter(c => {
      const nameMatch = String(c.name || '').toLowerCase().includes(q);
      const msgMatch = String(c.msg || '').toLowerCase().includes(q);
      const usernameMatch = String(c.username || '').toLowerCase().includes(q);
      const other = String(c.username || c.name || '').replace(/@/g, '').toLowerCase();
      const backendMatch = backendMessages.some(m => (m.from === other || m.to === other) && String(m.text || '').toLowerCase().includes(q));
      return nameMatch || msgMatch || usernameMatch || backendMatch;
    });
  }, [query, tab, allChats, backendMessages]);

  const highlight = (text = '', isMsg = false) => {
    const safeText = String(text || '');
    if (!query.trim()) return <Text style={[isMsg ? styles.msg : styles.name, { color: isMsg ? C.sub : C.text }]}>{safeText}</Text>;
    const q = query.toLowerCase();
    const idx = safeText.toLowerCase().indexOf(q);
    if (idx === -1) return <Text style={[isMsg ? styles.msg : styles.name, { color: isMsg ? C.sub : C.text }]}>{safeText}</Text>;
    return (
      <Text style={[isMsg ? styles.msg : styles.name, { color: isMsg ? C.sub : C.text }]}>
        {safeText.slice(0, idx)}
        <Text style={[styles.highlight, { color: ACCENT }]}>{safeText.slice(idx, idx + query.length)}</Text>
        {safeText.slice(idx + query.length)}
      </Text>
    );
  };

  const openChat = (item) => {
    if (query.trim()) {
      setRecent(prev => {
        const next = [query.trim(), ...prev.filter(r => r.toLowerCase() !== query.trim().toLowerCase())].slice(0, 5);
        return next;
      });
    }
    const username = item.username || `@${String(item.name || '').toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    navigation.navigate('ChatDetail', {
      name: item.name,
      username: username,
      toUsername: username,
      userId: item.userId || item.id || username.replace('@', ''),
      handle: username,
      isMonetized: isUserMonetized(item),
      monetized: isUserMonetized(item),
      isVerified: isUserMonetized(item),
      lastSeen: item.lastSeen || item.createdAt || null,
      online: !!item.online,
      searchQuery: query.trim() || undefined,
    });
  };

  const renderChat = ({ item }) => {
    const showOnline = !!item.online && isRecentlyActive(item.lastSeen || item.createdAt) && !item.isGroup;
    const displayMsg = String(item.msg || '').startsWith('E2EE::') ? '🔒 Encrypted message' : item.msg;
    return (
    <TouchableOpacity style={styles.row} activeOpacity={0.7} onPress={() => openChat(item)}>
      <View style={[styles.avatar, { backgroundColor: C.card2 }]}>
        <Ionicons name={item.isGroup ? "people" : "person"} size={24} color="#8A8A8A" />
        {showOnline && <View style={[styles.onlineDot, { borderColor: C.bg }]} />}
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {highlight(item.name)}
          {isUserMonetized(item) && <MaterialIcons name="verified" size={15} color="#1D9BF0" style={{ marginLeft: 4 }} />}
        </View>
        <View style={{ marginTop: 2 }}>{highlight(displayMsg || '', true)}</View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.time, { color: C.sub }]}>{item.time}</Text>
        {item.unread > 0 && (
          <View style={[styles.badge, { backgroundColor: ACCENT }]}><Text style={styles.badgeText}>{item.unread}</Text></View>
        )}
      </View>
    </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: C.text }]}>Search</Text>

        <View style={[styles.searchBox, { backgroundColor: C.card }]}>
          <Ionicons name="search" size={20} color={C.text} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search people or messages"
            placeholderTextColor={C.placeholder}
            style={[styles.input, { color: C.text }]}
            autoFocus
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={20} color="#888" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="close" size={20} color="#888" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.tabs}>
          {['All', 'Unread', 'Groups'].map(t => (
            <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, { backgroundColor: C.card }, tab === t && { backgroundColor: ACCENT }]}>
              <Text style={[styles.tabText, { color: tab === t ? '#fff' : C.sub }]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {!query.trim() && (
          <>
            {recent.length > 0 && (
              <>
                <View style={styles.head}>
                  <Text style={[styles.headTitle, { color: C.text }]}>Recent</Text>
                  <TouchableOpacity onPress={() => setRecent([])}><Text style={[styles.clear, { color: C.text }]}>Clear</Text></TouchableOpacity>
                </View>
                <View style={styles.recentWrap}>
                  {recent.map((r, i) => (
                    <TouchableOpacity key={`${r}-${i}`} style={[styles.chip, { backgroundColor: C.card }]} onPress={() => setQuery(r)}>
                      <Ionicons name="time-outline" size={14} color="#AAA" />
                      <Text style={[styles.chipText, { color: C.text }]}>{r}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
            <Text style={[styles.headTitle, { color: C.text, marginTop: 14 }]}>All Chats</Text>
          </>
        )}

        <FlatList
          data={filtered}
          keyExtractor={(item, index) => String(item.id || item.username || item.name || '') + '-' + index}
          renderItem={renderChat}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <Ionicons name={query.trim() ? "search-outline" : "chatbubbles-outline"} size={48} color={C.sub} />
              <Text style={[styles.empty, { color: C.sub }]}>
                {query.trim() ? `No chats found for "${query}"` : allChats.length === 0 ? 'Abhi koi chat nahi hai\nPehle kisi se chat karo, fir yaha search hogi' : 'Kuch type karo, search karne ke liye'}
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 18, paddingTop: 10 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 16 },
  searchBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, paddingHorizontal: 12, height: 48, gap: 10 },
  input: { flex: 1, fontSize: 16, paddingVertical: 0 },
  tabs: { flexDirection: 'row', gap: 8, marginTop: 16, marginBottom: 12 },
  tab: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20 },
  tabText: { fontSize: 13, fontWeight: '600' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  headTitle: { fontSize: 15, fontWeight: '600' },
  clear: { fontSize: 14 },
  recentWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, gap: 5 },
  chipText: { fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  onlineDot: { position: 'absolute', bottom: 1, right: 1, width: 12, height: 12, borderRadius: 6, backgroundColor: '#34C759', borderWidth: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  msg: { fontSize: 13 },
  highlight: { fontWeight: '700' },
  time: { fontSize: 12 },
  badge: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  empty: { textAlign: 'center', marginTop: 12, fontSize: 14, lineHeight: 20 },
});