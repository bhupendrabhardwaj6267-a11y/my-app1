import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, TextInput, FlatList, Pressable, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from 'expo-audio';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { getProfile } from '../../ProfileStore';

// ✅ FIX - Unlimited ke liye 8 alag query rotate karenge - Ek khatam to dusri!
const TRENDING_QUERIES = ['arijit singh', 'punjabi hits', 'bollywood hits', 'lofi beats', 'english hits', 'tamil songs', 'honey singh', 'kishore kumar', 'shreya ghoshal', 'badshah', 'party songs', 'romantic songs'];

// ✅ FIX - iTunes (30 sec) + Jamendo (Full Song) - Dono Free, No Key
const fetchSongs = async (searchTerm = 'arijit singh', offset = 0) => {
  let list = [];
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&media=music&entity=song&limit=50&offset=${offset}`);
    const json = await res.json();
    const itunes = (json.results || []).map((s) => ({
      id: `itunes_${s.trackId}`,
      title: s.trackName,
      artist: s.artistName,
      duration: '0:30',
      durationSec: 30,
      isSaved: false,
      url: s.previewUrl,
      uri: s.previewUrl,
      cover: s.artworkUrl100 ? s.artworkUrl100.replace('100x100bb', '200x200bb') : 'https://picsum.photos/seed/song/200/200',
      source: 'iTunes - 30s',
      needLoop: true,
    }));
    list = [...list, ...itunes];
  } catch (e) { console.log('iTunes Error:', e); }

  try {
    const jRes = await fetch(`https://api.jamendo.com/v3.0/tracks/?client_id=56d5c6f8&format=json&limit=30&offset=${offset}&search=${encodeURIComponent(searchTerm)}&include=musicinfo`);
    const jJson = await jRes.json();
    const jam = (jJson.results || []).map((s) => ({
      id: `jam_${s.id}`,
      title: s.name,
      artist: s.artist_name,
      duration: `${Math.floor(s.duration / 60)}:${(s.duration % 60).toString().padStart(2, '0')}`,
      durationSec: s.duration || 180,
      isSaved: false,
      url: s.audio,
      uri: s.audio,
      cover: s.image || 'https://picsum.photos/seed/song/200/200',
      source: 'Full Song',
      needLoop: false,
    }));
    list = [...list, ...jam];
  } catch (e) { console.log('Jamendo Error:', e); }

  return list;
};

