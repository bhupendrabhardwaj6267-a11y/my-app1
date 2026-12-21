// ShortsScreen.js - V15 - MUTE FIXED - Cloudinary vs iTunes alag logic
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, Image, StatusBar, Modal, Switch, TextInput, Alert, Linking, ScrollView, ActivityIndicator, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAds, isVoxoCompany } from '../../context/AdsContext';
import { useTheme } from '../../context/ThemeContext';
import { getShareCount, subscribeSend } from '../../SendStore';
import { notifyLiked, notifyFollowed, notifyCommented } from '../../NotificationStore';
import { toggleFollowUser, isFollowingUser, subscribeFollowing, loadFollowingFromPhone } from '../../FollowingStore';
import { getProfile } from '../../ProfileStore';
import { API_URL, getDeviceId } from '../../api';
import CommentsSheet from './CommentsSheet';

const Storage = AsyncStorage;
const BASE_URL = String(API_URL || '').replace(/\/api\/?$/, '');
const API = BASE_URL + '/api';
const clean = (h) => String(h || '').trim().toLowerCase().replace(/^@/, '');
const getCurrentUserSync = () => {
  try { const p = getProfile?.(); const handle = String(p?.username || p?.handle || '').replace('@','').trim(); const name = String(p?.name || p?.fullName || '').trim(); if (handle) return { name: name || handle, handle: '@' + handle }; } catch {}
  return { name: 'User', handle: '@user' };
};
const BOTTOM_GAP = 15;
const RIGHT_GAP = 20;
const REPORT_REASONS = ['Spam', 'Harassment / Bullying', 'Hate Speech', 'Violence', 'Sexual Content', 'Misinformation', 'Copyright Issue', 'Other'];
const FEEDBACK_TYPES = ['Bug Report', 'Feature Request', 'Video Problem', 'Account Issue', 'Other'];
const fmtViews = (n) => { const v = Number(n || 0); if (isNaN(v) || v < 0) return '0'; if (v < 1000) return String(v); if (v < 10000) return (v / 1000).toFixed(1).replace('.0','') + 'K'; if (v < 1000000) return Math.floor(v / 1000) + 'K'; if (v < 1000000000) return (v / 1000000).toFixed(1).replace('.0','') + 'M'; return (v / 1000000000).toFixed(1).replace('.0','') + 'B'; };
const viewsNum = (o) => { const v = Number(o?.views ?? o?.viewCount ?? o?.viewsCount ?? o?.totalViews ?? 0); return (!isNaN(v) && v >= 0) ? v : 0; };
const numOr = (v, fb = 0) => { const n = Number(v); return (!isNaN(n) && n >= 0) ? n : fb; };
const isShortItem = (v) => { if (!v) return false; const t = String(v.type || '').toLowerCase(), p = String(v.postTo || '').toLowerCase(); if (t === 'long' || p === 'long') return false; const d = Number(v.duration ?? v.durationSec ?? 0); if (d > 61) return false; if (['short','shorts','reel','reels'].includes(t) || v.isShort || v.isShortVideo || ['shorts','feed & shorts','feed and shorts'].includes(p)) return true; if (!t && d > 0 && d <= 61) return true; if (!t && !p) return true; return false; };
const getDisplayName = (p) => { const n = String(p?.name || p?.fullName || p?.displayName || p?.ownerName || '').trim(); if (n && n.toLowerCase() !== 'nexo user' && n.toLowerCase() !== 'nexo.user' && n.toLowerCase() !== 'user') return n; const u = String(p?.username || p?.handle || '').replace('@','').trim(); if (u && u.toLowerCase() !== 'nexo.user' && u.toLowerCase() !== 'nexo_user') return u; return 'User'; };
const getDisplayHandle = (p, fallback) => { const u = String(p?.username || p?.handle || fallback || '').replace('@','').trim(); if (u && u.toLowerCase() !== 'nexo.user') return '@' + u; return fallback || '@user'; };
const isOwnVideo = (video, currentUser) => { if (!video || !currentUser) return false; return clean(video.username) === clean(currentUser.handle) || clean(video.handle) === clean(currentUser.handle); };
const getAddedSoundUrl = (p) => {
  if (!p) return null;
  return p.selectedSound?.url || p.selectedSound?.uri || p.addedSound?.url || p.addedSound?.uri || p.sound?.url || p.sound?.uri || p.addedSoundUrl || p.addedSoundUri || p.soundUrl || p.soundUri || p.selectedSoundUrl || null;
};
const getAddedSoundObj = (p) => {
  if (!p) return null;
  const url = getAddedSoundUrl(p);
  if (!url) return null;
  const obj = p.selectedSound || p.addedSound || p.sound || {};
  return { ...obj, url, uri: url, title: obj.title || obj.name || p.addedSoundTitle || p.soundTitle || p.selectedSoundTitle || 'Added Sound', name: obj.name || obj.title || p.addedSoundTitle || 'Added Sound', artist: obj.artist || p.addedSoundArtist || '', needLoop: obj.needLoop ?? p.needLoop ?? true, loopCount: obj.loopCount ?? p.loopCount ?? 1, durationSec: obj.durationSec ?? p.addedSoundDurationSec ?? 30, duration: obj.duration ?? '', source: obj.source ?? p.addedSoundSource ?? '', videoDuration: obj.videoDuration ?? p.durationSec ?? p.duration ?? 0 };
};
const getCloudinaryPublicId = (url) => {
  try {
    if (!url || !String(url).includes('cloudinary')) return null;
    const parts = String(url).split('/upload/');
    if (parts.length < 2) return null;
    let rest = parts[1];
    rest = rest.split('/').filter(s => !/^v\d+$/.test(s)).join('/');
    const segs = rest.split('/');
    const cleanSegs = segs.filter(s => !s.includes(','));
    rest = cleanSegs.join('/');
    return rest.replace(/\.[a-z0-9]+$/i, '');
  } catch { return null; }
};

