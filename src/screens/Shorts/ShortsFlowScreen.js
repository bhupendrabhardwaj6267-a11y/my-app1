import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert, Image, Switch, Dimensions, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Video, Audio } from 'expo-av';
import { addPost } from '../../PostStore';

const DS = { bg: '#050508', card: '#12121A', card2: '#1A1A26', border: '#23232E', purple: '#7C3AED', purpleLight: '#A78BFA', purpleSoft: '#1E1B2E', text: '#FFFFFF', sub: '#9C9CA8', green: '#34C759', grey: '#3A3A3E' };
const DURATIONS = ['15s', '60s', '3m'];
const SPEEDS = [{ label: '0.5x', value: 0.5 }, { label: '1x', value: 1 }, { label: '1.5x', value: 1.5 }, { label: '2x', value: 2 }];
const FILTERS = [
  { id: 'original', label: 'Original', overlay: 'transparent' }, { id: 'vivid', label: 'Vivid', overlay: 'rgba(124,58,237,0.18)' },
  { id: 'glow', label: 'Glow', overlay: 'rgba(255,255,255,0.14)' }, { id: 'cinema', label: 'Cinema', overlay: 'rgba(0,0,0,0.28)' },
  { id: 'chill', label: 'Chill', overlay: 'rgba(0,150,255,0.18)' }, { id: 'warm', label: 'Warm', overlay: 'rgba(255,120,80,0.20)' }, { id: 'bw', label: 'B&W', overlay: 'rgba(0,0,0,0.45)' },
];
const FILTER_TABS = ['Trending', 'Glow', 'Vibe', 'Retro', 'B&W'];
const SOUNDS = [
  { id: '1', name: 'Pushin Limits', artist: '@fxtdx', dur: '01:00', uses: '12.4K Shorts', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', color: '#7C3AED' },
  { id: '2', name: 'Calm Vibes', artist: '@arjun', dur: '00:32', uses: '8.2K Shorts', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', color: '#7C3AED' },
  { id: '3', name: 'Sunset Love', artist: '@diya', dur: '00:28', uses: '21K Shorts', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', color: '#7C3AED' },
  { id: '4', name: 'Travel Beat', artist: '@kabir', dur: '00:45', uses: '5.1K Shorts', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', color: '#7C3AED' },
  { id: '5', name: 'Night Drive', artist: '@nexo', dur: '00:30', uses: '33K Shorts', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3', color: '#7C3AED' },
  { id: '6', name: 'Beast Mode', artist: '@nexo', dur: '00:40', uses: '45K Shorts', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3', color: '#7C3AED' },
];
const HASHTAGS = ['#trending', '#viral', '#nexo', '#shorts', '#raipur', '#dance', '#comedy', '#travel', '#motivation', '#fitness'];
const TEXT_STYLES = [{ id: 'bold', label: 'Bold', bg: 'rgba(0,0,0,0.65)', color: '#fff', size: 22 }, { id: 'purple', label: 'Purple', bg: '#7C3AED', color: '#fff', size: 20 }, { id: 'white', label: 'White', bg: '#fff', color: '#000', size: 20 }, { id: 'neon', label: 'Neon', bg: '#000', color: '#A78BFA', size: 22 }];
const STEPS = ['Record', 'Edit', 'Sound', 'Effects', 'Caption', 'Publish'];

export default function ShortsFlow({ navigation }) {
  const [step, setStep] = useState('camera');
  const [videoUri, setVideoUri] = useState(null);
  const [duration, setDuration] = useState('60s');
  const [speed, setSpeed] = useState(SPEEDS[1]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [filter, setFilter] = useState(FILTERS[0]);
  const [filterTab, setFilterTab] = useState('Trending');
  const [intensity, setIntensity] = useState(70);
  const [overlayText, setOverlayText] = useState('');
  const [textStyle, setTextStyle] = useState(TEXT_STYLES[0]);
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [tempText, setTempText] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [location, setLocation] = useState('');
  const [mention, setMention] = useState('');
  const [selectedSound, setSelectedSound] = useState(null);
  const [savedSounds, setSavedSounds] = useState(['2']);
  const [soundTab, setSoundTab] = useState('Trending');
  const [soundSearch, setSoundSearch] = useState('');
  const [soundVolume, setSoundVolume] = useState(80);
  const [videoVolume, setVideoVolume] = useState(100);
  const [isSoundPlaying, setIsSoundPlaying] = useState(false);
  const [audience, setAudience] = useState('Public');
  const [allowComments, setAllowComments] = useState(true);
  const [allowDuet, setAllowDuet] = useState(false);
  const [allowStitch, setAllowStitch] = useState(true);
  const [saveToDevice, setSaveToDevice] = useState(true);
  const [uploadQuality, setUploadQuality] = useState('High');
  const [scheduled, setScheduled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(15);
  const [position, setPosition] = useState(0);
  const [videoDuration, setVideoDuration] = useState(15);
  const [isLoadingVideo, setIsLoadingVideo] = useState(false);
  const [showSpeedSheet, setShowSpeedSheet] = useState(false);
  const videoRef = useRef(null);
  const soundRef = useRef(null);
  useEffect(() => () => { if (soundRef.current) soundRef.current.unloadAsync(); }, []);

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const pct = videoDuration > 0 ? Math.min(100, (position / videoDuration) * 100) : 0;

  const onStatus = (st) => { if (!st.isLoaded) return; setPosition(st.positionMillis / 1000); if (st.durationMillis) setVideoDuration(st.durationMillis / 1000); setIsPlaying(st.isPlaying); setIsLoadingVideo(st.isBuffering); if (st.positionMillis / 1000 >= trimEnd && st.isPlaying) { videoRef.current?.pauseAsync(); videoRef.current?.setPositionAsync(trimStart * 1000); } };
  const togglePlay = async () => { if (!videoRef.current) return; if (isPlaying) await videoRef.current.pauseAsync(); else { if (position >= trimEnd) await videoRef.current.setPositionAsync(trimStart * 1000); await videoRef.current.playAsync(); } };
  const seekTo = async (sec) => { if (videoRef.current) await videoRef.current.setPositionAsync(sec * 1000); };

  const setVideoFromAsset = (a) => { setVideoUri(a.uri); const d = (a.duration || 15000) / 1000; setVideoDuration(d); setTrimEnd(Math.min(15, d)); setTrimStart(0); setPosition(0); setStep('edit'); };

  const pickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission Required', 'Gallery kholne ke liye permission chahiye'); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, quality: 1 });
    if (!res.canceled) setVideoFromAsset(res.assets[0]);
  };

  // CAMERA FIX - Ab sach me Camera khulega, Gallery nahi
  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Camera Permission', 'Camera ke liye permission chahiye, ab Gallery khol raha hu'); pickVideo(); return; }
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, quality: 1, videoMaxDuration: duration === '15s' ? 15 : duration === '60s' ? 60 : 180 });
    if (!res.canceled) setVideoFromAsset(res.assets[0]);
  };
  const handleRecord = () => {
    if (isRecording) { setIsRecording(false); return; }
    setIsRecording(true);
    setTimeout(() => { setIsRecording(false); openCamera(); }, 300);
  };

  const playSound = async (sound) => {
    try { if (soundRef.current) { await soundRef.current.unloadAsync(); soundRef.current = null; } if (isSoundPlaying && selectedSound?.id === sound.id) { setIsSoundPlaying(false); return; } setSelectedSound(sound); const { sound: snd } = await Audio.Sound.createAsync({ uri: sound.url }, { shouldPlay: true, volume: soundVolume / 100, isLooping: true }); soundRef.current = snd; setIsSoundPlaying(true); } catch (e) { Alert.alert('Sound Error', 'Sound load nahi hua'); }
  };
  const stopSound = async () => { if (soundRef.current) { try { await soundRef.current.stopAsync(); await soundRef.current.unloadAsync(); } catch (e) {} soundRef.current = null; } setIsSoundPlaying(false); };
  const openText = () => { setTempText(overlayText); setShowTextEditor(true); };
  const saveText = () => { setOverlayText(tempText); setShowTextEditor(false); };
  const handlePublish = () => { if (!caption.trim() && !videoUri) { Alert.alert('Caption Required', 'Caption likho ya video select karo'); return; } stopSound(); setStep('uploading'); setProgress(0); let p = 0; const t = setInterval(() => { p += 7; if (p >= 100) { clearInterval(t); setProgress(100); setTimeout(() => setStep('success'), 500); } else setProgress(p); }, 110); };
  const goToProfile = () => { const post = { id: `post_${Date.now()}`, title: caption.slice(0, 60) || 'New Short', caption, desc: caption || 'My new short on Nexo', type: 'short', image: videoUri || 'https://picsum.photos/seed/short1/400/500', images: [], likes: 0, liked: false, time: 'Now', h: 220, sub: 'Shorts', video: videoUri, duration, filter: filter.label, speed: speed.label, overlayText, textStyle: textStyle.id, sound: selectedSound?.name || 'Original Sound', soundVolume, videoVolume, hashtags, location, mention, audience, allowComments, allowDuet, allowStitch, saveToDevice, uploadQuality, scheduled, trimStart, trimEnd }; try { addPost(post); } catch (e) {} navigation.navigate('Profile', { newPost: post }); };

  const Header = ({ title, onBack, onNext, nextLabel }) => (<View style={styles.header}><Pressable onPress={onBack} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color="#fff" /></Pressable><Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>{onNext ? <Pressable onPress={onNext} style={styles.nextBtn}><Text style={styles.nextText}>{nextLabel || 'Next'}</Text></Pressable> : <View style={styles.backBtn} />}</View>);
  const Steps = ({ c }) => (<View style={styles.progressWrap}><View style={{ flexDirection: 'row', gap: 4 }}>{STEPS.map((_, i) => <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i <= c ? DS.purple : DS.card2 }} />)}</View><Text style={styles.progressText}>Step {c + 1} of {STEPS.length} • {STEPS[c]} • {selectedSound ? selectedSound.name : 'No Sound'} • {filter.label}</Text></View>);

  // VIDEO - FIXED SIZE 340, kabhi kata nahi hoga
  const VideoPlayer = ({ h = 340 }) => (
    <View style={[styles.previewBox, { height: h }]}>
      {videoUri ? <Video ref={videoRef} source={{ uri: videoUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" rate={speed.value} volume={videoVolume / 100} shouldPlay={false} onPlaybackStatusUpdate={onStatus} /> : <View style={styles.emptyBox}><View style={styles.emptyCircle}><Ionicons name="play-circle" size={56} color={DS.purple} /></View><Text style={styles.emptyTitle}>No Video Selected</Text><Text style={styles.emptySub}>Gallery se video pick karo</Text><Pressable onPress={pickVideo} style={[styles.bigBtn, { marginTop: 14, paddingHorizontal: 22 }]}><Text style={styles.bigBtnText}>Pick Video</Text></Pressable></View>}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: filter.overlay, opacity: intensity / 100 }} pointerEvents="none" />
      {overlayText ? <View style={styles.overlayWrap}><Text style={{ backgroundColor: textStyle.bg, color: textStyle.color, fontSize: textStyle.size, fontWeight: '800', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, overflow: 'hidden', textAlign: 'center' }}>{overlayText}</Text></View> : null}
      {videoUri ? <><Pressable onPress={togglePlay} style={styles.centerPlay}>{isLoadingVideo ? <ActivityIndicator color="#fff" size="large" /> : <Ionicons name={isPlaying ? 'pause' : 'play'} size={34} color="#fff" />}</Pressable><View style={styles.trimBadge}><Text style={styles.trimBadgeText}>TRIM {fmt(trimStart)} - {fmt(trimEnd)}</Text></View></> : null}
    </View>
  );

  // SEEK BAR - FIXED - Ab overlap nahi hoga, time alag line me
  const SeekBar = () => (
    <View style={styles.seekWrap}>
      <View style={styles.seekRow}><Pressable onPress={togglePlay} style={styles.seekPlay}><Ionicons name={isPlaying ? 'pause' : 'play'} size={18} color="#fff" /></Pressable><View style={styles.seekTrack}><View style={[styles.seekFill, { width: `${pct}%` }]} /><View style={[styles.seekThumb, { left: `${pct}%` }]} /></View></View>
      <View style={styles.seekTimeRow}><Text style={styles.seekTime}>{fmt(position)}</Text><Text style={styles.seekTime}>{fmt(videoDuration)}</Text></View>
      <View style={styles.seekInfoRow}><Text style={styles.seekInfo}>{filter.label} • {speed.label}</Text>{selectedSound ? <Text style={styles.seekInfoPurple}>{selectedSound.name}</Text> : null}</View>
    </View>
  );

  // TOOLS - FIXED HEIGHT 88, label kata nahi hoga
  const ToolsRow = () => (
    <View style={styles.toolsWrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.toolsContent}>
        {[{ label: 'Trim', icon: 'cut-outline', onPress: () => {}, active: true }, { label: 'Speed', icon: 'speedometer-outline', onPress: () => setShowSpeedSheet(true), active: false }, { label: 'Effects', icon: 'color-wand-outline', onPress: () => setStep('effects'), active: false }, { label: 'Text', icon: 'text-outline', onPress: openText, active: !!overlayText }, { label: 'Music', icon: 'musical-notes-outline', onPress: () => setStep('sound'), active: !!selectedSound }].map(t => <Pressable key={t.label} onPress={t.onPress} style={styles.toolItem}><View style={[styles.toolCircle, { backgroundColor: t.active ? DS.purple : DS.card2, borderColor: t.active ? DS.purple : DS.border }]}><Ionicons name={t.icon} size={22} color="#fff" /></View><Text style={[styles.toolLabel, { color: t.active ? '#fff' : DS.sub }]}>{t.label}</Text></Pressable>)}
      </ScrollView>
    </View>
  );

  // TRIM - REAL EDITING APP JAISA - Filmstrip + Handles
  const TrimPanel = () => (
    <View style={styles.trimCard}>
      <View style={styles.trimHeader}><View><Text style={styles.rowTitle}>Trim Video</Text><Text style={styles.trimSub}>Drag handles to trim • Real-time preview</Text></View><View style={styles.trimTimePill}><Text style={styles.trimTimeText}>{fmt(trimStart)} - {fmt(trimEnd)}</Text></View></View>
      <View style={styles.filmStrip}>
        <View style={styles.filmDimLeft} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <View key={i} style={styles.filmFrame}><Image source={{ uri: videoUri || 'https://picsum.photos/seed/trim1/200/200' }} style={styles.filmImg} /><Text style={styles.filmTime}>{fmt((videoDuration / 8) * i)}</Text></View>)}
        <Pressable onPress={() => { const v = Math.max(0, trimStart - 1); setTrimStart(v); seekTo(v); }} style={styles.handleLeft}><Text style={styles.handleText}>‹</Text></Pressable>
        <Pressable onPress={() => { const v = Math.min(videoDuration, trimEnd + 1); setTrimEnd(v); }} style={styles.handleRight}><Text style={styles.handleText}>›</Text></Pressable>
        <View style={[styles.playHead, { left: `${(position / videoDuration) * 100}%` }]} />
      </View>
      <View style={styles.trimBtnRow}>
        <Pressable onPress={() => { const v = Math.max(0, trimStart - 1); setTrimStart(v); seekTo(v); }} style={styles.trimBtn}><Text style={styles.trimBtnText}>Start -1s</Text></Pressable>
        <Pressable onPress={() => { const v = Math.min(trimEnd - 1, trimStart + 1); setTrimStart(v); seekTo(v); }} style={styles.trimBtn}><Text style={styles.trimBtnText}>Start +1s</Text></Pressable>
        <Pressable onPress={() => { const v = Math.max(trimStart + 1, trimEnd - 1); setTrimEnd(v); }} style={styles.trimBtn}><Text style={styles.trimBtnText}>End -1s</Text></Pressable>
        <Pressable onPress={() => { const v = Math.min(videoDuration, trimEnd + 1); setTrimEnd(v); }} style={styles.trimBtn}><Text style={styles.trimBtnText}>End +1s</Text></Pressable>
      </View>
      <View style={styles.trimFooter}><Text style={styles.trimFooterText}>Length: {fmt(trimEnd - trimStart)} • Original: {fmt(videoDuration)}</Text><Pressable onPress={() => { setTrimStart(0); setTrimEnd(Math.min(15, videoDuration)); seekTo(0); }}><Text style={styles.resetText}>Reset</Text></Pressable></View>
    </View>
  );

  // SPEED - DESIGN MATCH - Ek hi Card me Segmented
  const SpeedPanel = () => (
    <View style={styles.speedCard}>
      <View style={styles.speedHeader}><Text style={styles.rowTitle}>Speed</Text><Text style={styles.speedNow}>{speed.label} • Video isi speed pe chalega</Text></View>
      <View style={styles.speedSeg}>{SPEEDS.map(s => <Pressable key={s.label} onPress={() => setSpeed(s)} style={[styles.speedSegBtn, { backgroundColor: speed.label === s.label ? DS.purple : 'transparent' }]}><Text style={{ color: speed.label === s.label ? '#fff' : DS.sub, fontWeight: '800', fontSize: 14 }}>{s.label}</Text></Pressable>)}</View>
    </View>
  );

  const TextModal = () => (<Modal visible={showTextEditor} transparent animationType="slide"><View style={styles.modalBg}><View style={styles.modalCard}><Text style={styles.modalTitle}>Add Text on Video</Text><TextInput placeholder="Type text here..." placeholderTextColor={DS.sub} style={styles.textEditorInput} value={tempText} onChangeText={setTempText} autoFocus multiline /><View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>{TEXT_STYLES.map(s => <Pressable key={s.id} onPress={() => setTextStyle(s)} style={[styles.chip, { backgroundColor: textStyle.id === s.id ? DS.purple : DS.card2 }]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{s.label}</Text></Pressable>)}</View><Pressable onPress={saveText} style={[styles.bigBtn, { marginTop: 14 }]}><Text style={styles.bigBtnText}>Save Text</Text></Pressable><Pressable onPress={() => setShowTextEditor(false)} style={[styles.bigBtn, { backgroundColor: DS.card2, marginTop: 10 }]}><Text style={styles.bigBtnText}>Cancel</Text></Pressable></View></View></Modal>);

  if (step === 'success') return (<SafeAreaView style={[styles.safe, { alignItems: 'center', justifyContent: 'center', padding: 20 }]}><View style={[styles.card, { width: '100%', alignItems: 'center', paddingVertical: 32 }]}><View style={styles.bigIcon}><Ionicons name="checkmark-circle" size={56} color={DS.green} /></View><Text style={styles.bigTitle}>Short Published</Text><Text style={styles.bigSub}>Tera short ab sabko dikhega.{'\n'}Profile me check kar.</Text><View style={{ flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap', justifyContent: 'center' }}><View style={styles.miniPill}><Text style={styles.miniPillText}>{duration} • {filter.label}</Text></View><View style={styles.miniPill}><Text style={styles.miniPillText}>{selectedSound?.name || 'Original Sound'}</Text></View><View style={styles.miniPill}><Text style={styles.miniPillText}>Trim {fmt(trimStart)}-{fmt(trimEnd)}</Text></View></View></View><Pressable onPress={goToProfile} style={[styles.bigBtn, { width: '100%', marginTop: 16 }]}><Text style={styles.bigBtnText}>View in Profile</Text></Pressable><Pressable onPress={() => { setStep('camera'); setVideoUri(null); setCaption(''); setSelectedSound(null); setOverlayText(''); stopSound(); }} style={[styles.bigBtn, { backgroundColor: DS.card2, width: '100%', marginTop: 10 }]}><Text style={styles.bigBtnText}>Create Another Short</Text></Pressable></SafeAreaView>);
  if (step === 'uploading') { const stage = progress < 30 ? 0 : progress < 70 ? 1 : progress < 95 ? 2 : 3; const stages = ['Preparing video', 'Uploading', 'Finalizing', 'Done']; return (<SafeAreaView style={[styles.safe, { alignItems: 'center', justifyContent: 'center', padding: 20 }]}><View style={styles.uploadCircle}><View style={styles.uploadInner}><Ionicons name="cloud-upload-outline" size={40} color="#fff" /><Text style={styles.uploadPct}>{progress}%</Text></View></View><Text style={styles.uploadTitle}>Uploading your short...</Text><Text style={styles.uploadSub}>{caption ? caption.slice(0, 40) : 'Please wait, do not close app'}</Text><View style={[styles.card, { width: '100%', marginTop: 28, gap: 14 }]}>{stages.map((s, i) => <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>{i < stage ? <Ionicons name="checkmark-circle" size={22} color={DS.green} /> : i === stage ? <View style={styles.dotActive}><View style={styles.dotInner} /></View> : <View style={styles.dotInactive} />}<Text style={{ color: i <= stage ? '#fff' : DS.sub, fontWeight: i === stage ? '800' : '500', fontSize: 15 }}>{s}</Text></View>)}</View><View style={styles.uploadTrack}><View style={[styles.uploadFill, { width: `${progress}%` }]} /></View></SafeAreaView>); }
  if (step === 'advanced') return (<SafeAreaView style={styles.safe}><Header title="Advanced Settings" onBack={() => setStep('audience')} onNext={() => setStep('caption')} nextLabel="Done" /><ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}><View style={styles.rowCard}><Text style={styles.rowTitle}>Save to device</Text><Switch value={saveToDevice} onValueChange={setSaveToDevice} trackColor={{ false: DS.grey, true: DS.purple }} thumbColor="#fff" /></View><View style={styles.card}><Pressable onPress={() => Alert.alert('Content preferences', 'Yaha se content preferences set hoga')} style={styles.row}><Text style={styles.rowTitle}>Content preferences</Text><Ionicons name="chevron-forward" size={20} color={DS.sub} /></Pressable><View style={styles.divider} /><Pressable onPress={() => Alert.alert('Comment filters', 'Smart filter ON hai')} style={styles.row}><Text style={styles.rowTitle}>Comment filters</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: DS.sub }}>Smart</Text><Ionicons name="chevron-forward" size={20} color={DS.sub} /></View></Pressable><View style={styles.divider} /><Pressable onPress={() => Alert.alert('Blocked accounts', 'Blocked list yaha dikhega')} style={styles.row}><Text style={styles.rowTitle}>Manage blocked accounts</Text><Ionicons name="chevron-forward" size={20} color={DS.sub} /></Pressable></View><Pressable onPress={() => setUploadQuality(uploadQuality === 'High' ? 'Standard' : 'High')} style={styles.rowCard}><Text style={styles.rowTitle}>Upload quality</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: DS.sub }}>{uploadQuality}</Text><Ionicons name="chevron-forward" size={20} color={DS.sub} /></View></Pressable><View style={styles.rowCard}><Text style={styles.rowTitle}>Scheduled post</Text><Switch value={scheduled} onValueChange={setScheduled} trackColor={{ false: DS.grey, true: DS.purple }} thumbColor="#fff" /></View>{scheduled ? <Text style={{ color: DS.purpleLight, fontSize: 13 }}>Scheduled post ON - Short will publish automatically at best time.</Text> : null}<Pressable onPress={handlePublish} style={[styles.bigBtn, { marginTop: 8 }]}><Text style={styles.bigBtnText}>Publish Short</Text></Pressable></ScrollView></SafeAreaView>);
  if (step === 'audience') return (<SafeAreaView style={styles.safe}><Header title="Audience" onBack={() => setStep('caption')} onNext={() => setStep('advanced')} nextLabel="Done" /><ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}><Text style={{ color: DS.sub, fontSize: 14 }}>Who can watch this?</Text><View style={styles.card}>{[{ label: 'Public', desc: 'Anyone on Nexo', icon: 'globe-outline' }, { label: 'Friends', desc: 'Your Followers', icon: 'people-outline' }, { label: 'Only me', desc: 'Only visible to you', icon: 'lock-closed-outline' }].map(a => <Pressable key={a.label} onPress={() => setAudience(a.label)} style={[styles.row, { borderBottomWidth: a.label === 'Only me' ? 0 : 0.5, borderBottomColor: DS.border }]}><Ionicons name={a.icon} size={24} color={audience === a.label ? DS.purpleLight : DS.sub} /><View style={{ flex: 1, marginLeft: 12 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{a.label}</Text><Text style={{ color: DS.sub, fontSize: 13 }}>{a.desc}</Text></View><View style={[styles.radio, { borderColor: audience === a.label ? DS.purple : DS.sub, backgroundColor: audience === a.label ? DS.purple : 'transparent' }]}>{audience === a.label ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}</View></Pressable>)}</View><View style={styles.card}><View style={styles.row}><Text style={styles.rowTitle}>Allow comments</Text><Switch value={allowComments} onValueChange={setAllowComments} trackColor={{ false: DS.grey, true: DS.purple }} thumbColor="#fff" /></View><View style={styles.divider} /><View style={styles.row}><Text style={styles.rowTitle}>Allow Duet</Text><Switch value={allowDuet} onValueChange={setAllowDuet} trackColor={{ false: DS.grey, true: DS.purple }} thumbColor="#fff" /></View><View style={styles.divider} /><View style={styles.row}><Text style={styles.rowTitle}>Allow Stitch</Text><Switch value={allowStitch} onValueChange={setAllowStitch} trackColor={{ false: DS.grey, true: DS.purple }} thumbColor="#fff" /></View></View><Pressable onPress={() => setStep('advanced')} style={[styles.bigBtn, { marginTop: 4 }]}><Text style={styles.bigBtnText}>Continue to Advanced</Text></Pressable></ScrollView></SafeAreaView>);
  if (step === 'caption') return (<SafeAreaView style={styles.safe}><Header title="Post Short" onBack={() => setStep('effects')} onNext={handlePublish} nextLabel="Publish" /><Steps c={4} /><ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}><View style={[styles.card, { flexDirection: 'row', gap: 12 }]}><Pressable onPress={pickVideo} style={styles.thumbBox}><Ionicons name="play" size={22} color="#fff" /><Text style={styles.thumbText}>{duration}</Text></Pressable><View style={{ flex: 1 }}><TextInput placeholder="Write a caption..." placeholderTextColor={DS.sub} style={styles.captionInput} multiline value={caption} onChangeText={setCaption} maxLength={2200} /><Text style={styles.captionCount}>{caption.length}/2200</Text></View></View><View style={styles.card}><Text style={styles.rowTitle}>Cover Preview</Text><View style={styles.coverBox}>{videoUri ? <Video source={{ uri: videoUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" shouldPlay={false} isMuted /> : <View style={styles.coverEmpty}><Text style={{ color: DS.sub }}>No video</Text></View>}</View><Text style={styles.coverInfo}>Trim: {fmt(trimStart)} - {fmt(trimEnd)} • Filter: {filter.label} • Speed: {speed.label} • Sound: {selectedSound?.name || 'Original'}</Text>{overlayText ? <Text style={styles.coverInfo}>Text: {overlayText}</Text> : null}</View><View style={styles.card}><Pressable onPress={() => setShowMoreOptions(!showMoreOptions)} style={styles.row}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={styles.hashIcon}>#</Text><Text style={styles.rowTitle}>Hashtags</Text></View><Ionicons name={showMoreOptions ? 'chevron-up' : 'chevron-forward'} size={20} color={DS.sub} /></Pressable>{showMoreOptions ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{HASHTAGS.map(h => <Pressable key={h} onPress={() => setHashtags(hashtags.includes(h) ? hashtags.replace(h, '').trim() : (hashtags + ' ' + h).trim())} style={[styles.chip, { backgroundColor: hashtags.includes(h) ? DS.purple : DS.card2 }]}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{h}</Text></Pressable>)}</View> : <Text style={{ color: DS.sub, fontSize: 12 }}>Tap to add hashtags - {hashtags || 'None selected'}</Text>}<View style={styles.divider} /><View style={styles.row}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Ionicons name="at-outline" size={20} color={DS.purpleLight} /><Text style={styles.rowTitle}>Mention</Text></View><TextInput placeholder="@username" placeholderTextColor={DS.sub} style={styles.rightInput} value={mention} onChangeText={setMention} /></View><View style={styles.divider} /><View style={styles.row}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Ionicons name="location-outline" size={20} color={DS.purpleLight} /><Text style={styles.rowTitle}>Location</Text></View><TextInput placeholder="Add location" placeholderTextColor={DS.sub} style={styles.rightInput} value={location} onChangeText={setLocation} /></View></View><Pressable onPress={() => setStep('audience')} style={styles.rowCard}><Text style={styles.rowTitle}>More Options</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: DS.sub, fontSize: 13 }}>{audience} • {allowComments ? 'Comments On' : 'Comments Off'}</Text><Ionicons name="chevron-forward" size={20} color={DS.sub} /></View></Pressable><Pressable onPress={handlePublish} style={[styles.bigBtn, { marginTop: 8 }]}><Text style={styles.bigBtnText}>Publish Short</Text></Pressable></ScrollView></SafeAreaView>);

  // EFFECTS - Real Photo se Filter Preview
  if (step === 'effects') return (<SafeAreaView style={styles.safe}><Header title="Effects" onBack={() => setStep('sound')} onNext={() => setStep('caption')} nextLabel="Next" /><Steps c={3} /><ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}><VideoPlayer h={340} /><SeekBar /><View style={styles.intensityRow}><Text style={{ color: '#fff', fontWeight: '700' }}>Intensity</Text><Pressable onPress={() => setIntensity(0)} style={styles.miniBtn}><Text style={styles.miniBtnText}>0%</Text></Pressable><View style={styles.intensityTrack}><View style={[styles.intensityFill, { width: `${intensity}%` }]} /></View><Pressable onPress={() => setIntensity(intensity >= 100 ? 0 : intensity + 10)} style={styles.intensityBadge}><Text style={styles.intensityBadgeText}>{intensity}</Text></Pressable></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 18, marginTop: 14 }}>{FILTER_TABS.map(t => <Pressable key={t} onPress={() => setFilterTab(t)}><Text style={{ color: filterTab === t ? DS.purpleLight : DS.sub, fontWeight: filterTab === t ? '800' : '500', fontSize: 15 }}>{t}</Text>{filterTab === t ? <View style={styles.tabLine} /> : null}</Pressable>)}</ScrollView><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginTop: 12 }}>{FILTERS.map(f => <Pressable key={f.id} onPress={() => setFilter(f)} style={{ alignItems: 'center', gap: 6, width: 72 }}><View style={[styles.filterThumbReal, { borderColor: filter.id === f.id ? DS.purple : DS.border, borderWidth: filter.id === f.id ? 2.5 : 1 }]}><Image source={{ uri: videoUri || 'https://picsum.photos/seed/filter1/300/400' }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /><View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: f.overlay }} />{filter.id === f.id ? <View style={styles.checkBadge}><Ionicons name="checkmark" size={12} color="#fff" /></View> : null}</View><Text style={{ color: filter.id === f.id ? '#fff' : DS.sub, fontSize: 12, fontWeight: '700' }}>{f.label}</Text></Pressable>)}</ScrollView><Text style={styles.sectionLabel}>Text on Video</Text><Pressable onPress={openText} style={styles.textOpenBtn}><Text style={{ color: '#fff', fontWeight: '700' }}>{overlayText || 'Tap to add text on video...'}</Text><Ionicons name="chevron-forward" size={18} color={DS.sub} /></Pressable><View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>{TEXT_STYLES.map(s => <Pressable key={s.id} onPress={() => setTextStyle(s)} style={[styles.chip, { backgroundColor: textStyle.id === s.id ? DS.purple : DS.card2 }]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{s.label}</Text></Pressable>)}</View>{overlayText ? <View style={styles.textPreview}><Text style={{ backgroundColor: textStyle.bg, color: textStyle.color, fontSize: textStyle.size, fontWeight: '800', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, overflow: 'hidden' }}>{overlayText}</Text></View> : null}</ScrollView><TextModal /></SafeAreaView>);

  if (step === 'sound') { const list = SOUNDS.filter(s => (s.name + s.artist).toLowerCase().includes(soundSearch.toLowerCase())).filter(s => soundTab === 'Saved' ? savedSounds.includes(s.id) : true); return (<SafeAreaView style={styles.safe}><Header title="Add Sound" onBack={() => setStep('edit')} onNext={() => { stopSound(); setStep('effects'); }} nextLabel="Next" /><Steps c={2} /><ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}><View style={styles.searchBox}><Ionicons name="search" size={20} color={DS.sub} /><TextInput placeholder="Search songs or artists" placeholderTextColor={DS.sub} style={styles.searchInput} value={soundSearch} onChangeText={setSoundSearch} /></View>{selectedSound ? <View style={[styles.card, { flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: DS.purple, borderWidth: 1.5 }]}><View style={[styles.soundThumb, { backgroundColor: selectedSound.color }]}><Ionicons name="musical-note" size={22} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Now Playing - {selectedSound.name}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{selectedSound.artist} • Volume {soundVolume}%</Text></View><Pressable onPress={() => { if (isSoundPlaying) stopSound(); else playSound(selectedSound); }} style={styles.playBtn}><Ionicons name={isSoundPlaying ? 'pause' : 'play'} size={20} color="#fff" /></Pressable></View> : null}<Pressable onPress={() => { stopSound(); setSelectedSound(null); }} style={[styles.originalCard, { borderColor: !selectedSound ? DS.purple : DS.border }]}><View style={styles.originalThumb}><Ionicons name="mic-outline" size={24} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Original Sound</Text><Text style={{ color: DS.sub, fontSize: 13 }}>Your voice • 12.4K Shorts use this</Text></View>{!selectedSound ? <Ionicons name="checkmark-circle" size={24} color={DS.purpleLight} /> : null}</Pressable><View style={styles.card}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={styles.rowTitle}>Sound Volume - {soundVolume}%</Text><Text style={styles.volumeText}>{soundVolume}%</Text></View><View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>{[0, 30, 60, 80, 100].map(v => <Pressable key={v} onPress={() => setSoundVolume(v)} style={[styles.chip, { backgroundColor: soundVolume === v ? DS.purple : DS.card2 }]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{v}%</Text></Pressable>)}</View><View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 }}><Text style={styles.rowTitle}>Video Volume - {videoVolume}%</Text><Text style={styles.volumeText}>{videoVolume}%</Text></View><View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>{[0, 50, 100].map(v => <Pressable key={v} onPress={() => setVideoVolume(v)} style={[styles.chip, { backgroundColor: videoVolume === v ? DS.purple : DS.card2 }]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{v}%</Text></Pressable>)}</View></View><View style={{ flexDirection: 'row' }}>{['Trending', 'Saved'].map(t => <Pressable key={t} onPress={() => setSoundTab(t)} style={[styles.tabBtn, { borderBottomColor: soundTab === t ? DS.purple : DS.border }]}><Text style={{ color: soundTab === t ? DS.purpleLight : DS.sub, fontWeight: '800', fontSize: 15 }}>{t} ({t === 'Saved' ? savedSounds.length : SOUNDS.length})</Text></Pressable>)}</View>{list.map(s => { const isSel = selectedSound?.id === s.id; const isSaved = savedSounds.includes(s.id); return <Pressable key={s.id} onPress={() => playSound(s)} style={[styles.soundRow, { borderColor: isSel ? DS.purple : DS.border }]}><View style={[styles.soundThumb, { backgroundColor: s.color }]}><Ionicons name={isSel && isSoundPlaying ? 'pause' : 'play'} size={20} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{s.name}</Text><Text style={{ color: DS.sub, fontSize: 13 }}>{s.artist}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{s.dur} • {s.uses} • Tap to Play</Text></View><Pressable onPress={() => setSavedSounds(p => p.includes(s.id) ? p.filter(x => x !== s.id) : [...p, s.id])}><Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={22} color={isSaved ? DS.purpleLight : DS.sub} /></Pressable>{isSel ? <Ionicons name="checkmark-circle" size={22} color={DS.purpleLight} /> : null}</Pressable>; })}{list.length === 0 ? <Text style={{ color: DS.sub, textAlign: 'center', marginTop: 20 }}>No sounds found</Text> : null}<Pressable onPress={() => { stopSound(); setStep('effects'); }} style={[styles.bigBtn, { marginTop: 4 }]}><Text style={styles.bigBtnText}>{selectedSound ? `Use Sound - ${selectedSound.name}` : 'Continue with Original Sound'}</Text></Pressable></ScrollView></SafeAreaView>); }

  // EDIT - FIXED LAYOUT + TRIM + SPEED + TOOLS
  if (step === 'edit') return (
    <SafeAreaView style={styles.safe}><Header title="Edit Short" onBack={() => setStep('camera')} onNext={() => setStep('sound')} nextLabel="Next" /><Steps c={1} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}>
        <VideoPlayer h={340} /><SeekBar /><TrimPanel /><ToolsRow /><SpeedPanel />
        <Pressable onPress={() => setStep('sound')} style={[styles.bigBtn, { marginTop: 16 }]}><Text style={styles.bigBtnText}>Next - Add Sound</Text></Pressable>
      </ScrollView>
      <Modal visible={showSpeedSheet} transparent animationType="slide"><Pressable onPress={() => setShowSpeedSheet(false)} style={styles.modalBg}><View style={styles.modalCard}>{SPEEDS.map(s => <Pressable key={s.label} onPress={() => { setSpeed(s); setShowSpeedSheet(false); }} style={styles.modalRow}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{s.label}</Text>{speed.label === s.label ? <Ionicons name="checkmark" size={20} color={DS.purpleLight} /> : null}</Pressable>)}</View></Pressable></Modal><TextModal />
    </SafeAreaView>
  );

  // CAMERA - FIXED - Real Camera khulega
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable onPress={() => navigation.goBack()} style={styles.backBtn}><Ionicons name="close" size={26} color="#fff" /></Pressable><Text style={styles.headerTitle}>Create Short</Text><Pressable onPress={pickVideo} style={styles.galleryTopBtn}><Text style={styles.galleryTopText}>Gallery</Text></Pressable></View><Steps c={0} />
      <View style={styles.cameraWrap}><View style={styles.cameraBox}><View style={styles.topBadge}><View style={styles.liveDot} /><Text style={styles.topBadgeText}>Back Camera • {duration}</Text></View>{videoUri ? <Video source={{ uri: videoUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" shouldPlay={false} isMuted /> : <View style={styles.cameraEmpty}><View style={styles.cameraCircle}><Ionicons name="videocam-outline" size={42} color={DS.purpleLight} /></View><Text style={styles.cameraEmptyTitle}>Camera Preview</Text><Text style={styles.cameraEmptySub}>Gallery se video pick karo{'\n'}ya Record dabao</Text></View>}{isRecording ? <View style={styles.recBadge}><View style={styles.recDot} /><Text style={styles.recText}>REC 00:05</Text></View> : null}<View style={styles.bottomGlow} /></View>
        <View style={styles.durationRow}>{DURATIONS.map(d => <Pressable key={d} onPress={() => setDuration(d)} style={[styles.chip, { backgroundColor: duration === d ? DS.purple : DS.card2, paddingHorizontal: 22, minWidth: 64, alignItems: 'center' }]}><Text style={{ color: duration === d ? '#fff' : DS.sub, fontWeight: '800', fontSize: 14 }}>{d}</Text></Pressable>)}</View>
        <View style={styles.bottomControls}><Pressable onPress={pickVideo} style={styles.bottomBtn}><View style={styles.galleryBtn}><Ionicons name="images-outline" size={28} color="#fff" /></View><Text style={styles.bottomBtnText}>Gallery</Text></Pressable><Pressable onPress={handleRecord} style={styles.recordOuter}><View style={[styles.recordInner, { backgroundColor: isRecording ? '#fff' : DS.purple }]}>{isRecording ? <View style={styles.recordStop} /> : <Ionicons name="videocam" size={32} color="#fff" />}</View></Pressable><Pressable onPress={openCamera} style={styles.bottomBtn}><View style={styles.galleryBtn}><Ionicons name="cloud-upload-outline" size={28} color="#fff" /></View><Text style={styles.bottomBtnText}>Camera</Text></Pressable></View>
        <Text style={styles.bottomHint}>Record dabao toh Camera khulega • Gallery se bhi select kar sakte ho • Max 3 min</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DS.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitle: { fontSize: 18, fontWeight: '800', flex: 1, textAlign: 'center', color: DS.text },
  nextBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, backgroundColor: DS.purple, flexShrink: 0 },
  nextText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  galleryTopBtn: { backgroundColor: DS.card2, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, flexShrink: 0, borderWidth: 1, borderColor: DS.border },
  galleryTopText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  progressWrap: { paddingHorizontal: 16, paddingBottom: 10 }, progressText: { color: DS.sub, fontSize: 11, marginTop: 6 },
  card: { borderRadius: 16, padding: 14, borderWidth: 1, backgroundColor: DS.card, borderColor: DS.border },
  bigBtn: { paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: DS.purple },
  bigBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  bigIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#0F2A1A', alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 18, fontWeight: '800', marginTop: 14, textAlign: 'center', color: DS.text },
  bigSub: { fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 18, paddingHorizontal: 12, color: DS.sub },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 0 },
  divider: { height: 0.5, backgroundColor: DS.border, marginVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  rowCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: DS.card, borderWidth: 1, borderColor: DS.border, borderRadius: 14, padding: 14 },
  rowTitle: { color: DS.text, fontSize: 15, fontWeight: '700' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  hashIcon: { fontSize: 18, fontWeight: '800', color: DS.purpleLight, width: 20, textAlign: 'center' },
  captionInput: { color: DS.text, fontSize: 15, minHeight: 60, textAlignVertical: 'top' },
  captionCount: { color: DS.sub, fontSize: 12, textAlign: 'right', marginTop: 6 },
  thumbBox: { width: 64, height: 84, borderRadius: 12, backgroundColor: DS.purpleSoft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: DS.purple },
  thumbText: { color: '#fff', fontSize: 11, fontWeight: '800', marginTop: 4 },
  rightInput: { color: '#fff', textAlign: 'right', flex: 1 },
  coverBox: { height: 120, borderRadius: 12, overflow: 'hidden', marginTop: 10, backgroundColor: DS.card2 },
  coverEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  coverInfo: { color: DS.sub, fontSize: 12, marginTop: 8 },
  cameraWrap: { flex: 1, paddingHorizontal: 16, paddingBottom: 12 },
  cameraBox: { flex: 1, minHeight: 380, borderRadius: 24, overflow: 'hidden', backgroundColor: '#000', borderWidth: 1, borderColor: DS.border, position: 'relative' },
  cameraEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  cameraCircle: { width: 92, height: 92, borderRadius: 46, backgroundColor: DS.purpleSoft, borderWidth: 1, borderColor: DS.purple, alignItems: 'center', justifyContent: 'center' },
  cameraEmptyTitle: { color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 16 },
  cameraEmptySub: { color: DS.sub, fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 18 },
  topBadge: { position: 'absolute', top: 16, left: 16, zIndex: 2, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: DS.purple },
  topBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  recBadge: { position: 'absolute', top: 56, left: 16, zIndex: 2, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 7 },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: DS.purple },
  recText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  bottomGlow: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: DS.purple, zIndex: 2 },
  durationRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 16 },
  bottomControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, paddingHorizontal: 10 },
  bottomBtn: { alignItems: 'center', gap: 7, width: 72 },
  galleryBtn: { width: 58, height: 58, borderRadius: 16, backgroundColor: DS.card2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: DS.border },
  bottomBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  recordOuter: { width: 82, height: 82, borderRadius: 41, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: DS.purple },
  recordInner: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  recordStop: { width: 22, height: 22, borderRadius: 5, backgroundColor: DS.purple },
  bottomHint: { color: DS.sub, fontSize: 12, textAlign: 'center', marginTop: 14, lineHeight: 16 },
  previewBox: { height: 340, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000', position: 'relative' },
  emptyBox: { flex: 1, backgroundColor: DS.card2, alignItems: 'center', justifyContent: 'center', padding: 16 },
  emptyCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: DS.card2, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: '#fff', fontWeight: '800', marginTop: 10 },
  emptySub: { color: DS.sub, fontSize: 12, marginTop: 4 },
  overlayWrap: { position: 'absolute', top: 22, left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16 },
  centerPlay: { position: 'absolute', alignSelf: 'center', top: '42%', width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  trimBadge: { position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  trimBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  seekWrap: { marginTop: 12 },
  seekRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  seekPlay: { width: 36, height: 36, borderRadius: 18, backgroundColor: DS.card2, alignItems: 'center', justifyContent: 'center' },
  seekTrack: { flex: 1, height: 8, backgroundColor: DS.card2, borderRadius: 4, overflow: 'hidden', position: 'relative' },
  seekFill: { height: '100%', backgroundColor: DS.purple },
  seekThumb: { position: 'absolute', top: -2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#fff', borderWidth: 2, borderColor: DS.purple, marginLeft: -6 },
  seekTimeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  seekTime: { color: DS.sub, fontSize: 12, fontWeight: '600' },
  seekInfoRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  seekInfo: { color: DS.sub, fontSize: 12 },
  seekInfoPurple: { color: DS.purpleLight, fontSize: 12, fontWeight: '700' },
  toolsWrap: { height: 88, marginTop: 14, justifyContent: 'center' },
  toolsContent: { gap: 8, paddingVertical: 4, paddingRight: 8, alignItems: 'flex-start' },
  toolItem: { alignItems: 'center', gap: 6, width: 68, height: 80 },
  toolCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  toolLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center', width: '100%', lineHeight: 14 },
  trimCard: { marginTop: 14, backgroundColor: DS.card, borderWidth: 1, borderColor: DS.border, borderRadius: 16, padding: 14 },
  trimHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  trimSub: { color: DS.sub, fontSize: 12, marginTop: 2 },
  trimTimePill: { backgroundColor: DS.purple, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  trimTimeText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  filmStrip: { flexDirection: 'row', gap: 4, marginTop: 12, height: 64, position: 'relative', borderRadius: 10, overflow: 'hidden', backgroundColor: DS.card2, padding: 4 },
  filmFrame: { flex: 1, borderRadius: 6, overflow: 'hidden', position: 'relative' },
  filmImg: { width: '100%', height: '100%' },
  filmTime: { position: 'absolute', bottom: 2, left: 4, color: '#fff', fontSize: 8, fontWeight: '800', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 4, borderRadius: 4, overflow: 'hidden' },
  filmDimLeft: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.15)', zIndex: 0 },
  handleLeft: { position: 'absolute', left: 2, top: 0, bottom: 0, width: 22, backgroundColor: DS.purple, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 8, borderBottomLeftRadius: 8, zIndex: 2 },
  handleRight: { position: 'absolute', right: 2, top: 0, bottom: 0, width: 22, backgroundColor: DS.purple, alignItems: 'center', justifyContent: 'center', borderTopRightRadius: 8, borderBottomRightRadius: 8, zIndex: 2 },
  handleText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  playHead: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#fff', zIndex: 3 },
  trimBtnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  trimBtn: { flex: 1, backgroundColor: DS.card2, borderWidth: 1, borderColor: DS.border, paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  trimBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  trimFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  trimFooterText: { color: DS.sub, fontSize: 12 },
  resetText: { color: DS.purpleLight, fontSize: 12, fontWeight: '800' },
  speedCard: { marginTop: 14, backgroundColor: DS.card, borderWidth: 1, borderColor: DS.border, borderRadius: 16, padding: 14 },
  speedHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  speedNow: { color: DS.sub, fontSize: 12 },
  speedSeg: { flexDirection: 'row', backgroundColor: DS.card2, borderRadius: 14, padding: 4, marginTop: 12 },
  speedSegBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: DS.card2, borderWidth: 1, borderColor: DS.border, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  searchInput: { flex: 1, color: '#fff', fontSize: 15 },
  originalCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: DS.card, borderWidth: 1.5, borderRadius: 14, padding: 12 },
  originalThumb: { width: 56, height: 56, borderRadius: 12, backgroundColor: DS.purple, alignItems: 'center', justifyContent: 'center' },
  soundRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: DS.card, borderWidth: 1.5, borderRadius: 14, padding: 12 },
  soundThumb: { width: 56, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  filterThumb: { width: 64, height: 84, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  filterThumbReal: { width: 64, height: 84, borderRadius: 12, overflow: 'hidden', position: 'relative', backgroundColor: DS.card2 },
  intensityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  intensityTrack: { flex: 1, height: 6, backgroundColor: DS.card2, borderRadius: 3, overflow: 'hidden' },
  intensityFill: { height: '100%', backgroundColor: DS.purple },
  intensityBadge: { backgroundColor: DS.purple, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, minWidth: 38, alignItems: 'center' },
  intensityBadgeText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  tabLine: { height: 2, backgroundColor: DS.purple, marginTop: 4, borderRadius: 1 },
  sectionLabel: { color: '#fff', fontWeight: '800', marginTop: 18, fontSize: 14 },
  textOpenBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: DS.card2, borderWidth: 1, borderColor: DS.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14, marginTop: 10 },
  textPreview: { marginTop: 12, alignItems: 'center', backgroundColor: DS.card2, padding: 12, borderRadius: 12 },
  volumeText: { color: DS.purpleLight, fontWeight: '800' },
  tabBtn: { flex: 1, paddingBottom: 10, borderBottomWidth: 2, alignItems: 'center' },
  miniBtn: { backgroundColor: DS.card2, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, borderWidth: 1, borderColor: DS.border },
  miniBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  miniPill: { backgroundColor: DS.purple, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  miniPillText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  playBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: DS.purple, alignItems: 'center', justifyContent: 'center' },
  checkBadge: { position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: DS.purple, alignItems: 'center', justifyContent: 'center' },
  uploadCircle: { width: 150, height: 150, borderRadius: 75, alignItems: 'center', justifyContent: 'center', backgroundColor: DS.card },
  uploadInner: { width: 130, height: 130, borderRadius: 65, borderWidth: 3, borderColor: DS.purple, alignItems: 'center', justifyContent: 'center' },
  uploadPct: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 6 },
  uploadTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 24 },
  uploadSub: { color: DS.sub, fontSize: 13, marginTop: 6 },
  uploadTrack: { width: '100%', height: 6, backgroundColor: DS.card2, borderRadius: 3, marginTop: 20, overflow: 'hidden' },
  uploadFill: { height: '100%', backgroundColor: DS.purple },
  dotActive: { width: 22, height: 22, borderRadius: 11, backgroundColor: DS.purple, alignItems: 'center', justifyContent: 'center' },
  dotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
  dotInactive: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: DS.sub },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: DS.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 30 },
  modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 },
  modalTitle: { color: '#fff', fontSize: 17, fontWeight: '800', marginBottom: 12 },
  textEditorInput: { backgroundColor: DS.card2, borderWidth: 1, borderColor: DS.border, borderRadius: 12, padding: 14, color: '#fff', fontSize: 16, minHeight: 90, textAlignVertical: 'top' },
});
