import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, FlatList, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

const FILTERS = [
  { id: 'none', name: 'Original', overlay: 'transparent', icon: 'ban' },
  { id: 'nexo', name: 'NEXO 🔥', overlay: 'rgba(124,58,237,0.18)', icon: 'sparkles' },
  { id: 'golden', name: 'Golden Hour', overlay: 'rgba(255,180,0,0.22)', icon: 'sunny' },
  { id: 'midnight', name: 'Midnight', overlay: 'rgba(10,10,40,0.35)', icon: 'moon' },
  { id: 'neon', name: 'Neon City', overlay: 'rgba(255,0,255,0.18)', icon: 'flash' },
  { id: 'cine', name: 'Cinematic', overlay: 'rgba(0,0,0,0.30)', icon: 'film' },
  { id: 'vintage', name: 'Vintage 90s', overlay: 'rgba(255,180,100,0.25)', icon: 'hourglass' },
  { id: 'bw', name: 'B&W Pro', overlay: 'rgba(0,0,0,0.35)', icon: 'contrast' },
  { id: 'aesthetic', name: 'Aesthetic', overlay: 'rgba(255,150,200,0.18)', icon: 'heart' },
  { id: 'moody', name: 'Moody', overlay: 'rgba(20,20,60,0.30)', icon: 'cloud' },
  { id: 'sunset', name: 'Sunset Love', overlay: 'rgba(255,80,0,0.20)', icon: 'sunny-outline' },
  { id: 'ocean', name: 'Ocean', overlay: 'rgba(0,150,255,0.18)', icon: 'water' },
  { id: 'forest', name: 'Forest', overlay: 'rgba(0,120,60,0.20)', icon: 'leaf' },
  { id: 'royal', name: 'Royal Purple', overlay: 'rgba(120,0,255,0.22)', icon: 'diamond' },
  { id: 'rose', name: 'Rose Gold', overlay: 'rgba(255,100,150,0.20)', icon: 'rose' },
  { id: 'ice', name: 'Ice Blue', overlay: 'rgba(150,220,255,0.20)', icon: 'snow' },
  { id: 'fire', name: 'Fire', overlay: 'rgba(255,60,0,0.22)', icon: 'flame' },
  { id: 'dream', name: 'Dreamy', overlay: 'rgba(255,255,255,0.18)', icon: 'cloudy' },
  { id: 'street', name: 'Street', overlay: 'rgba(255,255,0,0.12)', icon: 'walk' },
  { id: 'retro', name: 'Retro', overlay: 'rgba(255,200,0,0.18)', icon: 'disc' },
  { id: 'luxury', name: 'Luxury', overlay: 'rgba(200,170,0,0.20)', icon: 'star' },
  { id: 'cyber', name: 'Cyberpunk', overlay: 'rgba(0,255,255,0.15)', icon: 'hardware-chip' },
  { id: 'desi', name: 'Desi Tadka', overlay: 'rgba(255,100,0,0.18)', icon: 'color-palette' },
  { id: 'raipur', name: 'Raipur Vibes', overlay: 'rgba(255,120,0,0.15)', icon: 'location' },
];

const EFFECTS = [
  { id: 'none', name: 'No Effect', icon: 'ban' },
  { id: 'blur', name: 'Blur BG', icon: 'layers' },
  { id: 'vignette', name: 'Vignette', icon: 'aperture' },
  { id: 'sparkle', name: 'Sparkle ✨', icon: 'sparkles' },
  { id: 'glitch', name: 'Glitch', icon: 'tv' },
  { id: 'slow', name: 'Slow Mo', icon: 'timer' },
];

