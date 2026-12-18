import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, ScrollView, Modal, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import Slider from '@react-native-community/slider';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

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

export default function LongAdjustScreen({ route, navigation }) {
  const params = route.params || {};
  const { videoUri } = params;

  const theme = useTheme() || {};
  const themeC = theme?.C || {};
  const dark =
    theme?.isDark ??
    theme?.darkMode ??
    theme?.dark ??
    themeC?.isDark ??
    (theme?.mode === 'dark' || theme?.theme === 'dark' ? true :
     theme?.mode === 'light' || theme?.theme === 'light' ? false :
     getDarkFromBg(themeC?.bg));

  const DS = {
    bg: dark ? '#050508' : '#FFFFFF',
    card: dark ? '#12121A' : '#F2F2F7',
    card2: dark ? '#1A1A26' : '#EDEDF2',
    border: dark ? '#23232E' : '#E0E0E8',
    purple: themeC?.purple ?? '#7C3AED',
    purpleLight: themeC?.purple2 ?? themeC?.lightPurple ?? themeC?.purple ?? '#7C3AED',
    purpleSoft: dark ? '#1E1B2E' : '#EDE9FE',
    text: dark ? '#FFFFFF' : '#111111',
    sub: dark ? '#9C9CA8' : '#666666',
    inputBg: dark ? '#22222E' : '#F1F1F5',
    inputBorder: dark ? '#33333F' : '#E2E2EA',
    modalBg: dark ? '#1E1E1E' : '#FFFFFF',
    optionBg: dark ? '#2A2A2A' : '#F1F1F5',
    toolBg: dark ? '#1A1A1A' : '#FFFFFF',
    toolBorder: dark ? '#2A2A2A' : '#E0E0E8',
    iconBtnBg: dark ? 'rgba(255,255,255,0.15)' : '#F1F1F5',
  };

  const [totalDuration, setTotalDuration] = useState(Number(params?.duration || params?.durationSec || params?.totalDuration) || 0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [speed, setSpeed] = useState(params?.speed || 1);
  const [isBoosted, setIsBoosted] = useState(params?.isBoosted || false);
  const [isCleaned, setIsCleaned] = useState(params?.isCleaned || false);
  const [isSmartCut, setIsSmartCut] = useState(params?.isSmartCut || false);
  const [chapters, setChapters] = useState(params?.chapters || []);
  const [isCaptionOn, setIsCaptionOn] = useState(params?.isCaptionOn || false);
  const [captionStyle, setCaptionStyle] = useState(params?.captionStyle || 'classic');
  const [captionText, setCaptionText] = useState('Ye video Nexo pe upload ho raha hai...');
  const [selectedSound, setSelectedSound] = useState(params?.selectedSound || null);
  const [originalVol, setOriginalVol] = useState(params?.originalVol ?? 100);
  const [addedVol, setAddedVol] = useState(params?.addedVol ?? 60);
  const [isOriginalMuted, setIsOriginalMuted] = useState(params?.isOriginalMuted ?? false);
  const [isAddedMuted, setIsAddedMuted] = useState(params?.isAddedMuted ?? false);
  const [activeModal, setActiveModal] = useState(null);
  const [chapterTitle, setChapterTitle] = useState('');
  const endTime = totalDuration;

  const player = useVideoPlayer(videoUri ? { uri: videoUri } : null, (p) => {
    p.loop = true;
    p.play();
  });

  const playerRef = useRef(null);
  playerRef.current = player;

  const getDurationFromPlayer = () => {
    return new Promise((resolve) => {
      const p = playerRef.current;
      if (p?.duration && p.duration > 0) return resolve(Math.floor(p.duration));
      let tries = 0;
      const t = setInterval(() => {
        tries++;
        const cur = playerRef.current;
        if (cur?.duration && cur.duration > 0) {
          clearInterval(t);
          console.log('✅ ADJUST - PLAYER DURATION:', Math.floor(cur.duration));
          resolve(Math.floor(cur.duration));
        } else if (tries >= 10) {
          clearInterval(t);
          resolve(0);
        }
      }, 500);
    });
  };

  useEffect(() => {
    let alive = true;
    const loadDur = async () => {
      if (Number(params?.duration || params?.durationSec || params?.totalDuration) > 0) return;
      const d = await getDurationFromPlayer();
      if (alive && d > 0) setTotalDuration(d);
    };
    loadDur();
    return () => { alive = false; };
  }, [videoUri]);

  useEffect(() => {
    if (!player) return;
    try {
      const sub = player.addListener('statusChange', (s) => {
        if (s?.status === 'readyToPlay' && player.duration > 0) {
          setTotalDuration((prev) => prev > 0 ? prev : Math.floor(player.duration));
        }
      });
      return () => { try { sub?.remove?.(); } catch {} };
    } catch {}
  }, [player]);

  useEffect(() => {
    if (!player) return;
    try {
      player.playbackRate = speed;
      player.muted = isOriginalMuted;
      player.volume = isOriginalMuted ? 0 : isBoosted ? 1 : Math.min(1, Math.max(0, originalVol / 100));
    } catch {}
  }, [player, speed, originalVol, isOriginalMuted, isBoosted]);

  useEffect(() => {
    if (!player) return;
    const id = setInterval(() => {
      try {
        setCurrentTime(player.currentTime || 0);
        setIsPlaying(!!player.playing);
        if (player.duration && player.duration > 0) {
          setTotalDuration((prev) => prev > 0 ? prev : Math.floor(player.duration));
        }
      } catch {}
    }, 500);
    return () => clearInterval(id);
  }, [player]);

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const togglePlay = () => {
    if (!player) return;
    try {
      if (player.playing) { player.pause(); setIsPlaying(false); }
      else { player.play(); setIsPlaying(true); }
    } catch {}
  };
  const seekTo = (t) => {
    if (!player) return;
    try { player.currentTime = Math.max(0, t); setCurrentTime(Math.max(0, t)); } catch {}
  };
  const handleBack = () => { try { player?.pause(); } catch {} navigation.goBack(); };

  const handleNext = async () => {
    let finalDuration = Math.floor(totalDuration) || 0;
    if (!finalDuration || finalDuration === 0) {
      finalDuration = await getDurationFromPlayer();
      if (finalDuration > 0) setTotalDuration(finalDuration);
    }
    if ((!finalDuration || finalDuration === 0) && player?.duration > 0) {
      finalDuration = Math.floor(player.duration);
    }
    if (!finalDuration || finalDuration === 0) {
      Alert.alert('Video Load Ho Raha Hai', 'Video ka duration abhi load ho raha hai, 2 sec ruk ke phir Next dabao');
      return;
    }
    console.log('ADJUST -> COVER FINAL DURATION:', finalDuration);
    try { player?.pause(); } catch {}
    navigation.navigate('LongCover', {
      ...params,
      videoUri, startTime: 0, endTime: finalDuration, start: 0, end: 1,
      speed, isBoosted, isCleaned, isSmartCut, chapters,
      duration: finalDuration, durationSec: finalDuration, totalDuration: finalDuration,
      isCaptionOn, captionStyle, captionText,
      selectedSound, originalVol, addedVol, isOriginalMuted, isAddedMuted,
      fromUpload: true, postTo: 'Long',
      username: params?.username || params?.from || params?.userId || '',
      name: params?.name || params?.fullName || '',
      userId: params?.userId || params?.id || '',
    });
  };
  const handleSmartCut = () => { setIsSmartCut(!isSmartCut); setActiveModal(null); };
  const getLiveCaption = () => {
    if (!isCaptionOn) return null;
    if (currentTime < 3) return '👋 Hello doston, welcome to my video...';
    if (currentTime < 8) return 'Aaj main aapko kuch khaas dikhane wala hu...';
    if (currentTime < 15) return captionText;
    return 'Video accha lage toh like + follow kar dena ❤️';
  };
  const captionStyleObj = captionStyle === 'bold'
    ? { fontSize: 20, fontWeight: '900', backgroundColor: '#000', color: '#fff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }
    : captionStyle === 'neon'
    ? { fontSize: 18, fontWeight: '800', backgroundColor: DS.purple, color: '#fff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#fff' }
    : { fontSize: 16, fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.75)', color: '#fff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 };

  const SOUNDS = [
    { id: '1', name: 'Calm Vibes', dur: '0:32' },
    { id: '2', name: 'Sunset Love - Diya', dur: '0:28' },
    { id: '3', name: 'Travel Beat - Kabir', dur: '0:45' },
    { id: '4', name: 'No Music', dur: '' },
  ];

  if (!videoUri) {
    return (
      <View style={[styles.safe, { backgroundColor: DS.bg, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: DS.text }}>Video nahi mila</Text>
        <Pressable onPress={() => navigation.goBack()} style={{ backgroundColor: DS.purple, padding: 12, borderRadius: 12, marginTop: 12 }}><Text style={{ color: 'white' }}>Back</Text></Pressable>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <View style={styles.topBar}>
        <Pressable onPress={handleBack} style={[styles.backBtn, { backgroundColor: DS.iconBtnBg }]}><Ionicons name="arrow-back" size={22} color={DS.text} /></Pressable>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={[styles.topTitle, { color: DS.text }]}>Adjust Video</Text>
          <Text style={[styles.topSub, { color: DS.sub }]}>{totalDuration > 0 ? formatTime(totalDuration) : 'Loading...'} • Long Video • No Trim</Text>
        </View>
        <Pressable onPress={handleNext} style={[styles.nextBtn, { backgroundColor: DS.purple }]}><Text style={styles.nextTxt}>Next</Text><Ionicons name="arrow-forward" size={14} color="#fff" /></Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.previewContainer}>
          <VideoView player={player} style={styles.video} contentFit="contain" allowsFullscreen={false} />
          {isCaptionOn && getLiveCaption() ? <View style={styles.captionWrap}><Text style={captionStyleObj}>{getLiveCaption()}</Text></View> : null}
          <Pressable style={styles.playBtn} onPress={togglePlay}><Ionicons name={isPlaying ? 'pause' : 'play'} size={28} color="white" /></Pressable>
          <View style={styles.timeBadge}><Text style={styles.timeBadgeTxt}>{currentTime.toFixed(1)}s / {totalDuration.toFixed(1)}s • {speed}x</Text></View>
          <View style={[styles.longBadge, { backgroundColor: DS.purple }]}><Text style={styles.longBadgeTxt}>LONG • {isCleaned ? 'CLEANED ✓' : ''} {isSmartCut ? '• SMART CUT' : ''}</Text></View>
          {selectedSound && !isAddedMuted ? <View style={styles.soundBadge}><Ionicons name="musical-notes" size={12} color="#A78BFA" /><Text style={styles.soundTxt}>🎵 {selectedSound.name || selectedSound.title} • {addedVol}%</Text></View> : null}
        </View>

        {/* ✅ FIX - Video Ready card ke neeche 16px gap - Ab chipkega nahi */}
        <View style={[styles.infoCard, { backgroundColor: DS.card, borderColor: DS.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoTitle, { color: DS.text }]}>Video Ready • {totalDuration > 0 ? formatTime(totalDuration) : 'Loading...'}</Text>
            <Text style={[styles.infoSub, { color: DS.sub }]}>{speed}x Speed • {isBoosted ? 'Boost 200% • ' : ''}{isCaptionOn ? 'Captions ON • ' : ''}{chapters.length > 0 ? `${chapters.length} Chapters • ` : ''}{selectedSound ? selectedSound.name : 'Original Sound'}</Text>
          </View>
          <View style={[styles.infoBadge, { backgroundColor: DS.purpleSoft, borderColor: DS.purple }]}><Text style={[styles.infoBadgeTxt, { color: DS.purple }]}>{chapters.length} CH</Text></View>
        </View>

        {/* ✅ FIX - Tools wale row ke upar 16px gap + neeche 8px - Chipka hua nahi dikhega */}
        <View style={styles.toolsWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 20, paddingLeft: 16, paddingTop: 4, paddingBottom: 4 }}>
            <Pressable style={[styles.toolBtn, { backgroundColor: DS.toolBg, borderColor: DS.toolBorder }, speed !== 1 && { backgroundColor: DS.purple, borderColor: DS.purple }]} onPress={() => setActiveModal('speed')}><Ionicons name="speedometer-outline" size={20} color={speed !== 1 ? 'white' : DS.purple} /><Text style={[styles.toolTxt, { color: speed !== 1 ? 'white' : DS.text }]}>Speed {speed}x</Text></Pressable>
            <Pressable style={[styles.toolBtn, { backgroundColor: DS.toolBg, borderColor: DS.toolBorder }, isBoosted && { backgroundColor: DS.purple, borderColor: DS.purple }]} onPress={() => setActiveModal('volume')}><Ionicons name="volume-high-outline" size={20} color={isBoosted ? 'white' : DS.purple} /><Text style={[styles.toolTxt, { color: isBoosted ? 'white' : DS.text }]}>Volume Boost</Text></Pressable>
            <Pressable style={[styles.toolBtn, { backgroundColor: DS.toolBg, borderColor: DS.toolBorder }]} onPress={() => setActiveModal('chapter')}><Ionicons name="bookmark-outline" size={20} color={DS.purple} /><Text style={[styles.toolTxt, { color: DS.text }]}>Chapters {chapters.length > 0 ? `(${chapters.length})` : ''}</Text></Pressable>
            <Pressable style={[styles.toolBtn, { backgroundColor: DS.toolBg, borderColor: DS.toolBorder }, isCleaned && { backgroundColor: DS.purple, borderColor: DS.purple }]} onPress={() => setActiveModal('clean')}><Ionicons name="sparkles-outline" size={20} color={isCleaned ? 'white' : DS.purple} /><Text style={[styles.toolTxt, { color: isCleaned ? 'white' : DS.text }]}>AI Clean Audio</Text></Pressable>
            <Pressable style={[styles.toolBtn, { backgroundColor: DS.toolBg, borderColor: DS.toolBorder }, isSmartCut && { backgroundColor: DS.purple, borderColor: DS.purple }]} onPress={() => setActiveModal('smart')}><Ionicons name="cut-outline" size={20} color={isSmartCut ? 'white' : DS.purple} /><Text style={[styles.toolTxt, { color: isSmartCut ? 'white' : DS.text }]}>Smart Cut</Text></Pressable>
            <Pressable style={[styles.toolBtn, { backgroundColor: DS.toolBg, borderColor: DS.toolBorder }, isCaptionOn && { backgroundColor: DS.purple, borderColor: DS.purple }]} onPress={() => setActiveModal('caption')}><Ionicons name="chatbox-ellipses-outline" size={20} color={isCaptionOn ? 'white' : DS.purple} /><Text style={[styles.toolTxt, { color: isCaptionOn ? 'white' : DS.text }]}>Auto Captions {isCaptionOn ? 'ON' : ''}</Text></Pressable>
            <Pressable style={[styles.toolBtn, { backgroundColor: DS.toolBg, borderColor: DS.toolBorder }, selectedSound && { backgroundColor: DS.purple, borderColor: DS.purple }]} onPress={() => setActiveModal('mixer')}><Ionicons name="musical-notes-outline" size={20} color={selectedSound ? 'white' : DS.purple} /><Text style={[styles.toolTxt, { color: selectedSound ? 'white' : DS.text }]}>Sound Mixer</Text></Pressable>
          </ScrollView>
        </View>

        {chapters.length > 0 && (
          <View style={[styles.chapterBox, { backgroundColor: DS.card }]}>
            <Text style={{ color: DS.text, fontWeight: '700' }}>Chapters: {chapters.length}</Text>
            {chapters.map((c, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' }}>
                <Text style={{ color: DS.purple, fontSize: 12, fontWeight: '700' }}>{c.time.toFixed(1)}s</Text>
                <Text style={{ color: DS.text, fontSize: 12, flex: 1 }}>{c.title}</Text>
                <Pressable onPress={() => seekTo(c.time)}><Text style={{ color: DS.purple, fontSize: 12, fontWeight: '800' }}>GO →</Text></Pressable>
              </View>
            ))}
          </View>
        )}
        <View style={{ height: 20 }} />
      </ScrollView>

      <Modal visible={activeModal === 'speed'} transparent animationType="slide"><View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}><Text style={[styles.modalTitle, { color: DS.text }]}>Playback Speed - Video turant badlega</Text>{[0.5, 1, 1.25, 1.5, 2].map(v => <Pressable key={v} style={[styles.option, { backgroundColor: DS.optionBg, borderColor: DS.toolBorder }, speed === v && { backgroundColor: DS.purple, borderColor: DS.purple }]} onPress={() => { setSpeed(v); setActiveModal(null); }}><Text style={{ color: speed === v ? 'white' : DS.text }}>{v}x {v === 1 ? '• Normal' : v < 1 ? '• Slow' : '• Fast'}</Text></Pressable>)}<Pressable style={styles.closeBtn} onPress={() => setActiveModal(null)}><Text style={{ color: DS.sub }}>Close</Text></Pressable><View style={styles.modalBottomSpacer} /></View></View></Modal>
      <Modal visible={activeModal === 'volume'} transparent animationType="slide"><View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}><Text style={[styles.modalTitle, { color: DS.text }]}>Volume Boost 200%</Text><Text style={{ color: DS.sub, fontSize: 12, marginBottom: 8 }}>Awaz ko 200% tak badhaye</Text><Pressable style={[styles.option, { backgroundColor: DS.optionBg, borderColor: DS.toolBorder }, isBoosted && { backgroundColor: DS.purple }]} onPress={() => { setIsBoosted(!isBoosted); setActiveModal(null); }}><Text style={{ color: isBoosted ? 'white' : DS.text }}>{isBoosted ? 'Boost ON 200% 🔊' : 'Enable Boost 200%'}</Text></Pressable><Pressable style={styles.closeBtn} onPress={() => setActiveModal(null)}><Text style={{ color: DS.sub }}>Close</Text></Pressable><View style={styles.modalBottomSpacer} /></View></View></Modal>
      <Modal visible={activeModal === 'chapter'} transparent animationType="slide"><View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}><Text style={[styles.modalTitle, { color: DS.text }]}>Add Chapter at {currentTime.toFixed(1)}s</Text><TextInput style={[styles.input, { backgroundColor: DS.inputBg, color: DS.text, borderColor: DS.inputBorder }]} placeholder="Chapter title - Intro, Main, Outro..." placeholderTextColor={DS.sub} value={chapterTitle} onChangeText={setChapterTitle} /><Pressable style={[styles.option, { backgroundColor: DS.purple }]} onPress={() => { setChapters([...chapters, { time: currentTime, title: chapterTitle || `Chapter ${chapters.length + 1}` }]); setChapterTitle(''); setActiveModal(null); }}><Text style={{ color: 'white' }}>Add Chapter</Text></Pressable><Pressable style={styles.closeBtn} onPress={() => setActiveModal(null)}><Text style={{ color: DS.sub }}>Close</Text></Pressable><View style={styles.modalBottomSpacer} /></View></View></Modal>
      <Modal visible={activeModal === 'clean'} transparent animationType="slide"><View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}><Text style={[styles.modalTitle, { color: DS.text }]}>AI Clean Audio</Text><Text style={{ color: DS.sub, fontSize: 12, marginBottom: 8 }}>Background hawa / shor auto clean hoga</Text><Pressable style={[styles.option, { backgroundColor: DS.optionBg, borderColor: DS.toolBorder }, isCleaned && { backgroundColor: DS.purple }]} onPress={() => { setIsCleaned(!isCleaned); setActiveModal(null); }}><Text style={{ color: isCleaned ? 'white' : DS.text }}>{isCleaned ? 'Cleaned ✓ ON' : 'Enable AI Clean'}</Text></Pressable><Pressable style={styles.closeBtn} onPress={() => setActiveModal(null)}><Text style={{ color: DS.sub }}>Close</Text></Pressable><View style={styles.modalBottomSpacer} /></View></View></Modal>
      <Modal visible={activeModal === 'smart'} transparent animationType="slide"><View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}><Text style={[styles.modalTitle, { color: DS.text }]}>Smart Cut Silence</Text><Text style={{ color: DS.sub, fontSize: 12, marginBottom: 8 }}>Upload pe start / end se chup wala part auto katega</Text><Pressable style={[styles.option, { backgroundColor: DS.optionBg, borderColor: DS.toolBorder }, isSmartCut && { backgroundColor: DS.purple }]} onPress={handleSmartCut}><Text style={{ color: isSmartCut ? 'white' : DS.text }}>{isSmartCut ? 'Silence Cut ON ✂️' : 'Enable Smart Cut'}</Text></Pressable><Pressable style={styles.closeBtn} onPress={() => setActiveModal(null)}><Text style={{ color: DS.sub }}>Close</Text></Pressable><View style={styles.modalBottomSpacer} /></View></View></Modal>

      <Modal visible={activeModal === 'caption'} transparent animationType="slide"><View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
          <Text style={[styles.modalTitle, { color: DS.text }]}>Auto Captions - AI Subtitles</Text>
          <Text style={{ color: DS.sub, fontSize: 12, marginBottom: 10 }}>Video pe live subtitles aayenge</Text>
          <TextInput style={[styles.input, { backgroundColor: DS.inputBg, color: DS.text, borderColor: DS.inputBorder }]} placeholder="Apna caption likho..." placeholderTextColor={DS.sub} value={captionText} onChangeText={setCaptionText} />
          <Text style={{ color: DS.text, fontWeight: '700', marginTop: 14, marginBottom: 8 }}>Caption Style</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {['classic', 'bold', 'neon'].map(s => (
              <Pressable key={s} onPress={() => setCaptionStyle(s)} style={[styles.styleChip, { backgroundColor: DS.optionBg, borderColor: DS.toolBorder }, captionStyle === s && { backgroundColor: DS.purple, borderColor: DS.purple }]}>
                <Text style={{ color: captionStyle === s ? '#fff' : DS.text, fontSize: 12, fontWeight: '700' }}>{s === 'classic' ? 'Classic' : s === 'bold' ? 'Bold' : 'Neon 🔥'}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ backgroundColor: '#0A0A14', padding: 12, borderRadius: 12, marginTop: 12, alignItems: 'center' }}>
            <Text style={captionStyle === 'bold' ? { color: '#fff', fontWeight: '900', fontSize: 18 } : captionStyle === 'neon' ? { color: '#fff', fontWeight: '800', backgroundColor: DS.purple, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 } : { color: '#fff', fontWeight: '700' }}>{captionText || 'Preview...'}</Text>
            <Text style={{ color: '#888', fontSize: 10, marginTop: 6 }}>Preview - Aise dikhega video pe</Text>
          </View>
          <Pressable style={[styles.option, { backgroundColor: DS.optionBg, borderColor: DS.toolBorder }, isCaptionOn && { backgroundColor: DS.purple }]} onPress={() => { setIsCaptionOn(!isCaptionOn); setActiveModal(null); }}><Text style={{ color: isCaptionOn ? 'white' : DS.text }}>{isCaptionOn ? 'Captions ON ✓ - Band karo' : 'Enable Auto Captions'}</Text></Pressable>
          <Pressable style={styles.closeBtn} onPress={() => setActiveModal(null)}><Text style={{ color: DS.sub }}>Close</Text></Pressable>
        </ScrollView>
        <View style={styles.modalBottomSpacer} />
      </View></View></Modal>

      <Modal visible={activeModal === 'mixer'} transparent animationType="slide"><View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
          <Text style={[styles.modalTitle, { color: DS.text }]}>Smart Sound Mixer</Text>
          <Text style={{ color: DS.sub, fontSize: 12, marginBottom: 12 }}>Original awaz aur Music ko alag-alag set karo</Text>
          <Text style={{ color: DS.text, fontWeight: '700', fontSize: 13 }}>🎵 Music Select</Text>
          {SOUNDS.map(m => (
            <Pressable key={m.id} onPress={() => setSelectedSound(m.id === '4' ? null : m)} style={[styles.option, { backgroundColor: DS.optionBg, borderColor: DS.toolBorder }, selectedSound?.id === m.id && { backgroundColor: DS.purple, borderColor: DS.purple }]}>
              <Text style={{ color: selectedSound?.id === m.id ? 'white' : DS.text }}>{m.name} {m.dur ? `• ${m.dur}` : ''}</Text>
              {selectedSound?.id === m.id ? <Ionicons name="checkmark-circle" size={20} color="#fff" /> : null}
            </Pressable>
          ))}
          <View style={{ marginTop: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: DS.text, fontWeight: '700' }}>🎤 Original Voice - {isOriginalMuted ? 'MUTED' : `${originalVol}%`}</Text>
              <Pressable onPress={() => setIsOriginalMuted(!isOriginalMuted)} style={[styles.muteBtn, { backgroundColor: DS.optionBg }, isOriginalMuted && { backgroundColor: '#FF3B30' }]}><Text style={{ color: isOriginalMuted ? 'white' : DS.text, fontSize: 11, fontWeight: '800' }}>{isOriginalMuted ? 'UNMUTE' : 'MUTE'}</Text></Pressable>
            </View>
            <Slider minimumValue={0} maximumValue={100} value={originalVol} onValueChange={setOriginalVol} minimumTrackTintColor={DS.purple} maximumTrackTintColor={DS.toolBorder} thumbTintColor={dark ? '#fff' : DS.purple} />
          </View>
          <View style={{ marginTop: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: DS.text, fontWeight: '700' }}>🎵 Added Music - {isAddedMuted ? 'MUTED' : `${addedVol}%`}</Text>
              <Pressable onPress={() => setIsAddedMuted(!isAddedMuted)} style={[styles.muteBtn, { backgroundColor: DS.optionBg }, isAddedMuted && { backgroundColor: '#FF3B30' }]}><Text style={{ color: isAddedMuted ? 'white' : DS.text, fontSize: 11, fontWeight: '800' }}>{isAddedMuted ? 'UNMUTE' : 'MUTE'}</Text></Pressable>
            </View>
            <Slider minimumValue={0} maximumValue={100} value={addedVol} onValueChange={setAddedVol} minimumTrackTintColor={DS.purple} maximumTrackTintColor={DS.toolBorder} thumbTintColor={dark ? '#fff' : DS.purple} />
          </View>
          <Pressable style={[styles.option, { backgroundColor: DS.purple }]} onPress={() => setActiveModal(null)}><Text style={{ color: 'white', fontWeight: '800' }}>Done - Mixer Save Ho Gaya ✓</Text></Pressable>
        </ScrollView>
        <View style={styles.modalBottomSpacer} />
      </View></View></Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 17, fontWeight: '800' },
  topSub: { fontSize: 11, marginTop: 2 },
  nextBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  nextTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  previewContainer: { marginHorizontal: 16, borderRadius: 18, overflow: 'hidden', backgroundColor: 'black', height: width * 9 / 16 + 40, position: 'relative' },
  video: { width: '100%', height: '100%' },
  captionWrap: { position: 'absolute', bottom: 44, left: 12, right: 12, alignItems: 'center' },
  playBtn: { position: 'absolute', alignSelf: 'center', top: '40%', width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  timeBadge: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  timeBadgeTxt: { color: 'white', fontSize: 11, fontWeight: '700' },
  soundBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 4 },
  soundTxt: { color: 'white', fontSize: 11, fontWeight: '700' },
  longBadge: { position: 'absolute', top: 10, right: 10, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  longBadgeTxt: { color: 'white', fontSize: 10, fontWeight: '800' },
  // ✅ FIX - Video Ready card - Neeche 16px gap, upar 14px - Ab chipkega nahi
  infoCard: { marginHorizontal: 16, marginTop: 14, marginBottom: 16, borderRadius: 16, padding: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoTitle: { fontWeight: '800', fontSize: 14 },
  infoSub: { fontSize: 11, marginTop: 3, lineHeight: 16 },
  infoBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  infoBadgeTxt: { fontSize: 11, fontWeight: '800' },
  // ✅ FIX - Tools wali row - Upar 16px gap ka alag Wrap - Chipka hua nahi dikhega
  toolsWrap: { marginTop: 0, marginBottom: 8 },
  toolsRow: { flexDirection: 'row', marginTop: 16, maxHeight: 70 },
  toolBtn: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20, marginRight: 10, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1 },
  toolTxt: { fontSize: 12, fontWeight: '600' },
  chapterBox: { marginHorizontal: 16, marginTop: 16, padding: 12, borderRadius: 10 },
  modalWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', paddingBottom: 56 },
  modal: { padding: 20, paddingBottom: 16, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '85%' },
  modalBottomSpacer: { height: 20 },
  modalTitle: { fontWeight: '800', fontSize: 16, marginBottom: 12 },
  option: { padding: 14, borderRadius: 12, marginTop: 8, alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', borderWidth: 1 },
  closeBtn: { padding: 14, alignItems: 'center', marginTop: 10 },
  input: { borderRadius: 10, padding: 12, borderWidth: 1 },
  styleChip: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', borderWidth: 1 },
  muteBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
});