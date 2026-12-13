// ShortsScreen.js - FINAL FIXED - Views + Like + Comment + Save + Share - Backend ke saath 100% sync
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, Dimensions, Image, StatusBar, Modal, Switch, TextInput, Alert, Animated, PanResponder, KeyboardAvoidingView, Platform, Linking, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from 'expo-audio';
import { useFocusEffect } from '@react-navigation/native';
import { useAds, isVoxoCompany } from '../../context/AdsContext';
import { useTheme } from '../../context/ThemeContext';
import { getShareCount, subscribeSend } from '../../SendStore';
import { notifyLiked, notifyFollowed, notifyCommented } from '../../NotificationStore';
import { toggleFollowUser, isFollowingUser, subscribeFollowing, loadFollowingFromPhone } from '../../FollowingStore';
import { getProfile } from '../../ProfileStore';
import { API_URL, getDeviceId } from '../../api';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ✅ FIX 1 - BASE_URL - API_URL me pehle se /api hai to dobara /api mat jodo - /api/api wala kaand khatam
const BASE_URL = String(API_URL || '').replace(/\/api\/?$/, '');
const API = BASE_URL + '/api';
const clean = (h) => String(h || '').trim().toLowerCase().replace(/^@/, '');

const getCurrentUserSync = () => {
  try {
    const p = getProfile?.();
    const handle = String(p?.username || p?.handle || '').replace('@','').trim();
    const name = String(p?.name || p?.fullName || '').trim();
    if (handle) return { name: name || handle, handle: '@' + handle };
  } catch {}
  return { name: 'User', handle: '@user' };
};
const { height, width } = Dimensions.get('window');
const REPORT_REASONS = ['Spam', 'Harassment / Bullying', 'Hate Speech', 'Violence', 'Sexual Content', 'Misinformation', 'Copyright Issue', 'Other'];
const FEEDBACK_TYPES = ['Bug Report', 'Feature Request', 'Video Problem', 'Account Issue', 'Other'];
const fmtViews = (n) => {
  const v = Number(n || 0);
  if (isNaN(v) || v < 0) return '0';
  if (v < 1000) return String(v);
  if (v < 10000) return (v / 1000).toFixed(1).replace('.0','') + 'K';
  if (v < 1000000) return Math.floor(v / 1000) + 'K';
  if (v < 1000000000) return (v / 1000000).toFixed(1).replace('.0','') + 'M';
  return (v / 1000000000).toFixed(1).replace('.0','') + 'B';
};
const viewsNum = (o) => { const v = Number(o?.views ?? o?.viewCount ?? o?.viewsCount ?? o?.totalViews ?? 0); return (!isNaN(v) && v >= 0) ? v : 0; };
const isShortItem = (v) => { if (!v) return false; const t = String(v.type || '').toLowerCase(), p = String(v.postTo || '').toLowerCase(); if (t === 'long' || p === 'long') return false; const d = Number(v.duration ?? v.durationSec ?? 0); if (d > 61) return false; if (['short','shorts','reel','reels'].includes(t) || v.isShort || v.isShortVideo || ['shorts','feed & shorts','feed and shorts'].includes(p)) return true; if (!t && d > 0 && d <= 61) return true; if (!t && !p) return true; return false; };
const getDisplayName = (p) => {
  const n = String(p?.name || p?.fullName || p?.displayName || p?.ownerName || '').trim();
  if (n && n.toLowerCase() !== 'nexo user' && n.toLowerCase() !== 'nexo.user' && n.toLowerCase() !== 'user') return n;
  const u = String(p?.username || p?.handle || '').replace('@','').trim();
  if (u && u.toLowerCase() !== 'nexo.user' && u.toLowerCase() !== 'nexo_user') return u;
  return 'User';
};
const getDisplayHandle = (p, fallback) => {
  const u = String(p?.username || p?.handle || fallback || '').replace('@','').trim();
  if (u && u.toLowerCase() !== 'nexo.user') return '@' + u;
  return fallback || '@user';
};