export default function ShortStartScreen({ navigation }) {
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

  const [tab, setTab] = useState('camera');
  const [permission, requestPermission] = useCameraPermissions();
  // ✅ FIX 1 - MediaLibrary.usePermissions() HATAYA, ye AUDIO mangta tha SDK 58 me
  const [facing, setFacing] = useState('back');
  const [flash, setFlash] = useState('off');
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [selectedFilter, setSelectedFilter] = useState(FILTERS[1]);
  const [selectedEffect, setSelectedEffect] = useState(EFFECTS[0]);
  const [galleryVideos, setGalleryVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);

  const cameraRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!permission?.granted) requestPermission();
    // ✅ FIX 2 - Yaha gallery auto load nahi karenge, sirf tab dabane pe karenge
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  useEffect(() => {
    if (tab === 'gallery') loadGallery();
  }, [tab]);

  const loadGallery = async () => {
    try {
      // ✅ FIX 3 - Sirf photo mang rahe hai, audio nahi. SDK 58 ka sahi tarika
      const { status } = await MediaLibrary.requestPermissionsAsync(false, ['photo']);
      if (status !== 'granted') return;
      const assets = await MediaLibrary.getAssetsAsync({ mediaType: 'video', first: 30, sortBy: 'creationTime' });
      setGalleryVideos(assets.assets);
    } catch (e) { console.log('Gallery Error:', e); }
  };

  const pickFromPicker = async () => {
    // ✅ FIX 4 - SDK 58 me MediaTypeOptions.Videos purana hai, ['videos'] naya hai
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], quality: 1 });
    if (!result.canceled) {
      const asset = result.assets[0];
      navigation.navigate('ShortTrimScreen', { videoUri: asset.uri, videoDuration: asset.duration || 15000, filter: selectedFilter, effect: selectedEffect });
    }
  };

  const goToTrim = (uri, duration) => {
    navigation.navigate('ShortTrimScreen', { videoUri: uri, videoDuration: duration || 15000, filter: selectedFilter, effect: selectedEffect });
  };

  const startRecording = async () => {
    if (!cameraRef.current) return;
    setIsRecording(true); setRecordTime(0);
    timerRef.current = setInterval(() => { setRecordTime(prev => { if (prev >= 180) { stopRecording(); return prev; } return prev + 1; }); }, 1000);
    try {
      const video = await cameraRef.current.recordAsync({ maxDuration: 180 });
      if (video?.uri) goToTrim(video.uri, recordTime * 1000);
    } catch (e) { console.log(e); }
    setIsRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const stopRecording = async () => {
    if (cameraRef.current && isRecording) await cameraRef.current.stopRecording();
    setIsRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60) < 10 ? '0' + (s % 60) : (s % 60)} / 3:00`;

  if (tab === 'gallery') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: DS.card2 }]}><Ionicons name="arrow-back" size={22} color={DS.text} /></Pressable>
          <Text style={[styles.topTitle, { color: DS.text }]}>Select Video 🔥</Text>
          <Pressable onPress={pickFromPicker} style={[styles.topRightBtn, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Browse</Text></Pressable>
        </View>
        <View style={[styles.tabContainer, { backgroundColor: DS.card }]}>
          <Pressable onPress={() => setTab('camera')} style={[styles.tabBtn, tab === 'camera' && { backgroundColor: DS.purple }]}><Ionicons name="camera" size={18} color={tab === 'camera' ? '#fff' : DS.text} /><Text style={[styles.tabText, { color: tab === 'camera' ? '#fff' : DS.text }]}>Camera</Text></Pressable>
          <Pressable onPress={() => setTab('gallery')} style={[styles.tabBtn, tab === 'gallery' && { backgroundColor: DS.purple }]}><Ionicons name="images" size={18} color={tab === 'gallery' ? '#fff' : DS.text} /><Text style={[styles.tabText, { color: tab === 'gallery' ? '#fff' : DS.text }]}>Gallery</Text></Pressable>
        </View>
        <Text style={[styles.sectionTitle, { color: DS.sub }]}>Recent Videos • Tap to Select → Trim</Text>
        {galleryVideos.length === 0 ? (
          <Pressable onPress={pickFromPicker} style={styles.emptyGallery}>
            <Ionicons name="videocam" size={50} color={DS.purple} />
            <Text style={{ color: DS.text, fontWeight: '800', fontSize: 16, marginTop: 12 }}>Gallery se Video Select Karo</Text>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 6 }}>Yaha tere saare videos aa jayenge</Text>
            <View style={[styles.doneBtn, { backgroundColor: DS.purple }]}><Text style={styles.doneText}>Open Gallery</Text></View>
          </Pressable>
        ) : (
          <FlatList
            data={galleryVideos}
            numColumns={3}
            contentContainerStyle={{ padding: 12, gap: 8 }}
            columnWrapperStyle={{ gap: 8 }}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const isSel = selectedVideo?.id === item.id;
              return (
                <Pressable onPress={() => setSelectedVideo(item)} onLongPress={() => goToTrim(item.uri, item.duration * 1000)} style={[styles.galleryBox, { backgroundColor: DS.card2, borderColor: DS.border }, isSel && { borderColor: DS.purple, borderWidth: 3 }]}>
                  <Image source={{ uri: item.uri }} style={styles.galleryImg} />
                  <View style={styles.durationTag}><Text style={{ color: 'white', fontSize: 10, fontWeight: '800' }}>{item.duration?.toFixed(0)}s</Text></View>
                  {isSel && <View style={[styles.checkBadge, { backgroundColor: DS.purple }]}><Ionicons name="checkmark" size={14} color="white" /></View>}
                  <View style={styles.playIcon}><Ionicons name="play" size={18} color="white" /></View>
                </Pressable>
              );
            }}
          />
        )}
        {selectedVideo && (
          <View style={styles.bottomContainer}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Image source={{ uri: selectedVideo.uri }} style={{ width: 50, height: 50, borderRadius: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: DS.text, fontWeight: '800' }}>{selectedVideo.duration?.toFixed(0)}s Video Selected</Text>
                <Text style={{ color: DS.sub, fontSize: 12 }}>Filter: {selectedFilter.name} • Ab Trim pe jayega</Text>
              </View>
            </View>
            <Pressable onPress={() => goToTrim(selectedVideo.uri, selectedVideo.duration * 1000)} style={[styles.nextBtn, { backgroundColor: DS.purple, marginTop: 12 }]}>
              <Text style={styles.nextBtnText}>Next → Trim</Text><Ionicons name="arrow-forward" size={18} color="white" />
            </Pressable>
          </View>
        )}
      </SafeAreaView>
    );
  }

  if (!permission) return <View style={[styles.safe, { backgroundColor: DS.bg }]} />;
  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg, alignItems: 'center', justifyContent: 'center', padding: 20 }]}>
        <Ionicons name="videocam-off" size={60} color={DS.purple} />
        <Text style={{ color: DS.text, fontSize: 16, fontWeight: '700', marginTop: 16 }}>Camera Permission Chahiye</Text>
        <Pressable onPress={requestPermission} style={[styles.doneBtn, { backgroundColor: DS.purple }]}><Text style={styles.doneText}>Allow Camera</Text></Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: DS.card2 }]}><Ionicons name="arrow-back" size={22} color={DS.text} /></Pressable>
        <Text style={[styles.topTitle, { color: DS.text }]}>Create Short 🔥</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => setFlash(f => f === 'off' ? 'on' : 'off')} style={[styles.backBtn, { backgroundColor: flash === 'on' ? DS.purple : DS.card2 }]}><Ionicons name={flash === 'on' ? 'flash' : 'flash-off'} size={18} color="#fff" /></Pressable>
          <Pressable onPress={() => setFacing(c => c === 'back' ? 'front' : 'back')} style={[styles.backBtn, { backgroundColor: DS.card2 }]}><Ionicons name="camera-reverse" size={18} color={DS.text} /></Pressable>
        </View>
      </View>
      <View style={[styles.tabContainer, { backgroundColor: DS.card }]}>
        <Pressable onPress={() => setTab('camera')} style={[styles.tabBtn, tab === 'camera' && { backgroundColor: DS.purple }]}><Ionicons name="camera" size={18} color={tab === 'camera' ? '#fff' : DS.text} /><Text style={[styles.tabText, { color: tab === 'camera' ? '#fff' : DS.text }]}>Camera</Text></Pressable>
        <Pressable onPress={() => setTab('gallery')} style={[styles.tabBtn, tab === 'gallery' && { backgroundColor: DS.purple }]}><Ionicons name="images" size={18} color={tab === 'gallery' ? '#fff' : DS.text} /><Text style={[styles.tabText, { color: tab === 'gallery' ? '#fff' : DS.text }]}>Gallery</Text></Pressable>
      </View>
      <View style={styles.previewContainer}>
        <CameraView ref={cameraRef} style={styles.video} facing={facing} flash={flash} mode="video" />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: selectedFilter.overlay }]} />
        {selectedEffect.id === 'vignette' && <View style={[StyleSheet.absoluteFill, { borderWidth: 40, borderColor: 'rgba(0,0,0,0.4)', borderRadius: 16 }]} />}
        {selectedEffect.id === 'sparkle' && <View style={styles.sparkleBox}><Text style={{ fontSize: 30 }}>✨ ✨ ✨</Text></View>}
        {selectedEffect.id === 'glitch' && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,255,255,0.08)' }]} />}
        {isRecording && <View style={styles.recBadge}><View style={[styles.recDot, { backgroundColor: DS.red }]} /><Text style={styles.recText}>{formatTime(recordTime)}</Text></View>}
        <View style={styles.filterNameBadge}><Ionicons name={selectedFilter.icon} size={14} color="white" /><Text style={{ color: 'white', fontWeight: '800', fontSize: 12 }}>{selectedFilter.name} • {selectedEffect.name}</Text></View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }}>
        {EFFECTS.map(e => (
          <Pressable key={e.id} onPress={() => setSelectedEffect(e)} style={[styles.effectChip, { backgroundColor: DS.card2, borderColor: DS.border }, selectedEffect.id === e.id && { backgroundColor: DS.purple, borderColor: DS.purple }]}>
            <Ionicons name={e.icon} size={14} color={selectedEffect.id === e.id ? '#fff' : DS.text} />
            <Text style={{ color: selectedEffect.id === e.id ? '#fff' : DS.text, fontSize: 11, fontWeight: '700' }}>{e.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View>
        <Text style={{ color: DS.sub, fontSize: 11, paddingHorizontal: 16, marginBottom: 6 }}>24 FILTERS • Swipe karo • Instagram se tagde 🔥</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 16, paddingBottom: 10 }}>
          {FILTERS.map(f => (
            <Pressable key={f.id} onPress={() => setSelectedFilter(f)} style={{ alignItems: 'center', gap: 5 }}>
              <View style={[styles.filterCircle, { backgroundColor: f.overlay === 'transparent' ? DS.card2 : f.overlay, borderColor: selectedFilter.id === f.id ? DS.purple : DS.border, borderWidth: selectedFilter.id === f.id ? 3 : 1 }]}>
                <Ionicons name={f.icon} size={20} color="white" />
              </View>
              <Text style={{ color: selectedFilter.id === f.id ? DS.text : DS.sub, fontSize: 10, fontWeight: '700', width: 60, textAlign: 'center' }}>{f.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View style={styles.bottomContainer}>
        <View style={styles.bottomRow}>
          <Pressable onPress={() => setTab('gallery')} style={[styles.galleryBtn, { backgroundColor: DS.card2, borderColor: DS.border }]}><Ionicons name="images" size={22} color={DS.text} /><Text style={[styles.galleryText, { color: DS.text }]}>Gallery</Text></Pressable>
          <Pressable onPress={isRecording ? stopRecording : startRecording} style={[styles.recordBtn, { backgroundColor: isRecording ? DS.red : DS.purple, borderColor: '#fff' }]}>
            {isRecording ? <View style={styles.stopBox} /> : <View style={styles.recordCircle} />}
          </Pressable>
          <View style={{ width: 72, alignItems: 'center' }}><Text style={{ color: DS.sub, fontSize: 11 }}>{isRecording ? 'Tap to Stop' : 'Tap to Record'}</Text></View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 16, fontWeight: '800' },
  topRightBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  tabContainer: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginBottom: 12, padding: 4, borderRadius: 24 },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 20 },
  tabText: { fontWeight: '800', fontSize: 13 },
  previewContainer: { flex: 1, marginHorizontal: 16, borderRadius: 16, overflow: 'hidden', backgroundColor: 'black', position: 'relative' },
  video: { width: '100%', height: '100%' },
  recBadge: { position: 'absolute', top: 14, left: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  recDot: { width: 10, height: 10, borderRadius: 5 },
  recText: { color: 'white', fontSize: 12, fontWeight: '800' },
  filterNameBadge: { position: 'absolute', bottom: 14, left: 14, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  sparkleBox: { position: 'absolute', top: 20, right: 20 },
  effectChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  filterCircle: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  bottomContainer: { paddingHorizontal: 16, paddingBottom: 24, paddingTop: 10 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  galleryBtn: { width: 72, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 14, borderWidth: 1 },
  galleryText: { fontSize: 11, fontWeight: '700' },
  recordBtn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 4 },
  recordCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'white' },
  stopBox: { width: 24, height: 24, borderRadius: 4, backgroundColor: 'white' },
  sectionTitle: { fontSize: 12, paddingHorizontal: 16, marginBottom: 8 },
  galleryBox: { flex: 1, aspectRatio: 0.75, borderRadius: 12, overflow: 'hidden', position: 'relative', borderWidth: 1 },
  galleryImg: { width: '100%', height: '100%' },
  durationTag: { position: 'absolute', bottom: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8 },
  checkBadge: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  playIcon: { position: 'absolute', top: '50%', left: '50%', marginLeft: -9, marginTop: -9, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 20, padding: 4 },
  emptyGallery: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  nextBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  nextBtnText: { color: 'white', fontWeight: '800', fontSize: 15 },
  doneBtn: { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 22, marginTop: 16 },
  doneText: { color: 'white', fontWeight: '800', fontSize: 13 },
});