// ✅ FIX - a_volume HATA DIYA - wo dB me tha, isliye 1% / 50% / 100% sab full baj raha tha
// e_volume % me hota hai - 1 = 1%, 50 = 50%, 100 = 100%
const getMixedVideoUrl = (item) => {
  const videoUrl = item?.video || item?.videoUri || item?.videoUrl || '';
  const addedUrl = getAddedSoundUrl(item);
  if (!videoUrl || !addedUrl) return videoUrl;
  if (String(videoUrl).startsWith('file://') || String(videoUrl).startsWith('data:')) return videoUrl;
  if (!String(addedUrl).includes('cloudinary')) return videoUrl;
  if (!String(videoUrl).includes('cloudinary')) return videoUrl;
  try {
    const videoId = getCloudinaryPublicId(videoUrl);
    const audioId = getCloudinaryPublicId(addedUrl);
    if (!videoId || !audioId) return videoUrl;
    const cloudName = String(videoUrl).split('res.cloudinary.com/')[1]?.split('/')[0] || 'h2yoovkw';
    if (!cloudName) return videoUrl;
    const isOriginalMuted = item.isOriginalMuted ?? item.originalMuted ?? item.isOriginalMute ?? false;
    const isAddedMuted = item.isAddedMuted ?? item.addedMuted ?? false;
    const origVolRaw = Number(item.originalVol ?? item.originalVolume ?? 100);
    const isOrigZero = origVolRaw === 0;
    const origVol = Math.round(Math.max(0, Math.min(100, origVolRaw || 0)));
    const addedVol = isAddedMuted ? 0 : Math.round(Math.max(0, Math.min(100, Number(item.addedVol ?? item.addedVolume ?? 100) || 0)));
    const audioLayer = audioId.replace(/\//g, ':');
    // ✅ YAHI FIX HAI - a_volume ki jagah e_volume
    const transform = (isOriginalMuted || isOrigZero)
      ? `f_mp4,vc_h264,ac_none/l_audio:${audioLayer},e_volume:${addedVol},fl_layer_apply`
      : `f_mp4,vc_h264,e_volume:${origVol}/l_audio:${audioLayer},e_volume:${addedVol},fl_layer_apply`;
    const base = `https://res.cloudinary.com/${cloudName}/video/upload/${transform}/${videoId}.mp4`;
    return base;
  } catch { return videoUrl; }
};

function VideoPlayer({ item, isActive, isMuted, isScreenFocused, onEnded, onProgress, rotateFix }) {
  if (!isActive) { return <Image source={{ uri: item.cover || item.thumbnail || '' }} style={StyleSheet.absoluteFill} resizeMode="cover" />; }
  return <ActiveVideoPlayer item={item} isActive={isActive} isMuted={isMuted} isScreenFocused={isScreenFocused} onEnded={onEnded} onProgress={onProgress} rotateFix={rotateFix} />;
}

function ActiveVideoPlayer({ item, isActive, isMuted, isScreenFocused, onEnded, onProgress, rotateFix }) {
  const { height, width } = useWindowDimensions();
  const rawUri = item.video || item.videoUri || item.videoUrl || '';
  const uri = useMemo(() => getMixedVideoUrl(item), [item.video, item.videoUri, item.videoUrl, item.isOriginalMuted, item.originalMuted, item.isOriginalMute, item.isAddedMuted, item.addedMuted, item.addedSoundUrl, item.selectedSound?.url, item.addedSound?.url, item.originalVol, item.originalVolume, item.addedVol, item.addedVolume]);
  const addedUrl = getAddedSoundUrl(item);
  const isCloudinaryMix = !!(rawUri && addedUrl && String(rawUri).includes('cloudinary') && String(addedUrl).includes('cloudinary'));
  const audioPlayer = useAudioPlayer(!isCloudinaryMix && addedUrl ? addedUrl : null);
  const isOriginalMuted = item.isOriginalMuted ?? item.originalMuted ?? item.isOriginalMute ?? false;
  const isAddedMuted = item.isAddedMuted ?? item.addedMuted ?? false;
  const originalVolNum = Number(item.originalVol ?? item.originalVolume ?? 100) / 100;
  const shouldMute = isCloudinaryMix ? !!isMuted : (!!isMuted || !!isOriginalMuted);
  const volume = isCloudinaryMix ? (isMuted ? 0 : 1) : (shouldMute ? 0 : originalVolNum);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }, []);

  const player = useVideoPlayer(uri || null, (p) => {
    if (!uri) return;
    p.loop = true;
    try { p.audioMixingMode = 'mixWithOthers'; } catch {}
    p.muted = shouldMute;
    p.volume = volume;
  });
  const shouldPlay = isActive && isScreenFocused && !!uri;
  const startedRef = useRef(false);
  const viewedRef = useRef(false);
  useEffect(() => { startedRef.current = false; viewedRef.current = false; }, [item.id, uri]);
  useEffect(() => {
    try {
      if (!player) return;
      try { player.audioMixingMode = 'mixWithOthers'; } catch {}
      player.muted = shouldMute; player.volume = volume;
    } catch {}
  }, [shouldMute, volume, player]);
  useEffect(() => {
    if (!audioPlayer || isCloudinaryMix) return;
    try {
      audioPlayer.loop = true;
      audioPlayer.volume = (isMuted || isAddedMuted) ? 0 : ((Number(item.addedVol ?? item.addedVolume ?? 100) || 100) / 100);
      if (shouldPlay) audioPlayer.play(); else audioPlayer.pause();
    } catch {}
  }, [audioPlayer, shouldPlay, isCloudinaryMix, isMuted, isAddedMuted, item.addedVol, item.addedVolume]);
  useEffect(() => {
    if (!player || !uri) return;
    if (!shouldPlay) { try { player.pause(); } catch {}; startedRef.current = false; return; }
    if (startedRef.current) return;
    startedRef.current = true;
    try { player.play(); } catch {}
  }, [shouldPlay, player, uri]);
  useEffect(() => {
    if (!shouldPlay || !player) return;
    const timer = setInterval(() => {
      try {
        const dur = player.duration || 0;
        const cur = player.currentTime || 0;
        if (!dur || dur <= 0) return;
        if (!isCloudinaryMix && audioPlayer) {
          try {
            if (cur >= dur - 0.2) { audioPlayer.seekTo(0); }
            else if (Math.abs((audioPlayer.currentTime || 0) - cur) > 0.6) { audioPlayer.seekTo(cur); }
          } catch {}
        }
        if (onProgress) onProgress(cur, dur);
        if (!viewedRef.current && cur >= Math.min(dur * 0.5, 30)) {
          viewedRef.current = true;
          try { onEnded && onEnded(); } catch {}
        }
      } catch {}
    }, 500);
    return () => clearInterval(timer);
  }, [shouldPlay, player, onProgress, onEnded, isCloudinaryMix, audioPlayer]);
  useEffect(() => { return () => { try { player?.pause(); } catch {} try { audioPlayer?.pause(); } catch {} }; }, [player]);
  if (!rawUri) return <Image source={{ uri: item.cover || item.thumbnail || '' }} style={StyleSheet.absoluteFill} resizeMode="cover" />;
  return (<View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', overflow: 'hidden' }]}><View style={[StyleSheet.absoluteFill, rotateFix ? { transform: [{ rotate: '90deg' }], width: height, height: width, alignSelf: 'center' } : null]}><VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} allowsFullscreen={false} /></View></View>);
}

