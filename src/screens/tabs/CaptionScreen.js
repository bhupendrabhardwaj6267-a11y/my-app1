import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, Modal, Dimensions, PanResponder, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

function DraggableText({ item, onDelete }) {
  const pan = useRef(new Animated.ValueXY()).current;
  const currentPos = useRef({ x: 0, y: 0 });
  const [selected, setSelected] = useState(false);
  useEffect(() => {
    const id = pan.addListener((v) => { currentPos.current = v; });
    return () => pan.removeListener(id);
  }, [pan]);
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => { pan.setOffset(currentPos.current); pan.setValue({ x: 0, y: 0 }); },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
      onPanResponderRelease: () => { pan.flattenOffset(); },
    })
  ).current;
  return (
    <Animated.View style={{ position: 'absolute', left: item.x, top: item.y, transform: [{ translateX: pan.x }, { translateY: pan.y }], zIndex: 10 }} {...panResponder.panHandlers}>
      <Pressable onPress={() => setSelected(!selected)} style={styles.dragBox}>
        <Text style={styles.dragText}>{item.text}</Text>
        {selected && (<Pressable onPress={() => onDelete(item.id)} style={styles.deleteBadge}><Ionicons name="close" size={12} color="white" /></Pressable>)}
      </Pressable>
    </Animated.View>
  );
}

function VolumeSlider({ value, onChange, color = '#fff', trackColor, btnColor }) {
  const trackRef = useRef(null);
  const updateFromX = (pageX) => {
    if (!trackRef.current) return;
    trackRef.current.measure((fx, fy, w, px) => {
      const x = pageX - px;
      const percentage = Math.max(0, Math.min(100, Math.round((x / w) * 100)));
      onChange(percentage);
    });
  };
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => updateFromX(e.nativeEvent.pageX),
      onPanResponderMove: (e) => updateFromX(e.nativeEvent.pageX),
    })
  ).current;
  return (
    <View style={styles.sliderRow}>
      <Pressable onPress={() => onChange(Math.max(0, value - 10))}><Ionicons name="remove-circle" size={24} color={btnColor || color} /></Pressable>
      <View ref={trackRef} style={[styles.track, { backgroundColor: trackColor || '#333' }]} {...panResponder.panHandlers}>
        <View style={[styles.fill, { width: `${value}%`, backgroundColor: color }]} />
      </View>
      <Pressable onPress={() => onChange(Math.min(100, value + 10))}><Ionicons name="add-circle" size={24} color={btnColor || color} /></Pressable>
    </View>
  );
}

