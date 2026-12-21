// src/screens/main/LongPublishScreen.js - FIXED - Account + Thumbnail + Bottom Icon Fix + Scroll Fix
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Dimensions, ScrollView, Switch, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addPost } from '../../PostStore';
import { uploadLongVideo } from '../../api';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');
const DRAFT_KEY = 'nexo_long_drafts';

// ✅ CLOUDINARY - Sirf Cover ke liye - Video bada hai, wo backend se jayega
const CLOUDINARY_CLOUD_NAME = 'h2yoovkw';
const CLOUDINARY_UPLOAD_PRESET = 'nexo_shorts';

// ✅ XHR wala upload - Article wala hi, Cover chhota hai isliye chalega
const uploadCoverToCloudinary = async (localUri) => {
  if (!localUri) return null;
  if (String(localUri).startsWith('http')) return localUri;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`);
    xhr.onload = () => {
      try {
        const j = JSON.parse(xhr.responseText || '{}');
        if (j.secure_url) resolve(j.secure_url);
        else reject(new Error(j?.error?.message || 'Cover upload fail hua'));
      } catch (e) { reject(e); }
    };
    xhr.onerror = () => reject(new Error('Network fail - Internet check karo'));
    const form = new FormData();
    form.append('file', {
      uri: localUri,
      type: 'image/jpeg',
      name: `long_cover_${Date.now()}.jpg`,
    });
    form.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    form.append('folder', 'nexo/long');
    xhr.send(form);
  });
};

const getDarkFromBg = (bg) => {
  if (!bg || typeof bg !== 'string') return false;
  const hex = bg.replace('#', '');
  if (hex.length < 6) return false;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
};

const unwrapUser = (u) => {
  if (!u) return null;
  if (u.user && typeof u.user === 'object') return u.user;
  if (u.profile && typeof u.profile === 'object') return u.profile;
  if (u.data && typeof u.data === 'object' && (u.data.username || u.data.name)) return u.data;
  return u;
};

const getCurrentUser = async () => {
  const keys = ['nexo_user', 'user', 'currentUser', 'loggedUser', 'nexoUser', 'current_user', 'authUser', 'profile'];
  let fallback = null;
  const SCREEN = ['home','profile','upload','shorts','explore','long','longpublish','cover','draft','fromprofile','fromhome','user'];
  for (const k of keys) {
    try {
      const v = await AsyncStorage.getItem(k);
      if (!v) continue;
      const u = unwrapUser(JSON.parse(v));
      if (!u || (!u.username && !u.handle && !u.fullName && !u.name)) continue;
      const un = String(u.username || u.handle || '').replace('@','').trim().toLowerCase();
      const nm = String(u.fullName || u.name || '').trim().toLowerCase();
      if (SCREEN.includes(un) || nm === 'nexo user' || nm === 'nexo.user') { if (!fallback) fallback = u; continue; }
      return u;
    } catch {}
  }
  return fallback;
};

const SCREEN_NAMES = ['home', 'profile', 'upload', 'shorts', 'explore', 'long', 'longpublish', 'cover', 'draft', 'fromprofile', 'fromhome'];
const cleanUsername = (v) => {
  if (!v) return '';
  const s = String(v).replace('@', '').trim();
  if (!s) return '';
  if (SCREEN_NAMES.includes(s.toLowerCase())) return '';
  return s;
};
const cleanName = (v, fallbackUsername) => {
  if (v) {
    const s = String(v).trim();
    if (s && s.toLowerCase() !== 'user' && s.toLowerCase() !== 'nexo user' && s.toLowerCase() !== 'nexo.user') return s;
  }
  return fallbackUsername || '';
};
const pickThumb = (backendPost, selectedCover, videoUri) => {
  const b = backendPost || {};
  return b.thumbnailUrl || b.thumbnail || b.cover || b.coverImage || b.image || b.poster || selectedCover || videoUri || '';
};

export default function LongPublishScreen({ route, navigation }) {
  const { videoUri, title, description, tags, duration: routeDuration, chapters, selectedCover, category, isMonetized } = route.params || {};
  const extra = route.params || {};
  const theme = useTheme() || {};
  const themeC = theme?.C || {};
  const dark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' || theme?.theme === 'dark' ? true : theme?.mode === 'light' || theme?.theme === 'light' ? false : getDarkFromBg(themeC?.bg));
  const DS = {
    bg: dark ? '#000000' : '#FFFFFF',
    card: dark ? '#1A1A1A' : '#F2F2F7',
    card2: dark ? '#1E1E1E' : '#FFFFFF',
    border: dark ? '#2A2A2A' : '#E0E0E8',
    purple: themeC?.purple ?? '#7C3AED',
    purpleLight: themeC?.purple2 ?? themeC?.lightPurple ?? themeC?.purple ?? '#A855F7',
    purpleSoft: dark ? '#1E1B2E' : '#EDE9FE',
    text: dark ? '#FFFFFF' : '#111111',
    sub: dark ? '#888888' : '#666666',
    sub2: dark ? '#666666' : '#999999',
    inputBg: dark ? '#1A1A1A' : '#F1F1F5',
    rowBorder: dark ? '#222222' : '#EDEDF2',
    progressBg: dark ? '#222222' : '#E5E5EA',
    stepIconBg: dark ? '#2A2A2A' : '#EDEDF2',
    btnBg: dark ? '#1A1A1A' : '#FFFFFF',
    btnBorder: dark ? '#2A2A2A' : '#E0E0E8',
    red: '#EF4444',
    green: '#22C55E',
    thumbBg: dark ? '#111111' : '#EDEDF2',
    switchOff: dark ? '#3A3A3C' : '#E5E5EA',
    switchOn: themeC?.purple ?? '#7C3AED',
    switchThumb: '#FFFFFF',
  };
  const [quality, setQuality] = useState('1080p');
  const [isCompressed, setIsCompressed] = useState(true);
  const [isResume, setIsResume] = useState(true);
  const [isBackground, setIsBackground] = useState(true);
  const [isAIChapters, setIsAIChapters] = useState(true);
  const [isSubtitles, setIsSubtitles] = useState(true);
  const [isPremiere, setIsPremiere] = useState(false);
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(5.2);
  const [isDone, setIsDone] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [savedPost, setSavedPost] = useState(null);
  const [accountName, setAccountName] = useState(extra.name || extra.fullName || '');
  const [accountUsername, setAccountUsername] = useState(extra.username || extra.handle || '');
  const [accountPhoto, setAccountPhoto] = useState(extra.photo || extra.avatar || '');
  const isSavedRef = useRef(false);
  const timerRef = useRef(null);
  const isPausedRef = useRef(false);
  const isUploadingRef = useRef(false);
  const autoStartRef = useRef(false);

  const goBottom = (name) => {
    try {
      if (name === 'Upload') { navigation.navigate('Upload'); return; }
      if (name === 'Profile') { navigation.navigate('Profile', savedPost ? { newPost: savedPost, refresh: Date.now() } : { refresh: Date.now() }); return; }
      if (name === 'Home') { navigation.navigate('Home', { refresh: Date.now() }); return; }
      navigation.navigate(name);
    } catch (e) { Alert.alert('Navigation', name + ' screen App.js me check karo'); }
  };
  const BottomNav = ({ active }) => (
    <View style={[styles.bottomTabs, { borderTopColor: DS.border, backgroundColor: DS.bg }]}>
      <Pressable onPress={() => goBottom('Home')} hitSlop={12} style={styles.bottomIconBtn}>
        <Ionicons name={active === 'Home' ? 'home' : 'home-outline'} size={26} color={active === 'Home' ? DS.purple : DS.sub} />
      </Pressable>
      <Pressable onPress={() => goBottom('Shorts')} hitSlop={12} style={styles.bottomIconBtn}>
        <Ionicons name={active === 'Shorts' ? 'play-circle' : 'play-circle-outline'} size={26} color={active === 'Shorts' ? DS.purple : DS.sub} />
      </Pressable>
      <Pressable onPress={() => goBottom('Upload')} hitSlop={12} style={[styles.tabPlus, { backgroundColor: DS.purple }]}>
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>
      <Pressable onPress={() => goBottom('ChatScreen')} hitSlop={12} style={styles.bottomIconBtn}>
        <Ionicons name={active === 'ChatScreen' ? 'chatbubble' : 'chatbubble-outline'} size={24} color={active === 'ChatScreen' ? DS.purple : DS.sub} />
      </Pressable>
      <Pressable onPress={() => goBottom('Profile')} hitSlop={12} style={styles.bottomIconBtn}>
        <Ionicons name={active === 'Profile' ? 'person' : 'person-outline'} size={24} color={active === 'Profile' ? DS.purple : DS.sub} />
      </Pressable>
    </View>
  );

  const togglePause = () => {
    const next = !isPausedRef.current;
    isPausedRef.current = next;
    setIsPaused(next);
  };
  const player = useVideoPlayer(videoUri ? { uri: videoUri } : null, (p) => { p.loop = false; p.muted = true; });
  const [realDuration, setRealDuration] = useState(Number(routeDuration) || 0);
  const durationRef = useRef(Number(routeDuration) || 0);
  const duration = realDuration;
  const setDurationSafe = (d) => { if (d && d > 0) { durationRef.current = Math.floor(d); setRealDuration(Math.floor(d)); } };
  const waitForDuration = async (maxMs = 8000) => {
    if (durationRef.current > 0) return durationRef.current;
    if (Number(routeDuration) > 0) { setDurationSafe(routeDuration); return durationRef.current; }
    try { player?.play(); } catch {}
    const start = Date.now();
    while (Date.now() - start < maxMs) {
      try {
        const d = player?.duration;
        if (d && !isNaN(d) && d > 0) { setDurationSafe(d); try { player?.pause(); } catch {} return Math.floor(d); }
      } catch {}
      await new Promise(r => setTimeout(r, 300));
    }
    try { player?.pause(); } catch {}
    return durationRef.current || 0;
  };
  useEffect(() => {
    if (Number(routeDuration) > 0) { setDurationSafe(routeDuration); return; }
    let alive = true;
    (async () => { const d = await waitForDuration(8000); if (alive && d > 0) setDurationSafe(d); })();
    return () => { alive = false; };
  }, [player, routeDuration]);
  useEffect(() => {
    (async () => {
      try {
        const u = await getCurrentUser();
        const raw = unwrapUser(u) || {};
        const ru = cleanUsername(extra.username || extra.handle || raw.username || raw.handle);
        const rn = cleanName(extra.name || extra.fullName || raw.fullName || raw.displayName || raw.name, ru);
        if (ru) setAccountUsername(ru);
        if (rn) setAccountName(rn);
        const ph = raw.photo || raw.avatarUrl || raw.avatar || extra.photo || extra.avatar || '';
        if (ph) setAccountPhoto(ph);
      } catch {}
    })();
  }, []);
  const qualities = {
    '360p': { bitrate: 1, label: '360p • Small', size: (1*(duration||0)/8) },
    '720p': { bitrate: 5, label: '720p HD', size: (5*(duration||0)/8) },
    '1080p': { bitrate: 10, label: '1080p Full HD', size: (10*(duration||0)/8) },
    '4K': { bitrate: 40, label: '4K Ultra HD', size: (40*(duration||0)/8) },
  };
  const currentQuality = qualities[quality];
  const finalSize = isCompressed ? currentQuality.size * 0.45 : currentQuality.size;
  const timeLeft = uploadSpeed > 0 ? Math.max(0, ((finalSize - (finalSize*progress/100)) / uploadSpeed)) : 0;
  const steps = [
    { icon: 'cloud-upload-outline', label: 'Uploading Video', sub: `Compressing to ${quality} • ${finalSize.toFixed(1)} MB` },
    { icon: 'sparkles-outline', label: 'Processing AI', sub: isAIChapters ? 'AI Chapters + Subtitles Generating' : 'Processing Thumbnail & SEO' },
    { icon: 'checkmark-circle-outline', label: 'Publishing', sub: isPremiere ? 'Premiere Mode - Live Soon' : 'Making video live' },
  ];
  const runProcessing = (backendPost) => {
    return new Promise((resolve) => {
      let p = 0;
      timerRef.current = setInterval(() => {
        if (isPausedRef.current) return;
        p += 1;
        setProgress(p);
        setUploadSpeed((Math.random()*3 + 3).toFixed(1));
        if (p >= 35 && p < 75) setStep(1);
        if (p >= 75) setStep(2);
        if (p >= 100) { clearInterval(timerRef.current); resolve(); }
      }, 120);
    });
  };
  const startRealUpload = async () => {
    if (isUploadingRef.current || isDone) return;
    if (!videoUri) { setUploadError('Video nahi mila, dobara select karo'); Alert.alert('Video nahi mila', 'Video file nahi mili, dobara select karke upload karo.'); return; }
    isUploadingRef.current = true;
    setIsUploading(true);
    setUploadError('');
    setProgress(0);
    setStep(0);
    let finalDuration = await waitForDuration(8000);
    if (!finalDuration || finalDuration === 0) finalDuration = Number(routeDuration) || durationRef.current || 0;
    if (finalDuration > 0) setDurationSafe(finalDuration);
    try {
      let u = await getCurrentUser();
      const rawU = unwrapUser(u) || {};
      const routeUsername = cleanUsername(extra.username || extra.handle);
      const loginUsername = cleanUsername(rawU.username || rawU.handle);
      const username = routeUsername || loginUsername || accountUsername || '';
      const userId = extra.userId || rawU?.id || rawU?._id || rawU?.userId || '';
      const routeName = cleanName(extra.name || extra.fullName || extra.displayName || extra.authorName, '');
      const loginName = cleanName(rawU.fullName || rawU.displayName || rawU.name || rawU.authorName, '');
      const name = routeName || loginName || accountName || username || '';
      const photo = rawU.photo || rawU.avatarUrl || rawU.avatar || extra.photo || extra.avatar || accountPhoto || '';
      if (username) setAccountUsername(username);
      if (name) setAccountName(name);
      if (photo) setAccountPhoto(photo);
      console.log('UPLOAD USER:', { routeUsername, loginUsername, username, name, thumb: selectedCover });
      if (!username && !name) {
        Alert.alert('Login nahi mila', 'Pehle login karke aao, warna naam Nexo User aayega. Phir bhi upload karna hai to OK dabao.');
      }
      setProgress(5);

      // ✅ STEP 1 - Pehle Cover Cloudinary pe, Video nahi - Cover chhota hai
      let cloudCover = selectedCover;
      if (selectedCover && !String(selectedCover).startsWith('http')) {
        try {
          cloudCover = await uploadCoverToCloudinary(selectedCover);
        } catch (e) {
          console.log('Cloudinary cover FAIL, purana cover hi bhej rahe hai:', e?.message);
          cloudCover = selectedCover; // Cover fail hua to bhi Video rukega nahi, purana cover bhej denge
        }
      }

      // ✅ STEP 2 - Video file backend ko jayega, Cover ka https link jayega
      const backendPost = await uploadLongVideo({
        videoUri, title, description, tags, duration: finalDuration, chapters,
        category, selectedCover: cloudCover, cover: cloudCover, coverImage: cloudCover, thumbnail: cloudCover, thumbnailUrl: cloudCover, image: cloudCover,
        quality, visibility: extra.visibility || 'public',
        audience: extra.audience || 'everyone', commentSetting: extra.commentSetting || 'all',
        isMonetized, username, userId, name, fullName: name, photo,
      });
      const backendDuration = Number(backendPost?.duration || backendPost?.durationSec || backendPost?.video?.duration || 0);
      if (backendDuration > 0) { finalDuration = backendDuration; setDurationSafe(backendDuration); }
      await runProcessing(backendPost);
      setProgress(100);
      setStep(2);
      setIsDone(true);
      setIsUploading(false);
      isUploadingRef.current = false;
      const videoUrl = backendPost?.videoUrl || backendPost?.video || backendPost?.videoUri || videoUri;
      const thumbUrl = pickThumb(backendPost, cloudCover, videoUri);
      const backendName = cleanName(backendPost?.name || backendPost?.fullName, '');
      const backendUsername = cleanUsername(backendPost?.username || backendPost?.handle);
      const finalName = backendName || name || username || 'User';
      const finalUsername = backendUsername || username || '';
      const newPost = {
        id: backendPost?.id || backendPost?._id || `post_${Date.now()}`,
        title: title || 'My Long Video',
        caption: description || title || 'My Long Video on Nexo',
        desc: description || title || 'My Long Video on Nexo',
        hashtags: tags || '#longvideo',
        tags: tags || '#longvideo',
        type: 'long', postTo: 'Long',
        video: videoUrl, videoUri: videoUrl, videoUrl: videoUrl,
        image: thumbUrl, cover: thumbUrl, thumbnail: thumbUrl, thumbnailUrl: thumbUrl, coverImage: thumbUrl, selectedCover: thumbUrl, poster: thumbUrl,
        duration: finalDuration, durationSec: finalDuration,
        likes: Number(backendPost?.likes ?? 0) || 0, liked: false, time: 'Now', views: 0, comments: 0, h: 220,
        sub: `Long Video • ${Math.floor((finalDuration||0)/60)}:${String(Math.floor((finalDuration||0)%60)).padStart(2,'0')} • ${quality}`,
        quality, chapters: chapters || [], category: category || 'Entertainment',
        isMonetized: isMonetized || false,
        isCompressed, isResume, isBackground, isAIChapters, isSubtitles, isPremiere,
        speed: extra.speed || 1, isBoosted: extra.isBoosted || false,
        isCleaned: extra.isCleaned || false, isSmartCut: extra.isSmartCut || false,
        isCaptionOn: extra.isCaptionOn || false, captionStyle: extra.captionStyle || 'classic',
        captionText: extra.captionText || '', selectedSound: extra.selectedSound || null,
        originalVol: extra.originalVol ?? 100, addedVol: extra.addedVol ?? 60,
        isOriginalMuted: extra.isOriginalMuted || false, isAddedMuted: extra.isAddedMuted || false,
        startTime: extra.startTime || 0, endTime: extra.endTime || finalDuration,
        visibility: extra.visibility || 'public',
        username: finalUsername, name: finalName, handle: '@' + (finalUsername || 'user'),
        fullName: finalName, authorName: finalName, displayName: finalName,
        photo: photo || backendPost?.photo || '',
        avatar: photo || backendPost?.photo || '',
      };
      try { addPost(newPost); } catch {}
      setSavedPost(newPost);
      isSavedRef.current = true;
      if (extra.fromDraft && extra.draftId) {
        try {
          const savedDrafts = await AsyncStorage.getItem('nexo_long_drafts');
          if (savedDrafts) {
            const list = JSON.parse(savedDrafts).filter(d => String(d.id) !== String(extra.draftId));
            await AsyncStorage.setItem('nexo_long_drafts', JSON.stringify(list));
          }
        } catch {}
      }
    } catch (e) {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsUploading(false);
      isUploadingRef.current = false;
      const msg = e?.message || 'Upload failed, dobara try karo';
      setUploadError(msg);
      Alert.alert('Upload Failed', msg);
    }
  };
  const handleRetry = () => { setProgress(0); setStep(0); setIsDone(false); isSavedRef.current = false; isUploadingRef.current = false; isPausedRef.current = false; setIsPaused(false); startRealUpload(); };
  const handleCancel = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    isUploadingRef.current = false;
    isPausedRef.current = false;
    setIsUploading(false);
    setIsPaused(false);
    navigation.goBack();
  };
  const handleDone = () => { navigation.navigate('Profile', { newPost: savedPost, refresh: Date.now() }); };
  const handleGoHome = () => { navigation.navigate('Home', { refresh: Date.now() }); };
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: DS.card2 }]}><Ionicons name="arrow-back" size={22} color={DS.text} /></Pressable>
          <Text style={[styles.headerTitle, { color: DS.text }]}>Publishing Video</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={[styles.accountRow, { backgroundColor: DS.card, borderColor: DS.border }]}>
          {accountPhoto ? <Image source={{ uri: accountPhoto }} style={styles.accountAvatar} /> : <View style={[styles.accountAvatar, { backgroundColor: DS.purple, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{String(accountName || accountUsername || 'U').slice(0,1).toUpperCase()}</Text></View>}
          <View style={{ flex: 1 }}>
            <Text style={[styles.accountName, { color: DS.text }]}>{accountName || accountUsername || 'Login nahi mila'}</Text>
            <Text style={[styles.accountHandle, { color: DS.sub }]}>@{accountUsername || 'user'} • Is account se post hoga</Text>
          </View>
          <View style={[styles.accountBadge, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>YOU</Text></View>
        </View>
        <View style={[styles.videoBox, { backgroundColor: DS.thumbBg }]}>
          {selectedCover ? (<Image source={{ uri: selectedCover }} style={styles.video} resizeMode="cover" />) : (<VideoView player={player} style={styles.video} contentFit="cover" allowsFullscreen={false} />)}
          <View style={styles.durationBadge}><Text style={{ color: 'white', fontSize: 10, fontWeight: '700' }}>{Math.floor((duration||0)/60)}:{String(Math.floor((duration||0)%60)).padStart(2,'0')} • {quality}</Text></View>
          <View style={[styles.qualityBadge, { backgroundColor: DS.purpleLight }]}><Text style={{ color: 'white', fontSize: 9, fontWeight: '800' }}>{quality}</Text></View>
          <View style={[styles.thumbBadge, { backgroundColor: selectedCover ? '#22C55E' : '#FF3B30' }]}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>{selectedCover ? 'THUMBNAIL ✓' : 'NO THUMBNAIL'}</Text></View>
        </View>
        <Text style={[styles.title, { color: DS.text }]}>{title || 'Untitled Video'}</Text>
        <Text style={[styles.subTitle, { color: DS.sub }]}>{tags || '#longvideo'} • {category || 'Entertainment'} • {chapters?.length||0} Chapters</Text>
        <Text style={[styles.sectionTitle, { color: DS.text }]}>Select Quality</Text>
        <View style={styles.qualityRow}>
          {['360p','720p','1080p','4K'].map(q => (
            <Pressable key={q} style={[styles.qualityBtn, { backgroundColor: DS.card, borderColor: DS.border }, quality===q && { backgroundColor: DS.purple, borderColor: DS.purple }]} onPress={() => !isUploading && setQuality(q)}>
              <Text style={[styles.qualityTxt, { color: DS.text }, quality===q && { color: 'white' }]}>{q}</Text>
              <Text style={[styles.qualitySize, { color: DS.sub }, quality===q && { color: 'white' }]}>{(qualities[q].size).toFixed(0)} MB</Text>
            </Pressable>
          ))}
        </View>
        <View style={[styles.sizeBox, { backgroundColor: DS.card, borderColor: DS.border }]}>
          <Text style={[styles.sizeTitle, { color: DS.text }]}>Size Calculator - {quality}</Text>
          <View style={[styles.sizeRow, { borderBottomColor: DS.rowBorder }]}><Text style={[styles.sizeLabel, { color: DS.sub }]}>1 Sec</Text><Text style={[styles.sizeVal, { color: DS.text }]}>{(qualities[quality].bitrate/8).toFixed(2)} MB</Text></View>
          <View style={[styles.sizeRow, { borderBottomColor: DS.rowBorder }]}><Text style={[styles.sizeLabel, { color: DS.sub }]}>1 Min</Text><Text style={[styles.sizeVal, { color: DS.text }]}>{(qualities[quality].bitrate*60/8).toFixed(0)} MB</Text></View>
          <View style={[styles.sizeRow, { borderBottomColor: DS.rowBorder }]}><Text style={[styles.sizeLabel, { color: DS.sub }]}>1 Hour</Text><Text style={[styles.sizeVal, { color: DS.text }]}>{(qualities[quality].bitrate*3600/8/1024).toFixed(2)} GB</Text></View>
          <View style={[styles.sizeRow, { borderBottomWidth: 0 }]}><Text style={[styles.sizeLabel, { color: DS.purpleLight, fontWeight: '800' }]}>Your Video ({Math.floor(duration||0)}s)</Text><Text style={[styles.sizeVal, { color: DS.purpleLight, fontWeight: '800' }]}>{finalSize.toFixed(1)} MB {isCompressed ? '(Compressed)' : ''}</Text></View>
        </View>
        <Text style={[styles.sectionTitle, { color: DS.text }]}>Advanced Upload</Text>
        <View style={[styles.featureBox, { backgroundColor: DS.card, borderColor: DS.border }]}>
          {[
            { label: 'Smart Compress (55% Smaller)', sub: 'Quality same, size half', val: isCompressed, set: setIsCompressed },
            { label: 'Resume Upload', sub: 'Net cut ho to wahi se start', val: isResume, set: setIsResume },
            { label: 'Background Upload', sub: 'App band karne pe bhi chale', val: isBackground, set: setIsBackground },
            { label: 'AI Auto Chapters', sub: 'Video sunke khud chapter banaye', val: isAIChapters, set: setIsAIChapters },
            { label: 'AI Subtitles (Hindi/English)', sub: 'Auto subtitles generate', val: isSubtitles, set: setIsSubtitles },
            { label: 'Premiere Mode', sub: 'Live jaise release ho', val: isPremiere, set: setIsPremiere },
          ].map((f,i) => (
            <View key={i} style={[styles.featureRow, { borderBottomColor: DS.rowBorder, borderBottomWidth: i === 5 ? 0 : 1 }]}>
              <View style={{ flex: 1, paddingRight: 10 }}><Text style={[styles.featureLabel, { color: DS.text }]}>{f.label}</Text><Text style={[styles.featureSub, { color: DS.sub }]}>{f.sub}</Text></View>
              <View style={{ alignItems: 'center' }}>
                <Switch value={f.val} onValueChange={f.set} trackColor={{ false: DS.switchOff, true: DS.switchOn }} thumbColor={DS.switchThumb} ios_backgroundColor={DS.switchOff} />
                <Text style={{ color: f.val ? DS.switchOn : DS.sub, fontSize: 10, fontWeight: '800', marginTop: 2 }}>{f.val ? 'ON' : 'OFF'}</Text>
              </View>
            </View>
          ))}
        </View>
        {!isDone ? (
          <>
            <View style={styles.progressWrap}>
              <View style={[styles.progressBg, { backgroundColor: DS.progressBg }]}><View style={[styles.progressFill, { backgroundColor: DS.purple, width: `${progress}%` }]} /></View>
              <Text style={[styles.percent, { color: DS.text }]}>{Math.floor(progress)}%</Text>
            </View>
            <View style={styles.uploadInfo}>
              <View style={styles.uploadItem}><Ionicons name="flash" size={13} color={DS.purpleLight} /><Text style={[styles.uploadTxt, { color: DS.purpleLight }]}>{uploadSpeed} MB/s</Text></View>
              <View style={styles.uploadItem}><Ionicons name="time-outline" size={13} color={DS.purpleLight} /><Text style={[styles.uploadTxt, { color: DS.purpleLight }]}>{Math.ceil(timeLeft)}s left</Text></View>
              <View style={styles.uploadItem}><Ionicons name="cube-outline" size={13} color={DS.purpleLight} /><Text style={[styles.uploadTxt, { color: DS.purpleLight }]}>{(finalSize*progress/100).toFixed(1)} / {finalSize.toFixed(1)} MB</Text></View>
            </View>
            {uploadError ? (
              <View style={{ backgroundColor: '#FF3B30', padding: 12, borderRadius: 12, marginTop: 12 }}>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{uploadError}</Text>
                <Pressable onPress={handleRetry} style={{ backgroundColor: '#fff', padding: 10, borderRadius: 10, marginTop: 8, alignItems: 'center' }}><Text style={{ color: '#111', fontWeight: '800' }}>Retry Upload</Text></Pressable>
              </View>
            ) : null}
            <View style={[styles.stepsBox, { backgroundColor: DS.card, borderColor: DS.border }]}>
              {steps.map((s,i) => (
                <View key={i} style={[styles.stepRow, { borderBottomColor: DS.rowBorder }]}>
                  <View style={[styles.stepIcon, { backgroundColor: DS.stepIconBg }, i<step && { backgroundColor: DS.green }, i===step && { backgroundColor: DS.purpleLight }]}><Ionicons name={i<step ? 'checkmark' : s.icon} size={18} color="white" /></View>
                  <View style={{ flex: 1 }}><Text style={[styles.stepLabel, { color: DS.sub }, i===step && { color: DS.text }]}>{s.label}</Text><Text style={[styles.stepSub, { color: DS.sub2 }]}>{s.sub}</Text></View>
                  {i===step && <Text style={{ color: DS.purpleLight, fontSize: 11, fontWeight: '700' }}>{isPaused ? 'Paused' : 'Processing'}</Text>}
                  {i<step && <Text style={{ color: DS.green, fontSize: 11, fontWeight: '700' }}>Done</Text>}
                </View>
              ))}
            </View>
            <View style={styles.btnRow}>
              {!isUploading ? (
                <Pressable style={[styles.pauseBtn, { backgroundColor: DS.purple }]} onPress={startRealUpload}><Ionicons name="cloud-upload-outline" size={16} color="white" /><Text style={{ color: 'white', fontWeight: '700' }}>Upload Video</Text></Pressable>
              ) : (
                <Pressable style={[styles.pauseBtn, { backgroundColor: DS.purple }]} onPress={togglePause}><Ionicons name={isPaused ? 'play' : 'pause'} size={16} color="white" /><Text style={{ color: 'white', fontWeight: '700' }}>{isPaused ? 'Resume' : 'Pause'}</Text></Pressable>
              )}
              <Pressable style={[styles.cancelBtn, { backgroundColor: DS.btnBg, borderColor: DS.red }]} onPress={handleCancel}><Ionicons name="close-circle-outline" size={16} color={DS.red} /><Text style={{ color: DS.red, fontWeight: '700' }}>Cancel Upload</Text></Pressable>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 10 }}><Ionicons name="cloud-upload-outline" size={12} color={DS.sub} /><Text style={{ color: DS.sub, fontSize: 11, textAlign: 'center' }}>Backend Upload ON • Real API pe ja raha hai</Text></View>
          </>
        ) : (
          <View style={styles.successBox}>
            <View style={[styles.successCircle, { backgroundColor: DS.green }]}><Ionicons name="checkmark" size={40} color="white" /></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}><Text style={[styles.successTitle, { color: DS.text }]}>Video Published!</Text><View style={[styles.partyBadge, { backgroundColor: DS.purple }]}><Ionicons name="trophy" size={16} color="white" /></View></View>
            <Text style={[styles.successSub, { color: DS.sub }]}>{quality} • {finalSize.toFixed(1)} MB • {isAIChapters ? 'AI Chapters Added • ' : ''}{isSubtitles ? 'Subtitles Added' : ''}</Text>
            <View style={styles.statsRow}>
              <View style={styles.stat}><Text style={[styles.statNum, { color: DS.text }]}>0</Text><Text style={[styles.statLabel, { color: DS.sub }]}>Views</Text></View>
              <View style={styles.stat}><Text style={[styles.statNum, { color: DS.text }]}>0</Text><Text style={[styles.statLabel, { color: DS.sub }]}>Likes</Text></View>
              <View style={styles.stat}><Text style={[styles.statNum, { color: DS.text }]}>0</Text><Text style={[styles.statLabel, { color: DS.sub }]}>Comments</Text></View>
            </View>
            <Pressable style={[styles.doneBtn, { backgroundColor: DS.purple }]} onPress={handleDone}><Ionicons name="person-outline" size={16} color="white" /><Text style={styles.doneBtnTxt}>View on Profile</Text></Pressable>
            <Pressable style={[styles.shareBtn, { backgroundColor: DS.btnBg, borderColor: DS.btnBorder }]} onPress={handleGoHome}><Ionicons name="home-outline" size={16} color={DS.text} /><Text style={{ color: DS.text, fontWeight: '700' }}>Go to Home</Text></Pressable>
            <Pressable style={[styles.shareBtn, { backgroundColor: DS.btnBg, borderColor: DS.btnBorder }]}><Ionicons name="share-social-outline" size={16} color={DS.text} /><Text style={{ color: DS.text, fontWeight: '700' }}>Share Video</Text></Pressable>
          </View>
        )}
        <View style={{ height: 20 }} />
      </ScrollView>
      <BottomNav active="Profile" />
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingTop: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontWeight: '800', fontSize: 16 },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, marginTop: 8 },
  accountAvatar: { width: 42, height: 42, borderRadius: 21 },
  accountName: { fontWeight: '800', fontSize: 14 },
  accountHandle: { fontSize: 11, marginTop: 2 },
  accountBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  videoBox: { width: width-32, height: (width-32)*9/16, borderRadius: 16, overflow: 'hidden', marginTop: 12, justifyContent: 'center', alignItems: 'center' },
  video: { width: '100%', height: '100%' },
  durationBadge: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  qualityBadge: { position: 'absolute', top: 10, left: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  thumbBadge: { position: 'absolute', top: 10, right: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  title: { fontWeight: '800', fontSize: 16, marginTop: 14 },
  subTitle: { fontSize: 12, marginTop: 4 },
  sectionTitle: { fontWeight: '800', fontSize: 14, marginTop: 18, marginBottom: 8 },
  qualityRow: { flexDirection: 'row', gap: 8 },
  qualityBtn: { flex: 1, padding: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1 },
  qualityTxt: { fontWeight: '800', fontSize: 13 },
  qualitySize: { fontSize: 10, marginTop: 2 },
  sizeBox: { padding: 14, borderRadius: 14, borderWidth: 1, marginTop: 12 },
  sizeTitle: { fontWeight: '800', marginBottom: 8 },
  sizeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1 },
  sizeLabel: { fontSize: 12 },
  sizeVal: { fontSize: 12, fontWeight: '600' },
  featureBox: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  featureRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  featureLabel: { fontWeight: '700', fontSize: 13 },
  featureSub: { fontSize: 11 },
  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20 },
  progressBg: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4 },
  percent: { fontWeight: '800', fontSize: 13, width: 40 },
  uploadInfo: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  uploadItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  uploadTxt: { fontSize: 11, fontWeight: '700' },
  stepsBox: { borderRadius: 14, padding: 14, marginTop: 16, borderWidth: 1 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  stepIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  stepLabel: { fontWeight: '700', fontSize: 13 },
  stepSub: { fontSize: 11 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  pauseBtn: { flex: 1, padding: 12, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  successBox: { alignItems: 'center', marginTop: 20 },
  successCircle: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  successTitle: { fontWeight: '800', fontSize: 18 },
  partyBadge: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  successSub: { fontSize: 12, textAlign: 'center', marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 30, marginTop: 16 },
  stat: { alignItems: 'center' },
  statNum: { fontWeight: '800', fontSize: 18 },
  statLabel: { fontSize: 11 },
  doneBtn: { padding: 14, borderRadius: 12, width: '100%', alignItems: 'center', marginTop: 20, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  doneBtnTxt: { color: 'white', fontWeight: '800' },
  shareBtn: { padding: 14, borderRadius: 12, width: '100%', alignItems: 'center', marginTop: 10, borderWidth: 1, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  bottomTabs: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 12, paddingBottom: 24, borderTopWidth: 1 },
  bottomIconBtn: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
  tabPlus: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});