function RealShortsAdCard({ ad, isActive, isScreenFocused, onClose, onShop, accent }) {
  const { height, width } = useWindowDimensions();
  const voxo = isVoxoCompany(ad.company);
  const [liked, setLiked] = useState(false); const [saved, setSaved] = useState(false);
  return (<View style={[styles.page, { width, height }]}>{ad.video ? <VideoPlayer item={{ video: ad.video, cover: ad.img }} isActive={isActive} isMuted={false} isScreenFocused={isScreenFocused} rotateFix={false} /> : <Image source={{ uri: ad.img || '' }} style={StyleSheet.absoluteFill} resizeMode="cover" />}<View style={styles.adGradient} /><View style={styles.adTopShort}><View style={styles.adSponsoredShort}><Text style={styles.adSponsoredTxt}>Sponsored</Text></View><Pressable onPress={onClose} style={styles.adClose}><Ionicons name="close" size={16} color="white" /></Pressable></View><View style={styles.right}><Pressable style={styles.rItem} onPress={() => setLiked(!liked)}><Ionicons name={liked ? "heart" : "heart-outline"} size={28} color={liked ? accent : "white"} /><Text style={styles.rCount}>{liked ? '1.2K' : '1.1K'}</Text></Pressable><Pressable style={styles.rItem} onPress={() => Alert.alert('Comments', 'Ad pe comments dekhne ke liye Shop pe jao!')}><Ionicons name="chatbubble-ellipses-outline" size={27} color="white" /><Text style={styles.rCount}>234</Text></Pressable><Pressable style={styles.rItem} onPress={onShop}><Ionicons name="paper-plane-outline" size={26} color="white" /><Text style={styles.rCount}>89</Text></Pressable><Pressable style={styles.rItem} onPress={() => setSaved(!saved)}><Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={27} color={saved ? accent : "white"} /><Text style={styles.rCount}>{saved ? 'Saved' : 'Save'}</Text></Pressable><Pressable style={styles.rItem} onPress={onClose}><View style={styles.rMore}><Ionicons name="ellipsis-horizontal" size={16} color="white" /></View></Pressable><View style={styles.gapBetween} /><Pressable style={styles.soundBox} onPress={onShop}><Image source={{ uri: ad.img || '' }} style={styles.soundBoxImg} /><View style={styles.soundBoxIcon}><Ionicons name="musical-notes" size={11} color="white" /></View></Pressable></View><View style={styles.bottom}><View style={styles.bRow1}><View style={[styles.bAvatar, { backgroundColor: accent, justifyContent: 'center', alignItems: 'center' }]}><Text style={{ color: 'white', fontWeight: '900', fontSize: 14 }}>{(ad.company || 'N').charAt(0)}</Text></View><Text style={styles.bUser} numberOfLines={1}>@{String(ad.company || 'nexo').toLowerCase().replace(/\s/g, '')}</Text><View style={[styles.followNew, { backgroundColor: accent }]}><Text style={styles.followNewTxt}>Sponsored</Text></View></View><Text style={styles.bCap} numberOfLines={3}>{ad.title}{'\n'}{ad.desc}</Text><View style={styles.bSoundRow}><Ionicons name="musical-notes-outline" size={14} color="white" /><Text style={styles.bSound} numberOfLines={1}>Original sound - {ad.company}</Text></View><Pressable style={[styles.shopBtnShort, { backgroundColor: accent }]} onPress={onShop}><Text style={styles.shopBtnTxt}>{ad.cta || 'Shop Now'}</Text><Ionicons name="arrow-forward" size={16} color="white" /></Pressable><Text style={styles.adSmallShort}>{voxo ? 'VOXO • FREE • No Charge' : `${ad.city || 'Mumbai'} • ${ad.age || '18-24'} • Sponsored • View pe Rs 0.08`}</Text></View></View>);
}
function VoxoAdCard({ onClose, onShop, accent }) {
  const { height, width } = useWindowDimensions();
  const [liked, setLiked] = useState(false); const [saved, setSaved] = useState(false);
  return (<View style={[styles.page, { width, height }]}><View style={[StyleSheet.absoluteFill, { backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center' }]}><Ionicons name="cube-outline" size={72} color="#A855F7" /></View><View style={styles.adGradient} /><View style={styles.adTopShort}><View style={styles.adSponsoredShort}><Text style={styles.adSponsoredTxt}>Sponsored</Text></View><Pressable onPress={onClose} style={styles.adClose}><Ionicons name="close" size={16} color="white" /></Pressable></View><View style={styles.right}><Pressable style={styles.rItem} onPress={() => setLiked(!liked)}><Ionicons name={liked ? "heart" : "heart-outline"} size={28} color={liked ? accent : "white"} /><Text style={styles.rCount}>2.4K</Text></Pressable><Pressable style={styles.rItem}><Ionicons name="chatbubble-ellipses-outline" size={27} color="white" /><Text style={styles.rCount}>512</Text></Pressable><Pressable style={styles.rItem} onPress={onShop}><Ionicons name="paper-plane-outline" size={26} color="white" /><Text style={styles.rCount}>189</Text></Pressable><Pressable style={styles.rItem} onPress={() => setSaved(!saved)}><Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={27} color={saved ? accent : "white"} /><Text style={styles.rCount}>{saved ? 'Saved' : 'Save'}</Text></Pressable><Pressable style={styles.rItem} onPress={onClose}><View style={styles.rMore}><Ionicons name="ellipsis-horizontal" size={16} color="white" /></View></Pressable><View style={styles.gapBetween} /><Pressable style={styles.soundBox} onPress={onShop}><View style={[styles.soundBoxImg, { backgroundColor: '#A855F7', alignItems: 'center', justifyContent: 'center' }]}><Ionicons name="cube" size={18} color="white" /></View><View style={styles.soundBoxIcon}><Ionicons name="musical-notes" size={11} color="white" /></View></Pressable></View><View style={styles.bottom}><View style={styles.bRow1}><View style={[styles.bAvatar, { backgroundColor: accent, justifyContent: 'center', alignItems: 'center' }]}><Text style={{ color: 'white', fontWeight: '900', fontSize: 14 }}>V</Text></View><Text style={styles.bUser}>@voxo</Text><View style={[styles.followNew, { backgroundColor: accent }]}><Text style={styles.followNewTxt}>Sponsored</Text></View></View><Text style={styles.bCap} numberOfLines={3}>VOXO AirPods Pro - Ab 40% OFF{'\n'}Noise Cancellation • 36H Battery • Nexo Exclusive</Text><View style={styles.bSoundRow}><Ionicons name="musical-notes-outline" size={14} color="white" /><Text style={styles.bSound}>Original sound - voxo</Text></View><Pressable style={[styles.shopBtnShort, { backgroundColor: accent }]} onPress={onShop}><Text style={styles.shopBtnTxt}>Shop Now - VOXO</Text><Ionicons name="arrow-forward" size={16} color="white" /></Pressable><Text style={styles.adSmallShort}>₹2,999 • ₹4,999 se 40% OFF • voxo.in • Free Delivery</Text></View></View>);
}
const buildSharedVideo = (video) => {
  if (!video) return null;
  const sel = getAddedSoundObj(video);
  return { kind: 'short', postType: 'short', type: 'short', id: video.id, postId: video.id, title: video.caption || video.title || 'Short Video', caption: video.caption || video.title || 'Short Video', video: getMixedVideoUrl(video), videoUrl: getMixedVideoUrl(video), videoUri: getMixedVideoUrl(video), cover: video.cover || video.thumbnail || video.image || '', image: video.cover || video.thumbnail || video.image || '', thumbnail: video.cover || video.thumbnail || video.image || '', likes: numOr(video.likes, 0), likeCount: numOr(video.likes, 0), comments: numOr(video.comments, 0), commentCount: numOr(video.comments, 0), shares: numOr(video.shares ?? video.sends, 0), sends: numOr(video.sends ?? video.shares, 0), views: viewsNum(video), viewCount: viewsNum(video), duration: video.duration ?? video.durationSec ?? 0, durationSec: video.durationSec ?? video.duration ?? 0, username: video.username || '', handle: video.handle || video.username || '', ownerName: getDisplayName(video), name: getDisplayName(video), userId: video.userId || video.id || '', avatar: video.avatar || video.photo || '', photo: video.avatar || video.photo || '', isFollowing: !!video.isFollowing, isLiked: !!video.isLiked, isSaved: !!video.isSaved, selectedSound: sel, addedSound: sel, addedSoundUrl: getAddedSoundUrl(video), addedSoundUri: getAddedSoundUrl(video), addedSoundTitle: sel?.title || sel?.name || video.addedSoundTitle || '', addedSoundArtist: sel?.artist || video.addedSoundArtist || '', sound: sel?.title || video.sound || '', needLoop: sel?.needLoop ?? video.needLoop ?? true, loopCount: sel?.loopCount ?? video.loopCount ?? 1, originalVol: video.originalVol ?? video.originalVolume ?? 100, addedVol: video.addedVol ?? video.addedVolume ?? 100, isOriginalMuted: video.isOriginalMuted ?? video.originalMuted ?? false, isAddedMuted: video.isAddedMuted ?? video.addedMuted ?? false, filter: video.filter || 'normal', effect: video.effect || 'none', texts: video.texts || [], hashtags: video.hashtags || [], type: 'short', duration: video.duration ?? video.durationSec ?? 0, durationSec: video.durationSec ?? video.duration ?? 0 };
};
export default function ShortsScreen({ route, navigation }) {
  const { height, width } = useWindowDimensions();
  const params = route?.params || {};
  const insets = useSafeAreaInsets();
  const { C: themeC } = useTheme();
  const accent = themeC?.purple ?? '#A855F7';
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
  const countedViewsRef = useRef(new Set());
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);
  const [rotateFix, setRotateFix] = useState(false);
  useEffect(() => { setIsScreenFocused(true); }, []);
  useEffect(() => { (async () => { try { deviceIdRef.current = await getDeviceId(); } catch {} const fresh = getCurrentUserSync(); if (fresh.handle !== '@user') { setCurrentUser(fresh); currentUserRef.current = fresh; return; } try { for (const k of ['nexo_user','user','currentUser','nexo_profile']) { const v = await Storage.getItem(k); if (!v) continue; const u = JSON.parse(v); const uu = u?.user && typeof u.user === 'object' ? u.user : u; if (uu?.username || uu?.handle) { const nu = { name: uu.fullName || uu.name || uu.username, handle: '@' + String(uu.username || uu.handle || '').replace('@','') }; setCurrentUser(nu); currentUserRef.current = nu; break; } } } catch {} })(); }, []);
  const goToUserProfile = useCallback((video) => { if (!video) return; const cleanHandle = String(video.username || video.handle || '@user').replace('@', ''); const displayName = getDisplayName(video); try { navigation.navigate('UserProfile', { userId: video.userId || video.id || cleanHandle, username: getDisplayHandle(video, `@${cleanHandle}`), name: displayName, avatarColor: video.avatarColor || accent, avatarText: (displayName || 'U').charAt(0).toUpperCase(), photo: video.avatar || null, avatarUrl: video.avatar || null, avatar: video.avatar || null, isFollowing: !!video.isFollowing, from: 'Shorts' }); } catch (e) { Alert.alert('Profile', video.username || 'User'); } }, [navigation, accent]);
  const goToNotifications = useCallback(() => { setShowTopMenu(false); setTimeout(() => { try { navigation.navigate('HomeNotification'); } catch (e) { try { navigation.navigate('Notifications'); } catch (e2) { Alert.alert('Notifications', 'Notification page ka route naam check karo'); } } }, 300); }, [navigation]);
  const countShortView = useCallback(async (item) => { const id = String(item?.id || item?._id || ''); if (!id || countedViewsRef.current.has(id)) return; countedViewsRef.current.add(id); const myHandle = clean(currentUserRef.current.handle); const myDeviceId = deviceIdRef.current || await getDeviceId().catch(() => 'dev_unknown'); try { const res = await fetch(`${API}/posts/${id}/view`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: myHandle, user: myHandle, from: myHandle, deviceId: myDeviceId, device_id: myDeviceId }) }); const j = await res.json().catch(() => null); let nv = viewsNum(j?.post || j?.video || j?.data || j); if (!nv && j) nv = viewsNum(j); if (nv > 0) { await Storage.setItem(`nexo_views_cache_${id}`, String(nv)); setVideos(prev => prev.map(v => String(v.id) === id ? { ...v, views: nv, viewCount: nv, viewsCount: nv, totalViews: nv } : v)); return; } } catch {} const fallback = Math.max(viewsNum(item), Number(await Storage.getItem(`nexo_views_cache_${id}`) || 0)) + 1; await Storage.setItem(`nexo_views_cache_${id}`, String(fallback)); setVideos(prev => prev.map(v => String(v.id) === id ? { ...v, views: fallback, viewCount: fallback } : v)); }, []);
  const handleVideoProgress = useCallback((item, cur, dur) => { if (!dur || dur <= 0) return; if (cur >= Math.min(dur * 0.5, 30)) countShortView(item); }, [countShortView]);
  const convertProfilePost = (p, i) => {
    const sel = getAddedSoundObj(p);
    const handle = getDisplayHandle(p, fromUsername || fromName || '@user');
    const dName = getDisplayName(p) !== 'User' ? getDisplayName(p) : (String(fromName || '').trim() || getDisplayName(p));
    return { id: p.id || String(i), username: handle, handle, name: dName, fullName: dName, displayName: dName, ownerName: dName, userId: p.userId || p.ownerId || p.id || '', caption: p.title || p.caption || p.desc || '', sound: sel?.title || sel?.name || p.sound || ('Original sound - ' + (handle || fromUsername || 'user')), likes: numOr(p.likes ?? p.likeCount, 0), comments: numOr(p.comments ?? p.commentCount, 0), shares: numOr(p.shares ?? p.sends, 0), sends: numOr(p.sends ?? p.shares, 0), views: viewsNum(p), viewCount: viewsNum(p), viewsCount: viewsNum(p), totalViews: viewsNum(p), isFollowing: p.isFollowing ?? isFollowingUser(handle) ?? false, isLiked: !!p.isLiked, isSaved: !!p.isSaved, video: p.video || p.videoUri || p.videoUrl || '', videoUri: p.video || p.videoUri || p.videoUrl || '', videoUrl: p.video || p.videoUri || p.videoUrl || '', avatar: p.avatar || p.photo || fromAvatar || 'https://i.pravatar.cc/200?img=12', photo: p.avatar || p.photo || fromAvatar || '', cover: p.image || p.cover || p.thumbnail || '', thumbnail: p.image || p.cover || p.thumbnail || '', image: p.image || p.cover || p.thumbnail || '', selectedSound: sel, addedSound: sel, addedSoundUrl: getAddedSoundUrl(p), addedSoundUri: getAddedSoundUrl(p), addedSoundTitle: sel?.title || p.addedSoundTitle || '', addedSoundArtist: sel?.artist || p.addedSoundArtist || '', needLoop: sel?.needLoop ?? p.needLoop ?? true, loopCount: sel?.loopCount ?? p.loopCount ?? 1, originalVol: p.originalVol ?? p.originalVolume ?? 100, addedVol: p.addedVol ?? p.addedVolume ?? 100, isOriginalMuted: p.isOriginalMuted ?? p.originalMuted ?? p.isOriginalMute ?? false, isAddedMuted: p.isAddedMuted ?? p.addedMuted ?? false, filter: p.filter || 'normal', effect: p.effect || 'none', texts: p.texts || [], hashtags: p.hashtags || [], type: 'short', duration: p.duration ?? p.durationSec ?? 0, durationSec: p.durationSec ?? p.duration ?? 0 };
  };
  const convertInitialVideo = (v) => {
    const dName = getDisplayName(v); const handle = getDisplayHandle(v, fromUsername || fromName || '@user'); const sel = getAddedSoundObj(v);
    return { ...v, name: dName, fullName: dName, displayName: dName, ownerName: dName, username: handle, handle, video: v.video || v.videoUri || v.videoUrl || paramVideoUrl || '', videoUri: v.video || v.videoUri || v.videoUrl || paramVideoUrl || '', videoUrl: v.video || v.videoUri || v.videoUrl || paramVideoUrl || '', likes: numOr(v.likes ?? v.likeCount, 0), comments: numOr(v.comments ?? v.commentCount, 0), shares: numOr(v.shares ?? v.sends, 0), sends: numOr(v.sends ?? v.shares, 0), views: viewsNum(v), viewCount: viewsNum(v), selectedSound: sel, addedSound: sel, addedSoundUrl: getAddedSoundUrl(v), addedSoundUri: getAddedSoundUrl(v), addedSoundTitle: sel?.title || v.addedSoundTitle || '', addedSoundArtist: sel?.artist || v.addedSoundArtist || '', needLoop: sel?.needLoop ?? v.needLoop ?? true, loopCount: sel?.loopCount ?? v.loopCount ?? 1, originalVol: v.originalVol ?? v.originalVolume ?? 100, addedVol: v.addedVol ?? v.addedVolume ?? 100, isOriginalMuted: v.isOriginalMuted ?? v.originalMuted ?? false, isAddedMuted: v.isAddedMuted ?? v.addedMuted ?? false, isSaved: v.isSaved ?? false, type: 'short' };
  };
  const buildInitialList = () => { if (newUploadedVideo) { const uploaded = convertProfilePost({ ...newUploadedVideo, video: newUploadedVideo.videoUri || newUploadedVideo.video, title: newUploadedVideo.caption || newUploadedVideo.title || 'My New Short' }, 0); return [uploaded]; } if (paramShortsList && Array.isArray(paramShortsList) && paramShortsList.length > 0) { const list = paramShortsList.filter(isShortItem).map((p, i) => convertProfilePost(p, i)); if (list.length > 0) return list; } if (isFromProfile) return fromProfilePosts.map(convertProfilePost); if (initialVideo) return [convertInitialVideo(initialVideo)]; return []; };
  const [activeTab, setActiveTab] = useState('For You');
  const [videos, setVideos] = useState(buildInitialList);
  const [currentIndex, setCurrentIndex] = useState(() => { if (paramShortsList && paramShortId) { const idx = paramShortsList.findIndex(x => String(x.id || x._id) === paramShortId); if (idx >= 0) return idx; } if (typeof startIdx === 'number' && startIdx > 0) return startIdx; return 0; });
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
    const arr = list || videos; if (!arr?.length) return;
    const current = arr[currentIndex] || arr[0]; if (!current?.id) return;
    try { const backendShares = Number(current.sends || current.shares || 0); const c = await getShareCount(current.id, backendShares); setSendCounts(prev => ({ ...prev, [String(current.id)]: Math.max(c, backendShares) })); } catch {}
  }, [videos, currentIndex]);
  useEffect(() => { reloadSendCounts(videos); }, [currentIndex]);
  useEffect(() => { const unsub = subscribeSend(() => { reloadSendCounts(); }); return () => { try { unsub && unsub(); } catch {} }; }, [reloadSendCounts]);
  useEffect(() => { if (isFromProfile || initialVideo || newUploadedVideo || isFromVideoDetail) return; let alive = true; const load = async () => { try { setIsLoadingBackend(true); const r = await fetch(`${API}/videos`).catch(()=>null); if (r?.ok) { const j = await r.json(); const list = j.videos || j || []; const shorts = list.filter(v => isShortItem(v)); if (alive && shorts.length > 0) { const mapped = shorts.map((p, i) => convertProfilePost(p, i)); for (const m of mapped) { try { const c = await Storage.getItem(`nexo_views_cache_${m.id}`); if (c && (m.views || 0) === 0) { m.views = Number(c); m.viewCount = m.views; } } catch {} } setVideos(mapped); } } } catch {} finally { if (alive) setIsLoadingBackend(false); } }; load(); return () => { alive = false; }; }, []);
  useEffect(() => { loadFollowingFromPhone().then(() => { setVideos(prev => prev.map(v => ({ ...v, isFollowing: isFollowingUser(v.username) }))); }).catch(()=>{}); const unsub = subscribeFollowing(() => { setVideos(prev => prev.map(v => ({ ...v, isFollowing: isFollowingUser(v.username) }))); }); return unsub; }, []);
  useEffect(() => { if (newUploadedVideo) { const uploaded = convertProfilePost({ ...newUploadedVideo, video: newUploadedVideo.videoUri || newUploadedVideo.video, title: newUploadedVideo.caption || newUploadedVideo.title || 'My New Short' }, Date.now()); setVideos(prev => { if (prev.some(v => v.video === uploaded.video && v.caption === uploaded.caption)) return prev; return [uploaded, ...prev]; }); setCurrentIndex(0); setTimeout(() => { try { flatListRef.current?.scrollToOffset({ offset: 0, animated: false }); } catch {} }, 300); } }, [params.newVideo, params.uploadedVideo, params.newShort]);
  const openCommentsForVideo = useCallback((video) => { setSelectedVideo(video); setShowComments(true); }, []);
  const handleCommentAdded = useCallback((newComment) => { const targetId = selectedVideo?.id; if (!targetId) return; setVideos(prev => prev.map(v => String(v.id) === String(targetId) ? { ...v, comments: (typeof v.comments === 'number' ? v.comments : 0) + 1 } : v)); setSelectedVideo(s => s ? { ...s, comments: (typeof s.comments === 'number' ? s.comments : 0) + 1 } : s); }, [selectedVideo]);
  useEffect(() => { if (startIdx > 0 || paramShortId) { const idx = paramShortId && paramShortsList ? paramShortsList.findIndex(x => String(x.id || x._id) === paramShortId) : startIdx; const target = idx >= 0 ? idx : startIdx; if (target > 0) { setTimeout(() => { try { flatListRef.current?.scrollToIndex({ index: target, animated: false }); } catch (e) { } setCurrentIndex(target); }, 300); } } }, []);
  useEffect(() => { if (initialVideo || isFromProfile || newUploadedVideo || isFromVideoDetail) return; setCurrentIndex(0); flatListRef.current?.scrollToOffset({ offset: 0, animated: false }); }, [activeTab]);
  const loadMore = () => { return; };
  const onViewableItemsChanged = useRef(({ viewableItems }) => { if (viewableItems.length > 0) { setCurrentIndex(viewableItems[0].index); const item = viewableItems[0].item; if (item?.type === 'ad-real' && item?.data?.id && !chargedAdIds.current.has(item.data.id)) { chargedAdIds.current.add(item.data.id); chargeForViews(item.data, 1); } } }).current;
  const formatCount = (num) => fmtViews(num);
  const getVideoSendCount = (video) => { if (!video) return 0; const fromStore = sendCounts[String(video.id)]; if (typeof fromStore === 'number') return fromStore; return video.sends ?? video.shares ?? 0; };
  const toggleLike = async (id) => { const video = videos.find(v => v.id === id); const willLike = video ? !video.isLiked : false; setVideos(p => p.map(v => { if (v.id !== id) return v; const newLiked = !v.isLiked; const currentCount = typeof v.likes === 'number' ? v.likes : 0; const newCount = newLiked ? currentCount + 1 : Math.max(0, currentCount - 1); return { ...v, isLiked: newLiked, likes: newCount }; })); if (willLike && video && video.username !== currentUserRef.current.handle) { try { await notifyLiked({ fromName: currentUserRef.current.name, fromUsername: currentUserRef.current.handle, toUsername: video.username, postId: video.id, postTitle: video.caption, postType: 'video', postVideo: video.video, postImage: video.cover, from: 'Shorts' }); } catch {} } try { const res = await fetch(`${API}/videos/${id}/like`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: clean(currentUserRef.current.handle), from: clean(currentUserRef.current.handle), user: clean(currentUserRef.current.handle), willLike, deviceId: deviceIdRef.current, device_id: deviceIdRef.current }) }); const j = await res.json().catch(() => ({})); const nl = Number(j?.likes ?? j?.likeCount ?? j?.post?.likes); if (!isNaN(nl) && nl >= 0) setVideos(prev => prev.map(v => String(v.id) === String(id) ? { ...v, likes: nl, isLiked: j?.liked ?? willLike } : v)); } catch {} };
  const toggleSave = async (id) => { const video = videos.find(v => String(v.id) === String(id)); const willSave = video ? !video.isSaved : true; setVideos(p => p.map(v => v.id === id ? { ...v, isSaved: !v.isSaved } : v)); try { await fetch(`${API}/videos/${id}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: clean(currentUserRef.current.handle), user: clean(currentUserRef.current.handle), willSave, deviceId: deviceIdRef.current }) }); } catch {} };
  const toggleFollow = async (id) => { const video = videos.find(v => v.id === id); if (!video) return; if (isOwnVideo(video, currentUserRef.current)) return; const willFollow = !video.isFollowing; setVideos(p => p.map(v => v.id === id ? { ...v, isFollowing: willFollow } : v)); try { const result = await toggleFollowUser({ id: video.userId || video.id, name: getDisplayName(video), username: video.username, handle: video.username, avatar: video.avatar, photo: video.avatar, bio: 'Following' }, willFollow); setVideos(p => p.map(v => v.id === id ? { ...v, isFollowing: result } : v)); } catch {} if (willFollow && video && video.username !== currentUserRef.current.handle) { try { await notifyFollowed({ fromName: currentUserRef.current.name, fromUsername: currentUserRef.current.handle, toUsername: video.username, from: 'Shorts' }); } catch {} } };
  const handleNotInterested = useCallback(() => { const target = selectedVideo; setShowVideoMenu(false); if (!target) return; setNotInterestedIds(prev => [...prev, target.id]); setVideos(prev => prev.filter(v => v.id !== target.id)); setTimeout(() => { try { flatListRef.current?.scrollToOffset({ offset: height * currentIndex, animated: true }); } catch {} }, 100); Alert.alert('Not Interested', 'Is tarah ke videos kam dikhayenge.'); }, [selectedVideo, currentIndex]);
  const handleReportSubmit = () => { if (!selectedVideo) { setShowReportPage(false); return; } const vidId = selectedVideo.id; setShowReportPage(false); setTimeout(() => setShowReportSuccess(true), 300); setVideos(prev => prev.filter(v => v.id !== vidId)); setReportText(''); fetch(`${API}/videos/${vidId}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: reportReason, details: reportText, reportedBy: clean(currentUserRef.current.handle) }) }).catch(()=>{}); };
  const handleFeedbackSubmit = () => { if (!feedbackText.trim()) { Alert.alert('Feedback', 'Kuch likho toh bhai!'); return; } setShowFeedbackPage(false); setFeedbackText(''); Alert.alert('Feedback Sent', 'Thanks bhai! Tera feedback mil gaya. Team jaldi check karegi.'); };
  const handleDeleteOwnVideo = async () => { if (!selectedVideo) return; Alert.alert('Delete Video', 'Ye video pakka delete karna hai?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { const id = selectedVideo.id; setShowVideoMenu(false); setVideos(prev => prev.filter(v => String(v.id) !== String(id))); try { await fetch(`${API}/videos/${id}`, { method: 'DELETE' }); } catch {} } }]); };
  const openSendScreen = useCallback((video) => {
    if (!video) return;
    const sharedVideo = buildSharedVideo(video);
    try { navigation.navigate('Send', { postId: video.id, postTitle: video.caption || 'Short Video', postLink: video.video || `https://nexo.app/shorts/${video.id}`, postType: 'video', postVideo: video.video, postCover: video.cover, postOwner: video.username, postOwnerAvatar: video.avatar, from: 'Shorts', likes: sharedVideo.likes, comments: sharedVideo.comments, shares: sharedVideo.shares, views: sharedVideo.views, selectedSound: sharedVideo.selectedSound, addedSoundUrl: sharedVideo.addedSoundUrl, originalVol: sharedVideo.originalVol, addedVol: sharedVideo.addedVol, isOriginalMuted: sharedVideo.isOriginalMuted, isAddedMuted: sharedVideo.isAddedMuted, sharedVideo: sharedVideo, sharedPost: sharedVideo, sendVideo: sharedVideo }); } catch (e) { try { navigation.navigate('ChatDetail', { name: getDisplayName(video), username: video.username, sharedVideo: sharedVideo }); } catch (e2) { Alert.alert('Send', 'Send page ka route naam check karo'); } }
  }, [navigation]);
  const filteredVideos = isFromProfile ? videos.filter(v => !notInterestedIds.includes(v.id)) : (activeTab === 'Following' ? videos.filter(v => v.isFollowing && !notInterestedIds.includes(v.id)) : videos.filter(v => !notInterestedIds.includes(v.id)));
  const feedList = useMemo(() => { const list = []; let adIdx = 0; filteredVideos.forEach((v, i) => { list.push({ type: 'video', data: v, key: `video-${v.id}-${i}` }); if ((i + 1) % 9 === 0 && shortsAds.length > 0) { const ad = shortsAds[adIdx % shortsAds.length]; adIdx++; const adKey = `ad-real-${ad.id}-${i}`; if (!hiddenAdIds.includes(adKey)) list.push({ type: 'ad-real', data: ad, key: adKey }); } else if ((i + 1) % 9 === 0 && shortsAds.length === 0) { const adId = `ad-voxo-${Math.floor((i + 1) / 9)}`; if (!hiddenAdIds.includes(adId)) list.push({ type: 'ad', data: { id: adId, brand: 'VOXO' }, key: adId }); } }); return list; }, [filteredVideos, hiddenAdIds, shortsAds]);
  const getSoundLabel = (item) => { const sel = getAddedSoundObj(item); if (sel) return `${sel.title || sel.name || 'Added Sound'}`; return item.sound; };
  const hasAddedSound = (item) => !!getAddedSoundUrl(item);
  const renderItem = ({ item, index }) => {
    const isActive = index === currentIndex;
    if (item.type === 'ad-real') return <RealShortsAdCard ad={item.data} isActive={isActive} isScreenFocused={isScreenFocused} accent={accent} onClose={() => setHiddenAdIds(prev => [...prev, item.key])} onShop={() => Linking.openURL('https://voxo.in').catch(() => Alert.alert(item.data.company || 'Ad', item.data.title || 'Shop Now'))} />;
    if (item.type === 'ad') return <VoxoAdCard accent={accent} onClose={() => setHiddenAdIds(prev => [...prev, item.data.id])} onShop={() => Linking.openURL('https://voxo.in').catch(() => Alert.alert('VOXO', 'voxo.in pe jao - 40% OFF chal raha hai!'))} />;
    const video = item.data;
    const own = isOwnVideo(video, currentUser);
    return (
      <View style={[styles.page, { width, height }]}>
        <VideoPlayer item={video} isActive={isActive} isMuted={isMuted} isScreenFocused={isScreenFocused} onEnded={() => countShortView(video)} onProgress={(cur, dur) => handleVideoProgress(video, cur, dur)} rotateFix={rotateFix} />
        <View style={[styles.top, { paddingTop: Math.max(insets.top, 10) + 4 }]}>
          <View style={styles.topRow}>
            <Pressable onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="arrow-back" size={20} color="white" /></Pressable>
            {!isFromProfile ? (<View style={styles.tabsCenter}>{['For You', 'Following'].map(tab => (<Pressable key={tab} onPress={() => setActiveTab(tab)} style={styles.tab}><Text style={[styles.tabTxt, activeTab === tab && styles.tabActive]}>{tab}</Text>{activeTab === tab && <View style={[styles.underline, { backgroundColor: accent }]} />}</Pressable>))}</View>) : (<View style={styles.tabsCenter}><Text style={[styles.tabTxt, styles.tabActive]}>{fromUsername || 'Shorts'} • {videos.length} Shorts</Text></View>)}
            <Pressable style={styles.topMore} onPress={() => { setSelectedVideo(video); setShowTopMenu(true); }}><Ionicons name="ellipsis-vertical" size={18} color="white" /></Pressable>
          </View>
        </View>
        <Pressable onPress={() => setRotateFix(v => !v)} style={styles.rotateBtn}><Ionicons name="refresh" size={16} color="white" /><Text style={styles.rotateTxt}>{rotateFix ? 'Unrotate' : 'Rotate'}</Text></Pressable>
        <View style={[styles.right, { bottom: RIGHT_GAP + insets.bottom }]}>
          <Pressable style={styles.rItem} onPress={() => {}}><Ionicons name="eye" size={28} color="white" /><Text style={styles.rCount}>{fmtViews(video.views ?? video.viewCount ?? 0)}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => toggleLike(video.id)}><Ionicons name={video.isLiked ? "heart" : "heart-outline"} size={28} color={video.isLiked ? accent : "white"} /><Text style={[styles.rCount, video.isLiked && { color: accent }]}>{typeof video.likes === 'number' ? formatCount(video.likes) : video.likes}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => openCommentsForVideo(video)}><Ionicons name="chatbubble-ellipses-outline" size={27} color="white" /><Text style={styles.rCount}>{typeof video.comments === 'number' ? formatCount(video.comments) : video.comments}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => openSendScreen(video)}><Ionicons name="paper-plane-outline" size={26} color="white" /><Text style={styles.rCount}>{formatCount(getVideoSendCount(video))}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => toggleSave(video.id)}><Ionicons name={video.isSaved ? "bookmark" : "bookmark-outline"} size={27} color={video.isSaved ? accent : "white"} /><Text style={[styles.rCount, video.isSaved && { color: accent }]}>{video.isSaved ? 'Saved' : 'Save'}</Text></Pressable>
          <Pressable style={styles.rItem} onPress={() => { setSelectedVideo(video); setShowVideoMenu(true); }}><View style={styles.rMore}><Ionicons name="ellipsis-horizontal" size={16} color="white" /></View></Pressable>
          <View style={styles.gapBetween} />
          <Pressable style={styles.soundBox} onPress={() => Alert.alert('Sound', getSoundLabel(video))}><Image source={{ uri: video.cover }} style={styles.soundBoxImg} /><View style={styles.soundBoxIcon}><Ionicons name="musical-notes" size={11} color="white" /></View></Pressable>
        </View>
        <View style={[styles.bottom, { bottom: BOTTOM_GAP + insets.bottom }]}>
          <View style={styles.bRow1}>
            <Pressable onPress={() => goToUserProfile(video)}><Image source={{ uri: video.avatar }} style={styles.bAvatar} /></Pressable>
            <Pressable onPress={() => goToUserProfile(video)} style={{ flexShrink: 1, marginLeft: 8 }}><Text style={styles.bUser} numberOfLines={1}>{getDisplayName(video)}</Text><Text style={styles.bHandle} numberOfLines={1}>{own ? '@you • You' : getDisplayHandle(video)}</Text></Pressable>
            {own ? (<View style={[styles.followNew, styles.youBadge]}><Ionicons name="checkmark-circle" size={13} color="white" /><Text style={styles.followNewTxt}>You</Text></View>) : (<Pressable onPress={() => toggleFollow(video.id)} style={[styles.followNew, video.isFollowing ? styles.followingNew : { backgroundColor: accent, shadowColor: accent, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.4, shadowRadius: 6, elevation: 4 }]}>{video.isFollowing ? <Ionicons name="checkmark" size={13} color="white" /> : <Ionicons name="add" size={13} color="white" />}<Text style={styles.followNewTxt}>{video.isFollowing ? 'Following' : 'Follow'}</Text></Pressable>)}
          </View>
          {!!video.caption && <Text style={styles.bCap} numberOfLines={2}>{video.caption}</Text>}
          <View style={styles.bSoundRow}><Ionicons name="musical-notes-outline" size={14} color="white" /><Text style={styles.bSound} numberOfLines={1}>{getSoundLabel(video)}</Text>{hasAddedSound(video) && (<View style={[styles.addedBadge, { backgroundColor: accent }]}><Text style={styles.addedBadgeTxt}>ADDED</Text></View>)}</View>
        </View>
      </View>
    );
  };
  if (isLoadingBackend && videos.length === 0 && !isFromProfile && !initialVideo) { return <SafeAreaView style={[styles.safe, { justifyContent: 'center', alignItems: 'center' }]} edges={[]}><ActivityIndicator size="large" color={accent} /><Text style={{ color: 'white', marginTop: 12 }}>Shorts loading...</Text></SafeAreaView>; }
  if (videos.length === 0 && !isFromProfile && !initialVideo && !newUploadedVideo) { return <SafeAreaView style={[styles.safe, { justifyContent: 'center', alignItems: 'center', padding: 24 }]} edges={[]}><Ionicons name="videocam-outline" size={56} color="#555" /><Text style={{ color: 'white', fontSize: 18, fontWeight: '800', marginTop: 12, textAlign: 'center' }}>No Shorts Yet</Text><Text style={{ color: '#888', textAlign: 'center', marginTop: 8 }}>Abhi koi Shorts upload nahi hua.{'\n'}Pehla Short upload karo!</Text><Pressable onPress={() => navigation?.goBack?.()} style={{ backgroundColor: accent, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, marginTop: 16 }}><Text style={{ color: 'white', fontWeight: '800' }}>Back</Text></Pressable></SafeAreaView>; }
  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      <StatusBar barStyle="light-content" backgroundColor="#000" translucent />
      <FlatList ref={flatListRef} data={feedList} renderItem={renderItem} keyExtractor={(item) => item.key} pagingEnabled snapToInterval={height} decelerationRate="fast" showsVerticalScrollIndicator={false} onViewableItemsChanged={onViewableItemsChanged} viewabilityConfig={{ itemVisiblePercentThreshold: 80 }} onEndReached={loadMore} onEndReachedThreshold={0.5} getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })} initialScrollIndex={startIdx > 0 && startIdx < feedList.length ? startIdx : 0} onScrollToIndexFailed={() => { }} maxToRenderPerBatch={1} windowSize={3} initialNumToRender={1} removeClippedSubviews={false} />
      <Modal visible={showTopMenu} transparent animationType="slide" onRequestClose={() => setShowTopMenu(false)}><Pressable style={styles.modalBg} onPress={() => setShowTopMenu(false)}><View style={styles.modalBox}><View style={styles.modalHandle} /><Text style={styles.modalTitle}>Nexo Settings</Text><ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Pressable style={styles.modalRow} onPress={() => { setShowTopMenu(false); setTimeout(() => setShowQualityPage(true), 300); }}><Ionicons name="videocam-outline" size={20} color="white" /><Text style={styles.modalTxt}>Video Quality - {quality}</Text><Ionicons name="chevron-forward" size={16} color="#888" /></Pressable>
        <View style={styles.modalRow}><Ionicons name={isMuted ? "volume-mute-outline" : "volume-high-outline"} size={20} color="white" /><Text style={styles.modalTxt}>Mute All Videos</Text><Switch value={isMuted} onValueChange={setIsMuted} trackColor={{ true: accent }} /></View>
        <View style={styles.modalRow}><Ionicons name="cellular-outline" size={20} color="white" /><Text style={styles.modalTxt}>Data Saver</Text><Switch value={dataSaver} onValueChange={setDataSaver} trackColor={{ true: accent }} /></View>
        <Pressable style={styles.modalRow} onPress={goToNotifications}><Ionicons name="notifications-outline" size={20} color="white" /><Text style={styles.modalTxt}>Notifications</Text><Ionicons name="chevron-forward" size={16} color="#888" /></Pressable>
        <Pressable style={[styles.modalRow, { borderBottomWidth: 0 }]} onPress={() => { setShowTopMenu(false); setTimeout(() => setShowFeedbackPage(true), 300); }}><Ionicons name="chatbubble-ellipses-outline" size={20} color="white" /><Text style={styles.modalTxt}>Feedback & Help</Text><Ionicons name="chevron-forward" size={16} color="#888" /></Pressable>
      </ScrollView><View style={styles.modalBottomSpacer} /></View></Pressable></Modal>
      <Modal visible={showQualityPage} transparent animationType="slide" onRequestClose={() => setShowQualityPage(false)}><Pressable style={styles.modalBg} onPress={() => setShowQualityPage(false)}><View style={styles.modalBox}><View style={styles.modalHandle} /><Text style={styles.modalTitle}>Video Quality</Text><ScrollView showsVerticalScrollIndicator={false}>{['Auto', '480p', '720p', '1080p'].map(q => (<Pressable key={q} style={styles.modalRow} onPress={() => { setQuality(q); setShowQualityPage(false); }}><Text style={[styles.modalTxt, quality === q && { color: accent }]}>{q}</Text>{quality === q && <Ionicons name="checkmark" size={18} color={accent} />}</Pressable>))}</ScrollView><View style={styles.modalBottomSpacer} /></View></Pressable></Modal>
      <Modal visible={showVideoMenu} transparent animationType="slide" onRequestClose={() => setShowVideoMenu(false)}><Pressable style={styles.modalBg} onPress={() => setShowVideoMenu(false)}><View style={styles.modalBox}><View style={styles.modalHandle} /><Text style={styles.modalTitle}>{selectedVideo && isOwnVideo(selectedVideo, currentUser) ? 'Your Video' : 'Video Options'}</Text><ScrollView showsVerticalScrollIndicator={false}>
        {selectedVideo && isOwnVideo(selectedVideo, currentUser) ? (<><Pressable style={styles.modalRow} onPress={() => { setShowVideoMenu(false); setTimeout(() => setShowSpeedPage(true), 300); }}><Ionicons name="speedometer-outline" size={20} color="white" /><Text style={styles.modalTxt}>Playback Speed - {speed}</Text><Ionicons name="chevron-forward" size={16} color="#888" /></Pressable><Pressable style={styles.modalRow} onPress={() => { setShowVideoMenu(false); setRotateFix(v => !v); }}><Ionicons name="refresh-outline" size={20} color="white" /><Text style={styles.modalTxt}>{rotateFix ? 'Video ko seedha karo - Unrotate' : 'Video tedha hai? Rotate karo'}</Text></Pressable><Pressable style={styles.modalRow} onPress={() => { setShowVideoMenu(false); if (selectedVideo) toggleSave(selectedVideo.id); }}><Ionicons name="bookmark-outline" size={20} color="white" /><Text style={styles.modalTxt}>Save Video</Text></Pressable><Pressable style={[styles.modalRow, { borderBottomWidth: 0 }]} onPress={handleDeleteOwnVideo}><Ionicons name="trash-outline" size={20} color="#FF3B30" /><Text style={[styles.modalTxt, { color: '#FF3B30' }]}>Delete My Video</Text></Pressable></>) : (<><Pressable style={styles.modalRow} onPress={() => { setShowVideoMenu(false); setTimeout(() => setShowSpeedPage(true), 300); }}><Ionicons name="speedometer-outline" size={20} color="white" /><Text style={styles.modalTxt}>Playback Speed - {speed}</Text><Ionicons name="chevron-forward" size={16} color="#888" /></Pressable><Pressable style={styles.modalRow} onPress={() => { setShowVideoMenu(false); setTimeout(() => setShowReportPage(true), 300); }}><Ionicons name="flag-outline" size={20} color="white" /><Text style={styles.modalTxt}>Report Video</Text><Ionicons name="chevron-forward" size={16} color="#888" /></Pressable><Pressable style={styles.modalRow} onPress={handleNotInterested}><Ionicons name="eye-off-outline" size={20} color="white" /><Text style={styles.modalTxt}>Not Interested</Text></Pressable><Pressable style={[styles.modalRow, { borderBottomWidth: 0 }]} onPress={() => { setShowVideoMenu(false); if (selectedVideo) toggleSave(selectedVideo.id); }}><Ionicons name="bookmark-outline" size={20} color="white" /><Text style={styles.modalTxt}>Save Video</Text></Pressable></>)}
      </ScrollView><View style={styles.modalBottomSpacer} /></View></Pressable></Modal>
      <Modal visible={showSpeedPage} transparent animationType="slide" onRequestClose={() => setShowSpeedPage(false)}><Pressable style={styles.modalBg} onPress={() => setShowSpeedPage(false)}><View style={styles.modalBox}><View style={styles.modalHandle} /><Text style={styles.modalTitle}>Playback Speed</Text><ScrollView showsVerticalScrollIndicator={false}>{['0.5x', '1x', '1.5x', '2x'].map(s => (<Pressable key={s} style={styles.modalRow} onPress={() => { setSpeed(s); setShowSpeedPage(false); }}><Text style={[styles.modalTxt, speed === s && { color: accent }]}>{s}</Text>{speed === s && <Ionicons name="checkmark" size={18} color={accent} />}</Pressable>))}</ScrollView><View style={styles.modalBottomSpacer} /></View></Pressable></Modal>
      <Modal visible={showFeedbackPage} transparent animationType="slide" onRequestClose={() => setShowFeedbackPage(false)}><Pressable style={styles.modalBg} onPress={() => setShowFeedbackPage(false)}><View style={[styles.modalBox, { maxHeight: '88%' }]}><View style={styles.modalHandle} /><ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={styles.modalTitle}>Feedback & Help</Text><Pressable onPress={() => setShowFeedbackPage(false)} style={styles.closeBtn}><Ionicons name="close" size={16} color="white" /></Pressable></View><Text style={{ color: '#A1A1AA', fontSize: 13, marginBottom: 14 }}>Koi bug hai, ya naya feature chahiye? Hume batao.</Text><Text style={styles.sectionTitle}>Kis baare me hai?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{FEEDBACK_TYPES.map(t => (<Pressable key={t} onPress={() => setFeedbackType(t)} style={[styles.chip, feedbackType === t && { backgroundColor: accent, borderColor: accent }]}><Text style={[styles.chipTxt, feedbackType === t && { color: '#fff' }]}>{t}</Text></Pressable>))}</View><Text style={[styles.sectionTitle, { marginTop: 16 }]}>Apna Feedback Likho</Text><TextInput value={feedbackText} onChangeText={setFeedbackText} placeholder="Yaha apna feedback likho..." placeholderTextColor="#666" multiline style={styles.bigInput} /><Pressable onPress={handleFeedbackSubmit} style={[styles.bigBtn, { backgroundColor: accent }]}><Text style={styles.bigBtnTxt}>Send Feedback</Text></Pressable><Text style={{ color: '#666', fontSize: 11, textAlign: 'center', marginTop: 10 }}>NEXO Support • support@nexo.app</Text></ScrollView><View style={styles.modalBottomSpacer} /></View></Pressable></Modal>
      <Modal visible={showReportPage} transparent animationType="slide" onRequestClose={() => setShowReportPage(false)}><Pressable style={styles.modalBg} onPress={() => setShowReportPage(false)}><View style={[styles.modalBox, { maxHeight: '88%' }]}><View style={styles.modalHandle} /><ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={styles.modalTitle}>Report Video</Text><Pressable onPress={() => setShowReportPage(false)} style={styles.closeBtn}><Ionicons name="close" size={16} color="white" /></Pressable></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#121212', padding: 10, borderRadius: 12, marginBottom: 12 }}><Image source={{ uri: selectedVideo?.avatar }} style={{ width: 34, height: 34, borderRadius: 17 }} /><View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>{selectedVideo ? getDisplayName(selectedVideo) : ''}</Text><Text style={{ color: '#888', fontSize: 11 }} numberOfLines={1}>{selectedVideo?.caption}</Text></View></View><Text style={styles.sectionTitle}>Reason Chuno</Text><View>{REPORT_REASONS.map(r => (<Pressable key={r} onPress={() => setReportReason(r)} style={styles.modalRow}><Text style={[styles.modalTxt, reportReason === r && { color: accent }]}>{r}</Text>{reportReason === r ? <View style={[styles.radioOn, { backgroundColor: accent }]}><Ionicons name="checkmark" size={12} color="#fff" /></View> : <View style={styles.radioOff} />}</Pressable>))}</View><TextInput value={reportText} onChangeText={setReportText} placeholder="Detail me batao (optional)..." placeholderTextColor="#666" multiline style={[styles.bigInput, { height: 80 }]} /><Pressable onPress={handleReportSubmit} style={[styles.bigBtn, { backgroundColor: '#FF3B30' }]}><Text style={styles.bigBtnTxt}>Submit Report</Text></Pressable><Text style={{ color: '#666', fontSize: 11, textAlign: 'center', marginTop: 10 }}>Report private rahega. User ko pata nahi chalega.</Text></ScrollView><View style={styles.modalBottomSpacer} /></View></Pressable></Modal>
      <Modal visible={showReportSuccess} transparent animationType="fade" onRequestClose={() => setShowReportSuccess(false)}><View style={styles.successBg}><View style={styles.successBox}><View style={[styles.successIcon, { backgroundColor: '#22C55E' }]}><Ionicons name="checkmark" size={28} color="#fff" /></View><Text style={styles.successTitle}>Report Submitted!</Text><Text style={styles.successSub}>Thanks bhai! Tera report mil gaya.{'\n'}Reason: {reportReason}{'\n'}Humari team 24hr me check karegi.</Text><Pressable onPress={() => setShowReportSuccess(false)} style={[styles.bigBtn, { backgroundColor: accent, width: '100%' }]}><Text style={styles.bigBtnTxt}>Done</Text></Pressable></View></View></Modal>
      <CommentsSheet visible={showComments} onClose={() => setShowComments(false)} videoId={selectedVideo?.id || selectedVideo?.postId} postId={selectedVideo?.id || selectedVideo?.postId} videoTitle={selectedVideo?.caption || selectedVideo?.title || 'Short Video'} videoOwnerName={selectedVideo ? getDisplayName(selectedVideo) : 'User'} videoOwnerUsername={selectedVideo?.username || selectedVideo?.handle || '@user'} navigation={navigation} onCommentAdded={handleCommentAdded} />
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  page: { flex: 1, backgroundColor: '#000', overflow: 'hidden' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, paddingTop: 34 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10 },
  backBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', zIndex: 2 },
  tabsCenter: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 20, zIndex: 1 },
  tab: { alignItems: 'center', paddingVertical: 3 },
  tabTxt: { color: 'rgba(255,255,255,0.7)', fontSize: 15, fontWeight: '600' },
  tabActive: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  underline: { width: 26, height: 2.5, borderRadius: 2, marginTop: 4 },
  topMore: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', zIndex: 2 },
  rotateBtn: { position: 'absolute', top: 78, right: 10, zIndex: 11, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  rotateTxt: { color: 'white', fontSize: 10, fontWeight: '700' },
  right: { position: 'absolute', right: 10, bottom: 20, alignItems: 'center', gap: 12, zIndex: 10 },
  rItem: { alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  rAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'white' },
  rPlus: { width: 18, height: 18, borderRadius: 9, backgroundColor: 'white', justifyContent: 'center', alignItems: 'center', marginTop: -9, borderWidth: 1, borderColor: 'black' },
  rCount: { color: 'white', fontSize: 11, fontWeight: '700', marginTop: 2, textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  rMore: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.2, borderColor: 'white', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  gapBetween: { height: 8 },
  soundBox: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.85)', overflow: 'hidden', backgroundColor: '#1A1A1A', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 8 },
  soundBoxImg: { width: '100%', height: '100%' },
  soundBoxIcon: { position: 'absolute', bottom: 2, right: 2, width: 14, height: 14, borderRadius: 7, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  bottom: { position: 'absolute', left: 12, right: 68, bottom: 15, zIndex: 9 },
  bRow1: { flexDirection: 'row', alignItems: 'center' },
  bAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: 'white' },
  bUser: { color: 'white', fontSize: 14, fontWeight: '800', flexShrink: 1, textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  bHandle: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '600' },
  followNew: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, marginLeft: 8 },
  followingNew: { backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  youBadge: { backgroundColor: 'rgba(255,255,255,0.22)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  followNewTxt: { color: 'white', fontSize: 12, fontWeight: '800' },
  bCap: { color: 'white', fontSize: 13, lineHeight: 18, marginTop: 8, textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  bSoundRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  bSound: { color: 'white', fontSize: 12, fontWeight: '600', flex: 1, textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  addedBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  addedBadgeTxt: { color: 'white', fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
  adPage: { flex: 1, backgroundColor: '#0A0A0A', justifyContent: 'space-between' },
  adOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  adGradient: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  adTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 44, zIndex: 2 },
  adTopShort: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingTop: 34, zIndex: 11 },
  adSponsored: { backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 16 },
  adSponsoredShort: { backgroundColor: 'rgba(0,0,0,0.45)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 16 },
  adSponsoredTxt: { color: 'white', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  adClose: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  adCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, zIndex: 2 },
  voxoLogo: { width: 72, height: 72, borderRadius: 20, justifyContent: 'center', alignItems: 'center', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 10 },
  voxoLogoTxt: { color: 'white', fontSize: 36, fontWeight: '900' },
  voxoName: { color: 'white', fontSize: 32, fontWeight: '900', letterSpacing: 5, marginTop: 14 },
  voxoTag: { color: '#D8B4FE', fontSize: 14, fontWeight: '600', marginTop: 5 },
  voxoDesc: { color: 'white', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 14, fontWeight: '600' },
  voxoPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  voxoOldPrice: { color: '#AAA', fontSize: 14, textDecorationLine: 'line-through' },
  voxoPrice: { color: 'white', fontSize: 22, fontWeight: '900' },
  voxoOff: { backgroundColor: '#FF3B30', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7 },
  voxoOffTxt: { color: 'white', fontSize: 10, fontWeight: '800' },
  adBottom: { paddingHorizontal: 16, paddingBottom: 20, zIndex: 2 },
  shopBtn: { height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  shopBtnShort: { height: 40, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10, paddingHorizontal: 14, alignSelf: 'flex-start' },
  shopBtnTxt: { color: 'white', fontSize: 13, fontWeight: '800' },
  learnBtn: { height: 42, borderRadius: 14, borderWidth: 1.5, borderColor: 'white', justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  learnBtnTxt: { color: 'white', fontSize: 13, fontWeight: '700' },
  adSmall: { color: 'rgba(255,255,255,0.7)', fontSize: 10, textAlign: 'center', marginTop: 8 },
  adSmallShort: { color: 'rgba(255,255,255,0.7)', fontSize: 10, marginTop: 6 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#1A1A1A', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingTop: 12, paddingBottom: 36, maxHeight: '85%', overflow: 'hidden' },
  modalBottomSpacer: { height: 28 },
  modalHandle: { width: 36, height: 4, backgroundColor: '#555', borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  modalTitle: { color: 'white', fontSize: 15, fontWeight: '700', marginBottom: 12 },
  modalRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 4, borderBottomWidth: 0.5, borderBottomColor: '#2A2A2A' },
  modalTxt: { color: 'white', fontSize: 13, flex: 1, lineHeight: 18 },
  closeBtn: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#2A2A2A', justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { color: 'white', fontWeight: '700', fontSize: 12, marginTop: 12, marginBottom: 8 },
  chip: { borderWidth: 1, borderColor: '#333', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, backgroundColor: '#121212' },
  chipTxt: { color: '#AAA', fontSize: 11, fontWeight: '600' },
  bigInput: { backgroundColor: '#121212', borderRadius: 10, padding: 12, color: 'white', fontSize: 13, height: 100, textAlignVertical: 'top', borderWidth: 1, borderColor: '#2A2A2A' },
  bigBtn: { height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 14 },
  bigBtnTxt: { color: 'white', fontWeight: '800', fontSize: 14 },
  radioOn: { width: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  radioOff: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#666' },
  successBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  successBox: { backgroundColor: '#1A1A1A', width: '100%', borderRadius: 18, padding: 20, alignItems: 'center' },
  successIcon: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  successTitle: { color: 'white', fontSize: 18, fontWeight: '800', textAlign: 'center' },
  successSub: { color: '#A1A1AA', fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 17 },
});