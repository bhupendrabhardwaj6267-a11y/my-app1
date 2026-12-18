import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, FlatList, Image, TextInput, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addPost } from '../../PostStore';
import { useTheme } from '../../context/ThemeContext';
import { createMediaPost } from '../../api';
import { getProfile } from '../../ProfileStore';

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

const getCurrentUser = async () => {
  try {
    const p = getProfile && getProfile();
    if (p && (p.username || p.name || p.fullName)) {
      return { username: p.username, fullName: p.name || p.fullName, name: p.name || p.fullName, photo: p.avatar || null, id: p.id };
    }
  } catch {}
  const keys = ['nexo_user', 'user', 'currentUser', 'loggedUser', 'nexoUser', 'current_user', 'authUser', 'profile', 'nexo_profile'];
  for (const k of keys) {
    try {
      const v = await AsyncStorage.getItem(k);
      if (!v) continue;
      const parsed = JSON.parse(v);
      const u = parsed?.user && typeof parsed.user === 'object' ? parsed.user : parsed;
      if (u && (u.username || u.handle || u.fullName || u.name)) return u;
    } catch {}
  }
  try {
    const oldName = await AsyncStorage.getItem('userName');
    const oldUsername = await AsyncStorage.getItem('userUsername');
    if (oldUsername || oldName) return { username: oldUsername, fullName: oldName, name: oldName };
  } catch {}
  return null;
};

const FILTERS = [
  { id: 'normal', label: 'Normal', overlay: 'transparent' },
  { id: 'bright', label: 'Bright', overlay: 'rgba(255,255,255,0.12)' },
  { id: 'dark', label: 'Dark', overlay: 'rgba(0,0,0,0.25)' },
  { id: 'vintage', label: 'Vintage', overlay: 'rgba(255,180,100,0.18)' },
  { id: 'bw', label: 'B&W', overlay: 'rgba(0,0,0,0.35)' },
  { id: 'warm', label: 'Warm', overlay: 'rgba(255,120,80,0.15)' },
];

