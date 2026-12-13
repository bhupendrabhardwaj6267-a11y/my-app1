import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, FlatList, Alert, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getProfile, updateProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
// ✅ FIX - Cover BACKEND me jayega - file ke liye uploadCover, URL ke liye updateProfile (api wala)
import { uploadCover, updateProfile as updateProfileBackend, API_URL } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';
const { width } = Dimensions.get('window');
const ITEM = (width - 48) / 3;

const PRESETS = [
  { id: 'p1', url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80' },
  { id: 'p2', url: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&q=80' },
  { id: 'p3', url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&q=80' },
  { id: 'p4', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80' },
  { id: 'p5', url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800&q=80' },
  { id: 'p6', url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&q=80' },
  { id: 'p7', url: 'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?w=800&q=80' },
  { id: 'p8', url: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&q=80' },
  { id: 'p9', url: 'https://images.unsplash.com/photo-1504893524553-b855bce32c67?w=800&q=80' },
];

// ✅ FIX - Cover gayab ka asli kaaran - Full URL me IP hota hai, IP badalte hi photo dead
// Sirf /uploads/... wala hissa save karo, pura http://192.168... wala nahi
const toRelative = (u) => {
  if (!u || typeof u !== 'string') return u;
  const idx = u.indexOf('/uploads/');
  if (idx !== -1) return u.slice(idx);
  return u;
};
// ✅ FIX - YAHI THA ASLI BUG - Pehle showUrl = (u) => u tha, isliye /uploads/... wala Cover dikhta hi nahi tha, lagta tha remove ho gaya
// Ab /uploads/... hai to uske aage API_URL jod do, http wala hai to waisa hi rakho, file wala hai to waisa hi rakho
const showUrl = (u) => {
  if (!u || typeof u !== 'string') return u;
  if (u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u;
  if (u.startsWith('/uploads/')) return API_URL + u;
  if (u.startsWith('uploads/')) return API_URL + '/' + u;
  return u;
};

export default function ChangeCover({ navigation, route }) {
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : false);
  const PURPLE = theme?.accent ?? themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const C = { bg: isDark ? '#000000' : '#FFFFFF', card: isDark ? '#1C1C1E' : '#F2F2F7', card2: isDark ? '#2C2C2E' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#888888' : '#5A5A5E', border: isDark ? '#333333' : '#E5E5EA', purple: PURPLE };
  const styles = makeStyles(isDark, PURPLE, C);

  const [tab, setTab] = useState('Gallery');
  const incomingCover = route?.params?.profile?.cover || route?.params?.currentProfile?.cover || getProfile().cover || null;
  const [selected, setSelected] = useState(incomingCover);

  const [showCamera, setShowCamera] = useState(false);
  const [facing, setFacing] = useState('back');
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const isCapturing = useRef(false);
  const isSaving = useRef(false);

  // ✅ FIX - Mera handle - backend ko chahiye
  const getHandle = () => {
    try {
      const p = getProfile() || {};
      return String(p.username || p.handle || route?.params?.profile?.username || route?.params?.username || '').replace(/@/g, '').trim().toLowerCase();
    } catch { return ''; }
  };

  const openCamera = async () => {
    if (!camPermission?.granted) {
      const res = await requestCamPermission();
      if (!res.granted) { Alert.alert('Camera Permission', 'Camera ke liye permission do'); return; }
    }
    setShowCamera(true);
  };

  const takePhoto = async () => {
    if (isCapturing.current) return;
    if (!cameraRef.current) return;
    isCapturing.current = true;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.6, skipProcessing: true });
      if (photo?.uri) {
        setSelected(photo.uri);
        setShowCamera(false);
      }
    } catch (e) {
      Alert.alert('Camera Error', 'Photo nahi li gayi, dobara try karo');
    }
    isCapturing.current = false;
  };

  const openGalleryPicker = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Gallery Permission', 'Gallery ke liye permission do'); return; }
      const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [16, 9], quality: 0.6 });
      if (!result.canceled && result.assets && result.assets[0]?.uri) setSelected(result.assets[0].uri);
    } catch (e) {}
  };

  // ✅ FIX - BACKEND + LOCAL dono me save hoga - pehle jaisa hi kaam karega, bas ab dusri ID ko bhi dikhega + login ke baad gayab nahi hoga
  const saveCover = async () => {
    if (isSaving.current) return;
    if (!selected) { Alert.alert('Cover Chuno', 'Pehle koi cover select karo'); return; }
    isSaving.current = true;
    try {
      const handle = getHandle();
      let finalCover = selected;

      if (!handle) {
        Alert.alert('Save Error', 'Login nahi mila, dobara login karo');
        isSaving.current = false; return;
      }

      // ✅ FIX 1 - Gallery / Camera se aaya hai to file hai - pehle backend pe UPLOAD karo
      if (selected.startsWith('file') || selected.startsWith('content') || selected.startsWith('blob')) {
        const res = await uploadCover(handle, selected);
        if (!res || res.success === false) {
          Alert.alert('Save Error', 'Cover upload nahi hua, dobara try karo');
          isSaving.current = false; return;
        }
        // ✅ FIX - Backend se jo aaya usko dikhane layak Full URL banao - pehle yahan toRelative karke /uploads/... bana dete the, isliye dikhta nahi tha
        const rel = toRelative(res.cover || res.user?.cover || selected);
        finalCover = showUrl(rel);
      } else {
        // ✅ FIX 2 - Preset wali https wali photo hai - seedha backend me URL save karo
        // Unsplash wali hai to waisi hi rakho, uploads wali hai to relative rakho
        const res = await updateProfileBackend(handle, { cover: selected });
        if (res && res.success === false) {
          Alert.alert('Save Error', res.message || 'Cover save nahi hua, dobara try karo');
          isSaving.current = false; return;
        }
        // ✅ FIX - Backend se aaya Full URL hi rakho, toRelative karke /uploads/... mat banao
        finalCover = res?.user?.cover ? showUrl(res.user.cover) : showUrl(selected);
      }

      // ✅ FIX - Local bhi update karo taaki EditProfile me turant dikhe - pehle jaisa hi
      // ✅ FIX - await lagaya hai, warna navigate hone se pehle save hota hi nahi tha
      const updated = await updateProfile({ cover: finalCover });
      navigation.navigate('EditProfile', { updatedProfile: updated || { ...getProfile(), cover: finalCover } });
    } catch (e) {
      Alert.alert('Save Error', 'Cover save nahi hua, dobara try karo');
    }
    isSaving.current = false;
  };

  // ✅ FIX - Remove bhi BACKEND se hoga, sirf local se nahi
  const removeCover = async () => {
    try {
      const handle = getHandle();
      if (handle) {
        await updateProfileBackend(handle, { cover: null });
      }
      const updated = await updateProfile({ cover: null });
      setSelected(null);
      navigation.navigate('EditProfile', { updatedProfile: updated || { ...getProfile(), cover: null } });
    } catch (e) {
      setSelected(null);
      navigation.goBack();
    }
  };

  if (showCamera) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <CameraView ref={cameraRef} style={{ flex: 1 }} facing={facing}>
          <View style={styles.camTop}>
            <TouchableOpacity onPress={() => setShowCamera(false)} style={styles.camClose}>
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Cover Photo • 16:9</Text>
            <TouchableOpacity onPress={() => setFacing(facing === 'front' ? 'back' : 'front')} style={styles.camClose}>
              <Ionicons name="camera-reverse" size={26} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.camGuide}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12, textAlign: 'center' }}>Cover ke liye lamba photo lo{'\n'}16:9 me crop ho jayega</Text>
          </View>
          <View style={styles.camBottom}>
            <View style={{ width: 60 }} />
            <TouchableOpacity onPress={takePhoto} style={styles.shutterOuter}>
              <View style={styles.shutterInner} />
            </TouchableOpacity>
            <Text style={{ color: '#fff', fontSize: 11, width: 60, textAlign: 'center' }}>Tap to{'\n'}Capture</Text>
          </View>
        </CameraView>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}><Ionicons name="arrow-back" size={26} color={C.text} /></TouchableOpacity>
        <Text style={styles.title}>Change Cover Photo</Text>
        <TouchableOpacity onPress={saveCover} hitSlop={10}><Ionicons name="checkmark" size={28} color={PURPLE} /></TouchableOpacity>
      </View>

      <View style={styles.previewWrap}>
        <View style={styles.preview}>
          {selected ? <Image source={{ uri: showUrl(selected) }} style={styles.previewImg} /> : <View style={styles.previewEmpty}><Text style={styles.previewText}>No Cover Yet</Text></View>}
        </View>
      </View>

      <View style={styles.tabs}>
        {['Camera', 'Gallery', 'Presets'].map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'Camera' && (
        <View style={styles.center}>
          <TouchableOpacity style={styles.bigBtn} onPress={openCamera}><Ionicons name="camera-outline" size={28} color="#fff" /><Text style={styles.bigBtnText}>Open Camera</Text></TouchableOpacity>
          <Text style={styles.hint}>Cover ke liye photo lo, 16:9 me crop hoga • Ab restart nahi hoga</Text>
          <TouchableOpacity style={styles.removeBtn} onPress={removeCover}><Text style={styles.removeText}>Remove Cover</Text></TouchableOpacity>
        </View>
      )}

      {tab === 'Gallery' && (
        <View style={styles.center}>
          <TouchableOpacity style={styles.bigBtn} onPress={openGalleryPicker}><Ionicons name="images-outline" size={28} color="#fff" /><Text style={styles.bigBtnText}>Gallery se Choose Karo</Text></TouchableOpacity>
          <Text style={styles.hint}>Phone ki gallery khulegi - wahan se cover chuno{"\n"}Wo upar preview me aa jayega, phir Tick dabao</Text>
          {selected && <Text style={{ color: C.text, marginTop: 16, fontWeight: '700' }}>Cover select ho gaya ✓ Ab upar Tick dabao</Text>}
          <TouchableOpacity style={styles.removeBtn} onPress={removeCover}><Text style={styles.removeText}>Remove Cover</Text></TouchableOpacity>
        </View>
      )}

      {tab === 'Presets' && (
        <FlatList
          data={PRESETS}
          numColumns={3}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 12, gap: 8, paddingBottom: 20 }}
          columnWrapperStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => setSelected(item.url)} style={[styles.gridItem, selected === item.url && styles.gridSelected]}>
              <Image source={{ uri: item.url }} style={styles.gridImg} />
              {selected === item.url && <View style={styles.tick}><Ionicons name="checkmark" size={14} color="#fff" /></View>}
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  title: { color: C.text, fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center' },
  previewWrap: { paddingHorizontal: 16, marginTop: 8, marginBottom: 20 },
  preview: { width: '100%', height: 150, borderRadius: 16, overflow: 'hidden', backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  previewImg: { width: '100%', height: '100%' },
  previewEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  previewText: { color: C.sub, fontWeight: '700' },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.border, marginHorizontal: 16 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: PURPLE },
  tabText: { color: C.sub, fontSize: 17 },
  tabTextActive: { color: PURPLE, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  bigBtn: { backgroundColor: PURPLE, flexDirection: 'row', gap: 10, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  bigBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  hint: { color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 12, lineHeight: 18 },
  gridItem: { width: ITEM, height: ITEM, borderRadius: 14, overflow: 'hidden', backgroundColor: C.card2, borderWidth: 2, borderColor: 'transparent' },
  gridSelected: { borderColor: PURPLE },
  gridImg: { width: '100%', height: '100%' },
  tick: { position: 'absolute', top: 6, right: 6, backgroundColor: PURPLE, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  removeBtn: { marginTop: 16, backgroundColor: isDark ? '#3A1212' : '#FFE9E9', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 },
  removeText: { color: '#FF5A5A', fontWeight: '700' },
  camTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50 },
  camClose: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  camGuide: { position: 'absolute', top: '32%', alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  camBottom: { position: 'absolute', bottom: 40, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 20 },
  shutterOuter: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(255,255,255,0.6)' },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', borderWidth: 2, borderColor: '#000' },
});