import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, Modal, ScrollView, Switch, Dimensions, Image, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { getProfile } from '../../ProfileStore';

const { width } = Dimensions.get('window');

const getMe = () => {
  try {
    const p = getProfile?.() || {};
    const username = String(p.username || p.handle || '').replace('@','').trim();
    const name = String(p.name || p.fullName || p.displayName || '').trim();
    if (username || name) return { username, handle: username, name: name || username, fullName: name || username, userId: String(p.id || p.userId || username), avatar: p.avatar || p.photo || null, photo: p.avatar || p.photo || null };
  } catch {}
  return { username: '', handle: '', name: '', fullName: '', userId: '', avatar: null, photo: null };
};
const getMyHandle = () => {
  const me = getMe();
  return me.username || 'user';
};
const getMyName = () => {
  const me = getMe();
  if (me.name) return me.name;
  const clean = getMyHandle();
  if (!clean || clean === 'user') return 'User';
  return clean.split(/[._\s]+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || 'User';
};

const toText = (v, fallback = '') => {
  if (v === null || v === undefined) return fallback;
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (typeof v === 'object') return String(v.name || v.title || v.label || v.id || fallback);
  return fallback;
};
const getLocationName = (loc) => {
  if (!loc) return '';
  if (typeof loc === 'string') return loc;
  return String(loc.name || loc.sub || loc.title || '');
};
const normalizeFilterEffect = (v, fallback) => {
  if (!v) return fallback;
  if (typeof v === 'string') return v;
  if (typeof v === 'object') return String(v.name || v.title || v.id || fallback);
  return fallback;
};

const normalizeSound = (src) => {
  if (!src) return null;
  // ✅ FIX 3 - agar sound string me aaye to usko hi URL maan lo, warna URL khaali ho jata tha aur added sound gayab ho jata tha
  if (typeof src === 'string') return { id: src, title: src, name: src, artist: '', url: src, uri: src, cover: '', source: '', needLoop: true, loopCount: 1, durationSec: 30, duration: '', videoDuration: 0 };
  const url = src.url || src.uri || '';
  return {
    id: src.id || url || src.title || src.name || '',
    title: toText(src.title || src.name, ''),
    name: toText(src.name || src.title, ''),
    artist: toText(src.artist, ''),
    url, uri: url,
    cover: src.cover || '',
    source: src.source || '',
    needLoop: src.needLoop ?? true,
    loopCount: src.loopCount ?? (src.needLoop ? Math.ceil((src.videoDuration || 60) / (src.durationSec || 30)) : 1),
    durationSec: src.durationSec || 30,
    duration: src.duration || '',
    videoDuration: src.videoDuration || 0,
  };
};
const getSoundSyncKey = (s, oVol, aVol, oMute, aMute) => {
  if (!s) return '';
  const url = s.url || s.uri || '';
  const id = s.id || s.title || s.name || url;
  return `${id}|${url}|${oVol}|${aVol}|${oMute}|${aMute}`;
};

export default function UploadDetailsScreen({ route, navigation }) {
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
  };

  // ✅ FIX 1 - CaptionScreen videoDuration bhejta hai, durationSec nahi. Dono pakad liye, warna video 8 sec ka hoke bhi 12 sec samjha jata tha
  const { videoUri: initialVideoUri, selectedSound: paramSound, originalVol: paramOriginalVol, addedVol: paramAddedVol, isOriginalMuted: paramOriginalMuted, isAddedMuted: paramAddedMuted, filter: paramFilter, effect: paramEffect, texts: paramTexts, cover: paramCover, thumbnail: paramThumb, durationSec: paramDurationSec, videoDuration: paramVideoDuration, duration: paramDuration } = route.params || {};

  const [savedVideoUri, setSavedVideoUri] = useState(initialVideoUri || '');
  const [savedCover, setSavedCover] = useState(paramCover || paramThumb || '');

  const [caption, setCaption] = useState('');
  const [duration, setDuration] = useState('0:15');
  const [durationSec, setDurationSec] = useState(12);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [selectedHashtags, setSelectedHashtags] = useState([]);
  const [taggedPeople, setTaggedPeople] = useState([]);
  const [audience, setAudience] = useState('Public');
  const [showAudience, setShowAudience] = useState(false);
  const [postTo, setPostTo] = useState('Feed');
  const [showPostTo, setShowPostTo] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [allowComments, setAllowComments] = useState(true);
  const [allowDuet, setAllowDuet] = useState(true);
  const [selectedSound, setSelectedSound] = useState(null);
  const [originalVol, setOriginalVol] = useState(100);
  const [addedVol, setAddedVol] = useState(100);
  const [isOriginalMuted, setIsOriginalMuted] = useState(false);
  const [isAddedMuted, setIsAddedMuted] = useState(false);
  const [filter, setFilter] = useState(normalizeFilterEffect(paramFilter, 'normal'));
  const [effect, setEffect] = useState(normalizeFilterEffect(paramEffect, 'none'));
  const [texts, setTexts] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [customCover, setCustomCover] = useState(null);
  const [autoThumb, setAutoThumb] = useState(null);

  const safeVideoUri = typeof savedVideoUri === 'string' && savedVideoUri.length > 0 ? savedVideoUri : null;
  const safeCover = customCover || autoThumb || savedCover || 'https://picsum.photos/seed/nexo1/400/600';
  const isVideo = safeVideoUri ? !safeVideoUri.match(/\.(jpg|jpeg|png|webp)$/i) : false;
  const locationName = getLocationName(selectedLocation);
  const filterText = toText(filter, 'normal');
  const effectText = toText(effect, 'none');
  const audienceText = toText(audience, 'Public');
  const postToText = toText(postTo, 'Feed');

  const lastSyncedSoundId = useRef(null);
  const lastSyncedTagKey = useRef('');

  const getCleanSound = useCallback((s) => {
    const src = s || selectedSound;
    if (!src) return null;
    return normalizeSound(src);
  }, [selectedSound]);

  useEffect(() => {
    let alive = true;
    const makeThumb = async () => {
      if (!safeVideoUri || !isVideo) return;
      if (paramCover || paramThumb || savedCover) return;
      try {
        const totalMs = (paramDurationSec || paramVideoDuration || paramDuration || durationSec || 12) * 1000;
        const randomTime = Math.floor(Math.random() * Math.max(500, totalMs - 500));
        const { uri } = await VideoThumbnails.getThumbnailAsync(safeVideoUri, { time: randomTime, quality: 0.8 });
        if (alive && uri) setAutoThumb(uri);
      } catch {}
    };
    makeThumb();
    return () => { alive = false; };
  }, [safeVideoUri]);

  const pickThumbnail = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { Alert.alert('Permission', 'Gallery ke liye permission chahiye!'); return; }
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [9, 16], quality: 0.9 });
      if (!res.canceled && res.assets?.[0]?.uri) {
        setCustomCover(res.assets[0].uri);
        setSavedCover(res.assets[0].uri);
      }
    } catch { Alert.alert('Error', 'Thumbnail nahi khula!'); }
  };

  useEffect(() => {
    if (paramSound) {
      const key = getSoundSyncKey(paramSound, paramOriginalVol, paramAddedVol, paramOriginalMuted, paramAddedMuted);
      if (key && lastSyncedSoundId.current !== key) { lastSyncedSoundId.current = key; setSelectedSound(normalizeSound(paramSound)); }
      else if (!key) setSelectedSound(normalizeSound(paramSound));
    }
    if (paramOriginalVol !== undefined) setOriginalVol(paramOriginalVol);
    if (paramAddedVol !== undefined) setAddedVol(paramAddedVol);
    if (paramOriginalMuted !== undefined) setIsOriginalMuted(paramOriginalMuted);
    if (paramAddedMuted !== undefined) setIsAddedMuted(paramAddedMuted);
    if (paramFilter) setFilter(normalizeFilterEffect(paramFilter, 'normal'));
    if (paramEffect) setEffect(normalizeFilterEffect(paramEffect, 'none'));
    if (paramTexts) setTexts(paramTexts);
    // ✅ FIX 1 - videoDuration / duration / durationSec - teeno me se jo aaye wahi video ka asli duration hai
    const incomingDur = paramVideoDuration ?? paramDuration ?? paramDurationSec;
    if (incomingDur !== undefined && incomingDur) {
      const sec = Math.floor(Number(incomingDur) || 12);
      setDurationSec(sec);
      const m = Math.floor(sec / 60); const s = sec % 60;
      setDuration(`${m}:${s < 10 ? '0' + s : s}`);
    }
  }, [paramSound, paramOriginalVol, paramAddedVol, paramOriginalMuted, paramAddedMuted, paramFilter, paramEffect, paramTexts, paramDurationSec, paramVideoDuration, paramDuration]);

  useFocusEffect(useCallback(() => {
    const p = route.params || {};
    if (p.videoUri && p.videoUri !== savedVideoUri) setSavedVideoUri(p.videoUri);
    if (p.cover && p.cover !== savedCover) setSavedCover(p.cover);
    if (p.thumbnail && !savedCover) setSavedCover(p.thumbnail);
    if (p.caption !== undefined && p.caption !== '' && p.caption !== caption) setCaption(p.caption);
    if (p.selectedSound) {
      const key = getSoundSyncKey(p.selectedSound, p.originalVol, p.addedVol, p.isOriginalMuted, p.isAddedMuted);
      if (key && lastSyncedSoundId.current !== key) {
        lastSyncedSoundId.current = key;
        setSelectedSound(normalizeSound(p.selectedSound));
      }
    }
    if (p.originalVol !== undefined) setOriginalVol(p.originalVol);
    if (p.addedVol !== undefined) setAddedVol(p.addedVol);
    if (p.isOriginalMuted !== undefined) setIsOriginalMuted(p.isOriginalMuted);
    if (p.isAddedMuted !== undefined) setIsAddedMuted(p.isAddedMuted);
    if (p.filter) setFilter(normalizeFilterEffect(p.filter, 'normal'));
    if (p.effect) setEffect(normalizeFilterEffect(p.effect, 'none'));
    if (p.texts) setTexts(p.texts);
    if (p.selectedLocation) setSelectedLocation(p.selectedLocation);
    if (p.taggedPeople && Array.isArray(p.taggedPeople)) {
      const key = p.taggedPeople.map(x => toText(x?.id ?? x?.username ?? x, '')).join(',');
      if (key !== lastSyncedTagKey.current) { lastSyncedTagKey.current = key; setTaggedPeople(p.taggedPeople); }
    }
    if (p.selectedHashtags && Array.isArray(p.selectedHashtags)) setSelectedHashtags(p.selectedHashtags);
    if (p.selectedHashtag) setSelectedHashtags([p.selectedHashtag]);
    if (p.audience) setAudience(toText(p.audience, 'Public'));
    if (p.postTo) setPostTo(toText(p.postTo, 'Feed'));
    // ✅ FIX 1 - wapas aane pe bhi videoDuration na khoye
    const backDur = p.videoDuration ?? p.duration ?? p.durationSec;
    if (backDur) {
      const sec = Math.floor(Number(backDur) || 12);
      setDurationSec(sec);
      const m = Math.floor(sec / 60); const s = sec % 60;
      setDuration(`${m}:${s < 10 ? '0' + s : s}`);
    }
  }, [route.params]));

  const handleUploadPress = () => {
    if (uploading) return;
    if (!safeVideoUri && !caption.trim()) {
      Alert.alert('Kuch to likho', 'Video ya Caption me se ek chahiye!');
      return;
    }
    const cleanSound = getCleanSound();
    const postId = `video_${Date.now()}`;
    const me = getMe();
    navigation.navigate('Uploading', {
      postId,
      videoUri: safeVideoUri || '',
      cover: safeCover,
      thumbnail: safeCover,
      caption,
      hashtags: selectedHashtags,
      location: locationName || null,
      locationName: locationName || null,
      taggedPeople,
      audience: audienceText, postTo: postToText, allowComments, allowDuet, durationSec,
      // ✅ FIX 1 + FIX 2 - Shorts ko duration aur type dono sahi jayenge, warna ShortsScreen isko Shorts samjhega hi nahi
      duration: durationSec,
      videoDuration: durationSec,
      type: postToText.toLowerCase().includes('short') ? 'short' : 'short',
      selectedSound: cleanSound,
      addedSound: cleanSound,
      addedSoundUrl: cleanSound?.url || cleanSound?.uri || null,
      addedSoundUri: cleanSound?.url || cleanSound?.uri || null,
      addedSoundTitle: cleanSound?.title || cleanSound?.name || '',
      addedSoundArtist: cleanSound?.artist || '',
      needLoop: cleanSound?.needLoop ?? true,
      loopCount: cleanSound?.loopCount ?? 1,
      originalVol, addedVol, isOriginalMuted, isAddedMuted,
      filter: filterText, effect: effectText, texts,
      name: me.name,
      fullName: me.fullName,
      displayName: me.name,
      ownerName: me.name,
      username: me.username,
      handle: me.username ? '@' + me.username : '',
      userId: me.userId,
      avatar: me.avatar,
      photo: me.avatar,
    });
  };

  const handleBack = () => { navigation.goBack(); };

  const getFullDraft = () => ({
    videoUri: safeVideoUri,
    caption,
    cover: safeCover,
    thumbnail: safeCover,
    selectedSound: getCleanSound(),
    originalVol, addedVol, isOriginalMuted, isAddedMuted,
    filter: filterText, effect: effectText, texts,
    selectedHashtags, selectedLocation, taggedPeople,
    audience: audienceText, postTo: postToText, allowComments, allowDuet,
    durationSec,
    duration: durationSec,
    videoDuration: durationSec,
  });

  const goToAddSound = () => {
    setShowMore(false);
    navigation.navigate('AddSound', { ...getFullDraft(), returnTo: 'UploadDetails' });
  };

  const handleEditVideo = () => {
    navigation.navigate({
      name: 'CaptionScreen',
      params: {
        videoUri: safeVideoUri, texts, filter: filterText, effect: effectText, selectedSound: getCleanSound(),
        originalVol, addedVol, isOriginalMuted, isAddedMuted,
        returnTo: 'UploadDetailsScreen',
      },
      merge: true,
    });
  };

  const goToTagPeople = () => {
    setShowMore(false);
    navigation.navigate('TagPeople', { ...getFullDraft(), alreadySelected: taggedPeople, returnTo: 'UploadDetails', fromUploadDetails: true });
  };
  const goToHashtag = () => {
    setShowMore(false);
    navigation.navigate('AddHashtag', { ...getFullDraft(), alreadySelected: selectedHashtags, returnTo: 'UploadDetails' });
  };
  const goToLocation = () => {
    setShowMore(false);
    navigation.navigate('AddLocation', { ...getFullDraft(), returnTo: 'UploadDetails' });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      {/* ✅ FIX - Scroll ke neeche 40px gap, Upload button Back button ke andar nahi jayega */}
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.titleRow}>
          <Pressable onPress={handleBack} style={[styles.backCircle, { backgroundColor: DS.card2, borderColor: DS.border }]}>
            <Ionicons name="arrow-back" size={22} color={DS.text} />
          </Pressable>
          <Text style={[styles.addDetails, { color: DS.text }]}>Add details</Text>
        </View>

        <Text style={[styles.writeCap, { color: DS.text }]}>Write Caption</Text>

        <View style={styles.topRow}>
          <View style={[styles.thumbBox, { backgroundColor: DS.card }]}>
            <Image source={{ uri: safeCover }} style={styles.thumbVideo} resizeMode="cover" />
            {isVideo && <View style={styles.durationBadge}><Text style={styles.durationText}>{duration}</Text></View>}
            <View style={styles.playBadge}><Ionicons name="play" size={14} color="white" /></View>
            <Pressable onPress={pickThumbnail} hitSlop={8} style={styles.editIcon}>
              <Ionicons name="pencil" size={14} color="white" />
            </Pressable>
            {customCover && <View style={styles.customBadge}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>Custom</Text></View>}
            {texts.length > 0 && <View style={styles.textCountBadge}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{texts.length} Text</Text></View>}
            {filterText !== 'normal' && <View style={styles.filterBadge}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{filterText}</Text></View>}
          </View>
          <View style={[styles.captionBox, { backgroundColor: DS.card2 }]}>
            <TextInput placeholder="What's on your mind?" placeholderTextColor={DS.sub} multiline value={caption} onChangeText={setCaption} maxLength={500} style={[styles.captionInput, { color: DS.text }]} />
            <Text style={[styles.counter, { color: DS.sub }]}>{caption.length}/500</Text>
          </View>
        </View>
        <Pressable onPress={pickThumbnail} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
          <Ionicons name="image-outline" size={14} color={DS.purple} />
          <Text style={{ color: DS.purple, fontSize: 12, fontWeight: '600' }}>{customCover ? 'Thumbnail badlo - Gallery se chuna hai' : 'Thumbnail badlo - Gallery se apni photo lagao'}</Text>
        </Pressable>

        {selectedSound ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: DS.purpleSoft, borderWidth: 1, borderColor: DS.purple, borderRadius: 12, padding: 12, marginTop: 14 }}>
            <Ionicons name="musical-notes" size={18} color={DS.purple} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: DS.text, fontWeight: '700', fontSize: 13 }}>{toText(selectedSound.title || selectedSound.name, '')}</Text>
              <Text style={{ color: DS.purple, fontSize: 11, marginTop: 2 }}>Original {isOriginalMuted ? 'Muted' : originalVol + '%'} • Added {isAddedMuted ? 'Muted' : addedVol + '%'} • Filter: {filterText} • Effect: {effectText}</Text>
            </View>
            <Pressable onPress={() => { setSelectedSound(null); lastSyncedSoundId.current = null; setOriginalVol(100); setAddedVol(100); setIsOriginalMuted(false); setIsAddedMuted(false); }}>
              <Ionicons name="close-circle" size={20} color={DS.sub} />
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={goToAddSound} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: DS.card2, borderRadius: 12, padding: 12, marginTop: 14, borderWidth: 1, borderColor: DS.border }}>
            <Ionicons name="musical-notes-outline" size={18} color={DS.sub} />
            <Text style={{ color: DS.sub, fontSize: 13 }}>Add Sound - Original Sound baj raha hai</Text>
            <Ionicons name="chevron-forward" size={16} color={DS.sub} style={{ marginLeft: 'auto' }} />
          </Pressable>
        )}

        <View style={styles.chipRow}>
          {selectedLocation && (
            <View style={[styles.selectedTag, { backgroundColor: DS.card2 }]}>
              <Ionicons name="location" size={14} color={DS.purple} />
              <Text style={[styles.selectedTagText, { color: DS.purple }]}>{locationName}</Text>
              <Pressable onPress={() => setSelectedLocation(null)}><Ionicons name="close-circle" size={14} color={DS.sub} /></Pressable>
            </View>
          )}
          {selectedHashtags.map(h => (
            <View key={String(typeof h === 'string' ? h : toText(h?.id ?? h?.name, ''))} style={[styles.hashChip, { backgroundColor: DS.card2, borderColor: DS.border }]}>
              <Text style={[styles.hashChipText, { color: DS.purple }]}>{typeof h === 'string' ? h : toText(h?.name, '')}</Text>
              <Pressable onPress={() => setSelectedHashtags(selectedHashtags.filter(x => toText(x?.id ?? x?.name, '') !== toText(h?.id ?? h?.name, '')))}><Ionicons name="close-circle" size={14} color={DS.purple} /></Pressable>
            </View>
          ))}
          {taggedPeople?.length > 0 && taggedPeople.map(p => (
            <View key={String(typeof p === 'string' ? p : toText(p?.id ?? p?.username, ''))} style={[styles.hashChip, { backgroundColor: DS.card2, borderColor: DS.border }]}>
              <Text style={[styles.hashChipText, { color: DS.purple }]}>@{typeof p === 'string' ? p : toText(p?.username, '')}</Text>
              <Pressable onPress={() => setTaggedPeople(taggedPeople.filter(x => toText(x?.id ?? x?.username, '') !== toText(p?.id ?? p?.username, '')))}><Ionicons name="close-circle" size={14} color={DS.purple} /></Pressable>
            </View>
          ))}
        </View>

        <View style={[styles.line, { backgroundColor: DS.border }]} />
        <Text style={[styles.postSettings, { color: DS.text }]}>Post Settings</Text>

        <Pressable style={[styles.dropBtn, { backgroundColor: DS.card2, borderColor: DS.border }]} onPress={() => setShowAudience(true)}><Text style={[styles.dropText, { color: DS.text }]}>Audience: {audienceText}</Text><Ionicons name="chevron-down" size={20} color={DS.text} /></Pressable>
        <Pressable style={[styles.dropBtn, { backgroundColor: DS.card2, borderColor: DS.border }]} onPress={() => setShowPostTo(true)}><Text style={[styles.dropText, { color: DS.text }]}>Post to: {postToText}</Text><Ionicons name="chevron-down" size={20} color={DS.text} /></Pressable>
        <Pressable style={[styles.dropBtn, { backgroundColor: DS.card2, borderColor: DS.border }]} onPress={() => setShowMore(true)}><Text style={[styles.dropText, { color: DS.text }]}>More Option</Text><Ionicons name="chevron-down" size={20} color={DS.text} /></Pressable>

        {/* ✅ FIX 1 - Upload Post button - Ab 40px upar + neeche 20px spacer, Back button ke andar nahi jayega */}
        <Pressable style={[styles.uploadBtn, { backgroundColor: DS.purple, opacity: uploading ? 0.6 : 1 }]} onPress={handleUploadPress} disabled={uploading}>
          {uploading ? <ActivityIndicator color="#fff" /> : <Text style={styles.uploadText}>Upload Post</Text>}
        </Pressable>
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* ✅ FIX 2 - Audience Modal - Close button - Neeche 56px + 20px spacer = Back button se 20px upar */}
      <Modal visible={showAudience} transparent animationType="slide" onRequestClose={() => setShowAudience(false)}>
        <View style={styles.modalBg}><View style={[styles.modalBox, { backgroundColor: DS.card }]}>
          <Text style={[styles.modalTitle, { color: DS.text }]}>Select Audience</Text>
          {['Public', 'Friends', 'Private', 'Only Me'].map(item => (
            <Pressable key={item} style={[styles.option, { borderBottomColor: DS.border }]} onPress={() => { setAudience(item); setShowAudience(false) }}><Text style={[styles.optionText, { color: DS.text }]}>{item}</Text>{audienceText === item && <Ionicons name="checkmark" size={20} color={DS.purple} />}</Pressable>
          ))}
          <Pressable style={[styles.closeBtn, { backgroundColor: DS.card2 }]} onPress={() => setShowAudience(false)}><Text style={{ color: DS.text }}>Close</Text></Pressable>
          <View style={styles.modalBottomSpacer} />
        </View></View>
      </Modal>

      {/* ✅ FIX 3 - Post to Modal - Close button - Same 20px upar */}
      <Modal visible={showPostTo} transparent animationType="slide" onRequestClose={() => setShowPostTo(false)}>
        <View style={styles.modalBg}><View style={[styles.modalBox, { backgroundColor: DS.card }]}>
          <Text style={[styles.modalTitle, { color: DS.text }]}>Post to</Text>
          {['Feed', 'Story', 'Shorts', 'Feed & Shorts'].map(item => (
            <Pressable key={item} style={[styles.option, { borderBottomColor: DS.border }]} onPress={() => { setPostTo(item); setShowPostTo(false) }}><Text style={[styles.optionText, { color: DS.text }]}>{item}</Text>{postToText === item && <Ionicons name="checkmark" size={20} color={DS.purple} />}</Pressable>
          ))}
          <Pressable style={[styles.closeBtn, { backgroundColor: DS.card2 }]} onPress={() => setShowPostTo(false)}><Text style={{ color: DS.text }}>Close</Text></Pressable>
          <View style={styles.modalBottomSpacer} />
        </View></View>
      </Modal>

      {/* ✅ FIX 4 - More Option Modal - Done button - Same 20px upar */}
      <Modal visible={showMore} transparent animationType="slide" onRequestClose={() => setShowMore(false)}>
        <View style={styles.modalBg}><View style={[styles.modalBox, { backgroundColor: DS.card }]}>
          <Text style={[styles.modalTitle, { color: DS.text }]}>More Options</Text>
          <Pressable style={[styles.moreItem, { borderBottomColor: DS.border }]} onPress={goToHashtag}>
            <View style={styles.moreLeft}><Text style={[styles.hashIcon, { color: DS.text }]}>#</Text><Text style={[styles.optionText, { color: DS.text }]}>Hashtags {selectedHashtags.length ? `• ${selectedHashtags.length}` : ''}</Text></View>
            <Ionicons name="chevron-forward" size={18} color={DS.sub} />
          </Pressable>
          <Pressable style={[styles.moreItem, { borderBottomColor: DS.border }]} onPress={goToTagPeople}>
            <View style={styles.moreLeft}><Text style={[styles.hashIcon, { color: DS.text }]}>@</Text><Text style={[styles.optionText, { color: DS.text }]}>Mention people {taggedPeople?.length ? `• ${taggedPeople.length}` : ''}</Text></View>
            <Ionicons name="chevron-forward" size={18} color={DS.sub} />
          </Pressable>
          <Pressable style={[styles.moreItem, { borderBottomColor: DS.border }]} onPress={goToLocation}>
            <View style={styles.moreLeft}><Ionicons name="location-outline" size={18} color={DS.text} /><Text style={[styles.optionText, { color: DS.text }]}>Add Location {selectedLocation ? `• ${locationName}` : ''}</Text></View>
            <Ionicons name="chevron-forward" size={18} color={DS.sub} />
          </Pressable>
          <Pressable style={[styles.moreItem, { borderBottomColor: DS.border }]} onPress={goToAddSound}>
            <View style={styles.moreLeft}><Ionicons name="musical-notes-outline" size={18} color={DS.text} /><Text style={[styles.optionText, { color: DS.text }]}>Change Sound {selectedSound ? `• ${toText(selectedSound.title || selectedSound.name, '')}` : ''}</Text></View>
            <Ionicons name="chevron-forward" size={18} color={DS.sub} />
          </Pressable>
          <View style={[styles.lineSmall, { backgroundColor: DS.border }]} />
          <View style={styles.switchRow}><Text style={[styles.optionText, { color: DS.text }]}>Allow Comments</Text><Switch value={allowComments} onValueChange={setAllowComments} thumbColor={allowComments ? DS.purple : DS.sub} trackColor={{ false: DS.card2, true: DS.purpleSoft }} /></View>
          <View style={styles.switchRow}><Text style={[styles.optionText, { color: DS.text }]}>Allow Duet</Text><Switch value={allowDuet} onValueChange={setAllowDuet} thumbColor={allowDuet ? DS.purple : DS.sub} trackColor={{ false: DS.card2, true: DS.purpleSoft }} /></View>
          <Pressable style={[styles.closeBtn, { backgroundColor: DS.card2 }]} onPress={() => setShowMore(false)}><Text style={{ color: DS.text }}>Done</Text></Pressable>
          <View style={styles.modalBottomSpacer} />
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 18 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  backCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  addDetails: { fontSize: 19, fontWeight: '700' },
  writeCap: { fontSize: 14, fontWeight: '600', marginBottom: 12, opacity: 0.9 },
  topRow: { flexDirection: 'row', gap: 12, width: '100%' },
  thumbBox: { width: width * 0.32, height: width * 0.44, borderRadius: 12, overflow: 'hidden' },
  thumbVideo: { width: '100%', height: '100%' },
  durationBadge: { position: 'absolute', bottom: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  durationText: { color: 'white', fontSize: 11, fontWeight: '700' },
  playBadge: { position: 'absolute', bottom: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.6)', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  editIcon: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.6)', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  customBadge: { position: 'absolute', top: 6, right: 6, backgroundColor: '#7C3AED', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  textCountBadge: { position: 'absolute', bottom: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  filterBadge: { position: 'absolute', top: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  captionBox: { flex: 1, borderRadius: 12, padding: 12, height: width * 0.44 },
  captionInput: { flex: 1, textAlignVertical: 'top', fontSize: 14 },
  counter: { fontSize: 11, alignSelf: 'flex-end', marginTop: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  line: { height: 1, marginVertical: 22 },
  postSettings: { fontWeight: '700', marginBottom: 14, fontSize: 14 },
  dropBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 15, borderRadius: 12, marginBottom: 12, borderWidth: 1 },
  dropText: { fontWeight: '600', fontSize: 14 },
  // ✅ FIX - Upload button 40px upar - marginTop 30 se 40, marginBottom 20 se 0 + spacer 20
  uploadBtn: { paddingVertical: 16, borderRadius: 14, alignItems: 'center', marginTop: 40, marginBottom: 0 },
  uploadText: { color: 'white', fontWeight: '800', fontSize: 15 },
  // ✅ FIX - Modal - Neeche 56px padding + 20px spacer = Back button se 20px upar Close / Done
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', paddingBottom: 56 },
  modalBox: { padding: 20, paddingBottom: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  modalBottomSpacer: { height: 20 },
  modalTitle: { fontWeight: '800', fontSize: 16, marginBottom: 16 },
  option: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15, borderBottomWidth: 0.5 },
  optionText: { fontSize: 14 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  closeBtn: { padding: 13, borderRadius: 12, alignItems: 'center', marginTop: 14 },
  moreItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5 },
  moreLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hashIcon: { fontSize: 18, fontWeight: '700', width: 18, textAlign: 'center' },
  lineSmall: { height: 1, marginVertical: 10 },
  selectedTag: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  selectedTagText: { fontSize: 12, fontWeight: '600' },
  hashChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  hashChipText: { fontSize: 12, fontWeight: '600' },
});