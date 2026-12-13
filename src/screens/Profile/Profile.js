// FILE: src/screens/main/Profile.js - FULL FIXED - Following UNIFIED - VideoDetail + Profile + FollowingScreen sab ek Store se
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { View, Text, Image, StyleSheet, Modal, Share, Alert, ScrollView, Dimensions, FlatList, Pressable, Animated, TextInput, Vibration, Platform, LayoutAnimation, UIManager, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { getCommentCount, subscribeComments } from '../../CommentsStore';
import { isSaved, toggleSave, subscribeSaved } from '../../SavedStore';
import { getProfile, subscribeProfile, loadProfile, updateProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
import { subscribeNotifications, getNotifications, notifyLiked } from '../../NotificationStore';
import { getUser, likePost, getFollowers, getFollowing, getUserPosts, followUser, checkFollow } from '../../api';
// ✅ FIX - Yahi ek Store sabka boss hoga - VideoDetail, Profile, FollowingScreen teeno yahi se lenge
import { toggleFollowUser, subscribeFollowing, getFollowingCount, getMyFollowing, loadFollowingFromPhone } from '../../FollowingStore';

const { width } = Dimensions.get('window');
const CARD_W = (width - 48) / 2;
const FALLBACK_PURPLE = '#7C3AED';
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) UIManager.setLayoutAnimationEnabledExperimental(true);
const getDarkFromBg = (bg) => { if (!bg || typeof bg !== 'string') return false; const hex = bg.replace('#', ''); if (hex.length < 6) return false; const r = parseInt(hex.slice(0, 2), 16); const g = parseInt(hex.slice(2, 4), 16); const b = parseInt(hex.slice(4, 6), 16); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5; };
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
  const u = String(item?.username || item?.handle || '').replace('@','').trim();
  if (u && u.toLowerCase() !== 'nexo.user' && u.toLowerCase() !== 'nexo_user') return u;
  return fallbackName || 'User';
};
const getPostHandle = (item, fallbackHandle) => {
  const u = String(item?.username || item?.handle || '').replace('@','').trim();
  if (u && u.toLowerCase() !== 'nexo.user' && u.toLowerCase() !== 'nexo_user') return '@' + u;
  return fallbackHandle || '@user';
};
const fmtDuration = (d) => {
  const n = Number(d) || 0;
  if (typeof d === 'string' && d.includes(':')) return d;
  return `${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;
};
const ExpandableText = ({ text, style, accent }) => { const [expanded, setExpanded] = useState(false); if (!text) return null; const isLong = text.length > 120; const showText = !isLong || expanded ? text : text.slice(0, 120) + '...'; return (<View><Text style={style}>{showText}</Text>{isLong ? (<Pressable onPress={() => setExpanded(!expanded)} hitSlop={6}><Text style={{ color: accent || '#A78BFA', fontWeight: '800', fontSize: 13, marginTop: 4 }}>{expanded ? 'See Less' : 'See More'}</Text></Pressable>) : null}</View>); };
const ArticleTopText = ({ item, DS }) => { const [expanded, setExpanded] = useState(false); const fullText = item.articleBody || item.articleText || item.content || item.body || item.fullText || item.article || item.desc || ''; if (!fullText) return null; const LIMIT = 220; const isLong = fullText.length > LIMIT; const showText = !isLong || expanded ? fullText : fullText.slice(0, LIMIT) + '...'; return (<View style={{ marginTop: 6 }}><Text style={{ color: DS.sub, fontSize: 15, lineHeight: 21 }}>{showText}</Text>{isLong ? (<Pressable onPress={() => setExpanded(!expanded)} hitSlop={8}><Text style={{ color: DS.purple, fontWeight: '800', fontSize: 15, marginTop: 4 }}>{expanded ? 'See Less ▲' : `See More... (${fullText.length} chars)`}</Text></Pressable>) : null}</View>); };
const SUGGEST_INTERESTS = ['Photography','Travel','Music','Gaming','Coding','Food','Fashion','Nature','Fitness','Movies','Books','Art','Dance','Cricket','Football'];

export default function Profile({ navigation, route }) {
  const theme = useTheme() || {}; const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' || theme?.theme === 'dark' ? true : theme?.mode === 'light' || theme?.theme === 'light' ? false : getDarkFromBg(themeC?.bg));
  const THEME_PURPLE = theme?.accent ?? themeC?.purple ?? themeC?.primary ?? theme?.purple ?? themeC?.accent ?? FALLBACK_PURPLE;
  const DS = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', line: isDark ? '#333333' : '#E5E5EA', purple: THEME_PURPLE };
  const PURPLE_D = DS.purple; const PURPLE = PURPLE_D; const styles = makeStyles(isDark, PURPLE_D);
  const [isMonetized, setIsMonetized] = useState(false); const [channelId, setChannelId] = useState(null); const showVerifiedTick = isMonetized === true && channelId !== null;
  const [selectedVibe, setSelectedVibe] = useState('My Vibe'); const VIBES = ['My Vibe', 'Travel', 'App', 'Friends'];
  const [showInterestModal, setShowInterestModal] = useState(false); const [newInterestText, setNewInterestText] = useState(''); const [selectedLink, setSelectedLink] = useState(null); const [copiedTick, setCopiedTick] = useState(false);
  const myUsername = (getProfile()?.username || '').replace('@','');
  const myName = getProfile()?.name || getProfile()?.fullName || myUsername || 'User';
  const isOtherProfile = !!route?.params?.username && String(route.params.username).replace('@','') !== myUsername && route?.params?.isOther !== false;
  const [profileData, setProfileData] = useState(getProfile());
  const CURRENT_USER = { name: myName, handle: '@' + myUsername };

  // ✅ FIX - Following / Followers - Ab Store + Backend dono ka MERGE, sirf backend nahi
  const [liveFollowing, setLiveFollowing] = useState(() => { try { return getFollowingCount() || 0; } catch { return 0; } });
  const [liveFollowersBase, setLiveFollowersBase] = useState(0);
  const [isFollowingState, setIsFollowingState] = useState(false);
  const targetUsername = isOtherProfile ? String(route?.params?.username || '').replace('@','') : myUsername;

  // ✅ FIX - Apni profile ka Following = Store (VideoDetail wala) + Backend me se bada wala
  // Dusre ki profile ka Following = Backend (uske Store ka nahi, warna mera count uspe dikhega)
  const syncLiveCounts = useCallback(async () => {
    const target = isOtherProfile ? String(route?.params?.username || '').replace('@','') : myUsername;
    if (!target) return;
    try {
      const [fl, fo] = await Promise.all([getFollowers(target), getFollowing(target)]);
      const backendFollowers = Array.isArray(fl) ? fl.length : 0;
      const backendFollowing = Array.isArray(fo) ? fo.length : 0;
      setLiveFollowersBase(backendFollowers);
      if (!isOtherProfile) {
        // ✅ APNI PROFILE - Store wala count bhi dekho, VideoDetail se Follow kiya to backend me abhi nahi aaya hoga
        let storeCount = 0;
        try { await loadFollowingFromPhone(); storeCount = getFollowingCount() || 0; } catch {}
        // Dono me se bada wala lo, chhota wala purana hai
        setLiveFollowing(Math.max(backendFollowing, storeCount));
      } else {
        // ✅ DUSRE KI PROFILE - Sirf backend, mera Store uspe mat lagao
        setLiveFollowing(backendFollowing);
      }
      if (isOtherProfile && myUsername && myUsername !== target) {
        try { const chk = await checkFollow(target, myUsername); setIsFollowingState(!!(chk?.isFollowing ?? chk?.following)); } catch { setIsFollowingState(false); }
      } else { setIsFollowingState(false); }
    } catch {}
  }, [isOtherProfile, route?.params?.username, myUsername]);

  // ✅ FIX - VideoDetail / FollowingScreen se Follow hua to Profile turant sun lega
  useEffect(() => {
    if (isOtherProfile) return;
    const unsub = subscribeFollowing((list) => {
      const storeCount = Array.isArray(list) ? list.length : getFollowingCount();
      // Backend se kam mat karo, sirf badhao - taaki backend purana deke uda na de
      setLiveFollowing(prev => Math.max(prev, storeCount));
    });
    return unsub;
  }, [isOtherProfile]);

  const [otherUserData, setOtherUserData] = useState(null);
  useEffect(() => {
    if (!isOtherProfile) { setOtherUserData(null); return; }
    (async () => { try { const u = await getUser(targetUsername); if (u) setOtherUserData(u); } catch {} })();
  }, [isOtherProfile, targetUsername]);

  useFocusEffect(useCallback(() => {
    (async () => {
      try {
        const keys = ['nexo_user','user','currentUser','loggedUser','nexoUser','current_user','authUser','profile'];
        for (const k of keys) {
          try {
            const v = await AsyncStorage.getItem(k);
            if (!v) continue;
            const parsed = JSON.parse(v);
            const u = parsed?.user || parsed?.data || parsed;
            if (!u || typeof u !== 'object') continue;
            const rn = u.fullName || u.name || '';
            const ru = u.username || u.handle || '';
            if (rn && rn !== 'Nexo User' && rn !== 'Your Name') {
              setProfileData(prev => ({ ...prev, name: rn, username: ru || prev.username }));
              try { if (typeof updateProfile === 'function') await updateProfile({ name: rn, username: ru }); } catch {}
              return;
            }
            if (ru && ru !== 'nexo.user') {
              try { const bu = await getUser(String(ru).replace('@','')); if (bu && bu.fullName && bu.fullName !== 'Nexo User') { setProfileData(prev => ({ ...prev, name: bu.fullName, username: ru })); return; } } catch {}
            }
          } catch {}
        }
      } catch {}
    })();
    if (!isOtherProfile) { loadProfile(true).then((p) => { if (p) setProfileData({ ...p }); }).catch(()=>{}); setProfileData(getProfile()); }
    syncLiveCounts();
    const unsub = subscribeProfile((p) => { if (p && !isOtherProfile) setProfileData({ ...p }); });
    return () => { unsub(); };
  }, [syncLiveCounts, isOtherProfile]));

  const profileUser = isOtherProfile ? route.params.username : (profileData.username ? '@' + String(profileData.username).replace('@','') : '@username');
  const profileName = isOtherProfile ? (otherUserData?.fullName || otherUserData?.name || route.params.name || 'User') : (profileData.name && profileData.name !== 'Nexo User' ? profileData.name : (profileData.username ? String(profileData.username).replace('@','') : 'Your Name'));
  const profileAvatar = isOtherProfile ? (otherUserData?.photo || otherUserData?.avatar || route.params.avatar || null) : profileData.avatar;
  const profileBio = isOtherProfile ? (otherUserData?.bio || 'Bio abhi khali hai.') : (profileData.bio || 'Bio abhi khali hai. Edit Profile me jaake likho.');
  const profileLocation = isOtherProfile ? (otherUserData?.location || 'Location nahi diya') : (profileData.location || 'Add location');
  const profileLink = isOtherProfile ? (otherUserData?.link || `nexo.app/${(route.params.username || 'user').replace('@','')}`) : (profileData.link || `nexo.app/${String(profileData.username || 'user').replace('@','')}`);
  const profileCover = isOtherProfile ? (otherUserData?.cover || null) : profileData.cover;
  const baseInterests = isOtherProfile ? (otherUserData?.interests || []) : (profileData.interests || []);
  const [myInterests, setMyInterests] = useState(baseInterests);
  useEffect(() => { if (!isOtherProfile && profileData.interests) setMyInterests(profileData.interests); }, [profileData.interests]);
  useEffect(() => { if (isOtherProfile && otherUserData?.interests) setMyInterests(otherUserData.interests); }, [isOtherProfile, otherUserData?.interests]);
  const profileInterests = myInterests;
  const saveInterests = async () => { setShowInterestModal(false); if (isOtherProfile) return; try { const updated = { ...profileData, interests: myInterests }; setProfileData(updated); if (typeof updateProfile === 'function') await updateProfile({ interests: myInterests }); } catch(e) {} };
  const socialLinks = useMemo(() => {
    const src = isOtherProfile ? (otherUserData || { instagram: `@${(route.params.username || 'user').replace('@','')}`, youtube: `youtube.com/@${(route.params.username || 'user').replace('@','')}`, twitter: `twitter.com/in/${(route.params.username || 'user').replace('@','')}`, link: `nexo.app/${(route.params.username || 'user').replace('@','')}` }) : profileData;
    return [{ id: 'instagram', label: 'Instagram', icon: 'logo-instagram', color: '#E1306C', val: src?.instagram }, { id: 'youtube', label: 'YouTube', icon: 'logo-youtube', color: '#FF0000', val: src?.youtube }, { id: 'twitter', label: 'Twitter / X', icon: 'logo-twitter', color: '#1DA1F2', val: src?.twitter }, { id: 'facebook', label: 'Facebook', icon: 'logo-facebook', color: '#1877F2', val: src?.facebook }, { id: 'linkedin', label: 'LinkedIn', icon: 'logo-linkedin', color: '#0A66C2', val: src?.linkedin }, { id: 'twitch', label: 'Twitch', icon: 'logo-twitch', color: '#9146FF', val: src?.twitch }, { id: 'website', label: 'Website', icon: 'globe-outline', color: PURPLE_D, val: src?.link }].filter(l => l.val && String(l.val).trim() !== '');
  }, [profileData, isOtherProfile, route?.params?.username, PURPLE_D, otherUserData]);
  const copyLink = useCallback(async (val) => { try { await Clipboard.setStringAsync(String(val)); setCopiedTick(true); setTimeout(() => setCopiedTick(false), 1500); Alert.alert('Copied!', String(val)); } catch(e) { Alert.alert('Copy', String(val)); } }, []);
  const openInterestModal = useCallback(() => { setNewInterestText(''); setShowInterestModal(true); if (Platform.OS !== 'web') Vibration.vibrate(5); }, []);
  const addInterest = (val) => { const clean = (val || newInterestText).trim(); if (!clean) return; if (myInterests.some(x => x.toLowerCase() === clean.toLowerCase())) { Alert.alert('Already hai', `${clean} pehle se hai`); return; } setMyInterests(prev => [...prev, clean]); setNewInterestText(''); };
  const removeInterest = (val) => { Alert.alert('Hatao?', `${val} ko Interest se hataye?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Hatao', style: 'destructive', onPress: () => setMyInterests(prev => prev.filter(x => x !== val)) }]); };
  const toggleSuggestInterest = (val) => { if (myInterests.includes(val)) setMyInterests(prev => prev.filter(x => x !== val)); else setMyInterests(prev => [...prev, val]); };
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => {
      const target = isOtherProfile ? String(route?.params?.username || '').replace('@','') : myUsername;
      if (!target) return;
      setLoadingPosts(true);
      try { const list = await getUserPosts(target); if (alive) setPosts((list || []).filter(p => p.type !== 'text' && p.type !== 'poll')); } catch { if (alive) setPosts([]); }
      if (alive) setLoadingPosts(false);
    })();
    return () => { alive = false; };
  }, [isOtherProfile, route?.params?.username, myUsername]));
  const [followTick, setFollowTick] = useState(0); const [busyFollow, setBusyFollow] = useState(false); const [busyLikeId, setBusyLikeId] = useState(null); const lastFilterTap = useRef(0);
  const isFollowing = isOtherProfile ? isFollowingState : false;
  const followers = liveFollowersBase; const following = liveFollowing;
  const openFollowersScreen = useCallback(() => { navigation.navigate('FollowersScreen', { username: profileUser, name: profileName, avatar: profileAvatar, count: followers, followersCount: followers, followingCount: following, isOwnProfile: !isOtherProfile, onFollowersChange: (v) => setLiveFollowersBase(v), onFollowingChange: (v) => setLiveFollowing(v), onGoBack: (d) => { setLiveFollowersBase(d.followers); setLiveFollowing(d.following); } }); }, [navigation, profileUser, profileName, profileAvatar, followers, following, isOtherProfile]);
  const openFollowingScreen = useCallback(() => { navigation.navigate('FollowingScreen', { username: profileUser, name: profileName, avatar: profileAvatar, count: following, followersCount: followers, followingCount: following, isOwnProfile: !isOtherProfile, onFollowersChange: (v) => setLiveFollowersBase(v), onFollowingChange: (v) => setLiveFollowing(v), onGoBack: (d) => { setLiveFollowersBase(d.followers); setLiveFollowing(d.following); } }); }, [navigation, profileUser, profileName, profileAvatar, following, followers, isOtherProfile]);
  const [filter, setFilter] = useState('all'); const [isMyProfile] = useState(!isOtherProfile); const [selectedPost, setSelectedPost] = useState(null); const [fullImage, setFullImage] = useState(null);
  const [showBigHeart, setShowBigHeart] = useState(false); const heartScale = useRef(new Animated.Value(0)).current; const lastTap = useRef(0); const [, setTick] = useState(0);
  const appliedLikeNotiIds = useRef(new Set()); const handledTopPostId = useRef(null);
  useEffect(() => {
    try { const list = getNotifications ? getNotifications() : []; list.forEach(n => { if (n?.type !== 'like' || !n?.postId || appliedLikeNotiIds.current.has(n.id)) return; appliedLikeNotiIds.current.add(n.id); setPosts(prev => prev.map(p => String(p.id) === String(n.postId) ? { ...p, likes: (p.likes || 0) + 1 } : p)); }); } catch {}
    const unsub = subscribeNotifications ? subscribeNotifications((list) => { (list || []).forEach(n => { if (n?.type !== 'like' || !n?.postId || appliedLikeNotiIds.current.has(n.id)) return; appliedLikeNotiIds.current.add(n.id); setPosts(prev => { if (!prev.some(p => String(p.id) === String(n.postId))) return prev; return prev.map(p => String(p.id) === String(n.postId) ? { ...p, likes: (p.likes || 0) + 1 } : p); }); setSelectedPost(prev => prev && String(prev.id) === String(n.postId) ? { ...prev, likes: (prev.likes || 0) + 1 } : prev); }); }) : () => {};
    return () => { try { unsub && unsub(); } catch {} };
  }, []);
  useEffect(() => {
    const openPostId = route?.params?.openPostId || route?.params?.postId || route?.params?.notificationPostId;
    if (!openPostId) return; if (handledTopPostId.current === String(openPostId)) return;
    const target = posts.find(p => String(p.id) === String(openPostId)); if (!target) return; if (target.type === 'short') return;
    handledTopPostId.current = String(openPostId); setFilter('all'); setSelectedVibe('My Vibe');
    setPosts(prev => { const idx = prev.findIndex(p => String(p.id) === String(openPostId)); if (idx <= 0) return prev; const copy = [...prev]; const [item] = copy.splice(idx, 1); return [item, ...copy]; });
    setSelectedPost(null);
  }, [route?.params?.openPostId, route?.params?.postId, route?.params?.notificationPostId, posts]);
  useEffect(() => { const unsub1 = subscribeComments(() => setTick(t => t + 1)); const unsub2 = subscribeSaved(() => setTick(t => t + 1)); const unsub3 = subscribeProfile((p) => { if (!isOtherProfile) setProfileData({ ...p }); }); return () => { unsub1(); unsub2(); unsub3(); }; }, [isOtherProfile]);
  useEffect(() => { const newPost = route?.params?.newPost || route?.params?.newShort || route?.params?.newVideo; if (!newPost) return; if (newPost.type === 'text' || newPost.type === 'poll') return; setPosts(prev => { if (prev.some(p => p.id === newPost.id)) return prev; const keepType = newPost.type || 'short'; const fixed = { ...newPost, _fromRoute: true, type: keepType, crop: newPost.crop || newPost.cropRatio || '1:1', title: newPost.title || newPost.caption || 'New Post', desc: newPost.desc || newPost.caption || newPost.title || 'My new post', image: newPost.image || newPost.cover || newPost.thumbnail || newPost.thumbnailUrl || '', sub: keepType === 'long' ? 'Long Video' : keepType === 'short' ? 'Shorts' : newPost.sub || 'Post', duration: newPost.duration ? fmtDuration(newPost.duration) : '0:15', h: 220, likes: Number(newPost.likes ?? 0) || 0, liked: !!newPost.liked, time: 'Now', name: newPost.name || newPost.fullName || profileName, username: newPost.username || profileUser, handle: newPost.handle || profileUser }; return [fixed, ...prev]; }); }, [route?.params?.newPost, route?.params?.newShort, route?.params?.newVideo]);
  const vibeFiltered = selectedVibe === 'My Vibe' ? posts : posts.filter(p => (p.vibe || 'My Vibe') === selectedVibe);
  const filtered = useMemo(() => filter === 'all' ? vibeFiltered : vibeFiltered.filter(p => p.type === filter), [filter, vibeFiltered]);
  const counts = useMemo(() => ({ all: vibeFiltered.length, media: vibeFiltered.filter(p => p.type === 'media').length, short: vibeFiltered.filter(p => p.type === 'short').length, long: vibeFiltered.filter(p => p.type === 'long').length, article: vibeFiltered.filter(p => p.type === 'article').length }), [vibeFiltered]);
  const FILTERS = [{ key: 'all', label: 'All Posts', count: counts.all }, { key: 'media', label: 'Media', count: counts.media }, { key: 'short', label: 'Shorts', count: counts.short }, { key: 'long', label: 'Long', count: counts.long }, { key: 'article', label: 'Article', count: counts.article }];
  const onFilterPress = useCallback((key) => { const now = Date.now(); if (now - lastFilterTap.current < 250) return; lastFilterTap.current = now; setFilter(key); }, []);

  // ✅ FIX - Profile ka Follow ab VideoDetail wala hi toggleFollowUser use karega + Backend bhi
  // Pehle Profile alag api.followUser use karta tha, VideoDetail alag Store - isliye count alag dikhta tha
  const toggleFollow = useCallback(async () => {
    if (!isOtherProfile || busyFollow) return;
    setBusyFollow(true);
    const wasFollowing = isFollowingState;
    const willFollow = !wasFollowing;
    setIsFollowingState(willFollow);
    // ✅ Turant apna Following count badha de - VideoDetail wala Store bhi yahi karega
    if (!isOtherProfile) setLiveFollowing(prev => willFollow ? prev + 1 : Math.max(0, prev - 1));
    try {
      // 1. Store - Isse VideoDetail + FollowingScreen dono ko pata chalega
      const storeRes = await toggleFollowUser({ id: profileUser, name: profileName, username: profileUser, handle: profileUser, avatar: profileAvatar || null, bio: profileBio || '' }, willFollow);
      // 2. Backend - Isse dusre bande ke Followers badhenge
      const res = await followUser(profileUser, myUsername, willFollow);
      if ((res && res.success === false) || storeRes === false) {
        // Dono fail hue to hi wapas karo, ek bhi chal gaya to Following hi rahega
        if (res && res.success === false && storeRes === false) { setIsFollowingState(wasFollowing); Alert.alert('Follow nahi hua', res.message || 'User nahi mila'); }
      } else {
        // ✅ Dusre ki profile dekh rahe ho to uske Followers bhi turant badhao
        setLiveFollowersBase(prev => willFollow ? prev + 1 : Math.max(0, prev - 1));
        setTimeout(() => { syncLiveCounts(); }, 400);
      }
    } catch(e) { setIsFollowingState(wasFollowing); }
    setFollowTick(t => t + 1);
    setTimeout(() => setBusyFollow(false), 400);
  }, [isOtherProfile, busyFollow, profileUser, profileName, profileAvatar, profileBio, syncLiveCounts, isFollowingState, myUsername]);

  const shareProfile = useCallback(async () => { try { await Share.share({ message: `Check my profile - ${profileUser} https://nexo.app/${(profileUser || '').replace('@','')}` }); } catch (e) { } }, [profileUser]);
  const openComments = useCallback((post) => { const pName = getPostName(post, profileName); const pHandle = getPostHandle(post, profileUser); navigation.navigate('PostComments', { postId: post.id, postTitle: post.title, postType: post.type, postVideo: post.video, postImage: post.image, toUsername: pHandle, toName: pName, fromUsername: CURRENT_USER.handle, fromName: CURRENT_USER.name, post: { ...post, name: pName, handle: pHandle } }); }, [navigation, profileUser, profileName, CURRENT_USER]);
  const handleSave = useCallback((post, e) => { e?.stopPropagation?.(); const pName = getPostName(post, profileName); const pHandle = getPostHandle(post, profileUser); toggleSave({ ...post, name: pName, handle: pHandle }); }, [profileName, profileUser]);
  const toggleLike = useCallback(async (id) => {
    if (busyLikeId === id) return; setBusyLikeId(id);
    const post = posts.find(p => p.id === id); const willLike = post ? !post.liked : false;
    setPosts(prev => prev.map(p => p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? Math.max(0, (p.likes||0) - 1) : (p.likes||0) + 1 } : p));
    setSelectedPost(prev => prev && prev.id === id ? { ...prev, liked: !prev.liked, likes: prev.liked ? Math.max(0, (prev.likes||0) - 1) : (prev.likes||0) + 1 } : prev);
    try { if (post && post.id && !String(post.id).startsWith('post_')) { const res = await likePost(post.id, CURRENT_USER.handle, willLike); const newLikes = Number(res?.likes ?? res?.likeCount ?? res?.post?.likes); if (!isNaN(newLikes)) { setPosts(prev => prev.map(p => p.id === id ? { ...p, likes: newLikes, liked: res?.liked ?? willLike } : p)); setSelectedPost(prev => prev && prev.id === id ? { ...prev, likes: newLikes, liked: res?.liked ?? willLike } : prev); } } } catch {}
    if (willLike && post && isOtherProfile && profileUser !== CURRENT_USER.handle) { try { await notifyLiked({ fromName: CURRENT_USER.name, fromUsername: CURRENT_USER.handle, toUsername: profileUser, toName: profileName, postId: post.id, postTitle: post.title, postType: post.type, postVideo: post.video, postImage: post.image, from: 'Profile' }); } catch {} }
    setTimeout(() => setBusyLikeId(null), 300);
  }, [busyLikeId, posts, isOtherProfile, profileUser, profileName, CURRENT_USER]);
  const handleDoubleTap = useCallback((post) => { const now = Date.now(); if (now - lastTap.current < 300) { if (!post.liked) toggleLike(post.id); setShowBigHeart(true); Animated.sequence([Animated.spring(heartScale, { toValue: 1, useNativeDriver: true, speed: 20 }), Animated.delay(500), Animated.timing(heartScale, { toValue: 0, duration: 180, useNativeDriver: true })]).start(() => setShowBigHeart(false)); } lastTap.current = now; }, [toggleLike, heartScale]);
  const getIcon = (type) => { if (type === 'media') return 'images-outline'; if (type === 'short') return 'play-circle'; if (type === 'long') return 'videocam-outline'; if (type === 'article') return 'document-text-outline'; return 'image-outline'; };
  const openPost = useCallback((item) => {
    if (item.type === 'short') {
      const shortOnly = posts.filter(p => p.type === 'short').map(p => ({ ...p, name: getPostName(p, profileName), fullName: getPostName(p, profileName), displayName: getPostName(p, profileName), ownerName: getPostName(p, profileName), username: getPostHandle(p, profileUser), handle: getPostHandle(p, profileUser), avatar: profileAvatar || p.avatar || null, photo: profileAvatar || p.avatar || null }));
      navigation.navigate('Shorts', { posts: shortOnly, index: shortOnly.findIndex(p => p.id === item.id), username: getPostHandle(item, profileUser), name: getPostName(item, profileName), fullName: getPostName(item, profileName), avatar: profileAvatar });
    } else if (item.type === 'long') { navigation.navigate('VideoDetail', { post: { ...item, name: getPostName(item, profileName), handle: getPostHandle(item, profileUser) }, from: 'Profile' }); }
    else { if (filter === 'all') setFilter(item.type); else setSelectedPost(item); }
  }, [posts, navigation, profileUser, profileAvatar, filter, profileName]);
  const renderMediaGallery = (post) => { const imgs = post.images || []; if (imgs.length === 0) return null; const ratio = getCropRatio(post.crop); if (imgs.length === 1) return (<Pressable onPress={() => handleDoubleTap(post)}><Image source={{ uri: imgs[0] }} style={{ width: '100%', aspectRatio: ratio, borderRadius: 16 }} resizeMode="cover" /></Pressable>); return (<View style={{ flexDirection: 'row', gap: 8 }}>{imgs.map((img, i) => (<Pressable key={i} style={{ flex: 1 }} onPress={(e) => { e.stopPropagation(); setFullImage({ images: imgs, index: i }); }} hitSlop={4}><Image source={{ uri: img }} style={{ width: '100%', aspectRatio: ratio, borderRadius: 16 }} resizeMode="cover" /></Pressable>))}</View>); };
  const renderInlinePost = (item) => { const pName = getPostName(item, profileName); const pHandle = getPostHandle(item, profileUser); return (<View style={[styles.inlineCard, { backgroundColor: DS.card }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={styles.detailAvatar}>{profileAvatar ? <Image source={{ uri: profileAvatar }} style={{ width: 40, height: 40, borderRadius: 20 }} /> : <Ionicons name="person" size={22} color="#888" />}</View><View style={{ flex: 1 }}><Text style={[styles.name, { color: DS.text }]}>{pName}</Text><Text style={[styles.username, { color: DS.sub }]}>{pHandle} • {item.time}</Text></View><View style={[styles.badge, { position: 'relative', top: 0, left: 0 }]}><Text style={styles.badgeText}>{(item.type || 'short').toUpperCase()}</Text></View></View>{item.type !== 'poll' ? <Text style={{ color: DS.text, fontSize: 16, fontWeight: '800', marginTop: 10 }}>{item.title}</Text> : null}{item.location ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}><Ionicons name="location" size={12} color={PURPLE_D} /><Text style={{ color: PURPLE_D, fontSize: 12, fontWeight: '700' }}>{item.location}</Text></View> : null}{item.type === 'article' ? <ArticleTopText item={item} DS={DS} /> : null}{item.type === 'article' ? null : <Text style={{ color: DS.sub, fontSize: 13, lineHeight: 19, marginTop: 6 }}>{item.desc}</Text>}{item.type === 'media' ? <View style={{ marginTop: 12 }}>{renderMediaGallery(item)}</View> : null}{item.type === 'article' ? (<View style={{ marginTop: 12 }}>{item.image ? <Image source={{ uri: item.image }} style={{ width: '100%', height: 180, borderRadius: 16 }} resizeMode="cover" /> : null}</View>) : null}<View style={{ flexDirection: 'row', gap: 24, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: DS.border }}><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={(e) => { e.stopPropagation(); toggleLike(item.id); }} hitSlop={8}><Ionicons name={item.liked ? 'heart' : 'heart-outline'} size={24} color={item.liked ? PURPLE_D : DS.text} /><Text style={{ color: DS.text, fontWeight: '700' }}>{item.likes}</Text></Pressable><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} onPress={(e) => { e.stopPropagation(); openComments(item); }} hitSlop={8}><Ionicons name="chatbubble-outline" size={22} color={DS.text} /><Text style={{ color: DS.text }}>{getCommentCount(item.id)} Comment</Text></Pressable><Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} onPress={(e) => handleSave(item, e)} hitSlop={8}><Ionicons name={isSaved(item.id) ? 'bookmark' : 'bookmark-outline'} size={22} color={isSaved(item.id) ? PURPLE_D : DS.text} /><Text style={{ color: isSaved(item.id) ? PURPLE_D : DS.text, fontSize: 12, fontWeight: '700' }}>{isSaved(item.id) ? 'Saved' : 'Save'}</Text></Pressable><Pressable style={{ marginLeft: 'auto' }} onPress={shareProfile} hitSlop={8}><Ionicons name="share-outline" size={22} color={DS.text} /></Pressable></View></View>); };
  const renderPost = ({ item }) => { const safeType = item.type || 'short'; const dur = item.duration ? fmtDuration(item.duration) : null; const cardH = safeType === 'media' ? CARD_W / getCropRatio(item.crop) : (item.h || 220); return (<Pressable style={[styles.postCard, { width: CARD_W, height: cardH }]} onPress={() => openPost(item)}><View style={[styles.thumb]}>{item.image ? <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}<View style={styles.darkOverlay} /><Ionicons name={getIcon(safeType)} size={28} color="#fff" style={{ marginBottom: 4 }} /><Text style={styles.postTitleInCard} numberOfLines={2}>{item.title}</Text><Text style={styles.subText} numberOfLines={1}>{item.sub}</Text><View style={styles.badge}><Text style={styles.badgeText}>{safeType.toUpperCase()}</Text></View>{dur ? <View style={styles.duration}><Ionicons name="play" size={10} color="#fff" /><Text style={styles.durationText}>{dur}</Text></View> : null}<View style={styles.likeRow}><Ionicons name="heart" size={13} color={PURPLE_D} /><Text style={styles.likeText}>{item.likes}</Text><Text style={styles.timeText}> • {item.time}</Text></View></View></Pressable>); };
  const showInline = filter === 'media' || filter === 'article' || filter === 'all';
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }} keyboardShouldPersistTaps="handled" removeClippedSubviews>
        <View style={styles.header}><Pressable onPress={() => navigation.goBack()} hitSlop={10}><Ionicons name="arrow-back" size={24} color={DS.text} /></Pressable><Text style={[styles.headerName, { color: DS.text }]} numberOfLines={1}>{profileName}</Text><View style={{ flexDirection: 'row', gap: 12 }}><Pressable onPress={shareProfile} hitSlop={10}><Ionicons name="share-outline" size={22} color={DS.text} /></Pressable><Pressable onPress={() => navigation.navigate('ProfileSettings')} hitSlop={10}><Ionicons name="settings-outline" size={22} color={DS.text} /></Pressable></View></View>
        <View style={[styles.profileCard, { backgroundColor: DS.card, borderColor: DS.border }]}>
          <View style={styles.coverInBox}>{profileCover ? <Image source={{ uri: profileCover }} style={styles.coverInBoxImg} /> : <View style={[styles.coverInBoxEmpty, { backgroundColor: DS.card2 }]}><Text style={{ color: DS.sub, fontSize: 12, fontWeight: '700' }}>No Cover</Text></View>}</View>
          <View style={styles.topProfile}><View style={styles.avatarWrap}>{profileAvatar ? <Image source={{ uri: profileAvatar }} style={styles.avatar} /> : <View style={[styles.avatar, { backgroundColor: DS.card2 }]}><Ionicons name="person" size={32} color="#888" /></View>}<View style={styles.liveDot}><Text style={styles.liveText}>LIVE</Text></View></View><View style={{ flex: 1, marginLeft: 12, minWidth: 0 }}><View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}><Text style={[styles.name, { color: DS.text, flexShrink: 1 }]} numberOfLines={2}>{profileName}</Text>{showVerifiedTick && (<MaterialIcons name="verified" size={18} color="#1D9BF0" style={{ marginLeft: 5, flexShrink: 0 }} />)}</View>{!showVerifiedTick && (<Text style={{ color: DS.sub, fontSize: 11, marginTop: 2, fontWeight: '600' }}>• Not Monetized</Text>)}<Text style={[styles.username, { color: DS.sub }]} numberOfLines={1}>{profileUser} • Creator</Text></View></View>
          <Text style={[styles.bio, { color: DS.text, marginTop: 10 }]}>{profileBio}</Text>
          <View style={styles.locationRow}><Ionicons name="location-outline" size={15} color="#888" /><Text style={[styles.locationText, { color: DS.sub }]}>{profileLocation}</Text><Text style={styles.dot}>•</Text><Ionicons name="link-outline" size={15} color={PURPLE_D} /><Text style={styles.linkText}>{profileLink}</Text></View>
          <View style={styles.countsRow}><View style={styles.countBox}><Text style={[styles.countNum, { color: DS.text }]}>{posts.length}</Text><Text style={[styles.countLabel, { color: DS.sub }]}>Posts</Text></View><View style={[styles.divider, { backgroundColor: DS.border }]} /><Pressable style={styles.countBox} onPress={openFollowersScreen} hitSlop={6}><Text style={[styles.countNum, { color: DS.text }]}>{followers >= 1000 ? (followers / 1000).toFixed(1) + 'K' : followers}</Text><Text style={[styles.countLabel, { color: DS.sub }]}>Followers</Text></Pressable><View style={[styles.divider, { backgroundColor: DS.border }]} /><Pressable style={styles.countBox} onPress={openFollowingScreen} hitSlop={6}><Text style={[styles.countNum, { color: DS.text }]}>{following >= 1000 ? (following / 1000).toFixed(1) + 'K' : following}</Text><Text style={[styles.countLabel, { color: DS.sub }]}>Following</Text></Pressable></View>
          {isMyProfile ? (<View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Pressable style={[styles.editBtn, { backgroundColor: PURPLE_D }]} onPress={() => navigation.navigate('EditProfile', { profile: profileData, currentProfile: profileData })} hitSlop={6}><Text style={styles.editText}>Edit Profile</Text></Pressable><Pressable style={[styles.shareBtn, { backgroundColor: DS.card2 }]} onPress={shareProfile} hitSlop={6}><Ionicons name="share-outline" size={18} color={DS.text} /></Pressable></View>) : (<View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Pressable style={[styles.editBtn, { backgroundColor: isFollowing ? DS.card2 : PURPLE_D, opacity: busyFollow ? 0.6 : 1 }]} onPress={toggleFollow} disabled={busyFollow} hitSlop={6}><Text style={[styles.editText, { color: isFollowing ? DS.text : '#fff' }]}>{isFollowing ? 'Following' : '+ Follow'}</Text></Pressable><Pressable style={styles.shareBtn} onPress={() => navigation.navigate('ChatDetail', { name: profileName })} hitSlop={6}><Text style={styles.editText}>Message</Text></Pressable></View>)}
          {/* ✅ DEBUG LINE HATA DI - Meri Following... wali line ab nahi dikhegi */}
          <View style={[styles.cardDivider, { backgroundColor: DS.border }]} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={[styles.cardSectionTitle, { color: DS.text }]}>Interests</Text><Pressable onPress={openInterestModal} hitSlop={8}><Text style={{ color: PURPLE_D, fontSize: 12, fontWeight: '800' }}>Edit</Text></Pressable></View>
          <View style={styles.chipsWrap}>{profileInterests.length > 0 ? profileInterests.map((it) => (<Pressable key={it} onPress={openInterestModal} hitSlop={4} style={[styles.chip, { backgroundColor: PURPLE_D, flexDirection: 'row', alignItems: 'center', gap: 4 }]}><Text style={styles.chipText}>{it}</Text><Ionicons name="close" size={12} color="#fff" /></Pressable>)) : (<Pressable onPress={openInterestModal} hitSlop={6}><Text style={{ color: DS.sub, fontSize: 12 }}>+ Add interests</Text></Pressable>)}</View>
          <Text style={[styles.cardSectionTitle, { color: DS.text, marginTop: 14 }]}>Links & Social</Text>
          {socialLinks.length === 0 ? (<Pressable onPress={() => navigation.navigate('EditProfile', { profile: profileData })} hitSlop={6}><Text style={{ color: DS.sub, fontSize: 12 }}>+ Add links - Link chunne wale page se add karo</Text></Pressable>) : (<View style={styles.linksRowFixed}>{socialLinks.map((l) => (<Pressable key={l.id} onPress={() => { setCopiedTick(false); setSelectedLink(l); }} onLongPress={() => copyLink(l.val)} hitSlop={4} style={styles.linkPillFixed}><Ionicons name={l.icon} size={14} color={l.color} /><Text style={styles.linkTextFixed} numberOfLines={1} ellipsizeMode="tail">{l.val}</Text><Ionicons name="copy-outline" size={12} color={DS.sub} /></Pressable>))}</View>)}
          <Text style={{ color: DS.sub, fontSize: 10, marginTop: 2 }}>Tap = Full Link • Long Press = Copy</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">{VIBES.map((h) => { const active = selectedVibe === h; return (<Pressable key={h} onPress={() => { setSelectedVibe(h); setFilter('all'); }} hitSlop={6} style={[styles.pill, { backgroundColor: active ? PURPLE_D : DS.card, borderColor: active ? PURPLE_D : DS.border }]}><Ionicons name="play-circle-outline" size={16} color={active ? '#fff' : PURPLE_D} /><Text style={[styles.pillText, { color: active ? '#fff' : DS.text }]}>{h}</Text></Pressable>); })}<Pressable style={[styles.pill, { backgroundColor: PURPLE_D, borderColor: PURPLE_D }]} onPress={openInterestModal} hitSlop={6}><Ionicons name="add" size={16} color="#fff" /><Text style={[styles.pillText, { color: '#fff' }]}>+ New</Text></Pressable></ScrollView>
        <Text style={{ color: DS.sub, fontSize: 11, marginLeft: 16, marginTop: -6 }}>Selected: {selectedVibe} • {vibeFiltered.length} Posts • Tap + New for Interest</Text>
        <Text style={[styles.exploreTitle, { color: DS.text }]}>Explore Posts <Text style={[styles.exploreSub, { color: DS.sub }]}>• {posts.length} Posts • 5 Types</Text></Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">{FILTERS.map(f => (<Pressable key={f.key} style={[styles.filterBtn, { backgroundColor: DS.card, borderColor: DS.border }, filter === f.key && { backgroundColor: PURPLE_D }]} onPress={() => onFilterPress(f.key)} hitSlop={6}><Text style={[styles.filterText, { color: DS.sub }, filter === f.key && styles.filterTextActive]}>{f.label} ({f.count})</Text></Pressable>))}</ScrollView>
        {posts.length === 0 ? (
          <View style={{ alignItems: 'center', padding: 32 }}>
            <Text style={{ color: DS.text, fontSize: 16, fontWeight: '800' }}>{loadingPosts ? 'Posts load ho rahe hain...' : 'Abhi koi post nahi hai'}</Text>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 6 }}>Upload karo, yahin dikhega</Text>
            <Pressable onPress={() => navigation.navigate('NewPost')} style={{ backgroundColor: PURPLE_D, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, marginTop: 14 }}><Text style={{ color: '#fff', fontWeight: '800' }}>+ Add New Post</Text></Pressable>
          </View>
        ) : showInline ? (<View style={{ paddingHorizontal: 16, gap: 16 }}>{filter === 'all' ? (<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{filtered.filter(p => p.type === 'short' || p.type === 'long').map(item => <View key={item.id}>{renderPost({ item })}</View>)}</View>) : null}{filtered.filter(p => p.type === 'media' || p.type === 'article').map(item => <View key={item.id}>{renderInlinePost(item)}</View>)}</View>) : (<View><View style={styles.grid}><Pressable style={[styles.addCard, { width: CARD_W, height: 170, backgroundColor: DS.card, borderColor: DS.border }]} onPress={() => navigation.navigate('NewPost')} hitSlop={6}><View style={styles.addCircle}><Ionicons name="add" size={28} color="#fff" /></View><Text style={[styles.addTitle, { color: DS.text }]}>Add New Post</Text><Text style={[styles.addSub, { color: DS.sub }]}>Media / Short / Long / Article</Text></Pressable>{filtered.map(item => <View key={item.id}>{renderPost({ item })}</View>)}</View></View>)}
      </ScrollView>
      <Modal visible={showInterestModal} transparent animationType="slide" onRequestClose={() => setShowInterestModal(false)}><Pressable style={styles.modalBg} onPress={() => setShowInterestModal(false)}><Pressable onPress={(e) => e.stopPropagation()} style={[styles.detailBox, { backgroundColor: DS.card, paddingBottom: 24 }]}><View style={styles.handle} /><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: DS.text, fontSize: 18, fontWeight: '800' }}>Interests - Add / Remove</Text><Pressable onPress={() => setShowInterestModal(false)} hitSlop={10}><Ionicons name="close" size={22} color={DS.text} /></Pressable></View><Text style={{ color: DS.sub, fontSize: 12, marginTop: 4 }}>Pehle se fix hai - Cross dabake hatao, naya likhke jodo</Text><Text style={{ color: DS.text, fontSize: 13, fontWeight: '800', marginTop: 14 }}>Tumhare Interests ({myInterests.length}) - Tap Cross to Remove</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{myInterests.length === 0 ? <Text style={{ color: DS.sub, fontSize: 12 }}>Koi Interest nahi hai, neeche se jodo</Text> : myInterests.map(it => (<View key={it} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: PURPLE_D, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 }}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>{it}</Text><Pressable onPress={() => removeInterest(it)} hitSlop={8}><Ionicons name="close-circle" size={18} color="#fff" /></Pressable></View>))}</View><Text style={{ color: DS.text, fontSize: 13, fontWeight: '800', marginTop: 14 }}>Naya Interest Likho</Text><View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}><TextInput value={newInterestText} onChangeText={setNewInterestText} placeholder="Ex: Gaming, Food, Study..." placeholderTextColor={DS.sub} style={{ flex: 1, backgroundColor: DS.card2, borderWidth: 1, borderColor: DS.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, color: DS.text }} onSubmitEditing={() => addInterest()} /><Pressable onPress={() => addInterest()} hitSlop={6} style={{ backgroundColor: PURPLE_D, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 4 }}><Ionicons name="add" size={18} color="#fff" /><Text style={{ color: '#fff', fontWeight: '800' }}>Add</Text></Pressable></View><Text style={{ color: DS.text, fontSize: 13, fontWeight: '800', marginTop: 14 }}>Suggest - Tap karke Jodo / Hatao</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{SUGGEST_INTERESTS.map(s => { const isOn = myInterests.includes(s); return (<Pressable key={s} onPress={() => toggleSuggestInterest(s)} hitSlop={4} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: isOn ? PURPLE_D : DS.card2, borderWidth: 1, borderColor: isOn ? PURPLE_D : DS.border, flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={{ color: isOn ? '#fff' : DS.text, fontWeight: '700', fontSize: 12 }}>{s}</Text>{isOn ? <Ionicons name="checkmark" size={12} color="#fff" /> : <Ionicons name="add" size={12} color={DS.sub} />}</Pressable>); })}</View><Pressable onPress={saveInterests} hitSlop={6} style={{ backgroundColor: PURPLE_D, borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 16 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Done - {myInterests.length} Interests Save</Text></Pressable></Pressable></Pressable></Modal>
      <Modal visible={!!selectedLink} transparent animationType="slide" onRequestClose={() => setSelectedLink(null)}><Pressable style={styles.modalBg} onPress={() => setSelectedLink(null)}><Pressable onPress={(e) => e.stopPropagation()} style={[styles.detailBox, { backgroundColor: DS.card, paddingBottom: 24 }]}><View style={styles.handle} /><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: selectedLink?.color || PURPLE_D, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={selectedLink?.icon || 'globe-outline'} size={20} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: DS.text, fontSize: 16, fontWeight: '800' }}>{selectedLink?.label}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>Tap to Copy • Ye link permanent nahi hai</Text></View><Pressable onPress={() => setSelectedLink(null)} hitSlop={10}><Ionicons name="close" size={22} color={DS.text} /></Pressable></View><View style={{ backgroundColor: DS.card2, borderRadius: 12, padding: 14, marginTop: 14, borderWidth: 1, borderColor: DS.border }}><Text style={{ color: DS.text, fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{selectedLink?.val}</Text></View><View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Pressable style={{ flex: 1, backgroundColor: PURPLE_D, borderRadius: 12, paddingVertical: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }} onPress={() => copyLink(selectedLink?.val)} hitSlop={6}><Ionicons name={copiedTick ? 'checkmark' : 'copy'} size={18} color="#fff" /><Text style={{ color: '#fff', fontWeight: '800' }}>{copiedTick ? 'Copied!' : 'Copy Link'}</Text></Pressable><Pressable style={{ flex: 1, backgroundColor: DS.card2, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }} onPress={() => { setSelectedLink(null); navigation.navigate('EditProfile', { profile: profileData }); }} hitSlop={6}><Text style={{ color: DS.text, fontWeight: '800' }}>Change Link</Text></Pressable></View></Pressable></Pressable></Modal>
      <Modal visible={!!selectedPost} transparent animationType="slide" onRequestClose={() => setSelectedPost(null)}><Pressable style={styles.modalBg} onPress={() => setSelectedPost(null)}><SafeAreaView style={{ width: '100%' }} edges={['bottom']}><Pressable onPress={(e) => e.stopPropagation()}><ScrollView style={[styles.detailBox, { backgroundColor: DS.card }]} contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled"><View style={styles.handle} /><Text style={{ color: DS.text, fontSize: 17, fontWeight: '800' }}>{selectedPost?.title}</Text><Text style={{ color: DS.sub, marginTop: 8 }}>{selectedPost?.desc}</Text><Pressable style={{ marginTop: 16 }} onPress={() => setSelectedPost(null)} hitSlop={8}><Text style={{ color: PURPLE_D, fontWeight: '800' }}>Close</Text></Pressable></ScrollView></Pressable></SafeAreaView></Pressable></Modal>
      <Modal visible={!!fullImage} transparent animationType="fade" onRequestClose={() => setFullImage(null)}><SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}><View style={{ flex: 1, justifyContent: 'center' }}><Pressable style={{ position: 'absolute', top: 10, right: 20, zIndex: 10 }} onPress={() => setFullImage(null)} hitSlop={10}><Ionicons name="close" size={30} color="#fff" /></Pressable>{fullImage ? (<FlatList data={fullImage.images} horizontal pagingEnabled initialScrollIndex={fullImage.index} showsHorizontalScrollIndicator={false} keyExtractor={(u, i) => i.toString()} renderItem={({ item: img }) => (<View style={{ width, height: 500, justifyContent: 'center' }}><Image source={{ uri: img }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /></View>)} />) : null}</View></SafeAreaView></Modal>
    </SafeAreaView>
  );
}
export const makeStyles = (isDark, PURPLE) => {
  const DS = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', line: isDark ? '#333333' : '#E5E5EA' };
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: DS.bg }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 }, headerName: { color: DS.text, fontSize: 19, fontWeight: '800', flex: 1, textAlign: 'center' },
    profileCard: { backgroundColor: DS.card, marginHorizontal: 16, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: DS.border },
    coverInBox: { width: '100%', height: 100, borderRadius: 14, backgroundColor: DS.card2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    coverInBoxImg: { width: '100%', height: '100%' }, coverInBoxEmpty: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
    topProfile: { flexDirection: 'row', alignItems: 'center', marginTop: -22 }, avatarWrap: { position: 'relative' }, avatar: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#D9D9D9', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: PURPLE }, liveDot: { position: 'absolute', bottom: -6, alignSelf: 'center', backgroundColor: '#FF3B30', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }, liveText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
    name: { color: DS.text, fontSize: 20, fontWeight: '800' }, username: { color: DS.sub, fontSize: 13, marginTop: 2 }, bio: { color: DS.text, fontSize: 13, lineHeight: 18 },
    locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 5, flexWrap: 'wrap' }, locationText: { color: DS.sub, fontSize: 12 }, dot: { color: DS.sub, marginHorizontal: 2 }, linkText: { color: PURPLE, fontSize: 12, fontWeight: '700', flexShrink: 1 },
    countsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, backgroundColor: DS.card2, borderRadius: 14, paddingVertical: 10 }, countBox: { flex: 1, alignItems: 'center' }, countNum: { color: DS.text, fontSize: 17, fontWeight: '800' }, countLabel: { color: DS.sub, fontSize: 11, marginTop: 2 }, divider: { width: 1, height: 30, backgroundColor: DS.line },
    editBtn: { flex: 1, backgroundColor: PURPLE, borderRadius: 12, paddingVertical: 11, alignItems: 'center' }, shareBtn: { backgroundColor: DS.card2, borderRadius: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, editText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
    cardDivider: { height: 1, backgroundColor: DS.card2, marginTop: 16, marginBottom: 12 },
    cardSectionTitle: { color: DS.text, fontSize: 14, fontWeight: '800', marginTop: 14, marginBottom: 8 }, chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, chip: { backgroundColor: PURPLE, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 }, chipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
    linksRowFixed: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 },
    linkPillFixed: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '48.5%', backgroundColor: DS.card2, borderWidth: 1, borderColor: DS.border, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 20, marginBottom: 8, overflow: 'hidden' },
    linkTextFixed: { color: DS.text, fontSize: 12, fontWeight: '600', flex: 1, flexShrink: 1 },
    pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: DS.line, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9, marginRight: 8, backgroundColor: DS.card }, pillText: { color: DS.text, fontSize: 13, fontWeight: '600' },
    exploreTitle: { color: DS.text, fontSize: 17, fontWeight: '800', paddingHorizontal: 16, marginBottom: 10 }, exploreSub: { color: DS.sub, fontSize: 13, fontWeight: '400' }, filterBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: DS.card2, marginRight: 8 }, filterText: { color: DS.sub, fontWeight: '700', fontSize: 13 }, filterTextActive: { color: '#FFFFFF' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 12 }, postCard: { borderRadius: 16, overflow: 'hidden', marginBottom: 2 }, addCard: { borderRadius: 16, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', padding: 10 }, addCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }, addTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', marginTop: 8, textAlign: 'center' }, addSub: { color: '#E9D5FF', fontSize: 10, textAlign: 'center', marginTop: 4, lineHeight: 14 },
    thumb: { flex: 1, borderRadius: 16, padding: 10, justifyContent: 'flex-end', overflow: 'hidden' }, darkOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' }, postTitleInCard: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 6, lineHeight: 18 }, subText: { color: '#DDDDDD', fontSize: 11, marginTop: 2 },
    badge: { position: 'absolute', top: 8, left: 8, backgroundColor: '#000000', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 }, badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' }, duration: { position: 'absolute', top: 8, right: 8, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 }, durationText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
    likeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 }, likeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginLeft: 4 }, timeText: { color: '#DDDDDD', fontSize: 11 },
    modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', paddingTop: 40 }, detailBox: { backgroundColor: DS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 8, maxHeight: '92%', minHeight: '60%' }, detailAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: DS.line, alignItems: 'center', justifyContent: 'center' }, handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#444444', alignSelf: 'center', marginBottom: 14 },
    inlineCard: { backgroundColor: DS.card, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: DS.border },
  });
};