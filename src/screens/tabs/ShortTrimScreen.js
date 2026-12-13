import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

export default function ShortTrimScreen({ route, navigation }) {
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

  const { videoUri, videoDuration } = route.params || {};
  const [duration, setDuration] = useState(videoDuration ? videoDuration / 1000 : 0);
  const [thumbs, setThumbs] = useState([]);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(1);

  // ✅ FIX - SDK 58 - VideoView ke liye player, videoRef nahi chahiye
  const player = useVideoPlayer(videoUri || null, (p) => {
    if (!videoUri) return;
    p.loop = true;
    p.play();
  });

  // ✅ FIX - Duration player se lenge, onLoad se nahi
  useEffect(() => {
    if (!player) return;
    const t = setInterval(() => {
      try {
        if (player.duration > 0 && duration === 0) {
          setDuration(player.duration);
        }
        // Agar video end se aage chala gaya, to start pe wapas lao
        if (player.currentTime > end * duration && duration > 0) {
          player.currentTime = start * duration;
          player.play();
        }
      } catch {}
    }, 500);
    return () => clearInterval(t);
  }, [player, duration, start, end]);

  // ✅ FIX - Start badle to video wahi se baje
  useEffect(() => {
    if (!player || duration === 0) return;
    try {
      player.currentTime = start * duration;
      player.play();
    } catch {}
  }, [start]);

  useEffect(() => {
    async function genThumbs() {
      try {
        const list = [];
        const total = duration > 0 ? duration : 8;
        for (let i = 0; i < 8; i++) {
          const t = await VideoThumbnails.getThumbnailAsync(videoUri, { time: Math.floor((total / 8) * i * 1000) });
          list.push(t.uri);
        }
        setThumbs(list);
      } catch (e) { console.log("thumb error", e); }
    }
    if (videoUri) genThumbs();
  }, [videoUri, duration]);

  const selectedDuration = duration * (end - start);
  const displaySelected = selectedDuration.toFixed(1);

  const goBackToUpload = () => {
    try { player?.pause(); } catch {}
    navigation.navigate('Upload');
  };

  const handleDone = () => {
    try { player?.pause(); } catch {}
    navigation.navigate('CaptionScreen', { videoUri, trimDuration: selectedDuration, start });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <View style={styles.topBar}>
        <Pressable onPress={goBackToUpload} style={[styles.backBtn, { backgroundColor: DS.card2 }]}>
          <Ionicons name="arrow-back" size={22} color={DS.text} />
        </Pressable>
        <Text style={[styles.topTitle, { color: DS.text }]}>Trim Short</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.previewContainer}>
        {/* ✅ FIX - SDK 58 - Video ki jagah VideoView */}
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          nativeControls={false}
          allowsFullscreen={false}
        />
      </View>

      <View style={styles.bottomContainer}>
        <View style={[styles.timelineContainer, { backgroundColor: DS.card, borderColor: DS.border }]}>
          <View style={styles.filmstripTrack}>
            {thumbs.length > 0 ? (
              thumbs.map((uri, i) => (
                <Image key={i} source={{ uri }} style={styles.thumbImg} />
              ))
            ) : (
              <>
                <View style={[styles.thumbPlaceholder, { backgroundColor: DS.card2 }]} />
                <View style={[styles.thumbPlaceholder, { backgroundColor: DS.card2 }]} />
                <View style={[styles.thumbPlaceholder, { backgroundColor: DS.card2 }]} />
              </>
            )}
          </View>

          <View style={[styles.selectedArea, { left: `${start * 100}%`, right: `${(1 - end) * 100}%`, borderColor: DS.purple }]}>
            <View style={[styles.handleLeft, { backgroundColor: DS.purple }]}>
              <View style={styles.handleLine} />
            </View>
            <View style={[styles.durationBadge, { backgroundColor: DS.purple }]}>
              <Text style={styles.durationText}>{displaySelected}s</Text>
            </View>
            <View style={[styles.handleRight, { backgroundColor: DS.purple }]}>
              <View style={styles.handleLine} />
            </View>
          </View>

          <Pressable
            style={[styles.dragTouchArea, { left: `${start * 100}%`, width: 40, marginLeft: -20 }]}
            onTouchMove={(e) => {
              const x = e.nativeEvent.pageX - 16;
              const newStart = Math.max(0, Math.min(end - 0.1, x / (width - 32)));
              setStart(newStart);
            }}
          />
          <Pressable
            style={[styles.dragTouchArea, { left: `${end * 100}%`, width: 40, marginLeft: -20 }]}
            onTouchMove={(e) => {
              const x = e.nativeEvent.pageX - 16;
              const newEnd = Math.min(1, Math.max(start + 0.1, x / (width - 32)));
              setEnd(newEnd);
            }}
          />
        </View>

        <View style={styles.bottomRow}>
          <Text style={[styles.hintText, { color: DS.sub }]}>
            Left/Right handle se drag kar • Total: {duration.toFixed(1)}s • Selected: {displaySelected}s
          </Text>
          <Pressable
            style={[styles.doneBtn, { backgroundColor: DS.purple }]}
            onPress={handleDone}>
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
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
  previewContainer: { flex: 1, marginHorizontal: 16, borderRadius: 16, overflow: 'hidden', backgroundColor: 'black' },
  video: { width: '100%', height: '100%' },
  bottomContainer: { paddingHorizontal: 16, paddingBottom: 24, paddingTop: 20 },
  timelineContainer: { height: 60, borderRadius: 12, overflow: 'hidden', borderWidth: 1 },
  filmstripTrack: { flexDirection: 'row', flex: 1 },
  thumbImg: { flex: 1, height: '100%', resizeMode: 'cover' },
  thumbPlaceholder: { flex: 1 },
  selectedArea: { position: 'absolute', top: 0, bottom: 0, borderWidth: 2.5, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  handleLeft: { width: 14, height: '120%', borderTopLeftRadius: 12, borderBottomLeftRadius: 12, alignItems: 'center', justifyContent: 'center' },
  handleRight: { width: 14, height: '120%', borderTopRightRadius: 12, borderBottomRightRadius: 12, alignItems: 'center', justifyContent: 'center' },
  handleLine: { width: 3, height: 20, backgroundColor: 'white', borderRadius: 2 },
  durationBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14 },
  durationText: { color: 'white', fontWeight: '900', fontSize: 12 },
  dragTouchArea: { position: 'absolute', top: 0, bottom: 0, zIndex: 10 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  hintText: { fontSize: 11, flex: 1, marginRight: 10 },
  doneBtn: { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 22 },
  doneText: { color: 'white', fontWeight: '800', fontSize: 13 },
});
