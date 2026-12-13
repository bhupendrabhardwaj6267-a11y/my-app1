// FILE: src/screens/main/HomeNotificationScreen.js - FINAL FIXED - Double Follow + Double Notification + Follow Wapas Aana + Bell 0 Fix
import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, RefreshControl, Modal, TouchableWithoutFeedback, useWindowDimensions, Switch, TextInput, Vibration, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { getNotiSettings, subscribeNoti, shouldShow, loadNotiSettings, subscribeNotifications, getNotifications as getLocalNotis, markAllRead as markAllReadStore, clearNotifications, getCurrentUser, addNotification } from '../../NotificationStore';
import { subscribeFollowing, getFollowingList, isFollowingUser, loadFollowingFromPhone, syncFromBackend } from '../../FollowingStore';
import { getProfile } from '../../ProfileStore';
import { API_URL, getNotifications, sendNotification, markNotificationsRead, followUser, getFollowing } from '../../api';

const getTheme = (isDark, accent) => ({
  dark: isDark,
  bg: isDark ? '#050508' : '#FFFFFF',
  card: isDark ? '#12121A' : '#F2F2F7',
  card2: isDark ? '#1A1A26' : '#F3EFFC',
  border: isDark ? '#23232E' : '#E5E5EA',
  text: isDark ? '#FFFFFF' : '#111111',
  sub: isDark ? '#9C9CA8' : '#5A5A5E',
  sub2: isDark ? '#9C9CA8' : '#5A5A5E',
  iconBg: isDark ? '#1A1A26' : '#F2F2F7',
  unreadBg: isDark ? '#1E1B2E' : '#F3EFFC',
  inputBg: isDark ? '#12121A' : '#F2F2F7',
  purple: accent,
  lightPurple: isDark ? '#1E1B2E' : '#F3EFFC',
});
const getLetter = (n) => String(n || '?').replace('@','').charAt(0).toUpperCase();
const colorFor = (username) => {
  const COLORS = ['#F59E0B','#22C55E','#7C3AED','#EC4899','#06B6D4','#EF4444','#9333EA','#F97316'];
  let h = 0; const k = String(username||'').toLowerCase();
  for (let i=0;i<k.length;i++) h = (h*31 + k.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
};
const isSendType = (t) => { const s = String(t || '').toLowerCase(); return s === 'send' || s === 'sent' || s === 'share'; };
const normalizeType = (t) => { if (isSendType(t)) return 'send'; return String(t || 'follow').toLowerCase(); };
const isShortsItem = (item) => {
  const pt = String(item?.postType || '').toLowerCase();
  const from = String(item?.from || '').toLowerCase();
  if (from === 'shorts' || from === 'short') return true;
  if (pt === 'video' || pt === 'reel' || pt === 'shorts' || pt === 'short') return true;
  if (String(item?.postLink || '').includes('/shorts')) return true;
  return false;
};
const isLongItem = (item) => { const pt = String(item?.postType || '').toLowerCase(); return pt === 'long' || pt === 'longvideo' || pt === 'long_video'; };
const getSender = (item) => {
  const senderHandle = item?.fromUsername || item?.fromUser || item?.senderUsername || item?.senderHandle || item?.username || '';
  const senderName = item?.fromName || item?.senderName || item?.name || '';
  const handle = senderHandle ? (String(senderHandle).startsWith('@') ? String(senderHandle) : '@' + String(senderHandle).replace('@','')) : '';
  const userId = String(item?.fromUserId || item?.senderId || item?.senderUserId || handle.replace('@','') || item?.userId || '').replace('@','');
  return { handle, name: senderName, userId };
};
// ✅ FIX - BELL 0 - Backend read / isRead / is_read teeno ko read mano, warna ek bhi miss hua to bell fir se count kar legi
const isReadFlag = (n) => !!(n?.read || n?.isRead || n?.is_read || n?.seen);
const INITIAL_DATA = [];
const SAMPLE_SOUNDS = [
  { name: 'Default', desc: 'Nexo default chime', pattern: [0, 100, 50, 100] },
  { name: 'Chime', desc: 'Soft bell', pattern: [0, 200] },
  { name: 'Pop', desc: 'Short pop • Chat jaisa', pattern: [0, 50] },
  { name: 'Buzz', desc: 'Long buzz • Important ke liye', pattern: [0, 300, 100, 300] },
  { name: 'Silent', desc: 'Koi awaz nahi', pattern: [] },
];
const SAMPLE_VIBRATIONS = [
  { name: 'Default', desc: 'Normal 1 baar', pattern: [0, 100] },
  { name: 'Double', desc: '2 baar hilega', pattern: [0, 100, 100, 100] },
  { name: 'Long', desc: 'Lamba vibration', pattern: [0, 500] },
  { name: 'Heartbeat', desc: 'Dil jaisa', pattern: [0, 100, 100, 100, 100, 200] },
  { name: 'Silent', desc: 'No vibration', pattern: [] },
];
const SAMPLE_PRIORITY_USERS = [
  { id: 'p1', name: 'Ananya Sharma', username: '@ananya.sharma', color: '#EC4899', letter: 'A' },
  { id: 'p2', name: 'Rohan Mehta', username: '@rohan.mehta', color: '#06B6D4', letter: 'R' },
  { id: 'p3', name: 'Diya Patel', username: '@diya.patel', color: '#F59E0B', letter: 'D' },
];
const normalizeStoreItem = (n) => {
  const t = normalizeType(n.type);
  const isSend = t === 'send';
  const isShort = isShortsItem(n);
  const senderHandleRaw = n.fromUsername || n.fromUser || n.senderUsername || n.username || '';
  const senderHandle = senderHandleRaw ? (String(senderHandleRaw).startsWith('@') ? String(senderHandleRaw) : '@' + String(senderHandleRaw).replace('@','')) : '@user';
  const senderName = n.fromName || n.senderName || n.name || 'User';
  const senderId = String(n.fromUserId || n.senderId || senderHandle.replace('@','') || '').replace('@','');
  const read = isReadFlag(n);
  return {
    id: String(n.id),
    userId: senderId || String(n.username || '').replace('@',''),
    name: senderName, username: senderHandle,
    fromUsername: senderHandle, fromName: senderName, fromUserId: senderId,
    senderUsername: senderHandle, senderName: senderName, senderId: senderId,
    avatarColor: n.color || colorFor(senderHandle), avatarText: getLetter(senderName || senderHandle),
    type: t, text: n.text || 'started following you', time: n.time || 'Just now',
    isNew: !read, unread: !read, read: read, isRead: read,
    thumbType: (n.type === 'comment' || n.type === 'like' || isSend) ? (isShort ? 'reel' : 'post') : null,
    thumbColor: '#1E1B2E', thumbIcon: isSend ? 'paper-plane' : (isShort ? 'film' : (n.type === 'comment' ? 'chatbubble' : 'image')),
    thumbIconColor: isSend ? '#00C7BE' : (n.type === 'comment' ? '#06B6D4' : '#A78BFA'),
    isFollowing: !!n.isFollowing, isFollowBack: n.isFollowBack !== undefined ? !!n.isFollowBack : (n.type === 'follow'),
    fromStore: true, toUser: (n.toUser || '').toString().replace('@','').toLowerCase(), fromUser: (n.fromUser || n.fromUsername || '').toString().replace('@','').toLowerCase(),
    postId: n.postId || null, postTitle: n.postTitle || (n.postId ? `Post #${n.postId}` : ''), postType: n.postType || (isShort ? 'video' : ''),
    postLink: n.postLink || '', postVideo: n.postVideo || n.postLink || '', postCover: n.postCover || n.postImage || '', postImage: n.postImage || n.postCover || '',
    postOwner: n.postOwner || senderHandle || '', postOwnerAvatar: n.postOwnerAvatar || '', from: n.from || (isShort ? 'Shorts' : ''),
    messageText: n.messageText || '', messageType: n.messageType || 'text', chatName: n.chatName || n.toName || senderName || '', toName: n.toName || n.chatName || senderName || '',
    commentText: n.commentText || '', sentTo: n.sentTo || '', sentToName: n.sentToName || '',
  };
};
function InfinityMenu({ visible, onClose, T, title, children }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}><View style={styles.infinityBg}><TouchableWithoutFeedback><View style={[styles.infinitySheet, { backgroundColor: T.dark ? '#12121A' : '#FFFFFF', borderColor: T.border }]}><View style={[styles.infinityHandle, { backgroundColor: T.border }]} />{title ? <Text style={[styles.infinityTitle, { color: T.sub }]}>{title}</Text> : null}{children}<Pressable onPress={onClose} style={[styles.infinityCancel, { backgroundColor: T.dark ? '#1A1A26' : '#F2F2F7' }]}><Text style={{ color: T.text, fontWeight: '800', textAlign: 'center', fontSize: 16 }}>Cancel</Text></Pressable></View></TouchableWithoutFeedback></View></TouchableWithoutFeedback>
    </Modal>
  );
}
function InfinityMenuRow({ icon, iconBg, iconColor, label, sub, onPress, danger, T, isLast }) {
  return (
    <Pressable onPress={onPress} style={[styles.infinityRow, { borderBottomColor: T.border, borderBottomWidth: isLast ? 0 : 0.5 }]}><View style={[styles.infinityIcon, { backgroundColor: iconBg }]}><Ionicons name={icon} size={20} color={iconColor} /></View><View style={{ flex: 1 }}><Text style={[styles.infinityRowText, { color: danger ? '#FF3B30' : T.text }]}>{label}</Text>{sub ? <Text style={{ color: T.sub, fontSize: 12, marginTop: 1 }}>{sub}</Text> : null}</View><Ionicons name="chevron-forward" size={18} color={T.sub} /></Pressable>
  );
}
export default function HomeNotificationScreen({ navigation, route }) {
  const { width } = useWindowDimensions();
  const isSmall = width < 360;
  const { isDark, setIsDark, C: themeC } = useTheme();
  const accent = themeC?.purple ?? '#7C3AED';
  const T = getTheme(isDark, accent);
  const appearance = isDark ? 'dark' : 'light';
  const [view, setView] = useState('list');
  const [activeTab, setActiveTab] = useState('All');
  const [data, setData] = useState(INITIAL_DATA);
  const [storeNotis, setStoreNotis] = useState([]);
  const [backendNotis, setBackendNotis] = useState([]);
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showOnlyUnread, setShowOnlyUnread] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [selected, setSelected] = useState(null);
  const [showDetailMenu, setShowDetailMenu] = useState(false);
  const [search, setSearch] = useState('');
  const [replyText, setReplyText] = useState('');
  const [likedDemo, setLikedDemo] = useState({});
  const [soundOn, setSoundOn] = useState(true);
  const [soundType, setSoundType] = useState('Default');
  const [vibOn, setVibOn] = useState(true);
  const [vibType, setVibType] = useState('Default');
  const [dnd, setDnd] = useState(false);
  const [schedule, setSchedule] = useState(true);
  const [startTime, setStartTime] = useState('10:00 PM');
  const [endTime, setEndTime] = useState('07:00 AM');
  const [priorityIds, setPriorityIds] = useState(['p1', 'p2']);
  const [notifOn, setNotifOn] = useState(true);
  const [N, setN] = useState(getNotiSettings());
  const [me, setMe] = useState('');
  const busyFollowRef = useRef(null);
  const lastFollowAtRef = useRef(0);
  const optimisticFollowRef = useRef({});
  const [followMap, setFollowMap] = useState({});
  // ✅ FIX - BELL 0 - Ek baar read mark ho gaya to polling fir se unread nahi banayegi
  const markedAllReadRef = useRef(false);
  const markedAllReadAtRef = useRef(0);

  useEffect(() => {
    (async () => {
      try {
        const p = getProfile?.();
        if (p?.username) { setMe(String(p.username).replace('@','')); return; }
        const s = await AsyncStorage.getItem('nexo_user');
        if (s) { const u = JSON.parse(s); const un = u?.user?.username || u?.username; if (un) { setMe(String(un).replace('@','')); return; } }
        const s2 = await AsyncStorage.getItem('user');
        if (s2) { const u = JSON.parse(s2); const un = u?.user?.username || u?.username; if (un) { setMe(String(un).replace('@','')); return; } }
        if (getCurrentUser) { const cu = String(getCurrentUser() || '').replace('@',''); if (cu && cu !== 'user') setMe(cu); }
      } catch {}
    })();
  }, []);

  // ✅ FIX - BELL 0 - Sab read mark karne wala ek hi function, har jagah yahi chalega
  const doMarkAllRead = useCallback(async (hideMenu = true) => {
    if (hideMenu) setShowMenu(false);
    markedAllReadRef.current = true;
    markedAllReadAtRef.current = Date.now();
    setData(prev => prev.map(x => ({ ...x, unread: false, isNew: false, read: true, isRead: true })));
    setStoreNotis(prev => prev.map(x => ({ ...x, unread: false, isNew: false, read: true, isRead: true })));
    setBackendNotis(prev => prev.map(x => ({ ...x, unread: false, isNew: false, read: true, isRead: true })));
    try { markAllReadStore(); } catch {}
    try { if (me) await markNotificationsRead(me); } catch {}
    // Home ko bata do - cleared
    try { navigation.setParams({ cleared: true, remaining: 0 }); } catch {}
  }, [me, navigation]);

  const loadBackend = useCallback(async () => {
    if (!me) return;
    const list = await getNotifications(me);
    if (Array.isArray(list) && list.length >= 0) {
      let mapped = list.map(normalizeStoreItem);
      // ✅ FIX - Agar is visit me sab read kar chuke hai to backend ka purana unread mat mano
      // Naya notification jo iske BAAD aaya hai, usko hi unread rehne do - uska id marked list me nahi hoga
      // Simple rule: agar markedAllRead ke baad load ho raha hai to sabko read kar do, naya aayega to next poll me store se unread aayega
      if (markedAllReadRef.current) {
        mapped = mapped.map(x => ({ ...x, unread: false, isNew: false, read: true, isRead: true }));
      }
      setBackendNotis(mapped);
      setHistory(mapped);
    }
    setLoading(false);
  }, [me]);

  useEffect(() => { if (!me) return; loadBackend(); const t = setInterval(loadBackend, 15000); return () => clearInterval(t); }, [loadBackend, me]);
  useEffect(() => { if (typeof loadNotiSettings === 'function') loadNotiSettings().catch(() => {}); const unsub = subscribeNoti(setN); return () => unsub(); }, []);
  useEffect(() => {
    const unsub = subscribeNotifications ? subscribeNotifications((list) => {
      const mine = (list || []).filter(n => { const to = String(n.toUser || '').replace('@','').toLowerCase(); if (!to) return true; return to === me.toLowerCase(); });
      let mapped = mine.map(normalizeStoreItem);
      // ✅ FIX - Store se naya aaya hai to usko unread rehne do, purane ko read hi rakho
      if (markedAllReadRef.current) {
        mapped = mapped.map(x => {
          // Agar ye notification markedAllRead ke baad aaya hai to uska time / id naya hoga, usko mat chhedo - iske liye store ka read flag hi sach hai
          // Yahan sirf wahi read karenge jo pehle se store me tha aur ab read ho gaya
          return x;
        });
      }
      setStoreNotis(mapped);
    }) : () => {};
    try { const l = getLocalNotis(); const mine = (l || []).filter(n => { const to = String(n.toUser || '').replace('@','').toLowerCase(); if (!to) return true; return to === me.toLowerCase(); }); if (mine?.length) setStoreNotis(mine.map(normalizeStoreItem)); } catch(e) {}
    return () => unsub && unsub();
  }, [me]);

  // ✅ FIX - BELL 0 - Notification screen me aate hi sab read - Home ki bell 0 ho jayegi
  useFocusEffect(useCallback(() => {
    markedAllReadRef.current = false;
    // Pehle list dikhne do, 800ms baad read mark karo
    const t = setTimeout(() => { doMarkAllRead(false); }, 800);
    return () => clearTimeout(t);
  }, [doMarkAllRead]));

  // ✅ FIX - Back dabane pe Home ko cleared bhejo
  const goBackToHome = useCallback(() => {
    try { navigation.setParams({ cleared: true, remaining: 0 }); } catch {}
    try { navigation.goBack(); } catch {}
  }, [navigation]);

  const allData = useMemo(() => {
    const seen = new Set(); const out = [];
    [...backendNotis, ...storeNotis, ...data.map(x => ({ ...x, type: normalizeType(x.type) }))].forEach(x => {
      const fromKey = String(x.fromUsername || x.username || '').replace('@','').toLowerCase();
      const toKey = String(x.toUser || me || '').replace('@','').toLowerCase();
      const key = `${x.type}|${fromKey}|${toKey}|${x.postId || ''}|${String(x.text || '').slice(0, 30)}`;
      if (seen.has(key)) return; seen.add(key);
      const un = String(x.username || '').replace('@','').toLowerCase();
      const optimistic = optimisticFollowRef.current[un];
      const isOptimisticFresh = optimistic && (Date.now() - optimistic.at < 10000);
      const finalFollowing = isOptimisticFresh ? optimistic.value : (followMap[un] !== undefined ? !!followMap[un] : !!x.isFollowing);
      out.push({ ...x, isFollowing: finalFollowing, isFollowBack: !finalFollowing && x.type === 'follow' });
    });
    return out;
  }, [backendNotis, storeNotis, data, me, followMap]);

  const syncFollow = useCallback(async () => {
    if (!me) return;
    try {
      const list = await getFollowing(me);
      const map = {};
      (list || []).forEach(u => { const un = String(u.username || u.handle || '').replace('@', '').toLowerCase(); if (un) map[un] = true; });
      setFollowMap(prev => {
        const merged = { ...prev };
        Object.keys(merged).forEach(k => {
          const opt = optimisticFollowRef.current[k];
          if (opt && (Date.now() - opt.at < 10000)) return;
          merged[k] = !!map[k];
        });
        Object.keys(map).forEach(k => {
          const opt = optimisticFollowRef.current[k];
          if (opt && (Date.now() - opt.at < 10000)) return;
          merged[k] = true;
        });
        return merged;
      });
    } catch {}
  }, [me]);
  useEffect(() => { if (me) syncFollow(); }, [me, syncFollow]);
  const TABS = ['All', 'Follow', 'Comment', 'Like', 'Mention', 'Messages', 'Send', 'System'];
  const filtered = useMemo(() => {
    let list = [...allData];
    if (!N.push) return [];
    list = list.filter(x => { if (x.type === 'system') return true; return shouldShow(x.type); });
    if (activeTab === 'Follow') list = list.filter(x => x.type === 'follow');
    if (activeTab === 'Comment') list = list.filter(x => x.type === 'comment');
    if (activeTab === 'Like') list = list.filter(x => x.type === 'like');
    if (activeTab === 'Mention') list = list.filter(x => x.type === 'mention');
    if (activeTab === 'Messages') list = list.filter(x => x.type === 'message');
    if (activeTab === 'Send') list = list.filter(x => isSendType(x.type));
    if (activeTab === 'System') list = list.filter(x => x.type === 'system' || x.type === 'live' || x.type === 'view');
    if (showOnlyUnread) list = list.filter(x => x.unread);
    return list;
  }, [allData, activeTab, showOnlyUnread, N]);
  const newList = filtered.filter(x => x.isNew);
  const earlierList = filtered.filter(x => !x.isNew);
  const unreadCount = filtered.filter(x => x.unread).length;
  const markRead = useCallback((id) => { setData(prev => prev.map(x => x.id === id ? { ...x, unread: false, isNew: false, read: true, isRead: true } : x)); setStoreNotis(prev => prev.map(x => x.id === id ? { ...x, unread: false, isNew: false, read: true, isRead: true } : x)); setBackendNotis(prev => prev.map(x => x.id === id ? { ...x, unread: false, isNew: false, read: true, isRead: true } : x)); }, []);
  const goToProfile = useCallback((item) => {
    if (!item) return; markRead(item.id);
    const sender = getSender(item);
    let profileName = sender.name || item.name; let profileHandle = sender.handle || item.username; let profileId = sender.userId || item.userId;
    if (isSendType(item.type) && item.sentTo) { profileHandle = item.sentTo; profileName = item.sentToName || item.sentTo.replace('@',''); profileId = String(item.sentTo).replace('@',''); }
    const meHandle = '@' + String(me).replace('@','').toLowerCase();
    if (String(profileHandle).toLowerCase() === meHandle && sender.handle && String(sender.handle).toLowerCase() !== meHandle) { profileHandle = sender.handle; profileName = sender.name; profileId = sender.userId; }
    try { navigation.navigate('UserProfile', { userId: profileId, username: profileHandle, name: profileName, handle: profileHandle, from: 'Notification' }); } catch (e) { Alert.alert(profileName, profileHandle); }
  }, [navigation, markRead, me]);
  const goToChat = useCallback((item) => {
    if (!item) return; markRead(item.id);
    const sender = getSender(item);
    let chatName = sender.name || item.chatName || item.toName || item.name; let chatHandle = sender.handle || item.username;
    if (isSendType(item.type) && item.sentTo) { chatName = item.sentToName || item.sentTo.replace('@',''); chatHandle = item.sentTo; }
    try { navigation.navigate('ChatDetail', { name: chatName, username: chatHandle, toUsername: chatHandle, toName: chatName, from: 'Notification' }); }
    catch (e) { try { navigation.navigate('ChatDetail', { name: chatName }); } catch (e2) { Alert.alert(chatName, item.text); } }
  }, [navigation, markRead]);
  const goToMentionChat = useCallback((item) => {
    if (!item) return; markRead(item.id);
    const sender = getSender(item);
    const isLong = isLongItem(item); const kind = isLong ? 'long' : (isShortsItem(item) ? 'short' : 'short');
    const sharedVideo = { kind, postType: kind, id: item.postId || Date.now().toString(), postId: item.postId || '', title: item.postTitle || item.text || 'Mentioned Video', caption: item.postTitle || item.text || '', video: item.postVideo || item.postLink || '', videoUrl: item.postVideo || item.postLink || '', cover: item.postCover || item.postImage || '', image: item.postImage || item.postCover || '', thumbnail: item.postCover || item.postImage || '', views: item.views || '', duration: item.duration || '', username: sender.handle || item.postOwner || '', ownerName: sender.name || '', avatar: item.postOwnerAvatar || '' };
    try { navigation.navigate('ChatDetail', { name: sender.name || item.name, username: sender.handle || item.username, toUsername: sender.handle || item.username, userId: sender.userId || item.userId, handle: sender.handle || item.username, sharedVideo: sharedVideo, from: 'Notification-Mention' }); } catch (e) { goToChat(item); }
  }, [navigation, markRead, goToChat]);
  const goToMyPost = useCallback((item) => {
    if (!item) return; markRead(item.id);
    const postId = item.postId || '1'; const postTitle = item.postTitle || item.text || 'Post'; const postType = item.postType || '';
    if (isShortsItem(item)) {
      try { navigation.navigate('Shorts', { initialVideo: { id: postId, username: item.postOwner || item.username || '@user', caption: postTitle, video: item.postVideo || item.postLink || '', cover: item.postCover || item.postImage || 'https://picsum.photos/seed/nexo1/200/200', avatar: item.postOwnerAvatar || '', likes: 0, comments: 0, shares: 0, isFollowing: false, isLiked: true, isSaved: false, postType: postType }, startIndex: 0, openPostId: postId, postId: postId, from: 'Notification' }); return; }
      catch (e) { try { navigation.navigate('ShortsScreen', { initialVideo: { id: postId, caption: postTitle, video: item.postVideo || item.postLink } }); return; } catch (e2) {} }
    }
    if (isLongItem(item)) {
      try { navigation.navigate('VideoDetail', { post: { id: postId, title: postTitle, video: item.postVideo || item.postLink || '', image: item.postImage || item.postCover || '', type: 'long', likes: 1, liked: true, desc: postTitle }, postId: postId, openPostId: postId, postTitle: postTitle, from: 'Notification' }); return; } catch (e) {}
    }
    try { navigation.navigate('Profile', { openPostId: postId, postId: postId, notificationPostId: postId, postTitle: postTitle, postType: postType, from: 'Notification', fromNotification: true }); return; } catch (e) {}
    try { navigation.navigate('PostComments', { postId: postId, postTitle: postTitle, postType: postType || 'photo', postVideo: item.postVideo || '', postImage: item.postImage || item.postCover || '', toUsername: item.username, toName: item.name, postOwnerName: me, postOwnerUsername: '@' + String(me).replace('@','') }); } catch(e2) { Alert.alert(item.name, item.text); }
  }, [navigation, markRead, me]);
  const goToPost = useCallback((item) => {
    if (!item) return;
    if (normalizeType(item.type) === 'comment' && !isShortsItem(item) && !isLongItem(item)) {
      markRead(item.id);
      try { navigation.navigate('PostComments', { postId: item.postId || '1', postTitle: item.postTitle || 'Post', postType: item.postType || 'photo', postVideo: item.postVideo || '', postImage: item.postImage || item.postCover || '', toUsername: item.username, toName: item.name, openPostId: item.postId, from: 'Notification' }); return; } catch (e) {}
    }
    goToMyPost(item);
  }, [navigation, markRead, goToMyPost]);
  const handleNotificationPress = useCallback((item) => {
    if (!item) return;
    const t = normalizeType(item.type);
    if (t === 'message') { goToChat(item); return; }
    if (t === 'follow') { goToProfile(item); return; }
    if (t === 'mention') { goToMentionChat(item); return; }
    if (isSendType(t)) {
      if (item.postId || item.postVideo) {
        const sender = getSender(item);
        const chatName = item.sentToName || item.sentTo?.replace('@','') || sender.name || item.name; const chatHandle = item.sentTo || sender.handle || item.username; const isLong = isLongItem(item); const kind = isLong ? 'long' : 'short';
        try { navigation.navigate('ChatDetail', { name: chatName, username: chatHandle, toUsername: chatHandle, userId: String(chatHandle).replace('@',''), handle: chatHandle, sharedVideo: { kind, postType: kind, id: item.postId, postId: item.postId, title: item.postTitle || 'Sent Video', video: item.postVideo || item.postLink || '', cover: item.postCover || item.postImage || '', username: sender.handle || '' }, from: 'Notification-Send' }); markRead(item.id); return; } catch (e) {}
      }
      goToChat(item); return;
    }
    if (t === 'like' || t === 'comment' || t === 'save' || t === 'view') { goToPost(item); return; }
    if (t === 'live') { goToProfile(item); return; }
    setSelected(item); setReplyText(''); setView('detail'); markRead(item.id);
  }, [goToChat, goToProfile, goToPost, goToMentionChat, markRead, navigation]);

  const toggleFollow = async (id) => {
    const now = Date.now();
    if (busyFollowRef.current === id) return;
    if (now - lastFollowAtRef.current < 800) return;
    lastFollowAtRef.current = now;
    busyFollowRef.current = id;
    const item = allData.find(x => x.id === id);
    if (!item) { busyFollowRef.current = null; return; }
    const target = String(item.username || '').replace('@','').trim();
    const from = String(me || '').replace('@','').trim();
    if (!target || !from) { Alert.alert('Login nahi mila', 'Dobara login karke Follow Back daba.'); busyFollowRef.current = null; return; }
    if (target.toLowerCase() === from.toLowerCase()) { busyFollowRef.current = null; return; }
    const targetLower = target.toLowerCase();
    const wasFollowing = !!followMap[targetLower] || !!item.isFollowing;
    const next = !wasFollowing;
    optimisticFollowRef.current[targetLower] = { value: next, at: Date.now() };
    setFollowMap(prev => ({ ...prev, [targetLower]: next }));
    const apply = (val) => {
      const fn = (prev) => prev.map(x => {
        const un = String(x.username || '').replace('@','').toLowerCase();
        if (un !== targetLower) return x;
        return { ...x, isFollowing: val, isFollowBack: !val && x.type === 'follow', unread: false };
      });
      setData(fn); setStoreNotis(fn); setBackendNotis(fn);
    };
    apply(next);
    try {
      const res = await followUser(target, from, next);
      if (!res || res.success === false) throw new Error(res?.message || 'Backend ne follow save nahi kiya');
      try { if (typeof syncFromBackend === 'function') await syncFromBackend(from); } catch {}
      setTimeout(() => { syncFollow(); }, 2000);
    } catch (e) {
      optimisticFollowRef.current[targetLower] = { value: wasFollowing, at: Date.now() };
      apply(wasFollowing);
      setFollowMap(prev => ({ ...prev, [targetLower]: wasFollowing }));
      Alert.alert('Follow Back nahi hua', e?.message || 'Backend band hai ya username match nahi ho raha.');
    }
    busyFollowRef.current = null;
  };

  const playSoundPreview = (s) => { setSoundType(s.name); if (s.pattern.length > 0) Vibration.vibrate(s.pattern); Alert.alert('🔊 Sound', `${s.name} - ${s.desc}`); };
  const playVibPreview = (v) => { setVibType(v.name); if (v.pattern.length > 0) Vibration.vibrate(v.pattern); Alert.alert('📳 Vibration', `${v.name} - ${v.desc}`); };
  const testDnd = () => { Vibration.vibrate([0, 100]); Alert.alert('🌙 DND', `DND ${dnd ? 'ON' : 'OFF'} hai\nSchedule: ${startTime} - ${endTime}`); };
  const togglePriority = (id) => setPriorityIds(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const markAllRead = async () => { await doMarkAllRead(true); };
  const clearAll = () => { setShowMenu(false); Alert.alert('Clear All?', 'Sab notifications delete kare?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear All', style: 'destructive', onPress: async () => { setData([]); setStoreNotis([]); setBackendNotis([]); setHistory([]); try { clearNotifications(); await fetch(`${API_URL}/notifications/${me}`, { method: 'DELETE' }); } catch(e) {} } }]); };
  const onRefresh = async () => { setRefreshing(true); await loadBackend(); setRefreshing(false); };
  const onDetailAction = () => {
    if (!selected) return;
    if (selected.type === 'follow') { toggleFollow(selected.id); return; }
    if (selected.type === 'comment') {
      if (replyText.trim()) { try { addNotification({ type: 'comment', name: me, username: '@' + String(me).replace('@',''), color: '#06B6D4', text: `replied: "${replyText.slice(0, 32)}"`, toUser: selected.username, fromUser: '@' + String(me).replace('@',''), postId: selected.postId, postTitle: selected.postTitle, postType: selected.postType }); sendNotification({ to: selected.username, from: me, fromName: me, type: 'comment', text: `replied: "${replyText.slice(0, 32)}"`, postId: selected.postId, postTitle: selected.postTitle }); } catch(e) {} Alert.alert('✅ Reply Sent', `Tumne ${selected.name} ko reply kiya`); setReplyText(''); }
      goToPost(selected); return;
    }
    if (selected.type === 'like') { setLikedDemo(p => ({ ...p, [selected.id]: !p[selected.id] })); goToMyPost(selected); return; }
    if (selected.type === 'message') { goToChat(selected); return; }
    if (selected.type === 'live') { Alert.alert('🔴 LIVE', `${selected.name} LIVE hai`); return; }
    if (selected.type === 'mention') { goToMentionChat(selected); return; }
    if (isSendType(selected.type)) { if (selected.postId) { handleNotificationPress(selected); return; } Alert.alert('📩 Send', `${selected.sentToName || selected.name} ko ye post bhej diya tha`); return; }
    if (selected.type === 'save') { Alert.alert('🔖 Saved', 'Post Saved collection me gaya'); return; }
    if (selected.postId) { goToPost(selected); return; }
    Alert.alert('Post', 'Post khul raha hai...');
  };
  const getIcon = (type) => {
    if (type === 'like') return { name: 'heart', color: '#FF3B30', bg: T.lightPurple };
    if (type === 'comment') return { name: 'chatbubble', color: '#06B6D4', bg: T.lightPurple };
    if (type === 'follow') return { name: 'person-add', color: T.purple, bg: T.lightPurple };
    if (type === 'mention') return { name: 'at', color: '#F59E0B', bg: T.lightPurple };
    if (type === 'message') return { name: 'mail', color: '#34C759', bg: T.lightPurple };
    if (isSendType(type)) return { name: 'paper-plane', color: '#00C7BE', bg: T.lightPurple };
    if (type === 'save') return { name: 'bookmark', color: '#AF52DE', bg: T.lightPurple };
    if (type === 'view') return { name: 'eye', color: '#34C759', bg: T.lightPurple };
    if (type === 'live') return { name: 'radio', color: '#FF3B30', bg: T.lightPurple };
    return { name: 'sparkles', color: T.purple, bg: T.lightPurple };
  };
  const Header = ({ title, onBack }) => (<View style={[styles.header, { backgroundColor: T.bg, borderBottomColor: T.border }]}><Pressable onPress={onBack} style={[styles.iconBtn, { backgroundColor: T.iconBg }]}><Ionicons name="chevron-back" size={24} color={T.text} /></Pressable><Text style={[styles.headerTitle, { color: T.text }]}>{title}</Text><View style={{ width: 38 }} /></View>);
  const InfoBox = ({ text }) => (<View style={[styles.infoBox, { backgroundColor: T.lightPurple, borderColor: T.purple }]}><Ionicons name="information-circle-outline" size={24} color={T.purple} /><Text style={[styles.infoText, { color: T.purple }]}>{text}</Text></View>);
  const ToggleRow = ({ label, sub, value, onChange }) => (<View style={[styles.toggleCard, { backgroundColor: T.card }]}><View style={{ flex: 1 }}><Text style={[styles.cardLabel, { color: T.text }]}>{label}</Text>{sub ? <Text style={{ color: T.sub, fontSize: 12, marginTop: 2 }}>{sub}</Text> : null}</View><Switch value={value} onValueChange={onChange} trackColor={{ false: '#9C9CA8', true: T.purple }} thumbColor="#fff" /></View>);
  if (view === 'sound') return (<SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}><Header title="Notifications Sound" onBack={() => setView('settings')} /><ScrollView contentContainerStyle={styles.pagePad}><ToggleRow label="Sound" sub={soundOn ? 'On' : 'Off'} value={soundOn} onChange={setSoundOn} /><Text style={[styles.sectionLabel, { color: T.text }]}>Har Sound Bajake Dekho</Text>{SAMPLE_SOUNDS.map(s => (<View key={s.name} style={[styles.card, { backgroundColor: T.card }]}><View style={{ flex: 1 }}><Text style={[styles.cardLabel, { color: T.text }]}>{s.name} {soundType === s.name ? '• Selected' : ''}</Text><Text style={{ color: T.sub, fontSize: 12 }}>{s.desc}</Text></View><Pressable onPress={() => playSoundPreview(s)} style={{ backgroundColor: T.purple, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 }}><Text style={{ color: '#fff', fontWeight: '800' }}>▶ Play</Text></Pressable></View>))}<InfoBox text="Play dabao to sound sunai dega." /></ScrollView></SafeAreaView>);
  if (view === 'vibration') return (<SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}><Header title="Vibration" onBack={() => setView('settings')} /><ScrollView contentContainerStyle={styles.pagePad}><ToggleRow label="Vibration" sub={vibOn ? 'On' : 'Off'} value={vibOn} onChange={setVibOn} /><Text style={[styles.sectionLabel, { color: T.text }]}>Har Vibration Feel Karke Dekho</Text>{SAMPLE_VIBRATIONS.map(v => (<View key={v.name} style={[styles.card, { backgroundColor: T.card }]}><View style={{ flex: 1 }}><Text style={[styles.cardLabel, { color: T.text }]}>{v.name} {vibType === v.name ? '• Selected' : ''}</Text><Text style={{ color: T.sub, fontSize: 12 }}>{v.desc}</Text></View><Pressable onPress={() => playVibPreview(v)} style={{ backgroundColor: T.purple, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 }}><Text style={{ color: '#fff', fontWeight: '800' }}>📳 Test</Text></Pressable></View>))}</ScrollView></SafeAreaView>);
  if (view === 'dnd') return (<SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}><Header title="Do Not Disturb" onBack={() => setView('settings')} /><ScrollView contentContainerStyle={styles.pagePad}><ToggleRow label="Do Not Disturb" sub={dnd ? 'Muted' : 'Off'} value={dnd} onChange={setDnd} /><ToggleRow label="Schedule" sub={schedule ? 'Auto' : 'Manual'} value={schedule} onChange={setSchedule} /><View style={[styles.card, { backgroundColor: T.card, flexDirection: 'column', alignItems: 'stretch' }]}><Text style={[styles.cardLabel, { color: T.text }]}>Schedule</Text><Text style={{ color: T.sub, marginTop: 4 }}>{startTime} - {endTime} tak DND rahega</Text><View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}><Pressable onPress={() => setStartTime('10:00 PM')} style={{ backgroundColor: T.purple, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Start 10 PM</Text></Pressable><Pressable onPress={() => setEndTime('07:00 AM')} style={{ backgroundColor: T.purple, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}><Text style={{ color: '#fff', fontWeight: '800' }}>End 7 AM</Text></Pressable></View></View><Pressable onPress={testDnd} style={[styles.primaryBtn, { backgroundColor: T.purple }]}><Text style={styles.primaryBtnText}>🌙 Test DND</Text></Pressable></ScrollView></SafeAreaView>);
  if (view === 'priority') return (<SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}><Header title="Priority Notifications" onBack={() => setView('settings')} /><ScrollView contentContainerStyle={styles.pagePad}><Text style={[styles.subTitle, { color: T.sub }]}>Inko DND me bhi notification aayega. Total: {priorityIds.length} selected</Text><View style={[styles.searchBox, { backgroundColor: T.inputBg, borderColor: T.border }]}><Ionicons name="search" size={20} color={T.sub} /><TextInput value={search} onChangeText={setSearch} placeholder="Search users..." placeholderTextColor={T.sub} style={[styles.searchInput, { color: T.text }]} /></View>{SAMPLE_PRIORITY_USERS.filter(u => u.name.toLowerCase().includes(search.toLowerCase())).map(u => { const on = priorityIds.includes(u.id); return (<Pressable key={u.id} onPress={() => togglePriority(u.id)} style={[styles.card, { backgroundColor: T.card }]}><View style={[styles.avatar, { backgroundColor: u.color, width: 48, height: 48, borderRadius: 24 }]}><Text style={styles.avatarText}>{u.letter}</Text></View><View style={{ flex: 1 }}><Text style={[styles.cardLabel, { color: T.text }]}>{u.name}</Text><Text style={{ color: T.sub, fontSize: 12 }}>{u.username}</Text></View><Text style={{ color: on ? T.purple : T.sub, fontWeight: '800' }}>{on ? '✓ Added' : '+ Add'}</Text></Pressable>); })}</ScrollView></SafeAreaView>);
  if (view === 'history') return (<SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}><Header title="Notification History" onBack={() => setView('list')} /><ScrollView contentContainerStyle={styles.pagePad}>{history.length === 0 ? <Text style={{ color: T.sub, textAlign: 'center', marginTop: 20 }}>Koi history nahi hai. Notification aayega tabhi dikhega.</Text> : history.map(it => (<View key={it.id} style={[styles.card, { backgroundColor: T.card }]}><View style={[styles.avatar, { backgroundColor: it.avatarColor, width: 48, height: 48, borderRadius: 24 }]}><Text style={styles.avatarText}>{it.avatarText}</Text></View><View style={{ flex: 1 }}><Text style={[styles.cardLabel, { color: T.text }]}>{it.name}</Text><Text style={{ color: T.sub }}>{it.text} • {it.time}</Text></View></View>))}<Pressable onPress={() => { setHistory([]); Alert.alert('History', 'History clear ho gayi'); }} style={[styles.dangerBtn, { borderColor: '#FF3B30', backgroundColor: T.lightPurple }]}><Text style={{ color: '#FF3B30', fontWeight: '800' }}>Clear History</Text></Pressable></ScrollView></SafeAreaView>);
  if (view === 'settings') return (<SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}><Header title="Notification Settings" onBack={() => setView('list')} /><ScrollView contentContainerStyle={styles.pagePad}><Text style={[styles.sectionLabel, { color: T.text }]}>Appearance</Text><View style={[styles.card, { backgroundColor: T.card, flexDirection: 'column', alignItems: 'stretch' }]}>{['Light', 'Dark'].map((m, i) => { const val = m.toLowerCase(); const sel = appearance === val; return (<Pressable key={m} onPress={() => setIsDark(val === 'dark')} style={[styles.radioRow, { borderBottomColor: T.border, borderBottomWidth: i === 1 ? 0 : 0.5 }]}><Ionicons name={val === 'light' ? 'sunny' : 'moon'} size={20} color={sel ? T.purple : T.sub} /><Text style={[styles.radioText, { color: T.text, flex: 1 }]}>{m} {sel ? '(Active)' : '(Dabao)'}</Text>{sel ? <View style={[styles.radioOn, { backgroundColor: T.purple }]}><Ionicons name="checkmark" size={14} color="#fff" /></View> : <View style={[styles.radioOff, { borderColor: T.sub }]} />}</Pressable>); })}</View><Text style={[styles.sectionLabel, { color: T.text }]}>Notifications</Text><ToggleRow label="Push Notifications" sub={notifOn ? 'On' : 'Off'} value={notifOn} onChange={setNotifOn} />{[{ t: 'Notification Sound', s: `${soundType} • Play`, icon: 'volume-high', fn: () => setView('sound') }, { t: 'Vibration', s: `${vibType} • Vibrate`, icon: 'phone-portrait', fn: () => setView('vibration') }, { t: 'Do Not Disturb', s: dnd ? 'On • Test' : 'Off • Test', icon: 'moon', fn: () => setView('dnd') }, { t: 'Priority Notifications', s: `${priorityIds.length} users`, icon: 'star', fn: () => setView('priority') }, { t: 'Notification History', s: `${history.length} items`, icon: 'time', fn: () => setView('history') }].map((r) => (<Pressable key={r.t} onPress={r.fn} style={[styles.card, { backgroundColor: T.card }]}><View style={[styles.smallIcon, { backgroundColor: T.iconBg }]}><Ionicons name={r.icon} size={20} color={T.purple} /></View><View style={{ flex: 1 }}><Text style={[styles.cardLabel, { color: T.text }]}>{r.t}</Text><Text style={{ color: T.sub, fontSize: 12 }}>{r.s}</Text></View><Ionicons name="chevron-forward" size={20} color={T.sub} /></Pressable>))}</ScrollView></SafeAreaView>);
  if (view === 'detail' && selected) return (<SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}><Header title="Notification" onBack={() => setView('list')} /><ScrollView contentContainerStyle={styles.pagePad}><View style={[styles.card, { backgroundColor: T.card, flexDirection: 'column', alignItems: 'stretch', gap: 12 }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Pressable onPress={() => goToProfile(selected)}><View style={[styles.avatar, { backgroundColor: selected.avatarColor, width: 52, height: 52, borderRadius: 26 }]}><Text style={styles.avatarText}>{selected.avatarText}</Text></View></Pressable><View style={{ flex: 1 }}><Pressable onPress={() => goToProfile(selected)}><Text style={[styles.cardLabel, { color: T.text }]}>{selected.name}</Text></Pressable><Text style={{ color: T.sub }}>{selected.text} • {selected.time} • Type: {selected.type}</Text></View></View>{selected.postTitle ? (<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: T.lightPurple, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}><Ionicons name={isShortsItem(selected) ? 'film' : 'image'} size={16} color={T.purple} /><Text style={{ color: T.text, fontSize: 13, fontWeight: '700', flex: 1 }} numberOfLines={1}>On: {selected.postTitle}</Text></View>) : null}<View style={[styles.detailThumb, { backgroundColor: selected.thumbColor || T.card2 }]}><Ionicons name={selected.thumbIcon || 'image'} size={48} color={selected.thumbIconColor || T.purple} /></View><Text style={{ color: T.sub, fontSize: 13 }}>Ye {selected.type} type ka notification hai.</Text>{selected.type === 'comment' && (<View style={{ flexDirection: 'row', gap: 8 }}><TextInput value={replyText} onChangeText={setReplyText} placeholder="Reply likho..." placeholderTextColor={T.sub} style={{ flex: 1, backgroundColor: T.inputBg, borderWidth: 1, borderColor: T.border, borderRadius: 12, paddingHorizontal: 12, height: 44, color: T.text }} /><Pressable onPress={onDetailAction} style={{ backgroundColor: T.purple, paddingHorizontal: 16, height: 44, borderRadius: 12, justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800' }}>Send</Text></Pressable></View>)}</View><Pressable onPress={onDetailAction} style={[styles.primaryBtn, { backgroundColor: T.purple }]}><Text style={styles.primaryBtnText}>{selected.type === 'follow' ? (selected.isFollowing ? 'Following ✓' : 'Follow Back') : selected.type === 'comment' ? 'View Comments' : selected.type === 'like' ? 'View Liked Post ❤️' : selected.type === 'message' ? 'Open Chat 💬' : selected.type === 'mention' ? 'View Mention in Chat 💬' : 'View Post'}</Text></Pressable><Pressable onPress={() => goToProfile(selected)} style={[styles.primaryBtn, { backgroundColor: T.card, borderWidth: 1, borderColor: T.border }]}><Text style={[styles.primaryBtnText, { color: T.text }]}>View Profile - {selected.name}</Text></Pressable>{selected.postId ? (<Pressable onPress={() => goToPost(selected)} style={[styles.primaryBtn, { backgroundColor: T.card, borderWidth: 1, borderColor: T.border }]}><Text style={[styles.primaryBtnText, { color: T.text }]}>View Post • {selected.postTitle || `Post #${selected.postId}`}</Text></Pressable>) : null}</ScrollView></SafeAreaView>);
  const renderRow = (item) => {
    const icon = getIcon(item.type); const showFollowBtn = item.type === 'follow' || item.isFollowBack;
    const postLabel = item.postTitle ? ` • on ${item.postTitle}` : (item.postId ? ` • on Post #${item.postId}` : '');
    return (<Pressable key={item.id} onPress={() => handleNotificationPress(item)} onLongPress={() => { setSelected(item); setView('detail'); setShowDetailMenu(true); }} style={[styles.rowWrap, { backgroundColor: T.bg, borderBottomColor: T.border }, item.unread && { backgroundColor: T.unreadBg }]}><Pressable onPress={(e) => { e.stopPropagation(); goToProfile(item); }} hitSlop={6}><View><View style={[styles.avatar, { backgroundColor: item.avatarColor, width: isSmall ? 46 : 52, height: isSmall ? 46 : 52, borderRadius: isSmall ? 23 : 26 }]}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 22 }}>{item.avatarText}</Text></View><View style={[styles.miniIcon, { backgroundColor: icon.bg, borderColor: T.bg }]}><Ionicons name={icon.name} size={11} color={icon.color} /></View></View></Pressable><View style={{ flex: 1 }}><Pressable onPress={(e) => { e.stopPropagation(); goToProfile(item); }}><Text style={[styles.name, { color: T.text }]} numberOfLines={2}>{item.name} <Text style={[styles.sub, { color: T.sub }]}> {item.text}</Text></Text></Pressable><Text style={[styles.time, { color: T.sub2 }]}>{item.time} ago • {item.username} • {item.type}{postLabel}</Text>{item.type === 'like' ? (<Text style={{ color: '#FF3B30', fontSize: 12, fontWeight: '700', marginTop: 2 }} numberOfLines={1}>❤️ {item.postTitle} • Tap to View Liked Post</Text>) : null}{item.type === 'mention' ? (<Text style={{ color: '#F59E0B', fontSize: 12, fontWeight: '700', marginTop: 2 }} numberOfLines={1}>📣 {item.name} ne mention kiya • Tap to View in Chat 💬</Text>) : null}{item.type === 'message' ? (<Text style={{ color: '#34C759', fontSize: 12, fontWeight: '700', marginTop: 2 }} numberOfLines={1}>💬 Tap to Open Chat</Text>) : null}{item.type === 'follow' ? (<Text style={{ color: T.purple, fontSize: 12, fontWeight: '700', marginTop: 2 }} numberOfLines={1}>👤 Tap to View Profile</Text>) : null}</View>{showFollowBtn ? (<Pressable onPress={(e) => { e.stopPropagation(); toggleFollow(item.id); }} style={[styles.followBtn, item.isFollowing ? styles.followingBtn : { backgroundColor: T.purple }, item.isFollowing && { backgroundColor: T.card2, borderWidth: 1, borderColor: T.border }]}><Text style={[styles.followText, item.isFollowing && { color: T.text }]}>{item.isFollowing ? 'Following' : 'Follow Back'}</Text></Pressable>) : item.thumbType ? (<Pressable onPress={(e) => { e.stopPropagation(); goToPost(item); }} style={[styles.thumb, { backgroundColor: item.thumbColor, borderColor: T.border }]}><Ionicons name={item.thumbIcon} size={22} color={item.thumbIconColor} />{item.thumbType === 'reel' && <View style={styles.reelBadge}><Ionicons name="play" size={8} color="#000" /></View>}</Pressable>) : null}{item.unread && <View style={[styles.unreadDot, { backgroundColor: T.purple }]} />}</Pressable>);
  };
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}>
      <View style={[styles.header, { backgroundColor: T.bg, borderBottomColor: T.border }]}>
        <Pressable onPress={goBackToHome} style={[styles.iconBtn, { backgroundColor: T.iconBg }]}><Ionicons name="chevron-back" size={24} color={T.text} /></Pressable>
        <Text style={[styles.headerTitle, { color: T.text }]}>Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}</Text>
        <Pressable onPress={markAllRead} style={[styles.iconBtn, { backgroundColor: T.iconBg }]}><Ionicons name="checkmark-done" size={22} color={unreadCount > 0 ? T.purple : T.sub} /></Pressable>
        <Pressable onPress={() => setShowMenu(true)} style={[styles.iconBtn, { backgroundColor: T.iconBg }]}><Ionicons name="ellipsis-horizontal" size={22} color={T.text} /></Pressable>
      </View>
      <View style={[styles.tabsWrap, { borderBottomColor: T.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsContent} style={styles.tabsScroll}>
          {TABS.map(t => (<Pressable key={t} onPress={() => setActiveTab(t)} style={[styles.tabBtn, { borderColor: T.border, backgroundColor: T.card }, activeTab === t && { backgroundColor: T.purple, borderColor: T.purple }]}><Text style={[styles.tabText, { color: T.sub }, activeTab === t && styles.tabTextActive]}>{t}</Text></Pressable>))}
          <Pressable onPress={() => setShowOnlyUnread(!showOnlyUnread)} style={[styles.tabBtn, { borderColor: T.border, backgroundColor: T.card }, showOnlyUnread && { backgroundColor: T.purple, borderColor: T.purple }]}><Text style={[styles.tabText, { color: T.sub }, showOnlyUnread && styles.tabUnreadText]}>Unread {unreadCount > 0 ? `(${unreadCount})` : ''}</Text></Pressable>
        </ScrollView>
      </View>
      {!N.push && (<View style={[styles.infoBox, { backgroundColor: T.lightPurple, borderColor: T.purple, marginHorizontal: 16, marginTop: 12 }]}><Ionicons name="notifications-off-outline" size={24} color={T.purple} /><Text style={[styles.infoText, { color: T.purple }]}>Push OFF hai. Profile &gt; Notifications me jaake ON karo.</Text></View>)}
      <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={T.purple} />} contentContainerStyle={{ paddingBottom: 20 }}>
        {loading ? <ActivityIndicator color={T.purple} style={{ marginTop: 40 }} /> : filtered.length === 0 ? (<View style={styles.empty}><View style={styles.bellWrap}><Ionicons name="notifications" size={110} color={T.purple} /><View style={[styles.sparkDot1, { backgroundColor: T.purple }]} /><View style={[styles.sparkDot2, { backgroundColor: T.purple }]} /><View style={[styles.sparkDot3, { backgroundColor: T.purple }]} /></View><Text style={[styles.emptyTitle, { color: T.text }]}>{!N.push ? 'Notifications OFF Hai' : "You're all set!"}</Text><Text style={[styles.emptySub, { color: T.sub }]}>{!N.push ? 'Push ON karo, tabhi notification dikhenge.' : "Koi notification nahi hai.\nKoi Like / Follow karega to yaha aa jayega."}</Text><Pressable onPress={() => { setActiveTab('All'); setShowOnlyUnread(false); loadBackend(); }} style={[styles.emptyBtn, { backgroundColor: T.purple }]}><Text style={{ color: '#fff', fontWeight: '800' }}>Refresh</Text></Pressable></View>) : (<View>{newList.length > 0 && <Text style={[styles.section, { color: T.text }]}>New</Text>}{newList.map(renderRow)}{earlierList.length > 0 && <Text style={[styles.section, { color: T.text }]}>Earlier</Text>}{earlierList.map(renderRow)}<Text style={{ color: T.sub2, fontSize: 11, textAlign: 'center', marginTop: 18 }}>NEXO • Long press for options</Text></View>)}
      </ScrollView>
      <InfinityMenu visible={showMenu} onClose={() => setShowMenu(false)} T={T} title="NOTIFICATIONS • INFINITY">
        <InfinityMenuRow T={T} icon="settings-outline" iconBg={T.lightPurple} iconColor={T.purple} label="Notification Settings" sub="Sound, vibration, DND & more" onPress={() => { setShowMenu(false); setView('settings'); }} />
        <InfinityMenuRow T={T} icon="checkmark-done" iconBg={T.lightPurple} iconColor="#34C759" label="Mark all as read" sub={`${unreadCount} unread`} onPress={markAllRead} />
        <InfinityMenuRow T={T} icon="time-outline" iconBg={T.lightPurple} iconColor="#06B6D4" label="Notification History" sub={`${history.length} items`} onPress={() => { setShowMenu(false); setView('history'); }} />
        <InfinityMenuRow T={T} icon={appearance === 'light' ? 'moon' : 'sunny'} iconBg={T.lightPurple} iconColor={T.purple} label={`Switch to ${appearance === 'light' ? 'Dark' : 'Light'} Mode`} sub={appearance === 'light' ? 'Dark mode on karo' : 'Light mode on karo'} onPress={() => { setShowMenu(false); setIsDark(!isDark); }} />
        <InfinityMenuRow T={T} icon="trash-outline" iconBg="#FEE2E2" iconColor="#FF3B30" label="Clear all notifications" sub="Sab delete ho jayenge" danger onPress={clearAll} isLast />
      </InfinityMenu>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, gap: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 19, fontWeight: '800', flex: 1 },
  pagePad: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  sectionLabel: { fontSize: 15, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  subTitle: { fontSize: 13, marginBottom: 12 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 14, marginBottom: 10 },
  cardLabel: { fontSize: 15, fontWeight: '700' },
  smallIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '900', fontSize: 20 },
  primaryBtn: { paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  dangerBtn: { borderWidth: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  infoBox: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, padding: 12 },
  infoText: { flex: 1, fontSize: 13, fontWeight: '700', lineHeight: 18 },
  toggleCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 14, marginBottom: 10 },
  radioRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  radioText: { fontSize: 15, fontWeight: '700' },
  radioOn: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  radioOff: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 46, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 15 },
  detailThumb: { height: 150, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowWrap: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 0.5 },
  miniIcon: { position: 'absolute', bottom: 0, right: 0, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  name: { fontSize: 14, fontWeight: '700', lineHeight: 19 },
  sub: { fontWeight: '400', fontSize: 13 },
  time: { fontSize: 11, marginTop: 3 },
  followBtn: { height: 32, minWidth: 92, paddingHorizontal: 12, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  followingBtn: {},
  followText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  thumb: { width: 52, height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  reelBadge: { position: 'absolute', bottom: 4, right: 4, backgroundColor: '#fff', width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  unreadDot: { width: 9, height: 9, borderRadius: 5 },
  tabsWrap: { borderBottomWidth: 1 },
  tabsScroll: { height: 48 },
  tabsContent: { alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  tabBtn: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 },
  tabText: { fontSize: 13, fontWeight: '800' },
  tabTextActive: { color: '#fff' },
  tabUnreadText: { color: '#fff' },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 20 },
  bellWrap: { width: 130, height: 130, alignItems: 'center', justifyContent: 'center' },
  sparkDot1: { position: 'absolute', top: 8, left: 18, width: 10, height: 10, borderRadius: 5 },
  sparkDot2: { position: 'absolute', top: 20, right: 14, width: 7, height: 7, borderRadius: 4 },
  sparkDot3: { position: 'absolute', bottom: 18, left: 10, width: 8, height: 8, borderRadius: 4 },
  emptyTitle: { fontSize: 20, fontWeight: '900', marginTop: 12, textAlign: 'center' },
  emptySub: { fontSize: 14, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  emptyBtn: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 12, marginTop: 16 },
  section: { fontSize: 15, fontWeight: '800', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
  infinityBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  infinitySheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, padding: 16, paddingBottom: 24 },
  infinityHandle: { width: 44, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  infinityTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 10 },
  infinityCancel: { paddingVertical: 13, borderRadius: 12, marginTop: 12 },
  infinityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  infinityIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  infinityRowText: { fontSize: 15, fontWeight: '700' },
});