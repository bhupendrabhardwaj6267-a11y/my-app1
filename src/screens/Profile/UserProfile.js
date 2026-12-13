// FILE: src/screens/main/UserProfile.js - FINAL FULL - Following -> UserFollowing Fix - Baaki Sab Same
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { View, Text, Image, StyleSheet, Modal, Share, Alert, ScrollView, Dimensions, FlatList, Pressable, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { getCommentCount, subscribeComments } from '../../CommentsStore';
import { isSaved, toggleSave, subscribeSaved } from '../../SavedStore';
import { useTheme } from '../../context/ThemeContext';
import { notifyLiked, notifyFollowed } from '../../NotificationStore';
import { getProfile } from '../../ProfileStore';
import { getUser, getUserPosts, getPosts, likePost, followUser, getFollowers, getFollowing, checkFollow } from '../../api';
import { syncFromBackend } from '../../FollowingStore';

const { width } = Dimensions.get('window');
const CARD_W = (width - 48) / 2;
const FALLBACK_PURPLE = '#7C3AED';

const getCropRatio = (crop) => {
  const c = String(crop || '').trim().toLowerCase();
  if (c === '4:5' || c === '4x5' || c === '4-5') return 0.8;
  if (c === '16:9' || c === '16x9' || c === '16-9') return 16 / 9;
  if (c === '9:16' || c === '9x16') return 9 / 16;
  if (c === '3:4' || c === '3x4') return 0.75;
  return 1;
};
const getPostName = (item, fallbackName) => {
  const n = String(item?.name || item?.fullName || item?.displayName || item?.ownerName || '').trim();
  if (n && n.toLowerCase() !== 'nexo user' && n.toLowerCase() !== 'nexo.user' && n.toLowerCase() !== 'user') return n;
  return fallbackName || 'User';
};
const getPostHandle = (item, fallbackHandle) => {
  const u = String(item?.username || item?.handle || '').replace('@','').trim();
  if (u) return '@' + u;
  return fallbackHandle || '@user';
};
const formatDuration = (d) => {
  if (!d && d !== 0) return '';
  if (typeof d === 'string') return d;
  const s = Math.floor(Number(d) || 0);
  if (s <= 0) return '';
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const safeType = (t) => String(t || 'post').toUpperCase();

export default function UserProfile({ navigation, route }) {
  const theme = useTheme() || {};
  const themeC = theme?.C || theme?.colors || theme?.themeColors || {};
  const THEME_COLOR = themeC?.purple ?? themeC?.primary ?? themeC?.accent ?? themeC?.main ?? theme?.primary ?? theme?.accent ?? theme?.purple ?? FALLBACK_PURPLE;
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' || theme?.theme === 'dark' ? true : theme?.mode === 'light' || theme?.theme === 'light' ? false : true);
  const DS = { bg: isDark ? (themeC?.bg ?? '#050508') : '#FFFFFF', card: isDark ? (themeC?.card ?? '#12121A') : '#F2F2F7', card2: isDark ? (themeC?.card2 ?? '#1A1A26') : '#FFFFFF', border: isDark ? (themeC?.border ?? '#23232E') : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', line: isDark ? '#333333' : '#E5E5EA', purple: THEME_COLOR };
  const PURPLE_D = THEME_COLOR;
  const styles = makeStyles(isDark, PURPLE_D);

  const me = getProfile() || {};
  const myHandleClean = String(me.username || me.handle || '').replace('@','').trim();
  const CURRENT_USER = useMemo(() => ({ name: me.name || me.fullName || myHandleClean || 'User', handle: '@' + (myHandleClean || 'user') }), [myHandleClean, me.name, me.fullName]);

  const rawUser = route?.params?.username || route?.params?.handle || '';
  const cleanUser = String(rawUser).replace('@', '').trim();
  const profileUser = cleanUser;
  const profileUserWithAt = `@${cleanUser}`;

  const [backendUser, setBackendUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState([]);

  const profileName = backendUser?.fullName || backendUser?.name || route?.params?.name || route?.params?.user || cleanUser || 'User';
  const profileAvatar = backendUser?.avatar || backendUser?.photo || route?.params?.avatar || null;
  const profileCover = backendUser?.cover || route?.params?.cover || null;
  const isOwnProfile = cleanUser.toLowerCase() === myHandleClean.toLowerCase() || route?.params?.isOwnProfile === true || route?.params?.isOwn === true;
  const profileBio = backendUser?.bio || 'Bio abhi khali hai.';
  const profileLocation = backendUser?.location || '';
  const profileLink = backendUser?.link || '';
  const profileInterests = backendUser?.interests || [];

  const [selectedLink, setSelectedLink] = useState(null);
  const [copiedTick, setCopiedTick] = useState(false);
  const [busyFollow, setBusyFollow] = useState(false);
  const [busyLikeId, setBusyLikeId] = useState(null);

  const [baseFollowers, setBaseFollowers] = useState(0);
  const [profileFollowing, setProfileFollowing] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [myFollowingCount, setMyFollowingCount] = useState(0);

  const loadIdRef = useRef(0);
  const loadData = useCallback(async (showLoader = true) => {
    if (!cleanUser) { setLoading(false); return; }
    if (showLoader) setLoading(true);
    const myLoadId = ++loadIdRef.current;
    const isStale = () => myLoadId !== loadIdRef.current;
    try {
      const u = await getUser(cleanUser, CURRENT_USER.handle);
      if (!isStale() && u) {
        setBackendUser(u);
        setProfileFollowing(Array.isArray(u.following) ? u.following.length : Number(u.followingCount || 0));
        if (typeof u.isFollowing === 'boolean') setIsFollowing(u.isFollowing);
      }
    } catch {}
    try {
      const [fl, fo] = await Promise.all([getFollowers(cleanUser), getFollowing(cleanUser)]);
      if (!isStale()) {
        if (Array.isArray(fl)) setBaseFollowers(fl.length);
        if (Array.isArray(fo)) setProfileFollowing(fo.length);
      }
    } catch {}
    try {
      if (myHandleClean && myHandleClean.toLowerCase() !== cleanUser.toLowerCase()) {
        const chk = await checkFollow(cleanUser, myHandleClean);
        if (!isStale() && chk && typeof chk.isFollowing === 'boolean') setIsFollowing(chk.isFollowing);
      }
    } catch {}
    try {
      if (myHandleClean) {
        const my = await getUser(myHandleClean, CURRENT_USER.handle);
        if (!isStale() && my) setMyFollowingCount(Array.isArray(my.following) ? my.following.length : Number(my.followingCount || 0));
      }
    } catch {}
    try {
      let mine = [];
      if (typeof getUserPosts === 'function') mine = await getUserPosts(cleanUser);
      else mine = await getPosts(cleanUser);
      if (!isStale()) {
        mine = (mine || []).filter(p => String(p.username || p.handle || '').replace('@','').toLowerCase() === cleanUser.toLowerCase());
        setPosts(mine.filter(p => p.type !== 'text' && p.type !== 'poll'));
      }
    } catch {}
    if (!isStale()) setLoading(false);
  }, [cleanUser, myHandleClean, CURRENT_USER.handle]);

  useFocusEffect(useCallback(() => {
    loadIdRef.current += 1;
    loadData(true);
    return () => { loadIdRef.current += 1; };
  }, [loadData]));

  const socialLinks = useMemo(() => [
    { id: 'instagram', label: 'Instagram', icon: 'logo-instagram', color: '#E1306C', val: backendUser?.instagram || null },
    { id: 'youtube', label: 'YouTube', icon: 'logo-youtube', color: '#FF0000', val: backendUser?.youtube || null },
    { id: 'twitter', label: 'Twitter / X', icon: 'logo-twitter', color: '#1DA1F2', val: backendUser?.twitter || null },
    { id: 'facebook', label: 'Facebook', icon: 'logo-facebook', color: '#1877F2', val: backendUser?.facebook || null },
    { id: 'linkedin', label: 'LinkedIn', icon: 'logo-linkedin', color: '#0A66C2', val: backendUser?.linkedin || null },
    { id: 'website', label: 'Website', icon: 'globe-outline', color: PURPLE_D, val: backendUser?.link || null },
  ].filter(l => l.val && String(l.val).trim() !== ''), [backendUser, PURPLE_D]);
  const copyLink = useCallback(async (val) => { try { await Clipboard.setStringAsync(String(val)); setCopiedTick(true); setTimeout(() => setCopiedTick(false), 1500); Alert.alert('Copied!', String(val)); } catch(e) { Alert.alert('Copy', String(val)); } }, []);

  const following = profileFollowing;
  const followers = baseFollowers;
  const myTotalFollowing = myFollowingCount;
  const [filter, setFilter] = useState('all');
  const [selectedPost, setSelectedPost] = useState(null);
  const [fullImage, setFullImage] = useState(null);
  const [showBigHeart, setShowBigHeart] = useState(false);
  const heartScale = useRef(new Animated.Value(0)).current;
  const lastTap = useRef(0);
  const lastFilterTap = useRef(0);
  const [, setTick] = useState(0);
  useEffect(() => {
    const unsub1 = subscribeComments(() => setTick(t => t + 1));
    const unsub2 = subscribeSaved(() => setTick(t => t + 1));
    return () => { unsub1(); unsub2(); };
  }, [profileUser]);

  // FIX - Followers -> UserFollowers + Following -> UserFollowing (Stack ke naam yahi hai)
  // Pehle Followers sahi tha, Following galat wali FollowingScreen khul rahi thi, isliye dusre user ki Following nahi dikhti thi
  const openFollowersProto = useCallback(() => {
    navigation.navigate('UserFollowers', { username: cleanUser, user: cleanUser, handle: profileUserWithAt, name: profileName, userName: profileName, profileName, avatar: profileAvatar, count: followers, followersCount: followers, followingCount: following, isOwnProfile });
  }, [navigation, cleanUser, profileUserWithAt, profileName, profileAvatar, followers, following, isOwnProfile]);
  const openFollowingProto = useCallback(() => {
    navigation.navigate('UserFollowing', { username: cleanUser, user: cleanUser, handle: profileUserWithAt, name: profileName, userName: profileName, profileName, avatar: profileAvatar, count: following, followersCount: followers, followingCount: following, isOwnProfile });
  }, [navigation, cleanUser, profileUserWithAt, profileName, profileAvatar, followers, following, isOwnProfile]);

  const filtered = useMemo(() => filter === 'all' ? posts : posts.filter(p => p.type === filter), [filter, posts]);
  const counts = useMemo(() => ({ all: posts.length, media: posts.filter(p => p.type === 'media').length, short: posts.filter(p => p.type === 'short').length, long: posts.filter(p => p.type === 'long').length, article: posts.filter(p => p.type === 'article').length }), [posts]);
  const FILTERS = [{ key: 'all', label: 'All Posts', count: counts.all }, { key: 'media', label: 'Media', count: counts.media }, { key: 'short', label: 'Shorts', count: counts.short }, { key: 'long', label: 'Long', count: counts.long }, { key: 'article', label: 'Article', count: counts.article }];
  const onFilterPress = useCallback((key) => { const now = Date.now(); if (now - lastFilterTap.current < 250) return; lastFilterTap.current = now; setFilter(key); }, []);

  const toggleFollow = useCallback(async () => {
    if (busyFollow || isOwnProfile) return;
    setBusyFollow(true);
    const wasFollowing = isFollowing;
    const next = !wasFollowing;
    setIsFollowing(next);
    setBaseFollowers(prev => Math.max(0, next ? prev + 1 : prev - 1));
    setMyFollowingCount(prev => Math.max(0, next ? prev + 1 : prev - 1));
    try {
      const res = await followUser(profileUserWithAt, CURRENT_USER.handle, next);
      if (!res || res.success === false) {
        setIsFollowing(wasFollowing);
        setBaseFollowers(prev => Math.max(0, wasFollowing ? prev + 1 : prev - 1));
        setMyFollowingCount(prev => Math.max(0, wasFollowing ? prev + 1 : prev - 1));
        setBusyFollow(false);
        Alert.alert('Follow nahi hua', res?.message || 'Tera login wala username backend se match nahi ho raha. Dobara login karke dekh.');
        return;
      }
      if (res && typeof res.followers === 'number') setBaseFollowers(res.followers);
      if (res && typeof res.followingCount === 'number') setMyFollowingCount(res.followingCount);
      if (typeof res?.following === 'boolean') setIsFollowing(res.following);
      else if (typeof res?.isFollowing === 'boolean') setIsFollowing(res.isFollowing);
      else setIsFollowing(next);
      try { await syncFromBackend(CURRENT_USER.handle); } catch {}
      if (myHandleClean) {
        try {
          const my = await getUser(myHandleClean, CURRENT_USER.handle);
          if (my) setMyFollowingCount(Array.isArray(my.following) ? my.following.length : Number(my.followingCount || 0));
        } catch {}
      }
      try {
        const fl = await getFollowers(cleanUser);
        if (Array.isArray(fl)) setBaseFollowers(fl.length);
      } catch {}
      if (next === true && wasFollowing === false && profileUserWithAt !== CURRENT_USER.handle) {
        try { await notifyFollowed({ fromName: CURRENT_USER.name, fromUsername: CURRENT_USER.handle, toUsername: profileUserWithAt, toName: profileName, from: 'UserProfile' }); } catch {}
      }
    } catch(e) {
      setIsFollowing(wasFollowing);
      setBaseFollowers(prev => Math.max(0, wasFollowing ? prev + 1 : prev - 1));
      setMyFollowingCount(prev => Math.max(0, wasFollowing ? prev + 1 : prev - 1));
    }
    setTimeout(() => setBusyFollow(false), 400);
  }, [busyFollow, isFollowing, isOwnProfile, profileUserWithAt, profileName, CURRENT_USER, myHandleClean, cleanUser]);

  const shareProfile = useCallback(async () => { try { await Share.share({ message: `Check my profile - ${profileUserWithAt} https://nexo.app/${cleanUser}` }); } catch (e) { } }, [profileUserWithAt, cleanUser]);
  const openComments = useCallback((post) => { navigation.navigate('PostComments', { postId: post.id, postTitle: post.title, postType: post.type === 'short' || post.type === 'long' ? 'video' : 'photo', postVideo: post.video, postImage: post.image || (post.images ? post.images[0] : null), toUsername: profileUserWithAt, toName: profileName, fromUsername: CURRENT_USER.handle, fromName: CURRENT_USER.name, post: { ...post, name: getPostName(post, profileName), handle: getPostHandle(post, profileUserWithAt) }, from: 'UserProfile' }); }, [navigation, profileUserWithAt, profileName]);
  const handleSave = useCallback((post, e) => { e?.stopPropagation?.(); toggleSave({ ...post, name: getPostName(post, profileName), handle: getPostHandle(post, profileUserWithAt) }); }, [profileName, profileUserWithAt]);

  const toggleLike = useCallback(async (id) => {
    if (busyLikeId === id) return;
    setBusyLikeId(id);
    const post = posts.find(p => p.id === id) || selectedPost;
    const willLike = post ? !post.liked : false;
    setPosts(prev => prev.map(p => p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? Math.max(0, p.likes - 1) : p.likes + 1 } : p));
    setSelectedPost(prev => prev && prev.id === id ? { ...prev, liked: !prev.liked, likes: prev.liked ? Math.max(0, prev.likes - 1) : prev.likes + 1 } : prev);
    try {
      const res = await likePost(id, CURRENT_USER.handle, willLike);
      const rawLikes = res?.likes ?? res?.likeCount ?? res?.post?.likes;
      if (rawLikes !== undefined && rawLikes !== null && !isNaN(Number(rawLikes))) {
        const newLikes = Number(rawLikes);
        setPosts(prev => prev.map(p => p.id === id ? { ...p, likes: newLikes, liked: res?.liked ?? willLike } : p));
        setSelectedPost(prev => prev && prev.id === id ? { ...prev, likes: newLikes, liked: res?.liked ?? willLike } : prev);
      }
    } catch {}
    if (willLike && post && profileUserWithAt !== CURRENT_USER.handle) {
      try { await notifyLiked({ fromName: CURRENT_USER.name, fromUsername: CURRENT_USER.handle, toUsername: profileUserWithAt, toName: profileName, postId: post.id, postTitle: post.title, postType: post.type === 'short' || post.type === 'long' ? 'video' : 'photo', postVideo: post.video, postImage: post.image || (post.images ? post.images[0] : null), from: 'UserProfile' }); } catch {}
    }
    setTimeout(() => setBusyLikeId(null), 300);
  }, [busyLikeId, posts, selectedPost, profileUserWithAt, profileName]);

  const handleDoubleTap = useCallback((post) => { const now = Date.now(); if (now - lastTap.current < 300) { if (!post.liked) toggleLike(post.id); setShowBigHeart(true); Animated.sequence([Animated.spring(heartScale, { toValue: 1, useNativeDriver: true, speed: 20 }), Animated.delay(500), Animated.timing(heartScale, { toValue: 0, duration: 180, useNativeDriver: true })]).start(() => setShowBigHeart(false)); } lastTap.current = now; }, [toggleLike, heartScale]);
  const getIcon = (type) => { if (type === 'media') return 'images-outline'; if (type === 'short') return 'play-circle'; if (type === 'long') return 'videocam-outline'; if (type === 'article') return 'document-text-outline'; return 'image-outline'; };

  const openPost = useCallback((item) => {
    if (item.type === 'short') {
      const shortOnly = posts.filter(p => p.type === 'short').map(p => ({ ...p, name: getPostName(p, profileName), fullName: getPostName(p, profileName), username: getPostHandle(p, profileUserWithAt), handle: getPostHandle(p, profileUserWithAt), avatar: profileAvatar || p.avatar || null }));
      navigation.navigate('Shorts', { posts: shortOnly, index: shortOnly.findIndex(p => p.id === item.id), username: getPostHandle(item, profileUserWithAt), name: getPostName(item, profileName), fullName: getPostName(item, profileName), avatar: profileAvatar });
    } else if (item.type === 'long') {
      navigation.navigate('VideoDetail', { post: { ...item, name: getPostName(item, profileName), handle: getPostHandle(item, profileUserWithAt) }, from: 'UserProfile' });
    } else { if (filter === 'all') setFilter(item.type); else setSelectedPost(item); }
  }, [posts, navigation, profileUserWithAt, profileAvatar, filter, profileName]);

  const renderMediaGallery = (post) => { const imgs = post.images || (post.image ? [post.image] : []); if (imgs.length === 0) return null; const ratio = getCropRatio(post.crop); if (imgs.length === 1) return (<View><Pressable onPress={() => handleDoubleTap(post)}><Image source={{ uri: imgs[0] }} style={{ width: '100%', aspectRatio: ratio, borderRadius: 16 }} resizeMode="cover" /></Pressable><Pressable onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: 0 }); }} style={styles.tapHint} hitSlop={8}><Text style={styles.tapHintText}>Tap to Full View • Double Tap to Like ❤️</Text></Pressable></View>); if (imgs.length === 2) return (<View style={{ flexDirection: 'row', gap: 8 }}>{imgs.map((img, i) => (<Pressable key={`gallery-${post.id}-${i}`} style={{ flex: 1 }} onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: i }); }} hitSlop={4}><Image source={{ uri: img }} style={{ width: '100%', aspectRatio: ratio, borderRadius: 16 }} resizeMode="cover" /><View style={styles.countChip}><Text style={styles.countChipText}>{i + 1}/2</Text></View></Pressable>))}</View>); if (imgs.length === 3) return (<View style={{ flexDirection: 'row', gap: 8 }}><Pressable style={{ flex: 1.3, aspectRatio: ratio }} onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: 0 }); }}><Image source={{ uri: imgs[0] }} style={{ width: '100%', height: '100%', borderRadius: 16 }} resizeMode="cover" /></Pressable><View style={{ flex: 1, gap: 8 }}><Pressable style={{ flex: 1 }} onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: 1 }); }}><Image source={{ uri: imgs[1] }} style={{ width: '100%', height: '100%', borderRadius: 16 }} resizeMode="cover" /></Pressable><Pressable style={{ flex: 1 }} onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: 2 }); }}><Image source={{ uri: imgs[2] }} style={{ width: '100%', height: '100%', borderRadius: 16 }} resizeMode="cover" /></Pressable></View></View>); return (<View style={{ gap: 8 }}><View style={{ flexDirection: 'row', gap: 8 }}><Pressable style={{ flex: 1 }} onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: 0 }); }}><Image source={{ uri: imgs[0] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable><Pressable style={{ flex: 1 }} onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: 1 }); }}><Image source={{ uri: imgs[1] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable></View><View style={{ flexDirection: 'row', gap: 8 }}><Pressable style={{ flex: 1 }} onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: 2 }); }}><Image source={{ uri: imgs[2] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable><Pressable style={{ flex: 1, aspectRatio: 1, borderRadius: 16, overflow: 'hidden' }} onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: 3 }); }}><Image source={{ uri: imgs[3] }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />{imgs.length > 4 ? <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>+{imgs.length - 4} More</Text></View> : null}</Pressable></View></View>); };

  const renderInlinePost = (item) => { const pName = getPostName(item, profileName); const pHandle = getPostHandle(item, profileUserWithAt); return (<View style={[styles.inlineCard, { backgroundColor: DS.card, borderColor: DS.border }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={styles.detailAvatar}>{profileAvatar ? <Image source={{ uri: profileAvatar }} style={{ width: 40, height: 40, borderRadius: 20 }} /> : <Ionicons name="person" size={22} color="#888" />}</View><View style={{ flex: 1 }}><Text style={[styles.name, { color: DS.text }]}>{pName}</Text><Text style={[styles.username, { color: DS.sub }]}>{pHandle} • {item.time}</Text></View><View style={[styles.badge, { position: 'relative', top: 0, left: 0 }]}><Text style={styles.badgeText}>{safeType(item.type)}</Text></View></View><Text style={{ color: DS.text, fontSize: 16, fontWeight: '800', marginTop: 10 }}>{item.title}</Text>{item.location ? <Text style={{ color: PURPLE_D, fontSize: 12, fontWeight: '700', marginTop: 4 }}>📍 {item.location}</Text> : null}<Text style={{ color: DS.sub, fontSize: 13, lineHeight: 19, marginTop: 6 }}>{item.desc || item.caption}</Text>{item.type === 'media' ? <View style={{ marginTop: 12 }}>{renderMediaGallery(item)}</View> : null}{item.type === 'article' ? (<View style={{ marginTop: 12 }}>{item.image ? <Image source={{ uri: item.image }} style={{ width: '100%', height: 180, borderRadius: 16 }} resizeMode="cover" /> : null}<View style={{ backgroundColor: DS.card2, borderRadius: 12, padding: 12, marginTop: 10, borderLeftWidth: 3, borderLeftColor: PURPLE_D }}><Text style={{ color: '#A78BFA', fontSize: 11, fontWeight: '800' }}>ARTICLE • FULL STORY</Text><Text style={{ color: DS.text, fontSize: 13, lineHeight: 20, marginTop: 6 }}>Poora article yahi pe padh sakta hai.</Text></View></View>) : null}<View style={{ flexDirection: 'row', gap: 24, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: DS.border }}><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={(e) => { e.stopPropagation(); toggleLike(item.id); }} hitSlop={8}><Ionicons name={item.liked ? 'heart' : 'heart-outline'} size={24} color={item.liked ? PURPLE_D : DS.text} /><Text style={{ color: DS.text, fontWeight: '700' }}>{item.likes}</Text></Pressable><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={(e) => { e.stopPropagation(); openComments(item); }} hitSlop={8}><Ionicons name="chatbubble-outline" size={22} color={DS.text} /><Text style={{ color: DS.text }}>{getCommentCount(item.id)} Comment</Text></Pressable><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} onPress={(e) => handleSave(item, e)} hitSlop={8}><Ionicons name={isSaved(item.id) ? 'bookmark' : 'bookmark-outline'} size={22} color={isSaved(item.id) ? PURPLE_D : DS.text} /><Text style={{ color: isSaved(item.id) ? PURPLE_D : DS.text, fontSize: 12, fontWeight: '700' }}>{isSaved(item.id) ? 'Saved' : 'Save'}</Text></Pressable><Pressable style={{ marginLeft: 'auto' }} onPress={(e) => { e.stopPropagation(); shareProfile(); }} hitSlop={8}><Ionicons name="share-outline" size={22} color={DS.text} /></Pressable></View></View>); };

  const renderPost = ({ item }) => { const cardH = item.type === 'media' ? CARD_W / getCropRatio(item.crop) : (item.h || 220); const durText = formatDuration(item.duration || item.durationSec); return (<Pressable style={[styles.postCard, { width: CARD_W, height: cardH }]} onPress={() => openPost(item)}><View style={styles.thumb}>{item.image ? <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: DS.card2 }]} />}<View style={styles.darkOverlay} /><Ionicons name={getIcon(item.type)} size={28} color="#fff" style={{ marginBottom: 4 }} /><Text style={styles.postTitleInCard} numberOfLines={2}>{item.title}</Text><Text style={styles.subText} numberOfLines={1}>{item.sub}</Text>{item.type === 'article' ? <Text style={styles.readMore}>Read Article →</Text> : null}<View style={styles.badge}><Text style={styles.badgeText}>{safeType(item.type)}</Text></View>{durText ? <View style={styles.duration}><Ionicons name="play" size={10} color="#fff" /><Text style={styles.durationText}>{durText}</Text></View> : null}<Pressable style={styles.saveIconGrid} onPress={(e) => handleSave(item, e)} hitSlop={10}><Ionicons name={isSaved(item.id) ? 'bookmark' : 'bookmark-outline'} size={18} color={isSaved(item.id) ? PURPLE_D : '#fff'} /></Pressable><View style={styles.likeRow}><Ionicons name="heart" size={13} color={PURPLE_D} /><Text style={styles.likeText}>{item.likes}</Text><Text style={styles.timeText}> • {item.time}</Text><Ionicons name="chatbubble-outline" size={13} color="#fff" style={{ marginLeft: 8 }} /><Text style={styles.likeText}>{getCommentCount(item.id)}</Text></View></View></Pressable>); };

  const renderDetail = () => { if (!selectedPost) return null; return (<ScrollView style={[styles.detailBox, { backgroundColor: DS.card }]} contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"><View style={styles.handle} /><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={styles.detailAvatar}>{profileAvatar ? <Image source={{ uri: profileAvatar }} style={{ width: 40, height: 40, borderRadius: 20 }} /> : <Ionicons name="person" size={22} color="#888" />}</View><View style={{ flex: 1 }}><Text style={[styles.name, { color: DS.text }]}>{profileName}</Text><Text style={[styles.username, { color: DS.sub }]}>{profileUserWithAt} • {selectedPost.time}</Text></View><Pressable onPress={() => setSelectedPost(null)} hitSlop={10}><Ionicons name="close" size={24} color={DS.text} /></Pressable></View><Text style={{ color: DS.text, fontSize: 17, fontWeight: '800', marginTop: 12 }}>{selectedPost.title}</Text>{selectedPost.location ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}><Ionicons name="location" size={14} color={PURPLE_D} /><Text style={{ color: PURPLE_D, fontSize: 12, fontWeight: '700' }}>{selectedPost.location}</Text></View> : null}<Text style={{ color: DS.sub, fontSize: 14, lineHeight: 20, marginTop: 8 }}>{selectedPost.desc || selectedPost.caption}</Text>{selectedPost.type === 'media' ? <View style={{ marginTop: 14 }}>{renderMediaGallery(selectedPost)}</View> : null}<View style={{ flexDirection: 'row', gap: 24, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: DS.border }}><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={(e) => { e.stopPropagation(); toggleLike(selectedPost.id); }} hitSlop={8}><Ionicons name={selectedPost.liked ? 'heart' : 'heart-outline'} size={26} color={selectedPost.liked ? PURPLE_D : DS.text} /><Text style={{ color: DS.text, fontWeight: '700' }}>{selectedPost.likes}</Text></Pressable><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={() => { setSelectedPost(null); openComments(selectedPost); }} hitSlop={8}><Ionicons name="chatbubble-outline" size={24} color={DS.text} /><Text style={{ color: DS.text }}>{getCommentCount(selectedPost.id)} Comment</Text></Pressable><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} onPress={(e) => handleSave(selectedPost, e)} hitSlop={8}><Ionicons name={isSaved(selectedPost.id) ? 'bookmark' : 'bookmark-outline'} size={24} color={isSaved(selectedPost.id) ? PURPLE_D : DS.text} /><Text style={{ color: isSaved(selectedPost.id) ? PURPLE_D : DS.text, fontWeight: '700' }}>{isSaved(selectedPost.id) ? 'Saved' : 'Save'}</Text></Pressable><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 'auto' }} onPress={shareProfile} hitSlop={8}><Ionicons name="share-outline" size={24} color={DS.text} /><Text style={{ color: DS.text }}>Share</Text></Pressable></View></ScrollView>); };

  const showInline = filter === 'media' || filter === 'article' || filter === 'all';
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }} keyboardShouldPersistTaps="handled" removeClippedSubviews>
        <View style={styles.header}><Pressable onPress={() => navigation.goBack()} hitSlop={10}><Ionicons name="arrow-back" size={24} color={DS.text} /></Pressable><Text style={[styles.headerName, { color: DS.text }]}>{profileName}</Text><View style={{ flexDirection: 'row', gap: 12 }}><Pressable onPress={shareProfile} hitSlop={10}><Ionicons name="share-outline" size={22} color={DS.text} /></Pressable></View></View>
        <View style={[styles.profileCard, { backgroundColor: DS.card, borderColor: DS.border }]}>
          <View style={styles.coverInBox}>
            {profileCover ? <Image source={{ uri: profileCover }} style={styles.coverInBoxImg} /> : <View style={styles.noCoverBox}><Text style={styles.noCoverText}>No Cover</Text></View>}
          </View>
          <View style={styles.topProfile}><View style={styles.avatarWrap}>{profileAvatar ? <Image source={{ uri: profileAvatar }} style={[styles.avatar, { borderColor: PURPLE_D }]} /> : <View style={[styles.avatar, { borderColor: PURPLE_D, backgroundColor: DS.card2 }]}><Ionicons name="person" size={32} color="#888" /></View>}<View style={styles.liveDot}><Text style={styles.liveText}>● LIVE</Text></View></View><View style={{ flex: 1, marginLeft: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.name, { color: DS.text }]}>{profileName}</Text>{backendUser?.verified ? <MaterialIcons name="verified" size={18} color="#1D9BF0" style={{ marginLeft: 5 }} /> : null}</View><Text style={[styles.username, { color: DS.sub }]}>{profileUserWithAt} • Creator</Text></View></View>
          <Text style={[styles.bio, { color: DS.sub, marginTop: 10 }]}>{profileBio}</Text>
          {profileLocation || profileLink ? <View style={styles.locationRow}><Ionicons name="location-outline" size={15} color="#888" /><Text style={[styles.locationText, { color: DS.sub }]}>{profileLocation || 'Location nahi dala'}</Text>{profileLink ? <><Text style={[styles.dot, { color: DS.sub }]}>•</Text><Ionicons name="link-outline" size={15} color={PURPLE_D} /><Text style={[styles.linkText, { color: PURPLE_D }]}>{profileLink}</Text></> : null}</View> : null}
          <View style={[styles.countsRow, { backgroundColor: DS.card2 }]}><View style={styles.countBox}><Text style={[styles.countNum, { color: DS.text }]}>{posts.length}</Text><Text style={[styles.countLabel, { color: DS.sub }]}>Posts</Text></View><View style={[styles.divider, { backgroundColor: DS.border }]} /><Pressable style={styles.countBox} onPress={openFollowersProto} hitSlop={6}><Text style={[styles.countNum, { color: DS.text }]}>{followers >= 1000 ? (followers / 1000).toFixed(1) + 'K' : followers}</Text><Text style={[styles.countLabel, { color: DS.sub }]}>Followers</Text></Pressable><View style={[styles.divider, { backgroundColor: DS.border }]} /><Pressable style={styles.countBox} onPress={openFollowingProto} hitSlop={6}><Text style={[styles.countNum, { color: DS.text }]}>{following >= 1000 ? (following / 1000).toFixed(1) + 'K' : following}</Text><Text style={[styles.countLabel, { color: DS.sub }]}>Following</Text></Pressable></View>
          {!isOwnProfile ? <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Pressable style={[styles.editBtn, { backgroundColor: isFollowing ? DS.card2 : PURPLE_D, opacity: busyFollow ? 0.6 : 1 }]} onPress={toggleFollow} disabled={busyFollow} hitSlop={6}><Text style={[styles.editText, { color: isFollowing ? DS.text : '#fff' }]}>{isFollowing ? 'Following ✓' : '+ Follow'}</Text></Pressable><Pressable style={[styles.shareBtn, { backgroundColor: DS.card2 }]} onPress={() => navigation.navigate('ChatDetail', { name: profileName })} hitSlop={6}><Text style={[styles.editText, { color: DS.text }]}>Message</Text></Pressable></View> : null}
          <Text style={{ color: DS.sub, fontSize: 11, marginTop: 8 }}>Meri Following: {myTotalFollowing} • Isko Follow karne pe meri Following +1 hogi • Followers: {followers}</Text>
          {profileInterests.length > 0 ? <><Text style={[styles.cardSectionTitle, { color: DS.text }]}>Interests</Text><View style={styles.chipsWrap}>{profileInterests.map((it) => (<View key={`interest-${it}`} style={[styles.chip, { backgroundColor: PURPLE_D }]}><Text style={styles.chipText}>{it}</Text></View>))}</View></> : null}
          {socialLinks.length > 0 ? <><Text style={[styles.cardSectionTitle, { color: DS.text, marginTop: 14 }]}>Links & Social</Text><View style={styles.linksRowFixed}>{socialLinks.map((l) => (<Pressable key={l.id} onPress={() => { setCopiedTick(false); setSelectedLink(l); }} onLongPress={() => copyLink(l.val)} style={[styles.linkPillFixed, { backgroundColor: DS.card2, borderColor: DS.border }]} hitSlop={4}><Ionicons name={l.icon} size={14} color={l.color} /><Text style={[styles.linkTextFixed, { color: DS.text }]} numberOfLines={1} ellipsizeMode="tail">{l.val}</Text><Ionicons name="copy-outline" size={12} color={DS.sub} /></Pressable>))}</View><Text style={{ color: DS.sub, fontSize: 10, marginTop: 2 }}>Tap = Full Link • Long Press = Copy</Text></> : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">{['My Vibe', 'Travel', 'App', 'Friends'].map((h, i) => (<Pressable key={`pill-${h}-${i}`} style={[styles.pill, { backgroundColor: DS.card, borderColor: DS.border }]} onPress={() => {}} hitSlop={6}><Ionicons name="play-circle-outline" size={16} color={PURPLE_D} /><Text style={[styles.pillText, { color: DS.text }]}>{h}</Text></Pressable>))}</ScrollView>
        <Text style={[styles.exploreTitle, { color: DS.text }]}>Explore Posts <Text style={[styles.exploreSub, { color: DS.sub }]}>• {posts.length} Posts • 4 Types</Text></Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">{FILTERS.map(f => (<Pressable key={f.key} style={[styles.filterBtn, { backgroundColor: DS.card2 }, filter === f.key ? { backgroundColor: PURPLE_D } : null]} onPress={() => onFilterPress(f.key)} hitSlop={6}><Text style={[styles.filterText, { color: DS.sub }, filter === f.key ? { color: '#fff' } : null]}>{f.label} ({f.count})</Text></Pressable>))}</ScrollView>
        {loading ? <Text style={{ color: DS.sub, textAlign: 'center', marginTop: 20 }}>Loading posts...</Text> : posts.length === 0 ? <View style={{ alignItems: 'center', padding: 24 }}><Text style={{ color: DS.text, fontWeight: '800' }}>Abhi koi post nahi hai</Text><Text style={{ color: DS.sub, fontSize: 12, marginTop: 6 }}>Is user ne abhi kuch post nahi kiya</Text></View> : showInline ? (<View style={{ paddingHorizontal: 16, gap: 16 }}>{filter === 'all' ? (<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{filtered.filter(p => p.type === 'short' || p.type === 'long').map(item => <View key={`inline-short-${item.id}`}>{renderPost({ item })}</View>)}</View>) : null}{filtered.filter(p => p.type === 'media' || p.type === 'article').map(item => <View key={`inline-${item.id}`}>{renderInlinePost(item)}</View>)}</View>) : (<View><View style={styles.grid}>{filtered.map(item => <View key={`grid-${item.id}`}>{renderPost({ item })}</View>)}</View></View>)}
      </ScrollView>
      {showBigHeart ? <View style={styles.bigHeartOverlay} pointerEvents="none"><Animated.View style={{ transform: [{ scale: heartScale }] }}><Ionicons name="heart" size={110} color="#fff" /></Animated.View></View> : null}
      <Modal visible={!!selectedLink} transparent animationType="slide" onRequestClose={() => setSelectedLink(null)}><Pressable style={styles.modalBg} onPress={() => setSelectedLink(null)}><Pressable onPress={(e) => e.stopPropagation()} style={[styles.detailBox, { backgroundColor: DS.card, paddingBottom: 24 }]}><View style={styles.handle} /><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: selectedLink?.color || PURPLE_D, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={selectedLink?.icon || 'globe-outline'} size={20} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: DS.text, fontSize: 16, fontWeight: '800' }}>{selectedLink?.label}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>Tap to Copy</Text></View><Pressable onPress={() => setSelectedLink(null)} hitSlop={10}><Ionicons name="close" size={22} color={DS.text} /></Pressable></View><View style={{ backgroundColor: DS.card2, borderRadius: 12, padding: 14, marginTop: 14, borderWidth: 1, borderColor: DS.border }}><Text style={{ color: DS.text, fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{selectedLink?.val}</Text></View><View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Pressable style={{ flex: 1, backgroundColor: PURPLE_D, borderRadius: 12, paddingVertical: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }} onPress={() => copyLink(selectedLink?.val)} hitSlop={6}><Ionicons name={copiedTick ? 'checkmark' : 'copy'} size={18} color="#fff" /><Text style={{ color: '#fff', fontWeight: '800' }}>{copiedTick ? 'Copied!' : 'Copy Link'}</Text></Pressable><Pressable style={{ flex: 1, backgroundColor: DS.card2, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }} onPress={() => setSelectedLink(null)} hitSlop={6}><Text style={{ color: DS.text, fontWeight: '800' }}>Close</Text></Pressable></View></Pressable></Pressable></Modal>
      <Modal visible={!!selectedPost} transparent animationType="slide" onRequestClose={() => setSelectedPost(null)}><Pressable style={styles.modalBg} onPress={() => setSelectedPost(null)}><SafeAreaView style={{ width: '100%' }} edges={['bottom']}><Pressable onPress={(e) => e.stopPropagation()}>{renderDetail()}</Pressable></SafeAreaView></Pressable></Modal>
      <Modal visible={!!fullImage} transparent animationType="fade" onRequestClose={() => setFullImage(null)}><SafeAreaView style={{ flex: 1, backgroundColor: '#000' }} edges={['top', 'bottom']}><View style={{ flex: 1, justifyContent: 'center' }}><Pressable style={{ position: 'absolute', top: 10, right: 20, zIndex: 10 }} onPress={() => setFullImage(null)} hitSlop={10}><Ionicons name="close" size={30} color="#fff" /></Pressable>{fullImage ? (<FlatList data={fullImage.images} horizontal pagingEnabled initialScrollIndex={fullImage.index} getItemLayout={(d, i) => ({ length: width, offset: width * i, index: i })} showsHorizontalScrollIndicator={false} keyExtractor={(u, i) => `full-${i}-${u}`} renderItem={({ item: img }) => (<View style={{ width, height: 500, justifyContent: 'center' }}><Image source={{ uri: img }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /></View>)} />) : null}<Text style={{ color: '#fff', textAlign: 'center', marginTop: 10 }}>{fullImage ? `${fullImage.index + 1} / ${fullImage.images.length} • Swipe karo` : ''}</Text></View></SafeAreaView></Modal>
    </SafeAreaView>
  );
}

export const makeStyles = (isDark, THEME_PURPLE) => {
  const PURPLE = THEME_PURPLE || '#7C3AED';
  const DS = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', line: isDark ? '#333333' : '#E5E5EA' };
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: DS.bg }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 }, headerName: { color: DS.text, fontSize: 19, fontWeight: '800' },
    profileCard: { backgroundColor: DS.card, marginHorizontal: 16, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: DS.border },
    coverInBox: { width: '100%', height: 100, borderRadius: 14, backgroundColor: DS.card2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    coverInBoxImg: { width: '100%', height: '100%' },
    noCoverBox: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: DS.card2 },
    noCoverText: { color: DS.sub, fontSize: 15, fontWeight: '700' },
    topProfile: { flexDirection: 'row', alignItems: 'center', marginTop: -22 }, avatarWrap: { position: 'relative' }, avatar: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#D9D9D9', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: PURPLE }, liveDot: { position: 'absolute', bottom: -6, alignSelf: 'center', backgroundColor: '#FF3B30', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }, liveText: { color: '#fff', fontSize: 9, fontWeight: '800' },
    name: { color: DS.text, fontSize: 20, fontWeight: '800' }, username: { color: DS.sub, fontSize: 13, marginTop: 2 }, bio: { color: DS.text, fontSize: 13, marginTop: 6, lineHeight: 18 }, locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 5 }, locationText: { color: DS.sub, fontSize: 12 }, dot: { color: DS.sub, marginHorizontal: 2 }, linkText: { color: PURPLE, fontSize: 12, fontWeight: '700' },
    countsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, backgroundColor: DS.card2, borderRadius: 14, paddingVertical: 10 }, countBox: { flex: 1, alignItems: 'center' }, countNum: { color: DS.text, fontSize: 17, fontWeight: '800' }, countLabel: { color: DS.sub, fontSize: 11, marginTop: 2 }, divider: { width: 1, height: 30, backgroundColor: DS.border },
    editBtn: { flex: 1, backgroundColor: PURPLE, borderRadius: 12, paddingVertical: 11, alignItems: 'center' }, shareBtn: { backgroundColor: DS.card2, borderRadius: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, editText: { color: '#fff', fontWeight: '700', fontSize: 14 },
    cardSectionTitle: { color: DS.text, fontSize: 14, fontWeight: '800', marginTop: 14, marginBottom: 8 }, chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, chip: { backgroundColor: PURPLE, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 }, chipText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    linksRowFixed: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 }, linkPillFixed: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '48.5%', backgroundColor: DS.card2, borderWidth: 1, borderColor: DS.border, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 20, marginBottom: 8, overflow: 'hidden' }, linkTextFixed: { color: DS.text, fontSize: 12, fontWeight: '600', flex: 1, flexShrink: 1 },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: DS.border, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, marginRight: 8, backgroundColor: DS.card }, pillText: { color: DS.text, fontSize: 13, fontWeight: '600' },
    exploreTitle: { color: DS.text, fontSize: 17, fontWeight: '800', paddingHorizontal: 16, marginBottom: 10 }, exploreSub: { color: DS.sub, fontSize: 13, fontWeight: '400' }, filterBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: DS.card2, marginRight: 8 }, filterText: { color: DS.sub, fontWeight: '700', fontSize: 13 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 12 }, postCard: { borderRadius: 16, overflow: 'hidden', marginBottom: 2 }, thumb: { flex: 1, borderRadius: 16, padding: 10, justifyContent: 'flex-end', overflow: 'hidden' }, darkOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' }, postTitleInCard: { color: '#fff', fontSize: 14, fontWeight: '700', marginTop: 6, lineHeight: 18 }, subText: { color: '#DDD', fontSize: 11, marginTop: 2 }, readMore: { color: '#fff', fontSize: 12, fontWeight: '700', marginTop: 6 },
    badge: { position: 'absolute', top: 8, left: 8, backgroundColor: '#000', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 }, badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' }, duration: { position: 'absolute', top: 8, right: 8, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 }, durationText: { color: '#fff', fontSize: 10, fontWeight: '700' },
    likeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 }, likeText: { color: '#fff', fontSize: 12, fontWeight: '700', marginLeft: 4 }, timeText: { color: '#DDD', fontSize: 11 },
    modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', paddingTop: 40 }, detailBox: { backgroundColor: DS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 8, maxHeight: '92%', minHeight: '60%' }, detailAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: DS.line, alignItems: 'center', justifyContent: 'center' }, handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#444', alignSelf: 'center', marginBottom: 14 },
    tapHint: { backgroundColor: 'rgba(0,0,0,0.6)', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20, alignSelf: 'center', marginTop: 8 }, tapHintText: { color: '#fff', fontSize: 11, fontWeight: '600' }, countChip: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10 }, countChipText: { color: '#fff', fontSize: 10, fontWeight: '700' },
    inlineCard: { backgroundColor: DS.card, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: DS.border }, saveIconGrid: { position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
    bigHeartOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 99 },
  });
};