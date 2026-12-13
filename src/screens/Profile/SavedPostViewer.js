// src/screens/profile/SavedPostViewer.js - FIXED - Blank Page Bug Fix + Video Crash Fix + Poll/Text Remove + Backend Like/Save
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useTheme } from '../../context/ThemeContext';
import { getProfile } from '../../ProfileStore';
import { getUserPosts, likePost, toggleSavePost } from '../../api';

export default function SavedPostViewer({ post: postProp, route, navigation, onLike, onVote, onOpenProfile, onComment, onSave, isSaved, onOpenFullPost }) {
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const PURPLE = theme.accent || theme.C?.purple || '#7C3AED';
  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#FFFFFF',
    cardUp: isDark ? '#1A1A26' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    title: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
    purple: PURPLE,
    lightPurple: isDark ? '#2E1A4A' : '#EDE9FE',
  };

  const me = getProfile() || {};
  const myHandle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();

  // ✅ FIX 1 - Screen se khule to route se lega, Modal se khule to prop se lega
  const initialPost = postProp || route?.params?.post || route?.params?.postData || route?.params?.item || null;
  const isScreen = !!route;

  const [post, setPost] = useState(initialPost);
  const [expanded, setExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [savedState, setSavedState] = useState(isSaved !== undefined ? !!isSaved : true);
  const [loadingFresh, setLoadingFresh] = useState(false);

  useEffect(() => { setPost(initialPost); }, [postProp, route?.params?.post]);
  useEffect(() => { if (isSaved !== undefined) setSavedState(!!isSaved); }, [isSaved]);

  // ✅ FIX - Backend - Saved kholte hi taza Like / Comment Backend se lao - Purana count nahi dikhega
  useEffect(() => {
    (async () => {
      if (!post?.id || !post?.username) return;
      setLoadingFresh(true);
      try {
        const list = await getUserPosts(post.username);
        const fresh = (list || []).find(x => String(x.id) === String(post.id));
        if (fresh) setPost(prev => ({ ...prev, ...fresh, type: prev.type || fresh.type }));
      } catch {} finally { setLoadingFresh(false); }
    })();
  }, [post?.id]);

  const videoUrl = post?.video || post?.videoUrl || post?.mediaUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
  // ✅ FIX - Video Crash Fix - expo-video ka sahi hook - Video / ResizeMode nahi hai
  const player = useVideoPlayer(videoUrl, (p) => { p.loop = true; p.muted = isMuted; if (isPlaying) p.play(); });
  useEffect(() => { if (!player) return; player.muted = isMuted; if (isPlaying) player.play(); else player.pause(); }, [isPlaying, isMuted, player]);
  useEffect(() => { return () => { try { player?.pause?.(); } catch {} }; }, [player]);

  if (!post) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Ionicons name="alert-circle-outline" size={56} color={PURPLE} />
        <Text style={{ color: C.title, fontSize: 18, fontWeight: '800', marginTop: 12, textAlign: 'center' }}>Post Not Found</Text>
        <Text style={{ color: C.sub, fontSize: 13, textAlign: 'center', marginTop: 6 }}>Post ka data nahi mila. Wapas ja ke dobara try karo.</Text>
        {navigation ? <TouchableOpacity onPress={() => navigation.goBack()} style={{ backgroundColor: PURPLE, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 20, marginTop: 16 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Back</Text></TouchableOpacity> : null}
      </SafeAreaView>
    );
  }

  const type = String(post.type || 'post').toLowerCase();
  // ✅ FIX - Poll / Text hata diye - Ab ye type aayega to Post ban ke dikhega
  const norm = type === 'reel' || type === 'moment' || type === 'shorts' ? 'short' : type === 'photo' || type === 'image' || type === 'picture' ? 'media' : type === 'video' ? 'long' : type === 'poll' || type === 'text' ? 'post' : type;
  const desc = post.desc || post.text || post.title || '';
  const isLongText = desc.length > 180;
  const showText = expanded ? desc : isLongText ? desc.slice(0, 180) + '...' : desc;
  const imgs = post.images || (post.image && norm === 'media' ? [post.image] : []);

  const handleLike = async () => {
    const willLike = !post.liked;
    setPost(prev => ({ ...prev, liked: willLike, likes: Math.max(0, (prev.likes || 0) + (willLike ? 1 : -1)) }));
    if (onLike) onLike(post.id);
    // ✅ FIX - Backend Like
    if (myHandle) { try { await likePost(post.id, myHandle, willLike); } catch {} }
  };

  const handleSave = async () => {
    const willSave = !savedState;
    setSavedState(willSave);
    if (onSave) onSave(post);
    // ✅ FIX - Backend Save/Unsave - Dusre phone me bhi hatega / dikhega
    if (myHandle) { try { await toggleSavePost(post.id, myHandle, willSave); } catch {} }
  };

  const handleComment = () => {
    if (onComment) return onComment(post);
    if (navigation) return navigation.navigate('PostComments', { post });
  };
  const handleProfile = () => {
    if (onOpenProfile) return onOpenProfile(post);
    if (navigation) return navigation.navigate('UserProfile', { name: post.name, username: post.handle });
  };

  const CardContent = (
    <View style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={handleProfile}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{(post.name || post.author || 'A').charAt(0).toUpperCase()}</Text>
          </View>
        </Pressable>
        <Pressable onPress={handleProfile} style={{ flex: 1 }}>
          <Text style={[styles.name, { color: C.title }]}>{post.name || post.author || 'User'}</Text>
          <Text style={[styles.username, { color: C.sub }]}>{post.handle || '@user'} • {post.time || ''}</Text>
        </Pressable>
        <View style={styles.badge}><Text style={styles.badgeText}>{norm.toUpperCase()}</Text></View>
      </View>

      {post.title ? <Text style={{ color: C.title, fontSize: 17, fontWeight: '800', marginTop: 10 }}>{post.title}</Text> : null}
      {post.location ? <Text style={{ color: PURPLE, fontSize: 13, fontWeight: '700', marginTop: 4 }}>{post.location}</Text> : null}

      {desc ? (
        <View><Text style={{ color: C.sub, fontSize: 14, lineHeight: 20, marginTop: 6 }}>{showText}</Text>
        {isLongText && <TouchableOpacity onPress={() => setExpanded(!expanded)}><Text style={{ color: PURPLE, fontWeight: '800', marginTop: 4 }}>{expanded ? 'Show Less' : 'See More...'}</Text></TouchableOpacity>}</View>
      ) : null}
      {loadingFresh ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}><ActivityIndicator size="small" color={PURPLE} /><Text style={{ color: C.sub, fontSize: 11 }}>Taza data la rahe hai...</Text></View> : null}

      {norm === 'media' && imgs.length > 0 && (
        <View style={{ marginTop: 12 }}>
          {imgs.length === 1 ? <Image source={{ uri: imgs[0] }} style={{ width: '100%', height: 300, borderRadius: 16 }} resizeMode="cover" /> : (
            <View style={{ flexDirection: 'row', gap: 8 }}>{imgs.map((img, i) => (<Image key={i} source={{ uri: img }} style={{ flex: 1, height: 240, borderRadius: 16 }} resizeMode="cover" />))}</View>
          )}
        </View>
      )}

      {norm === 'short' && (
        <View style={{ marginTop: 12, height: 420, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' }}>
          <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
          <Pressable onPress={() => setIsPlaying(!isPlaying)} style={StyleSheet.absoluteFill}>
            {!isPlaying ? <View style={styles.centerPlay}><Ionicons name="play" size={48} color="#fff" /></View> : null}
          </Pressable>
          <View style={styles.videoControls}>
            <TouchableOpacity onPress={() => setIsPlaying(!isPlaying)} style={styles.ctrlBtn}><Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color="#fff" /></TouchableOpacity>
            <TouchableOpacity onPress={() => setIsMuted(!isMuted)} style={styles.ctrlBtn}><Ionicons name={isMuted ? 'volume-mute' : 'volume-high'} size={20} color="#fff" /></TouchableOpacity>
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{post.duration || '0:32'} • {post.views || ''}</Text>
          </View>
        </View>
      )}

      {norm === 'long' && (
        <Pressable onPress={() => onOpenFullPost && onOpenFullPost(post)} style={{ marginTop: 12, borderRadius: 16, overflow: 'hidden', height: 220 }}>
          <Image source={{ uri: post.image || post.thumbnail }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center' }}><View style={styles.playBtn}><Ionicons name="play" size={28} color="#fff" /></View></View>
          <View style={{ position: 'absolute', bottom: 8, right: 8, backgroundColor: '#111', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 }}><Text style={{ color: '#fff', fontSize: 11 }}>{post.duration || '12:42'}</Text></View>
          <View style={{ position: 'absolute', bottom: 8, left: 10, backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{post.views || ''} • Tap to Watch</Text></View>
        </Pressable>
      )}

      {norm === 'article' && (
        <View style={{ marginTop: 12 }}>
          {post.image ? <Image source={{ uri: post.image }} style={{ width: '100%', height: 180, borderRadius: 16 }} resizeMode="cover" /> : null}
          <View style={{ backgroundColor: C.lightPurple, borderRadius: 12, padding: 12, marginTop: 10, borderLeftWidth: 3, borderLeftColor: PURPLE }}>
            <Text style={{ color: PURPLE, fontSize: 11, fontWeight: '800' }}>ARTICLE • {desc.length}+ CHARS • FULL STORY</Text>
            <Text style={{ color: C.title, fontSize: 13, lineHeight: 20, marginTop: 6 }}>{expanded ? desc : desc.slice(0, 300) + '...'}</Text>
            <TouchableOpacity onPress={() => setExpanded(!expanded)}><Text style={{ color: PURPLE, fontWeight: '800', marginTop: 6 }}>{expanded ? 'Show Less' : 'Poora Article Padho'}</Text></TouchableOpacity>
          </View>
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 24, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border }}>
        <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={handleLike}><Ionicons name={post.liked ? 'heart' : 'heart-outline'} size={24} color={post.liked ? '#FF3B30' : C.title} /><Text style={{ color: C.title, fontWeight: '700' }}>{post.likes || 0}</Text></TouchableOpacity>
        <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={handleComment}><Ionicons name="chatbubble-outline" size={22} color={C.title} /><Text style={{ color: C.title }}>{post.comments || 0} Comment</Text></TouchableOpacity>
        <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} onPress={handleSave}><Ionicons name={savedState ? 'bookmark' : 'bookmark-outline'} size={22} color={savedState ? PURPLE : C.title} /><Text style={{ color: C.title, fontSize: 12, fontWeight: '700' }}>{savedState ? 'Saved' : 'Save'}</Text></TouchableOpacity>
      </View>
    </View>
  );

  if (isScreen) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 10 }}>
          <TouchableOpacity onPress={() => navigation?.goBack()} hitSlop={10}><Ionicons name="arrow-back" size={24} color={C.title} /></TouchableOpacity>
          <Text style={{ color: C.title, fontSize: 18, fontWeight: '800' }}>Saved Post</Text>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 12, paddingBottom: 30 }}>
          {CardContent}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return CardContent;
}

const styles = StyleSheet.create({
  card: { padding: 14, borderRadius: 20, borderWidth: 1 },
  name: { fontSize: 17, fontWeight: '800' },
  username: { fontSize: 12, marginTop: 1 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, backgroundColor: '#111' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  playBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  centerPlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  videoControls: { position: 'absolute', bottom: 10, left: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  ctrlBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
});