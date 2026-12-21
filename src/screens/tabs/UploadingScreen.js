import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, ScrollView, Dimensions, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { useTheme } from '../../context/ThemeContext';
import { createPost, saveVideoTags } from '../../api';
import { getProfile } from '../../ProfileStore';

const { width } = Dimensions.get('window');
const CLOUD_NAME = 'h2yoovkw';
const UPLOAD_PRESET = 'nexo_shorts';

const QUALITY_OPTIONS = [
  { id: 'Original', label: 'Original', short: 'Original', mbPerSec: 2, desc: 'Original Quality • 1 sec = 2 MB', icon: 'diamond' },
  { id: '240p', label: '240p', short: '240p', mbPerSec: 0.3, desc: 'Low Data', icon: 'phone-portrait', comingSoon: true },
  { id: '360p', label: '360p', short: '360p', mbPerSec: 0.8, desc: '360p SD', icon: 'wifi', comingSoon: true },
  { id: '480p', label: '480p', short: '480p', mbPerSec: 2, desc: '480p SD - 2MB/s', icon: 'disc', comingSoon: true },
  { id: '720p', label: '720p HD', short: '720p', mbPerSec: 5, desc: 'HD Ready', icon: 'videocam', comingSoon: true },
  { id: '1080p', label: '1080p Full HD', short: '1080p', mbPerSec: 10, desc: 'Full HD', icon: 'flame', comingSoon: true },
  { id: '4K', label: '4K Ultra HD', short: '4K', mbPerSec: 20, desc: 'Original - 20MB/s', icon: 'diamond', comingSoon: true },
];

const getMe = () => {
  try {
    const p = getProfile?.() || {};
    const username = String(p.username || p.handle || '').replace('@','').trim();
    const name = String(p.name || p.fullName || p.displayName || '').trim();
    if (username || name) return { username, handle: username, name: name || username, fullName: name || username, userId: String(p.id || p.userId || username), avatar: p.avatar || p.photo || null };
  } catch {}
  return { username: 'user', handle: 'user', name: 'User', fullName: 'User', userId: 'user', avatar: null };
};

const toText = (v, fallback = '') => {
  if (v === null || v === undefined) return fallback;
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (typeof v === 'object') return String(v.name || v.title || v.label || v.id || fallback);
  return fallback;
};
const getLocationName = (loc) => {
  if (!loc) return null;
  if (typeof loc === 'string') return loc;
  if (typeof loc === 'object') return String(loc.name || loc.sub || loc.title || '');
  return null;
};

const normalizeSound = (src, fallbackUrl) => {
  if (!src) return null;
  if (typeof src === 'string') return { id: src, title: src, name: src, artist: '', url: fallbackUrl || '', uri: fallbackUrl || '', cover: '', source: '', needLoop: true, loopCount: 1, durationSec: 30, duration: '', videoDuration: 0 };
  const url = src.url || src.uri || fallbackUrl || '';
  return {
    id: src.id || url || src.title || src.name || '',
    title: toText(src.title || src.name, ''),
    name: toText(src.name || src.title, ''),
    artist: toText(src.artist, ''),
    url, uri: url,
    cover: src.cover || '',
    source: src.source || '',
    needLoop: src.needLoop ?? true,
    loopCount: src.loopCount ?? 1,
    durationSec: src.durationSec || 30,
    duration: src.duration || '',
    videoDuration: src.videoDuration || 0,
  };
};