export default function CaptionScreen({ route, navigation }) {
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
    green: themeC?.green ?? '#34C759',
  };

  const { videoUri } = route.params || {};
  const [texts, setTexts] = useState(route.params?.texts || []);
  const [newText, setNewText] = useState('');
  const [showTextModal, setShowTextModal] = useState(false);
  const [filter, setFilter] = useState(route.params?.filter || 'normal');
  const [effect, setEffect] = useState(route.params?.effect || 'none');
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [showEffectSheet, setShowEffectSheet] = useState(false);
  const [isOriginalMuted, setIsOriginalMuted] = useState(route.params?.isOriginalMuted || false);
  const [isAddedMuted, setIsAddedMuted] = useState(route.params?.isAddedMuted || false);
  const [originalVol, setOriginalVol] = useState(route.params?.originalVol ?? 100);
  const [addedVol, setAddedVol] = useState(route.params?.addedVol ?? 100);
  const [selectedSound, setSelectedSound] = useState(route.params?.selectedSound || null);
  const [soundLoading, setSoundLoading] = useState(false);
  const [videoDuration, setVideoDuration] = useState(route.params?.videoDuration || 0);

  const originalVolRef = useRef(originalVol);
  const addedVolRef = useRef(addedVol);
  const isOriginalMutedRef = useRef(isOriginalMuted);
  const isAddedMutedRef = useRef(isAddedMuted);
  const selectedSoundRef = useRef(selectedSound);

  useEffect(() => { originalVolRef.current = originalVol; }, [originalVol]);
  useEffect(() => { addedVolRef.current = addedVol; }, [addedVol]);
  useEffect(() => { isOriginalMutedRef.current = isOriginalMuted; }, [isOriginalMuted]);
  useEffect(() => { isAddedMutedRef.current = isAddedMuted; }, [isAddedMuted]);
  useEffect(() => { selectedSoundRef.current = selectedSound; }, [selectedSound]);

  // ✅ MIXING FIX 1 - Dono player ko mix karne ki permission - SDK 54 + 58 dono me yahi chalega
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
    }).catch(() => {});
  }, []);

  const player = useVideoPlayer(videoUri || null, (p) => {
    if (!videoUri) return;
    p.loop = true;
    // ✅ MIXING FIX 2 - Video player ko bolo dusre sound ke saath mix ho ja
    try { p.audioMixingMode = 'mixWithOthers'; } catch {}
    p.muted = false;
    p.volume = 1;
    p.play();
  });

  useEffect(() => {
    if (!player) return;
    const t = setInterval(() => {
      try {
        const d = player.duration;
        if (d && d > 0 && d !== videoDuration) setVideoDuration(Math.round(d));
      } catch {}
    }, 500);
    return () => clearInterval(t);
  }, [player, videoDuration]);

  const soundUrl = selectedSound ? (selectedSound.url || selectedSound.uri || null) : null;
  const addedPlayer = useAudioPlayer(soundUrl ? { uri: soundUrl } : null);

  useEffect(() => {
    if (!player) return;
    try {
      player.muted = isOriginalMuted;
      player.volume = isOriginalMuted ? 0 : originalVol / 100;
      if (!player.playing) player.play();
    } catch {}
  }, [originalVol, isOriginalMuted, player]);

  const filtersList = [
    { id: 'normal', name: 'Normal', color: 'transparent' },
    { id: 'bw', name: 'B&W', color: 'rgba(0,0,0,0.45)' },
    { id: 'warm', name: 'Warm', color: 'rgba(255,140,0,0.3)' },
    { id: 'cool', name: 'Cool', color: 'rgba(0,100,255,0.3)' },
    { id: 'sepia', name: 'Sepia', color: 'rgba(112,66,20,0.35)' },
    { id: 'vivid', name: 'Vivid', color: 'rgba(255,0,100,0.2)' },
  ];
  const effectsList = [
    { id: 'none', name: 'None', icon: '🚫' },
    { id: 'sparkle', name: 'Sparkle', icon: '✨' },
    { id: 'heart', name: 'Hearts', icon: '💖' },
    { id: 'fire', name: 'Fire', icon: '🔥' },
    { id: 'stars', name: 'Stars', icon: '⭐' },
  ];

  const selectedSoundId = selectedSound?.id || selectedSound?.title || selectedSound?.url || selectedSound?.uri || null;
  const incomingSoundId = route.params?.selectedSound?.id || route.params?.selectedSound?.title || route.params?.selectedSound?.url || route.params?.selectedSound?.uri || null;

  useEffect(() => {
    const incomingSound = route.params?.selectedSound;
    if (incomingSound) {
      const incomingKey = incomingSound.id || incomingSound.title || incomingSound.url || incomingSound.uri;
      const currentKey = selectedSound?.id || selectedSound?.title || selectedSound?.url || selectedSound?.uri;
      if (incomingKey && incomingKey !== currentKey) {
        setSelectedSound(incomingSound);
        setIsAddedMuted(false);
      } else if (!selectedSound) {
        setSelectedSound(incomingSound);
        setIsAddedMuted(false);
      }
    }
  }, [incomingSoundId, route.params?.selectedSound]);

  const shouldLoopSound = useCallback(() => {
    if (!selectedSound) return false;
    const songSec = selectedSound.durationSec || 30;
    const needLoop = selectedSound.needLoop ?? (songSec <= 30);
    if (!needLoop) return false;
    if (videoDuration && videoDuration > songSec) return true;
    return true;
  }, [selectedSound, videoDuration]);

  useEffect(() => {
    if (!soundUrl || !addedPlayer) return;
    try {
      addedPlayer.loop = shouldLoopSound();
      addedPlayer.volume = isAddedMutedRef.current ? 0 : addedVolRef.current / 100;
      setSoundLoading(true);
      addedPlayer.play();
      try { if (player && !player.playing) player.play(); } catch {}
      setSoundLoading(false);
    } catch (e) { console.log('Added Sound Error:', e); setSoundLoading(false); }
  }, [soundUrl]);

  useEffect(() => {
    if (!addedPlayer) return;
    try {
      addedPlayer.loop = shouldLoopSound();
      addedPlayer.volume = isAddedMuted ? 0 : addedVol / 100;
    } catch {}
  }, [addedVol, isAddedMuted, addedPlayer, shouldLoopSound]);

  useFocusEffect(useCallback(() => {
    try {
      player.muted = isOriginalMutedRef.current;
      player.volume = isOriginalMutedRef.current ? 0 : originalVolRef.current / 100;
      try { player.audioMixingMode = 'mixWithOthers'; } catch {}
      player?.play();
    } catch {}
    if (selectedSoundRef.current && addedPlayer) {
      try {
        addedPlayer.volume = isAddedMutedRef.current ? 0 : addedVolRef.current / 100;
        addedPlayer.play();
      } catch {}
    }
    return () => {
      try { player?.pause(); } catch {}
      try { addedPlayer?.pause(); } catch {}
    };
  }, [player, addedPlayer]));

  const toggleOriginalMute = () => setIsOriginalMuted(prev => !prev);
  const toggleAddedMute = () => {
    setIsAddedMuted(prev => {
      const next = !prev;
      try { if (addedPlayer) addedPlayer.volume = next ? 0 : addedVol / 100; } catch {}
      return next;
    });
  };
  const stopAddedSound = async () => {
    try { addedPlayer?.pause(); } catch {}
    try { addedPlayer?.remove(); } catch {}
    setSelectedSound(null); setIsAddedMuted(false); setAddedVol(100);
  };
  const addNewText = () => { if (!newText.trim()) return; setTexts(prev => [...prev, { id: Date.now(), text: newText.trim(), x: 50, y: 200 }]); setNewText(''); setShowTextModal(false); };
  const deleteText = (id) => { setTexts(prev => prev.filter(item => item.id !== id)); };
  const getFilterColor = () => { return filtersList.find(f => f.id === filter)?.color || 'transparent'; };

  const getCleanSound = () => {
    if (!selectedSound) return null;
    const songSec = selectedSound.durationSec || 30;
    const needLoop = selectedSound.needLoop ?? (songSec <= 30);
    return {
      id: selectedSound.id,
      title: selectedSound.title || selectedSound.name,
      name: selectedSound.name || selectedSound.title,
      artist: selectedSound.artist,
      url: selectedSound.url || selectedSound.uri,
      uri: selectedSound.uri || selectedSound.url,
      cover: selectedSound.cover,
      duration: selectedSound.duration,
      durationSec: songSec,
      source: selectedSound.source || 'iTunes',
      needLoop: needLoop,
      videoDuration: videoDuration,
      loopCount: needLoop && videoDuration > 0 ? Math.ceil(videoDuration / songSec) : 1,
    };
  };

  const formatDuration = (sec) => {
    if (!sec) return '';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}:${s.toString().padStart(2, '0')}` : `0:${s.toString().padStart(2, '0')}`;
  };

  const handleCutPress = async () => {
    if (texts.length > 0) { setTexts(prev => prev.slice(0, -1)); }
    else { try { player?.pause(); } catch {} try { addedPlayer?.pause(); } catch {} navigation.navigate('ShortTrimScreen', { videoUri, videoDuration, texts, filter, effect, selectedSound: getCleanSound(), originalVol, addedVol, isOriginalMuted, isAddedMuted }); }
  };
  const handleNext = async () => { try { player?.pause(); } catch {} try { addedPlayer?.pause(); } catch {} navigation.navigate('UploadDetailsScreen', { videoUri, videoDuration, texts, filter, effect, selectedSound: getCleanSound(), originalVol, addedVol, isOriginalMuted, isAddedMuted }); };
  const handleBack = async () => { try { player?.pause(); } catch {} try { addedPlayer?.pause(); } catch {} navigation.goBack(); };
  const handleAddSound = async () => { try { addedPlayer?.pause(); } catch {} navigation.navigate('AddSound', { videoUri, videoDuration, selectedSound: getCleanSound() }); };
  const handleOriginalVolChange = (value) => { setOriginalVol(value); if (value === 0) setIsOriginalMuted(true); else setIsOriginalMuted(false); };
  const handleAddedVolChange = (value) => { setAddedVol(value); if (value === 0) setIsAddedMuted(true); else setIsAddedMuted(false); };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <View style={styles.topBar}>
        <Pressable onPress={handleBack} style={[styles.topBtn, { backgroundColor: DS.card2 }]}><Ionicons name="arrow-back" size={22} color={DS.text} /></Pressable>
        <View style={{ flex: 1 }} />
        {videoDuration > 0 && <View style={[styles.durationBadge, { backgroundColor: DS.card2 }]}><Text style={[styles.durationText, { color: DS.text }]}>{formatDuration(videoDuration)} • {selectedSound ? (selectedSound.needLoop ? `Sound Loop x${Math.ceil(videoDuration / (selectedSound.durationSec || 30))}` : 'Full Song') : 'No Sound'}</Text></View>}
        <Pressable onPress={toggleOriginalMute} style={[styles.topBtn, { backgroundColor: DS.card2, marginLeft: 8 }]}><Ionicons name={isOriginalMuted ? "volume-mute" : "volume-high"} size={22} color={DS.text} /></Pressable>
      </View>
      <View style={styles.main}>
        <View style={styles.videoContainer}>
          <VideoView player={player} style={styles.video} contentFit="cover" nativeControls={false} />
          <View style={[styles.filterOverlay, { backgroundColor: getFilterColor() }]} pointerEvents="none" />
          {effect !== 'none' && (<View style={styles.effectOverlay} pointerEvents="none"><Text style={styles.effectBig}>{effectsList.find(e => e.id === effect)?.icon}</Text></View>)}
          {texts.map(item => (<DraggableText key={item.id} item={item} onDelete={deleteText} />))}
        </View>
        <View style={[styles.rightBar, { backgroundColor: DS.card }]}>
          <Pressable style={[styles.rBtn, { backgroundColor: DS.card2, marginBottom: 16 }, selectedSound && { backgroundColor: DS.purple, borderWidth: 1.5, borderColor: '#fff' }]} onPress={handleAddSound}>
            <Ionicons name="musical-notes" size={22} color="#fff" />
            {selectedSound && (<View style={[styles.soundDot, { backgroundColor: DS.green }]} />)}
          </Pressable>
          <Pressable style={[styles.rBtn, { backgroundColor: DS.card2, marginBottom: 16 }]} onPress={() => setShowTextModal(true)}><Text style={[styles.rTextAa, { color: DS.text }]}>Aa</Text></Pressable>
          <Pressable style={[styles.rBtn, { backgroundColor: DS.card2, marginBottom: 16 }]} onPress={() => setShowFilterSheet(true)}><Ionicons name="color-palette" size={22} color={DS.text} /></Pressable>
          <Pressable style={[styles.rBtn, { backgroundColor: DS.card2, marginBottom: 16 }]} onPress={handleCutPress}><Ionicons name="cut" size={22} color={DS.text} /></Pressable>
          <Pressable style={[styles.rBtn, { backgroundColor: DS.card2 }, effect !== 'none' && { backgroundColor: DS.purple }]} onPress={() => setShowEffectSheet(true)}><Ionicons name="sparkles" size={22} color={effect !== 'none' ? '#fff' : DS.text} /></Pressable>
        </View>
      </View>
      <View style={[styles.bottom, { backgroundColor: DS.card }]}>
        <View style={styles.volRow}>
          <Ionicons name="videocam" size={16} color={DS.sub} />
          <Text style={[styles.volLabel, { color: DS.text }]}>Original Sound</Text>
          <Pressable onPress={toggleOriginalMute}><Ionicons name={isOriginalMuted ? 'volume-mute' : 'volume-high'} size={19} color={DS.text} /></Pressable>
          <Text style={[styles.volPer, { color: DS.text }]}>{isOriginalMuted ? 'Muted' : `${originalVol}%`}</Text>
        </View>
        <VolumeSlider value={originalVol} onChange={handleOriginalVolChange} color={DS.purple} trackColor={DS.card2} btnColor={DS.purple} />
        {selectedSound ? (
          <>
            <View style={[styles.volRow, { marginTop: 12 }]}>
              <Ionicons name="musical-notes" size={16} color={DS.purple} />
              <Text style={[styles.volLabel, { color: DS.text }]} numberOfLines={1}>{selectedSound.title || selectedSound.name || 'Added Sound'} {selectedSound.needLoop && videoDuration > 0 ? `(Loop x${Math.ceil(videoDuration / (selectedSound.durationSec || 30))})` : ''}</Text>
              <Pressable onPress={toggleAddedMute}><Ionicons name={isAddedMuted ? 'volume-mute' : 'volume-high'} size={19} color={DS.purple} /></Pressable>
              <Text style={[styles.volPer, { color: DS.purple }]}>{isAddedMuted ? 'Muted' : `${addedVol}%`}</Text>
            </View>
            <VolumeSlider value={addedVol} onChange={handleAddedVolChange} color={DS.purple} trackColor={DS.card2} btnColor={DS.purple} />
            {soundLoading && (<Text style={[styles.loadingText, { color: DS.purple }]}>Loading music...</Text>)}
            <Pressable onPress={stopAddedSound} style={{ marginTop: 8 }}><Text style={[styles.removeText, { color: DS.sub }]}>Remove sound</Text></Pressable>
          </>
        ) : (
          <View style={styles.noSound}><Text style={[styles.noSoundText, { color: DS.sub }]}>No added sound. Right side 🎵 dabao - Original abhi bhi kam-zyada hoga</Text></View>
        )}
        <View style={styles.bottomRow}>
          <View />
          <Pressable style={[styles.nextBtn, { backgroundColor: DS.purple }]} onPress={handleNext}><Text style={styles.nextTxt}>Next</Text></Pressable>
        </View>
      </View>
      <Modal visible={showTextModal} transparent animationType="fade" onRequestClose={() => setShowTextModal(false)}>
        <View style={styles.modalBg}><View style={[styles.modalBox, { backgroundColor: DS.card }]}>
          <Text style={[styles.modalTitle, { color: DS.text }]}>Add Text</Text>
          <TextInput placeholder="Type here..." placeholderTextColor={DS.sub} value={newText} onChangeText={setNewText} style={[styles.modalInput, { backgroundColor: DS.card2, color: DS.text }]} autoFocus />
          <View style={styles.modalActions}>
            <Pressable style={[styles.modalCancel, { backgroundColor: DS.card2, marginRight: 10 }]} onPress={() => setShowTextModal(false)}><Text style={{ color: DS.text }}>Cancel</Text></Pressable>
            <Pressable style={[styles.modalAdd, { backgroundColor: DS.purple }]} onPress={addNewText}><Text style={styles.addText}>Add</Text></Pressable>
          </View>
        </View></View>
      </Modal>
      <Modal visible={showFilterSheet} transparent animationType="slide" onRequestClose={() => setShowFilterSheet(false)}>
        <View style={styles.sheetBg}><View style={[styles.sheetBox, { backgroundColor: DS.card }]}>
          <Text style={[styles.sheetTitle, { color: DS.text }]}>Choose Filter</Text>
          <View style={styles.filterGrid}>{filtersList.map((f, idx) => (<Pressable key={f.id} onPress={() => { setFilter(f.id); setShowFilterSheet(false); }} style={[styles.filterItem, { marginRight: idx % 4 === 3 ? 0 : 16 }, filter === f.id && { borderColor: DS.purple }]}><View style={[styles.filterCircle, { backgroundColor: f.color === 'transparent' ? DS.card2 : f.color }]} /><Text style={[styles.filterName, { color: DS.text }]}>{f.name}</Text></Pressable>))}</View>
          <Pressable onPress={() => setShowFilterSheet(false)} style={[styles.closeBtn, { backgroundColor: DS.card2 }]}><Text style={{ color: DS.text }}>Close</Text></Pressable>
        </View></View>
      </Modal>
      <Modal visible={showEffectSheet} transparent animationType="slide" onRequestClose={() => setShowEffectSheet(false)}>
        <View style={styles.sheetBg}><View style={[styles.sheetBox, { backgroundColor: DS.card }]}>
          <Text style={[styles.sheetTitle, { color: DS.text }]}>Choose Effect</Text>
          <View style={styles.filterGrid}>{effectsList.map((e, idx) => (<Pressable key={e.id} onPress={() => { setEffect(e.id); setShowEffectSheet(false); }} style={[styles.filterItem, { marginRight: idx % 4 === 3 ? 0 : 16 }, effect === e.id && { borderColor: DS.purple }]}><Text style={{ fontSize: 32 }}>{e.icon}</Text><Text style={[styles.filterName, { color: DS.text }]}>{e.name}</Text></Pressable>))}</View>
          <Pressable onPress={() => setShowEffectSheet(false)} style={[styles.closeBtn, { backgroundColor: DS.card2 }]}><Text style={{ color: DS.text }}>Close</Text></Pressable>
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  topBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  durationBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  durationText: { fontSize: 11, fontWeight: '700' },
  main: { flex: 1, flexDirection: 'row', paddingHorizontal: 16 },
  videoContainer: { flex: 1, backgroundColor: 'black', borderRadius: 18, overflow: 'hidden', marginRight: 12 },
  video: { width: '100%', height: '100%' },
  filterOverlay: { ...StyleSheet.absoluteFillObject },
  effectOverlay: { position: 'absolute', top: 30, width: '100%', alignItems: 'center' },
  effectBig: { fontSize: 40 },
  dragBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.25)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  dragText: { color: 'white', fontSize: 22, fontWeight: '900' },
  deleteBadge: { marginLeft: 8, backgroundColor: 'red', width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  rightBar: { width: 56, borderRadius: 28, alignItems: 'center', paddingVertical: 16, alignSelf: 'center' },
  rBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  rTextAa: { fontWeight: '900', fontSize: 18 },
  soundDot: { position: 'absolute', top: 5, right: 5, width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: '#fff' },
  bottom: { padding: 16, borderTopLeftRadius: 18, borderTopRightRadius: 18, marginTop: 10 },
  volRow: { flexDirection: 'row', alignItems: 'center' },
  volLabel: { fontSize: 13, fontWeight: '600', flex: 1, marginLeft: 6 },
  volPer: { fontSize: 12, marginLeft: 6 },
  sliderRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', marginLeft: 10, marginRight: 10 },
  fill: { height: 8, borderRadius: 4 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  nextBtn: { paddingHorizontal: 28, paddingVertical: 11, borderRadius: 22 },
  nextTxt: { color: 'white', fontWeight: '800' },
  removeText: { fontSize: 12 },
  noSound: { alignItems: 'center', paddingVertical: 6 },
  noSoundText: { fontSize: 13, textAlign: 'center' },
  loadingText: { fontSize: 11, marginTop: 6 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  modalBox: { width: width - 40, padding: 18, borderRadius: 16 },
  modalTitle: { fontWeight: 'bold', marginBottom: 10 },
  modalInput: { padding: 12, borderRadius: 10 },
  modalActions: { flexDirection: 'row', marginTop: 12 },
  modalCancel: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
  modalAdd: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
  addText: { color: 'white', fontWeight: 'bold' },
  sheetBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheetBox: { padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  sheetTitle: { fontWeight: 'bold', fontSize: 16, marginBottom: 14 },
  filterGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  filterItem: { width: 70, alignItems: 'center', padding: 8, borderWidth: 1.5, borderColor: 'transparent', borderRadius: 12, marginBottom: 16 },
  filterCircle: { width: 52, height: 52, borderRadius: 26, marginBottom: 6 },
  filterName: { fontSize: 11 },
  closeBtn: { marginTop: 18, padding: 12, borderRadius: 12, alignItems: 'center' },
});