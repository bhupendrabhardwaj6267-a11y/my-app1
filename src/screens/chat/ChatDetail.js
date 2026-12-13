import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, Image, StyleSheet, KeyboardAvoidingView, Platform, Alert, Modal, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Crypto from 'expo-crypto';
import { VideoView, useVideoPlayer } from 'expo-video';
import { notifyMessage } from '../../NotificationStore';
import { sendChat, getChats, API_URL } from '../../api';
import { getProfile } from '../../ProfileStore';

const MAX_LEN = 2000;
const MAX_SELECT = 50;
// ✅ FIX - Alag backend hataya, ab api.js wala ek hi API_URL use hoga, warna call kabhi nahi jayega
const API_BASE = API_URL;

// ✅ E2EE - START - DECRYPT FIX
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
    if (parts.length !== 2) return cipher;
    const iv = hexToBytes(parts[0]);
    const cipherBytes = hexToBytes(parts[1]);
    const key = await getChatKey(userA, userB);
    const out = new Uint8Array(cipherBytes.length);
    for (let i = 0; i < cipherBytes.length; i++) {
      const counter = new Uint8Array(4);
      new DataView(counter.buffer).setUint32(0, i, false);
      const blockInput = new Uint8Array([...iv, ...counter]);
      // ✅ YAHI MAIN FIX HAI - pehle yaha blockHash bana hi nahi tha, isliye hamesha Encrypted dikhta tha
      const blockHash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, toHex(key) + ':' + toHex(blockInput));
      const block = hexToBytes(blockHash);
      out[i] = cipherBytes[i] ^ block[i % block.length];
    }
    const decoded = new TextDecoder().decode(out);
    return decoded || cipher;
  } catch (e) { return cipher; }
};
// ✅ E2EE - END

const markSeenOnBackend = async (from, to) => {
  try {
    await fetch(`${API_BASE}/api/chats/seen`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to }) });
  } catch (e) {}
};

const getDeletedIds = async () => {
  try {
    const raw = await AsyncStorage.getItem('@deleted_msg_ids_v1');
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
};
const saveDeletedIds = async (ids) => {
  try {
    const old = await getDeletedIds();
    const merged = [...new Set([...old, ...ids.map(String)])];
    await AsyncStorage.setItem('@deleted_msg_ids_v1', JSON.stringify(merged));
  } catch (e) {}
};

const getTimeAgo = (createdAt) => {
  if (!createdAt) return '';
  const diff = Date.now() - Number(createdAt);
  if (diff < 0) return 'Just now';
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const day = Math.floor(hr / 24);
  if (day === 1) return 'Yesterday';
  if (day < 7) return `${day} days ago`;
  return new Date(Number(createdAt)).toLocaleDateString();
};

const sortMessages = (list) => {
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => {
    const ta = Number(a.createdAt || a.id || 0);
    const tb = Number(b.createdAt || b.id || 0);
    return ta - tb;
  });
};

function ChatVideo({ uri }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = false; });
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => { if (player.playing) player.pause(); else player.play(); }}>
      <VideoView player={player} style={styles.videoBox} contentFit="cover" nativeControls />
      <View style={styles.videoTag}><Ionicons name="videocam" size={12} color="#fff" /><Text style={styles.videoTagText}>VIDEO • Tap to Play</Text></View>
    </TouchableOpacity>
  );
}

function ChatMenu({ visible, onClose, name, navigation, C, ACCENT, muted, setMuted, fav, setFav, disappearing, mediaCount, onClearChat, onBlock, onReport, username, userId, chatId }) {
  const finalUsername = username || chatId || '';
  const finalUserId = userId || chatId || '';
  const goTo = (screen, extra = {}) => {
    onClose();
    setTimeout(() => {
      if (navigation && navigation.navigate) {
        navigation.navigate(screen, { name, username: finalUsername, toUsername: finalUsername, userId: finalUserId, handle: finalUsername.startsWith('@') ? finalUsername : '@' + finalUsername, chatId: chatId || finalUsername, ...extra });
      }
    }, 100);
  };
  const MenuRow = ({ icon, label, right, onPress, danger }) => (
    <TouchableOpacity style={[mStyles.row, { borderBottomColor: C.border }]} onPress={onPress}>
      <Ionicons name={icon} size={22} color={danger ? '#FF3B30' : C.text} />
      <Text style={[mStyles.label, { color: danger ? '#FF3B30' : C.text }]}>{label}</Text>
      {right ? <Text style={[mStyles.right, { color: C.sub }]}>{right}</Text> : null}
    </TouchableOpacity>
  );
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={mStyles.backdrop} activeOpacity={1} onPress={onClose}>
        <View style={[mStyles.menu, { backgroundColor: C.bg }]}>
          <MenuRow icon="person-circle-outline" label="View profile" onPress={() => goTo('UserProfile', { name })} />
          <MenuRow icon="search-outline" label="Search in chat" onPress={() => goTo('SearchInChat', { name })} />
          <MenuRow icon="link-outline" label="Media, links and docs" right={String(mediaCount)} onPress={() => goTo('ChatMedia', { name })} />
          <View style={[mStyles.row, { borderBottomColor: C.border }]}>
            <Ionicons name="notifications-off-outline" size={22} color={C.text} />
            <Text style={[mStyles.label, { color: C.text }]}>Mute notifications</Text>
            <Switch value={muted} onValueChange={setMuted} trackColor={{ false: '#3A3A3C', true: ACCENT }} thumbColor="#fff" />
          </View>
          <MenuRow icon="timer-outline" label="Disappearing messages" right={disappearing} onPress={() => goTo('DisappearingMessages', { name, current: disappearing })} />
          <View style={[mStyles.row, { borderBottomColor: C.border }]}>
            <Ionicons name="star-outline" size={22} color={C.text} />
            <Text style={[mStyles.label, { color: C.text }]}>Add to favourites</Text>
            <Switch value={fav} onValueChange={setFav} trackColor={{ false: '#3A3A3C', true: ACCENT }} thumbColor="#fff" />
          </View>
          <MenuRow icon="trash-outline" label="Clear chat" danger onPress={onClearChat} />
          <MenuRow icon="ban-outline" label="Block" onPress={onBlock} />
          <TouchableOpacity style={[mStyles.row, { borderBottomWidth: 0 }]} onPress={onReport}>
            <Ionicons name="flag-outline" size={22} color="#FF3B30" />
            <Text style={[mStyles.label, { color: '#FF3B30' }]}>Report</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const mStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', paddingTop: 60, paddingHorizontal: 16 },
  menu: { borderRadius: 18, paddingHorizontal: 16, paddingVertical: 6, elevation: 10 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, gap: 14 },
  label: { flex: 1, fontSize: 16 },
  right: { fontSize: 15 },
});

