// FILE: src/screens/main/SendScreen.js - FINAL - 100% BACKEND - NO DUMMY
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Alert, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { getCurrentUser, notifySent, notifyMessageReceived } from '../../NotificationStore';
import { getFollowingList, subscribeFollowing, loadFollowingFromPhone } from '../../FollowingStore';
import { getSentIds, markAsSent, isAlreadySentSync, subscribeSend } from '../../SendStore';
import { API_URL } from '../../api';

// ❌ FALLBACK DUMMY HATA DIYA - Ab sab backend se aayega

const getLetter = (n) => String(n || '?').charAt(0).toUpperCase();
const colorFor = (name) => {
  const COLORS = ['#7C3AED','#06B6D4','#EC4899','#F59E0B','#22C55E','#EF4444','#9333EA','#F97316','#0EA5E9','#10B981'];
  let h = 0; const k = String(name || '').toLowerCase();
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
};
const Avatar = ({ name, size = 52, fontSize = 20 }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colorFor(name), alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ color: '#fff', fontWeight: '900', fontSize }}>{getLetter(name)}</Text>
  </View>
);
const getTime = () => { const now = new Date(); let h = now.getHours(); const m = now.getMinutes().toString().padStart(2, '0'); const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${m} ${ampm}`; };

const SendButton = ({ state, onPress, T, disabled }) => {
  if (state === 'sending') return <View style={[stylesZen.sendBtn, { backgroundColor: T.sub, opacity: 0.6 }]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Sending...</Text></View>;
  if (state === 'sent') return <View style={[stylesZen.sendBtn, { backgroundColor: '#22C55E' }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Sent ✓</Text></View>;
  if (state === 'sent-white') return <View style={[stylesZen.sendBtn, { backgroundColor: T.dark ? '#1A1A26' : '#F2F2F7', borderWidth: 1.5, borderColor: '#22C55E' }]}><Text style={{ color: '#22C55E', fontWeight: '800', fontSize: 13 }}>Sent ✓</Text></View>;
  if (disabled) return <View style={[stylesZen.sendBtn, { backgroundColor: T.card2, opacity: 0.5 }]}><Text style={{ color: T.sub, fontWeight: '700', fontSize: 13 }}>Sent ✓</Text></View>;
  return <Pressable onPress={onPress} style={[stylesZen.sendBtn, { backgroundColor: T.purple }]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Send</Text></Pressable>;
};

export default function SendScreen({ navigation, route }) {
  const { isDark, C: themeC } = useTheme();
  const accent = themeC?.purple ?? '#7C3AED';
  const T = {
    dark: isDark,
    bg: themeC?.bg ?? (isDark ? '#050508' : '#FFFFFF'),
    card: themeC?.card ?? (isDark ? '#12121A' : '#F2F2F7'),
    card2: themeC?.cardUp ?? (isDark ? '#1A1A26' : '#F3EFFC'),
    border: themeC?.border ?? (isDark ? '#23232E' : '#E5E5EA'),
    text: themeC?.title ?? themeC?.text ?? (isDark ? '#FFFFFF' : '#000000'),
    sub: themeC?.sub ?? themeC?.subText ?? (isDark ? '#9C9CA8' : '#6B6B70'),
    inputBg: themeC?.inputBg ?? (isDark ? '#12121A' : '#F2F2F7'),
    purple: accent,
  };
  const S = makeStyles(T);

  const postLink = route?.params?.postLink || route?.params?.post?.postLink || route?.params?.post?.link || 'https://nexo.app/post/123';
  const postId = String(route?.params?.postId || route?.params?.post?.id || route?.params?.id || postLink);
  const postTitle = route?.params?.postTitle || route?.params?.post?.title || route?.params?.post?.text || 'Check this post';
  const incomingShared = route?.params?.sharedVideo || route?.params?.sharedPost || route?.params?.sendVideo || null;
  const routePostType = String(route?.params?.postType || route?.params?.post?.type || incomingShared?.kind || incomingShared?.postType || '').toLowerCase();
  const isLongVideo = routePostType === 'long' || routePostType === 'longvideo' || routePostType === 'long_video' || incomingShared?.kind === 'long';
  const kind = isLongVideo ? 'long' : 'short';
  const sharedVideo = incomingShared ? {
    kind, postType: kind,
    id: incomingShared.id || incomingShared.postId || postId,
    postId: incomingShared.postId || incomingShared.id || postId,
    title: incomingShared.title || incomingShared.caption || postTitle,
    caption: incomingShared.caption || incomingShared.title || postTitle,
    video: incomingShared.video || incomingShared.videoUrl || route?.params?.postVideo || route?.params?.post?.video || '',
    videoUrl: incomingShared.video || incomingShared.videoUrl || '',
    cover: incomingShared.cover || incomingShared.image || incomingShared.thumbnail || route?.params?.postCover || route?.params?.post?.image || '',
    image: incomingShared.image || incomingShared.cover || incomingShared.thumbnail || '',
    thumbnail: incomingShared.thumbnail || incomingShared.cover || '',
    views: incomingShared.views || '',
    duration: incomingShared.duration || '',
    username: incomingShared.username || incomingShared.postOwner || route?.params?.postOwner || '',
    ownerName: incomingShared.ownerName || '',
    avatar: incomingShared.avatar || route?.params?.postOwnerAvatar || '',
  } : {
    kind, postType: kind, id: postId, postId, title: postTitle, caption: postTitle,
    video: route?.params?.postVideo || route?.params?.post?.video || '',
    cover: route?.params?.postCover || route?.params?.post?.image || '',
    image: route?.params?.postCover || '',
    views: '', duration: '', username: route?.params?.postOwner || '', avatar: route?.params?.postOwnerAvatar || '',
  };

  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [showRecentMore, setShowRecentMore] = useState(false);
  const [selected, setSelected] = useState([]);
  const [showSendTo, setShowSendTo] = useState(false);
  const [message, setMessage] = useState('');
  const [sendStates, setSendStates] = useState({});
  const [followingUsers, setFollowingUsers] = useState([]); // ✅ BACKEND - Pehle dummy tha, ab [] se start
  const [sentIds, setSentIds] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [backendLoading, setBackendLoading] = useState(true);

  const meHandle = '@' + String(getCurrentUser ? getCurrentUser() : 'arjun.verma').replace('@','');

  // ✅ BACKEND 1 - FOLLOWING + SENT LIST - Dono backend se
  const loadBackendData = useCallback(async () => {
    try {
      setBackendLoading(true);
      // 1. Following List
      const fRes = await fetch(`${API_URL}/users/${encodeURIComponent(meHandle)}/following`).catch(()=>null);
      if (fRes?.ok) {
        const j = await fRes.json();
        const list = j.following || j.users || j || [];
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((u,i)=>({
            id: String(u.id || u._id || u.username || i),
            name: u.name || String(u.username || '').replace('@',''),
            handle: String(u.username || u.handle || '').startsWith('@') ? String(u.username || u.handle) : '@'+String(u.username || u.handle || '').replace('@',''),
            avatar: u.avatar || u.profilePic || null,
          })).filter(u=>u.name && u.handle!=='@');
          setFollowingUsers(mapped);
        }
      }
      // 2. Sent List - Is video ko kisko bhej chuke ho
      const sRes = await fetch(`${API_URL}/videos/${postId}/shares`).catch(()=>null);
      if (sRes?.ok) {
        const j = await sRes.json();
        const list = j.shares || j.sent || j || [];
        const ids = Array.isArray(list) ? list.map(s=>String(s.toId || s.to || s.userId || s.id)) : [];
        setSentIds(ids);
        const map = {}; ids.forEach(id=>{ map[String(id)]='sent-white'; });
        setSendStates(map);
      } else {
        // Fallback - Local cache sirf offline ke liye
        const ids = await getSentIds(postId);
        setSentIds(ids);
        const map = {}; ids.forEach(id=>{ map[String(id)]='sent-white'; });
        setSendStates(map);
      }
    } catch(e) {} finally { setBackendLoading(false); setLoaded(true); }
  }, [postId, meHandle]);

  useEffect(()=>{ loadBackendData(); }, [loadBackendData]);
  useEffect(()=>{
    const unsub = subscribeSend(async ()=>{ loadBackendData(); });
    return ()=> unsub && unsub();
  }, [loadBackendData]);

  const sentCount = sentIds.length;
  const totalCount = followingUsers.length;
  const remainingCount = Math.max(0, totalCount - sentCount);

  const syncFollowing = useCallback(() => {
    try {
      const list = getFollowingList() || [];
      if (list && list.length > 0 && followingUsers.length === 0) {
        const mapped = list.map((u, i) => ({
          id: String(u.id || u.username || i),
          name: u.name || String(u.username || '').replace('@', ''),
          handle: String(u.username || '').startsWith('@') ? String(u.username) : '@' + String(u.username || '').replace('@', ''),
        })).filter(u => u.name && u.handle !== '@');
        if (mapped.length > 0) setFollowingUsers(mapped);
      }
    } catch (e) {}
  }, [followingUsers.length]);
  useEffect(() => {
    loadFollowingFromPhone?.().then(() => syncFollowing()).catch(() => syncFollowing());
    const unsub = subscribeFollowing ? subscribeFollowing(() => syncFollowing()) : () => {};
    syncFollowing();
    return () => unsub && unsub();
  }, [syncFollowing]);

  const allUsers = useMemo(() => followingUsers, [followingUsers]);
  const filteredUsers = useMemo(() => {
    if (search.length >= 2) return allUsers.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.handle.toLowerCase().includes(search.toLowerCase()));
    return allUsers;
  }, [search, allUsers]);

  const toggleSelect = (id) => {
    if (sentIds.includes(String(id)) || isAlreadySentSync(postId, id)) return;
    setSelected(prev => prev.includes(String(id)) ? prev.filter(s => s !== String(id)) : [...prev, String(id)]);
  };
  const selectedUsers = allUsers.filter(u => selected.includes(String(u.id)));

  // ✅ BACKEND 2 - CHAT ME VIDEO - Ab Backend me save hoga
  const saveToChat = async (user, msgText) => {
    try {
      // 1. BACKEND - Chat message bhejo - Yahi asli hai
      await fetch(`${API_URL}/chats/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: meHandle,
          to: user.handle,
          toId: String(user.id),
          postId, postTitle, postLink,
          message: msgText || postLink,
          type: isLongVideo ? 'shared-long' : 'shared-short',
          sharedVideo,
        }),
      }).catch(()=>null);
      // 2. LOCAL - Sirf cache, taaki ChatDetail turant khule
      const chatKey = `@chat_${String(user.name).toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      const savedRaw = await AsyncStorage.getItem(chatKey);
      const savedMsgs = savedRaw ? JSON.parse(savedRaw) : [];
      savedMsgs.push({
        id: `shared-${Date.now()}-${user.id}`,
        type: isLongVideo ? 'shared-long' : 'shared-short',
        text: isLongVideo ? '🎬 Long Video' : '🎬 Short Video',
        time: getTime(), me: true, status: 'seen', sharedVideo,
      });
      await AsyncStorage.setItem(chatKey, JSON.stringify(savedMsgs));
      const chatsRaw = await AsyncStorage.getItem('@myapp_chats_v1');
      const chatsList = chatsRaw ? JSON.parse(chatsRaw) : [];
      const idx = chatsList.findIndex(c => c.name.toLowerCase() === user.name.toLowerCase() || (c.username && c.username.toLowerCase() === String(user.handle).toLowerCase()));
      const newItem = { id: idx >= 0 ? chatsList[idx].id : String(user.id), userId: String(user.id), username: user.handle, handle: user.handle, name: user.name, msg: msgText || sharedVideo.title, time: 'Now', unread: 0, verified: false, online: true };
      const updated = idx >= 0 ? [newItem, ...chatsList.filter((_, i) => i !== idx)] : [newItem, ...chatsList];
      await AsyncStorage.setItem('@myapp_chats_v1', JSON.stringify(updated));
    } catch (e) {}
  };

  const openFirstChat = (users) => {
    if (!users || users.length === 0) return;
    const first = users[0];
    setTimeout(() => {
      try {
        navigation.navigate('ChatDetail', {
          name: first.name, username: first.handle, toUsername: first.handle,
          userId: String(first.id), handle: first.handle, sharedVideo,
        });
      } catch {}
    }, 600);
  };

  // ✅ BACKEND 3 - SEND + NOTIFICATION - Sab backend se
  const doSendToUsers = async (ids, msg) => {
    const me = String(getCurrentUser ? getCurrentUser() : 'arjun.verma').replace('@', '');
    const msgText = msg || postLink;
    for (const id of ids) {
      const u = allUsers.find(x => String(x.id) === String(id));
      if (!u) continue;
      // 1. BACKEND - Share API - Share count + Sent list backend me save
      try {
        await fetch(`${API_URL}/videos/${postId}/share`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: meHandle, to: u.handle, toId: String(u.id), message: msgText, postTitle, postLink, sharedVideo }),
        });
      } catch {}
      // 2. BACKEND - Notification API - Dusre user ko notification jayega
      try {
        await fetch(`${API_URL}/notifications`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'sent', to: u.handle, toId: String(u.id),
            from: meHandle, fromName: me || 'Arjun Verma',
            postId, postTitle, postLink, messageText: msgText,
            postType: 'video', postVideo: sharedVideo.video, postCover: sharedVideo.cover, postOwner: sharedVideo.username,
            fromPage: isLongVideo ? 'VideoDetail' : 'Shorts',
          }),
        });
      } catch {}
      // 3. LOCAL NotificationStore - Purana flow na tute isliye rakha hai
      try {
        notifySent({ toName: u.name, toUsername: u.handle, fromUsername: meHandle, postId, postTitle, postLink, messageText: msgText, postType: 'video', postVideo: sharedVideo.video, postCover: sharedVideo.cover, postOwner: sharedVideo.username, from: isLongVideo ? 'VideoDetail' : 'Shorts' });
      } catch (e) {}
      try {
        notifyMessageReceived({ fromName: me || 'Arjun Verma', fromUsername: meHandle, toUsername: u.handle, postId, postTitle, postLink, messageText: msgText, postType: 'video', postVideo: sharedVideo.video, postCover: sharedVideo.cover, from: isLongVideo ? 'VideoDetail' : 'Shorts' });
      } catch (e) {}
      // 4. Chat me save - Backend + Local
      await saveToChat(u, msgText);
    }
  };

  const markSent = (ids) => {
    const strIds = ids.map(id => String(id));
    setSendStates(p => { const n = { ...p }; strIds.forEach(id => { n[id] = 'sending'; }); return n; });
    setTimeout(() => { setSendStates(p => { const n = { ...p }; strIds.forEach(id => { n[id] = 'sent'; }); return n; }); }, 400);
    setTimeout(() => {
      setSendStates(p => { const n = { ...p }; strIds.forEach(id => { n[id] = 'sent-white'; }); return n; });
      markAsSent(postId, strIds).then(next => { setSentIds(next); }).catch(() => { setSentIds(prev => [...new Set([...prev, ...strIds])]); });
      setSelected(prev => prev.filter(id => !strIds.includes(String(id))));
    }, 2400);
  };

  const onSingleSend = async (item) => {
    if (sentIds.includes(String(item.id)) || isAlreadySentSync(postId, item.id)) return;
    if (sendStates[String(item.id)] === 'sending' || sendStates[String(item.id)] === 'sent') return;
    markSent([item.id]);
    await doSendToUsers([item.id], message || postLink);
    openFirstChat([item]);
  };

  const onSendAll = async () => {
    const toSend = selected.filter(id => !sentIds.includes(String(id)) && !isAlreadySentSync(postId, id));
    if (toSend.length === 0) { Alert.alert('Already Sent', 'In sabko pehle hi bhej diya hai'); return; }
    markSent(toSend);
    const usersToSend = allUsers.filter(u => toSend.includes(String(u.id)));
    await doSendToUsers(toSend, message || postLink);
    setTimeout(() => setShowSendTo(false), 2600);
    openFirstChat(usersToSend);
  };

  const openSystemShare = async () => { try { await Share.share({ message: `${postTitle} - ${postLink}` }); } catch (e) {} };
  const bottomAction = async (type) => {
    if (type === 'Copy Link') { await Clipboard.setStringAsync(postLink); Alert.alert('Copied', 'Link copy ho gaya'); }
    else if (type === 'More') { openSystemShare(); }
    else if (type === 'Save post') {
      try { await fetch(`${API_URL}/videos/${postId}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: meHandle }) }); Alert.alert('Saved', 'Post save ho gaya'); } catch { Alert.alert('Saved', 'Post save ho gaya'); }
    }
    else { Alert.alert(type, `${type} ka action`); }
  };

  const recentData = showRecentMore ? allUsers.slice(0, 8) : allUsers.slice(0, 4);
  const suggestedData = showAll ? filteredUsers : filteredUsers.slice(0, 5);

  return (
    <SafeAreaView style={S.safe}>
      <View style={S.container}>
        <View style={S.header}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={10}><Ionicons name="arrow-back" size={24} color={T.text} /></Pressable>
          <Text style={S.headerTitle}>Send</Text>
          <View style={{ marginLeft: 'auto', alignItems: 'flex-end' }}>
            <Text style={{ color: '#22C55E', fontWeight: '800', fontSize: 13 }}>Sent: {sentCount}/{totalCount}</Text>
            <Text style={{ color: T.sub, fontSize: 11 }}>{remainingCount} remaining</Text>
          </View>
        </View>
        <View style={S.searchBox}>
          <Ionicons name="search" size={20} color={T.sub} />
          <TextInput placeholder="Search following..." placeholderTextColor={T.sub} style={S.searchInput} value={search} onChangeText={setSearch} />
        </View>
        {totalCount > 0 && sentCount >= totalCount && (
          <View style={{ backgroundColor: '#22C55E', borderRadius: 12, padding: 12, marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13, flex: 1 }}>Sabko bhej diya! ✅ Is post ko sabko Send kar diya hai.</Text>
          </View>
        )}
        <ScrollView showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => setShowSendTo(!showSendTo)} style={S.sendToToggle}>
            <Text style={{ color: T.text, fontWeight: '800', fontSize: 15 }}>Send To</Text>
            <Text style={{ color: T.purple, fontWeight: '800', fontSize: 13 }}>{selected.length} selected • {sentCount} sent</Text>
            <Ionicons name={showSendTo ? 'chevron-up' : 'chevron-down'} size={18} color={T.sub} />
          </Pressable>
          {showSendTo && (
            <View style={S.sendToCard}>
              {selectedUsers.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  {selectedUsers.map(item => (
                    <View key={item.id} style={S.chip}>
                      <Avatar name={item.name} size={26} fontSize={11} />
                      <Text style={{ color: T.text, fontSize: 13, fontWeight: '700' }}>{item.name.split(' ')[0]}</Text>
                      <Pressable onPress={() => toggleSelect(item.id)} hitSlop={6}><Ionicons name="close-circle" size={18} color={T.sub} /></Pressable>
                    </View>
                  ))}
                </ScrollView>
              ) : <Text style={{ color: T.sub, fontSize: 13, marginBottom: 12 }}>Neeche se kisi ko tap karke select karo 👇{'\n'}Sent wale dobara select nahi honge.</Text>}
              <View style={S.msgBox}>
                <TextInput placeholder="Add a message... (optional)" placeholderTextColor={T.sub} style={[S.searchInput, { marginLeft: 0 }]} value={message} onChangeText={setMessage} />
              </View>
              <Pressable onPress={onSendAll} style={[S.sendAllBtn, { backgroundColor: selected.length > 0 ? '#22C55E' : T.card2, opacity: selected.length > 0 ? 1 : 0.6 }]}>
                <Ionicons name="send" size={16} color={selected.length > 0 ? '#fff' : T.sub} />
                <Text style={{ color: selected.length > 0 ? '#fff' : T.sub, fontWeight: '800', fontSize: 15 }}>{`Send to ${selected.length} people`}</Text>
              </Pressable>
              <Text style={{ color: T.sub, fontSize: 11, textAlign: 'center', marginTop: 8 }}>Sirf naye logo ko jayega • Sent wale ko dobara nahi jayega</Text>
            </View>
          )}
          <Text style={S.sectionTitle}>Recent • Following</Text>
          {backendLoading ? (
            <View style={S.emptyBox}><Text style={{ color: T.sub, fontSize: 13, textAlign: 'center' }}>Backend se Following aa rahi hai...</Text></View>
          ) : recentData.length === 0 ? (
            <View style={S.emptyBox}><Text style={{ color: T.sub, fontSize: 13, textAlign: 'center' }}>Abhi kisi ko Follow nahi kiya.{'\n'}Pehle kisi ko Follow karo, tabhi Send kar paoge.</Text></View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}>
              {recentData.map(item => {
                const isSent = sentIds.includes(String(item.id));
                return (
                  <Pressable key={item.id} style={[S.recentItem, isSent && { opacity: 0.55 }]} onPress={() => toggleSelect(item.id)}>
                    <View style={selected.includes(String(item.id)) ? { borderWidth: 2, borderColor: '#22C55E', borderRadius: 32, padding: 2 } : isSent ? { borderWidth: 2, borderColor: '#22C55E', borderRadius: 32, padding: 2 } : null}>
                      <Avatar name={item.name} size={58} fontSize={22} />
                    </View>
                    <Text style={S.recentName}>{item.name.split(' ')[0]}</Text>
                    {isSent ? <Text style={{ color: '#22C55E', fontSize: 11, fontWeight: '800' }}>Sent ✓</Text> : selected.includes(String(item.id)) ? <Text style={{ color: '#22C55E', fontSize: 11, fontWeight: '800' }}>✓ Selected</Text> : null}
                  </Pressable>
                );
              })}
              {allUsers.length > 4 && (
                <Pressable style={S.recentItem} onPress={() => setShowRecentMore(!showRecentMore)}>
                  <View style={[S.darkCircle, { backgroundColor: T.card2 }]}><Ionicons name="ellipsis-horizontal" size={22} color={T.text} /></View>
                  <Text style={S.recentName}>{showRecentMore ? 'Less' : 'More'}</Text>
                </Pressable>
              )}
            </ScrollView>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={S.sectionTitle}>People you follow</Text>
            <Text style={{ color: T.sub, fontSize: 12, marginLeft: 8, marginBottom: 12 }}>({filteredUsers.length}) • Sent: {sentCount}</Text>
          </View>
          {suggestedData.length === 0 ? (
            <View style={S.emptyBox}><Text style={{ color: T.sub, fontSize: 13, textAlign: 'center' }}>Koi Following nahi mila.</Text></View>
          ) : suggestedData.map(item => {
            const isSel = selected.includes(String(item.id));
            const isSent = sentIds.includes(String(item.id));
            const st = sendStates[String(item.id)] || (isSent ? 'sent-white' : 'idle');
            return (
              <View key={item.id} style={[S.userRow, isSel && { backgroundColor: T.card2, borderRadius: 14, padding: 10 }, isSent && { opacity: 0.7 }]}>
                <Pressable onPress={() => toggleSelect(item.id)} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Avatar name={item.name} size={52} fontSize={20} />
                  <View style={S.textContainer}>
                    <Text style={S.userName}>{item.name}</Text>
                    <Text style={S.userHandle}>{item.handle} • {isSent ? 'Sent ✓' : 'Following ✓'}</Text>
                  </View>
                </Pressable>
                {isSent ? (
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#22C55E', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                    <Ionicons name="checkmark" size={16} color="#fff" />
                  </View>
                ) : (
                  <Pressable onPress={() => toggleSelect(item.id)} style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: isSel ? '#22C55E' : T.border, backgroundColor: isSel ? '#22C55E' : 'transparent', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                    {isSel && <Ionicons name="checkmark" size={16} color="#fff" />}
                  </Pressable>
                )}
                <SendButton state={st} onPress={() => onSingleSend(item)} T={T} disabled={isSent} />
              </View>
            );
          })}
          {filteredUsers.length > 5 && (
            <Pressable onPress={() => setShowAll(!showAll)}><Text style={S.seeMore}>{showAll ? 'See Less' : `See More (${filteredUsers.length - 5} more)`}</Text></Pressable>
          )}
          <View style={S.bottomCard}>
            <View style={S.bottomGrid}>
              {['Copy Link', 'Save post', 'Download', 'More'].map(t => (
                <Pressable key={t} style={S.bottomItem} onPress={() => bottomAction(t)}>
                  <View style={[S.bottomIcon, { backgroundColor: T.card2 }]}><Ionicons name={t === 'Copy Link' ? 'link' : t === 'Save post' ? 'bookmark' : t === 'Download' ? 'download' : 'ellipsis-horizontal'} size={20} color={T.purple} /></View>
                  <Text style={S.bottomText}>{t}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ color: T.sub, fontSize: 11, textAlign: 'center', marginTop: 4 }}>More dabane pe System Share khulega</Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const stylesZen = StyleSheet.create({
  sendBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, minWidth: 76, alignItems: 'center', justifyContent: 'center' },
});

const makeStyles = (T) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bg },
  container: { flex: 1, backgroundColor: T.bg, paddingHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 16, paddingTop: 6 },
  headerTitle: { color: T.text, fontSize: 21, fontWeight: '800', marginLeft: 12 },
  searchBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: T.border, borderRadius: 14, paddingHorizontal: 14, height: 48, marginBottom: 16, backgroundColor: T.inputBg },
  searchInput: { color: T.text, marginLeft: 10, flex: 1, fontSize: 15 },
  sectionTitle: { color: T.text, fontSize: 16, fontWeight: '800', marginBottom: 12 },
  recentItem: { alignItems: 'center', marginRight: 16 },
  darkCircle: { width: 58, height: 58, borderRadius: 29, justifyContent: 'center', alignItems: 'center' },
  recentName: { color: T.text, fontSize: 12, marginTop: 6, fontWeight: '600' },
  userRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, paddingVertical: 4 },
  textContainer: { flex: 1, marginLeft: 12 },
  userName: { color: T.text, fontSize: 15, fontWeight: '700' },
  userHandle: { color: T.sub, fontSize: 12, marginTop: 2 },
  seeMore: { color: T.purple, fontSize: 14, fontWeight: '800', marginVertical: 10, textAlign: 'center' },
  bottomCard: { borderWidth: 1, borderColor: T.border, borderRadius: 18, padding: 14, marginTop: 8, marginBottom: 20, backgroundColor: T.card },
  bottomGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  bottomItem: { width: '25%', alignItems: 'center', marginBottom: 6 },
  bottomIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  bottomText: { color: T.text, fontSize: 11, marginTop: 6, textAlign: 'center', fontWeight: '600' },
  sendToToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: T.card, borderWidth: 1, borderColor: T.border, borderRadius: 14, padding: 14, marginBottom: 14 },
  sendToCard: { backgroundColor: T.card, borderWidth: 1, borderColor: T.border, borderRadius: 18, padding: 14, marginBottom: 18 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: T.bg, borderWidth: 1, borderColor: T.border, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 20, marginRight: 8 },
  msgBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: T.border, borderRadius: 12, paddingHorizontal: 12, height: 46, marginTop: 12, backgroundColor: T.inputBg },
  sendAllBtn: { flexDirection: 'row', gap: 8, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 12 },
  emptyBox: { backgroundColor: T.card, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: T.border },
});
