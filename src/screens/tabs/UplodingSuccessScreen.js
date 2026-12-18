import React from 'react';
import { View, Text, StyleSheet, Pressable, Image, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { getProfile } from '../../ProfileStore';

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

const getMe = () => {
  try {
    const p = getProfile?.() || {};
    const username = String(p.username || p.handle || '').replace('@','').trim();
    const name = String(p.name || p.fullName || p.displayName || '').trim();
    if (username || name) return { username, handle: username, name: name || username, fullName: name || username, userId: String(p.id || p.userId || username), avatar: p.avatar || p.photo || null };
  } catch {}
  return { username: 'user', handle: 'user', name: 'User', fullName: 'User', userId: 'user', avatar: null };
};

const normalizeSound = (s, fallbackUrl) => {
  if (!s) return null;
  if (typeof s === 'string') return { id: s, title: s, name: s, artist: '', url: fallbackUrl || '', uri: fallbackUrl || '', cover: '', source: '', needLoop: true, loopCount: 1, durationSec: 30, duration: '', videoDuration: 0 };
  const url = s.url || s.uri || fallbackUrl || '';
  return {
    id: s.id || url || s.title || s.name || '',
    title: toText(s.title || s.name, ''),
    name: toText(s.name || s.title, ''),
    artist: toText(s.artist, ''),
    url, uri: url,
    cover: s.cover || '',
    source: s.source || '',
    needLoop: s.needLoop ?? true,
    loopCount: s.loopCount ?? 1,
    durationSec: s.durationSec || 30,
    duration: s.duration || '',
    videoDuration: s.videoDuration || 0,
  };
};

export default function UploadSuccessScreen({ route, navigation }) {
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

  const {
    selectedQuality, totalMB, caption, video, videoUri, uri, fileUri,
    selectedSound, addedSound, addedSoundUrl: paramAddedSoundUrl, addedSoundUri: paramAddedSoundUri,
    addedSoundTitle: paramAddedSoundTitle, addedSoundArtist: paramAddedSoundArtist,
    needLoop: paramNeedLoop, loopCount: paramLoopCount,
    originalVol, addedVol, isOriginalMuted, isAddedMuted,
    filter, effect, texts, cover: paramCover, thumbnail: paramThumb, customCover: paramCustomCover, hashtags, location, locationName: paramLocationName, locationObj,
    newVideo: paramNewVideo,
    name: paramName, fullName: paramFullName, displayName: paramDisplayName, ownerName: paramOwnerName,
    username: paramUsername, handle: paramHandle, userId: paramUserId, avatar: paramAvatar, photo: paramPhoto,
  } = route.params || {};

  const safeCover = (typeof paramCustomCover === 'string' && paramCustomCover.length > 0 ? paramCustomCover : null)
    || (typeof paramNewVideo?.cover === 'string' && paramNewVideo.cover.length > 0 ? paramNewVideo.cover : null)
    || (typeof paramNewVideo?.thumbnail === 'string' && paramNewVideo.thumbnail.length > 0 ? paramNewVideo.thumbnail : null)
    || (typeof paramCover === 'string' && paramCover.length > 0 ? paramCover : null)
    || (typeof paramThumb === 'string' && paramThumb.length > 0 ? paramThumb : null)
    || '';
  const finalVideoUri = paramNewVideo?.video || paramNewVideo?.videoUri || video || videoUri || uri || fileUri || '';

  const cleanLocation = getLocationName(location) || getLocationName(paramLocationName) || getLocationName(locationObj) || getLocationName(paramNewVideo?.location) || getLocationName(paramNewVideo?.locationName) || null;
  const cleanCaption = toText(caption, '') || toText(paramNewVideo?.caption, '') || toText(paramNewVideo?.title, '') || 'My new video';
  const cleanFilter = toText(filter, 'normal') || toText(paramNewVideo?.filter, 'normal') || 'normal';
  const cleanEffect = toText(effect, 'none') || toText(paramNewVideo?.effect, 'none') || 'none';

  const me = getMe();
  const myName = String(paramName || paramFullName || paramDisplayName || paramOwnerName || paramNewVideo?.name || paramNewVideo?.fullName || paramNewVideo?.displayName || paramNewVideo?.ownerName || me.name || 'User').trim();
  const myHandle = String(paramUsername || paramHandle || paramNewVideo?.username || paramNewVideo?.handle || me.username || 'user').replace('@','').trim() || 'user';
  const myUserId = String(paramUserId || paramNewVideo?.userId || me.userId || myHandle);
  const myAvatar = paramAvatar || paramPhoto || paramNewVideo?.avatar || paramNewVideo?.photo || me.avatar || 'https://i.pravatar.cc/200?img=12';

  const getShortQuality = () => {
    if (!selectedQuality) return '1080p';
    if (typeof selectedQuality === 'string') return selectedQuality.split(' ')[0];
    if (selectedQuality.id) return toText(selectedQuality.id, '1080p');
    const label = toText(selectedQuality.label, '1080p');
    return label.split(' ')[0];
  };
  const shortQuality = getShortQuality();
  const fullQualityLabel = toText(selectedQuality?.label, '1080p Full HD');

  const cleanSound = (() => {
    const s = paramNewVideo?.selectedSound || paramNewVideo?.addedSound || selectedSound || addedSound;
    const fallbackUrl = paramNewVideo?.addedSoundUrl || paramNewVideo?.addedSoundUri || paramAddedSoundUrl || paramAddedSoundUri || '';
    if (!s && !fallbackUrl) return null;
    if (!s) return normalizeSound({ title: paramAddedSoundTitle || paramNewVideo?.addedSoundTitle, artist: paramAddedSoundArtist || paramNewVideo?.addedSoundArtist, url: fallbackUrl, needLoop: paramNeedLoop ?? paramNewVideo?.needLoop, loopCount: paramLoopCount ?? paramNewVideo?.loopCount }, fallbackUrl);
    const c = normalizeSound(s, fallbackUrl);
    if (paramAddedSoundTitle || paramNewVideo?.addedSoundTitle) { c.title = paramAddedSoundTitle || paramNewVideo?.addedSoundTitle; c.name = c.title; }
    if (paramAddedSoundArtist || paramNewVideo?.addedSoundArtist) c.artist = paramAddedSoundArtist || paramNewVideo?.addedSoundArtist;
    if (paramNeedLoop !== undefined) c.needLoop = paramNeedLoop;
    else if (paramNewVideo?.needLoop !== undefined) c.needLoop = paramNewVideo.needLoop;
    if (paramLoopCount !== undefined) c.loopCount = paramLoopCount;
    else if (paramNewVideo?.loopCount !== undefined) c.loopCount = paramNewVideo.loopCount;
    return c;
  })();

  const addedSoundUrl = cleanSound?.url || cleanSound?.uri || paramNewVideo?.addedSoundUrl || paramAddedSoundUrl || null;

  const finalOriginalVol = originalVol ?? paramNewVideo?.originalVol ?? paramNewVideo?.originalVolume ?? 100;
  const finalAddedVol = addedVol ?? paramNewVideo?.addedVol ?? paramNewVideo?.addedVolume ?? 100;
  const finalIsOriginalMuted = isOriginalMuted ?? paramNewVideo?.isOriginalMuted ?? paramNewVideo?.originalMuted ?? false;
  const finalIsAddedMuted = isAddedMuted ?? paramNewVideo?.isAddedMuted ?? paramNewVideo?.addedMuted ?? false;
  const finalNeedLoop = paramNeedLoop ?? paramNewVideo?.needLoop ?? cleanSound?.needLoop ?? true;
  const finalLoopCount = paramLoopCount ?? paramNewVideo?.loopCount ?? cleanSound?.loopCount ?? 1;

  const newShort = paramNewVideo ? {
    ...paramNewVideo,
    name: myName, fullName: myName, displayName: myName, ownerName: myName,
    username: myHandle, handle: '@' + myHandle, userId: myUserId,
    avatar: myAvatar, photo: myAvatar,
    caption: cleanCaption, title: cleanCaption,
    location: cleanLocation, locationName: cleanLocation,
    filter: cleanFilter, effect: cleanEffect,
    cover: safeCover, image: safeCover, thumbnail: safeCover,
    video: finalVideoUri, videoUri: finalVideoUri,
    selectedSound: cleanSound,
    addedSound: cleanSound,
    addedSoundUrl: addedSoundUrl,
    addedSoundUri: addedSoundUrl,
    addedSoundTitle: cleanSound?.title || cleanSound?.name || '',
    addedSoundArtist: cleanSound?.artist || '',
    needLoop: finalNeedLoop,
    loopCount: finalLoopCount,
    originalVol: finalOriginalVol,
    addedVol: finalAddedVol,
    isOriginalMuted: finalIsOriginalMuted,
    isAddedMuted: finalIsAddedMuted,
  } : {
    id: Date.now().toString(),
    name: myName, fullName: myName, displayName: myName, ownerName: myName,
    username: myHandle, handle: '@' + myHandle, userId: myUserId,
    caption: cleanCaption, title: cleanCaption,
    sound: cleanSound?.title || cleanSound?.name || 'Original sound - you',
    likes: 0, comments: 0, shares: 0,
    isFollowing: true, isLiked: false, isSaved: false,
    video: finalVideoUri, videoUri: finalVideoUri,
    avatar: myAvatar, photo: myAvatar,
    cover: safeCover, image: safeCover, thumbnail: safeCover,
    selectedSound: cleanSound,
    addedSound: cleanSound,
    addedSoundUrl: addedSoundUrl,
    addedSoundUri: addedSoundUrl,
    addedSoundTitle: cleanSound?.title || '',
    addedSoundArtist: cleanSound?.artist || '',
    needLoop: finalNeedLoop,
    loopCount: finalLoopCount,
    originalVol: finalOriginalVol,
    addedVol: finalAddedVol,
    isOriginalMuted: finalIsOriginalMuted,
    isAddedMuted: finalIsAddedMuted,
    filter: cleanFilter,
    effect: cleanEffect,
    texts: texts || [],
    hashtags, location: cleanLocation, locationName: cleanLocation,
  };

  const goToProfile = () => {
    navigation.dispatch(CommonActions.navigate({ name: 'Profile', params: { newPost: newShort, newShort: newShort, newVideo: newShort, posts: [newShort] }, merge: true }));
  };
  const goToShorts = () => {
    navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Shorts', params: { newVideo: newShort } }] }));
  };

  // ✅ FIX - Bottom 5 Icon - Isi screen pe fix - Navigate Fix
  const goBottom = (name) => {
    try {
      if (name === 'Upload') { navigation.navigate('Upload'); return; }
      if (name === 'Profile') { goToProfile(); return; }
      if (name === 'Shorts') { goToShorts(); return; }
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

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      {/* ✅ FIX - Scrolling - Koi bhi text / button icon ke neeche aaye to scroll karke dikhega */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={[styles.checkCircle, { backgroundColor: DS.purple }]}>
            <Ionicons name="checkmark" size={42} color="white" />
          </View>
          <Text style={[styles.title, { color: DS.text }]}>Post Uploaded!</Text>
          <Text style={[styles.sub, { color: DS.sub }]}>Your video is now live in {fullQualityLabel}</Text>

          {safeCover ? (
            <View style={[styles.thumbBox, { borderColor: DS.border }]}>
              <Image source={{ uri: safeCover }} style={styles.thumb} resizeMode="cover" />
              <View style={styles.playBadge}><Ionicons name="play" size={14} color="#fff" /></View>
              <View style={styles.thumbInfo}>
                <Text style={[styles.thumbTitle, { color: DS.text }]} numberOfLines={2}>{newShort.caption || 'My new video'}</Text>
                <Text style={[styles.thumbSub, { color: DS.sub }]} numberOfLines={1}>{shortQuality} • {totalMB || '12.4'} MB</Text>
              </View>
            </View>
          ) : null}

          {cleanSound ? (
            <Text style={[styles.soundText, { color: DS.purple }]} numberOfLines={1}>{toText(cleanSound.title || cleanSound.name, '')} • Original {newShort.isOriginalMuted ? 'Muted' : `${newShort.originalVol}%`} • Added {newShort.isAddedMuted ? 'Muted' : `${newShort.addedVol}%`}</Text>
          ) : null}

          <View style={[styles.statsBox, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={styles.stat}>
              <Text style={[styles.statVal, { color: DS.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{totalMB || '12.4'} MB</Text>
              <Text style={[styles.statLabel, { color: DS.sub }]}>Size</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: DS.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statVal, { color: DS.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{shortQuality}</Text>
              <Text style={[styles.statLabel, { color: DS.sub }]}>Quality</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: DS.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statVal, { color: DS.text }]} numberOfLines={1}>100%</Text>
              <Text style={[styles.statLabel, { color: DS.sub }]}>Done</Text>
            </View>
          </View>

          <View style={styles.btnRow}>
            <Pressable style={[styles.primaryBtn, { backgroundColor: DS.purple }]} onPress={goToProfile}>
              <Text style={styles.primaryText}>View in Profile</Text>
            </Pressable>
            <Pressable style={[styles.secondaryBtn, { backgroundColor: DS.card2, borderColor: DS.border }]} onPress={goToShorts}>
              <Text style={[styles.secondaryText, { color: DS.text }]}>View in Shorts</Text>
            </Pressable>
          </View>
          <View style={{ height: 20 }} />
        </View>
      </ScrollView>
      {/* ✅ FIX - Bottom Icon - Fix jagah pe - Neeche chipka, udega nahi */}
      <BottomNav active="Shorts" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingBottom: 20 },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  checkCircle: { width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 14, marginTop: 8, textAlign: 'center' },
  soundText: { fontSize: 12, fontWeight: '700', marginTop: 8, textAlign: 'center' },
  thumbBox: { flexDirection: 'row', gap: 12, marginTop: 18, padding: 10, borderRadius: 12, borderWidth: 1, width: '100%', alignItems: 'center' },
  thumb: { width: 56, height: 76, borderRadius: 8, backgroundColor: '#1A1A26' },
  playBadge: { position: 'absolute', left: 18, bottom: 18, backgroundColor: 'rgba(0,0,0,0.6)', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  thumbInfo: { flex: 1 },
  thumbTitle: { fontWeight: '600', fontSize: 14 },
  thumbSub: { fontSize: 12, marginTop: 4 },
  statsBox: { flexDirection: 'row', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 8, marginTop: 18, width: '100%', borderWidth: 1, alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  statVal: { fontWeight: '700', fontSize: 15, textAlign: 'center' },
  statLabel: { fontSize: 11, marginTop: 2 },
  divider: { width: 1, height: 32 },
  btnRow: { flexDirection: 'row', gap: 12, marginTop: 24, width: '100%' },
  primaryBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  primaryText: { color: 'white', fontWeight: '700' },
  secondaryBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1 },
  secondaryText: { fontWeight: '600' },
  // ✅ FIX - Bottom 5 Icon - Fix jagah pe - Back button se 20px upar, udega nahi
  bottomTabs: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 12, paddingBottom: 24, borderTopWidth: 1 },
  bottomIconBtn: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
  tabPlus: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});