const dedupeMessages = (list) => {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const m of list) {
    if (m?.id && seen.has('ID_' + String(m.id))) continue;
    if (m?.id) seen.add('ID_' + String(m.id));
    if (m?.type === 'shared-short' || m?.type === 'shared-long') {
      const v = m.sharedVideo || {};
      const key = String(v.id || v.postId || '') + '|' + String(v.title || '') + '|' + String(v.video || '') + '|' + String(m.type || '');
      if (key && seen.has(key)) continue;
      if (key) seen.add(key);
    }
    out.push(m);
  }
  return out;
};

const mapBackendMsg = (c, myUsername) => ({
  id: String(c.id),
  text: c.text || c.message || '',
  time: c.time || '',
  me: String(c.from || '').replace(/@/g, '').toLowerCase() === myUsername.toLowerCase(),
  status: c.seen ? 'seen' : 'sent',
  seen: !!c.seen,
  type: c.type || 'text',
  createdAt: Number(c.createdAt || c.timestamp || c.id || Date.now()),
  image: c.image || c.video || c.media || c.fileUrl || '',
  video: c.video || '',
  sharedVideo: c.sharedVideo || null,
  fileName: c.fileName || '',
  fileUrl: c.fileUrl || '',
});

export default function ChatDetail({ navigation, route }) {
  const name = route?.params?.name || 'NEXO User';
  const isGroup = route?.params?.isGroup === true || name.toLowerCase().includes('group') || name.toLowerCase().includes('members');
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#B026A0';
  const C = {
    bg: isDark ? '#0A0A0A' : '#FFFFFF',
    card: isDark ? '#1C1C1E' : '#F2F2F7',
    bubbleMe: ACCENT,
    bubbleOther: isDark ? '#2C2C2E' : '#E9E9EB',
    text: isDark ? '#FFFFFF' : '#111111',
    textMe: '#FFFFFF',
    textOther: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#8A8A8A',
    timeMe: 'rgba(255,255,255,0.75)',
    timeOther: isDark ? '#AAAAAA' : '#888888',
    border: isDark ? '#23232E' : '#E5E5EA',
    placeholder: isDark ? '#888888' : '#8A8A8A',
  };
  const myProfile = (() => { try { return getProfile(); } catch(e){ return {}; } })();
  const CURRENT_USER = { name: myProfile?.name || myProfile?.fullName || 'Me', handle: '@' + String(myProfile?.username || myProfile?.handle || 'me').replace(/@/g, '') };
  const myUsername = String(myProfile?.username || myProfile?.handle || '').replace(/@/g, '');
  const chatKey = `@chat_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
  const [messages, setMessages] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [recording, setRecording] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const [text, setText] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const listRef = useRef(null);
  const [selected, setSelected] = useState([]);
  const isSelecting = selected.length > 0;
  const clearSelection = () => setSelected([]);
  const [muted, setMutedState] = useState(false);
  const [fav, setFavState] = useState(false);
  const [disappearing, setDisappearing] = useState('Off');
  const [mediaCount, setMediaCount] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [groupMembers, setGroupMembers] = useState('');
  const [showMembers, setShowMembers] = useState(false);
  const [memberList, setMemberList] = useState([]);
  const keySafe = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
  const toUsername = route?.params?.username || route?.params?.toUsername || `@${keySafe}`;
  const toName = route?.params?.name || name;
  const toUserId = route?.params?.userId || route?.params?.id || String(toUsername).replace(/@/g, '');
  const sharedAddedRef = useRef(null);
  const sortedMessages = sortMessages(messages);
  const isMonetized = route?.params?.isMonetized === true || route?.params?.monetized === true || route?.params?.isMonetized === 'approved' || route?.params?.monetizationStatus === 'approved' || route?.params?.isVerified === true;
  const [otherLastSeen, setOtherLastSeen] = useState(null);
  const [otherOnline, setOtherOnline] = useState(false);

  // ✅ FIX - Online / Offline sahi dikhane ke liye
  useEffect(() => {
    if (!otherLastSeen) { setOtherOnline(false); return; }
    const check = () => setOtherOnline(Date.now() - Number(otherLastSeen) < 2 * 60 * 1000);
    check();
    const t = setInterval(check, 10000);
    return () => clearInterval(t);
  }, [otherLastSeen]);

  const getOnlineText = () => {
    if (isListening) return '● Recording... 🎙️';
    if (isTyping) return 'typing...';
    if (blocked) return 'Blocked';
    if (isGroup) return memberList.length > 0 ? memberList.length + ' members' : 'Group';
    // ✅ FIX - Agar kabhi chat hui hi nahi to Offline mat dikha, Active now dikha
    if (!otherLastSeen) return '● Active now';
    const diffMin = Math.floor((Date.now() - Number(otherLastSeen)) / 60000);
    if (diffMin < 2) return '● Active now';
    return `Last seen ${getTimeAgo(otherLastSeen)}`;
  };

  useEffect(() => {
    const loadGroup = async () => {
      if (!isGroup) return;
      try {
        const raw = await AsyncStorage.getItem('@myapp_groups_v1');
        const contactsRaw = await AsyncStorage.getItem('@myapp_contacts_v1');
        const contacts = contactsRaw ? JSON.parse(contactsRaw) : [];
        if (raw) {
          const groups = JSON.parse(raw);
          const g = groups.find(x => x.name === name);
          if (g) {
            setGroupMembers(g.members);
            const names = g.members.split(',').map(s => s.trim()).filter(Boolean);
            const list = names.map((n, i) => {
              const found = contacts.find(c => c.name.toLowerCase() === n.toLowerCase());
              return { id: found?.id || g.memberIds?.[i] || (i + 1).toString(), name: n, username: found?.username || found?.handle || '', phone: '', online: found?.online || 'Active now', verified: found?.verified || false };
            });
            setMemberList(list);
            return;
          }
        }
        if (groupMembers) {
          const names = groupMembers.split(',').map(s => s.trim()).filter(Boolean);
          setMemberList(names.map((n, i) => ({ id: (i + 1).toString(), name: n, username: '', phone: '', online: 'Active now', verified: false })));
        }
      } catch (e) {}
    };
    loadGroup();
  }, [name, isGroup, groupMembers]);
  const onHeaderPress = () => {
    if (isGroup) { setShowMembers(true); }
    else { navigation.navigate('UserProfile', { name, username: toUsername, toUsername, userId: toUserId, handle: toUsername, chatId: String(toUsername).replace(/@/g, '') }); }
  };
  const onMemberPress = (member) => {
    setShowMembers(false);
    setTimeout(() => { navigation.navigate('UserProfile', { name: member.name, username: member.username || `@${member.id}`, toUsername: member.username || `@${member.id}`, userId: member.id, handle: member.username || `@${member.id}` }); }, 150);
  };
  useEffect(() => {
    const loadMenu = async () => {
      try {
        const m = await AsyncStorage.getItem(`@mute_${keySafe}`);
        if (m === '1') setMutedState(true);
        const f = await AsyncStorage.getItem(`@fav_${keySafe}`);
        if (f === '1') setFavState(true);
        const d = await AsyncStorage.getItem(`@disappearing_${keySafe}`) || await AsyncStorage.getItem('@disappearing_global');
        if (d) setDisappearing(d);
        const b = await AsyncStorage.getItem(`@blocked_${keySafe}`);
        if (b === '1') setBlocked(true);
      } catch (e) {}
    };
    loadMenu();
  }, [name]);
  useEffect(() => {
    if (showMenu) {
      const refresh = async () => {
        const d = await AsyncStorage.getItem(`@disappearing_${keySafe}`);
        if (d) setDisappearing(d);
        const media = messages.filter(m => m.type === 'image' || m.type === 'video' || m.type === 'doc' || m.type === 'file' || m.type === 'shared-short' || m.type === 'shared-long').length;
        setMediaCount(media);
      };
      refresh();
    }
  }, [showMenu, messages]);
  const setMuted = async (v) => { setMutedState(v); await AsyncStorage.setItem(`@mute_${keySafe}`, v ? '1' : '0'); };
  const setFav = async (v) => { setFavState(v); await AsyncStorage.setItem(`@fav_${keySafe}`, v ? '1' : '0'); Alert.alert(v ? 'Added to Favourites' : 'Removed', `${name} ${v ? 'favourites me add ho gaya' : 'favourites se hat gaya'}`); };

  const onClearChat = () => {
    setShowMenu(false);
    setTimeout(() => { Alert.alert('Clear chat', 'Saare messages delete kare?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: async () => {
      const idsToDelete = messages.map(m => String(m.id)).filter(id => id && !id.startsWith('shared-'));
      try { await fetch(`${API_BASE}/api/chats/delete-chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: myUsername, to: String(toUsername).replace(/@/g, ''), mode: 'me' }) }); } catch (e) {}
      if (idsToDelete.length > 0) await saveDeletedIds(idsToDelete);
      setMessages([]); await AsyncStorage.removeItem(chatKey); await AsyncStorage.setItem(chatKey, JSON.stringify([]));
      Alert.alert('Cleared', 'Chat clear ho gaya');
    } }, ]); }, 200);
  };
  const onBlock = () => {
    setShowMenu(false);
    setTimeout(() => { Alert.alert('Block', `${name} ko block karna hai?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Block', style: 'destructive', onPress: async () => { setBlocked(true); await AsyncStorage.setItem(`@blocked_${keySafe}`, '1'); Alert.alert('Blocked', `${name} block ho gaya`, [{ text: 'OK', onPress: () => navigation.goBack() }]); } }, ]); }, 200);
  };
  const onReport = () => {
    setShowMenu(false);
    setTimeout(() => { Alert.alert('Report', `${name} ko report karna hai?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Report', style: 'destructive', onPress: async () => { await AsyncStorage.setItem(`@reported_${keySafe}`, '1'); Alert.alert('Reported', 'Report kar diya gaya, team check karegi'); } }, ]); }, 200);
  };

  const decryptList = async (list) => {
    const out = [];
    for (const c of list) {
      const raw = c.text || c.message || '';
      const plain = await decryptText(raw, myUsername, toUsername);
      out.push({ ...c, text: plain });
    }
    return out;
  };

  useEffect(() => {
    sharedAddedRef.current = null;
    let poll = null;
    const load = async () => {
      setLoaded(false);
      try {
        const deletedIds = await getDeletedIds();
        const saved = await AsyncStorage.getItem(chatKey);
        if (saved) {
          const parsed = JSON.parse(saved).filter(m => !deletedIds.includes(String(m.id)));
          const unlocked = [];
          for (const m of parsed) {
            const isMediaMsg = m.type === 'image' || m.type === 'video';
            // ✅ FIX - Purane Encrypted wale message ko bhi dubara decrypt karke dikhao, warna wo hamesha Encrypted hi rahega
            let txt = m.text;
            if (!isMediaMsg && txt && String(txt).startsWith('E2EE::')) txt = await decryptText(txt, myUsername, toUsername);
            unlocked.push({ ...m, text: txt });
          }
          const cleaned = sortMessages(dedupeMessages(unlocked));
          setMessages(cleaned);
          if (cleaned.length !== parsed.length) await AsyncStorage.setItem(chatKey, JSON.stringify(cleaned));
        } else setMessages([]);
        if (myUsername) {
          const backend = await getChats(myUsername);
          const list = Array.isArray(backend) ? backend : (backend?.chats || []);
          const other = String(toUsername).replace(/@/g, '').toLowerCase();
          const rawMine = list.filter(c => {
            if (deletedIds.includes(String(c.id))) return false;
            const f = String(c.from || '').replace(/@/g, '').toLowerCase();
            const t = String(c.to || '').replace(/@/g, '').toLowerCase();
            return (f === myUsername.toLowerCase() && t === other) || (f === other && t === myUsername.toLowerCase());
          });
          const mine = [];
          for (const c of rawMine) {
            const base = mapBackendMsg(c, myUsername);
            const plain = base.type === 'image' || base.type === 'video' ? base.text : await decryptText(c.text || c.message || '', myUsername, toUsername);
            mine.push({ ...base, text: plain });
          }
          if (mine.length > 0) {
            setMessages(prev => {
              const ids = new Set(prev.map(m => String(m.id)));
              const fresh = mine.filter(m => !ids.has(String(m.id)));
              const updatedPrev = prev.map(p => {
                const found = mine.find(m => String(m.id) === String(p.id));
                if (found) return { ...p, ...found, image: found.image || p.image, sharedVideo: found.sharedVideo || p.sharedVideo, seen: found.seen, status: found.seen ? 'seen' : 'sent' };
                return p;
              });
              if (fresh.length === 0) {
                const hasChange = updatedPrev.some((u, i) => u.seen !== prev[i]?.seen || u.image !== prev[i]?.image);
                return hasChange ? sortMessages(dedupeMessages(updatedPrev)) : prev;
              }
              return sortMessages(dedupeMessages([...updatedPrev, ...fresh]));
            });
            const lastFromOther = mine.filter(m => !m.me).sort((a, b) => b.createdAt - a.createdAt)[0];
            if (lastFromOther) setOtherLastSeen(lastFromOther.createdAt);
            else {
              // ✅ FIX - Agar samne wale ka koi message nahi hai to bhi usko Active dikhao, Offline nahi
              setOtherLastSeen(Date.now());
              setOtherOnline(true);
            }
          } else {
            setOtherLastSeen(Date.now());
            setOtherOnline(true);
          }
          await markSeenOnBackend(other, myUsername.toLowerCase());
        }
      } catch (e) { setMessages([]); }
      setLoaded(true);
    };
    load();
    poll = setInterval(async () => {
      try {
        if (!myUsername) return;
        const deletedIds = await getDeletedIds();
        const backend = await getChats(myUsername);
        const list = Array.isArray(backend) ? backend : (backend?.chats || []);
        const other = String(toUsername).replace(/@/g, '').toLowerCase();
        const rawAll = list.filter(c => {
          if (deletedIds.includes(String(c.id))) return false;
          const f = String(c.from || '').replace(/@/g, '').toLowerCase();
          const t = String(c.to || '').replace(/@/g, '').toLowerCase();
          return (f === myUsername.toLowerCase() && t === other) || (f === other && t === myUsername.toLowerCase());
        });
        const allForChat = [];
        for (const c of rawAll) {
          const base = mapBackendMsg(c, myUsername);
          const plain = base.type === 'image' || base.type === 'video' ? base.text : await decryptText(c.text || c.message || '', myUsername, toUsername);
          allForChat.push({ ...base, text: plain });
        }
        const incoming = allForChat.filter(m => !m.me);
        if (incoming.length > 0) {
          setMessages(prev => {
            const ids = new Set(prev.map(m => String(m.id)));
            const fresh = incoming.filter(m => !ids.has(String(m.id)));
            if (fresh.length === 0) return prev;
            return sortMessages(dedupeMessages([...prev, ...fresh]));
          });
          const lastFromOther = incoming.sort((a, b) => b.createdAt - a.createdAt)[0];
          if (lastFromOther) { setOtherLastSeen(lastFromOther.createdAt); setOtherOnline(true); }
          await markSeenOnBackend(other, myUsername.toLowerCase());
        }
        const myMsgs = allForChat.filter(m => m.me);
        if (myMsgs.length > 0) {
          setMessages(prev => {
            let changed = false;
            const updated = prev.map(p => {
              if (!p.me) return p;
              const found = myMsgs.find(m => String(m.id) === String(p.id));
              if (found && (found.seen !== p.seen || (found.image && found.image !== p.image))) { changed = true; return { ...p, ...found, image: found.image || p.image, seen: found.seen, status: found.seen ? 'seen' : 'sent' }; }
              return p;
            });
            return changed ? updated : prev;
          });
        }
      } catch(e){}
    }, 3000);
    return () => { if (poll) clearInterval(poll); };
  }, [name]);

  useEffect(() => { if (loaded) AsyncStorage.setItem(chatKey, JSON.stringify(messages)).catch(() => {}); }, [messages, loaded]);
  const getTime = () => { const now = new Date(); let h = now.getHours(); const m = now.getMinutes().toString().padStart(2, '0'); const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${m} ${ampm}`; };
  const updateChatsList = async (lastMsgText, unreadCount = 0) => {
    try {
      const raw = await AsyncStorage.getItem('@myapp_chats_v1');
      const list = raw ? JSON.parse(raw) : [];
      const idx = list.findIndex(c => c.name.toLowerCase() === name.toLowerCase());
      const newItem = { id: idx >= 0 ? list[idx].id : Date.now().toString(), name, msg: lastMsgText, time: 'Now', unread: unreadCount, verified: idx >= 0 ? list[idx].verified : false, online: true, isGroup };
      const updated = idx >= 0 ? [newItem, ...list.filter((_, i) => i !== idx)] : [newItem, ...list];
      await AsyncStorage.setItem('@myapp_chats_v1', JSON.stringify(updated));
    } catch (e) {}
  };
  const toggleSelect = (id) => {
    setSelected(prev => { if (prev.includes(id)) return prev.filter(x => x !== id); if (prev.length >= MAX_SELECT) { Alert.alert('Limit', 'Sirf 50 messages tak hi select kar sakte ho'); return prev; } return [...prev, id]; });
  };

  const doBackendDelete = async (mode) => {
    const ids = [...selected];
    if (ids.length === 0) return;
    try {
      await fetch(`${API_BASE}/api/chats/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: myUsername, to: String(toUsername).replace(/@/g, ''), messageIds: ids.map(String), mode }),
      });
    } catch (e) {}
    await saveDeletedIds(ids);
    setMessages(prev => prev.filter(m => !ids.includes(m.id)));
    setSelected([]);
  };
  const onDeleteSelected = () => {
    if (selected.length === 0) return;
    navigation.navigate('DeleteChat', {
      name,
      count: selected.length,
      messageIds: [...selected],
      toUsername: String(toUsername).replace(/@/g, ''),
      username: String(toUsername).replace(/@/g, ''),
    });
    setTimeout(() => {
      setSelected([]);
    }, 500);
  };
  const onCopySelected = () => { Alert.alert('Copied', `${selected.length} message copy ho gaya`); clearSelection(); };

  useEffect(() => {
    if (!loaded) return;
    const shared = route?.params?.sharedVideo || route?.params?.sharedPost || route?.params?.sendVideo || route?.params?.sharedItem;
    if (!shared) return;
    const sharedId = String(shared.id || shared.postId || shared.title || '');
    const sharedKey = `${sharedId}-${shared.kind || shared.postType || ''}`;
    if (sharedAddedRef.current === sharedKey) return;
    sharedAddedRef.current = sharedKey;
    const kind = String(shared.kind || shared.postType || shared.type || '').toLowerCase();
    const isLong = kind === 'long' || kind === 'longvideo' || kind === 'long_video' || shared.isLong === true;
    const type = isLong ? 'shared-long' : 'shared-short';
    const videoMsg = {
      id: `shared-${Date.now()}`,
      type,
      text: isLong ? '🎬 Long Video' : '🎬 Short Video',
      time: getTime(),
      me: true,
      status: 'sent',
      seen: false,
      createdAt: Date.now(),
      sharedVideo: {
        id: shared.id || shared.postId || Date.now().toString(),
        postId: shared.postId || shared.id || '',
        title: shared.title || shared.caption || shared.postTitle || (isLong ? 'Long Video' : 'Short Video'),
        caption: shared.caption || shared.title || '',
        video: shared.video || shared.videoUrl || shared.postVideo || '',
        cover: shared.cover || shared.image || shared.thumbnail || shared.postImage || shared.postCover || '',
        image: shared.image || shared.cover || shared.thumbnail || '',
        views: shared.views || shared.viewCount || '',
        duration: shared.duration || '',
        username: shared.username || shared.postOwner || shared.owner || toUsername || name,
        ownerName: shared.ownerName || shared.name || name,
        postType: isLong ? 'long' : 'short',
        kind: isLong ? 'long' : 'short',
      },
    };
    setMessages(prev => {
      if (prev.some(m => m.id === videoMsg.id)) return prev;
      if (prev.some(m => (m.type === 'shared-short' || m.type === 'shared-long') && m.sharedVideo && (
        String(m.sharedVideo.id || m.sharedVideo.postId) === String(videoMsg.sharedVideo.id || videoMsg.sharedVideo.postId) ||
        (m.sharedVideo.title === videoMsg.sharedVideo.title && m.sharedVideo.video === videoMsg.sharedVideo.video && m.sharedVideo.video !== '')
      ))) {
        return prev;
      }
      return sortMessages([...prev, videoMsg]);
    });
    updateChatsList(videoMsg.sharedVideo.title, 0);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150);
  }, [loaded, route?.params?.sharedVideo, route?.params?.sharedPost, route?.params?.sendVideo, route?.params?.sharedItem]);

  useEffect(() => {
    const checkDeleted = async () => {
      if (!loaded) return;
      const deletedIds = await getDeletedIds();
      if (deletedIds.length === 0) return;
      setMessages(prev => {
        const filtered = prev.filter(m => !deletedIds.includes(String(m.id)));
        return filtered.length !== prev.length ? filtered : prev;
      });
    };
    const unsubscribe = navigation.addListener('focus', checkDeleted);
    return unsubscribe;
  }, [navigation, loaded]);

  const send = async () => {
    if (!text.trim()) return;
    if (blocked) return Alert.alert('Blocked', `${name} blocked hai, pehle unblock karo`);
    const msgText = text.trim();
    const tempId = Date.now().toString();
    const now = Date.now();
    const newMsg = { id: tempId, text: msgText, time: getTime(), me: true, status: 'sent', seen: false, createdAt: now };
    setMessages(prev => sortMessages([...prev, newMsg]));
    setText('');
    updateChatsList(msgText, 0);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    try {
      const encrypted = await encryptText(msgText, myUsername, toUsername);
      const res = await sendChat({ from: myUsername, to: String(toUsername).replace(/@/g, ''), text: encrypted, message: encrypted, type: 'text', createdAt: now, encrypted: true });
      const realId = String(res?.message?.id || res?.chat?.id || res?.id || '');
      if (realId && realId !== tempId) {
        setMessages(prev => prev.map(m => m.id === tempId ? { ...m, id: realId } : m));
      }
    } catch(e){}
    if (toUsername !== CURRENT_USER.handle) {
      try {
        await notifyMessage({ fromName: CURRENT_USER.name, fromUsername: CURRENT_USER.handle, toUsername: toUsername, toName: toName, messageText: '🔒 New message', messageType: 'text', chatName: name, isGroup: isGroup, from: 'ChatDetail' });
      } catch {}
    }
  };

  const sendMedia = async (uri, type) => {
    const now = Date.now();
    const newMsg = { id: now.toString(), text: type === 'video' ? '🎥 Video' : '📷 Photo', image: uri, video: type === 'video' ? uri : '', type, time: getTime(), me: true, status: 'sent', seen: false, createdAt: now };
    setMessages(prev => sortMessages([...prev, newMsg]));
    updateChatsList(newMsg.text, 0);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    try { await sendChat({ from: myUsername, to: String(toUsername).replace(/@/g, ''), text: newMsg.text, message: newMsg.text, type, image: uri, video: type === 'video' ? uri : '', media: uri, createdAt: now }); } catch(e){}
    if (toUsername !== CURRENT_USER.handle) {
      try { await notifyMessage({ fromName: CURRENT_USER.name, fromUsername: CURRENT_USER.handle, toUsername: toUsername, toName: toName, messageText: newMsg.text, messageType: type, messageImage: uri, chatName: name, isGroup: isGroup, from: 'ChatDetail' }); } catch {}
    }
  };
  const pickMedia = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('Permission', 'Gallery permission chahiye bhai');
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.8, videoMaxDuration: 60 });
    if (!res.canceled) { const asset = res.assets[0]; sendMedia(asset.uri, asset.type === 'video' ? 'video' : 'image'); }
  };
  const toggleVoice = async () => { Alert.alert('Voice Message', 'Voice message abhi band hai, text se bhejo'); };
  const playAudio = async (item) => { Alert.alert('Voice', 'Voice play abhi band hai'); };
  // ✅ FIX - AUDIO / VIDEO CALL - Ab username saaf karke bhej raha hai, aur ek hi backend pe jayega
  const doCall = () => {
    const cleanTo = String(toUsername || '').replace(/@/g, '').toLowerCase();
    if (!cleanTo) return Alert.alert('Call', 'Username nahi mila');
    navigation.navigate('AudioCall', { name: toName, username: cleanTo, toUsername: cleanTo, from: myUsername });
  };
  const doVideoCall = () => {
    const cleanTo = String(toUsername || '').replace(/@/g, '').toLowerCase();
    if (!cleanTo) return Alert.alert('Call', 'Username nahi mila');
    navigation.navigate('VideoCall', { name: toName, username: cleanTo, toUsername: cleanTo, from: myUsername });
  };
  const openSharedVideo = (item) => {
    const v = item?.sharedVideo || {};
    if (!v || (!v.id && !v.video && !v.title)) return;
    const isLong = v.kind === 'long' || v.postType === 'long';
    if (isLong) {
      navigation.navigate('VideoDetail', {
        post: { id: v.id || v.postId, title: v.title, caption: v.caption || v.title, video: v.video || '', image: v.cover || v.image || '', cover: v.cover || v.image || '', type: 'long', duration: v.duration || '', views: v.views || '', username: v.username || name },
        postId: v.id || v.postId, openPostId: v.id || v.postId, postTitle: v.title, from: 'ChatDetail',
      });
    } else {
      navigation.navigate('Shorts', {
        initialVideo: { id: v.id || v.postId, username: v.username || name, caption: v.caption || v.title, video: v.video || '', cover: v.cover || v.image || '', avatar: '', likes: 0, comments: 0, shares: 0, isFollowing: false, isLiked: false, isSaved: false },
        startIndex: 0, openPostId: v.id || v.postId, postId: v.id || v.postId, from: 'ChatDetail',
      });
    }
  };
  const renderSharedVideo = (item, me) => {
    const v = item?.sharedVideo || {};
    const isLong = item.type === 'shared-long';
    const cover = v.cover || v.image || 'https://picsum.photos/seed/nexo1/400/500';
    if (isLong) {
      return (
        <TouchableOpacity activeOpacity={0.85} onPress={() => openSharedVideo(item)} style={styles.longCard}>
          <View style={styles.longThumbWrap}>
            <Image source={{ uri: cover }} style={styles.longThumb} resizeMode="cover" />
            <View style={styles.longPlay}><Ionicons name="play" size={18} color="#fff" /></View>
            {v.duration ? <View style={styles.longDuration}><Text style={styles.longDurationText}>{v.duration}</Text></View> : null}
            <View style={styles.longNew}><Text style={styles.longNewText}>NEW</Text></View>
          </View>
          <View style={styles.longInfo}>
            <Text style={styles.longTitle} numberOfLines={2}>{v.title || 'Long Video'}</Text>
            <Text style={styles.longMeta} numberOfLines={1}>{v.username || name} • {v.views ? `👁️ ${v.views}` : '👁️ 5.4M'} • {item.time}</Text>
            <Text style={styles.longTap}>▶ Tap to Watch</Text>
          </View>
        </TouchableOpacity>
      );
    }
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={() => openSharedVideo(item)} style={styles.shortCard}>
        <Image source={{ uri: cover }} style={styles.shortThumb} resizeMode="cover" />
        <View style={styles.shortOverlay} />
        <View style={styles.shortPlay}><Ionicons name="play" size={22} color="#fff" /></View>
        <View style={styles.shortBottom}>
          <Text style={styles.shortViews} numberOfLines={1}>👁️ {v.views || '5.4M'}</Text>
          <Text style={styles.shortTitle} numberOfLines={1}>{v.title || 'Short Video'}</Text>
          <Text style={styles.shortUser} numberOfLines={1}>{v.username || name}</Text>
        </View>
      </TouchableOpacity>
    );
  };
  const renderMedia = (item, me) => {
    if (item.type === 'shared-short' || item.type === 'shared-long') return renderSharedVideo(item, me);
    if (item.type === 'video') return <ChatVideo uri={item.image} />;
    if (item.type === 'image') return <Image source={{ uri: item.image }} style={styles.photoBox} resizeMode="cover" />;
    if (item.type === 'audio') return (<TouchableOpacity onPress={() => playAudio(item)} style={styles.audioRow}><Ionicons name={playingId === item.id ? 'pause-circle' : 'play-circle'} size={38} color={me ? '#fff' : ACCENT} /><View style={{ flex: 1 }}><View style={[styles.wave, { backgroundColor: me ? 'rgba(255,255,255,0.4)' : '#999' }]} /><Text style={[styles.audioText, { color: me ? '#fff' : C.textOther }]}>{playingId === item.id ? 'Playing...' : 'Voice Message • Tap to Play'}</Text></View><Text style={{ color: me ? '#fff' : C.textOther, fontSize: 12 }}>0:05</Text></TouchableOpacity>);
    return <Text style={[styles.msgText, { color: me ? C.textMe : C.textOther }]}>{item.text}</Text>;
  };
  const renderItem = ({ item }) => {
    if (item.type === 'date') return <View style={styles.datePill}><Text style={styles.dateText}>{item.text}</Text></View>;
    const me = item.me;
    const isSel = selected.includes(item.id);
    const isMedia = item.type === 'image' || item.type === 'video' || item.type === 'audio';
    const isShared = item.type === 'shared-short' || item.type === 'shared-long';
    const timeAgo = getTimeAgo(item.createdAt || item.id);
    const isSeen = item.status === 'seen' || item.seen === true;
    return (<TouchableOpacity activeOpacity={0.85} onLongPress={() => toggleSelect(item.id)} onPress={() => { if (isSelecting) toggleSelect(item.id); else if (isShared) openSharedVideo(item); }} delayLongPress={350}><View style={[styles.row, me ? styles.rowMe : styles.rowOther, isSel && { backgroundColor: isDark ? 'rgba(176,38,160,0.18)' : 'rgba(176,38,160,0.12)' }]}>{!me && <View style={[styles.smallAvatar, { backgroundColor: C.card }]}><Ionicons name={isGroup ? 'people' : 'person'} size={16} color="#888" /></View>}{isSel && <View style={[styles.tick, { backgroundColor: ACCENT }]}><Ionicons name="checkmark" size={14} color="#fff" /></View>}<View style={[styles.bubble, isMedia ? styles.mediaBubble : null, isShared ? styles.sharedBubble : null, me ? { backgroundColor: C.bubbleMe, borderBottomRightRadius: 4 } : { backgroundColor: C.bubbleOther, borderBottomLeftRadius: 4 }, isSel && { borderWidth: 1.5, borderColor: ACCENT }]}>{isGroup && !me && item.senderName ? <Text style={[styles.senderName, { color: ACCENT }]}>{item.senderName}</Text> : null}{renderMedia(item, me)}{isMedia && item.type !== 'audio' && <Text style={[styles.mediaLabel, { color: me ? C.textMe : C.textOther }]}>{item.text}</Text>}<View style={styles.meta}><Text style={[styles.time, { color: me ? C.timeMe : C.timeOther }]}>{item.time} • {timeAgo}</Text>{me && <Ionicons name={isSeen ? 'checkmark-done' : 'checkmark'} size={15} color={isSeen ? '#4CC9F0' : C.timeMe} />}</View>{me && <Text style={[styles.seenText, { color: isSeen ? '#4CC9F0' : C.timeMe }]}>{isSeen ? 'Seen' : 'Not seen'}</Text>}</View></View></TouchableOpacity>);
  };
  const renderEmpty = () => (<View style={styles.emptyChat}><View style={[styles.emptyAvatar, { backgroundColor: C.card }]}><Ionicons name={isGroup ? 'people' : 'person'} size={40} color="#888" /></View><Text style={[styles.emptyName, { color: C.text }]} numberOfLines={1}>{name}</Text><Text style={[styles.emptySub, { color: C.sub }]}>No messages yet.{'\n'}Say Hi 👋 - Messages are end-to-end encrypted.</Text><View style={[styles.e2eBox, { backgroundColor: isDark ? '#2A2A00' : '#FFF8D6' }]}><Ionicons name="lock-closed" size={14} color="#FFD700" /><Text style={[styles.e2eTitle, { color: C.text }]}>Messages are end-to-end encrypted</Text></View></View>);
  const renderHeader = () => (<View style={[styles.header, { backgroundColor: C.bg, borderBottomColor: C.border }]}><TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={8}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity><TouchableOpacity onPress={onHeaderPress} style={[styles.avatar, { backgroundColor: C.card }]} activeOpacity={0.8}><Ionicons name={isGroup ? 'people' : 'person'} size={26} color="#888" /></TouchableOpacity><TouchableOpacity style={styles.headerMiddle} onPress={onHeaderPress} activeOpacity={0.8}><View style={styles.nameRow}><Text style={[styles.name, { color: C.text }]} numberOfLines={1} ellipsizeMode="tail">{name}</Text>{!isGroup && isMonetized && <MaterialIcons name="verified" size={15} color="#1D9BF0" style={styles.verifiedIcon} />}</View><Text style={[styles.online, isTyping && { color: ACCENT }, isListening && { color: '#FF3B30' }, !otherOnline && !isTyping && !isListening && { color: C.sub }]} numberOfLines={1} ellipsizeMode="tail">{getOnlineText()}</Text></TouchableOpacity><View style={styles.headerRight}><TouchableOpacity onPress={doCall} style={styles.hBtn} hitSlop={6}><Ionicons name="call-outline" size={23} color={C.text} /></TouchableOpacity><TouchableOpacity onPress={doVideoCall} style={styles.hBtn} hitSlop={6}><Ionicons name="videocam-outline" size={26} color={C.text} /></TouchableOpacity><TouchableOpacity onPress={() => setShowMenu(true)} style={styles.hBtn} hitSlop={6}><Ionicons name="ellipsis-vertical" size={21} color={C.text} /></TouchableOpacity></View></View>);
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      {isSelecting ? (<View style={[styles.header, { backgroundColor: C.bg, borderBottomColor: C.border }]}><TouchableOpacity onPress={clearSelection}><Ionicons name="close" size={26} color={C.text} /></TouchableOpacity><View style={{ flex: 1 }}><Text style={[styles.name, { color: C.text }]}>{selected.length} selected</Text><Text style={[styles.online, { color: C.sub }]}>{selected.length} / {MAX_SELECT}</Text></View><TouchableOpacity onPress={onCopySelected} style={styles.hBtn}><Ionicons name="copy-outline" size={22} color={C.text} /></TouchableOpacity><TouchableOpacity onPress={() => Alert.alert('Forward', `${selected.length} message forward hoga`)} style={styles.hBtn}><Ionicons name="arrow-redo-outline" size={23} color={C.text} /></TouchableOpacity><TouchableOpacity onPress={onDeleteSelected} style={[styles.deleteBox, { backgroundColor: '#FF3B30' + '22' }]}><Ionicons name="trash" size={21} color="#FF3B30" /></TouchableOpacity></View>) : renderHeader()}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <FlatList ref={listRef} data={sortedMessages} keyExtractor={(i, index) => String(i.id) + '-' + index} renderItem={renderItem} ListEmptyComponent={loaded ? renderEmpty : null} contentContainerStyle={{ padding: 14, paddingTop: 20, paddingBottom: 20, flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })} />
        {isTyping && (<View style={{ paddingHorizontal: 18, paddingBottom: 6, flexDirection: 'row' }}><View style={{ backgroundColor: C.bubbleOther, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderBottomLeftRadius: 4 }}><Text style={{ color: C.textOther }}>typing... •••</Text></View></View>)}
        {isListening && (<View style={[styles.listeningBar, { backgroundColor: '#FF3B30' + '1A' }]}><Ionicons name="mic" size={18} color="#FF3B30" /><Text style={styles.listeningText}>Recording... Rokne ke liye fir se Mic dabao</Text></View>)}
        {!isSelecting && (<View style={[styles.inputWrap, { backgroundColor: C.bg }]}><View style={[styles.inputBox, { backgroundColor: C.card }]}><TouchableOpacity onPress={pickMedia}><Ionicons name="add-circle-outline" size={26} color={C.sub} /></TouchableOpacity><TextInput value={text} onChangeText={(t) => { if (t.length <= MAX_LEN) setText(t); }} placeholder={isListening ? "Recording..." : blocked ? "Blocked" : "Message..."} placeholderTextColor={C.placeholder} style={[styles.input, { color: C.text }]} multiline autoCorrect={true} autoCapitalize="sentences" editable={!blocked} /><Text style={styles.count}>{text.length > 1800 ? `${text.length}/${MAX_LEN}` : ''}</Text><TouchableOpacity onPress={toggleVoice} style={[styles.micBtn, isListening && { backgroundColor: '#FF3B30' }]}><Ionicons name={isListening ? "mic" : "mic-outline"} size={21} color={isListening ? "#fff" : C.sub} /></TouchableOpacity></View><TouchableOpacity onPress={send} style={[styles.sendBtn, { backgroundColor: text.trim() ? ACCENT : '#3A3A3C' }]} activeOpacity={0.8}><Ionicons name={text.trim() ? 'send' : 'send-outline'} size={20} color="#fff" /></TouchableOpacity></View>)}
        {text.length >= MAX_LEN && !isSelecting && <Text style={[styles.limitText, { backgroundColor: C.bg }]}>Limit reached - 2000 characters tak hi likh sakte ho</Text>}
      </KeyboardAvoidingView>
      {isSelecting && (<View style={[styles.selectBar, { backgroundColor: C.card, borderTopColor: C.border }]}><TouchableOpacity onPress={onCopySelected} style={[styles.selectBarBtn, { backgroundColor: isDark ? '#2C2C2E' : '#E9E9EB' }]}><Ionicons name="copy-outline" size={20} color={C.text} /><Text style={[styles.selectBarText, { color: C.text }]}>Copy</Text></TouchableOpacity><TouchableOpacity onPress={() => Alert.alert('Forward', 'Forward hoga')} style={[styles.selectBarBtn, { backgroundColor: isDark ? '#2C2C2E' : '#E9E9EB' }]}><Ionicons name="arrow-redo-outline" size={20} color={C.text} /><Text style={[styles.selectBarText, { color: C.text }]}>Forward</Text></TouchableOpacity><TouchableOpacity onPress={onDeleteSelected} style={[styles.selectBarBtn, styles.selectDelete]}><Ionicons name="trash" size={20} color="#FF3B30" /><Text style={[styles.selectBarText, { color: '#FF3B30' }]}>Delete ({selected.length})</Text></TouchableOpacity></View>)}
      <ChatMenu visible={showMenu} onClose={() => setShowMenu(false)} name={name} navigation={navigation} C={C} ACCENT={ACCENT} muted={muted} setMuted={setMuted} fav={fav} setFav={setFav} disappearing={disappearing} mediaCount={mediaCount} onClearChat={onClearChat} onBlock={onBlock} onReport={onReport} username={toUsername} userId={toUserId} chatId={String(toUsername).replace(/@/g, '')} />
      <Modal visible={showMembers} transparent animationType="slide" onRequestClose={() => setShowMembers(false)}>
        <TouchableOpacity style={styles.sheetBg} activeOpacity={1} onPress={() => setShowMembers(false)}>
          <View style={[styles.sheetBox, { backgroundColor: C.bg }]} onStartShouldSetResponder={() => true}>
            <View style={[styles.handle, { backgroundColor: C.sub }]} />
            <View style={styles.sheetHeader}><View style={[styles.sheetAvatar, { backgroundColor: C.card }]}><Ionicons name="people" size={28} color={ACCENT} /></View><View style={{ flex: 1 }}><Text style={[styles.sheetTitle, { color: C.text }]} numberOfLines={1}>{name}</Text><Text style={[styles.sheetSub, { color: C.sub }]}>{memberList.length} members • Tap karke profile dekho</Text></View><TouchableOpacity onPress={() => setShowMembers(false)} style={styles.sheetClose}><Ionicons name="close" size={22} color={C.text} /></TouchableOpacity></View>
            <Text style={[styles.memberSection, { color: C.sub }]}>MEMBERS - {memberList.length}</Text>
            <FlatList data={memberList} keyExtractor={(i, index) => String(i.id) + '-' + index} showsVerticalScrollIndicator={false} ListEmptyComponent={<Text style={[styles.emptyMember, { color: C.sub }]}>Koi member nahi mila</Text>} renderItem={({ item }) => (<TouchableOpacity style={[styles.memberRow, { borderBottomColor: C.border }]} onPress={() => onMemberPress(item)}><View style={[styles.memberAvatar, { backgroundColor: C.card }]}><Ionicons name="person" size={24} color={C.sub} /></View><View style={{ flex: 1 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.memberName, { color: C.text }]} numberOfLines={1}>{item.name}</Text>{item.verified && isMonetized && <MaterialIcons name="verified" size={14} color="#1D9BF0" style={{ marginLeft: 4 }} />}</View><Text style={[styles.memberId, { color: C.sub }]} numberOfLines={1}>{item.username ? '@' + String(item.username).replace(/@/g, '') : 'ID: ' + item.id}</Text><Text style={styles.memberOnline}>● {item.online}</Text></View><Ionicons name="chevron-forward" size={18} color={C.sub} /></TouchableOpacity>)} />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 8, borderBottomWidth: 0.5, zIndex: 2, minHeight: 60 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerMiddle: { flex: 1, flexShrink: 1, minWidth: 0, marginLeft: 8, justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
  name: { fontSize: 17, fontWeight: '700', flexShrink: 1, minWidth: 0 },
  verifiedIcon: { marginLeft: 4, flexShrink: 0 },
  online: { color: '#34C759', fontSize: 12, marginTop: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', flexShrink: 0, marginLeft: 4 },
  hBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  deleteBox: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  datePill: { alignSelf: 'center', backgroundColor: '#1C1C1E', paddingHorizontal: 14, paddingVertical: 5, borderRadius: 12, marginVertical: 12 },
  dateText: { color: '#AAA', fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },
  e2eBox: { borderRadius: 12, padding: 12, marginHorizontal: 20, marginVertical: 10, alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center' },
  e2eTitle: { fontSize: 12, fontWeight: '700' },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  emptyAvatar: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  emptyName: { fontSize: 20, fontWeight: '800', marginTop: 12 },
  emptySub: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 18 },
  row: { flexDirection: 'row', marginBottom: 10, alignItems: 'flex-end', paddingHorizontal: 6, paddingVertical: 4, borderRadius: 12 },
  rowMe: { justifyContent: 'flex-end' },
  rowOther: { justifyContent: 'flex-start' },
  tick: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginRight: 6 },
  smallAvatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  bubble: { maxWidth: '78%', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 16 },
  mediaBubble: { paddingHorizontal: 4, paddingVertical: 4, paddingBottom: 6 },
  sharedBubble: { paddingHorizontal: 0, paddingVertical: 0, paddingBottom: 0, backgroundColor: 'transparent', maxWidth: '82%' },
  msgText: { fontSize: 16, lineHeight: 21 },
  senderName: { fontSize: 12, fontWeight: '700', marginBottom: 3 },
  photoBox: { width: 220, height: 280, borderRadius: 12 },
  videoBox: { width: 250, height: 150, borderRadius: 12, backgroundColor: '#000' },
  videoTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, marginLeft: 6 },
  videoTagText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  mediaLabel: { fontSize: 13, marginTop: 6, marginLeft: 6, fontWeight: '600' },
  audioRow: { flexDirection: 'row', alignItems: 'center', gap: 8, width: 210, paddingVertical: 4 },
  wave: { height: 4, borderRadius: 2, marginBottom: 6 },
  audioText: { fontSize: 12, fontWeight: '600' },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 4, paddingHorizontal: 4 },
  time: { fontSize: 11 },
  seenText: { fontSize: 10, fontWeight: '700', textAlign: 'right', marginTop: 2, paddingHorizontal: 4 },
  shortCard: { width: 190, height: 300, borderRadius: 16, overflow: 'hidden', backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2E7D32' },
  shortThumb: { width: '100%', height: '100%', position: 'absolute' },
  shortOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  shortPlay: { position: 'absolute', top: '42%', left: '42%', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#fff' },
  shortBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 12, backgroundColor: 'rgba(0,0,0,0.55)' },
  shortViews: { color: '#fff', fontSize: 12, fontWeight: '800' },
  shortTitle: { color: '#fff', fontSize: 15, fontWeight: '800', marginTop: 3 },
  shortUser: { color: '#E0E0E0', fontSize: 12, marginTop: 2 },
  longCard: { width: 300, borderRadius: 16, overflow: 'hidden', backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#C62828', flexDirection: 'row', padding: 10, gap: 10 },
  longThumbWrap: { width: 130, height: 92, borderRadius: 10, overflow: 'hidden', position: 'relative', backgroundColor: '#000' },
  longThumb: { width: '100%', height: '100%' },
  longPlay: { position: 'absolute', top: '32%', left: '38%', width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center' },
  longDuration: { position: 'absolute', bottom: 5, right: 5, backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  longDurationText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  longNew: { position: 'absolute', top: 5, left: 5, backgroundColor: '#FF3B30', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  longNewText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  longInfo: { flex: 1, justifyContent: 'center' },
  longTitle: { color: '#fff', fontSize: 14, fontWeight: '800', lineHeight: 19 },
  longMeta: { color: '#CCCCCC', fontSize: 11, marginTop: 6 },
  longTap: { color: '#FF5252', fontSize: 12, fontWeight: '800', marginTop: 6 },
  inputWrap: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  inputBox: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 22, paddingHorizontal: 12, minHeight: 46, gap: 8 },
  input: { flex: 1, fontSize: 16, maxHeight: 110, paddingVertical: 8 },
  count: { color: '#888', fontSize: 10 },
  micBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sendBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  limitText: { color: '#FF6B6B', fontSize: 11, textAlign: 'center', paddingBottom: 6 },
  listeningBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, marginHorizontal: 12, borderRadius: 12, marginBottom: 4 },
  listeningText: { color: '#FF3B30', fontSize: 13, fontWeight: '600' },
  selectBar: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 10, borderTopWidth: 0.5 },
  selectBarBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 14 },
  selectDelete: { backgroundColor: '#FF3B30' + '1A' },
  selectBarText: { fontSize: 14, fontWeight: '700' },
  sheetBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheetBox: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 30, maxHeight: '80%' },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  sheetAvatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '800' },
  sheetSub: { fontSize: 12, marginTop: 2 },
  sheetClose: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  memberSection: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, marginBottom: 8, marginTop: 4 },
  memberRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 12, borderBottomWidth: 0.5 },
  memberAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  memberName: { fontSize: 16, fontWeight: '600' },
  memberId: { fontSize: 12, marginTop: 1 },
  memberOnline: { color: '#34C759', fontSize: 11, marginTop: 1 },
  emptyMember: { textAlign: 'center', marginTop: 20, fontSize: 14 },
});