function VideoPlayer({ item, isActive, isMuted, isScreenFocused, onEnded, onProgress }) {
  if (!isActive) { return <Image source={{ uri: item.cover || item.thumbnail || '' }} style={StyleSheet.absoluteFill} resizeMode="cover" />; }
  return <ActiveVideoPlayer item={item} isActive={isActive} isMuted={isMuted} isScreenFocused={isScreenFocused} onEnded={onEnded} onProgress={onProgress} />;
}
function ActiveVideoPlayer({ item, isActive, isMuted, isScreenFocused, onEnded, onProgress }) {
  const uri = item.video || item.videoUri || item.videoUrl || '';
  const addedSoundUrl = item.selectedSound?.url || item.selectedSound?.uri || item.addedSoundUrl || null;
  const hasAddedSound = !!addedSoundUrl;
  const isOriginalMuted = item.isOriginalMuted || isMuted || hasAddedSound;
  const originalVol = item.originalVol ?? 100;
  const isAddedMuted = item.isAddedMuted || isMuted;
  const addedVol = item.addedVol ?? 100;
  const player = useVideoPlayer(uri || null, (p) => { if (!uri) return; p.loop = false; p.muted = isOriginalMuted; p.volume = isOriginalMuted ? 0 : originalVol / 100; });
  const addedPlayer = useAudioPlayer(addedSoundUrl || null);
  const shouldPlay = isActive && isScreenFocused && !!uri;
  const endedRef = useRef(false);
  useEffect(() => { endedRef.current = false; }, [item.id]);
  useEffect(() => { try { if (!player) return; player.muted = isOriginalMuted; player.volume = isOriginalMuted ? 0 : originalVol / 100; } catch {} }, [isOriginalMuted, originalVol, player, hasAddedSound]);
  useEffect(() => { try { if (!player || !uri) return; if (shouldPlay) player.play(); else player.pause(); } catch {} }, [shouldPlay, player, uri]);
  useEffect(() => { try { if (!addedPlayer) return; addedPlayer.volume = isAddedMuted ? 0 : addedVol / 100; addedPlayer.loop = false; if (shouldPlay && addedSoundUrl) { try { addedPlayer.seekTo(0); } catch { try { addedPlayer.currentTime = 0; } catch {} } addedPlayer.play(); } else addedPlayer.pause(); } catch {} }, [shouldPlay, addedSoundUrl, addedPlayer, isAddedMuted, addedVol]);
  useEffect(() => {
    if (!shouldPlay || !player) return;
    const timer = setInterval(() => {
      try {
        const dur = player.duration || 0; const cur = player.currentTime || 0;
        // ✅ FIX - 50% dekhte hi View ginega - onEnded ka wait nahi karega
        if (onProgress) onProgress(cur, dur);
        if (dur > 0 && cur >= dur - 0.3) {
          if (!endedRef.current) { endedRef.current = true; try { onEnded && onEnded(); } catch {} }
          player.currentTime = 0; player.play();
          if (addedPlayer && addedSoundUrl) { try { addedPlayer.seekTo(0); } catch { try { addedPlayer.currentTime = 0; } catch {} } addedPlayer.play(); }
        }
      } catch {}
    }, 300);
    return () => clearInterval(timer);
  }, [shouldPlay, player, addedPlayer, addedSoundUrl, onEnded, onProgress]);
  useEffect(() => { return () => { try { player?.pause(); } catch {} try { addedPlayer?.pause(); } catch {} }; }, [player, addedPlayer]);
  if (!uri) return <Image source={{ uri: item.cover || item.thumbnail || '' }} style={StyleSheet.absoluteFill} resizeMode="cover" />;
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} allowsFullscreen={false} />;
}
function RealShortsAdCard({ ad, isActive, isScreenFocused, onClose, onShop, accent }) {
  const voxo = isVoxoCompany(ad.company);
  const [liked, setLiked] = useState(false); const [saved, setSaved] = useState(false);
  return (
    <View style={styles.page}>
      {ad.video ? <VideoPlayer item={{ video: ad.video, cover: ad.img }} isActive={isActive} isMuted={false} isScreenFocused={isScreenFocused} /> : <Image source={{ uri: ad.img || '' }} style={StyleSheet.absoluteFill} resizeMode="cover" />}
      <View style={styles.adGradient} />
      <View style={styles.adTopShort}><View style={styles.adSponsoredShort}><Text style={styles.adSponsoredTxt}>Sponsored</Text></View><Pressable onPress={onClose} style={styles.adClose}><Ionicons name="close" size={18} color="white" /></Pressable></View>
      <View style={styles.right}>
        <Pressable style={styles.rItem} onPress={() => setLiked(!liked)}><Ionicons name={liked ? "heart" : "heart-outline"} size={32} color={liked ? accent : "white"} /><Text style={styles.rCount}>{liked ? '1.2K' : '1.1K'}</Text></Pressable>
        <Pressable style={styles.rItem} onPress={() => Alert.alert('Comments', 'Ad pe comments dekhne ke liye Shop pe jao!')}><Ionicons name="chatbubble-ellipses-outline" size={30} color="white" /><Text style={styles.rCount}>234</Text></Pressable>
        <Pressable style={styles.rItem} onPress={onShop}><Ionicons name="paper-plane-outline" size={29} color="white" /><Text style={styles.rCount}>89</Text></Pressable>
        <Pressable style={styles.rItem} onPress={() => setSaved(!saved)}><Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={30} color={saved ? accent : "white"} /><Text style={styles.rCount}>{saved ? 'Saved' : 'Save'}</Text></Pressable>
        <Pressable style={styles.rItem} onPress={onClose}><View style={styles.rMore}><Ionicons name="ellipsis-horizontal" size={18} color="white" /></View></Pressable>
        <View style={styles.gapBetween} />
        <Pressable style={styles.soundBox} onPress={onShop}><Image source={{ uri: ad.img || '' }} style={styles.soundBoxImg} /><View style={styles.soundBoxIcon}><Ionicons name="musical-notes" size={12} color="white" /></View></Pressable>
      </View>
      <View style={styles.bottom}>
        <View style={styles.bRow1}><View style={[styles.bAvatar, { backgroundColor: accent, justifyContent: 'center', alignItems: 'center' }]}><Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>{(ad.company || 'N').charAt(0)}</Text></View><Text style={styles.bUser} numberOfLines={1}>@{String(ad.company || 'nexo').toLowerCase().replace(/\s/g, '')}</Text><View style={[styles.followNew, { backgroundColor: accent }]}><Text style={styles.followNewTxt}>Sponsored</Text></View></View>
        <Text style={styles.bCap} numberOfLines={3}>{ad.title}{'\n'}{ad.desc}</Text>
        <View style={styles.bSoundRow}><Ionicons name="musical-notes-outline" size={16} color="white" /><Text style={styles.bSound} numberOfLines={1}>Original sound - {ad.company}</Text></View>
        <Pressable style={[styles.shopBtnShort, { backgroundColor: accent }]} onPress={onShop}><Text style={styles.shopBtnTxt}>{ad.cta || 'Shop Now'}</Text><Ionicons name="arrow-forward" size={18} color="white" /></Pressable>
        <Text style={styles.adSmallShort}>{voxo ? 'VOXO • FREE • No Charge' : `${ad.city || 'Mumbai'} • ${ad.age || '18-24'} • Sponsored • View pe Rs 0.08`}</Text>
      </View>
    </View>
  );
}
function VoxoAdCard({ onClose, onShop, accent }) {
  const [liked, setLiked] = useState(false); const [saved, setSaved] = useState(false);
  return (
    <View style={styles.page}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center' }]}><Ionicons name="cube-outline" size={80} color="#A855F7" /></View>
      <View style={styles.adGradient} />
      <View style={styles.adTopShort}><View style={styles.adSponsoredShort}><Text style={styles.adSponsoredTxt}>Sponsored</Text></View><Pressable onPress={onClose} style={styles.adClose}><Ionicons name="close" size={18} color="white" /></Pressable></View>
      <View style={styles.right}>
        <Pressable style={styles.rItem} onPress={() => setLiked(!liked)}><Ionicons name={liked ? "heart" : "heart-outline"} size={32} color={liked ? accent : "white"} /><Text style={styles.rCount}>2.4K</Text></Pressable>
        <Pressable style={styles.rItem}><Ionicons name="chatbubble-ellipses-outline" size={30} color="white" /><Text style={styles.rCount}>512</Text></Pressable>
        <Pressable style={styles.rItem} onPress={onShop}><Ionicons name="paper-plane-outline" size={29} color="white" /><Text style={styles.rCount}>189</Text></Pressable>
        <Pressable style={styles.rItem} onPress={() => setSaved(!saved)}><Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={30} color={saved ? accent : "white"} /><Text style={styles.rCount}>{saved ? 'Saved' : 'Save'}</Text></Pressable>
        <Pressable style={styles.rItem} onPress={onClose}><View style={styles.rMore}><Ionicons name="ellipsis-horizontal" size={18} color="white" /></View></Pressable>
        <View style={styles.gapBetween} />
        <Pressable style={styles.soundBox} onPress={onShop}><View style={[styles.soundBoxImg, { backgroundColor: '#A855F7', alignItems: 'center', justifyContent: 'center' }]}><Ionicons name="cube" size={20} color="white" /></View><View style={styles.soundBoxIcon}><Ionicons name="musical-notes" size={12} color="white" /></View></Pressable>
      </View>
      <View style={styles.bottom}>
        <View style={styles.bRow1}><View style={[styles.bAvatar, { backgroundColor: accent, justifyContent: 'center', alignItems: 'center' }]}><Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>V</Text></View><Text style={styles.bUser}>@voxo</Text><View style={[styles.followNew, { backgroundColor: accent }]}><Text style={styles.followNewTxt}>Sponsored</Text></View></View>
        <Text style={styles.bCap} numberOfLines={3}>VOXO AirPods Pro - Ab 40% OFF{'\n'}Noise Cancellation • 36H Battery • Nexo Exclusive</Text>
        <View style={styles.bSoundRow}><Ionicons name="musical-notes-outline" size={16} color="white" /><Text style={styles.bSound}>Original sound - voxo</Text></View>
        <Pressable style={[styles.shopBtnShort, { backgroundColor: accent }]} onPress={onShop}><Text style={styles.shopBtnTxt}>Shop Now - VOXO</Text><Ionicons name="arrow-forward" size={18} color="white" /></Pressable>
        <Text style={styles.adSmallShort}>₹2,999 • ₹4,999 se 40% OFF • voxo.in • Free Delivery</Text>
      </View>
    </View>
  );
}

