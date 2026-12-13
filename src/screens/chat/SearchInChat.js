// src/screens/chat/SearchInChat.js - Real Time Search - WhatsApp jaisa - E2EE FIXED
import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, TextInput, FlatList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { getChats } from '../../api';
import { getProfile } from '../../ProfileStore';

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

export default function SearchInChat({ navigation, route }) {
  const name = route?.params?.name || 'Ananya Sharma';
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true;
  const ACCENT = theme.accent || '#B026A0';
  const C = {
    bg: isDark ? '#0A0A0A' : '#FFFFFF',
    card: isDark ? '#1C1C1E' : '#F2F2F7',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#8A8A8A',
    border: isDark ? '#23232E' : '#E5E5EA',
    bubbleMe: ACCENT,
    bubbleOther: isDark ? '#2C2C2E' : '#E9E9EB',
  };
  const [q, setQ] = useState('');
  const [messages, setMessages] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);

  const me = (() => { try { return getProfile(); } catch(e){ return {}; } })();
  const myUsername = String(me?.username || me?.handle || '').replace(/@/g, '').toLowerCase();
  const toUsername = String(route?.params?.username || route?.params?.toUsername || route?.params?.handle || name).replace(/@/g, '');

  useEffect(() => {
    const load = async () => {
      // ✅ 1. LOCAL - Agar lock wala hai to unlock karke rakho
      const key = `@chat_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      const raw = await AsyncStorage.getItem(key);
      let localMsgs = [];
      if (raw) {
        const parsed = JSON.parse(raw).filter(m => m.text);
        for (const m of parsed) {
          localMsgs.push({ ...m, text: await decryptText(m.text, myUsername, toUsername) });
        }
        setMessages(localMsgs);
      }

      // ✅ 2. BACKEND - Local me nahi hai wala message bhi Backend se lao, fir unlock karo
      // Index / Api me kuch naya add karne ki jarurat nahi, getChats pehle se hai
      if (myUsername) {
        try {
          const backend = await getChats(myUsername);
          const list = Array.isArray(backend) ? backend : (backend?.chats || []);
          const other = toUsername.toLowerCase();
          const filteredBackend = list.filter(c => {
            const f = String(c.from || '').replace(/@/g, '').toLowerCase();
            const t = String(c.to || '').replace(/@/g, '').toLowerCase();
            return (f === myUsername && t === other) || (f === other && t === myUsername);
          });
          if (filteredBackend.length > 0) {
            const decrypted = [];
            for (const c of filteredBackend) {
              const plain = await decryptText(c.text || c.message || '', myUsername, toUsername);
              decrypted.push({
                id: String(c.id),
                text: plain,
                time: c.time || '',
                me: String(c.from || '').replace(/@/g, '').toLowerCase() === myUsername,
                createdAt: Number(c.createdAt || c.id || Date.now()),
                type: c.type || 'text',
              });
            }
            setMessages(prev => {
              const ids = new Set(prev.map(m => String(m.id)));
              const fresh = decrypted.filter(m => !ids.has(String(m.id)));
              if (fresh.length === 0) return prev;
              const merged = [...prev, ...fresh].sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0));
              return merged;
            });
          }
        } catch (e) {}
      }
    };
    load();
  }, [name]);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [];
    return messages.filter(m => m.text && !String(m.text).startsWith('E2EE::') && m.text.toLowerCase().includes(query));
  }, [q, messages]);

  const highlight = (text) => {
    const query = q.trim();
    if (!query) return <Text style={{ color: C.text }}>{text}</Text>;
    const idx = String(text || '').toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return <Text style={{ color: C.text }}>{text}</Text>;
    return (
      <Text style={{ color: C.text }}>
        {String(text).slice(0, idx)}
        <Text style={{ backgroundColor: '#FFD700', color: '#000', fontWeight: '700' }}>{String(text).slice(idx, idx + query.length)}</Text>
        {String(text).slice(idx + query.length)}
      </Text>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <View style={[styles.searchBox, { backgroundColor: C.card }]}>
          <Ionicons name="search" size={18} color={C.sub} />
          <TextInput value={q} onChangeText={(t) => { setQ(t); setCurrentIdx(0); }} placeholder={`Search in ${name}...`} placeholderTextColor={C.sub} style={[styles.input, { color: C.text }]} autoFocus />
          {q.length > 0 && <TouchableOpacity onPress={() => setQ('')}><Ionicons name="close-circle" size={18} color={C.sub} /></TouchableOpacity>}
        </View>
      </View>

      {q.trim().length === 0 ? (
        <View style={styles.empty}><Ionicons name="search-outline" size={48} color={C.sub} /><Text style={[styles.emptyText, { color: C.sub }]}>Is chat me kuch dhoondho{'\n'}Message, photo ka naam, koi bhi word</Text></View>
      ) : results.length === 0 ? (
        <View style={styles.empty}><Ionicons name="search-outline" size={48} color={C.sub} /><Text style={[styles.emptyText, { color: C.sub }]}>“{q}” ke liye kuch nahi mila</Text></View>
      ) : (
        <>
          <View style={styles.countBar}><Text style={[styles.countText, { color: C.sub }]}>{results.length} result mile • {currentIdx + 1} / {results.length}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity onPress={() => setCurrentIdx(p => (p - 1 + results.length) % results.length)} style={[styles.arrow, { backgroundColor: C.card }]}><Ionicons name="chevron-up" size={18} color={C.text} /></TouchableOpacity>
              <TouchableOpacity onPress={() => setCurrentIdx(p => (p + 1) % results.length)} style={[styles.arrow, { backgroundColor: C.card }]}><Ionicons name="chevron-down" size={18} color={C.text} /></TouchableOpacity>
            </View>
          </View>
          <FlatList data={results} keyExtractor={(i, index) => String(i.id) + '-' + index} contentContainerStyle={{ padding: 14 }}
            renderItem={({ item, index }) => (
              <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.card, { backgroundColor: index === currentIdx ? ACCENT + '22' : C.card, borderColor: index === currentIdx ? ACCENT : 'transparent', borderWidth: index === currentIdx ? 1 : 0 }]}>
                <Text style={{ color: C.sub, fontSize: 12 }}>{item.me ? 'You' : name} • {item.time}</Text>
                <Text style={{ marginTop: 4, fontSize: 16, lineHeight: 22 }}>{highlight(item.text)}</Text>
              </TouchableOpacity>
            )} />
        </>
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 10, borderBottomWidth: 0.5 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 20, paddingHorizontal: 12, height: 42, gap: 8 },
  input: { flex: 1, fontSize: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyText: { textAlign: 'center', marginTop: 14, fontSize: 14, lineHeight: 20 },
  countBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  countText: { fontSize: 13 },
  arrow: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  card: { padding: 12, borderRadius: 14, marginBottom: 10 },
});