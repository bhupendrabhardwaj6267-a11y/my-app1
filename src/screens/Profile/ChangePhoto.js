import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, FlatList, Alert, Dimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getProfile, updateProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
// ✅ FIX - Photo BACKEND me jayega - file ke liye uploadAvatar, URL ke liye updateProfile (api wala)
import { uploadAvatar, updateProfile as updateProfileBackend } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';
const { width } = Dimensions.get('window');
const ITEM = (width - 48) / 3;

const AVATARS = [
  { id: 'a1', name: 'Arjun', url: 'https://api.dicebear.com/9.x/personas/png?seed=Arjun&backgroundColor=b6e3f4' },
  { id: 'a2', name: 'Aisha', url: 'https://api.dicebear.com/9.x/personas/png?seed=Aisha&backgroundColor=ffd5dc' },
  { id: 'a3', name: 'Rahul', url: 'https://api.dicebear.com/9.x/personas/png?seed=Rahul&backgroundColor=c0aede' },
  { id: 'a4', name: 'Priya', url: 'https://api.dicebear.com/9.x/personas/png?seed=Priya&backgroundColor=d1f4d9' },
  { id: 'a5', name: 'Vikash', url: 'https://api.dicebear.com/9.x/personas/png?seed=Vikash&backgroundColor=ffdfbf' },
  { id: 'a6', name: 'Sneha', url: 'https://api.dicebear.com/9.x/personas/png?seed=Sneha&backgroundColor=ffc9c9' },
  { id: 'a7', name: 'Aman', url: 'https://api.dicebear.com/9.x/personas/png?seed=Aman&backgroundColor=b6e3f4' },
  { id: 'a8', name: 'Neha', url: 'https://api.dicebear.com/9.x/personas/png?seed=Neha&backgroundColor=ffd5dc' },
  { id: 'a9', name: 'Karan', url: 'https://api.dicebear.com/9.x/personas/png?seed=Karan&backgroundColor=d1f4d9' },
];

