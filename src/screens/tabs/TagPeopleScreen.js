import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, FlatList, Dimensions, Image, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { searchTagPeople, saveVideoTags, sendChat } from '../../api';
import { useTheme } from '../../context/ThemeContext';
import { addNotification } from '../../NotificationStore';
import { getProfile } from '../../ProfileStore';

const { width } = Dimensions.get('window');
const MAX_TAG = 20;
const PAGE_SIZE = 20;

const AVATAR_COLORS = ['#7C3AED', '#10B981', '#3B82F6', '#F59E0B', '#EC4899', '#EF4444', '#06B6D4', '#8B5CF6'];

function SafePreview({ cover, thumbnail, customCover, style }) {
  const safeCover = (typeof customCover === 'string' && customCover.length > 0 ? customCover : null)
    || (typeof cover === 'string' && cover.length > 0 ? cover : null)
    || (typeof thumbnail === 'string' && thumbnail.length > 0 ? thumbnail : null);
  return (
    <View style={[style, { backgroundColor: '#1A1A26', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }]}>
      {safeCover ? (
        <Image source={{ uri: safeCover }} style={style} resizeMode="cover" />
      ) : (
        <View style={[style, { alignItems: 'center', justifyContent: 'center' }]}>
          <Ionicons name="videocam-outline" size={48} color="#555" />
          <Text style={{ color: '#888', fontSize: 12, marginTop: 8 }}>No Thumbnail</Text>
        </View>
      )}
      <View style={{ position: 'absolute', backgroundColor: 'rgba(0,0,0,0.6)', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="play" size={20} color="white" />
      </View>
    </View>
  );
}

const getInitial = (name) => String(name || '?').trim()?.charAt(0)?.toUpperCase() || '?';
const getAvatarColor = (name) => {
  let hash = 0; const s = String(name || '');
  for (let i = 0; i < s.length; i++) hash += s.charCodeAt(i);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};
const numOr = (v, fb = 0) => { const n = Number(v); return (!isNaN(n) && n >= 0) ? n : fb; };
const cleanKey = (s) => String(s || '').replace('@','').toLowerCase().replace(/[^a-z0-9]/g, '_');

// ✅ FIX - Apna profile pehle, route.params baad me. Pehle route.params se galat handle aa jata tha
const getMyProfile = () => { try { return getProfile?.() || {}; } catch { return {}; } };
const getMyHandle = (params) => {
  const p = getMyProfile();
  const fromProfile = String(p.username || p.handle || '').replace('@','').trim().toLowerCase();
  if (fromProfile) return fromProfile;
  const fromParams = String(params?.username || params?.handle || '').replace('@','').trim().toLowerCase();
  if (fromParams) return fromParams;
  return 'user';
};
const getMyName = (params) => {
  const p = getMyProfile();
  const fromProfile = String(p.name || p.fullName || p.displayName || '').trim();
  if (fromProfile) return fromProfile;
  const fromParams = String(params?.name || params?.fullName || params?.displayName || params?.ownerName || '').trim();
  if (fromParams) return fromParams;
  const clean = getMyHandle(params);
  if (clean && clean !== 'user') return clean.split(/[._\s]+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  return 'User';
};
const getMyAvatar = () => {
  const p = getMyProfile();
  return p.photo || p.avatar || p.avatarUrl || p.image || '';
};
const getMyUsername = (params) => { return '@' + getMyHandle(params); };
const getTime = () => { const now = new Date(); let h = now.getHours(); const m = now.getMinutes().toString().padStart(2, '0'); const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${m} ${ampm}`; };

export default function TagPeopleScreen({ route, navigation }) {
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

  const { videoUri, alreadySelected, caption, cover, thumbnail, customCover, postType, videoUrl, isLong, returnTo, fromUploadDetails } = route.params || {};
  const isFromUploadDetails = fromUploadDetails === true || returnTo === 'UploadDetails' || returnTo === 'UploadDetailsScreen';
  const safeCover = (typeof customCover === 'string' && customCover.length > 0 ? customCover : null)
    || (typeof cover === 'string' && cover.length > 0 ? cover : null)
    || (typeof thumbnail === 'string' && thumbnail.length > 0 ? thumbnail : null)
    || '';

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(() => {
    try {
      const arr = Array.isArray(alreadySelected) ? alreadySelected : [];
      return arr.map(p => typeof p === 'string' ? String(p) : String(p?.id)).filter(Boolean);
    } catch { return []; }
  });
  const [confirming, setConfirming] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [people, setPeople] = useState([]);
  const [loadingPeople, setLoadingPeople] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [apiError, setApiError] = useState('');
  const requestId = useRef(0);
  // ✅ FIX - PostId ek baar hi banega. UploadDetails wala postId hi use hoga, naya nahi banega
  const postIdRef = useRef(String(route.params?.postId || route.params?.id || route.params?.draftId || `pending_${Date.now()}`));

  // ✅ FIX - Tag ke liye PURA sharedVideo banao - aadha nahi. Shorts / ChatDetail wala hi format
  const buildSharedVideo = useCallback((kind) => {
    const params = route.params || {};
    const myName = getMyName(params);
    const myUsername = getMyUsername(params);
    const videoTitle = caption || params.title || 'Your Video';
    const finalVideo = videoUri || videoUrl || params.video || params.videoUrl || '';
    const sel = params.selectedSound || params.addedSound || params.sound || null;
    const soundUrl = sel?.url || sel?.uri || params.addedSoundUrl || params.addedSoundUri || params.soundUrl || null;
    const selFull = soundUrl ? {
      ...sel, url: soundUrl, uri: soundUrl,
      title: sel.title || sel.name || params.addedSoundTitle || 'Added Sound',
      name: sel.name || sel.title || params.addedSoundTitle || 'Added Sound',
      artist: sel.artist || params.addedSoundArtist || '',
      needLoop: sel.needLoop ?? params.needLoop ?? true,
      loopCount: sel.loopCount ?? params.loopCount ?? 1,
    } : null;
    return {
      kind, postType: kind, type: kind,
      id: postIdRef.current, postId: postIdRef.current,
      title: videoTitle, caption: videoTitle,
      video: finalVideo, videoUrl: finalVideo, videoUri: finalVideo,
      cover: safeCover, image: safeCover, thumbnail: safeCover,
      // ✅ FIX - Pehle ye '' tha, isliye Chat me dummy + 5.4M aata tha. Ab real count jayega
      likes: numOr(params.likes ?? params.likeCount, 0),
      likeCount: numOr(params.likes ?? params.likeCount, 0),
      comments: numOr(params.comments ?? params.commentCount, 0),
      commentCount: numOr(params.comments ?? params.commentCount, 0),
      shares: numOr(params.shares ?? params.sends, 0),
      sends: numOr(params.sends ?? params.shares, 0),
      views: numOr(params.views ?? params.viewCount, 0),
      viewCount: numOr(params.views ?? params.viewCount, 0),
      duration: params.duration ?? params.durationSec ?? '',
      durationSec: params.durationSec ?? params.duration ?? 0,
      username: myUsername, handle: myUsername,
      ownerName: myName, name: myName,
      userId: getMyHandle(params),
      avatar: getMyAvatar(), photo: getMyAvatar(),
      isFollowing: false, isLiked: false, isSaved: false,
      // ✅ FIX - Sound + Volume - Pehle kat jata tha, isliye Chat se khola Short Original bajata tha
      selectedSound: selFull, addedSound: selFull,
      addedSoundUrl: soundUrl, addedSoundUri: soundUrl,
      addedSoundTitle: selFull?.title || params.addedSoundTitle || '',
      addedSoundArtist: selFull?.artist || params.addedSoundArtist || '',
      needLoop: selFull?.needLoop ?? params.needLoop ?? true,
      loopCount: selFull?.loopCount ?? params.loopCount ?? 1,
      originalVol: params.originalVol ?? params.originalVolume ?? 100,
      addedVol: params.addedVol ?? params.addedVolume ?? 100,
      isOriginalMuted: params.isOriginalMuted ?? params.originalMuted ?? false,
      isAddedMuted: params.isAddedMuted ?? params.addedMuted ?? false,
      filter: params.filter || 'normal',
      effect: params.effect || 'none',
      texts: params.texts || [],
      hashtags: params.hashtags || [],
      taggedPeople: [],
    };
  }, [route.params, caption, videoUri, videoUrl, safeCover]);

  const fetchPeople = useCallback(async (q = '', pageNum = 0, append = false) => {
    const myReq = ++requestId.current;
    if (!append) setLoadingPeople(true);
    setApiError('');
    try {
      const myHandle = getMyHandle(route.params);
      const data = await searchTagPeople(q, pageNum, myHandle);
      if (myReq !== requestId.current) return;
      const formatted = (data || []).map(u => ({
        id: String(u.id || u.username || ''),
        name: u.fullName || u.name || u.username || 'User',
        username: (u.username || u.handle || u.id || '').replace('@',''),
        avatar: u.photo || u.avatar || null,
        photo: u.photo || u.avatar || null,
        verified: !!u.verified,
        // ✅ FIX - Pehle hamesha false tha, ab Backend wala bachayega
        isFollowing: u.isFollowing ?? u.following ?? false,
      }));
      if (append) {
        setPeople(prev => {
          const ids = new Set(prev.map(p => p.id));
          return [...prev, ...formatted.filter(f => !ids.has(f.id))];
        });
      } else {
        setPeople(formatted);
      }
      setHasMore(formatted.length === PAGE_SIZE);
    } catch (e) {
      console.log('Fetch People Error:', e?.message);
      if (myReq === requestId.current) setApiError('Backend se connect nahi ho raha! Backend chal raha hai kya? IP check karo!');
    }
    if (myReq === requestId.current) setLoadingPeople(false);
  }, [route.params]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(0);
      setHasMore(true);
      fetchPeople(search, 0, false);
    }, search ? 400 : 0);
    return () => clearTimeout(t);
  }, [search, fetchPeople]);

  const loadMore = useCallback(() => {
    if (loadingPeople || !hasMore) return;
    const next = page + 1;
    setPage(next);
    fetchPeople(search, next, true);
  }, [loadingPeople, hasMore, page, search, fetchPeople]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(0);
    await fetchPeople(search, 0, false);
    setRefreshing(false);
  }, [search, fetchPeople]);

  const filtered = people;
  const selectedPeople = useMemo(() => people.filter(p => selected.includes(p.id)), [people, selected]);
  const allSelectedPeople = useMemo(() => {
    const fromAlready = (alreadySelected || []).filter(p => typeof p === 'object' && p?.id && selected.includes(String(p.id)) && !selectedPeople.find(s => s.id === String(p.id))).map(p => ({ id: String(p.id), name: p.name || p.fullName || p.username, username: (p.username || p.handle || p.id || '').replace('@',''), avatar: p.photo || p.avatar || null }));
    return [...selectedPeople, ...fromAlready];
  }, [selectedPeople, alreadySelected, selected]);

  const toggleSelect = (id) => {
    if (!id) return;
    const sid = String(id);
    if (selected.includes(sid)) setSelected(prev => prev.filter(x => x !== sid));
    else {
      if (selected.length >= MAX_TAG) { Alert.alert('Limit Reached', `You can tag up to ${MAX_TAG} people.`); return; }
      setSelected(prev => [...prev, sid]);
    }
  };

  const handleDone = () => {
    if (selected.length === 0) { Alert.alert('Select People', 'Kam se kam 1 bande ko tag karo.'); return; }
    setShowConfirm(true);
  };

  const sendVideoToChats = async () => {
    const myName = getMyName(route.params);
    const myUsername = getMyUsername(route.params);
    const myHandleClean = getMyHandle(route.params);
    const videoTitle = caption || 'Your Video';
    const rawKind = String(postType || '').toLowerCase();
    const kind = isLong === true || rawKind === 'long' ? 'long' : 'short';
    const type = kind === 'long' ? 'shared-long' : 'shared-short';
    const postId = postIdRef.current;
    const sharedVideo = { ...buildSharedVideo(kind), taggedPeople: allSelectedPeople };
    const now = Date.now();

    for (const person of allSelectedPeople) {
      try {
        const personUsername = String(person.username || person.id || '').replace('@','').toLowerCase();
        const personId = String(person.id || personUsername);
        // ✅ FIX - ChatKey teeno pe save karo: ID + Username + Name. ChatDetail kahi se bhi khole, mil jayega
        const chatKeys = [...new Set([
          `@chat_${cleanKey(personId)}`,
          personUsername ? `@chat_${cleanKey(personUsername)}` : null,
          person.name ? `@chat_${cleanKey(person.name)}` : null,
        ].filter(Boolean))];

        const msg = {
          id: `shared-${now}-${personId}`,
          type, text: kind === 'long' ? 'Long Video' : 'Short Video',
          time: getTime(), me: true, status: 'sent', seen: false,
          createdAt: now, // ✅ FIX - Pehle createdAt hi nahi tha, isliye sort galat hota tha
          sharedVideo,
        };

        for (const chatKey of chatKeys) {
          try {
            const savedRaw = await AsyncStorage.getItem(chatKey);
            let savedMsgs = [];
            try { savedMsgs = savedRaw ? JSON.parse(savedRaw) : []; if (!Array.isArray(savedMsgs)) savedMsgs = []; } catch { savedMsgs = []; }
            const already = savedMsgs.some(m => m?.sharedVideo && String(m.sharedVideo.id || m.sharedVideo.postId) === String(postId));
            if (!already) {
              savedMsgs.push(msg);
              await AsyncStorage.setItem(chatKey, JSON.stringify(savedMsgs));
            }
          } catch {}
        }

        // ✅ FIX - Backend ko bhi bhejo, taaki dusre ke phone me bhi Tag wala message aaye. Pehle sirf apne phone me save hota tha
        try {
          if (typeof sendChat === 'function') {
            await sendChat({
              from: myHandleClean,
              to: personUsername || personId,
              text: `Tagged you in a video • ${videoTitle}`,
              message: `Tagged you in a video • ${videoTitle}`,
              type, sharedVideo, createdAt: now, isTag: true,
            });
          }
        } catch (e) { console.log('Tag sendChat backend fail (local saved):', e?.message); }

        const chatsRaw = await AsyncStorage.getItem('@myapp_chats_v1');
        let chatsList = [];
        try { chatsList = chatsRaw ? JSON.parse(chatsRaw) : []; if (!Array.isArray(chatsList)) chatsList = []; } catch { chatsList = []; }
        const idx = chatsList.findIndex(c => String(c?.id) === String(personId) || (c?.username && String(c.username).toLowerCase() === ('@' + personUsername)));
        const newItem = {
          id: idx >= 0 ? chatsList[idx].id : personId,
          userId: personId,
          username: '@' + personUsername, handle: '@' + personUsername,
          name: person.name, msg: `Tagged you in a video • ${videoTitle}`,
          time: 'Now', unread: 0, verified: !!person.verified, online: true,
          createdAt: now, lastSeen: now, // ✅ FIX - Chats list me bhi time bachao, warna sort galat hoga
        };
        const updated = idx >= 0 ? [newItem, ...chatsList.filter((_, i) => i !== idx)] : [newItem, ...chatsList];
        await AsyncStorage.setItem('@myapp_chats_v1', JSON.stringify(updated));
      } catch (e) {}
    }
  };

  const sendMentionNotifications = async () => {
    const myName = getMyName(route.params);
    const myUsername = getMyUsername(route.params);
    const myId = String(myUsername).replace('@','');
    const videoTitle = caption || 'Your Video';
    const finalVideo = videoUri || videoUrl || '';
    const rawKind = String(postType || '').toLowerCase();
    const kind = isLong === true || rawKind === 'long' ? 'long' : 'short';
    const postId = postIdRef.current;
    for (const person of allSelectedPeople) {
      try {
        await addNotification({
          type: 'mention', name: myName, username: myUsername,
          fromName: myName, fromUsername: myUsername, fromUser: myUsername, fromUserId: myId,
          senderName: myName, senderUsername: myUsername, senderId: myId,
          color: getAvatarColor(myName),
          text: `mentioned you in a video • ${videoTitle.slice(0, 30)}`,
          toUser: '@' + String(person.username).replace('@','').toLowerCase(),
          toUsername: '@' + String(person.username).replace('@','').toLowerCase(),
          toName: person.name, isFollowBack: false,
          postId, postTitle: videoTitle, postType: kind === 'long' ? 'long' : 'video',
          postVideo: finalVideo, postLink: finalVideo,
          postCover: safeCover, postImage: safeCover,
          postOwner: myUsername, postOwnerAvatar: getMyAvatar(), // ✅ FIX - Pehle '' tha, ab asli avatar jayega
          from: 'TagPeople', messageText: videoTitle,
        });
      } catch(e) {}
    }
  };

  const handleConfirm = async () => {
    if (confirming) return;
    setConfirming(true);
    try {
      const postId = postIdRef.current;
      if (allSelectedPeople.length > 0) {
        await saveVideoTags(postId, allSelectedPeople, getMyHandle(route.params), caption || 'Your Video');
      }
      if (allSelectedPeople.length > 0) await sendVideoToChats();
      if (allSelectedPeople.length > 0) await sendMentionNotifications();
    } catch (e) { console.log('Tag Save Error:', e); }
    setConfirming(false);
    if (isFromUploadDetails) {
      navigation.navigate({ name: 'UploadDetailsScreen', params: { ...route.params, taggedPeople: allSelectedPeople, tagSentToChat: true, postId: postIdRef.current }, merge: true });
      return;
    }
    navigation.navigate('Uploading', {
      ...route.params,
      videoUri: videoUri || videoUrl || '',
      caption: caption || '',
      cover: safeCover, thumbnail: safeCover,
      postType: postType || '', isLong: !!isLong,
      taggedPeople: allSelectedPeople, tagSentToChat: true,
      postId: postIdRef.current,
    });
  };

  const renderAvatar = (person, size = 44) => {
    const uri = person?.photo || person?.avatar;
    if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: getAvatarColor(person?.name), alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontSize: size * 0.45, fontWeight: '800' }}>{getInitial(person?.name)}</Text>
      </View>
    );
  };

  if (showConfirm) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <View style={styles.header}>
          <Pressable onPress={() => setShowConfirm(false)} style={[styles.backBtn, { backgroundColor: DS.card2, borderColor: DS.border }]}>
            <Ionicons name="arrow-back" size={20} color={DS.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: DS.text }]}>Confirm Tags</Text>
          <View style={{ width: 32 }} />
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
          <View style={[styles.videoWrapBig, { backgroundColor: DS.card }]}>
            <SafePreview cover={safeCover} thumbnail={safeCover} style={styles.video} />
            <View style={styles.videoBadge}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{caption || 'Your Video'}</Text></View>
          </View>
          <View style={[styles.confirmCard, { backgroundColor: DS.card2, borderColor: DS.border }]}>
            <Text style={[styles.cardTitle, { color: DS.text }]}>Tagged People • {allSelectedPeople.length}/20</Text>
            <Text style={[styles.cardSub, { color: DS.sub }]}>Confirm pe ye video inke Message Box + Notification dono me jayega - Upload se pehle hi</Text>
          </View>
          {allSelectedPeople.map(p => (
            <View key={String(p.id)} style={[styles.row, { borderBottomColor: DS.border }]}>
              {renderAvatar(p, 48)}
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.name, { color: DS.text }]} numberOfLines={1}>{p.name}</Text>
                <Text style={[styles.username, { color: DS.sub }]}>@{p.username}</Text>
              </View>
              <View style={[styles.tagBadge, { backgroundColor: DS.purpleSoft }]}>
                <Ionicons name="pricetag" size={12} color={DS.purple} />
                <Text style={{ color: DS.purple, fontSize: 11, fontWeight: '700' }}>Tagged</Text>
              </View>
              <Pressable onPress={() => toggleSelect(p.id)} style={{ marginLeft: 8 }}>
                <Ionicons name="close-circle" size={22} color={DS.sub} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
        <View style={{ padding: 16 }}>
          <Pressable style={[styles.confirmBtn, { backgroundColor: DS.purple, opacity: confirming ? 0.6 : 1, marginBottom: 10 }]} onPress={handleConfirm} disabled={confirming}>
            <Text style={styles.confirmText}>{confirming ? 'Sending...' : `Confirm Tag & Continue • ${allSelectedPeople.length}`}</Text>
          </Pressable>
          <Pressable style={[styles.editBtn, { backgroundColor: DS.card2, borderColor: DS.border }]} onPress={() => setShowConfirm(false)}>
            <Text style={[styles.editText, { color: DS.text }]}>Edit Tags</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const renderItem = ({ item }) => {
    const isSelected = selected.includes(item.id);
    return (
      <Pressable style={[styles.userRow, isSelected && { backgroundColor: DS.purpleSoft }]} onPress={() => toggleSelect(item.id)}>
        {renderAvatar(item)}
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.name, { color: DS.text }]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.username, { color: DS.sub }]} numberOfLines={1}>@{item.username}</Text>
        </View>
        <View style={[styles.radio, { borderColor: DS.sub }, isSelected && { backgroundColor: DS.purple, borderColor: DS.purple }]}>
          {isSelected && <Ionicons name="checkmark" size={14} color="white" />}
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: DS.card2, borderColor: DS.border }]}>
          <Ionicons name="arrow-back" size={20} color={DS.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: DS.text }]}>Tag People</Text>
        <Pressable onPress={handleDone}>
          <Text style={[styles.doneText, { color: DS.purple }]}>Done {selected.length > 0 ? `(${selected.length}/${MAX_TAG})` : ''}</Text>
        </Pressable>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => String(item.id)}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <>
            <View style={[styles.videoWrap, { backgroundColor: DS.card }]}>
              <SafePreview cover={safeCover} thumbnail={safeCover} style={styles.video} />
              <View style={styles.videoBadge}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Tap to tag on video</Text></View>
            </View>
            <View style={[styles.searchBox, { backgroundColor: DS.card2 }]}>
              <Ionicons name="search-outline" size={18} color={DS.sub} />
              <TextInput placeholder="Search Real People - naam ya @username" placeholderTextColor={DS.sub} value={search} onChangeText={setSearch} style={[styles.searchInput, { color: DS.text }]} />
              {search.length > 0 && <Pressable onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={DS.sub} /></Pressable>}
            </View>
            {apiError ? <Text style={[styles.errorText, { color: '#FF3B30' }]}>{apiError}</Text> : null}
            {allSelectedPeople.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 16, marginTop: 12 }}>
                {allSelectedPeople.map((p, idx) => (
                  <View key={String(p.id)} style={[styles.chip, { backgroundColor: DS.purpleSoft, borderColor: DS.purple, marginRight: idx === allSelectedPeople.length - 1 ? 0 : 8, marginBottom: 8 }]}>
                    {renderAvatar(p, 20)}
                    <Text style={[styles.chipText, { color: DS.text }]} numberOfLines={1}>{p.name}</Text>
                    <Pressable onPress={() => toggleSelect(p.id)}><Ionicons name="close-circle" size={16} color={DS.sub} /></Pressable>
                  </View>
                ))}
              </View>
            )}
            <Text style={[styles.suggested, { color: DS.text }]}>Real People • {filtered.length} {loadingPeople ? 'loading...' : ''}</Text>
          </>
        }
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListFooterComponent={() => loadingPeople ? <ActivityIndicator color={DS.purple} style={{ margin: 20 }} /> : null}
        ListEmptyComponent={!loadingPeople ? <Text style={{ color: DS.sub, textAlign: 'center', marginTop: 30 }}>Koi Real User nahi mila!{"\n"}Backend me pehle Signup karo, fir wo yaha dikhega!{"\n"}Pull karke Refresh karo!</Text> : null}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  doneText: { fontSize: 15, fontWeight: '700' },
  videoWrap: { marginHorizontal: 16, marginTop: 10, height: width * 0.55, borderRadius: 12, overflow: 'hidden' },
  videoWrapBig: { marginHorizontal: 16, marginTop: 10, height: width * 0.9, borderRadius: 16, overflow: 'hidden' },
  video: { width: '100%', height: '100%' },
  videoBadge: { position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  searchBox: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 16, borderRadius: 10, paddingHorizontal: 12, height: 44 },
  searchInput: { flex: 1, fontSize: 14, marginLeft: 8 },
  errorText: { fontSize: 12, marginHorizontal: 16, marginTop: 8 },
  suggested: { fontSize: 14, fontWeight: '600', marginHorizontal: 16, marginTop: 18, marginBottom: 8 },
  userRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, marginHorizontal: 8 },
  name: { fontSize: 15, fontWeight: '600' },
  username: { fontSize: 13, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, paddingLeft: 4, paddingRight: 8, borderRadius: 20, borderWidth: 1, maxWidth: 160 },
  chipText: { fontSize: 12, fontWeight: '600', flexShrink: 1, marginLeft: 6, marginRight: 6 },
  confirmCard: { marginHorizontal: 16, marginTop: 14, padding: 14, borderRadius: 12, borderWidth: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardSub: { fontSize: 12, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 0.5 },
  tagBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  confirmBtn: { padding: 15, borderRadius: 12, alignItems: 'center' },
  confirmText: { color: 'white', fontWeight: '700', fontSize: 15 },
  editBtn: { padding: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1 },
  editText: { fontWeight: '600', fontSize: 14 },
});