// ✅ FIXED - FileSystemUploadType HATA DIYA, ab 'MULTIPART' string hai - SDK 58 me yahi chalega
const uploadVideoToCloudinary = async (fileUri) => {
  if (!fileUri) return '';
  if (String(fileUri).startsWith('http')) return fileUri;
  const res = await FileSystem.uploadAsync(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`,
    fileUri,
    {
      httpMethod: 'POST',
      uploadType: 1,
      fieldName: 'file',
      parameters: { upload_preset: UPLOAD_PRESET, folder: 'nexo-app' },
    }
  );
  const json = JSON.parse(res.body || '{}');
  if (json?.secure_url) return json.secure_url;
  throw new Error(json?.error?.message || 'Cloudinary upload fail');
};

// ✅ FIXED - Audio me bhi same fix
const uploadAudioToCloudinary = async (fileUri) => {
  if (!fileUri) return '';
  if (String(fileUri).startsWith('http')) return fileUri;
  try {
    const res = await FileSystem.uploadAsync(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`,
      fileUri,
      {
        httpMethod: 'POST',
        uploadType: 1,
        fieldName: 'file',
        parameters: { upload_preset: UPLOAD_PRESET, folder: 'nexo-app', resource_type: 'video' },
      }
    );
    const json = JSON.parse(res.body || '{}');
    if (json?.secure_url) return json.secure_url;
    return fileUri;
  } catch { return fileUri; }
};

