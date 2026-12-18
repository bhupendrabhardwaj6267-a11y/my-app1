// components/CommentsSheet.js - PostCommentsScreen jaisa hi, bas Sheet me khulega
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, FlatList, KeyboardAvoidingView, Platform, Modal, Alert, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { addNotification } from '../../NotificationStore';
import { API_URL } from '../../api';
import { getCommentCount, setCommentCount, addComment } from '../../CommentsStore';
import { getComments, addComment as addCommentApi, likeComment, sendNotification } from '../../api';
import { getCurrentUser } from '../../NotificationStore';
import { getProfile } from '../../ProfileStore';

const getTheme = (isDark, accent, themeC) => isDark ? {
  dark: true, bg: themeC?.bg ?? '#050508', card: themeC?.card ?? '#12121A', cardUp: themeC?.cardUp ?? '#1A1A26', border: themeC?.border ?? '#23232E', text: themeC?.title ?? themeC?.text ?? '#FFFFFF', sub: themeC?.sub ?? themeC?.subText ?? '#9C9CA8', inputBg: themeC?.inputBg ?? '#12121A', lightPurple: themeC?.lightPurple ?? '#1E1B2E',
  purple: accent,
} : {
  dark: false, bg: themeC?.bg ?? '#FFFFFF', card: themeC?.card ?? '#F2F2F7', cardUp: themeC?.cardUp ?? '#FFFFFF', border: themeC?.border ?? '#E5E5EA', text: themeC?.title ?? themeC?.text ?? '#000000', sub: themeC?.sub ?? themeC?.subText ?? '#6B6B70', inputBg: themeC?.inputBg ?? '#F2F2F7', lightPurple: themeC?.lightPurple ?? '#F3EFFC',
  purple: accent,
};
const AVATAR_COLORS = ['#EC4899', '#06B6D4', '#F59E0B', '#22C55E', '#9333EA', '#FF3B30', '#8B5CF6'];
const getAvatarColor = (name) => {
  let h = 0; for (let i = 0; i < (name || 'A').length; i++) h += (name || 'A').charCodeAt(i);
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};
const shortText = (t) => {
  const s = String(t || '').trim();
  if (s.length <= 32) return s;
  return s.slice(0, 32) + '...';
};
const fixAvatar = (u) => {
  if (!u || typeof u !== 'string') return null;
  if (u.startsWith('http') || u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u;
  const BASE = String(API_URL || '').replace(/\/api\/?$/, '');
  if (u.includes('/uploads/')) return BASE + u.slice(u.indexOf('/uploads/'));
  if (u.startsWith('/')) return BASE + u;
  if (u.startsWith('uploads/')) return BASE + '/' + u;
  return u;
};
function UserAvatar({ name, photo, avatarUrl, size = 38, textSize = 15 }) {
  const img = fixAvatar(photo || avatarUrl || null);
  if (img) return <Image source={{ uri: img }} style={{ width: size, height: size, borderRadius: size / 2, marginRight: 10 }} resizeMode="cover" />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: getAvatarColor(name), alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
      <Text style={{ color: '#fff', fontWeight: '900', fontSize: textSize }}>{(name || 'U').charAt(0).toUpperCase()}</Text>
    </View>
  );
}
const formatTime = (c) => {
  const raw = c.createdAt || c.created_at || c.time || c.timestamp || c.date;
  if (!raw) return 'now';
  if (typeof raw === 'string' && /^\d+\s*(s|m|h|d)/i.test(raw.trim())) return raw;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return 'now';
  const diff = Date.now() - d.getTime();
  if (diff < 60000) return 'now';
  if (diff < 3600000) return `${Math.floor(diff/60000)}m`;
  if (diff < 86400000) return `${Math.floor(diff/3600000)}h`;
  return `${Math.floor(diff/86400000)}d`;
};

