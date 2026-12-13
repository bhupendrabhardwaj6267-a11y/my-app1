// components/CommentsSheet.js - FINAL - 100% BACKEND - Shorts / Video ka Comment
import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, Dimensions, Image, Modal, TextInput, Animated, PanResponder, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { API_URL, getComments, addComment, likeComment, sendNotification } from '../../api';
import { getCurrentUser } from '../../NotificationStore';

const { height } = Dimensions.get('window');

// ✅ FIX - Apna naam nikalo
const getMyName = () => {
  try {
    const me = getCurrentUser ? getCurrentUser() : 'arjun.verma';
    const clean = String(me).replace('@','');
    return clean.split(/[._\s]+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || 'Arjun Verma';
  } catch(e) { return 'Arjun Verma'; }
};
const getMyUsername = () => {
  try { return '@' + String(getCurrentUser ? getCurrentUser() : 'arjun.verma').replace('@','').toLowerCase(); }
  catch(e) { return '@arjun.verma'; }
};
const shortText = (t) => {
  const s = String(t || '').trim();
  if (s.length <= 32) return s;
  return s.slice(0, 32) + '...';
};

export default function CommentsSheet({ visible, onClose, videoId, videoTitle, videoOwnerName, videoOwnerUsername, postId: postIdProp, onCommentAdded }) {
  const { C: themeC } = useTheme();
  const accent = themeC?.purple ?? '#A855F7';

  const postId = videoId || postIdProp || 'short_1';
  const postTitle = videoTitle || 'Short Video';
  const postOwner = videoOwnerName || 'Sneha Patel';
  const postOwnerU = videoOwnerUsername || '@sneha.patel';

  const [commentTab, setCommentTab] = useState('Top');
  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const sheetHeight = useRef(new Animated.Value(height * 0.65)).current;
  const [isFull, setIsFull] = useState(false);

  // ✅ 100% BACKEND - Video badla to uske Comment Backend se lao
  const loadComments = async () => {
    if (!postId) return;
    setIsLoading(true);
    try {
      // ✅ Pehle Backend try karo - /posts/:id/comments + /videos/:id/comments dono try
      let list = await getComments(postId);
      if (!list || list.length === 0) {
        try {
          const r = await fetch(`${API_URL}/videos/${encodeURIComponent(postId)}/comments`);
          if (r.ok) { const j = await r.json(); list = j.comments || (Array.isArray(j) ? j : []); }
        } catch {}
      }
      const mapped = (list || []).map(c => ({
        id: String(c.id || c._id || Date.now()),
        name: c.name || c.username || c.user || 'User',
        username: c.username || c.user || '',
        time: c.time || c.createdAt || 'now',
        text: c.text || c.comment || '',
        likes: c.likes || c.likeCount || 0,
        isLiked: !!c.isLiked || !!c.liked,
        avatar: c.avatar || c.photo || 'https://i.pravatar.cc/100?img=12',
      }));
      setComments(mapped);
    } catch { setComments([]); }
    finally { setIsLoading(false); }
  };

  useEffect(() => {
    if (!visible) return;
    sheetHeight.setValue(height * 0.65);
    setIsFull(false);
    loadComments();
  }, [visible, postId]);

  const panResponder = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 12,
    onPanResponderMove: (_, g) => {
      if (g.dy < -30) { Animated.timing(sheetHeight, { toValue: height * 0.92, duration: 200, useNativeDriver: false }).start(); setIsFull(true); }
      else if (g.dy > 90) {
        if (isFull) { Animated.timing(sheetHeight, { toValue: height * 0.65, duration: 200, useNativeDriver: false }).start(); setIsFull(false); }
        else { onClose(); sheetHeight.setValue(height * 0.65); }
      }
    }
  })).current;

  const toggleCommentLike = async (id) => {
    const target = comments.find(c => c.id === id);
    const willLike = target ? !target.isLiked : true;
    setComments(prev => prev.map(c => c.id === id ? { ...c, isLiked: willLike, likes: willLike ? c.likes + 1 : Math.max(0, c.likes - 1) } : c));
    try { await likeComment(id, getMyUsername()); } catch {}
    // ✅ Video wale ko bhi try - agar post comment like hai to
    try { await fetch(`${API_URL}/videos/${encodeURIComponent(postId)}/comments/${encodeURIComponent(id)}/like`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: getMyUsername(), willLike }) }).catch(()=>{}); } catch {}
  };

  // ✅ ✅ YEHI ASLI FIX HAI - Comment Backend me save + Notification Backend me
  const postComment = async () => {
    if (!commentText.trim()) return;
    const text = commentText.trim();
    const myName = getMyName();
    const myUsername = getMyUsername();
    const isReply = !!replyTo;
    const finalText = isReply ? `@${replyTo} ${text}` : text;
    const tempId = Date.now().toString();
    const newComment = { id: tempId, name: myName, username: myUsername, time: 'now', text: finalText, likes: 0, isLiked: false, avatar: 'https://i.pravatar.cc/100?img=12' };
    setComments(prev => [newComment, ...prev]);
    setCommentText(''); setReplyTo(null);
    if (onCommentAdded) onCommentAdded(newComment);

    // ✅ 1. Backend me save karo - Posts + Videos dono
    try {
      let saved = await addComment(postId, { text: finalText, username: myUsername, name: myName, user: myUsername, avatar: newComment.avatar, replyTo: isReply ? replyTo : null });
      if (!saved?.success) {
        await fetch(`${API_URL}/videos/${encodeURIComponent(postId)}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: finalText, username: myUsername, name: myName }) }).catch(()=>{});
      }
    } catch {}

    // ✅ 2. Notification Backend me bhejo
    try {
      const myLower = myUsername.replace('@','').toLowerCase();
      if (isReply) {
        const targetU = String(replyTo || '').toLowerCase().replace(/\s+/g, '.');
        if (targetU !== myLower) {
          await sendNotification({ type: 'comment', name: myName, username: myUsername, text: `replied to your comment: "${shortText(text)}"`, toUser: '@' + targetU, toUsername: '@' + targetU, fromUser: myUsername, fromUsername: myUsername, postId, postTitle, postType: 'video' });
        }
        const ownerLower = String(postOwnerU).replace('@','').toLowerCase();
        if (ownerLower && ownerLower !== targetU && ownerLower !== myLower) {
          await sendNotification({ type: 'comment', name: myName, username: myUsername, text: `commented on your video: "${shortText(text)}"`, toUser: postOwnerU, toUsername: postOwnerU, fromUser: myUsername, fromUsername: myUsername, postId, postTitle, postType: 'video' });
        }
      } else {
        const ownerLower = String(postOwnerU).replace('@','').toLowerCase();
        if (ownerLower !== myLower) {
          await sendNotification({ type: 'comment', name: myName, username: myUsername, text: `commented on your video: "${shortText(text)}"`, toUser: postOwnerU, toUsername: postOwnerU, fromUser: myUsername, fromUsername: myUsername, postId, postTitle, postType: 'video' });
        }
      }
    } catch {}
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.commentOverlay}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <Animated.View style={[styles.commentSheet, { height: sheetHeight }]} {...panResponder.panHandlers}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <View style={styles.modalHandle} />
            <View style={styles.cHeader}><Text style={styles.cTitle}>{comments.length} Comments • {postTitle}</Text><Pressable onPress={onClose} style={styles.cClose}><Ionicons name="close" size={18} color="white" /></Pressable></View>
            <View style={styles.cTabs}>
              <Pressable style={[styles.cTab, commentTab === 'Top' && { backgroundColor: accent }]} onPress={() => setCommentTab('Top')}><Text style={[styles.cTabTxt, commentTab === 'Top' && styles.cTabTxtActive]}>Top</Text></Pressable>
              <Pressable style={[styles.cTab, commentTab === 'Newest' && { backgroundColor: accent }]} onPress={() => setCommentTab('Newest')}><Text style={[styles.cTabTxt, commentTab === 'Newest' && styles.cTabTxtActive]}>Newest</Text></Pressable>
            </View>
            {isLoading ? <View style={{ padding: 20, alignItems: 'center' }}><ActivityIndicator color={accent} /><Text style={{ color: '#888', marginTop: 8 }}>Comments loading...</Text></View> : (
            <FlatList data={commentTab === 'Newest' ? [...comments].reverse() : comments} keyExtractor={i => String(i.id)} contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
              ListEmptyComponent={<Text style={{ color: '#666', textAlign: 'center', marginTop: 40 }}>No comments yet. Be first to comment!</Text>}
              renderItem={({ item }) => (
                <View style={styles.cItem}>
                  <Image source={{ uri: item.avatar }} style={styles.cAvatar} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Text style={styles.cName}>{item.name}</Text><Text style={styles.cTime}>{item.time}</Text></View>
                    <Text style={styles.cText}>{item.text}</Text>
                    <Pressable onPress={() => setReplyTo(item.name)}><Text style={styles.cReply}>Reply</Text></Pressable>
                  </View>
                  <Pressable onPress={() => toggleCommentLike(item.id)} style={styles.cLikeBtn}>
                    <Ionicons name={item.isLiked ? "heart" : "heart-outline"} size={24} color={item.isLiked ? accent : "#888"} />
                    <Text style={[styles.cLikeTxt, item.isLiked && { color: accent }]}>{item.likes}</Text>
                  </Pressable>
                </View>
              )} />
            )}
            <View style={styles.cInputBox}>
              {replyTo && <Text style={styles.cReplying}>Replying to {replyTo} <Text onPress={() => setReplyTo(null)} style={{ color: accent }}> x</Text></Text>}
              <View style={styles.cInputRow}><Image source={{ uri: 'https://i.pravatar.cc/100?img=12' }} style={styles.cInputAvatar} /><TextInput value={commentText} onChangeText={setCommentText} placeholder={replyTo ? `Reply to ${replyTo}...` : "Add a comment..."} placeholderTextColor="#666" style={styles.cInput} /><Pressable onPress={postComment} style={[styles.cSend, { backgroundColor: accent }]}><Ionicons name="send" size={18} color="white" /></Pressable></View>
            </View>
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalHandle: { width: 40, height: 4, backgroundColor: '#555', borderRadius: 2, alignSelf: 'center', marginBottom: 16, marginTop: 8 },
  commentOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  commentSheet: { backgroundColor: '#121212', borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden' },
  cHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10 },
  cTitle: { color: 'white', fontWeight: '700', fontSize: 15, flex: 1 },
  cClose: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#1E1E1E', justifyContent: 'center', alignItems: 'center' },
  cTabs: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 8 },
  cTab: { backgroundColor: '#1E1E1E', paddingHorizontal: 18, paddingVertical: 7, borderRadius: 20 },
  cTabTxt: { color: '#888', fontSize: 13, fontWeight: '600' },
  cTabTxtActive: { color: 'white' },
  cItem: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  cAvatar: { width: 34, height: 34, borderRadius: 17 },
  cName: { color: 'white', fontSize: 12, fontWeight: '600' },
  cTime: { color: '#666', fontSize: 11 },
  cText: { color: '#DDD', fontSize: 13, marginTop: 2, lineHeight: 18 },
  cReply: { color: '#666', fontSize: 12, marginTop: 5, fontWeight: '600' },
  cLikeBtn: { alignItems: 'center', justifyContent: 'center', gap: 3, minWidth: 40 },
  cLikeTxt: { color: '#888', fontSize: 12, fontWeight: '700' },
  cInputBox: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#121212', borderTopWidth: 0.5, borderTopColor: '#222', padding: 10 },
  cReplying: { color: '#888', fontSize: 11, marginBottom: 6, paddingHorizontal: 4 },
  cInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cInputAvatar: { width: 32, height: 32, borderRadius: 16 },
  cInput: { flex: 1, backgroundColor: '#1E1E1E', borderRadius: 20, paddingHorizontal: 14, height: 40, color: 'white', fontSize: 13 },
  cSend: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
});
