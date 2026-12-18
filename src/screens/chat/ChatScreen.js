import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, useWindowDimensions, StatusBar, StyleSheet, Modal, Share, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import * as Crypto from 'expo-crypto';
import { getChats, getAllUsers, API_URL } from '../../api';
import { getProfile } from '../../ProfileStore';

const STORAGE_KEY = '@myapp_chats_v1';
const ADDED_KEY = '@myapp_added_friends_v1';
const API_BASE = API_URL;

const DUMMY_NAMES = ['arjun', 'arjun.verma', 'arjun_verma', 'arjunverma', 'arjun.verma123', 'test', 'testuser', 'dummy', 'demo', 'demo_user', 'sample', 'fake', 'nexo user', 'nexo.user'];
const isDummyUser = (username, name) => { const u = String(username || '').replace(/@/g, '').toLowerCase().trim(); const n = String(name || '').toLowerCase().trim(); if (DUMMY_NAMES.includes(u) || DUMMY_NAMES.includes(n)) return true; if (u.startsWith('arjun') || n.startsWith('arjun')) return true; return false; };
const isFakeNumberUser = (username, name) => { const u = String(username || '').replace(/@/g, '').replace(/[\s+()-]/g, ''); const n = String(name || '').replace(/[\s+()-]/g, ''); if (/^\d{7,15}$/.test(u)) return true; if (/^\d{7,15}$/.test(n)) return true; return false; };
const isBadUser = (username, name) => isDummyUser(username, name) || isFakeNumberUser(username, name);