export default function MediaPostFlow({ navigation, route }) {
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
    card2: dark ? '#1A1A26' : '#FFFFFF',
    border: dark ? '#23232E' : '#E0E0E8',
    purple: themeC?.purple ?? '#7C3AED',
    purpleLight: themeC?.purple2 ?? themeC?.lightPurple ?? themeC?.purple ?? '#A855F7',
    purpleSoft: dark ? '#1E1B2E' : '#EDE9FE',
    text: dark ? '#FFFFFF' : '#111111',
    sub: dark ? '#9C9CA8' : '#666666',
    sub2: dark ? '#666666' : '#999999',
    inputBg: dark ? '#1A1A26' : '#F1F1F5',
    inputBorder: dark ? '#23232E' : '#E2E2EA',
    iconBg: dark ? '#1A1A26' : '#F1F1F5',
    thumbBg: dark ? '#1A1A26' : '#EDEDF2',
    rowBorder: dark ? '#23232E' : '#EDEDF2',
    red: '#FF3B30',
    green: '#34C759',
    switchOff: dark ? '#3A3A3C' : '#E5E5EA',
    switchOn: themeC?.purple ?? '#7C3AED',
    switchThumb: '#FFFFFF',
  };

  const [step, setStep] = useState('upload');
  const [gallery, setGallery] = useState([]);
  const [selected, setSelected] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [crop, setCrop] = useState('1:1');
  const [brightness, setBrightness] = useState(50);
  const [filter, setFilter] = useState(FILTERS[0]);
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [audience, setAudience] = useState('Everyone');
  const [hideLike, setHideLike] = useState(false);
  const [commentOff, setCommentOff] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedPost, setPublishedPost] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    (async () => {
      const u = await getCurrentUser();
      if (u) setCurrentUser(u);
    })();
  }, []);

  const displayName = currentUser?.fullName || currentUser?.name || currentUser?.username || 'Nexo User';
  const displayUsername = (currentUser?.username || currentUser?.handle || 'nexo.user').replace('@', '');
  const displayInitial = (displayName || 'N').charAt(0).toUpperCase();

  const goBottom = (name) => {
    try {
      if (name === 'Upload') { navigation.navigate('Upload'); return; }
      navigation.navigate(name);
    } catch (e) { Alert.alert('Navigation', name + ' screen App.js me check karo'); }
  };
  // ✅ FIX - Bar ab fix jagah pe - Neeche chipka hua, beech me udega nahi
  const BottomNav = ({ active }) => (
    <View style={[styles.bottomTabs, { borderTopColor: DS.border, backgroundColor: DS.bg }]}>
      <Pressable onPress={() => goBottom('Home')} hitSlop={12} style={styles.bottomIconBtn}>
        <Ionicons name={active === 'Home' ? 'home' : 'home-outline'} size={26} color={active === 'Home' ? DS.purple : DS.sub} />
      </Pressable>
      <Pressable onPress={() => goBottom('Shorts')} hitSlop={12} style={styles.bottomIconBtn}>
        <Ionicons name={active === 'Shorts' ? 'play-circle' : 'play-circle-outline'} size={26} color={active === 'Shorts' ? DS.purple : DS.sub} />
      </Pressable>
      <Pressable onPress={() => goBottom('Upload')} hitSlop={12} style={[styles.tabPlus, { backgroundColor: DS.purple }]}>
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>
      <Pressable onPress={() => goBottom('ChatScreen')} hitSlop={12} style={styles.bottomIconBtn}>
        <Ionicons name={active === 'ChatScreen' ? 'chatbubble' : 'chatbubble-outline'} size={24} color={active === 'ChatScreen' ? DS.purple : DS.sub} />
      </Pressable>
      <Pressable onPress={() => goBottom('Profile')} hitSlop={12} style={styles.bottomIconBtn}>
        <Ionicons name={active === 'Profile' ? 'person' : 'person-outline'} size={24} color={active === 'Profile' ? DS.purple : DS.sub} />
      </Pressable>
    </View>
  );

  const pickMedia = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission Required', 'Gallery ke liye permission chahiye'); return; }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 10,
      quality: 0.9,
    });
    if (!result.canceled) {
      setGallery(result.assets);
      setSelected(result.assets.map(a => a.uri));
      setCurrentIdx(0);
    }
  };
  const toggleSelect = (uri) => {
    setSelected(prev => prev.includes(uri) ? prev.filter(u => u !== uri) : [...prev, uri].slice(0, 10));
  };

  const handlePublish = async () => {
    if (!caption.trim() && !hashtags.trim() && selected.length === 0) {
      Alert.alert('Caption Required', 'Khali post nahi jayega, kuch likho');
      return;
    }
    if (selected.length === 0) {
      Alert.alert('Photo Required', 'Media post ke liye kam se kam 1 photo chahiye');
      return;
    }
    if (isPublishing) return;
    setIsPublishing(true);
    setStep('uploading');
    setProgress(10);
    try {
      let u = await getCurrentUser();
      if (!u) u = currentUser;
      const username = (u?.username || u?.handle || displayUsername || 'nexo.user').replace('@', '');
      const userId = u?.id || u?._id || u?.userId || '';
      const name = u?.fullName || u?.name || u?.username || displayName;

      setProgress(40);
      const backendRes = await createMediaPost({
        images: selected,
        caption, hashtags, location: '', audience,
        filter: filter.label, crop,
        tagged: [], music: 'No Music',
        hideLike, commentOff,
        username, userId, name,
      });

      if (backendRes && backendRes.success === false) throw new Error(backendRes.message || 'Upload failed');

      setProgress(80);
      const backendPost = backendRes?.post || backendRes?.data || backendRes;
      const backendImages = backendPost?.images?.length ? backendPost.images : (backendPost?.image ? [backendPost.image] : selected);
      const finalName = backendPost?.name || name;
      const finalUsername = (backendPost?.username || username).replace('@', '');
      const newPost = {
        id: backendPost?.id || backendPost?._id || `post_${Date.now()}`,
        title: caption.slice(0, 60) || 'My new post on Nexo',
        caption: caption,
        desc: caption || 'My new post on Nexo',
        sub: `Photo • ${backendImages.length} pics`,
        h: 170,
        hashtags: hashtags,
        type: 'media',
        postTo: 'Media',
        image: backendImages[0],
        images: backendImages,
        thumbnail: backendImages[0],
        cover: backendImages[0],
        coverImage: backendImages[0],
        likes: 0,
        liked: false,
        time: 'Now',
        createdAt: Date.now(),
        filter: filter.label,
        crop: crop,
        tagged: [],
        location: '',
        music: 'No Music',
        audience: audience,
        hideLike, commentOff,
        username: finalUsername,
        name: finalName,
        handle: '@' + finalUsername,
        votedOption: null,
        backend: true,
      };
      try { addPost(newPost); } catch (e) { console.log('PostStore error', e); }
      setPublishedPost(newPost);
      setProgress(100);
      setTimeout(() => { setIsPublishing(false); setStep('success'); }, 400);
    } catch (e) {
      setIsPublishing(false);
      setStep('preview');
      Alert.alert('Upload Failed', e?.message || 'Dobara try karo');
    }
  };

  const goToProfile = () => {
    const newPost = publishedPost || {
      id: `post_${Date.now()}`,
      title: caption.slice(0, 60) || 'My new post on Nexo',
      caption: caption,
      desc: caption || 'My new post on Nexo',
      sub: `Photo • ${selected.length || 1} pics`,
      h: 170,
      hashtags: hashtags,
      type: 'media',
      postTo: 'Media',
      image: selected[0],
      images: selected,
      likes: 0,
      liked: false,
      time: 'Now',
      createdAt: Date.now(),
      filter: filter.label,
      crop: crop,
      tagged: [],
      location: '',
      music: 'No Music',
      audience: audience,
      votedOption: null,
      username: displayUsername,
      name: displayName,
    };
    try { navigation.navigate('Profile', { newPost }); } catch (e) { Alert.alert('Published', 'Post Profile me aa jayega'); }
  };

  const Header = ({ title, onBack, onNext, nextLabel }) => (
    <View style={styles.header}>
      <Pressable onPress={onBack} hitSlop={12} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={DS.text} /></Pressable>
      <Text style={[styles.headerTitle, { color: DS.text }]} numberOfLines={1}>{title}</Text>
      {onNext ? <Pressable onPress={onNext} style={[styles.nextBtn, { backgroundColor: DS.purple }]}><Text style={styles.nextText}>{nextLabel || 'Next'}</Text></Pressable> : <View style={styles.headerSpacer} />}
    </View>
  );

  // ✅ FIX - Pick wale FIRST page se Bottom Icon hata diya - Is screen me iski jarurat nahi
  if (step === 'upload') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="New Post" onBack={() => navigation.goBack()} onNext={selected.length > 0 ? () => setStep('adjust') : null} nextLabel={selected.length > 0 ? `Next (${selected.length})` : null} />
        <View style={[styles.infoCard, { backgroundColor: DS.card, borderColor: DS.border }]}>
          <View style={[styles.iconBox, { backgroundColor: DS.purple }]}><Ionicons name="images" size={20} color="#fff" /></View>
          <View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: DS.text, fontWeight: '800', fontSize: 15 }}>Media Post</Text><Text style={{ color: DS.sub, fontSize: 12 }}>Photo • 10 tak select karo</Text></View>
          <Pressable onPress={pickMedia} style={[styles.pickBtn, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Pick</Text></Pressable>
        </View>
        {gallery.length === 0 ? (
          <Pressable onPress={pickMedia} style={[styles.emptyCard, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={[styles.bigIconCircle, { backgroundColor: DS.purpleSoft }]}><Ionicons name="images-outline" size={48} color={DS.purple} /></View>
            <Text style={[styles.bigTitle, { color: DS.text }]}>Tap To Open Gallery</Text>
            <Text style={[styles.bigSub, { color: DS.sub }]}>Media me 10 tak select • Dobara dabao toh hat jayega</Text>
          </Pressable>
        ) : (
          <FlatList data={gallery} numColumns={3} keyExtractor={(i, idx) => idx.toString()} style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 6, padding: 16, paddingBottom: 24 }} columnWrapperStyle={{ gap: 6 }} ListFooterComponent={<View style={{ height: 20 }} />} renderItem={({ item }) => {
            const isSel = selected.includes(item.uri);
            const order = selected.indexOf(item.uri) + 1;
            return (
              <Pressable onPress={() => toggleSelect(item.uri)} style={[styles.gridBox, { backgroundColor: DS.thumbBg, borderWidth: isSel ? 2 : 0, borderColor: DS.purple }]}>
                <Image source={{ uri: item.uri }} style={styles.gridImg} />
                {isSel ? <View style={[styles.badge, { backgroundColor: DS.purple }]}><Text style={styles.badgeText}>{order}</Text></View> : <View style={styles.dot} />}
              </Pressable>
            );
          }} />
        )}
        <View style={[styles.bottomCountBar, { backgroundColor: DS.bg }]}><Text style={{ color: DS.sub, textAlign: 'center', fontSize: 12 }}>{selected.length}/10 selected</Text></View>
        {/* ✅ Yaha BottomNav NAHI hai - Pick wale page se hata diya */}
      </SafeAreaView>
    );
  }

  if (step === 'adjust') {
    const curImg = selected[currentIdx];
    const aspect = crop === '1:1' ? 1 : crop === '4:5' ? 0.8 : 16 / 9;
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Adjust Photo" onBack={() => setStep('upload')} onNext={() => setStep('filter')} />
        {/* ✅ FIX - ScrollView ko flex:1 diya, taaki Bottom Bar neeche chipke, beech me ude nahi */}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, alignItems: 'center' }]}>
            <Image source={{ uri: curImg }} style={{ width: '100%', aspectRatio: aspect, borderRadius: 12, backgroundColor: DS.card2, opacity: 0.5 + brightness / 100 }} resizeMode="cover" />
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8 }}>{currentIdx + 1} / {selected.length} • {crop} • Brightness {brightness}%</Text>
          </View>
          {selected.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 12, paddingRight: 12 }}>
              {selected.map((u, i) => <Pressable key={u} onPress={() => setCurrentIdx(i)} style={{ borderWidth: currentIdx === i ? 2 : 0, borderColor: DS.purple, borderRadius: 10, overflow: 'hidden' }}><Image source={{ uri: u }} style={{ width: 60, height: 60 }} /></Pressable>)}
            </ScrollView>
          ) : null}
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}><Ionicons name="crop-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { color: DS.text, marginBottom: 0 }]}>Crop Ratio</Text></View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {['1:1', '4:5', '16:9'].map(c => <Pressable key={c} onPress={() => setCrop(c)} style={[styles.chip, { backgroundColor: crop === c ? DS.purple : DS.card2, borderColor: crop === c ? DS.purple : DS.border }]}><Text style={{ color: crop === c ? '#fff' : DS.text, fontWeight: '700' }}>{c}</Text></Pressable>)}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, marginBottom: 10 }}><Ionicons name="sunny-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { color: DS.text, marginBottom: 0 }]}>Brightness</Text></View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {[20, 50, 80].map(b => <Pressable key={b} onPress={() => setBrightness(b)} style={[styles.chip, { backgroundColor: brightness === b ? DS.purple : DS.card2, borderColor: brightness === b ? DS.purple : DS.border }]}><Text style={{ color: brightness === b ? '#fff' : DS.text, fontWeight: '700' }}>{b}%</Text></Pressable>)}
            </View>
          </View>
          <View style={{ height: 20 }} />
        </ScrollView>
        <BottomNav active="Upload" />
      </SafeAreaView>
    );
  }

  if (step === 'filter') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Choose Filter" onBack={() => setStep('adjust')} onNext={() => setStep('caption')} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, alignItems: 'center' }]}>
            <View style={{ position: 'relative', width: '100%' }}>
              <Image source={{ uri: selected[currentIdx] }} style={{ width: '100%', height: 340, borderRadius: 12, backgroundColor: DS.card2 }} resizeMode="cover" />
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: filter.overlay, borderRadius: 12 }} />
            </View>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8 }}>Filter: {filter.label}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginTop: 12, paddingRight: 12, paddingBottom: 4 }}>
            {FILTERS.map(f => (
              <Pressable key={f.id} onPress={() => setFilter(f)} style={{ alignItems: 'center', gap: 6 }}>
                <View style={{ width: 72, height: 72, borderRadius: 36, overflow: 'hidden', borderWidth: filter.id === f.id ? 3 : 1, borderColor: filter.id === f.id ? DS.purple : DS.border }}>
                  <Image source={{ uri: selected[0] }} style={{ width: '100%', height: '100%' }} />
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: f.overlay }} />
                </View>
                <Text style={{ color: filter.id === f.id ? DS.text : DS.sub, fontSize: 12, fontWeight: '700' }}>{f.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={{ height: 20 }} />
        </ScrollView>
        <BottomNav active="Upload" />
      </SafeAreaView>
    );
  }

  if (step === 'caption') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Caption" onBack={() => setStep('filter')} onNext={() => setStep('preview')} nextLabel="Preview" />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Image source={{ uri: selected[0] }} style={{ width: 56, height: 56, borderRadius: 10 }} />
              <View style={{ flex: 1 }}>
                <TextInput placeholder="Write a caption... Sunset are proof..." placeholderTextColor={DS.sub} style={[styles.captionInput, { color: DS.text }]} multiline value={caption} onChangeText={setCaption} />
              </View>
            </View>
            <TextInput placeholder="#hashtag likho - #travel #sunset" placeholderTextColor={DS.sub} style={[styles.input, { backgroundColor: DS.inputBg, borderColor: DS.inputBorder, color: DS.text, marginTop: 12 }]} value={hashtags} onChangeText={setHashtags} />
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 6, textAlign: 'right' }}>{caption.length} / 2200</Text>
          </View>

          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}><Ionicons name="eye-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { color: DS.text, marginBottom: 0 }]}>Who Can See?</Text></View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {['Everyone', 'Followers', 'Only Me'].map(a => <Pressable key={a} onPress={() => setAudience(a)} style={[styles.chip, { backgroundColor: audience === a ? DS.purple : DS.card2, borderColor: audience === a ? DS.purple : DS.border }]}><Text style={{ color: audience === a ? '#fff' : DS.text, fontWeight: '700', fontSize: 12 }}>{a}</Text></Pressable>)}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              <Pressable onPress={() => setHideLike(!hideLike)} style={[styles.chip, { backgroundColor: hideLike ? DS.purple : DS.card2, borderColor: hideLike ? DS.purple : DS.border, flexDirection: 'row', alignItems: 'center', gap: 6 }]}>{hideLike ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}<Text style={{ color: hideLike ? '#fff' : DS.text, fontSize: 12, fontWeight: '700' }}>Hide Likes</Text></Pressable>
              <Pressable onPress={() => setCommentOff(!commentOff)} style={[styles.chip, { backgroundColor: commentOff ? DS.purple : DS.card2, borderColor: commentOff ? DS.purple : DS.border, flexDirection: 'row', alignItems: 'center', gap: 6 }]}>{commentOff ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}<Text style={{ color: commentOff ? '#fff' : DS.text, fontSize: 12, fontWeight: '700' }}>Comments Off</Text></Pressable>
            </View>
          </View>
          <View style={{ height: 20 }} />
        </ScrollView>
        <BottomNav active="Upload" />
      </SafeAreaView>
    );
  }

  if (step === 'preview') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Preview" onBack={() => setStep('caption')} onNext={isPublishing ? null : handlePublish} nextLabel={isPublishing ? 'Publishing...' : 'Publish'} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 8 }}><Ionicons name="eye-outline" size={14} color={DS.sub} /><Text style={{ color: DS.sub, fontSize: 12 }}>Aise dikhega Profile me</Text></View>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.avatar, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{displayInitial}</Text></View>
              <View style={{ flex: 1 }}><Text style={{ color: DS.text, fontWeight: '800' }}>{displayName}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{audience}</Text></View>
              <View style={[styles.typeBadge, { backgroundColor: DS.purple, flexDirection: 'row', alignItems: 'center', gap: 4 }]}><Ionicons name="image" size={12} color="#fff" /><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>IMAGE</Text></View>
            </View>
            <Text style={{ color: DS.text, fontSize: 15, marginTop: 12, lineHeight: 22 }}>{caption || 'Sunset are proof that endings can be beautiful too.'}</Text>
            {hashtags ? <Text style={{ color: DS.purple, fontSize: 14, marginTop: 6 }}>{hashtags}</Text> : null}
            <View style={{ position: 'relative', marginTop: 12 }}>
              <Image source={{ uri: selected[0] }} style={{ width: '100%', height: 340, borderRadius: 16, backgroundColor: DS.card2 }} resizeMode="cover" />
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: filter.overlay, borderRadius: 16 }} />
              <View style={{ position: 'absolute', bottom: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{filter.label} • {crop} • {selected.length} photo</Text></View>
            </View>
            <View style={{ flexDirection: 'row', gap: 18, marginTop: 12, flexWrap: 'wrap' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="heart-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>{hideLike ? 'Likes Hidden' : '0'}</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="chatbubble-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>{commentOff ? 'Off' : '0'}</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="share-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>Share</Text></View>
              <Ionicons name="bookmark-outline" size={18} color={DS.text} style={{ marginLeft: 'auto' }} />
            </View>
          </View>
          <Pressable onPress={handlePublish} disabled={isPublishing} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8, opacity: isPublishing ? 0.6 : 1 }]}><Text style={styles.bigBtnText}>{isPublishing ? 'Publishing...' : 'Publish Now'}</Text><Ionicons name="rocket-outline" size={18} color="#fff" /></Pressable>
          <Pressable onPress={() => setStep('caption')} style={[styles.bigBtn, { backgroundColor: DS.card2, marginTop: 10, flexDirection: 'row', gap: 8 }]}><Ionicons name="create-outline" size={18} color={DS.text} /><Text style={[styles.bigBtnText, { color: DS.text }]}>Edit Caption</Text></Pressable>
          <View style={{ height: 20 }} />
        </ScrollView>
        <BottomNav active="Upload" />
      </SafeAreaView>
    );
  }

  if (step === 'uploading') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg, alignItems: 'center', justifyContent: 'center', padding: 20 }]}>
        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, width: '100%', alignItems: 'center', paddingVertical: 32 }]}>
          <Image source={{ uri: selected[0] }} style={{ width: 120, height: 120, borderRadius: 16 }} />
          <Text style={[styles.bigTitle, { color: DS.text }]}>Uploading... {progress}%</Text>
          <View style={{ width: '100%', height: 8, backgroundColor: DS.card2, borderRadius: 4, marginTop: 16, overflow: 'hidden' }}>
            <View style={{ width: `${progress}%`, height: '100%', backgroundColor: DS.purple }} />
          </View>
          <Text style={{ color: DS.sub, fontSize: 13, marginTop: 10 }}>Please wait, tera post upload ho raha hai...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (step === 'success') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, width: '100%', alignItems: 'center', paddingVertical: 28 }]}>
            <View style={[styles.bigIconCircle, { backgroundColor: dark ? '#0F2A1A' : '#DFF5E5' }]}><Ionicons name="checkmark-circle" size={56} color={DS.green} /></View>
            <Text style={[styles.bigTitle, { color: DS.text }]}>Post Published</Text>
            <Text style={[styles.bigSub, { color: DS.sub }]}>Tera post ab sabko dikhega.{'\n'}Profile me check kar.</Text>
            <Image source={{ uri: selected[0] }} style={{ width: 120, height: 120, borderRadius: 16, marginTop: 16 }} />
          </View>
          <Pressable onPress={goToProfile} style={[styles.bigBtn, { backgroundColor: DS.purple, width: '100%', marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>View in Profile</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
          <Pressable onPress={() => { setStep('upload'); setGallery([]); setSelected([]); setCaption(''); setHashtags(''); setPublishedPost(null); setProgress(0); }} style={[styles.bigBtn, { backgroundColor: DS.card2, width: '100%', marginTop: 10, flexDirection: 'row', gap: 8 }]}><Ionicons name="add-circle-outline" size={18} color={DS.text} /><Text style={[styles.bigBtnText, { color: DS.text }]}>Create Another Post</Text></Pressable>
        </View>
        <BottomNav active="Profile" />
      </SafeAreaView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center' },
  headerSpacer: { width: 72 },
  nextBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, minWidth: 72, alignItems: 'center' },
  nextText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  infoCard: { marginHorizontal: 16, borderRadius: 16, padding: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pickBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  emptyCard: { margin: 16, borderRadius: 16, borderWidth: 1, alignItems: 'center', paddingVertical: 40, paddingHorizontal: 16 },
  bigIconCircle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 18, fontWeight: '800', marginTop: 14, textAlign: 'center' },
  bigSub: { fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 18, paddingHorizontal: 12 },
  gridBox: { flex: 1, aspectRatio: 1, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  gridImg: { width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  dot: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#fff', backgroundColor: 'rgba(0,0,0,0.4)' },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  captionInput: { fontSize: 15, minHeight: 50, textAlignVertical: 'top' },
  rowBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  divider: { height: 0.5 },
  peopleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  bigBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 30, maxHeight: '70%' },
  bottomCountBar: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 20 },
  // ✅ FIX - Bottom Bar ab fix jagah pe - Neeche chipka, upar udega nahi, Back button se 20px upar
  bottomTabs: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 12, paddingBottom: 24, borderTopWidth: 1 },
  bottomIconBtn: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
  tabPlus: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});