export default function UploadingScreen({ route, navigation }) {
  const { C: themeC } = useTheme();
  const DS = {
    bg: themeC?.bg ?? '#050508',
    card: themeC?.card ?? '#12121A',
    card2: themeC?.card2 ?? themeC?.card ?? '#1A1A26',
    border: themeC?.border ?? '#23232E',
    purple: themeC?.purple ?? '#7C3AED',
    purpleSoft: themeC?.lightPurple ?? '#1E1B2E',
    text: themeC?.text ?? '#FFFFFF',
    sub: themeC?.subText ?? themeC?.sub ?? '#9C9CA8',
    red: themeC?.red ?? '#FF3B30',
  };
  const {
    videoUri, caption, hashtags, location, locationName: paramLocationName, locationObj, selectedLocation, durationSec: paramDurationSec = 12, duration: paramDuration, videoDuration: paramVideoDuration,
    selectedSound = null, addedSound = null, addedSoundUrl: paramAddedSoundUrl = null, addedSoundUri: paramAddedSoundUri = null,
    addedSoundTitle: paramAddedSoundTitle = '', addedSoundArtist: paramAddedSoundArtist = '',
    needLoop: paramNeedLoop, loopCount: paramLoopCount,
    originalVol = 100, addedVol = 100,
    isOriginalMuted = false, isAddedMuted = false,
    filter = 'normal', effect = 'none', texts = [],
    name: paramName, fullName: paramFullName, displayName: paramDisplayName, ownerName: paramOwnerName,
    username: paramUsername, handle: paramHandle, userId: paramUserId, avatar: paramAvatar, photo: paramPhoto,
    username, avatar,
    cover: paramCover, thumbnail: paramThumb, customCover: paramCustomCover, postId: paramPostId,
    taggedPeople, audience, postTo, allowComments, allowDuet,
  } = route.params || {};
  const durationSec = Math.floor(Number(paramVideoDuration ?? paramDuration ?? paramDurationSec ?? 12) || 12);
  const cleanLocation = getLocationName(location) || getLocationName(paramLocationName) || getLocationName(locationObj) || getLocationName(selectedLocation) || null;
  const cleanFilter = toText(filter, 'normal');
  const cleanEffect = toText(effect, 'none');
  const cleanCaption = toText(caption, '');
  const cleanAudience = toText(audience, 'Public');
  const cleanPostTo = toText(postTo, 'Feed');
  const [progress, setProgress] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [showQuality, setShowQuality] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState(QUALITY_OPTIONS[0]);
  const [isUploading, setIsUploading] = useState(false);
  const intervalRef = useRef(null);
  const alreadySavedRef = useRef(false);
  const shortQuality = selectedQuality?.short || selectedQuality?.id || 'Original';
  const totalMB = (durationSec * selectedQuality.mbPerSec).toFixed(1);
  const uploadedMB = (totalMB * progress / 100).toFixed(1);
  const size = 140; const stroke = 6; const radius = (size - stroke) / 2; const circum = 2 * Math.PI * radius;
  const safeCover = (typeof paramCustomCover === 'string' && paramCustomCover.length > 0 ? paramCustomCover : null)
    || (typeof paramCover === 'string' && paramCover.length > 0 ? paramCover : null)
    || (typeof paramThumb === 'string' && paramThumb.length > 0 ? paramThumb : null)
    || 'https://picsum.photos/seed/nexo1/400/600';
  const videoName = cleanCaption && cleanCaption.trim() ? cleanCaption.trim() : 'My Nexo Video';
  const handleQualityPress = (q) => {
    if (q.comingSoon) {
      Alert.alert('Coming Soon 🚀', `${q.label} quality next update me start hoga.\n\nAbhi ke liye Original quality use karo - 1 sec = 2 MB.`, [{ text: 'OK' }]);
      return;
    }
    setSelectedQuality(q); setProgress(0);
  };
  const getCleanSound = () => {
    const src = selectedSound || addedSound || null;
    const fallbackUrl = paramAddedSoundUrl || paramAddedSoundUri || '';
    if (!src && !fallbackUrl) return null;
    if (!src) return normalizeSound({ title: paramAddedSoundTitle, artist: paramAddedSoundArtist, url: fallbackUrl, needLoop: paramNeedLoop, loopCount: paramLoopCount }, fallbackUrl);
    const clean = normalizeSound(src, fallbackUrl);
    if (paramAddedSoundTitle) { clean.title = paramAddedSoundTitle; clean.name = paramAddedSoundTitle; }
    if (paramAddedSoundArtist) clean.artist = paramAddedSoundArtist;
    if (paramNeedLoop !== undefined) clean.needLoop = paramNeedLoop;
    if (paramLoopCount !== undefined) clean.loopCount = paramLoopCount;
    return clean;
  };
  const saveAndGoNext = async () => {
    if (alreadySavedRef.current) return;
    alreadySavedRef.current = true;
    try {
      if (videoUri && !String(videoUri).startsWith('http')) {
        try {
          const info = await FileSystem.getInfoAsync(videoUri).catch(() => null);
          if (info?.size && info.size > 50 * 1024 * 1024) {
            alreadySavedRef.current = false;
            setIsUploading(false); setProgress(0);
            Alert.alert('Video bada hai', '50MB se chhota video banao.');
            return;
          }
        } catch {}
      }
      setProgress(10);
      let finalVideoUri = videoUri || '';
      try {
        if (videoUri && !String(videoUri).startsWith('http')) {
          finalVideoUri = await uploadVideoToCloudinary(videoUri);
        }
      } catch (cloudErr) {
        alreadySavedRef.current = false;
        setIsUploading(false); setProgress(0);
        Alert.alert('Cloudinary Fail', 'Video Cloudinary pe nahi gaya. Cloud Name / Preset check karo. ' + String(cloudErr?.message || ''));
        return;
      }
      setProgress(30);
      const cleanSound = getCleanSound();
      let addedSoundUrl = cleanSound?.url || cleanSound?.uri || paramAddedSoundUrl || paramAddedSoundUri || null;
      let finalAddedSoundUrl = addedSoundUrl;
      if (addedSoundUrl && String(addedSoundUrl).startsWith('file://')) {
        finalAddedSoundUrl = await uploadAudioToCloudinary(addedSoundUrl);
      }
      if (cleanSound && finalAddedSoundUrl) { cleanSound.url = finalAddedSoundUrl; cleanSound.uri = finalAddedSoundUrl; }
      const addedSoundUri = finalAddedSoundUrl;
      const me = getMe();
      const myHandle = String(paramUsername || paramHandle || username || me.username || 'user').replace('@','');
      const myName = String(paramName || paramFullName || paramDisplayName || paramOwnerName || me.name || myHandle || 'User').trim();
      const myAvatar = paramAvatar || paramPhoto || avatar || me.avatar || 'https://i.pravatar.cc/200?img=12';
      const myUserId = String(paramUserId || me.userId || myHandle);
      const postId = paramPostId || `video_${Date.now()}`;
      const isShort = cleanPostTo === 'Shorts' || cleanPostTo === 'Feed & Shorts' || durationSec <= 60;
      const postType = isShort ? 'short' : 'long';
      const finalOriginalMuted = cleanSound ? isOriginalMuted : isOriginalMuted;
      const finalAddedMuted = cleanSound ? isAddedMuted : true;
      const newShort = {
        id: postId, video: finalVideoUri, videoUri: finalVideoUri, videoUrl: finalVideoUri, caption: videoName, title: videoName, hashtags: hashtags, location: cleanLocation, locationName: cleanLocation,
        name: myName, fullName: myName, displayName: myName, ownerName: myName,
        username: myHandle, handle: '@' + myHandle, userId: myUserId,
        avatar: myAvatar, photo: myAvatar,
        cover: safeCover, image: safeCover, thumbnail: safeCover,
        selectedSound: cleanSound, addedSound: cleanSound,
        addedSoundUrl: finalAddedSoundUrl, addedSoundUri: finalAddedSoundUrl,
        addedSoundTitle: cleanSound?.title || cleanSound?.name || '',
        addedSoundArtist: cleanSound?.artist || '',
        needLoop: cleanSound?.needLoop ?? true,
        loopCount: cleanSound?.loopCount ?? 1,
        originalVol, addedVol, isOriginalMuted: finalOriginalMuted, isAddedMuted: finalAddedMuted, filter: cleanFilter, effect: cleanEffect, texts,
        likes: 0, comments: 0, shares: 0, durationSec, duration: durationSec, videoDuration: durationSec,
      };
      const nextParams = {
        postId, cover: safeCover, thumbnail: safeCover, caption: videoName, videoUri: finalVideoUri, location: cleanLocation, locationName: cleanLocation,
        selectedSound: cleanSound, addedSound: cleanSound,
        addedSoundUrl: finalAddedSoundUrl, addedSoundUri: finalAddedSoundUrl,
        addedSoundTitle: cleanSound?.title || '',
        addedSoundArtist: cleanSound?.artist || '',
        needLoop: cleanSound?.needLoop ?? true,
        loopCount: cleanSound?.loopCount ?? 1,
        originalVol, addedVol, isOriginalMuted: finalOriginalMuted, isAddedMuted: finalAddedMuted, filter: cleanFilter, effect: cleanEffect, texts,
        selectedQuality: { ...selectedQuality, short: shortQuality, label: selectedQuality.label }, totalMB, newVideo: { ...newShort },
        hashtags, taggedPeople, audience: cleanAudience, postTo: cleanPostTo, allowComments, allowDuet, durationSec, duration: durationSec, videoDuration: durationSec,
        name: myName, fullName: myName, displayName: myName, ownerName: myName, username: myHandle, handle: '@' + myHandle, userId: myUserId, avatar: myAvatar, photo: myAvatar,
      };
      setProgress(60);
      const res = await createPost({
        id: postId, type: postType,
        title: videoName, desc: videoName, caption: videoName,
        name: myName, handle: '@' + myHandle, username: myHandle,
        image: safeCover, cover: safeCover, thumbnail: safeCover,
        video: finalVideoUri || '', videoUrl: finalVideoUri || '', videoUri: finalVideoUri || '',
        hashtags: hashtags || [], location: cleanLocation || null, locationName: cleanLocation || null, taggedPeople: taggedPeople || [],
        audience: cleanAudience, postTo: cleanPostTo, allowComments, allowDuet, durationSec, duration: durationSec, videoDuration: durationSec,
        selectedSound: cleanSound, addedSound: cleanSound,
        addedSoundUrl: finalAddedSoundUrl, addedSoundUri: finalAddedSoundUrl,
        addedSoundTitle: cleanSound?.title || '',
        addedSoundArtist: cleanSound?.artist || '',
        needLoop: cleanSound?.needLoop ?? true,
        loopCount: cleanSound?.loopCount ?? 1,
        originalVol, addedVol, isOriginalMuted: finalOriginalMuted, isAddedMuted: finalAddedMuted, filter: cleanFilter, effect: cleanEffect, texts,
      });
      const finalPostId = res?.post?.id || postId;
      if (taggedPeople?.length > 0) {
        try { await saveVideoTags(finalPostId, taggedPeople, myHandle, videoName); } catch {}
      }
      try {
        const old = await AsyncStorage.getItem('NEXO_UPLOADED_SHORTS');
        const list = old ? JSON.parse(old) : [];
        const cleanedList = list
          .filter(p => p && typeof p.video === 'string' && !p.video.startsWith('data:'))
          .map(p => ({ ...p, location: getLocationName(p?.location || p?.locationName) || p?.locationName || null, locationName: getLocationName(p?.location || p?.locationName) || null, filter: toText(p?.filter, 'normal'), effect: toText(p?.effect, 'none') }))
          .slice(0, 20);
        const exists = cleanedList.some(v => String(v.id) === String(finalPostId));
        if (!exists) {
          await AsyncStorage.setItem('NEXO_UPLOADED_SHORTS', JSON.stringify([{ ...newShort, id: finalPostId }, ...cleanedList]));
        } else {
          await AsyncStorage.setItem('NEXO_UPLOADED_SHORTS', JSON.stringify(cleanedList));
        }
      } catch {}
      setProgress(100);
      navigation.replace('UploadSuccess', { ...nextParams, postId: finalPostId, newVideo: { ...newShort, id: finalPostId } });
    } catch (e) {
      alreadySavedRef.current = false;
      setIsUploading(false); setProgress(0);
      Alert.alert('Upload fail', 'Dobara try karo - Chhota video post karo');
    }
  };
  const handleStartUpload = async () => {
    if (isUploading) return;
    setIsUploading(true);
    setProgress(5);
    await saveAndGoNext();
  };
  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: DS.card2, borderColor: DS.border }]}>
          <Ionicons name="arrow-back" size={20} color={DS.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: DS.text }]}>Uploading</Text>
        <Pressable onPress={() => setShowMenu(true)} style={[styles.iconBtn, { backgroundColor: DS.card2, borderColor: DS.border }]}>
          <Ionicons name="ellipsis-vertical" size={16} color={DS.text} />
        </Pressable>
      </View>
      <View style={styles.center}>
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={size / 2} cy={size / 2} r={radius} stroke={DS.border} strokeWidth={stroke} fill="none" />
            <Circle cx={size / 2} cy={size / 2} r={radius} stroke={DS.purple} strokeWidth={stroke} strokeLinecap="round" fill="none" strokeDasharray={`${circum} ${circum}`} strokeDashoffset={circum - (circum * progress) / 100} />
          </Svg>
          <View style={styles.innerCircle}>
            <Text style={[styles.percent, { color: DS.text }]}>{Math.floor(progress)}%</Text>
            <Text style={[styles.mbText, { color: DS.sub }]} numberOfLines={1}>{uploadedMB}/{totalMB} MB</Text>
          </View>
        </View>
        {!isUploading ? (
          <>
            <Text style={[styles.uploadingText, { color: DS.text }]}>Ready to upload?</Text>
            <Text style={[styles.subText, { color: DS.sub }]}>Select quality first</Text>
            {selectedSound ? (
              <Text style={{ color: DS.purple, fontSize: 12, marginTop: 8, fontWeight: '700', textAlign: 'center', paddingHorizontal: 16 }} numberOfLines={1}>{toText(selectedSound.title || selectedSound.name, '')} • Original {isOriginalMuted ? 'Muted' : originalVol + '%'} • Added {isAddedMuted ? 'Muted' : addedVol + '%'}</Text>
            ) : (
              <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8 }}>Original Sound</Text>
            )}
            <Pressable style={[styles.startBtn, { backgroundColor: DS.purple }]} onPress={handleStartUpload}>
              <Text style={styles.startText} numberOfLines={1}>Start Uploading - {shortQuality}</Text>
            </Pressable>
            <Pressable style={[styles.qSelectBtn, { backgroundColor: DS.card2, borderColor: DS.border }]} onPress={() => setShowQuality(true)}>
              <Text style={[styles.qSelectText, { color: DS.text }]}>Change Quality</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={[styles.uploadingText, { color: DS.text }]}>Uploading your post...</Text>
            <Text style={[styles.subText, { color: DS.sub }]}>please don&apos;t close the app</Text>
          </>
        )}
        <Text style={[styles.qualityText, { color: DS.purple }]} numberOfLines={1}>Quality: {shortQuality} • {selectedQuality.mbPerSec}MB/s</Text>
      </View>
      <View style={[styles.bottomCard, { backgroundColor: DS.card2, borderColor: DS.border }]}>
        <Image source={{ uri: safeCover }} style={styles.thumb} resizeMode="cover" />
        <View style={{ flex: 1 }}>
          <Text style={[styles.cardTitle, { color: DS.text }]} numberOfLines={2}>{videoName}</Text>
          <Text style={[styles.cardSub, { color: DS.sub }]} numberOfLines={1}>Video • {shortQuality} • 00:{durationSec < 10 ? '0' + durationSec : durationSec}</Text>
          <Text style={[styles.cardSub, { color: DS.purple }]} numberOfLines={1}>{totalMB} MB • {selectedQuality.label}</Text>
          <View style={[styles.progressBarBg, { backgroundColor: DS.border }]}><View style={[styles.progressBarFill, { width: `${progress}%`, backgroundColor: DS.purple }]} /></View>
        </View>
        <View style={[styles.playBadge, { backgroundColor: DS.purple }]}>
          <Ionicons name="play" size={14} color="#fff" />
        </View>
      </View>
      <Modal visible={showMenu} transparent animationType="fade" onRequestClose={() => setShowMenu(false)}>
        <Pressable style={styles.modalBg} onPress={() => setShowMenu(false)}>
          <View style={[styles.menuBox, { backgroundColor: DS.card2, borderColor: DS.border }]}>
            <Pressable style={[styles.menuItem, { borderBottomColor: DS.border }]} onPress={() => { setShowMenu(false); setShowQuality(true); setIsUploading(false); }}>
              <Ionicons name="videocam-outline" size={20} color={DS.text} />
              <View><Text style={[styles.menuText, { color: DS.text }]}>Video Quality</Text><Text style={[styles.menuSub, { color: DS.sub }]}>{shortQuality}</Text></View>
              <Ionicons name="chevron-forward" size={16} color={DS.sub} style={{ marginLeft: 'auto' }} />
            </Pressable>
            <Pressable style={[styles.menuItem, { borderBottomColor: DS.border }]}><Ionicons name="save-outline" size={20} color={DS.text} /><Text style={[styles.menuText, { color: DS.text }]}>Save as Draft</Text></Pressable>
            <Pressable style={[styles.menuItem, { borderBottomColor: DS.border }]}><Ionicons name="cloud-upload-outline" size={20} color={DS.text} /><Text style={[styles.menuText, { color: DS.text }]}>High Quality Upload</Text></Pressable>
            <Pressable style={[styles.menuItem, { borderBottomWidth: 0 }]} onPress={() => { setShowMenu(false); navigation.goBack(); }}><Ionicons name="close-circle-outline" size={20} color={DS.red} /><Text style={[styles.menuText, { color: DS.red }]}>Cancel Upload</Text></Pressable>
          </View>
        </Pressable>
      </Modal>
      <Modal visible={showQuality} transparent animationType="slide" onRequestClose={() => setShowQuality(false)}>
        <View style={styles.modalBg2}>
          <View style={[styles.qualityBox, { backgroundColor: DS.card }]}>
            <View style={styles.qHeader}><Text style={[styles.qTitle, { color: DS.text }]}>Select Quality</Text><Pressable onPress={() => setShowQuality(false)}><Ionicons name="close" size={24} color={DS.text} /></Pressable></View>
            <Text style={[styles.qHint, { color: DS.sub }]}>Original hi abhi chalega • Baaki Next Update me • 1 sec = 2 MB</Text>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
              {QUALITY_OPTIONS.map(q => {
                const isSel = selectedQuality.id === q.id;
                return (
                  <Pressable key={q.id} style={[styles.qItem, { backgroundColor: DS.card2, borderColor: DS.border }, isSel && { borderColor: DS.purple, backgroundColor: DS.purpleSoft }, q.comingSoon && { opacity: 0.65 }]} onPress={() => handleQualityPress(q)}>
                    <View style={[styles.qIconBox, isSel && { backgroundColor: DS.purple }]}>
                      <Ionicons name={q.icon} size={20} color={isSel ? '#fff' : DS.purple} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.qLabel, { color: DS.text }, isSel && { color: DS.purple }]} numberOfLines={1}>{q.label} {q.comingSoon ? '• SOON' : '• SELECTED'}</Text>
                      <Text style={[styles.qDesc, { color: DS.sub }]}>{q.comingSoon ? 'Next update me start hoga' : q.desc} • {(durationSec * q.mbPerSec).toFixed(1)} MB total</Text>
                    </View>
                    {isSel && <Ionicons name="checkmark-circle" size={22} color={DS.purple} />}
                    {q.comingSoon && <Ionicons name="lock-closed-outline" size={18} color={DS.sub} />}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable style={[styles.doneBtn, { backgroundColor: DS.purple }]} onPress={() => { setShowQuality(false); handleStartUpload(); }}><Text style={styles.doneText}>Apply & Start Upload</Text></Pressable>
            <View style={styles.modalBottomSpacer} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  iconBtn: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 20, paddingHorizontal: 16 },
  innerCircle: { alignItems: 'center' },
  percent: { fontSize: 32, fontWeight: '800' },
  mbText: { fontSize: 11, marginTop: 2 },
  uploadingText: { fontSize: 16, fontWeight: '600', marginTop: 24 },
  subText: { fontSize: 13, marginTop: 6 },
  qualityText: { fontSize: 12, marginTop: 8, fontWeight: '600' },
  startBtn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 16 },
  startText: { color: 'white', fontWeight: '700', fontSize: 14 },
  qSelectBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, marginTop: 10, borderWidth: 1 },
  qSelectText: { fontWeight: '600', fontSize: 13 },
  bottomCard: { flexDirection: 'row', gap: 12, margin: 16, marginBottom: 20, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  thumb: { width: 60, height: 80, borderRadius: 8, backgroundColor: '#1A1A26' },
  cardTitle: { fontWeight: '600', fontSize: 14 },
  cardSub: { fontSize: 12, marginTop: 2 },
  progressBarBg: { height: 4, borderRadius: 2, marginTop: 8, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 2 },
  playBadge: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-start', alignItems: 'flex-end', paddingTop: 60, paddingRight: 16 },
  menuBox: { borderRadius: 12, width: width * 0.7, borderWidth: 1, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 0.5 },
  menuText: { fontSize: 14, fontWeight: '500' },
  menuSub: { fontSize: 11 },
  modalBg2: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', paddingBottom: 56 },
  qualityBox: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%', padding: 16, paddingBottom: 16 },
  modalBottomSpacer: { height: 20 },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  qTitle: { fontSize: 16, fontWeight: '700' },
  qHint: { fontSize: 11, marginBottom: 12 },
  qItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, marginBottom: 8, borderWidth: 1 },
  qIconBox: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#1E1B2E', alignItems: 'center', justifyContent: 'center' },
  qLabel: { fontWeight: '600', fontSize: 14 },
  qDesc: { fontSize: 11, marginTop: 2 },
  doneBtn: { padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  doneText: { color: 'white', fontWeight: '700' },
});