export default function CommentsSheet({ visible, onClose, videoId, videoTitle, videoOwnerName, videoOwnerUsername, postId: postIdProp, onCommentAdded, navigation }) {
  const postId = String(videoId || postIdProp || 'short_1');
  const postTitle = videoTitle || 'Short Video';
  const postType = 'video';
  const postOwnerName = videoOwnerName || 'User';
  const postOwnerUsernameRaw = videoOwnerUsername || '';
  const postOwnerUsername = postOwnerUsernameRaw ? ('@' + String(postOwnerUsernameRaw).replace('@','')) : '@user';
  const { isDark, C: themeC } = useTheme();
  const accent = themeC?.purple ?? '#7C3AED';
  const T = getTheme(isDark, accent, themeC);
  const passedUser = null;
  const passedName = '';
  const passedHandle = '';
  const passedPhoto = null;
  const [myName, setMyName] = useState(passedName || '');
  const [myUsername, setMyUsername] = useState(passedHandle ? ('@' + String(passedHandle).replace('@', '')) : '');
  const [myPhoto, setMyPhoto] = useState(passedPhoto || null);
  const [tab, setTab] = useState('Top');
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [showSort, setShowSort] = useState(false);
  const [showAction, setShowAction] = useState(false);
  const [selected, setSelected] = useState(null);
  const inputRef = useRef(null);
  const commentsRef = useRef([]);
  commentsRef.current = comments;

  useEffect(() => {
    if (!visible) return;
    (async () => {
      try {
        let raw = null;
        for (const k of ['nexo_user', 'user', 'currentUser', 'nexoUser', 'loggedUser', 'authUser', 'profile']) {
          const v = await AsyncStorage.getItem(k);
          if (v) { raw = JSON.parse(v); break; }
        }
        if (raw) {
          const u = (raw.user && typeof raw.user === 'object') ? raw.user : raw;
          const uname = u.username || u.handle || '';
          let rName = u.fullName || u.name || '';
          if (!rName || rName === 'Nexo User') rName = uname;
          if (rName) setMyName(rName);
          if (uname) setMyUsername('@' + String(uname).replace('@', ''));
          const ph = u.photo || u.avatarUrl || u.avatar || null;
          if (ph) setMyPhoto(ph);
        } else {
          try {
            const p = getProfile?.() || {};
            if (p.name) setMyName(p.name || p.fullName || '');
            if (p.username) setMyUsername('@' + String(p.username).replace('@',''));
            if (p.photo || p.avatarUrl || p.avatar) setMyPhoto(p.photo || p.avatarUrl || p.avatar);
          } catch {}
        }
      } catch {}
    })();
  }, [visible]);
  const getMyName = () => myName || 'User';
  const getMyUsername = () => myUsername || '@user';

  const loadComments = useCallback(async () => {
    try {
      setLoading(true);
      let list = [];
      try { list = await getComments(postId); } catch {}
      if (!list || list.length === 0) {
        const r = await fetch(`${API_URL}/posts/${encodeURIComponent(postId)}/comments`);
        const j = await r.json().catch(()=>({}));
        list = j.comments || (Array.isArray(j) ? j : []);
      }
      if (!list || list.length === 0) {
        try {
          const r2 = await fetch(`${API_URL}/videos/${encodeURIComponent(postId)}/comments`);
          if (r2.ok) { const j2 = await r2.json(); list = j2.comments || (Array.isArray(j2) ? j2 : []); }
        } catch {}
      }
      const mapped = list.map((c, idx) => {
        const repliesRaw = c.replies || c.reply || [];
        const replies = Array.isArray(repliesRaw) ? repliesRaw.map((rr, ri) => ({
          id: String(rr._id || rr.id || `${c._id || c.id}-r${ri}`),
          user: rr.name || rr.username || 'User',
          username: rr.handle || rr.username || '',
          time: formatTime(rr),
          text: rr.text || '',
          likes: Number(rr.likes || 0),
          liked: (rr.likedBy || []).map(x => String(x).toLowerCase()).includes((myUsername || '').replace('@','').toLowerCase()),
          photo: fixAvatar(rr.avatar || rr.photo || null),
        })) : [];
        return {
          id: String(c._id || c.id || `c${idx}`),
          user: c.name || c.username || 'User',
          username: c.handle || c.username || '',
          time: formatTime(c),
          text: c.text || '',
          likes: Number(c.likes || 0),
          liked: (c.likedBy || []).map(x => String(x).toLowerCase()).includes((myUsername || '').replace('@','').toLowerCase()),
          pinned: !!c.pinned,
          replies,
          photo: fixAvatar(c.avatar || c.photo || null),
        };
      });
      setComments(mapped);
      const total = mapped.reduce((s, c) => s + 1 + (c.replies?.length || 0), 0);
      if (setCommentCount) { try { await setCommentCount(postId, total); } catch {} }
    } catch {} finally { setLoading(false); }
  }, [postId, myUsername]);

  useEffect(() => { if (visible) loadComments(); }, [visible, loadComments]);

  const goToUserProfile = (userName, userPhoto, username) => {
    if (!navigation?.navigate) return;
    const name = userName || 'User';
    const clean = String(username || '').replace('@','').trim();
    navigation.navigate('UserProfile', {
      userId: clean || name.toLowerCase().replace(/\s+/g, '_'),
      username: clean ? '@' + clean : '@' + name.toLowerCase().replace(/\s+/g, '.'),
      name: name, avatarColor: getAvatarColor(name), avatarText: name.charAt(0).toUpperCase(),
      photo: userPhoto || null, avatarUrl: userPhoto || null, isDark: isDark, from: 'Comments',
    });
  };

  const toggleLike = async (cId, rId = null) => {
    if (rId) {
      const next = comments.map(c => c.id === cId ? { ...c, replies: c.replies.map(r => r.id === rId ? { ...r, liked: !r.liked, likes: r.liked ? r.likes - 1 : r.likes + 1 } : r) } : c);
      setComments(next);
      return;
    }
    const next = comments.map(c => c.id === cId ? { ...c, liked: !c.liked, likes: c.liked ? c.likes - 1 : c.likes + 1 } : c);
    setComments(next);
    try {
      await fetch(`${API_URL}/comments/${encodeURIComponent(cId)}/like`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: getMyUsername() }),
      });
    } catch {}
  };

  const onReplyPress = (cId, user) => { setReplyTo({ cId, user }); setTimeout(() => inputRef.current?.focus(), 100); };
  const onLongPressComment = (item) => { setSelected(item); setShowAction(true); };

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    const myNameFinal = myName || 'User';
    const myUsernameFinal = myUsername || '@user';
    setSending(true);
    setInput('');
    const curReply = replyTo;
    setReplyTo(null);
    try {
      const finalText = curReply ? `@${String(curReply.user).toLowerCase().replace(/\s+/g, '.')} ${text}` : text;
      const res = await fetch(`${API_URL}/posts/${encodeURIComponent(postId)}/comments`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: finalText,
          username: myUsernameFinal,
          name: myNameFinal,
          handle: myUsernameFinal,
          photo: myPhoto,
          from: myUsernameFinal,
          postId, postTitle, postType,
        }),
      });
      const j = await res.json().catch(()=>({}));
      let newOne = null;
      if (j.comment) {
        const c = j.comment;
        newOne = { id: String(c._id || c.id || Date.now().toString()), user: c.name || myNameFinal, username: c.handle || myUsernameFinal, time: 'now', text: c.text || finalText, likes: 0, liked: false, pinned: false, replies: [], photo: fixAvatar(c.photo || c.avatar || myPhoto) };
      } else {
        newOne = { id: Date.now().toString(), user: myNameFinal, username: myUsernameFinal, time: 'now', text: finalText, likes: 0, liked: false, pinned: false, replies: [], photo: fixAvatar(myPhoto) };
      }
      if (curReply) {
        setComments(prev => prev.map(x => x.id === curReply.cId ? { ...x, replies: [...(x.replies || []), newOne] } : x));
      } else {
        setComments(prev => [newOne, ...prev]);
      }
      if (onCommentAdded) onCommentAdded(newOne);
      try {
        if (addComment) await addComment(postId, 1);
        else if (setCommentCount) await setCommentCount(postId, getCommentCount(postId) + 1);
      } catch {}
      try {
        const postOwnerLower = String(postOwnerUsername).replace('@','').toLowerCase();
        const myLower = myUsernameFinal.replace('@','').toLowerCase();
        if (postOwnerLower && postOwnerLower !== 'user' && postOwnerLower !== myLower) {
          await addNotification({
            type: 'comment', name: myNameFinal, username: myUsernameFinal,
            color: getAvatarColor(myNameFinal),
            text: curReply ? `replied to your comment: "${shortText(text)}"` : `commented: "${shortText(text)}"`,
            toUser: postOwnerUsername, fromUser: myUsernameFinal, isFollowBack: false,
            postId, postTitle, postType,
          });
        }
      } catch {}
    } catch {} finally { setSending(false); }
  };

  const handleBack = () => {
    const total = commentsRef.current.reduce((s, c) => s + 1 + (c.replies?.length || 0), 0);
    if (setCommentCount) { setCommentCount(postId, total).catch(()=>{}); }
    onClose();
  };

  const handleAction = async (type) => {
    if (!selected) { setShowAction(false); return; }
    if (type === 'copy') { await Clipboard.setStringAsync(selected?.text || ''); Alert.alert('Copied', 'Comment copy ho gaya'); }
    else if (type === 'pin') { setComments(prev => prev.map(c => c.id === selected.id ? { ...c, pinned: !c.pinned } : c)); }
    else if (type === 'hide') {
      try { await fetch(`${API_URL}/comments/${encodeURIComponent(selected.id)}`, { method: 'DELETE' }); } catch {}
      setComments(prev => prev.filter(c => c.id !== selected.id));
      try { if (addComment) await addComment(postId, -1); } catch {}
    }
    else if (type === 'report') {
      try {
        await fetch(`${API_URL}/reports`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ commentId: selected.id, postId, type: 'comment', reason: 'Inappropriate Comment', details: selected.text || '', reportedBy: getMyUsername(), from: getMyUsername() }),
        });
        Alert.alert('Reported', 'Report Backend me save ho gaya, Team check karegi');
      } catch { Alert.alert('Reported', 'Thank you for reporting'); }
    }
    else if (type === 'profile') { goToUserProfile(selected?.user, selected?.photo, selected?.username); }
    setShowAction(false);
  };

  const sortedComments = tab === 'Top' ? [...comments].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.likes - a.likes) : [...comments].reverse();

  const renderItem = ({ item }) => {
    const isExpanded = expanded[item.id];
    const visibleReplies = isExpanded ? item.replies : (item.replies || []).slice(0, 1);
    return (
      <Pressable onLongPress={() => onLongPressComment(item)} delayLongPress={600} style={[styles.block, { borderBottomColor: T.border }]}>
        <View style={styles.row}>
          <Pressable onPress={() => goToUserProfile(item.user, item.photo, item.username)} hitSlop={6}>
            <UserAvatar name={item.user} photo={item.photo} avatarUrl={item.avatarUrl} size={38} textSize={15} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Pressable onPress={() => goToUserProfile(item.user, item.photo, item.username)} hitSlop={6}>
                <Text style={[styles.user, { color: T.text }]}>{item.user}</Text>
              </Pressable>
              <Text style={[styles.time, { color: T.sub }]}>{item.time}</Text>
              {item.pinned && <Ionicons name="pin" size={12} color={T.purple} />}
            </View>
            <Text style={[styles.text, { color: T.sub }]}>{item.text}</Text>
            <Pressable onPress={() => onReplyPress(item.id, item.user)}><Text style={[styles.reply, { color: T.sub }]}>Reply</Text></Pressable>
          </View>
          <Pressable onPress={() => toggleLike(item.id)} style={styles.like}>
            <Ionicons name={item.liked ? "heart" : "heart-outline"} size={20} color={item.liked ? "#FF3B30" : T.text} />
            <Text style={[styles.likeTxt, { color: T.text }]}>{item.likes}</Text>
          </Pressable>
        </View>
        {(item.replies || []).length > 0 && (
          <Pressable onPress={() => setExpanded(p => ({ ...p, [item.id]: !p[item.id] }))}>
            <Text style={[styles.viewMore, { color: T.purple }]}>{isExpanded ? 'View less' : `View ${(item.replies || []).length} more replies`}</Text>
          </Pressable>
        )}
        {visibleReplies.map(r => (
          <Pressable key={r.id} onLongPress={() => onLongPressComment(r)} delayLongPress={600} style={[styles.row, { marginLeft: 50, marginTop: 12 }]}>
            <Pressable onPress={() => goToUserProfile(r.user, r.photo, r.username)} hitSlop={6}>
              <UserAvatar name={r.user} photo={r.photo} avatarUrl={r.avatarUrl} size={32} textSize={13} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Pressable onPress={() => goToUserProfile(r.user, r.photo, r.username)} hitSlop={6}>
                <Text style={[styles.user, { color: T.text }]}>{r.user}  <Text style={[styles.time, { color: T.sub }]}>{r.time}</Text></Text>
              </Pressable>
              <Text style={[styles.text, { color: T.sub }]}>{r.text}</Text>
              <Pressable onPress={() => onReplyPress(item.id, r.user)}><Text style={[styles.reply, { color: T.sub }]}>Reply</Text></Pressable>
            </View>
            <Pressable onPress={() => toggleLike(item.id, r.id)} style={styles.like}>
              <Ionicons name={r.liked ? "heart" : "heart-outline"} size={18} color={r.liked ? "#FF3B30" : T.text} />
              <Text style={[styles.likeTxtSm, { color: T.text }]}>{r.likes}</Text>
            </Pressable>
          </Pressable>
        ))}
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleBack} statusBarTranslucent>
      <SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={{ flex: 1, backgroundColor: T.bg }}>
            <View style={[styles.header, { borderBottomColor: T.border }]}>
              <Pressable onPress={handleBack}><Ionicons name="arrow-back" size={24} color={T.text} /></Pressable>
              <View style={{ flex: 1 }}>
                <Text style={[styles.hTitle, { color: T.text }]}>Comments • {comments.length}</Text>
                <Text style={{ color: T.sub, fontSize: 12 }} numberOfLines={1}>{postTitle} • {postType.toUpperCase()} • {postOwnerName}</Text>
              </View>
              <Pressable onPress={() => setShowSort(true)} style={[styles.sortBtn, { backgroundColor: T.card, borderColor: T.border }]}><Ionicons name="options-outline" size={18} color={T.text} /><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>Sort</Text></Pressable>
            </View>
            <View style={styles.tabs}>
              <Pressable style={[styles.tab, { backgroundColor: T.card }, tab === 'Top' && { backgroundColor: T.purple }]} onPress={() => setTab('Top')}><Text style={[styles.tabTxt, { color: T.sub }, tab === 'Top' && styles.tabTxtOn]}>Top</Text></Pressable>
              <Pressable style={[styles.tab, { backgroundColor: T.card }, tab === 'Newest' && { backgroundColor: T.purple }]} onPress={() => setTab('Newest')}><Text style={[styles.tabTxt, { color: T.sub }, tab === 'Newest' && styles.tabTxtOn]}>Newest</Text></Pressable>
            </View>
            {loading ? <ActivityIndicator color={T.purple} style={{ marginTop: 40 }} /> : (
              <FlatList data={sortedComments} keyExtractor={i => i.id} renderItem={renderItem} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }} keyboardShouldPersistTaps="handled" ListEmptyComponent={<Text style={{ color: T.sub, textAlign: 'center', marginTop: 40 }}>No comments yet. Be the first! 🔥</Text>} />
            )}
            <View style={[styles.bottomBox, { backgroundColor: T.card, borderTopColor: T.border }]}>
              {replyTo && (
                <View style={styles.replyingRow}>
                  <Text style={[styles.replyingTxt, { color: T.sub }]}>Replying to {replyTo.user}</Text>
                  <Pressable onPress={() => setReplyTo(null)}><Ionicons name="close" size={16} color={T.sub} /></Pressable>
                </View>
              )}
              <View style={styles.inputRow}>
                <TextInput ref={inputRef} value={input} onChangeText={setInput} placeholder="Add a comment..." placeholderTextColor={T.sub} style={[styles.input, { backgroundColor: T.inputBg, color: T.text }]} />
                <Pressable onPress={handleSend} disabled={sending} style={[styles.send, { backgroundColor: T.purple, opacity: sending ? 0.6 : 1 }]}><Ionicons name="paper-plane" size={20} color="white" /></Pressable>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
        <Modal visible={showSort} transparent animationType="fade" statusBarTranslucent>
          <Pressable style={styles.overlay} onPress={() => setShowSort(false)}>
            <Pressable style={[styles.sheet, { backgroundColor: T.dark ? '#12121A' : '#FFFFFF' }]} onPress={() => { }}>
              <View style={[styles.handle, { backgroundColor: T.border }]} />
              <Text style={[styles.sheetTitle, { color: T.text }]}>Sort Comments</Text>
              <Pressable style={[styles.sheetOption, { borderBottomColor: T.border }]} onPress={() => { setTab('Top'); setShowSort(false) }}>
                <View style={[styles.sheetIcon, { backgroundColor: T.lightPurple }]}><Ionicons name="trending-up" size={18} color={T.purple} /></View>
                <View style={{ flex: 1 }}><Text style={[styles.sheetOptionTitle, { color: T.text }]}>Top Comments</Text><Text style={[styles.sheetOptionSub, { color: T.sub }]}>Show the most liked comments first</Text></View>
                {tab === 'Top' && <Ionicons name="checkmark-circle" size={22} color={T.purple} />}
              </Pressable>
              <Pressable style={styles.sheetOption} onPress={() => { setTab('Newest'); setShowSort(false) }}>
                <View style={[styles.sheetIcon, { backgroundColor: T.lightPurple }]}><Ionicons name="time-outline" size={18} color={T.purple} /></View>
                <View style={{ flex: 1 }}><Text style={[styles.sheetOptionTitle, { color: T.text }]}>Newest First</Text><Text style={[styles.sheetOptionSub, { color: T.sub }]}>Show the latest comments first</Text></View>
                {tab === 'Newest' && <Ionicons name="checkmark-circle" size={22} color={T.purple} />}
              </Pressable>
            </Pressable>
            <View style={styles.cancelBox}><Pressable style={[styles.cancelBtn, { backgroundColor: T.card }]} onPress={() => setShowSort(false)}><Text style={[styles.cancelTxt, { color: T.text }]}>Cancel</Text></Pressable></View>
          </Pressable>
        </Modal>
        <Modal visible={showAction} transparent animationType="fade" statusBarTranslucent>
          <Pressable style={styles.overlay} onPress={() => setShowAction(false)}>
            <Pressable style={[styles.sheet, { backgroundColor: T.dark ? '#12121A' : '#FFFFFF' }]} onPress={() => { }}>
              <View style={[styles.handle, { backgroundColor: T.border }]} />
              <Pressable style={styles.actionOpt} onPress={() => handleAction('profile')}>
                <View style={[styles.sheetIcon, { backgroundColor: T.lightPurple }]}><Ionicons name="person-outline" size={18} color={T.purple} /></View>
                <Text style={[styles.actionTxt, { color: T.text }]}>View Profile • {selected?.user}</Text>
              </Pressable>
              <View style={[styles.divider, { backgroundColor: T.border }]} />
              <Pressable style={styles.actionOpt} onPress={() => handleAction('pin')}>
                <View style={[styles.sheetIcon, { backgroundColor: T.lightPurple }]}><Ionicons name="pin-outline" size={18} color={T.purple} /></View>
                <Text style={[styles.actionTxt, { color: T.text }]}>{selected?.pinned ? 'Unpin Comment' : 'Pin Comment'}</Text>
              </Pressable>
              <View style={[styles.divider, { backgroundColor: T.border }]} />
              <Pressable style={styles.actionOpt} onPress={() => handleAction('report')}>
                <View style={[styles.sheetIcon, { backgroundColor: '#FEE2E2' }]}><Ionicons name="flag-outline" size={18} color="#FF3B30" /></View>
                <Text style={[styles.actionTxt, { color: T.text }]}>Report</Text>
              </Pressable>
              <View style={[styles.divider, { backgroundColor: T.border }]} />
              <Pressable style={styles.actionOpt} onPress={() => handleAction('copy')}>
                <View style={[styles.sheetIcon, { backgroundColor: T.lightPurple }]}><Ionicons name="copy-outline" size={18} color={T.purple} /></View>
                <Text style={[styles.actionTxt, { color: T.text }]}>Copy Text</Text>
              </Pressable>
              <View style={[styles.divider, { backgroundColor: T.border }]} />
              <Pressable style={styles.actionOpt} onPress={() => handleAction('hide')}>
                <View style={[styles.sheetIcon, { backgroundColor: '#FEE2E2' }]}><Ionicons name="eye-off-outline" size={18} color="#FF3B30" /></View>
                <Text style={[styles.actionTxt, { color: '#FF3B30' }]}>Hide</Text>
              </Pressable>
            </Pressable>
            <View style={styles.cancelBox}><Pressable style={[styles.cancelBtn, { backgroundColor: T.card }]} onPress={() => setShowAction(false)}><Text style={[styles.cancelTxt, { color: T.text }]}>Cancel</Text></Pressable></View>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderBottomWidth: 1 },
  hTitle: { fontSize: 18, fontWeight: '700' },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, borderWidth: 1 },
  tabs: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, marginBottom: 10, marginTop: 10 },
  tab: { flex: 1, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  tabTxt: { fontWeight: '600' },
  tabTxtOn: { color: 'white' },
  block: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 0.5 },
  row: { flexDirection: 'row' },
  user: { fontWeight: '700', fontSize: 14 },
  time: { fontWeight: '400', fontSize: 12 },
  text: { marginTop: 2, fontSize: 13, lineHeight: 18 },
  reply: { marginTop: 6, fontSize: 13, fontWeight: '600' },
  like: { alignItems: 'center', marginLeft: 10 },
  likeTxt: { fontSize: 12, marginTop: 2 },
  likeTxtSm: { fontSize: 11, marginTop: 2 },
  viewMore: { marginTop: 12, marginLeft: 50, fontSize: 13, fontWeight: '600' },
  bottomBox: { padding: 10, borderTopWidth: 0.5 },
  replyingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingHorizontal: 4 },
  replyingTxt: { fontSize: 12 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, borderRadius: 12, paddingHorizontal: 14, height: 46 },
  send: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end', padding: 12 },
  sheet: { borderRadius: 20, overflow: 'hidden', paddingHorizontal: 4 },
  handle: { width: 44, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: 10, marginBottom: 6 },
  sheetTitle: { fontSize: 16, fontWeight: '700', padding: 16, paddingBottom: 8, textAlign: 'center' },
  sheetOption: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 0.5 },
  sheetIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sheetOptionTitle: { fontSize: 15, fontWeight: '700' },
  sheetOptionSub: { fontSize: 12, marginTop: 2 },
  actionOpt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  actionTxt: { fontSize: 15, fontWeight: '600' },
  divider: { height: 0.5 },
  cancelBox: { marginTop: 10, marginBottom: 10 },
  cancelBtn: { borderRadius: 12, height: 48, justifyContent: 'center', alignItems: 'center' },
  cancelTxt: { fontWeight: '700', fontSize: 15 }
});