export default function AddSoundScreen({ navigation, route }) {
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

  // ✅ FIX 1 - Video Duration - UploadDetails durationSec bhejta hai, videoDuration nahi!
  // Pehle hamesha 60 ho jata tha, ab sahi aayega
  const VIDEO_DURATION = route.params?.videoDuration || route.params?.durationSec || route.params?.duration || 60;

  // ✅ FIX 2 - Original Sound me @max.adreneline hardcoded tha, ab login wala naam aayega
  const myProfile = (() => { try { return getProfile?.() || {}; } catch { return {}; } })();
  const myHandle = String(myProfile.username || myProfile.handle || 'me').replace('@','');
  const myName = String(myProfile.name || myProfile.fullName || myHandle || 'Me');
  const myAvatar = myProfile.avatar || myProfile.photo || 'https://picsum.photos/seed/original/200/200';

  const [activeTab, setActiveTab] = useState('Trending');
  const [search, setSearch] = useState('');
  const [songs, setSongs] = useState([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [playingId, setPlayingId] = useState(null);

  const previewPlayer = useAudioPlayer(null);
  const currentPreviewId = useRef(null);
  const previewTimerRef = useRef(null);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    const [a, b] = await Promise.all([fetchSongs(TRENDING_QUERIES[0], 0), fetchSongs(TRENDING_QUERIES[1], 0)]);
    const combined = [...a, ...b];
    const seen = new Set();
    const unique = combined.filter(s => { if (seen.has(s.id)) return false; seen.add(s.id); return true; });
    setSongs(unique);
    setPage(2);
    setLoading(false);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => { if (alive) await loadInitial(); })();
    return () => { alive = false; };
  }, [loadInitial]);

  useEffect(() => {
    const delay = setTimeout(async () => {
      if (!search) return;
      setLoading(true);
      const list = await fetchSongs(search, 0);
      setSongs(list);
      setPage(1);
      setLoading(false);
    }, 500);
    return () => clearTimeout(delay);
  }, [search]);

  const stopPreview = useCallback(() => {
    if (previewTimerRef.current) { clearTimeout(previewTimerRef.current); previewTimerRef.current = null; }
    currentPreviewId.current = null;
    setPlayingId(null);
    try { previewPlayer.pause(); } catch {}
    try { previewPlayer.replace(null); } catch {}
    try { previewPlayer.seekTo(0); } catch {}
  }, [previewPlayer]);

  useFocusEffect(useCallback(() => {
    return () => { stopPreview(); };
  }, [stopPreview]));

  useEffect(() => {
    return () => { stopPreview(); };
  }, [stopPreview]);

  const displayedSongs = activeTab === 'Saved' ? songs.filter(s => s.isSaved) : songs;

  const loadMore = async () => {
    if (loading || activeTab === 'Saved') return;
    setLoading(true);
    let more = [];
    if (search) {
      const off = (page % 10) * 20;
      more = await fetchSongs(search, off);
    } else {
      const query = TRENDING_QUERIES[page % TRENDING_QUERIES.length];
      more = await fetchSongs(query, 0);
    }
    if (more.length > 0) {
      setSongs(prev => {
        const ids = new Set(prev.map(s => s.id));
        const filtered = more.filter(s => !ids.has(s.id));
        return [...prev, ...filtered];
      });
      setPage(p => p + 1);
    } else {
      setPage(p => p + 1);
    }
    setLoading(false);
  };

  const toggleSave = (id) => { setSongs(prev => prev.map(s => s.id === id ? { ...s, isSaved: !s.isSaved } : s)); };

  const playPreview = async (item) => {
    try {
      if (currentPreviewId.current === item.id) { stopPreview(); return; }
      if (previewTimerRef.current) { clearTimeout(previewTimerRef.current); previewTimerRef.current = null; }
      previewPlayer.replace({ uri: item.url });
      if (item.needLoop && VIDEO_DURATION > 30) {
        previewPlayer.loop = true;
      } else {
        previewPlayer.loop = false;
      }
      previewPlayer.volume = 1;
      previewPlayer.play();
      currentPreviewId.current = item.id;
      setPlayingId(item.id);
      previewTimerRef.current = setTimeout(() => {
        if (currentPreviewId.current === item.id) { stopPreview(); }
      }, Math.min(VIDEO_DURATION, 180) * 1000);
    } catch (e) { console.log('Preview Error:', e); }
  };

  // ✅ FIX 3 - MAIN FIX - Pehle hamesha CaptionScreen pe bhejta tha, isliye UploadDetails pe sound kabhi pahuchta hi nahi tha!
  // Ab jaha se aaye the wahi wapas jayega + pura data (caption, hashtag, location) wapas jayega
  const onSelectSound = async (item) => {
    stopPreview();
    const cleanSound = {
      id: item.id, title: item.title, name: item.title, artist: item.artist,
      duration: item.duration, durationSec: item.durationSec || 30,
      url: item.url, uri: item.url, cover: item.cover,
      source: item.source, needLoop: item.needLoop,
      videoDuration: VIDEO_DURATION,
      loopCount: item.needLoop ? Math.ceil(VIDEO_DURATION / (item.durationSec || 30)) : 1,
    };

    const returnTo = route.params?.returnTo;
    if (returnTo === 'UploadDetails' || returnTo === 'UploadDetailsScreen' || returnTo === 'UploadDetailsScreen ') {
      navigation.navigate('UploadDetailsScreen', {
        ...route.params,
        selectedSound: cleanSound,
        originalVol: route.params?.originalVol ?? 100,
        addedVol: route.params?.addedVol ?? 100,
        isOriginalMuted: route.params?.isOriginalMuted ?? false,
        isAddedMuted: route.params?.isAddedMuted ?? false,
      });
      return;
    }

    // Warna pehle jaisa - CaptionScreen
    navigation.navigate('CaptionScreen', {
      videoUri: route.params?.videoUri,
      videoDuration: VIDEO_DURATION,
      durationSec: VIDEO_DURATION,
      selectedSound: cleanSound,
      ...route.params,
      selectedSound: cleanSound,
    });
  };

  const handleBack = () => { stopPreview(); navigation.goBack(); };

  const formatVideoDur = (sec) => {
    const m = Math.floor(sec / 60); const s = sec % 60;
    return m > 0 ? `${m}:${s.toString().padStart(2, '0')}` : `0:${s.toString().padStart(2, '0')}`;
  };

  const renderItem = ({ item }) => {
    const isPlaying = playingId === item.id;
    return (
      <View style={[styles.songRow, isPlaying && { backgroundColor: DS.purpleSoft }]}>
        <Pressable onPress={() => playPreview(item)} style={[styles.thumb, { backgroundColor: DS.card2 }]}>
          <Image source={{ uri: item.cover }} style={styles.thumbImage} />
          <View style={[styles.thumbOverlay, isPlaying && { backgroundColor: DS.purple + '80' }]}>
            <Ionicons name={isPlaying ? "pause" : "play"} size={20} color="white" />
          </View>
          {isPlaying && <View style={[styles.playingDot, { backgroundColor: DS.purple }]} />}
        </Pressable>
        <Pressable style={styles.songInfo} onPress={() => onSelectSound(item)}>
          <Text style={[styles.songTitle, { color: DS.text }, isPlaying && { color: DS.purple }]} numberOfLines={1}>{isPlaying ? '▶ Playing - ' : ''}{item.title}</Text>
          <Text style={[styles.songArtist, { color: DS.sub }]} numberOfLines={1}>{item.artist} • {item.duration} • {item.source} {item.needLoop && VIDEO_DURATION > 30 ? `• Loop x${Math.ceil(VIDEO_DURATION / 30)}` : ''}</Text>
        </Pressable>
        <Pressable onPress={() => toggleSave(item.id)} style={styles.saveBtn}>
          <Ionicons name={item.isSaved ? "bookmark" : "bookmark-outline"} size={26} color={item.isSaved ? DS.purple : DS.text} />
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: DS.bg }]}>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={[styles.backBtn, { backgroundColor: DS.card2 }]}><Ionicons name="arrow-back" size={24} color={DS.text} /></Pressable>
        <Text style={[styles.headerTitle, { color: DS.text }]}>Add Sound</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={[styles.videoInfo, { backgroundColor: DS.purpleSoft }]}>
        <Ionicons name="videocam" size={16} color={DS.purple} />
        <Text style={[styles.videoInfoText, { color: DS.text }]}>Video: {formatVideoDur(VIDEO_DURATION)} • Sound apne aap video ke hisab se Loop hoga!</Text>
      </View>
      <View style={[styles.searchBox, { backgroundColor: DS.card2 }]}>
        <Ionicons name="search" size={20} color={DS.sub} />
        <TextInput placeholder="Search songs or artists - arijit, punjabi, lofi" placeholderTextColor={DS.sub} style={[styles.searchInput, { color: DS.text }]} value={search} onChangeText={setSearch} />
      </View>
      <FlatList
        data={displayedSongs}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={() => (
          loading ? <ActivityIndicator color={DS.purple} style={{ marginTop: 50 }} /> :
          (<View style={{ alignItems: 'center', marginTop: 50 }}><Ionicons name="bookmark-outline" size={40} color={DS.sub} /><Text style={{ color: DS.sub, marginTop: 10 }}>{activeTab === 'Saved' ? 'No saved songs yet' : 'No songs found - Dusra naam try karo!'}</Text></View>)
        )}
        ListHeaderComponent={() => (<><View style={[styles.originalCard, { backgroundColor: DS.card2 }]}><Image source={{ uri: myAvatar }} style={styles.originalThumb} /><View style={styles.originalInfo}><Text style={[styles.originalTitle, { color: DS.text }]}>Original Sound</Text><Text style={[styles.originalSub, { color: DS.sub }]}>@{myHandle} • {myName}</Text><Text style={[styles.originalSub, { color: DS.sub }]}>12.4K Shorts</Text></View></View><View style={[styles.tabRow, { borderBottomColor: DS.border }]}><Pressable style={[styles.tab, activeTab === 'Trending' && { borderBottomColor: DS.purple }]} onPress={() => setActiveTab('Trending')}><Text style={[styles.tabText, { color: DS.sub }, activeTab === 'Trending' && { color: DS.purple }]}>Trending ({songs.length})</Text></Pressable><Pressable style={[styles.tab, activeTab === 'Saved' && { borderBottomColor: DS.purple }]} onPress={() => setActiveTab('Saved')}><Text style={[styles.tabText, { color: DS.sub }, activeTab === 'Saved' && { color: DS.purple }]}>Saved ({songs.filter(s => s.isSaved).length})</Text></Pressable></View></>)}
        ListFooterComponent={() => loading ? <ActivityIndicator color={DS.purple} style={{ margin: 20 }} /> : null}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  videoInfo: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, padding: 10, borderRadius: 10, marginBottom: 12 },
  videoInfoText: { fontSize: 12, fontWeight: '600', marginLeft: 6, flex: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, borderRadius: 8, paddingHorizontal: 12, height: 44, marginBottom: 16 },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 15 },
  originalCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, borderRadius: 10, padding: 10, marginBottom: 20 },
  originalThumb: { width: 60, height: 60, borderRadius: 8 },
  originalInfo: { marginLeft: 12 },
  originalTitle: { fontWeight: 'bold', fontSize: 16 },
  originalSub: { fontSize: 13, marginTop: 2 },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1, marginHorizontal: 16 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabText: { fontSize: 15, fontWeight: '600' },
  songRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  thumb: { width: 56, height: 56, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  thumbImage: { width: '100%', height: '100%', position: 'absolute' },
  thumbOverlay: { width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  playingDot: { position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: 4 },
  songInfo: { flex: 1, marginLeft: 12 },
  songTitle: { fontWeight: '600', fontSize: 15 },
  songArtist: { fontSize: 13, marginTop: 2 },
  saveBtn: { padding: 8 },
});