// ✅ FIX - Photo - otherPhoto / senderPhoto bhi lo, warna galat photo aayegi
const getPhoto = (item) => { if (!item) return null; const p = item.photo || item.avatar || item.avatarUrl || item.profilePic || item.profilePhoto || item.image || item.senderPhoto || item.otherPhoto || item.fromPhoto || item.userPhoto || item.photoUrl || null; if (!p || String(p).trim() === '' || String(p).trim() === 'null' || String(p).trim() === 'undefined') return null; return String(p).trim(); };
// ✅ FIX - Purana ISO time - "2026-12-07T..." ko bhi Number me badlo, warna NaN aake Now atk jata tha
const toTime = (v) => { if (!v) return 0; if (typeof v === 'number') return v; const n = Number(v); if (!isNaN(n) && n > 0) return n; const d = new Date(v).getTime(); return isNaN(d) ? 0 : d; };
const formatTime = (createdAt) => { const t = toTime(createdAt); if (!t) return 'Now'; const d = new Date(t); if (isNaN(d.getTime())) return 'Now'; const now = new Date(); const isToday = d.toDateString() === now.toDateString(); let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0'); const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; const timeStr = `${h}:${m} ${ampm}`; if (isToday) return timeStr; const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1); if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'; return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`; };

const E2EE_SALT = 'NEXO-E2EE-v1-2026';
const toHex = (bytes) => Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
const hexToBytes = (hex) => { const out = new Uint8Array(hex.length / 2); for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16); return out; };
const getChatKey = async (userA, userB) => { const a = String(userA || '').replace(/@/g, '').toLowerCase(); const b = String(userB || '').replace(/@/g, '').toLowerCase(); const sorted = [a, b].sort().join(':'); const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, sorted + ':' + E2EE_SALT); return hexToBytes(hash); };
const decryptText = async (cipher, userA, userB) => { try { if (!cipher || !String(cipher).startsWith('E2EE::')) return cipher; const parts = String(cipher).replace('E2EE::', '').split(':'); if (parts.length !== 2) return 'Encrypted message'; const iv = hexToBytes(parts[0]); const cipherBytes = hexToBytes(parts[1]); const key = await getChatKey(userA, userB); const out = new Uint8Array(cipherBytes.length); for (let i = 0; i < cipherBytes.length; i++) { const counter = new Uint8Array(4); new DataView(counter.buffer).setUint32(0, i, false); const blockInput = new Uint8Array([...iv, ...counter]); const blockHash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, toHex(key) + ':' + toHex(blockInput)); const block = hexToBytes(blockHash); out[i] = cipherBytes[i] ^ block[i % block.length]; } return new TextDecoder().decode(out); } catch (e) { return 'Encrypted message'; } };

const makeUsername = (item) => { if (!item) return ''; if (item.username) return item.username.startsWith('@') ? item.username : `@${item.username}`; if (item.handle) return item.handle.startsWith('@') ? item.handle : `@${item.handle}`; if (item.userId) return `@${String(item.userId)}`; return `@${String(item.name || '').toLowerCase().replace(/[^a-z0-9]/g, '_')}`; };
const getRealName = (username, usersMap) => { const cleanName = String(username || '').replace(/@/g, '').toLowerCase(); const u = usersMap?.[cleanName]; if (u?.name && String(u.name).trim()) return String(u.name).trim(); if (u?.fullName && String(u.fullName).trim()) return String(u.fullName).trim(); return ''; };
const getInitial = (name) => String(name || '?').trim().charAt(0).toUpperCase() || '?';
const isUserMonetized = (u) => { if (!u) return false; if (u.isMonetized === true) return true; if (u.monetized === true) return true; if (u.monetizationStatus === 'approved') return true; if (u.isVerified === true) return true; return false; };
// ✅ FIX - ACTIVE - Pehle backend ka online / otherOnline dekho, phir message time - Message time se pehle backend ko priority do
const isUserActive = (item) => { if (!item) return false; if (item.online === true || item.isOnline === true || item.isActive === true || item.otherOnline === true || item.senderOnline === true) return true; if (item.lastSeen && Date.now() - toTime(item.lastSeen) < 120000) return true; if (item.otherLastSeen && Date.now() - toTime(item.otherLastSeen) < 120000) return true; if (item.lastMsgAt && Date.now() - toTime(item.lastMsgAt) < 120000) return true; return false; };

export default function ChatsScreen({ navigation, route }) {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [added, setAdded] = useState({});
  const [chats, setChats] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [usersMap, setUsersMap] = useState({});
  const [loading, setLoading] = useState(true);
  // ✅ FIX - Presence Map - Har bande ka backend wala online / lastSeen yaha rakhenge - ChatDetail jaisa hi
  const [presenceMap, setPresenceMap] = useState({});
  const [, setTick] = useState(0);
  const { width } = useWindowDimensions();
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#B026A0';
  const C = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1C1C1E' : '#FFFFFF', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', sub2: isDark ? '#D0D0D0' : '#5A5A5E', placeholder: isDark ? '#B0B0B0' : '#8A8A8A' };
  const styles = makeStyles(isDark, ACCENT, C);
  const me = (() => { try { return getProfile(); } catch(e){ return {}; } })();
  const myUsername = String(me?.username || me?.handle || '').replace(/@/g, '').toLowerCase();
  const loadingRef = useRef(false);
  const sharedVideoRef = useRef(null);

  // ✅ FIX - HEARTBEAT - Main app me hu ye backend ko har 15 sec me batao - List me bhi Green aayega, sirf ChatDetail me nahi
  useEffect(() => {
    if (!myUsername) return;
    const beat = async () => { try { await fetch(`${API_BASE}/api/users/heartbeat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: myUsername }) }); } catch {} };
    beat(); const t = setInterval(beat, 15000);
    return () => { clearInterval(t); fetch(`${API_BASE}/api/users/offline`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: myUsername }) }).catch(() => {}); };
  }, [myUsername]);

  // ✅ FIX - PRESENCE FETCH - Saare chat walo ka online / lastSeen backend se ek saath lo
  const fetchAllPresence = async (usernames) => {
    if (!usernames || usernames.length === 0) return;
    try {
      const results = await Promise.all(usernames.slice(0, 20).map(async (u) => { try { const r = await fetch(`${API_BASE}/api/users/presence/${u}`); const j = await r.json(); return j?.success ? [u, { online: !!j.online, lastSeen: Number(j.lastSeen || 0), photo: j.photo || null }] : null; } catch { return null; } }));
      const map = {}; results.forEach(x => { if (x) map[x[0]] = x[1]; });
      if (Object.keys(map).length > 0) setPresenceMap(prev => ({ ...prev, ...map }));
    } catch {}
  };

  useEffect(() => { const sv = route?.params?.sharedVideo || route?.params?.sharedPost || route?.params?.sendVideo || null; if (sv) { sharedVideoRef.current = sv; navigation.setParams({ sharedVideo: undefined, sharedPost: undefined, sendVideo: undefined }); } }, [route?.params?.sharedVideo, route?.params?.sharedPost, route?.params?.sendVideo]);

  useEffect(() => {
    const inc = route?.params?.newIncoming || route?.params?.incomingMessage;
    if (inc?.username && !loading) {
      const uname = String(inc.username).replace(/@/g, '').toLowerCase();
      if (isBadUser(uname, inc.name)) { navigation.setParams({ newIncoming: undefined, incomingMessage: undefined }); return; }
      setChats(prev => {
        const idx = prev.findIndex(c => String(c.username || '').replace(/@/g, '').toLowerCase() === uname);
        if (idx >= 0) { const copy = [...prev]; const old = copy[idx]; if (inc.fromMe) return prev; copy[idx] = { ...old, msg: inc.msg || old.msg, time: formatTime(Date.now()), unread: Number(old.unread || 0) + 1, createdAt: Date.now(), lastSeen: Date.now(), lastMsgAt: Date.now(), online: true, photo: getPhoto(inc) || getPhoto(old) || old.photo || null, avatar: getPhoto(inc) || getPhoto(old) || old.avatar || null }; const moved = copy.splice(idx, 1)[0]; return [moved, ...copy]; }
        if (inc.fromMe) return prev;
        return [{ id: uname, userId: uname, username: '@' + uname, handle: '@' + uname, name: inc.name || uname, msg: inc.msg || 'Say Hi', time: formatTime(Date.now()), unread: 1, verified: false, isMonetized: false, online: true, lastSeen: Date.now(), lastMsgAt: Date.now(), createdAt: Date.now(), photo: getPhoto(inc) || null, avatar: getPhoto(inc) || null }, ...prev];
      });
      navigation.setParams({ newIncoming: undefined, incomingMessage: undefined });
    }
  }, [route?.params?.newIncoming, route?.params?.incomingMessage, loading]);

  const loadChats = async (isPoll = false) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      if (!isPoll) {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const local = JSON.parse(saved);
          const unlocked = [];
          for (const c of local) {
            if (isBadUser(c.username, c.name)) continue;
            const other = String(c.username || c.name || '').replace(/@/g, '');
            const dec = await decryptText(c.msg || '', myUsername, other);
            const ph = getPhoto(c) || getPhoto(usersMap[other.toLowerCase()]);
            // ✅ FIX - Local me bhi presenceMap se online lo, message time se nahi
            const pres = presenceMap[other.toLowerCase()] || {};
            unlocked.push({ ...c, msg: dec, unread: Number(c.unread || 0), photo: ph, avatar: ph, time: c.createdAt ? formatTime(c.createdAt) : (c.time || 'Now'), lastMsgAt: c.lastMsgAt || c.createdAt || c.lastSeen || null, lastSeen: pres.lastSeen || c.lastSeen || c.createdAt, online: isUserActive({ ...c, online: pres.online || c.online, lastSeen: pres.lastSeen || c.lastSeen }) });
          }
          setChats(unlocked);
        }
        const savedAdded = await AsyncStorage.getItem(ADDED_KEY);
        if (savedAdded) setAdded(JSON.parse(savedAdded));
      }
      if (myUsername) {
        let localUsersMap = usersMap;
        try {
          const users = await getAllUsers();
          const map = {}; (users || []).forEach(u => { const k = String(u.username || u.handle || '').replace(/@/g, '').toLowerCase(); if (!k) return; if (isBadUser(k, u.name || u.fullName)) return; if (k === myUsername) return; map[k] = u; });
          localUsersMap = map; setUsersMap(map);
          // ✅ FIX - Suggested me bhi backend presence lo - Jiska message nahi hai wo bhi agar app me hai to Green dikhega
          const sugUsernames = (users || []).filter(u => String(u.username || '').toLowerCase() !== myUsername.toLowerCase() && !isBadUser(u.username || u.handle, u.name || u.fullName)).slice(0, 10).map(u => String(u.username || '').replace(/@/g, '').toLowerCase());
          fetchAllPresence(sugUsernames);
          const list = (users || []).filter(u => { const un = String(u.username || '').toLowerCase(); if (un === myUsername.toLowerCase()) return false; if (isBadUser(u.username || u.handle, u.name || u.fullName)) return false; return true; }).slice(0, 10).map(u => { const pres = presenceMap[String(u.username || '').replace(/@/g, '').toLowerCase()] || {}; return { id: u.id || u.username, name: u.name || u.username, username: '@' + String(u.username || '').replace(/@/g, ''), mutual: u.followers ? `${u.followers} followers` : 'NEXO User', photo: getPhoto(u), avatar: getPhoto(u), online: isUserActive({ online: pres.online || u.online, lastSeen: pres.lastSeen || u.lastSeen || u.lastActive || null, lastMsgAt: null }), lastSeen: pres.lastSeen || u.lastSeen || u.lastActive || null, lastMsgAt: null, createdAt: u.createdAt || Date.now(), isMonetized: isUserMonetized(u), verified: isUserMonetized(u) }; });
          if (list.length > 0) setSuggested(list);
        } catch(e){}
        try {
          const backendChats = await getChats(myUsername);
          const list = Array.isArray(backendChats) ? backendChats : (backendChats?.chats || []);
          if (list.length > 0) {
            const decryptedList = [];
            for (const c of list) {
              const from = String(c.from || '').replace(/@/g, '').toLowerCase(); const to = String(c.to || '').replace(/@/g, '').toLowerCase(); const other = from === myUsername ? to : from;
              if (!other || isBadUser(other, c.senderName || c.fromName || c.name)) continue;
              const plain = await decryptText(c.text || c.message || '', myUsername, other);
              decryptedList.push({ ...c, text: plain, message: plain, createdAtNum: toTime(c.createdAt || c.id || 0) });
            }
            decryptedList.sort((a, b) => Number(b.createdAtNum || 0) - Number(a.createdAtNum || 0));
            const grouped = {};
            for (const c of decryptedList) {
              const from = String(c.from || '').replace(/@/g, '').toLowerCase(); const to = String(c.to || '').replace(/@/g, '').toLowerCase(); const other = from === myUsername ? to : from; if (!other) continue;
              const key = other; const createdAt = Number(c.createdAtNum || 0); const thisUnread = (from !== myUsername && c.seen === false) ? 1 : 0;
              // ✅ FIX - BACKEND PRESENCE - c.otherOnline / c.otherLastSeen pehle lo, message time baad me
              const backendOnline = c.otherOnline === true || c.senderOnline === true || c.online === true;
              const backendLastSeen = toTime(c.otherLastSeen || c.senderLastSeen || c.lastSeen || 0);
              // ✅ FIX - PHOTO - otherPhoto lo, senderPhoto nahi - Warna apni photo dusre pe dikhegi
              const otherUser = localUsersMap[other];
              const ph = getPhoto({ photo: c.otherPhoto || c.otherAvatar }) || getPhoto(otherUser) || (from !== myUsername ? getPhoto({ photo: c.senderPhoto }) : null) || getPhoto(c) || null;
              if (!grouped[key]) {
                const realName = getRealName(other, localUsersMap) || c.senderName || c.fromName || c.name || other;
                grouped[key] = { id: other, userId: other, username: '@' + other, handle: '@' + other, name: realName, msg: c.text || c.message || 'Say Hi', time: formatTime(createdAt), unread: thisUnread, verified: isUserMonetized(otherUser || c), isMonetized: isUserMonetized(otherUser || c), online: isUserActive({ online: backendOnline, lastSeen: backendLastSeen || null, lastMsgAt: createdAt }), lastSeen: backendLastSeen || createdAt, otherLastSeen: backendLastSeen || 0, otherOnline: backendOnline, lastMsgAt: createdAt, createdAt, photo: ph, avatar: ph };
              } else {
                // ✅ FIX - UNREAD DOUBLE FIX - Pehle wala unread + naya wala mat jodo, sirf naya wala jo backend ne bheja hai wahi rakho, baad me merge pe max lenge
                if (from !== myUsername && c.seen === false) grouped[key].unread = (grouped[key].unread || 0) + 1;
                if (createdAt > Number(grouped[key].createdAt || 0)) { grouped[key].msg = c.text || c.message || grouped[key].msg; grouped[key].time = formatTime(createdAt); grouped[key].createdAt = createdAt; grouped[key].lastMsgAt = createdAt; grouped[key].online = isUserActive({ online: backendOnline, lastSeen: backendLastSeen || null, lastMsgAt: createdAt }); grouped[key].lastSeen = backendLastSeen || createdAt; grouped[key].otherLastSeen = backendLastSeen || 0; }
              }
            }
            const mapped = Object.values(grouped).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
            // ✅ FIX - Presence bhi fetch karo - List wale sab bande ka online ek saath
            fetchAllPresence(mapped.map(x => String(x.username || '').replace(/@/g, '').toLowerCase()));
            setChats(prev => {
              const map = {}; for (const x of prev) { const k = String(x.username || x.name || '').replace(/@/g, '').toLowerCase(); if (!k || isBadUser(k, x.name)) continue; if (k) map[k] = { ...x, unread: Number(x.unread || 0), online: isUserActive(x) }; }
              for (const x of mapped) {
                const k = String(x.username || '').replace(/@/g, '').toLowerCase(); const old = map[k];
                if (old && Number(x.createdAt || 0) > Number(old.createdAt || 0)) {
                  const keepPhoto = getPhoto(x) || getPhoto(old) || null;
                  // ✅ FIX - UNREAD - Old + New mat jodo, backend wala naya unread hi lo, warna 2,4,6 badhta jayega
                  map[k] = { ...old, ...x, msg: x.msg, time: formatTime(x.createdAt), unread: Number(x.unread || 0), photo: keepPhoto, avatar: keepPhoto, lastMsgAt: x.createdAt, online: isUserActive(x) };
                } else if (old) {
                  const keepPhoto = getPhoto(x) || getPhoto(old) || null;
                  // ✅ FIX - Purana message hai to sirf photo + presence update karo, unread max rakho, add mat karo
                  map[k] = { ...old, photo: keepPhoto, avatar: keepPhoto, online: isUserActive({ ...old, online: x.online, lastSeen: x.lastSeen }), otherOnline: x.otherOnline, otherLastSeen: x.otherLastSeen, lastSeen: x.lastSeen || old.lastSeen, unread: Math.max(Number(old.unread || 0), Number(x.unread || 0)) };
                } else { const keepPhoto = getPhoto(x) || null; map[k] = { ...x, photo: keepPhoto, avatar: keepPhoto }; }
              }
              return Object.values(map).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
            });
          }
        } catch(e){}
      }
    } catch (e) {}
    loadingRef.current = false; setLoading(false);
  };

  useEffect(() => { loadChats(false); }, []);
  useFocusEffect(useCallback(() => { loadChats(false); }, []));
  useEffect(() => { const t = setInterval(() => { loadChats(true); }, 3000); return () => clearInterval(t); }, [myUsername]);
  useEffect(() => { const t = setInterval(() => setTick(v => v + 1), 10000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!loading) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(chats)).catch(() => {}); }, [chats, loading]);
  useEffect(() => { if (!loading) AsyncStorage.setItem(ADDED_KEY, JSON.stringify(added)).catch(() => {}); }, [added, loading]);

  useEffect(() => {
    const newChat = route?.params?.newChat;
    if (newChat?.name && !loading) {
      if (isBadUser(newChat.username || newChat.handle, newChat.name)) { navigation.setParams({ newChat: undefined }); return; }
      const username = makeUsername(newChat); const userId = newChat.userId || newChat.id || username.replace('@', ''); const monetized = isUserMonetized(newChat); const realName = getRealName(username, usersMap) || newChat.name; const ph = getPhoto(newChat) || getPhoto(usersMap[username.replace('@','').toLowerCase()]) || null;
      setChats(prev => { const exists = prev.find(c => c.name.toLowerCase() === realName.toLowerCase() || (c.username && c.username.toLowerCase() === username.toLowerCase())); if (exists) { const updated = { ...exists, name: realName, username, userId, handle: username, msg: newChat.msg || exists.msg, time: formatTime(Date.now()), unread: 0, createdAt: Date.now(), lastSeen: Date.now(), lastMsgAt: Date.now(), online: isUserActive({ lastMsgAt: Date.now() }), isMonetized: monetized, verified: monetized, photo: ph || getPhoto(exists), avatar: ph || getPhoto(exists) }; return [updated, ...prev.filter(c => c.name.toLowerCase() !== realName.toLowerCase())]; } return [{ id: userId, userId, username, handle: username, name: realName, msg: newChat.msg || 'Say Hi', time: formatTime(Date.now()), unread: 0, verified: monetized, isMonetized: monetized, online: isUserActive({ lastMsgAt: Date.now() }), lastSeen: Date.now(), lastMsgAt: Date.now(), createdAt: Date.now(), photo: ph, avatar: ph }, ...prev]; });
      navigation.setParams({ newChat: undefined });
    }
  }, [route?.params?.newChat, loading]);

  const filteredChats = useMemo(() => { const base = chats.filter(c => !isBadUser(c.username, c.name)); if (!search.trim()) return base; return base.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || (c.username || '').toLowerCase().includes(search.toLowerCase()) || String(c.msg || '').toLowerCase().includes(search.toLowerCase())); }, [search, chats]);
  const inviteFriend = async () => { try { await Share.share({ message: 'Hey! Join me on this app - best chatting app https://yourapp.link/invite' }); } catch (e) {} };
  const onPremiumPress = () => { Alert.alert('Premium - Coming Soon', 'Premium feature next update me chalega.\n\nNo Ads • Blue Tick • HD Video • Extra Features', [{ text: 'OK' }]); };

  const openChat = (item) => {
    setChats(prev => prev.map(c => c.id === item.id ? { ...c, unread: 0 } : c));
    const username = makeUsername(item); const userId = item.userId || item.id || username.replace('@', ''); const sharedVideo = sharedVideoRef.current; sharedVideoRef.current = null;
    // ✅ FIX - ChatDetail ko backend wala LastSeen bhejo, message ka time nahi - Warna kholte hi purana Last Seen dikhega
    const pres = presenceMap[String(username).replace(/@/g, '').toLowerCase()] || {};
    navigation.navigate('ChatDetail', { name: item.name, username: username, toUsername: username, userId: userId, handle: username, phone: item.phone, photo: getPhoto(item) || null, avatar: getPhoto(item) || null, isMonetized: isUserMonetized(item), monetized: isUserMonetized(item), isVerified: isUserMonetized(item), lastSeen: pres.lastSeen || item.otherLastSeen || item.lastSeen || item.lastMsgAt || null, otherLastSeen: pres.lastSeen || item.otherLastSeen || null, online: pres.online || item.otherOnline || isUserActive(item), ...(sharedVideo ? { sharedVideo } : {}) });
  };
  const startChatWith = (itemOrName) => {
    const item = typeof itemOrName === 'string' ? { name: itemOrName } : itemOrName; if (isBadUser(item.username || item.handle, item.name)) return;
    const username = makeUsername(item); const userId = item.userId || item.id || username.replace('@', ''); const sharedVideo = sharedVideoRef.current; sharedVideoRef.current = null; const monetized = isUserMonetized(item); const realName = getRealName(username, usersMap) || item.name; const ph = getPhoto(item) || null;
    setChats(prev => { if (prev.find(c => c.name === realName || (c.username && c.username.toLowerCase() === username.toLowerCase()))) return prev; return [{ id: userId, userId, username, handle: username, name: realName, msg: 'Say Hi', time: formatTime(Date.now()), unread: 0, verified: monetized, isMonetized: monetized, online: isUserActive(item), lastSeen: Date.now(), lastMsgAt: Date.now(), createdAt: Date.now(), photo: ph, avatar: ph }, ...prev]; });
    navigation.navigate('ChatDetail', { name: realName, username: username, toUsername: username, userId: userId, handle: username, photo: ph, avatar: ph, isMonetized: monetized, monetized: monetized, isVerified: monetized, lastSeen: Date.now(), online: isUserActive(item), ...(sharedVideo ? { sharedVideo } : {}) });
  };
  const deleteChat = (id, name) => { Alert.alert('Delete Chat', `${name} ki chat delete kare?`, [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: () => setChats(prev => prev.filter(c => c.id !== id)) }]); };
  const renderAvatar = (item, size = 54) => { const photo = getPhoto(item); if (photo) return <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2 }} />; return <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}><Text style={{ color: '#fff', fontSize: size * 0.4, fontWeight: '800' }}>{getInitial(item?.name)}</Text></View>; };
  const renderAvatarWithDot = (item, size = 54) => { const active = isUserActive(item); return <View style={styles.avatarWrap}>{renderAvatar(item, size)}<View style={[styles.statusDot, { borderColor: C.bg, backgroundColor: active ? '#34C759' : '#FF3B30' }]} /></View>; };
  const renderSuggested = ({ item }) => { if (isBadUser(item.username, item.name)) return null; const isAdded = added[item.id]; const active = isUserActive(item); return <View style={[styles.suggestCard, { backgroundColor: C.card }]}><TouchableOpacity activeOpacity={0.8} onPress={() => startChatWith(item)} style={{ alignItems: 'center' }}>{renderAvatarWithDot(item, 56)}<Text style={[styles.suggestName, { color: C.text }]} numberOfLines={1}>{item.name}</Text><Text style={[styles.suggestMutual, { color: C.sub }]}>{item.username || item.mutual}</Text><Text style={[styles.activeText, { color: active ? '#34C759' : '#FF3B30' }]}>{active ? '● Active Now' : '● Offline'}</Text></TouchableOpacity><TouchableOpacity style={[styles.addBtn, { backgroundColor: ACCENT }, isAdded && styles.addedBtn]} onPress={() => setAdded(p => ({ ...p, [item.id]: !p[item.id] }))}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Ionicons name={isAdded ? 'checkmark' : 'add'} size={14} color="#fff" /><Text style={styles.addBtnText}>{isAdded ? 'Added' : 'Add Friend'}</Text></View></TouchableOpacity><TouchableOpacity style={styles.msgBtn} onPress={() => startChatWith(item)}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={[styles.msgBtnText, { color: ACCENT }]}>Message</Text><Ionicons name="arrow-forward" size={13} color={ACCENT} /></View></TouchableOpacity></View>; };
  const renderChat = ({ item }) => { if (isBadUser(item.username, item.name)) return null; const active = isUserActive(item); const displayMsg = String(item.msg || '').startsWith('E2EE::') ? 'Encrypted message' : item.msg; const isTagMsg = String(displayMsg || '').includes('Tagged you'); const unreadCount = Number(item.unread || 0); return <TouchableOpacity style={styles.chatRow} activeOpacity={0.7} onPress={() => openChat(item)} onLongPress={() => deleteChat(item.id, item.name)}><View style={styles.avatarWrap}>{renderAvatar(item, 54)}<View style={[styles.statusDot, { borderColor: C.bg, backgroundColor: active ? '#34C759' : '#FF3B30' }]} /></View><View style={styles.chatTextWrap}><View style={styles.chatTop}><View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}><Text numberOfLines={1} style={[styles.chatName, { color: C.text }]}>{item.name}</Text>{isUserMonetized(item) && <MaterialIcons name="verified" size={16} color="#1D9BF0" style={{ marginLeft: 4 }} />}</View><Text style={[styles.chatTime, { color: C.sub }]}>{item.time}</Text></View><View style={styles.chatBottom}>{String(displayMsg || '').startsWith('Encrypted') ? <Ionicons name="lock-closed" size={13} color={C.sub} style={{ marginRight: 4 }} /> : null}{isTagMsg ? <Ionicons name="pricetag" size={13} color={ACCENT} style={{ marginRight: 4 }} /> : null}<Text numberOfLines={1} style={[styles.chatMsg, { color: C.sub2, fontWeight: unreadCount > 0 ? '700' : '400' }]}>{displayMsg}</Text>{unreadCount > 0 && (<View style={[styles.badge, { backgroundColor: ACCENT, minWidth: 22, paddingHorizontal: unreadCount > 9 ? 5 : 0 }]}><Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount > 9 ? '9+' : unreadCount}</Text></View>)}</View><Text style={[styles.activeSmall, { color: active ? '#34C759' : '#FF3B30' }]}>{active ? 'Active Now' : 'Offline'}</Text></View></TouchableOpacity>; };
  const renderEmpty = () => <View style={styles.emptyBox}><View style={[styles.emptyCircle, { backgroundColor: C.card }]}><Ionicons name="chatbubbles-outline" size={48} color={ACCENT} /></View><Text style={[styles.emptyTitle, { color: C.text }]}>No chats yet</Text><Text style={[styles.emptySub, { color: C.sub }]}>Kisi dost ko message karo,{'\n'}yaha pe sabse upar dikhega.</Text><TouchableOpacity style={[styles.emptyBtn, { backgroundColor: ACCENT }]} onPress={() => navigation.navigate('NewChat')}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="add" size={18} color="#fff" /><Text style={styles.emptyBtnText}>Start Chatting</Text></View></TouchableOpacity><TouchableOpacity style={[styles.emptyBtn2, { backgroundColor: C.card }]} onPress={inviteFriend}><Text style={[styles.emptyBtn2Text, { color: C.text }]}>Invite Friends</Text></TouchableOpacity></View>;
  if (loading) return <SafeAreaView style={[styles.safe, { backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: C.sub }}>Loading chats...</Text></SafeAreaView>;
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={C.bg} />
      <View style={styles.container}>
        <View style={styles.header}><Text style={[styles.title, { color: C.text }]}>Chats</Text><View style={{ flexDirection: 'row', gap: 10 }}><TouchableOpacity style={[styles.iconBtn, { backgroundColor: C.card }]} onPress={() => setShowAdd(true)}><Ionicons name="person-add" size={21} color={C.text} /></TouchableOpacity><TouchableOpacity style={[styles.iconBtn, { backgroundColor: C.card }]} onPress={() => navigation.navigate('NewChat')}><Feather name="edit-3" size={20} color={C.text} /></TouchableOpacity></View></View>
        <TouchableOpacity activeOpacity={0.8} style={styles.searchWrap} onPress={() => navigation.navigate('ChatSearch')}><View style={[styles.searchBox, { backgroundColor: C.card }]}><Ionicons name="search" size={19} color={C.placeholder} /><Text style={[styles.searchPlaceholder, { color: C.placeholder }]}>Search messages, friends</Text><Ionicons name="qr-code-outline" size={20} color={C.placeholder} /></View></TouchableOpacity>
        <FlatList data={filteredChats} ListHeaderComponent={<><View style={[styles.inviteCard, { backgroundColor: isDark ? '#1A0F1F' : '#F3EFFC', borderColor: ACCENT }]}><View style={{ flex: 1 }}><Text style={[styles.inviteTitle, { color: C.text }]}>Invite Friends & Earn</Text><Text style={[styles.inviteSub, { color: C.sub }]}>Har friend pe 50 Coins + 7 Days Premium FREE</Text></View><TouchableOpacity style={[styles.inviteBtn, { backgroundColor: ACCENT }]} onPress={inviteFriend}><Text style={styles.inviteBtnText}>Invite</Text></TouchableOpacity></View><TouchableOpacity style={[styles.premiumCard, { backgroundColor: C.card }]} activeOpacity={0.9} onPress={onPremiumPress}><Ionicons name="diamond" size={22} color="#FFD700" /><View style={{ flex: 1, marginLeft: 10 }}><Text style={[styles.premiumTitle, { color: C.text }]}>Go Premium - ₹99/mo</Text><Text style={[styles.premiumSub, { color: C.sub }]}>No Ads • Blue Tick • HD Video • Extra Features</Text></View><Ionicons name="chevron-forward" size={20} color={C.text} /></TouchableOpacity><View style={styles.sectionHead}><Text style={[styles.sectionTitle, { color: C.text }]}>People You May Know</Text><Text style={[styles.seeAll, { color: ACCENT }]}>See All</Text></View><FlatList data={suggested} renderItem={renderSuggested} keyExtractor={(i, index) => String(i.id || i.username || '') + '-' + index} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 10 }} /><Text style={[styles.sectionTitle, { paddingHorizontal: 16, marginTop: 8, color: C.text }]}>Recent Chats</Text>{filteredChats.length === 0 && !search.trim() && renderEmpty()}{filteredChats.length === 0 && search.trim() !== '' && (<View style={styles.emptyBox}><Text style={[styles.emptyTitle, { color: C.text }]}>No results</Text><Text style={[styles.emptySub, { color: C.sub }]}>"{search}" se koi chat nahi mili</Text></View>)}</>} renderItem={renderChat} keyExtractor={(item, index) => String(item.id || item.username || '') + '-' + index} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }} />
        <Modal visible={showAdd} transparent animationType="slide"><View style={styles.modalBg}><View style={[styles.modalBox, { backgroundColor: C.card2 }]}><View style={styles.modalHandle} /><Text style={[styles.modalTitle, { color: C.text }]}>Add New Friend</Text><Text style={[styles.modalSub, { color: C.sub }]}>Apne dost ko kaise jodna chahte ho?</Text><TouchableOpacity style={[styles.modalOption, { backgroundColor: C.card }]} onPress={() => { setShowAdd(false); navigation.navigate('NewChat'); }}><Ionicons name="at" size={22} color={C.text} /><View style={{ flex: 1, marginLeft: 12 }}><Text style={[styles.optTitle, { color: C.text }]}>By Username</Text><Text style={[styles.optSub, { color: C.sub }]}>Username se Search karke jodo</Text></View><Ionicons name="chevron-forward" size={18} color="#888" /></TouchableOpacity><TouchableOpacity style={[styles.modalOption, { backgroundColor: C.card }]} onPress={() => { setShowAdd(false); inviteFriend(); }}><Ionicons name="share-social" size={22} color={C.text} /><View style={{ flex: 1, marginLeft: 12 }}><Text style={[styles.optTitle, { color: C.text }]}>Invite Link</Text><Text style={[styles.optSub, { color: C.sub }]}>WhatsApp / Instagram pe bhejo</Text></View><Ionicons name="chevron-forward" size={18} color="#888" /></TouchableOpacity><TouchableOpacity style={[styles.modalOption, { backgroundColor: C.card }]} onPress={() => { setShowAdd(false); Alert.alert('QR', 'QR Scan karo'); }}><Ionicons name="qr-code" size={22} color={C.text} /><View style={{ flex: 1, marginLeft: 12 }}><Text style={[styles.optTitle, { color: C.text }]}>Scan QR Code</Text><Text style={[styles.optSub, { color: C.sub }]}>Samne wale ka QR scan karo</Text></View><Ionicons name="chevron-forward" size={18} color="#888" /></TouchableOpacity><TouchableOpacity style={[styles.closeBtn, { backgroundColor: C.card }]} onPress={() => setShowAdd(false)}><Text style={[styles.closeText, { color: C.text }]}>Close</Text></TouchableOpacity><View style={{ height: 20 }} /></View></View></Modal>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, ACCENT, C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg }, container: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 720 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 14 }, title: { color: C.text, fontSize: 30, fontWeight: '800' }, iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  searchWrap: { paddingHorizontal: 16, marginBottom: 14 }, searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 12, height: 48, gap: 8 }, searchPlaceholder: { flex: 1, color: C.placeholder, fontSize: 15 },
  inviteCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? '#1A0F1F' : '#F3EFFC', borderWidth: 1, borderColor: ACCENT, marginHorizontal: 16, borderRadius: 16, padding: 14, marginBottom: 10 }, inviteTitle: { color: C.text, fontSize: 16, fontWeight: '700' }, inviteSub: { color: C.sub, fontSize: 12, marginTop: 3 }, inviteBtn: { backgroundColor: ACCENT, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 20 }, inviteBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  premiumCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, marginHorizontal: 16, borderRadius: 16, padding: 14, marginBottom: 16 }, premiumTitle: { color: C.text, fontSize: 15, fontWeight: '700' }, premiumSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 10 }, sectionTitle: { color: C.text, fontSize: 17, fontWeight: '700' }, seeAll: { color: ACCENT, fontSize: 13, fontWeight: '600' },
  suggestCard: { width: 140, backgroundColor: C.card, borderRadius: 16, padding: 12, marginRight: 10, alignItems: 'center' }, suggestAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#D9D9D9', alignItems: 'center', justifyContent: 'center' }, suggestName: { color: C.text, fontSize: 14, fontWeight: '600', marginTop: 8 }, suggestMutual: { color: C.sub, fontSize: 11, marginTop: 2 }, activeText: { fontSize: 10, fontWeight: '700', marginTop: 3 },
  addBtn: { backgroundColor: ACCENT, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginTop: 10 }, addedBtn: { backgroundColor: '#2E2E2E' }, addBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' }, msgBtn: { marginTop: 8 }, msgBtnText: { fontSize: 12, fontWeight: '700' },
  chatRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13 }, avatarWrap: { position: 'relative' }, avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center' }, onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 13, height: 13, borderRadius: 7, backgroundColor: '#34C759', borderWidth: 2, borderColor: C.bg }, statusDot: { position: 'absolute', bottom: 2, right: 2, width: 13, height: 13, borderRadius: 7, borderWidth: 2 }, activeSmall: { fontSize: 10, fontWeight: '700', marginTop: 2 },
  chatTextWrap: { flex: 1, marginLeft: 14 }, chatTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, chatName: { color: C.text, fontSize: 17, fontWeight: '700' }, chatTime: { color: C.sub, fontSize: 12, marginLeft: 8 }, chatBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }, chatMsg: { color: C.sub2, fontSize: 14, flex: 1 }, badge: { backgroundColor: ACCENT, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginLeft: 8 }, badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 30, paddingHorizontal: 20 }, emptyCircle: { width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center' }, emptyTitle: { fontSize: 19, fontWeight: '800', marginTop: 14 }, emptySub: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 18 }, emptyBtn: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 25, marginTop: 16 }, emptyBtnText: { color: '#fff', fontWeight: '800' }, emptyBtn2: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 25, marginTop: 10 }, emptyBtn2Text: { fontWeight: '700' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', paddingBottom: 56 }, modalBox: { backgroundColor: C.card2, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 30 }, modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#444', alignSelf: 'center', marginBottom: 16 }, modalTitle: { color: C.text, fontSize: 20, fontWeight: '800', textAlign: 'center' }, modalSub: { color: C.sub, fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 18 }, modalOption: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 10 }, optTitle: { color: C.text, fontSize: 15, fontWeight: '600' }, optSub: { color: C.sub, fontSize: 12 }, closeBtn: { backgroundColor: C.card, borderRadius: 12, padding: 13, alignItems: 'center', marginTop: 6 }, closeText: { color: C.text, fontWeight: '700' },
});