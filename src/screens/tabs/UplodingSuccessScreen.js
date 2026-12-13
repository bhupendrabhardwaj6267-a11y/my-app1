import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { getProfile } from '../../ProfileStore';

// ✅ FIX - Koi bhi value object ho to sirf uska naam nikalega, object kabhi Text me nahi jayega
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

// FIX - NAAM - ProfileStore se asli login wala naam, Arjun / @you fallback nahi
const getMe = () => {
  try {
    const p = getProfile?.() || {};
    const username = String(p.username || p.handle || '').replace('@','').trim();
    const name = String(p.name || p.fullName || p.displayName || '').trim();
    if (username || name) return { username, handle: username, name: name || username, fullName: name || username, userId: String(p.id || p.userId || username), avatar: p.avatar || p.photo || null };
  } catch {}
  return { username: 'user', handle: 'user', name: 'User', fullName: 'User', userId: 'user', avatar: null };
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
    selectedSound, addedSoundUrl: paramAddedSoundUrl,
    originalVol, addedVol, isOriginalMuted, isAddedMuted,
    filter, effect, texts, cover: paramCover, thumbnail: paramThumb, customCover: paramCustomCover, hashtags, location, locationName: paramLocationName, locationObj,
    newVideo: paramNewVideo,
    // FIX - NAAM - Uploading se aaya naam pehle lo, wahi asli uploader hai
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

  // ✅ MAIN FIX - Location yahin pe pakka STRING bana diya. Chahe Uploading se object aaye ya string, aage sirf naam jayega.
  const cleanLocation = getLocationName(location) || getLocationName(paramLocationName) || getLocationName(locationObj) || getLocationName(paramNewVideo?.location) || getLocationName(paramNewVideo?.locationName) || null;
  const cleanCaption = toText(caption, '') || toText(paramNewVideo?.caption, '') || toText(paramNewVideo?.title, '') || 'My new video';
  const cleanFilter = toText(filter, 'normal') || toText(paramNewVideo?.filter, 'normal') || 'normal';
  const cleanEffect = toText(effect, 'none') || toText(paramNewVideo?.effect, 'none') || 'none';

  // FIX - NAAM - 1st: Uploading se aaya naam, 2nd: newVideo me save naam, 3rd: ProfileStore se naam. @you / Arjun kabhi nahi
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
    const s = paramNewVideo?.selectedSound || selectedSound;
    if (!s) return null;
    if (typeof s === 'string') return { id: s, title: s, name: s, artist: '', url: paramNewVideo?.addedSoundUrl || paramAddedSoundUrl || '', uri: paramNewVideo?.addedSoundUrl || paramAddedSoundUrl || '', cover: '' };
    const url = s.url || s.uri || paramNewVideo?.addedSoundUrl || paramAddedSoundUrl || '';
    return { id: s.id, title: toText(s.title || s.name, ''), name: toText(s.name || s.title, ''), artist: toText(s.artist, ''), url, uri: url, cover: s.cover };
  })();

  const addedSoundUrl = cleanSound?.url || cleanSound?.uri || paramNewVideo?.addedSoundUrl || paramAddedSoundUrl || null;

  const newShort = paramNewVideo ? {
    ...paramNewVideo,
    // ✅ FIX - Spread ke BAAD overwrite - object wali location ko string se daba diya, ab Profile me crash nahi hoga
    // FIX - NAAM - Spread ke baad naam bhi pakka overwrite, taaki purana Arjun / @you wapas na aaye
    name: myName, fullName: myName, displayName: myName, ownerName: myName,
    username: myHandle, handle: '@' + myHandle, userId: myUserId,
    avatar: myAvatar, photo: myAvatar,
    caption: cleanCaption, title: cleanCaption,
    location: cleanLocation, locationName: cleanLocation,
    filter: cleanFilter, effect: cleanEffect,
    cover: safeCover, image: safeCover, thumbnail: safeCover,
    video: finalVideoUri, videoUri: finalVideoUri,
    selectedSound: cleanSound,
    addedSoundUrl: addedSoundUrl,
  } : {
    id: Date.now().toString(),
    // FIX - NAAM - @you hata diya, ab asli naam aayega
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
    addedSoundUrl: addedSoundUrl,
    originalVol: originalVol ?? 100,
    addedVol: addedVol ?? 100,
    isOriginalMuted: isOriginalMuted ?? false,
    isAddedMuted: isAddedMuted ?? false,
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

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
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
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
});