export default function ShortsScreen({ route, navigation }) {
  const params = route?.params || {};
  const { C: themeC } = useTheme();
  const accent = themeC?.purple ?? '#A855F7';
  // ✅ FIX 2 - Current user har baar fresh lega - Stale @user nahi jayega
  const [currentUser, setCurrentUser] = useState(() => getCurrentUserSync());
  const currentUserRef = useRef(currentUser); currentUserRef.current = currentUser;
  const deviceIdRef = useRef('dev_unknown');
  const initialVideo = params.initialVideo || params.short || null;
  const paramShortsList = params.shortsList || params.shorts || null;
  const paramShortId = String(params.shortId || params.postId || params.short?.id || params.short?._id || '');
  const paramVideoUrl = params.videoUrl || params.videoUri || params.short?.video || params.short?.videoUrl || null;
  const startIdx = params.initialIndex ?? params.startIndex ?? params.index ?? 0;
  const fromProfilePosts = params.posts;
  const fromUsername = params.username || params.user || null;
  const fromName = params.name || params.fullName || null;
  const fromAvatar = params.avatar || null;
  const isFromProfile = !!(fromProfilePosts && fromProfilePosts.length > 0);
  const isFromVideoDetail = !!(paramShortsList || paramShortId || params.from === 'VideoDetail');
  const newUploadedVideo = params.newVideo || params.uploadedVideo || params.newShort || null;
  const { shortsAds, chargeForViews } = useAds();
  const chargedAdIds = useRef(new Set());
  const countedViewsRef = useRef(new Set()); // Is session me kiska View gin liya
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);
  useFocusEffect(useCallback(() => { setIsScreenFocused(true); return () => setIsScreenFocused(false); }, []));

  useEffect(() => { (async () => {
    try { deviceIdRef.current = await getDeviceId(); } catch {}
    const fresh = getCurrentUserSync();
    if (fresh.handle !== '@user') { setCurrentUser(fresh); currentUserRef.current = fresh; return; }
    try { for (const k of ['nexo_user','user','currentUser','nexo_profile']) { const v = await AsyncStorage.getItem(k); if (!v) continue; const u = JSON.parse(v); const uu = u?.user && typeof u.user === 'object' ? u.user : u; if (uu?.username || uu?.handle) { const nu = { name: uu.fullName || uu.name || uu.username, handle: '@' + String(uu.username || uu.handle || '').replace('@','') }; setCurrentUser(nu); currentUserRef.current = nu; break; } } } catch {}
  })(); }, []);

  const goToUserProfile = useCallback((video) => {
    if (!video) return;
    const cleanHandle = String(video.username || video.handle || '@user').replace('@', '');
    const displayName = getDisplayName(video);
    try { navigation.navigate('UserProfile', { userId: video.userId || video.id || cleanHandle, username: getDisplayHandle(video, `@${cleanHandle}`), name: displayName, avatarColor: video.avatarColor || accent, avatarText: (displayName || 'U').charAt(0).toUpperCase(), photo: video.avatar || null, avatarUrl: video.avatar || null, avatar: video.avatar || null, isFollowing: !!video.isFollowing, from: 'Shorts' }); }
    catch (e) { Alert.alert('Profile', video.username || 'User'); }
  }, [navigation, accent]);
  const goToNotifications = useCallback(() => {
    setShowTopMenu(false);
    setTimeout(() => { try { navigation.navigate('HomeNotification'); } catch (e) { try { navigation.navigate('Notifications'); } catch (e2) { Alert.alert('Notifications', 'Notification page ka route naam check karo'); } } }, 300);
  }, [navigation]);

  // ✅ FIX 3 - FINAL View Logic - 50% dekhte hi ginega, Owner bhi ginega, @ hatake + deviceId bhejega
  const countShortView = useCallback(async (item) => {
    const id = String(item?.id || item?._id || '');
    if (!id || countedViewsRef.current.has(id)) return;
    countedViewsRef.current.add(id);
    const myHandle = clean(currentUserRef.current.handle);
    const myDeviceId = deviceIdRef.current || await getDeviceId().catch(() => 'dev_unknown');
    try {
      const res = await fetch(`${API}/posts/${id}/view`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: myHandle, user: myHandle, from: myHandle, deviceId: myDeviceId, device_id: myDeviceId }) });
      const j = await res.json().catch(() => null);
      let nv = viewsNum(j?.post || j?.video || j?.data || j);
      if (!nv && j) nv = viewsNum(j);
      if (nv > 0) {
        await AsyncStorage.setItem(`nexo_views_cache_${id}`, String(nv));
        setVideos(prev => prev.map(v => String(v.id) === id ? { ...v, views: nv, viewCount: nv, viewsCount: nv, totalViews: nv } : v));
        return;
      }
    } catch {}
    // Backend fail hua to local +1 backup
    const fallback = Math.max(viewsNum(item), Number(await AsyncStorage.getItem(`nexo_views_cache_${id}`) || 0)) + 1;
    await AsyncStorage.setItem(`nexo_views_cache_${id}`, String(fallback));
    setVideos(prev => prev.map(v => String(v.id) === id ? { ...v, views: fallback, viewCount: fallback } : v));
  }, []);

  // ✅ FIX - 50% progress pe View bhejo
  const handleVideoProgress = useCallback((item, cur, dur) => {
    if (!dur || dur <= 0) return;
    if (cur >= Math.min(dur * 0.5, 30)) countShortView(item);
  }, [countShortView]);

  const convertProfilePost = (p, i) => {
    const sel = p.selectedSound || (p.addedSoundUrl ? { url: p.addedSoundUrl, title: p.addedSoundTitle || 'Added Sound' } : null);
    const handle = getDisplayHandle(p, fromUsername || fromName || '@user');
    const dName = getDisplayName(p) !== 'User' ? getDisplayName(p) : (String(fromName || '').trim() || getDisplayName(p));
    return { id: p.id || String(i), username: handle, handle, name: dName, fullName: dName, displayName: dName, ownerName: dName, caption: p.title || p.caption || p.desc || '', sound: sel?.title || sel?.name || ('Original sound - ' + (handle || fromUsername || 'user')), likes: p.likes || 0, comments: p.comments || 0, shares: p.shares || 0, sends: p.sends || p.shares || 0, views: viewsNum(p), viewCount: viewsNum(p), isFollowing: false, isLiked: !!p.isLiked, isSaved: !!p.isSaved, video: p.video || p.videoUri || p.videoUrl || '', videoUri: p.video || p.videoUri || p.videoUrl || '', videoUrl: p.video || p.videoUri || p.videoUrl || '', avatar: p.avatar || p.photo || fromAvatar || 'https://i.pravatar.cc/200?img=12', cover: p.image || p.cover || p.thumbnail || '', thumbnail: p.image || p.cover || p.thumbnail || '', selectedSound: sel, addedSoundUrl: p.addedSoundUrl || sel?.url || sel?.uri || null, originalVol: p.originalVol ?? 100, addedVol: p.addedVol ?? 100, isOriginalMuted: p.isOriginalMuted ?? p.originalMuted ?? false, isAddedMuted: p.isAddedMuted ?? false, filter: p.filter || 'normal', effect: p.effect || 'none', texts: p.texts || [], type: 'short', duration: p.duration ?? p.durationSec ?? 0 };
  };
  const convertInitialVideo = (v) => {
    const dName = getDisplayName(v);
    const handle = getDisplayHandle(v, fromUsername || fromName || '@user');
    return { ...v, name: dName, fullName: dName, displayName: dName, ownerName: dName, username: handle, handle, video: v.video || v.videoUri || v.videoUrl || paramVideoUrl || '', videoUri: v.video || v.videoUri || v.videoUrl || paramVideoUrl || '', videoUrl: v.video || v.videoUri || v.videoUrl || paramVideoUrl || '', selectedSound: v.selectedSound || (v.addedSoundUrl ? { url: v.addedSoundUrl, title: v.addedSoundTitle || 'Added Sound' } : null), addedSoundUrl: v.addedSoundUrl || v.selectedSound?.url || v.selectedSound?.uri || null, originalVol: v.originalVol ?? 100, addedVol: v.addedVol ?? 100, isOriginalMuted: v.isOriginalMuted ?? v.originalMuted ?? false, isAddedMuted: v.isAddedMuted ?? false, isSaved: v.isSaved ?? false, sends: v.sends ?? v.shares ?? 0, views: viewsNum(v), viewCount: viewsNum(v), type: 'short' };
  };
  const buildInitialList = () => {
    if (newUploadedVideo) { const uploaded = convertProfilePost({ ...newUploadedVideo, video: newUploadedVideo.videoUri || newUploadedVideo.video, title: newUploadedVideo.caption || newUploadedVideo.title || 'My New Short' }, 0); return [uploaded]; }
    if (paramShortsList && Array.isArray(paramShortsList) && paramShortsList.length > 0) {
      const list = paramShortsList.filter(isShortItem).map((p, i) => convertProfilePost(p, i));
      if (list.length > 0) return list;
    }
    if (isFromProfile) return fromProfilePosts.map(convertProfilePost);
    if (initialVideo) return [convertInitialVideo(initialVideo)];
    return [];
  };
  const [activeTab, setActiveTab] = useState('For You');
  const [videos, setVideos] = useState(buildInitialList);
  const [currentIndex, setCurrentIndex] = useState(() => {
    if (paramShortsList && paramShortId) { const idx = paramShortsList.findIndex(x => String(x.id || x._id) === paramShortId); if (idx >= 0) return idx; }
    if (typeof startIdx === 'number' && startIdx > 0) return startIdx;
    return 0;
  });
  const flatListRef = useRef(null);
  const [showTopMenu, setShowTopMenu] = useState(false);
  const [showVideoMenu, setShowVideoMenu] = useState(false);
  const [showQualityPage, setShowQualityPage] = useState(false);
  const [showSpeedPage, setShowSpeedPage] = useState(false);
  const [quality, setQuality] = useState('Auto');
  const [speed, setSpeed] = useState('1x');
  const [isMuted, setIsMuted] = useState(false);
  const [dataSaver, setDataSaver] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [showComments, setShowComments] = useState(false);
  const [commentTab, setCommentTab] = useState('Top');
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const sheetHeight = useRef(new Animated.Value(height * 0.65)).current;
  const [isFull, setIsFull] = useState(false);
  const [hiddenAdIds, setHiddenAdIds] = useState([]);
  const [notInterestedIds, setNotInterestedIds] = useState([]);
  const [showFeedbackPage, setShowFeedbackPage] = useState(false);
  const [feedbackType, setFeedbackType] = useState('Bug Report');
  const [feedbackText, setFeedbackText] = useState('');
  const [showReportPage, setShowReportPage] = useState(false);
  const [reportReason, setReportReason] = useState('Spam');
  const [reportText, setReportText] = useState('');
  const [showReportSuccess, setShowReportSuccess] = useState(false);
  const [sendCounts, setSendCounts] = useState({});
  const reloadSendCounts = useCallback(async (list) => {
    const arr = list || videos;
    if (!arr?.length) return;
    const map = {};
    for (const v of arr) {
      if (!v?.id) continue;
      try {
        // ✅ Backend shares bhi lo - local SendStore se bada hoga to wahi dikhega
        let backendShares = Number(v.sends || v.shares || 0);
        try { const r = await fetch(`${API}/videos/${v.id}/shares`).catch(() => null); if (r?.ok) { const j = await r.json().catch(() => ({})); const list2 = j.shares || j.sent || []; if (Array.isArray(list2)) backendShares = Math.max(backendShares, list2.length); } } catch {}
        const c = await getShareCount(v.id, backendShares); map[String(v.id)] = Math.max(c, backendShares);
      } catch { map[String(v.id)] = v.sends || v.shares || 0; }
    }
    setSendCounts(prev => ({ ...prev, ...map }));
  }, [videos]);
  useEffect(() => { reloadSendCounts(videos); }, [videos.length]);
  useEffect(() => { const unsub = subscribeSend(() => { reloadSendCounts(); }); return () => { try { unsub && unsub(); } catch {} }; }, [reloadSendCounts]);
  useEffect(() => {
    if (isFromProfile || initialVideo || newUploadedVideo || isFromVideoDetail) return;
    let alive = true;
    const load = async () => {
      try {
        setIsLoadingBackend(true);
        const r = await fetch(`${API}/videos`).catch(()=>null);
        if (r?.ok) {
          const j = await r.json();
          const list = j.videos || j || [];
          const shorts = list.filter(v => isShortItem(v));
          if (alive && shorts.length > 0) {
            const mapped = shorts.map((p, i) => convertProfilePost(p, i));
            // ✅ Backend jeetega - Cache sirf tab jab backend 0 ho
            for (const m of mapped) { try { const c = await AsyncStorage.getItem(`nexo_views_cache_${m.id}`); if (c && (m.views || 0) === 0) { m.views = Number(c); m.viewCount = m.views; } } catch {} }
            setVideos(mapped);
          }
        }
      } catch {} finally { if (alive) setIsLoadingBackend(false); }
    };
    load();
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    loadFollowingFromPhone().then(() => { setVideos(prev => prev.map(v => ({ ...v, isFollowing: isFollowingUser(v.username) }))); }).catch(()=>{});
    const unsub = subscribeFollowing(() => { setVideos(prev => prev.map(v => ({ ...v, isFollowing: isFollowingUser(v.username) }))); });
    return unsub;
  }, []);
  useEffect(() => {
    if (newUploadedVideo) {
      const uploaded = convertProfilePost({ ...newUploadedVideo, video: newUploadedVideo.videoUri || newUploadedVideo.video, title: newUploadedVideo.caption || newUploadedVideo.title || 'My New Short' }, Date.now());
      setVideos(prev => { if (prev.some(v => v.video === uploaded.video && v.caption === uploaded.caption)) return prev; return [uploaded, ...prev]; });
      setCurrentIndex(0);
      setTimeout(() => { try { flatListRef.current?.scrollToOffset({ offset: 0, animated: false }); } catch {} }, 300);
    }
  }, [params.newVideo, params.uploadedVideo, params.newShort]);
  const panResponder = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 12,
    onPanResponderMove: (_, g) => {
      if (g.dy < -30) { Animated.timing(sheetHeight, { toValue: height * 0.92, duration: 200, useNativeDriver: false }).start(); setIsFull(true); }
      else if (g.dy > 90) { if (isFull) { Animated.timing(sheetHeight, { toValue: height * 0.65, duration: 200, useNativeDriver: false }).start(); setIsFull(false); } else { setShowComments(false); sheetHeight.setValue(height * 0.65); } }
    }
  })).current;
  useEffect(() => { if (startIdx > 0 || paramShortId) { const idx = paramShortId && paramShortsList ? paramShortsList.findIndex(x => String(x.id || x._id) === paramShortId) : startIdx; const target = idx >= 0 ? idx : startIdx; if (target > 0) { setTimeout(() => { try { flatListRef.current?.scrollToIndex({ index: target, animated: false }); } catch (e) { } setCurrentIndex(target); }, 300); } } }, []);
  useEffect(() => { if (initialVideo || isFromProfile || newUploadedVideo || isFromVideoDetail) return; setCurrentIndex(0); flatListRef.current?.scrollToOffset({ offset: 0, animated: false }); }, [activeTab]);
  const loadMore = () => { return; };
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
      const item = viewableItems[0].item;
      if (item?.type === 'ad-real' && item?.data?.id && !chargedAdIds.current.has(item.data.id)) { chargedAdIds.current.add(item.data.id); chargeForViews(item.data, 1); }
    }
  }).current;
  const formatCount = (num) => fmtViews(num);
  const getVideoSendCount = (video) => { if (!video) return 0; const fromStore = sendCounts[String(video.id)]; if (typeof fromStore === 'number') return fromStore; return video.sends ?? video.shares ?? 0; };
  // ✅ FIX LIKE - @ hatake + deviceId bhejega, backend wala count hi dikhega
  const toggleLike = async (id) => {
    const video = videos.find(v => v.id === id);
    const willLike = video ? !video.isLiked : false;
    setVideos(p => p.map(v => { if (v.id !== id) return v; const newLiked = !v.isLiked; const currentCount = typeof v.likes === 'number' ? v.likes : 0; const newCount = newLiked ? currentCount + 1 : Math.max(0, currentCount - 1); return { ...v, isLiked: newLiked, likes: newCount }; }));
    if (willLike && video && video.username !== currentUserRef.current.handle) { try { await notifyLiked({ fromName: currentUserRef.current.name, fromUsername: currentUserRef.current.handle, toUsername: video.username, postId: video.id, postTitle: video.caption, postType: 'video', postVideo: video.video, postImage: video.cover, from: 'Shorts' }); } catch {} }
    try {
      const res = await fetch(`${API}/videos/${id}/like`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: clean(currentUserRef.current.handle), from: clean(currentUserRef.current.handle), user: clean(currentUserRef.current.handle), willLike, deviceId: deviceIdRef.current, device_id: deviceIdRef.current }) });
      const j = await res.json().catch(() => ({}));
      const nl = Number(j?.likes ?? j?.likeCount ?? j?.post?.likes);
      if (!isNaN(nl) && nl >= 0) setVideos(prev => prev.map(v => String(v.id) === String(id) ? { ...v, likes: nl, isLiked: j?.liked ?? willLike } : v));
    } catch {}
  };
  // ✅ FIX SAVE - Backend ko bhi batayega
  const toggleSave = async (id) => {
    const video = videos.find(v => String(v.id) === String(id));
    const willSave = video ? !video.isSaved : true;
    setVideos(p => p.map(v => v.id === id ? { ...v, isSaved: !v.isSaved } : v));
    try { await fetch(`${API}/videos/${id}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: clean(currentUserRef.current.handle), user: clean(currentUserRef.current.handle), willSave, deviceId: deviceIdRef.current }) }); } catch {}
  };
  const toggleFollow = async (id) => {
    const video = videos.find(v => v.id === id);
    if (!video) return;
    const willFollow = !video.isFollowing;
    setVideos(p => p.map(v => v.id === id ? { ...v, isFollowing: willFollow } : v));
    try { const result = await toggleFollowUser({ id: video.userId || video.id, name: getDisplayName(video), username: video.username, handle: video.username, avatar: video.avatar, photo: video.avatar, bio: 'Following' }, willFollow); setVideos(p => p.map(v => v.id === id ? { ...v, isFollowing: result } : v)); } catch {}
    if (willFollow && video && video.username !== currentUserRef.current.handle) { try { await notifyFollowed({ fromName: currentUserRef.current.name, fromUsername: currentUserRef.current.handle, toUsername: video.username, from: 'Shorts' }); } catch {} }
  };
  // ✅ FIX COMMENT LIKE - Backend ko bhi bhejega
  const toggleCommentLike = async (id) => {
    setComments(p => p.map(c => c.id === id ? { ...c, isLiked: !c.isLiked, likes: c.isLiked ? c.likes - 1 : c.likes + 1 } : c));
    try { await fetch(`${API}/comments/${id}/like`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: clean(currentUserRef.current.handle), deviceId: deviceIdRef.current }) }); } catch {}
  };
  const handleNotInterested = useCallback(() => {
    const target = selectedVideo; setShowVideoMenu(false); if (!target) return;
    setNotInterestedIds(prev => [...prev, target.id]); setVideos(prev => prev.filter(v => v.id !== target.id));
    setTimeout(() => { try { flatListRef.current?.scrollToOffset({ offset: height * currentIndex, animated: true }); } catch {} }, 100);
    Alert.alert('Not Interested', 'Is tarah ke videos kam dikhayenge.');
  }, [selectedVideo, currentIndex]);
  const handleReportSubmit = () => {
    if (!selectedVideo) { setShowReportPage(false); return; }
    const vidId = selectedVideo.id; setShowReportPage(false); setTimeout(() => setShowReportSuccess(true), 300); setVideos(prev => prev.filter(v => v.id !== vidId)); setReportText('');
    fetch(`${API}/videos/${vidId}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: reportReason, details: reportText, reportedBy: clean(currentUserRef.current.handle) }) }).catch(()=>{});
  };
  const handleFeedbackSubmit = () => { if (!feedbackText.trim()) { Alert.alert('Feedback', 'Kuch likho toh bhai!'); return; } setShowFeedbackPage(false); setFeedbackText(''); Alert.alert('Feedback Sent', 'Thanks bhai! Tera feedback mil gaya. Team jaldi check karegi.'); };
  const openSendScreen = useCallback((video) => {
    if (!video) return;
    const sharedVideo = { kind: 'short', postType: 'short', id: video.id, postId: video.id, title: video.caption || 'Short Video', caption: video.caption || 'Short Video', video: video.video || '', videoUrl: video.video || '', cover: video.cover || '', image: video.cover || '', thumbnail: video.cover || '', views: video.views || video.viewCount || '', username: video.username || '', ownerName: getDisplayName(video), avatar: video.avatar || '' };
    try { navigation.navigate('Send', { postId: video.id, postTitle: video.caption || 'Short Video', postLink: video.video || `https://nexo.app/shorts/${video.id}`, postType: 'video', postVideo: video.video, postCover: video.cover, postOwner: video.username, postOwnerAvatar: video.avatar, from: 'Shorts', sharedVideo: sharedVideo, sharedPost: sharedVideo, sendVideo: sharedVideo }); }
    catch (e) { try { navigation.navigate('ChatDetail', { name: getDisplayName(video), username: video.username, sharedVideo: sharedVideo }); } catch (e2) { Alert.alert('Send', 'Send page ka route naam check karo'); } }
  }, [navigation]);
  // ✅ FIX COMMENTS LOAD - Backend se load hoga, dusre user ko bhi same dikhega
  const loadCommentsForVideo = useCallback(async (videoId) => {
    if (!videoId) return;
    try {
      const r = await fetch(`${API}/posts/${videoId}/comments`).catch(() => null);
      if (r?.ok) {
        const j = await r.json().catch(() => ({}));
        const list = j.comments || (Array.isArray(j) ? j : []);
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map(c => ({ id: String(c.id), name: c.name || c.username || 'User', time: c.time || 'now', text: c.text || '', likes: c.likes || 0, isLiked: false, avatar: c.avatar || 'https://i.pravatar.cc/100?img=12' }));
          setComments(mapped);
          setVideos(prev => prev.map(v => String(v.id) === String(videoId) ? { ...v, comments: mapped.length } : v));
          return;
        }
      }
    } catch {}
  }, []);
  const openCommentsForVideo = useCallback((video) => {
    setSelectedVideo(video);
    sheetHeight.setValue(height * 0.65); setIsFull(false); setShowComments(true);
    setComments([]);
    loadCommentsForVideo(video?.id);
  }, [loadCommentsForVideo]);
  // ✅ FIX POST COMMENT - Backend se count lega
  const postComment = async () => {
    if (!commentText.trim()) return;
    const text = commentText;
    const newC = { id: Date.now().toString(), name: 'You', time: 'now', text: text, likes: 0, isLiked: false, avatar: 'https://i.pravatar.cc/100?img=12' };
    setComments(prev => [newC, ...prev]);
    const targetId = selectedVideo?.id || filteredVideos[currentIndex]?.id;
    const targetVideo = videos.find(v => v.id === targetId) || selectedVideo || filteredVideos[currentIndex];
    if (targetId) { setVideos(prev => prev.map(v => v.id === targetId ? { ...v, comments: (typeof v.comments === 'number' ? v.comments : 0) + 1 } : v)); if (selectedVideo) setSelectedVideo(s => ({ ...s, comments: (typeof s.comments === 'number' ? s.comments : 0) + 1 })); }
    if (targetVideo && targetVideo.username !== currentUserRef.current.handle) { try { await notifyCommented({ fromName: currentUserRef.current.name, fromUsername: currentUserRef.current.handle, toUsername: targetVideo.username, postId: targetVideo.id, postTitle: targetVideo.caption, postType: 'video', postVideo: targetVideo.video, postImage: targetVideo.cover, commentText: text, from: 'Shorts' }); } catch {} }
    setCommentText(''); setReplyTo(null);
    if (targetId) {
      try {
        const res = await fetch(`${API}/posts/${targetId}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, username: clean(currentUserRef.current.handle), from: clean(currentUserRef.current.handle), name: currentUserRef.current.name }) });
        const j = await res.json().catch(() => ({}));
        // Backend se naya count lo
        setTimeout(() => loadCommentsForVideo(targetId), 500);
      } catch {}
    }
  };
  const filteredVideos = isFromProfile ? videos.filter(v => !notInterestedIds.includes(v.id)) : (activeTab === 'Following' ? videos.filter(v => v.isFollowing && !notInterestedIds.includes(v.id)) : videos.filter(v => !notInterestedIds.includes(v.id)));
  const feedList = useMemo(() => {
    const list = []; let adIdx = 0;
    filteredVideos.forEach((v, i) => {
      list.push({ type: 'video', data: v, key: `video-${v.id}-${i}` });
      if ((i + 1) % 9 === 0 && shortsAds.length > 0) { const ad = shortsAds[adIdx % shortsAds.length]; adIdx++; const adKey = `ad-real-${ad.id}-${i}`; if (!hiddenAdIds.includes(adKey)) list.push({ type: 'ad-real', data: ad, key: adKey }); }
      else if ((i + 1) % 9 === 0 && shortsAds.length === 0) { const adId = `ad-voxo-${Math.floor((i + 1) / 9)}`; if (!hiddenAdIds.includes(adId)) list.push({ type: 'ad', data: { id: adId, brand: 'VOXO' }, key: adId }); }
    });
    return list;
  }, [filteredVideos, hiddenAdIds, shortsAds]);
  const getSoundLabel = (item) => { const hasAdded = !!(item.selectedSound?.url || item.selectedSound?.uri || item.addedSoundUrl); if (hasAdded) return `${item.selectedSound?.title || item.selectedSound?.name || 'Added Sound'}`; return item.sound; };
  const hasAddedSound = (item) => !!(item.selectedSound?.url || item.selectedSound?.uri || item.addedSoundUrl);
  const renderItem = ({ item, index }) => {
    const isActive = index === currentIndex;
    if (item.type === 'ad-real') return <RealShortsAdCard ad={item.data} isActive={isActive} isScreenFocused={isScreenFocused} accent={accent} onClose={() => setHiddenAdIds(prev => [...prev, item.key])} onShop={() => Linking.openURL('https://voxo.in').catch(() => Alert.alert(item.data.company || 'Ad', item.data.title || 'Shop Now'))} />;
    if (item.type === 'ad') return <VoxoAdCard accent={accent} onClose={() => setHiddenAdIds(prev => [...prev, item.data.id])} onShop={() => Linking.openURL('https://voxo.in').catch(() => Alert.alert('VOXO', 'voxo.in pe jao - 40% OFF chal raha hai!'))} />;
    const video = item.data;
    return (
      <View style={styles.page}>
        <VideoPlayer item={video} isActive={isActive} isMuted={isMuted} isScreenFocused={isScreenFocused} onEnded={() => countShortView(video)} onProgress={(cur, dur) => handleVideoProgress(video, cur, dur)} />
        <View style={styles.top}><View style={styles.topRow}><Pressable onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="arrow-back" size={22} color="white" /></Pressable>
          {!isFromProfile ? (<View style={styles.tabsCenter}>{['For You', 'Following'].map(tab => (<Pressable key={tab} onPress={() => setActiveTab(tab)} style={styles.tab}><Text style={[styles.tabTxt, activeTab === tab && styles.tabActive]}>{tab}</Text>{activeTab === tab && <View style={[styles.underline, { backgroundColor: accent }]} />}</Pressable>))}</View>) : (<View style={styles.tabsCenter}><Text style={[styles.tabTxt, styles.tabActive]}>{fromUsername || 'Shorts'} • {videos.length} Shorts</Text></View>)}
          <Pressable style={styles.topMore} onPress={() => setShowTopMenu(true)}><Ionicons name="ellipsis-vertical" size={20} color="white" /></Pressable></View></View>
        <View style={styles.right}>
          <Pressable style={styles.rItem} onPress={() => {}}><Ionicons name="eye" size={32} color="white" /><Text style={styles.rCount}>{fmtViews(video.views ?? video.viewCount ?? 0)}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => toggleLike(video.id)}><Ionicons name={video.isLiked ? "heart" : "heart-outline"} size={32} color={video.isLiked ? accent : "white"} /><Text style={[styles.rCount, video.isLiked && { color: accent }]}>{typeof video.likes === 'number' ? formatCount(video.likes) : video.likes}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => openCommentsForVideo(video)}><Ionicons name="chatbubble-ellipses-outline" size={30} color="white" /><Text style={styles.rCount}>{typeof video.comments === 'number' ? formatCount(video.comments) : video.comments}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => openSendScreen(video)}><Ionicons name="paper-plane-outline" size={29} color="white" /><Text style={styles.rCount}>{formatCount(getVideoSendCount(video))}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => toggleSave(video.id)}><Ionicons name={video.isSaved ? "bookmark" : "bookmark-outline"} size={30} color={video.isSaved ? accent : "white"} /><Text style={[styles.rCount, video.isSaved && { color: accent }]}>{video.isSaved ? 'Saved' : 'Save'}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => { setSelectedVideo(video); setShowVideoMenu(true); }}><View style={styles.rMore}><Ionicons name="ellipsis-horizontal" size={18} color="white" /></View></Pressable>
          <View style={styles.gapBetween} />
          <Pressable style={styles.soundBox} onPress={() => Alert.alert('Sound', getSoundLabel(video))}><Image source={{ uri: video.cover }} style={styles.soundBoxImg} /><View style={styles.soundBoxIcon}><Ionicons name="musical-notes" size={12} color="white" /></View></Pressable>
        </View>
        <View style={styles.bottom}><View style={styles.bRow1}><Pressable onPress={() => goToUserProfile(video)}><Image source={{ uri: video.avatar }} style={styles.bAvatar} /></Pressable><Pressable onPress={() => goToUserProfile(video)} style={{ flexShrink: 1, marginLeft: 9 }}><Text style={styles.bUser} numberOfLines={1}>{getDisplayName(video)}</Text><Text style={styles.bHandle} numberOfLines={1}>{getDisplayHandle(video)}</Text></Pressable><Pressable onPress={() => toggleFollow(video.id)} style={[styles.followNew, video.isFollowing ? styles.followingNew : { backgroundColor: accent, shadowColor: accent, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.4, shadowRadius: 6, elevation: 4 }]}>{video.isFollowing ? <Ionicons name="checkmark" size={14} color="white" /> : <Ionicons name="add" size={14} color="white" />}<Text style={styles.followNewTxt}>{video.isFollowing ? 'Following' : 'Follow'}</Text></Pressable></View>{!!video.caption && <Text style={styles.bCap} numberOfLines={3}>{video.caption}</Text>}<View style={styles.bSoundRow}><Ionicons name="musical-notes-outline" size={16} color="white" /><Text style={styles.bSound} numberOfLines={1}>{getSoundLabel(video)}</Text>{hasAddedSound(video) && (<View style={[styles.addedBadge, { backgroundColor: accent }]}><Text style={styles.addedBadgeTxt}>ADDED</Text></View>)}</View></View>
      </View>
    );
  };
  if (isLoadingBackend && videos.length === 0 && !isFromProfile && !initialVideo) {
    return <SafeAreaView style={[styles.safe, { justifyContent: 'center', alignItems: 'center' }]}><ActivityIndicator size="large" color={accent} /><Text style={{ color: 'white', marginTop: 12 }}>Shorts loading...</Text></SafeAreaView>;
  }
  if (videos.length === 0 && !isFromProfile && !initialVideo && !newUploadedVideo) {
    return <SafeAreaView style={[styles.safe, { justifyContent: 'center', alignItems: 'center', padding: 24 }]}><Ionicons name="videocam-outline" size={60} color="#555" /><Text style={{ color: 'white', fontSize: 18, fontWeight: '800', marginTop: 12, textAlign: 'center' }}>No Shorts Yet</Text><Text style={{ color: '#888', textAlign: 'center', marginTop: 8 }}>Abhi koi Shorts upload nahi hua.{'\n'}Pehla Short upload karo!</Text><Pressable onPress={() => navigation?.goBack?.()} style={{ backgroundColor: accent, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, marginTop: 16 }}><Text style={{ color: 'white', fontWeight: '800' }}>Back</Text></Pressable></SafeAreaView>;
  }
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <FlatList ref={flatListRef} data={feedList} renderItem={renderItem} keyExtractor={(item) => item.key} pagingEnabled snapToInterval={height} decelerationRate="fast" showsVerticalScrollIndicator={false} onViewableItemsChanged={onViewableItemsChanged} viewabilityConfig={{ itemVisiblePercentThreshold: 80 }} onEndReached={loadMore} onEndReachedThreshold={0.5} getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })} initialScrollIndex={startIdx > 0 && startIdx < feedList.length ? startIdx : 0} onScrollToIndexFailed={() => { }} maxToRenderPerBatch={2} windowSize={3} initialNumToRender={1} removeClippedSubviews={false} />
      <Modal visible={showTopMenu} transparent animationType="slide" onRequestClose={() => setShowTopMenu(false)}><Pressable style={styles.modalBg} onPress={() => setShowTopMenu(false)}><View style={styles.modalBox}><View style={styles.modalHandle} /><Text style={styles.modalTitle}>Nexo Settings</Text>
        <Pressable style={styles.modalRow} onPress={() => { setShowTopMenu(false); setTimeout(() => setShowQualityPage(true), 300); }}><Ionicons name="videocam-outline" size={22} color="white" /><Text style={styles.modalTxt}>Video Quality - {quality}</Text><Ionicons name="chevron-forward" size={18} color="#888" /></Pressable>
        <View style={styles.modalRow}><Ionicons name={isMuted ? "volume-mute-outline" : "volume-high-outline"} size={22} color="white" /><Text style={styles.modalTxt}>Mute All Videos</Text><Switch value={isMuted} onValueChange={setIsMuted} trackColor={{ true: accent }} /></View>
        <View style={styles.modalRow}><Ionicons name="cellular-outline" size={22} color="white" /><Text style={styles.modalTxt}>Data Saver</Text><Switch value={dataSaver} onValueChange={setDataSaver} trackColor={{ true: accent }} /></View>
        <Pressable style={styles.modalRow} onPress={goToNotifications}><Ionicons name="notifications-outline" size={22} color="white" /><Text style={styles.modalTxt}>Notifications</Text><Ionicons name="chevron-forward" size={18} color="#888" /></Pressable>
        <Pressable style={styles.modalRow} onPress={() => { setShowTopMenu(false); setTimeout(() => setShowFeedbackPage(true), 300); }}><Ionicons name="chatbubble-ellipses-outline" size={22} color="white" /><Text style={styles.modalTxt}>Feedback & Help</Text><Ionicons name="chevron-forward" size={18} color="#888" /></Pressable>
      </View></Pressable></Modal>
      <Modal visible={showQualityPage} transparent animationType="slide" onRequestClose={() => setShowQualityPage(false)}><Pressable style={styles.modalBg} onPress={() => setShowQualityPage(false)}><View style={styles.modalBox}><View style={styles.modalHandle} /><Text style={styles.modalTitle}>Video Quality</Text>{['Auto', '480p', '720p', '1080p'].map(q => (<Pressable key={q} style={styles.modalRow} onPress={() => { setQuality(q); setShowQualityPage(false); }}><Text style={[styles.modalTxt, quality === q && { color: accent }]}>{q}</Text>{quality === q && <Ionicons name="checkmark" size={20} color={accent} />}</Pressable>))}</View></Pressable></Modal>
      <Modal visible={showVideoMenu} transparent animationType="slide" onRequestClose={() => setShowVideoMenu(false)}><Pressable style={styles.modalBg} onPress={() => setShowVideoMenu(false)}><View style={styles.modalBox}><View style={styles.modalHandle} /><Text style={styles.modalTitle}>Video Options</Text>
        <Pressable style={styles.modalRow} onPress={() => { setShowVideoMenu(false); setTimeout(() => setShowSpeedPage(true), 300); }}><Ionicons name="speedometer-outline" size={22} color="white" /><Text style={styles.modalTxt}>Playback Speed - {speed}</Text><Ionicons name="chevron-forward" size={18} color="#888" /></Pressable>
        <Pressable style={styles.modalRow} onPress={() => { setShowVideoMenu(false); setTimeout(() => setShowReportPage(true), 300); }}><Ionicons name="flag-outline" size={22} color="white" /><Text style={styles.modalTxt}>Report Video</Text><Ionicons name="chevron-forward" size={18} color="#888" /></Pressable>
        <Pressable style={styles.modalRow} onPress={handleNotInterested}><Ionicons name="eye-off-outline" size={22} color="white" /><Text style={styles.modalTxt}>Not Interested</Text></Pressable>
        <Pressable style={styles.modalRow} onPress={() => { setShowVideoMenu(false); if (selectedVideo) toggleSave(selectedVideo.id); }}><Ionicons name="bookmark-outline" size={22} color="white" /><Text style={styles.modalTxt}>Save Video</Text></Pressable>
      </View></Pressable></Modal>
      <Modal visible={showSpeedPage} transparent animationType="slide" onRequestClose={() => setShowSpeedPage(false)}><Pressable style={styles.modalBg} onPress={() => setShowSpeedPage(false)}><View style={styles.modalBox}><View style={styles.modalHandle} /><Text style={styles.modalTitle}>Playback Speed</Text>{['0.5x', '1x', '1.5x', '2x'].map(s => (<Pressable key={s} style={styles.modalRow} onPress={() => { setSpeed(s); setShowSpeedPage(false); }}><Text style={[styles.modalTxt, speed === s && { color: accent }]}>{s}</Text>{speed === s && <Ionicons name="checkmark" size={20} color={accent} />}</Pressable>))}</View></Pressable></Modal>
      <Modal visible={showFeedbackPage} transparent animationType="slide" onRequestClose={() => setShowFeedbackPage(false)}><Pressable style={styles.modalBg} onPress={() => setShowFeedbackPage(false)}><View style={[styles.modalBox, { maxHeight: '88%', paddingBottom: 24 }]}><View style={styles.modalHandle} /><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={styles.modalTitle}>Feedback & Help</Text><Pressable onPress={() => setShowFeedbackPage(false)} style={styles.closeBtn}><Ionicons name="close" size={18} color="white" /></Pressable></View><Text style={{ color: '#A1A1AA', fontSize: 13, marginBottom: 14 }}>Koi bug hai, ya naya feature chahiye? Hume batao.</Text><Text style={styles.sectionTitle}>Kis baare me hai?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{FEEDBACK_TYPES.map(t => (<Pressable key={t} onPress={() => setFeedbackType(t)} style={[styles.chip, feedbackType === t && { backgroundColor: accent, borderColor: accent }]}><Text style={[styles.chipTxt, feedbackType === t && { color: '#fff' }]}>{t}</Text></Pressable>))}</View><Text style={[styles.sectionTitle, { marginTop: 16 }]}>Apna Feedback Likho</Text><TextInput value={feedbackText} onChangeText={setFeedbackText} placeholder="Yaha apna feedback likho..." placeholderTextColor="#666" multiline style={styles.bigInput} /><Pressable onPress={handleFeedbackSubmit} style={[styles.bigBtn, { backgroundColor: accent }]}><Text style={styles.bigBtnTxt}>Send Feedback</Text></Pressable><Text style={{ color: '#666', fontSize: 11, textAlign: 'center', marginTop: 10 }}>NEXO Support • support@nexo.app</Text></View></Pressable></Modal>
      <Modal visible={showReportPage} transparent animationType="slide" onRequestClose={() => setShowReportPage(false)}><Pressable style={styles.modalBg} onPress={() => setShowReportPage(false)}><View style={[styles.modalBox, { maxHeight: '88%', paddingBottom: 24 }]}><View style={styles.modalHandle} /><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={styles.modalTitle}>Report Video</Text><Pressable onPress={() => setShowReportPage(false)} style={styles.closeBtn}><Ionicons name="close" size={18} color="white" /></Pressable></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#121212', padding: 10, borderRadius: 12, marginBottom: 12 }}><Image source={{ uri: selectedVideo?.avatar }} style={{ width: 36, height: 36, borderRadius: 18 }} /><View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>{selectedVideo ? getDisplayName(selectedVideo) : ''}</Text><Text style={{ color: '#888', fontSize: 11 }} numberOfLines={1}>{selectedVideo?.caption}</Text></View></View><Text style={styles.sectionTitle}>Reason Chuno</Text><ScrollView style={{ maxHeight: 200 }}>{REPORT_REASONS.map(r => (<Pressable key={r} onPress={() => setReportReason(r)} style={styles.modalRow}><Text style={[styles.modalTxt, reportReason === r && { color: accent }]}>{r}</Text>{reportReason === r ? <View style={[styles.radioOn, { backgroundColor: accent }]}><Ionicons name="checkmark" size={13} color="#fff" /></View> : <View style={styles.radioOff} />}</Pressable>))}</ScrollView><TextInput value={reportText} onChangeText={setReportText} placeholder="Detail me batao (optional)..." placeholderTextColor="#666" multiline style={[styles.bigInput, { height: 80 }]} /><Pressable onPress={handleReportSubmit} style={[styles.bigBtn, { backgroundColor: '#FF3B30' }]}><Text style={styles.bigBtnTxt}>Submit Report</Text></Pressable><Text style={{ color: '#666', fontSize: 11, textAlign: 'center', marginTop: 10 }}>Report private rahega. User ko pata nahi chalega.</Text></View></Pressable></Modal>
      <Modal visible={showReportSuccess} transparent animationType="fade" onRequestClose={() => setShowReportSuccess(false)}><View style={styles.successBg}><View style={styles.successBox}><View style={[styles.successIcon, { backgroundColor: '#22C55E' }]}><Ionicons name="checkmark" size={32} color="#fff" /></View><Text style={styles.successTitle}>Report Submitted!</Text><Text style={styles.successSub}>Thanks bhai! Tera report mil gaya.{'\n'}Reason: {reportReason}{'\n'}Humari team 24hr me check karegi.</Text><Pressable onPress={() => setShowReportSuccess(false)} style={[styles.bigBtn, { backgroundColor: accent, width: '100%' }]}><Text style={styles.bigBtnTxt}>Done</Text></Pressable></View></View></Modal>
      <Modal visible={showComments} transparent animationType="slide" onRequestClose={() => setShowComments(false)}><View style={styles.commentOverlay}><Pressable style={{ flex: 1 }} onPress={() => setShowComments(false)} /><Animated.View style={[styles.commentSheet, { height: sheetHeight }]} {...panResponder.panHandlers}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}><View style={styles.modalHandle} /><View style={styles.cHeader}><Text style={styles.cTitle}>{comments.length} Comments</Text><Pressable onPress={() => setShowComments(false)} style={styles.cClose}><Ionicons name="close" size={18} color="white" /></Pressable></View><View style={styles.cTabs}><Pressable style={[styles.cTab, commentTab === 'Top' && { backgroundColor: accent }]} onPress={() => setCommentTab('Top')}><Text style={[styles.cTabTxt, commentTab === 'Top' && styles.cTabTxtActive]}>Top</Text></Pressable><Pressable style={[styles.cTab, commentTab === 'Newest' && { backgroundColor: accent }]} onPress={() => setCommentTab('Newest')}><Text style={[styles.cTabTxt, commentTab === 'Newest' && styles.cTabTxtActive]}>Newest</Text></Pressable></View><FlatList data={commentTab === 'Newest' ? [...comments].reverse() : comments} keyExtractor={i => i.id} contentContainerStyle={{ padding: 16, paddingBottom: 120 }} ListEmptyComponent={<Text style={{ color: '#666', textAlign: 'center', marginTop: 40 }}>No comments yet. Be first to comment!</Text>} onScroll={(e) => { if (e.nativeEvent.contentOffset.y < -60) { Animated.timing(sheetHeight, { toValue: height * 0.92, duration: 200, useNativeDriver: false }).start(); setIsFull(true); } }} scrollEventThrottle={16} renderItem={({ item }) => (<View style={styles.cItem}><Image source={{ uri: item.avatar }} style={styles.cAvatar} /><View style={{ flex: 1 }}><View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Text style={styles.cName}>{item.name}</Text><Text style={styles.cTime}>{item.time}</Text></View><Text style={styles.cText}>{item.text}</Text><Pressable onPress={() => setReplyTo(item.name)}><Text style={styles.cReply}>Reply</Text></Pressable></View><Pressable onPress={() => toggleCommentLike(item.id)} style={styles.cLikeBtn}><Ionicons name={item.isLiked ? "heart" : "heart-outline"} size={22} color={item.isLiked ? accent : "#888"} /><Text style={[styles.cLikeTxt, item.isLiked && { color: accent }]}>{item.likes}</Text></Pressable></View>)} /><View style={styles.cInputBox}>{replyTo && <Text style={styles.cReplying}>Replying to {replyTo} <Text onPress={() => setReplyTo(null)} style={{ color: accent }}> x</Text></Text>}<View style={styles.cInputRow}><Image source={{ uri: 'https://i.pravatar.cc/100?img=12' }} style={styles.cInputAvatar} /><TextInput value={commentText} onChangeText={setCommentText} placeholder={replyTo ? `Reply to ${replyTo}...` : "Add a comment..."} placeholderTextColor="#666" style={styles.cInput} /><Pressable onPress={postComment} style={[styles.cSend, { backgroundColor: accent }]}><Ionicons name="send" size={18} color="white" /></Pressable></View></View></KeyboardAvoidingView></Animated.View></View></Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  page: { width, height, backgroundColor: '#000' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, paddingTop: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  tabsCenter: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 26 },
  tab: { alignItems: 'center', paddingVertical: 4 },
  tabTxt: { color: 'rgba(255,255,255,0.7)', fontSize: 16, fontWeight: '600' },
  tabActive: { color: '#FFFFFF', fontWeight: '800', fontSize: 17 },
  underline: { width: 30, height: 3, borderRadius: 2, marginTop: 5 },
  topMore: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  right: { position: 'absolute', right: 14, bottom: 26, alignItems: 'center', gap: 15, zIndex: 10 },
  rItem: { alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  rAvatar: { width: 50, height: 50, borderRadius: 25, borderWidth: 2, borderColor: 'white' },
  rPlus: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'white', justifyContent: 'center', alignItems: 'center', marginTop: -10, borderWidth: 1, borderColor: 'black' },
  rCount: { color: 'white', fontSize: 12, fontWeight: '700', marginTop: 3, textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  rMore: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.2, borderColor: 'white', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  gapBetween: { height: 10 },
  soundBox: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.85)', overflow: 'hidden', backgroundColor: '#1A1A1A', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 8 },
  soundBoxImg: { width: '100%', height: '100%' },
  soundBoxIcon: { position: 'absolute', bottom: 2, right: 2, width: 16, height: 16, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  bottom: { position: 'absolute', left: 16, right: 78, bottom: 22, zIndex: 9 },
  bRow1: { flexDirection: 'row', alignItems: 'center' },
  bAvatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: 'white' },
  bUser: { color: 'white', fontSize: 15, fontWeight: '800', flexShrink: 1, textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  bHandle: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },
  followNew: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginLeft: 10 },
  followingNew: { backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  followNewTxt: { color: 'white', fontSize: 13, fontWeight: '800' },
  bCap: { color: 'white', fontSize: 15, lineHeight: 20, marginTop: 10, textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  bSoundRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 11 },
  bSound: { color: 'white', fontSize: 13.5, fontWeight: '600', flex: 1, textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  addedBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  addedBadgeTxt: { color: 'white', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  adPage: { width, height, backgroundColor: '#0A0A0A', justifyContent: 'space-between' },
  adOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  adGradient: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  adTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingTop: 52, zIndex: 2 },
  adTopShort: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, zIndex: 11 },
  adSponsored: { backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  adSponsoredShort: { backgroundColor: 'rgba(0,0,0,0.45)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  adSponsoredTxt: { color: 'white', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  adClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  adCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, zIndex: 2 },
  voxoLogo: { width: 84, height: 84, borderRadius: 24, justifyContent: 'center', alignItems: 'center', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 10 },
  voxoLogoTxt: { color: 'white', fontSize: 42, fontWeight: '900' },
  voxoName: { color: 'white', fontSize: 38, fontWeight: '900', letterSpacing: 6, marginTop: 16 },
  voxoTag: { color: '#D8B4FE', fontSize: 16, fontWeight: '600', marginTop: 6 },
  voxoDesc: { color: 'white', fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 18, fontWeight: '600' },
  voxoPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  voxoOldPrice: { color: '#AAA', fontSize: 16, textDecorationLine: 'line-through' },
  voxoPrice: { color: 'white', fontSize: 26, fontWeight: '900' },
  voxoOff: { backgroundColor: '#FF3B30', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  voxoOffTxt: { color: 'white', fontSize: 11, fontWeight: '800' },
  adBottom: { paddingHorizontal: 20, paddingBottom: 28, zIndex: 2 },
  shopBtn: { height: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  shopBtnShort: { height: 46, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, paddingHorizontal: 18, alignSelf: 'flex-start' },
  shopBtnTxt: { color: 'white', fontSize: 15, fontWeight: '800' },
  learnBtn: { height: 48, borderRadius: 16, borderWidth: 1.5, borderColor: 'white', justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  learnBtnTxt: { color: 'white', fontSize: 15, fontWeight: '700' },
  adSmall: { color: 'rgba(255,255,255,0.7)', fontSize: 11, textAlign: 'center', marginTop: 10 },
  adSmallShort: { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 8 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#1A1A1A', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, backgroundColor: '#555', borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  modalTitle: { color: 'white', fontSize: 16, fontWeight: '700', marginBottom: 12 },
  modalRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#2A2A2A' },
  modalTxt: { color: 'white', fontSize: 14, flex: 1 },
  closeBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#2A2A2A', justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { color: 'white', fontWeight: '700', fontSize: 13, marginTop: 14, marginBottom: 10 },
  commentOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  commentSheet: { backgroundColor: '#121212', borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden' },
  cHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10 },
  cTitle: { color: 'white', fontWeight: '700', fontSize: 15 },
  cClose: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#1E1E1E', justifyContent: 'center', alignItems: 'center' },
  cTabs: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 8 },
  cTab: { backgroundColor: '#1E1E1E', paddingHorizontal: 18, paddingVertical: 7, borderRadius: 20 },
  cTabTxt: { color: '#A1A1AA', fontSize: 13, fontWeight: '600' },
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
  chip: { borderWidth: 1, borderColor: '#333', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#121212' },
  chipTxt: { color: '#AAA', fontSize: 12, fontWeight: '600' },
  bigInput: { backgroundColor: '#121212', borderRadius: 12, padding: 12, color: 'white', fontSize: 14, height: 110, textAlignVertical: 'top', borderWidth: 1, borderColor: '#2A2A2A' },
  bigBtn: { height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 14 },
  bigBtnTxt: { color: 'white', fontWeight: '800', fontSize: 15 },
  radioOn: { width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  radioOff: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#666' },
  successBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  successBox: { backgroundColor: '#1A1A1A', width: '100%', borderRadius: 20, padding: 24, alignItems: 'center' },
  successIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  successTitle: { color: 'white', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  successSub: { color: '#A1A1AA', fontSize: 13, textAlign: 'center', marginTop: 8, lineHeight: 19 },
});