export default function ChangePhoto({ navigation }) {
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : false);
  const PURPLE = theme?.accent ?? themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const C = { bg: isDark ? '#000000' : '#FFFFFF', card: isDark ? '#1C1C1E' : '#F2F2F7', card2: isDark ? '#2C2C2E' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#888888' : '#5A5A5E', border: isDark ? '#333333' : '#E5E5EA', purple: PURPLE };
  const styles = makeStyles(isDark, PURPLE, C);

  const [tab, setTab] = useState('Gallery');
  const [selected, setSelected] = useState(getProfile().avatar || getProfile().photo || null);
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(false);
  const galleryLoaded = useRef(false);
  const isSaving = useRef(false);

  const [showCamera, setShowCamera] = useState(false);
  const [facing, setFacing] = useState('front');
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const isCapturing = useRef(false);

  // ✅ FIX - Mera handle - backend ko chahiye
  const getHandle = () => {
    try {
      const p = getProfile() || {};
      return String(p.username || p.handle || '').replace(/@/g, '').trim().toLowerCase();
    } catch { return ''; }
  };

  const loadGallery = useCallback(async () => {
    if (galleryLoaded.current) return;
    setLoading(true);
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') { setLoading(false); return; }
      const res = await MediaLibrary.getAssetsAsync({ first: 30, mediaType: 'photo', sortBy: 'creationTime' });
      setGallery(res.assets);
      galleryLoaded.current = true;
    } catch (e) {}
    setLoading(false);
  }, []);

  useEffect(() => { if (tab === 'Gallery') loadGallery(); }, [tab, loadGallery]);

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
      const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.6 });
      if (!result.canceled && result.assets && result.assets[0]?.uri) setSelected(result.assets[0].uri);
    } catch (e) {}
  };

  // ✅ FIX - BACKEND + LOCAL dono me save hoga - pehle jaisa hi kaam karega, bas ab dusri ID ko bhi dikhega
  const savePhoto = async () => {
    if (isSaving.current) return;
    if (!selected) { Alert.alert('Photo Chuno', 'Pehle koi photo select karo'); return; }
    isSaving.current = true;
    try {
      const handle = getHandle();
      if (!handle) { Alert.alert('Save Error', 'Login nahi mila, dobara login karo'); isSaving.current = false; return; }
      let finalPhoto = selected;

      // ✅ FIX 1 - Camera / Gallery se aayi hai to file hai - pehle backend pe UPLOAD karo
      if (selected.startsWith('file') || selected.startsWith('content') || selected.startsWith('blob')) {
        const res = await uploadAvatar(handle, selected);
        if (!res || res.success === false) { Alert.alert('Save Error', 'Photo upload nahi hui, dobara try karo'); isSaving.current = false; return; }
        finalPhoto = res.photo || res.avatar || res.user?.photo || res.user?.avatar || selected;
      } else {
        // ✅ FIX 2 - Avatar wali https wali photo hai - seedha backend me URL save karo
        const res = await updateProfileBackend(handle, { photo: selected, avatar: selected });
        if (res && res.success === false) { Alert.alert('Save Error', res.message || 'Photo save nahi hui'); isSaving.current = false; return; }
        finalPhoto = res?.user?.photo || res?.user?.avatar || selected;
      }

      // ✅ Local bhi update karo - photo + avatar dono, taaki har jagah turant dikhe
      try { await updateProfile({ photo: finalPhoto, avatar: finalPhoto }); } catch (e) {}
    } catch (e) {
      Alert.alert('Save Error', 'Photo save nahi hui, dobara try karo');
    }
    isSaving.current = false;
    navigation.goBack();
  };

  // ✅ FIX - Remove bhi BACKEND se hoga, sirf local se nahi
  const removePhoto = async () => {
    try {
      const handle = getHandle();
      if (handle) { await updateProfileBackend(handle, { photo: null, avatar: null }); }
      try { await updateProfile({ photo: null, avatar: null }); } catch (e) {}
    } catch (e) {}
    setSelected(null);
    setTimeout(() => navigation.goBack(), 150);
  };

  if (showCamera) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <CameraView ref={cameraRef} style={{ flex: 1 }} facing={facing}>
          <View style={styles.camTop}>
            <TouchableOpacity onPress={() => setShowCamera(false)} style={styles.camClose}>
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Profile Photo</Text>
            <TouchableOpacity onPress={() => setFacing(facing === 'front' ? 'back' : 'front')} style={styles.camClose}>
              <Ionicons name="camera-reverse" size={26} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.camBottom}>
            <View style={{ width: 60 }} />
            <TouchableOpacity onPress={takePhoto} style={styles.shutterOuter}>
              <View style={styles.shutterInner} />
            </TouchableOpacity>
            <Text style={{ color: '#fff', fontSize: 11, width: 60, textAlign: 'center' }}>Tap to{'\n'}Capture</Text>
          </View>
          <View style={styles.camCircleHint}>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '700' }}>Face ko circle me rakho</Text>
          </View>
        </CameraView>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}><Ionicons name="arrow-back" size={26} color={C.text} /></TouchableOpacity>
        <Text style={styles.title}>Change Profile Photo</Text>
        <TouchableOpacity onPress={savePhoto} hitSlop={10}><Ionicons name="checkmark" size={28} color={PURPLE} /></TouchableOpacity>
      </View>

      <View style={styles.previewWrap}>
        <View style={styles.previewBorder}>
          {selected ? <Image source={{ uri: selected }} style={styles.previewImg} /> : <View style={styles.previewEmpty} />}
        </View>
        <TouchableOpacity style={styles.camBtn} onPress={openCamera}><Ionicons name="camera" size={18} color="#fff" /></TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        {['Camera', 'Gallery', 'Avatar'].map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'Camera' && (
        <View style={styles.center}>
          <TouchableOpacity style={styles.bigBtn} onPress={openCamera}><Ionicons name="camera-outline" size={28} color="#fff" /><Text style={styles.bigBtnText}>Open Camera</Text></TouchableOpacity>
          <Text style={styles.hint}>Photo lo, tick dabao - ho gaya • Ab restart nahi hoga</Text>
          <TouchableOpacity style={styles.removeBtn} onPress={removePhoto}><Text style={styles.removeText}>Remove Photo</Text></TouchableOpacity>
        </View>
      )}

      {tab === 'Gallery' && (
        <>
          <TouchableOpacity style={styles.pickBtn} onPress={openGalleryPicker}><Text style={styles.pickText}>Gallery se Choose Karo</Text></TouchableOpacity>
          {loading ? <ActivityIndicator color={PURPLE} style={{ marginTop: 20 }} /> : (
            <FlatList
              data={gallery}
              numColumns={3}
              keyExtractor={i => i.id}
              contentContainerStyle={{ padding: 12, gap: 8, paddingBottom: 20 }}
              columnWrapperStyle={{ gap: 8 }}
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => setSelected(item.uri)} style={[styles.gridItem, selected === item.uri && styles.gridSelected]}>
                  <Image source={{ uri: item.uri }} style={styles.gridImg} />
                  {selected === item.uri && <View style={styles.tick}><Ionicons name="checkmark" size={14} color="#fff" /></View>}
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={styles.hint}>Gallery me photo nahi mili. Permission check karo.</Text>}
            />
          )}
        </>
      )}

      {tab === 'Avatar' && (
        <FlatList
          data={AVATARS}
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
  previewWrap: { alignItems: 'center', marginTop: 20, marginBottom: 28, position: 'relative' },
  previewBorder: { width: 140, height: 140, borderRadius: 70, borderWidth: 4, borderColor: PURPLE, overflow: 'hidden', backgroundColor: isDark ? '#E5E5E5' : '#F2F2F7' },
  previewImg: { width: '100%', height: '100%' },
  previewEmpty: { flex: 1, backgroundColor: isDark ? '#E5E5E5' : '#F2F2F7' },
  camBtn: { position: 'absolute', bottom: 4, right: '50%', marginRight: -78, width: 32, height: 32, borderRadius: 16, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.border, marginHorizontal: 16 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: PURPLE },
  tabText: { color: C.sub, fontSize: 17 },
  tabTextActive: { color: PURPLE, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  bigBtn: { backgroundColor: PURPLE, flexDirection: 'row', gap: 10, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  bigBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  hint: { color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 12 },
  pickBtn: { backgroundColor: C.card, margin: 12, padding: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  pickText: { color: C.text, fontWeight: '700' },
  gridItem: { width: ITEM, height: ITEM, borderRadius: 14, overflow: 'hidden', backgroundColor: C.card2, borderWidth: 2, borderColor: 'transparent' },
  gridSelected: { borderColor: PURPLE },
  gridImg: { width: '100%', height: '100%' },
  tick: { position: 'absolute', top: 6, right: 6, backgroundColor: PURPLE, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  removeBtn: { marginTop: 16, backgroundColor: isDark ? '#3A1212' : '#FFE9E9', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 },
  removeText: { color: '#FF5A5A', fontWeight: '700' },
  camTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50 },
  camClose: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  camBottom: { position: 'absolute', bottom: 40, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 20 },
  shutterOuter: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(255,255,255,0.6)' },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', borderWidth: 2, borderColor: '#000' },
  camCircleHint: { position: 'absolute', top: '38%', alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
});