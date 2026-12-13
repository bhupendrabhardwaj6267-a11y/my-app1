// FILE: src/screens/chat/StatusScreen.js - FIXED + PHOTO/VIDEO + PRO
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, TextInput, Modal, ScrollView, Alert, Dimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Video } from 'expo-av';

const { width, height } = Dimensions.get('window');
const ACCENT = '#B026A0'; // Teri app ka purple

const RECENT = [
  { id: '1', name: 'Aanya', time: '2h ago', image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&q=80', text: 'Aaj ka din best tha ❤️', likes: 12, type: 'image' },
  { id: '2', name: 'Rohan', time: '5h ago', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80', text: 'New bike 🔥', likes: 8, type: 'image' },
  { id: '3', name: 'Kavya', time: '8h ago', image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&q=80', text: 'Coffee time ☕', likes: 20, type: 'image' },
];
const VIEWED = [
  { id: '4', name: 'Aditya', time: 'Yesterday', image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&q=80', text: 'Gym 💪', likes: 5, type: 'image' },
];

const FILTERS = [
  { id: '1', name: 'Normal', color: 'transparent' },
  { id: '2', name: 'B&W', color: 'rgba(0,0,0,0.35)' },
  { id: '3', name: 'Warm', color: 'rgba(255,140,0,0.22)' },
  { id: '4', name: 'Cool', color: 'rgba(0,120,255,0.18)' },
  { id: '5', name: 'Vivid', color: 'rgba(255,0,150,0.12)' },
];

const BG_COLORS = ['#B026A0', '#075E54', '#1D9BF0', '#FF6B00', '#111111'];

export default function StatusScreen({ navigation, route }) {
  const mode = route?.params?.mode; // 'add' | 'viewer'
  const fromName = route?.params?.name || '';

  // ✅ FIX 1: Chats se aane pe sahi screen khulega
  const [view, setView] = useState(mode === 'add' ? 'upload' : mode === 'viewer' ? 'viewer' : 'list');
  const [viewerIndex, setViewerIndex] = useState(0);
  const [viewerList, setViewerList] = useState(() => {
    if (fromName) {
      const found = [...RECENT, ...VIEWED].findIndex(x => x.name.toLowerCase() === fromName.toLowerCase());
      return found >= 0 ? [...RECENT, ...VIEWED] : RECENT;
    }
    return RECENT;
  });

  // ✅ FIX 2: Photo / Video dono ke liye
  const [media, setMedia] = useState(null); // {uri, type: 'image'|'video'}
  const [isPicking, setIsPicking] = useState(false);
  const [caption, setCaption] = useState('');
  const [myText, setMyText] = useState('');
  const [bgIndex, setBgIndex] = useState(0);
  const [selectedFilter, setSelectedFilter] = useState(FILTERS[0]);
  const [privacy, setPrivacy] = useState('My Contacts');
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showSeen, setShowSeen] = useState(false);
  const [liked, setLiked] = useState({});
  const [reply, setReply] = useState('');
  const [showTextBox, setShowTextBox] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef(null);

  // ✅ FIX 3: Back button - Agar Chats se aaya hai to Chats pe jao, warna List pe
  const goBack = () => {
    if (view !== 'list' && mode) {
      navigation.goBack();
    } else if (view !== 'list') {
      setView('list');
    } else {
      navigation.goBack();
    }
  };

  useEffect(() => {
    if (mode === 'viewer' && fromName) {
      const all = [...RECENT, ...VIEWED];
      const idx = all.findIndex(x => x.name.toLowerCase() === fromName.toLowerCase());
      if (idx >= 0) { setViewerList(all); setViewerIndex(idx); }
    }
  }, []);

  // ✅ FIX 4: Auto Progress - 5 sec me agli story
  useEffect(() => {
    if (view !== 'viewer') return;
    setProgress(0);
    timerRef.current = setInterval(() => {
      setProgress(p => {
        if (p >= 100) { clearInterval(timerRef.current); return 100; }
        return p + 2;
      });
    }, 100);
    return () => clearInterval(timerRef.current);
  }, [view, viewerIndex]);

  useEffect(() => {
    if (progress >= 100) nextStory();
  }, [progress]);

  const openViewer = (list, index) => { setViewerList(list); setViewerIndex(index); setView('viewer'); };
  const nextStory = () => {
    if (viewerIndex < viewerList.length - 1) setViewerIndex(viewerIndex + 1);
    else goBack();
  };
  const prevStory = () => { if (viewerIndex > 0) setViewerIndex(viewerIndex - 1); };

  // ✅ PHOTO / VIDEO PICKER - DONO
  const pickMedia = async (type) => {
    try {
      setIsPicking(true);
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { Alert.alert('Permission', 'Gallery ki permission chahiye'); return; }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: type === 'video' ? ImagePicker.MediaTypeOptions.Videos : type === 'photo' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.All,
        quality: 0.8,
        allowsEditing: false,
        videoMaxDuration: 60,
      });
      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setMedia({ uri: asset.uri, type: asset.type || (type === 'video' ? 'video' : 'image') });
      }
    } catch (e) { Alert.alert('Error', 'Media select nahi hua'); }
    finally { setIsPicking(false); }
  };

  const pickCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission', 'Camera ki permission chahiye'); return; }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.All, quality: 0.8 });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      setMedia({ uri: asset.uri, type: asset.type || 'image' });
    }
  };

  // ============ 1. LIST ============
  if (view === 'list') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color="#111" /></TouchableOpacity>
          <Text style={styles.headerTitle}>Status</Text>
          <TouchableOpacity onPress={() => setView('upload')}><Ionicons name="camera-outline" size={24} color="#111" /></TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <TouchableOpacity style={styles.myRow} onPress={() => setView('upload')}>
            <View>
              <View style={styles.myAvatar}><Ionicons name="person" size={28} color="#888" /></View>
              <View style={styles.plusBtn}><Ionicons name="add" size={16} color="#fff" /></View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>My Status</Text>
              <Text style={styles.time}>Tap to add status</Text>
            </View>
            <View style={styles.cameraBtn}><Ionicons name="camera" size={20} color="#fff" /></View>
          </TouchableOpacity>

          <Text style={styles.section}>Recent updates</Text>
          {RECENT.map((item, i) => (
            <TouchableOpacity key={item.id} style={styles.row} onPress={() => openViewer(RECENT, i)}>
              <View style={[styles.ring, { borderColor: ACCENT }]}><Image source={{ uri: item.image }} style={styles.avatarImg} /></View>
              <View style={{ flex: 1 }}><Text style={styles.name}>{item.name}</Text><Text style={styles.time}>{item.time} • {item.text}</Text></View>
              <Text style={styles.likeCount}>❤️ {item.likes}</Text>
            </TouchableOpacity>
          ))}
          <Text style={styles.section}>Viewed updates</Text>
          {VIEWED.map((item, i) => (
            <TouchableOpacity key={item.id} style={styles.row} onPress={() => openViewer(VIEWED, i)}>
              <View style={[styles.ring, { borderColor: '#AAA' }]}><Image source={{ uri: item.image }} style={styles.avatarImg} /></View>
              <View style={{ flex: 1 }}><Text style={[styles.name, { color: '#666' }]}>{item.name}</Text><Text style={styles.time}>{item.time} • {item.text}</Text></View>
            </TouchableOpacity>
          ))}
          <View style={styles.infoBox}><Ionicons name="lock-closed" size={16} color="#888" /><Text style={styles.infoText}>Status 24 hours me auto delete ho jayega. Sirf {privacy} dekh sakte hai.</Text></View>
        </ScrollView>

        <TouchableOpacity style={styles.fabText} onPress={() => setShowTextBox(true)}><Feather name="edit-3" size={20} color="#fff" /></TouchableOpacity>
        <TouchableOpacity style={styles.fabCam} onPress={() => setView('upload')}><Ionicons name="camera" size={24} color="#fff" /></TouchableOpacity>

        <Modal visible={showTextBox} transparent animationType="slide">
          <View style={[styles.textModal, { backgroundColor: BG_COLORS[bgIndex] }]}>
            <View style={styles.textModalTop}>
              <TouchableOpacity onPress={() => setShowTextBox(false)}><Ionicons name="close" size={26} color="#fff" /></TouchableOpacity>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {BG_COLORS.map((c, i) => (<TouchableOpacity key={c} onPress={() => setBgIndex(i)} style={[styles.colorDot, { backgroundColor: c, borderWidth: bgIndex === i ? 2 : 0, borderColor: '#fff' }]} />))}
              </View>
              <TouchableOpacity style={styles.postBtn} onPress={() => { if (!myText.trim()) { Alert.alert('Kuch likh to'); return; } setShowTextBox(false); Alert.alert('Done', 'Text status lag gaya 🔥'); setMyText(''); }}><Text style={{ color: '#fff', fontWeight: '700' }}>Post</Text></TouchableOpacity>
            </View>
            <TextInput value={myText} onChangeText={setMyText} placeholder="Type a status..." placeholderTextColor="rgba(255,255,255,0.7)" style={styles.bigTextInput} multiline autoFocus />
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  // ============ 2. VIEWER ============
  if (view === 'viewer') {
    const cur = viewerList[viewerIndex];
    const isLiked = liked[cur.id];
    return (
      <SafeAreaView style={styles.viewerSafe}>
        {cur.type === 'video' ? (
          <Video source={{ uri: cur.image }} style={styles.viewerImg} resizeMode="cover" shouldPlay isLooping isMuted />
        ) : (
          <Image source={{ uri: cur.image }} style={styles.viewerImg} resizeMode="cover" />
        )}
        <View style={styles.progressRow}>
          {viewerList.map((_, i) => (
            <View key={i} style={styles.progBg}><View style={[styles.progFill, { width: i < viewerIndex ? '100%' : i === viewerIndex ? `${progress}%` : '0%' }]} /></View>
          ))}
        </View>
        <View style={styles.viewerTop}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Image source={{ uri: cur.image }} style={styles.viewerAvatar} />
            <Text style={styles.viewerName}>{cur.name}</Text>
            <Text style={styles.viewerTime}>{cur.time}</Text>
          </View>
          <TouchableOpacity onPress={goBack}><Ionicons name="close" size={28} color="#fff" /></TouchableOpacity>
        </View>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <TouchableOpacity style={{ flex: 1 }} onPress={prevStory} />
          <TouchableOpacity style={{ flex: 1 }} onPress={nextStory} />
        </View>
        <View style={styles.captionBox}><Text style={styles.captionText}>{cur.text}</Text></View>
        <TouchableOpacity style={styles.seenBar} onPress={() => setShowSeen(true)}><Ionicons name="chevron-up" size={16} color="#fff" /><Text style={{ color: '#fff', fontSize: 12 }}>24 views • Swipe up</Text></TouchableOpacity>
        <View style={styles.replyRow}>
          <View style={styles.replyInput}><TextInput value={reply} onChangeText={setReply} placeholder={`Reply to ${cur.name}...`} placeholderTextColor="#CCC" style={{ color: '#fff', flex: 1 }} /><TouchableOpacity onPress={() => { if (reply.trim()) { Alert.alert('Sent', 'Reply bhej diya'); setReply(''); } }}><Ionicons name="send" size={20} color={ACCENT} /></TouchableOpacity></View>
          <TouchableOpacity onPress={() => setLiked(p => ({ ...p, [cur.id]: !p[cur.id] }))}><Ionicons name={isLiked ? 'heart' : 'heart-outline'} size={28} color={isLiked ? '#FF2D55' : '#fff'} /></TouchableOpacity>
        </View>
        <Modal visible={showSeen} transparent animationType="slide">
          <View style={styles.seenModal}><View style={styles.seenBox}><View style={styles.handle} /><Text style={{ fontWeight: '800', fontSize: 16 }}>Seen by 24</Text>
            {['Aanya', 'Rohan', 'Kavya'].map(n => (<View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}><View style={styles.seenAvatar}><Ionicons name="person" size={18} color="#888" /></View><Text style={{ flex: 1, fontWeight: '600' }}>{n}</Text><Text style={{ color: '#888', fontSize: 12 }}>2h ago ❤️</Text></View>))}
            <TouchableOpacity style={styles.closeSeen} onPress={() => setShowSeen(false)}><Text style={{ color: '#fff', fontWeight: '700' }}>Close</Text></TouchableOpacity></View></View>
        </Modal>
      </SafeAreaView>
    );
  }

  // ============ 3. UPLOAD - PHOTO + VIDEO ============
  return (
    <SafeAreaView style={styles.uploadSafe}>
      <View style={styles.uploadTop}>
        <TouchableOpacity onPress={goBack}><Ionicons name="close" size={28} color="#fff" /></TouchableOpacity>
        <Text style={styles.uploadTitle}>New Status</Text>
        <TouchableOpacity onPress={() => setMedia(null)}><Text style={{ color: '#FF5A5A', fontWeight: '700' }}>Clear</Text></TouchableOpacity>
      </View>

      {/* Preview - Chota aur saaf */}
      <View style={styles.previewBox}>
        {!media ? (
          <View style={styles.emptyPreview}>
            <Ionicons name="image-outline" size={60} color="#555" />
            <Text style={{ color: '#AAA', marginTop: 10, textAlign: 'center', paddingHorizontal: 20 }}>Photo ya Video select karo{'\n'}Neeche button se</Text>
            {isPicking && <ActivityIndicator color={ACCENT} style={{ marginTop: 12 }} />}
          </View>
        ) : media.type === 'video' ? (
          <Video source={{ uri: media.uri }} style={styles.previewMedia} resizeMode="cover" shouldPlay isLooping isMuted useNativeControls />
        ) : (
          <Image source={{ uri: media.uri }} style={styles.previewMedia} resizeMode="cover" />
        )}
        {media && <View style={[styles.filterOverlay, { backgroundColor: selectedFilter.color }]} pointerEvents="none" />}
        <TextInput value={caption} onChangeText={setCaption} placeholder="Add a caption..." placeholderTextColor="#FFF" style={styles.captionInput} />
      </View>

      {/* ✅ FIX: Filter ab chota hai - Thumbnail jaisa */}
      <Text style={styles.filterLabel}>Filter</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, gap: 10 }}>
        {FILTERS.map(f => (
          <TouchableOpacity key={f.id} onPress={() => setSelectedFilter(f)} style={{ alignItems: 'center', gap: 4 }}>
            <View style={[styles.filterThumb, { borderColor: selectedFilter.id === f.id ? ACCENT : '#333' }]}>
              <View style={[styles.filterThumbInner, { backgroundColor: f.color === 'transparent' ? '#555' : f.color }]}><Text style={{ fontSize: 16 }}>🖼️</Text></View>
            </View>
            <Text style={{ color: selectedFilter.id === f.id ? '#fff' : '#AAA', fontSize: 11, fontWeight: '600' }}>{f.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Photo / Video Buttons */}
      <View style={styles.pickRow}>
        <TouchableOpacity style={[styles.pickBtn, { backgroundColor: '#222' }]} onPress={() => pickMedia('photo')}><Ionicons name="image" size={20} color="#fff" /><Text style={styles.pickText}>Photo</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.pickBtn, { backgroundColor: '#222' }]} onPress={() => pickMedia('video')}><Ionicons name="videocam" size={20} color="#fff" /><Text style={styles.pickText}>Video</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.pickBtn, { backgroundColor: ACCENT }]} onPress={pickCamera}><Ionicons name="camera" size={20} color="#fff" /><Text style={styles.pickText}>Camera</Text></TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.privacyRow} onPress={() => setShowPrivacy(true)}>
        <Ionicons name="lock-closed-outline" size={18} color="#fff" /><Text style={{ color: '#fff', flex: 1, fontWeight: '600', fontSize: 13 }}>{privacy}</Text><Ionicons name="chevron-forward" size={18} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity style={[styles.sendBtnBig, { opacity: media ? 1 : 0.5 }]} onPress={() => { if (!media) { Alert.alert('Pehle photo/video select karo'); return; } Alert.alert('Done', `Status lag gaya 🔥 - ${privacy}`); setMedia(null); setCaption(''); goBack(); }}>
        <Ionicons name="send" size={18} color="#fff" /><Text style={{ color: '#fff', fontWeight: '800' }}>Share Status</Text>
      </TouchableOpacity>

      <Modal visible={showPrivacy} transparent animationType="slide">
        <View style={styles.privacyModal}><View style={styles.privacyBox}><View style={styles.handle} /><Text style={{ fontWeight: '800', fontSize: 17, textAlign: 'center' }}>Status Privacy</Text>
          {['My Contacts', 'My Contacts Except...', 'Only Share With...'].map(p => (<TouchableOpacity key={p} style={[styles.privacyOpt, privacy === p && { backgroundColor: '#F3E6F5' }]} onPress={() => { setPrivacy(p); setShowPrivacy(false); }}><Text style={{ flex: 1, fontWeight: '600' }}>{p}</Text>{privacy === p && <Ionicons name="checkmark-circle" size={22} color={ACCENT} />}</TouchableOpacity>))}
          <TouchableOpacity style={styles.closeSeen} onPress={() => setShowPrivacy(false)}><Text style={{ color: '#fff', fontWeight: '700' }}>Done</Text></TouchableOpacity></View></View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12 },
  headerTitle: { fontSize: 22, fontWeight: '800', flex: 1, marginLeft: 12 },
  myRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 12 },
  myAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#E5E5EA', alignItems: 'center', justifyContent: 'center' },
  plusBtn: { position: 'absolute', bottom: 0, right: 0, width: 20, height: 20, borderRadius: 10, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  cameraBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '700', color: '#111' },
  time: { fontSize: 13, color: '#888', marginTop: 2 },
  section: { fontSize: 13, fontWeight: '700', color: '#888', paddingHorizontal: 14, paddingTop: 14, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 12 },
  ring: { width: 54, height: 54, borderRadius: 27, borderWidth: 2.5, padding: 2, alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 44, height: 44, borderRadius: 22 },
  likeCount: { fontSize: 12, color: '#888' },
  infoBox: { flexDirection: 'row', gap: 8, padding: 14, margin: 14, backgroundColor: '#F5F5F5', borderRadius: 12 },
  infoText: { flex: 1, fontSize: 12, color: '#888', lineHeight: 17 },
  fabText: { position: 'absolute', right: 18, bottom: 88, width: 46, height: 46, borderRadius: 23, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' },
  fabCam: { position: 'absolute', right: 14, bottom: 20, width: 54, height: 54, borderRadius: 27, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  textModal: { flex: 1, padding: 16 },
  textModalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 30 },
  colorDot: { width: 24, height: 24, borderRadius: 12 },
  postBtn: { backgroundColor: '#000', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  bigTextInput: { color: '#fff', fontSize: 26, fontWeight: '700', textAlign: 'center', marginTop: 100 },
  viewerSafe: { flex: 1, backgroundColor: '#000' },
  viewerImg: { width: width, height: height, position: 'absolute', top: 0, left: 0 },
  progressRow: { flexDirection: 'row', gap: 4, paddingHorizontal: 10, paddingTop: 10 },
  progBg: { flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2, overflow: 'hidden' },
  progFill: { height: 3, backgroundColor: '#fff' },
  viewerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 10 },
  viewerAvatar: { width: 34, height: 34, borderRadius: 17 },
  viewerName: { color: '#fff', fontWeight: '700', fontSize: 15 },
  viewerTime: { color: '#DDD', fontSize: 12 },
  captionBox: { alignItems: 'center', paddingHorizontal: 20, paddingBottom: 8 },
  captionText: { color: '#fff', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  seenBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingBottom: 6 },
  replyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 14 },
  replyInput: { flex: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', borderRadius: 22, paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  seenModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  seenBox: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 30 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#CCC', alignSelf: 'center', marginBottom: 12 },
  seenAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E5E5EA', alignItems: 'center', justifyContent: 'center' },
  closeSeen: { backgroundColor: '#111', borderRadius: 12, padding: 12, alignItems: 'center', marginTop: 16 },
  uploadSafe: { flex: 1, backgroundColor: '#0A0A0A' },
  uploadTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10 },
  uploadTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  previewBox: { height: 380, marginHorizontal: 14, marginTop: 6, borderRadius: 18, overflow: 'hidden', backgroundColor: '#1A1A1A', position: 'relative', justifyContent: 'flex-end' },
  emptyPreview: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  previewMedia: { width: '100%', height: '100%', position: 'absolute' },
  filterOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  captionInput: { color: '#fff', fontSize: 14, fontWeight: '600', padding: 12, backgroundColor: 'rgba(0,0,0,0.45)' },
  filterLabel: { color: '#AAA', fontSize: 12, fontWeight: '700', paddingHorizontal: 14, marginTop: 12, marginBottom: 8 },
  filterThumb: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, padding: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' },
  filterThumbInner: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  pickRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 14, marginTop: 14 },
  pickBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: 12 },
  pickText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  privacyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 14, marginTop: 12, padding: 11, backgroundColor: '#1E1E1E', borderRadius: 12 },
  sendBtnBig: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, margin: 14, backgroundColor: ACCENT, paddingVertical: 14, borderRadius: 14 },
  privacyModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  privacyBox: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 30 },
  privacyOpt: { flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 12, marginTop: 8, backgroundColor: '#F5F5F5' },
});
