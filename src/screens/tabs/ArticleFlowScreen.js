// File Name: ArticleFlow.js
// Path: src/screens/tabs/ArticleFlow.js
// Kaam: Article - Cover + Title + Kahani -> CLOUDINARY -> BACKEND -> Profile + Home DONO me dikhega!
// FIX: Cloudinary Connect - Cover pehle Cloudinary pe jayega, fir uska https link backend ko jayega

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Image, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addPost } from '../../PostStore';
import { useTheme } from '../../context/ThemeContext';
import { createArticlePost, getUser } from '../../api';

const CATEGORIES = ['Technology', 'Travel', 'Motivation', 'Love', 'Life', 'Coding', 'Business', 'Food'];
const STEPS = ['Cover', 'Write', 'Preview', 'Done'];
const MAX_COVER_MB = 5;
const MAX_POST_MB = 10;
const MAX_CONTENT = 3000;
const PREVIEW_LIMIT = 180;

// ✅ CLOUDINARY - Yaha apna Cloud Name + Preset daalo
const CLOUDINARY_CLOUD_NAME = 'h2yoovkw';
const CLOUDINARY_UPLOAD_PRESET = 'nexo_shorts'; // Agar tera preset alag hai to yaha badal dena

const unwrapUser = (u) => {
  if (!u || typeof u !== 'object') return null;
  if (u.user && typeof u.user === 'object') return unwrapUser(u.user);
  if (u.data && typeof u.data === 'object' && (u.data.username || u.data.fullName)) return unwrapUser(u.data);
  if (u.profile && typeof u.profile === 'object') return unwrapUser(u.profile);
  return u;
};

const pickRealName = (u) => {
  if (!u) return '';
  const n = u.fullName || u.name || u.displayName || '';
  if (n && n !== 'Nexo User' && n !== 'User') return String(n);
  return '';
};

const getCurrentUser = async (routeParams) => {
  if (routeParams) {
    const r = unwrapUser(routeParams) || routeParams;
    const rn = pickRealName(r);
    const ru = r.username || r.handle || routeParams.username || '';
    if (rn || ru) return { fullName: rn, name: rn, username: String(ru).replace('@', ''), handle: ru };
  }
  let fallbackUser = null;
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    for (const k of allKeys) {
      try {
        const v = await AsyncStorage.getItem(k);
        if (!v) continue;
        const u = unwrapUser(JSON.parse(v));
        if (!u) continue;
        const rn = pickRealName(u);
        if (rn) return u;
        if (!fallbackUser && (u.username || u.handle)) fallbackUser = u;
      } catch {}
    }
    if (fallbackUser) {
      try {
        const uname = String(fallbackUser.username || fallbackUser.handle || '').replace('@', '');
        if (uname && uname !== 'nexo.user') {
          const backendUser = await getUser(uname);
          if (backendUser) {
            const bn = pickRealName(backendUser);
            if (bn) return { ...fallbackUser, ...backendUser, fullName: bn, name: bn };
          }
        }
      } catch {}
      return fallbackUser;
    }
  } catch {}
  const keys = ['nexo_user', 'user', 'currentUser', 'loggedUser', 'nexoUser', 'current_user', 'authUser', 'profile'];
  for (const k of keys) {
    try {
      const v = await AsyncStorage.getItem(k);
      if (v) {
        const u = unwrapUser(JSON.parse(v));
        if (u && (u.username || u.fullName || u.name)) return u;
      }
    } catch {}
  }
  return null;
};

const firstImage = (p) => {
  if (!p) return null;
  if (typeof p.images === 'string' && p.images) return p.images;
  if (Array.isArray(p.images) && p.images[0]) return p.images[0];
  return p.coverImage || p.cover || p.image || p.thumbnail || p.thumbnailUrl || null;
};

// ✅ FIXED - XHR wala upload - FileSystem wala hata diya, isi me problem tha
const uploadCoverToCloudinary = async (localUri) => {
  if (!localUri) return null;
  if (String(localUri).startsWith('http')) return localUri;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`);
    xhr.onload = () => {
      try {
        const j = JSON.parse(xhr.responseText || '{}');
        if (j.secure_url) resolve(j.secure_url);
        else reject(new Error(j?.error?.message || 'Cloudinary upload fail hua'));
      } catch (e) { reject(e); }
    };
    xhr.onerror = () => reject(new Error('Network fail - Internet check karo'));
    const form = new FormData();
    form.append('file', {
      uri: localUri,
      type: 'image/jpeg',
      name: `article_cover_${Date.now()}.jpg`,
    });
    form.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    form.append('folder', 'nexo/articles');
    xhr.send(form);
  });
};

export default function ArticleFlow({ navigation, route }) {
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#7C3AED';
  const ACCENT2 = theme.accent2 || '#A78BFA';
  const DS = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    card2: isDark ? '#1A1A26' : '#E9E9EB',
    border: isDark ? '#23232E' : '#E5E5EA',
    purple: ACCENT,
    purple2: ACCENT2,
    purpleSoft: isDark ? '#1E1B2E' : ACCENT + '1A',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#8A8A8A',
    contentText: isDark ? '#DDDDDD' : '#333333',
    green: '#34C759',
    red: '#FF3B30',
  };

  const [step, setStep] = useState(0);
  const [cover, setCover] = useState(null);
  const [coverMB, setCoverMB] = useState(0);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Technology');
  const [progress, setProgress] = useState(0);
  const [isPublishing, setIsPublishing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [publishedPost, setPublishedPost] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    (async () => {
      const u = await getCurrentUser(route?.params);
      if (u) setCurrentUser(u);
    })();
  }, [route?.params]);

  const rawName = pickRealName(currentUser);
  const displayName = rawName || currentUser?.username || route?.params?.name || 'Nexo User';
  const displayUsername = (currentUser?.username || currentUser?.handle || route?.params?.username || 'nexo.user').replace('@', '');
  const displayInitial = (displayName || 'N').charAt(0).toUpperCase();

  const goBottom = (name) => {
    try {
      if (name === 'Upload') { navigation.navigate('Upload'); return; }
      navigation.navigate(name);
    } catch (e) { Alert.alert('Navigation', name + ' screen App.js me check karo'); }
  };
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

  const getStepIndex = () => step;
  const bytesToMB = (bytes) => (bytes / (1024 * 1024)).toFixed(2);
  const getPostMB = () => {
    const textBytes = (title.length + subtitle.length + content.length) * 1;
    const totalBytes = (coverMB * 1024 * 1024) + textBytes;
    return (totalBytes / (1024 * 1024)).toFixed(2);
  };

  const getPreviewText = () => {
    if (expanded) return content;
    if (content.length <= PREVIEW_LIMIT) return content;
    return content.slice(0, PREVIEW_LIMIT) + '...';
  };
  const getRemainingChars = () => content.length - PREVIEW_LIMIT;

  const pickCover = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission Required', 'Gallery ke liye permission chahiye'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: true,
      aspect: [16, 9],
    });
    if (!result.canceled) {
      const asset = result.assets[0];
      const sizeMB = asset.fileSize ? parseFloat(bytesToMB(asset.fileSize)) : 0;
      if (asset.fileSize && sizeMB > MAX_COVER_MB) {
        Alert.alert('Image Bahut Badi Hai', `Ye image ${sizeMB} MB ki hai.\nSirf ${MAX_COVER_MB} MB tak ki image allowed hai.\n\nChhoti image select karo ya crop karke dobara try karo.`, [{ text: 'OK' }]);
        return;
      }
      setCover(asset.uri);
      setCoverMB(sizeMB || 0);
    }
  };

  const handleNext = () => {
    if (step === 0) { if (!cover) { Alert.alert('Cover Required', 'Article ke liye ek cover image select karo'); return; } setStep(1); return; }
    if (step === 1) {
      if (!title.trim()) { Alert.alert('Title Required', 'Article ka title likho'); return; }
      if (!content.trim() || content.length < 50) { Alert.alert('Story Too Short', 'Thodi lambi kahani likho, kam se kam 50 characters'); return; }
      if (content.length > MAX_CONTENT) { Alert.alert('Story Too Long', `Max ${MAX_CONTENT} characters allowed hai`); return; }
      if (parseFloat(getPostMB()) > MAX_POST_MB) {
        Alert.alert('Post Bahut Bada Hai', `Ye post ${getPostMB()} MB ka ho gaya.\nMax ${MAX_POST_MB} MB allowed hai.\n\nCover chhota karo ya kahani thodi chhoti karo.`);
        return;
      }
      setExpanded(false);
      setStep(2); return;
    }
  };

  const handlePublish = async () => {
    if (isPublishing) return;
    if (!title.trim()) { Alert.alert('Title Required', 'Article ka title likho'); return; }
    if (!content.trim() || content.length < 50) { Alert.alert('Story Too Short', 'Thodi lambi kahani likho'); return; }
    if (parseFloat(getPostMB()) > MAX_POST_MB) {
      Alert.alert('Post Bahut Bada Hai', `Ye post ${getPostMB()} MB ka hai, max ${MAX_POST_MB} MB allowed hai.`);
      return;
    }
    setIsPublishing(true);
    setProgress(10);
    try {
      let u = currentUser;
      if (!u) u = await getCurrentUser(route?.params);
      const username = (u?.username || u?.handle || displayUsername || 'nexo.user').replace('@', '');
      const userId = u?.id || u?._id || u?.userId || '';
      const name = pickRealName(u) || username || displayName;

      setProgress(25);

      // ✅ STEP 1 - PEHLE Cover Cloudinary pe upload karo
      let cloudCover = cover;
      try {
        cloudCover = await uploadCoverToCloudinary(cover);
      } catch (e) {
        console.log('Cloudinary cover FAIL:', e?.message);
        setIsPublishing(false);
        setProgress(0);
        Alert.alert('Cover Upload Fail', e?.message || 'Cover Cloudinary pe nahi gaya.\n\nPreset ka naam check karo - nexo_upload hai ya kuch aur?');
        return;
      }

      setProgress(50);

      // ✅ STEP 2 - Ab Cloudinary wala https link backend ko bhejo, file:// nahi
      let backendPost = null;
      try {
        backendPost = await createArticlePost({
          title, subtitle, content, category,
          cover: cloudCover, coverImage: cloudCover, image: cloudCover, images: [cloudCover],
          username, userId, name,
          sizeMB: parseFloat(getPostMB()),
          coverSizeMB: coverMB,
        });
      } catch (e) {
        console.log('Backend article FAIL:', e?.message);
        setIsPublishing(false);
        setProgress(0);
        Alert.alert('Upload Failed', e?.message || 'Backend se connect nahi hua.\n\nBackend restart kiya? node index.js chal raha hai na?');
        return;
      }

      if (!backendPost || (!backendPost.id && !backendPost._id && !backendPost.post)) {
        console.log('Backend ne post nahi diya:', backendPost);
        setIsPublishing(false);
        setProgress(0);
        Alert.alert('Upload Failed', 'Backend ne post save nahi kiya.\nBackend ka console check karo.');
        return;
      }

      const realPost = backendPost.post || backendPost.data || backendPost;

      setProgress(80);

      const words = content.split(' ').filter(w => w).length;
      const mins = Math.max(1, Math.ceil(words / 150));
      const finalCover = firstImage(realPost) || cloudCover;
      const finalName = pickRealName(realPost) || name;
      const finalUsername = (realPost?.username || username).replace('@', '');

      const newPost = {
        id: realPost?.id || realPost?._id || `article_${Date.now()}`,
        type: 'article',
        title: title,
        caption: subtitle || title,
        desc: content,
        sub: `${category} • ${mins} min read • ${getPostMB()} MB`,
        h: 220,
        image: finalCover,
        images: [finalCover],
        cover: finalCover,
        coverImage: finalCover,
        thumbnail: finalCover,
        thumbnailUrl: finalCover,
        likes: 0, liked: false, time: 'Now',
        category, readTime: `${mins} min read`,
        content: content,
        subtitle: subtitle,
        votedOption: null,
        sizeMB: parseFloat(getPostMB()),
        coverSizeMB: coverMB,
        username: finalUsername, name: finalName, userId,
        handle: '@' + finalUsername,
        backend: true,
      };

      try { addPost(newPost); } catch (e) { console.log('PostStore error', e); }
      setPublishedPost(newPost);
      setProgress(100);
      setTimeout(() => { setIsPublishing(false); setStep(3); }, 400);
    } catch (e) {
      setIsPublishing(false);
      setProgress(0);
      Alert.alert('Upload Failed', e?.message || 'Backend se connect nahi hua, dobara try karo');
    }
  };

  const goToProfile = () => {
    try { navigation.navigate('Profile'); } catch (e) { navigation.goBack(); }
  };

  const ProgressBar = () => (
    <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {STEPS.map((s, i) => (<View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= getStepIndex() ? DS.purple : DS.card2 }} />))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        {STEPS.map((s, i) => (<Text key={s} style={{ color: i === getStepIndex() ? DS.text : DS.sub, fontSize: 11, fontWeight: i === getStepIndex() ? '800' : '500' }}>{i + 1}. {s}</Text>))}
      </View>
    </View>
  );

  const Header = ({ title, onBack, onNext, nextLabel }) => (
    <View style={styles.header}>
      <Pressable onPress={onBack} hitSlop={12} style={styles.backBtn}><Ionicons name={step === 0 ? 'close' : 'arrow-back'} size={24} color={DS.text} /></Pressable>
      <Text style={[styles.headerTitle, { color: DS.text }]} numberOfLines={1}>{title}</Text>
      {onNext ? <Pressable onPress={onNext} disabled={isPublishing} style={[styles.nextBtn, { backgroundColor: DS.purple, opacity: isPublishing ? 0.6 : 1 }]}><Text style={styles.nextText}>{nextLabel || 'Next'}</Text></Pressable> : <View style={styles.headerSpacer} />}
    </View>
  );

  if (step === 3) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, width: '100%', alignItems: 'center', paddingVertical: 30 }]}>
            <View style={[styles.bigIcon, { backgroundColor: isDark ? '#0F2A1A' : '#E6F7EA' }]}><Ionicons name="checkmark-circle" size={56} color={DS.green} /></View>
            <Text style={[styles.bigTitle, { color: DS.text }]}>Article Published</Text>
            <Text style={[styles.bigSub, { color: DS.sub }]}>Tera Article ab sabko dikhega.{'\n'}Profile + Home dono me check kar.</Text>
            {cover ? <Image source={{ uri: cover }} style={{ width: 160, height: 100, borderRadius: 14, marginTop: 16 }} /> : null}
            <Text style={{ color: DS.text, fontWeight: '800', marginTop: 12, textAlign: 'center' }} numberOfLines={2}>{title}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <View style={[styles.miniPill, { backgroundColor: DS.purpleSoft, flexDirection: 'row', alignItems: 'center', gap: 6 }]}><Ionicons name="pricetag" size={13} color={DS.purple2} /><Text style={{ color: DS.text, fontSize: 12, fontWeight: '700' }}>{category}</Text></View>
              <View style={[styles.miniPill, { backgroundColor: DS.purpleSoft, flexDirection: 'row', alignItems: 'center', gap: 6 }]}><Ionicons name="time-outline" size={13} color={DS.purple2} /><Text style={{ color: DS.text, fontSize: 12, fontWeight: '700' }}>{Math.max(1, Math.ceil(content.split(' ').filter(w => w).length / 150))} min read</Text></View>
              <View style={[styles.miniPill, { backgroundColor: DS.purpleSoft, flexDirection: 'row', alignItems: 'center', gap: 6 }]}><Ionicons name="cloud-upload-outline" size={13} color={DS.purple2} /><Text style={{ color: DS.text, fontSize: 12, fontWeight: '700' }}>{getPostMB()} MB</Text></View>
            </View>
          </View>
          <Pressable onPress={goToProfile} style={[styles.bigBtn, { backgroundColor: DS.purple, width: '100%', marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>View in Profile</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
          <Pressable onPress={() => { setStep(0); setCover(null); setCoverMB(0); setTitle(''); setSubtitle(''); setContent(''); setExpanded(false); setProgress(0); setPublishedPost(null); }} style={[styles.bigBtn, { backgroundColor: DS.card2, width: '100%', marginTop: 10, flexDirection: 'row', gap: 8 }]}><Ionicons name="create-outline" size={18} color="#fff" /><Text style={styles.bigBtnText}>Write Another Article</Text></Pressable>
        </View>
        <BottomNav active="Profile" />
      </SafeAreaView>
    );
  }

  if (step === 2) {
    const words = content.split(' ').filter(w => w).length;
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Preview" onBack={() => setStep(1)} onNext={isPublishing ? null : handlePublish} nextLabel={isPublishing ? 'Publishing...' : 'Publish'} />
        <ProgressBar />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 10 }}>
            <Ionicons name="eye-outline" size={14} color={DS.sub} />
            <Text style={{ color: DS.sub, fontSize: 12 }}>Aise dikhega Profile + Home me • {getPostMB()} MB</Text>
          </View>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.avatar, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{displayInitial}</Text></View>
              <View style={{ flex: 1 }}><Text style={{ color: DS.text, fontWeight: '800' }}>{displayName}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{category} • {Math.max(1, Math.ceil(words / 150))} min read • {getPostMB()} MB</Text></View>
              <View style={[styles.typeBadge, { backgroundColor: DS.green, flexDirection: 'row', alignItems: 'center', gap: 4 }]}><Ionicons name="document-text" size={12} color="#fff" /><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>ARTICLE</Text></View>
            </View>
            {cover ? <Image source={{ uri: cover }} style={{ width: '100%', height: 200, borderRadius: 14, marginTop: 12, backgroundColor: DS.card2 }} resizeMode="cover" /> : null}
            <Text style={{ color: DS.text, fontSize: 20, fontWeight: '800', marginTop: 12, lineHeight: 26 }}>{title}</Text>
            {subtitle ? <Text style={{ color: DS.purple2, fontSize: 14, fontWeight: '600', marginTop: 6, lineHeight: 20 }}>{subtitle}</Text> : null}
            <View style={{ height: 1, backgroundColor: DS.border, marginVertical: 12 }} />
            <Text style={{ color: DS.contentText, fontSize: 14, lineHeight: 22 }}>{getPreviewText()}</Text>
            {content.length > PREVIEW_LIMIT ? (
              <Pressable onPress={() => setExpanded(!expanded)} style={{ marginTop: 6 }}>
                <Text style={{ color: DS.purple, fontWeight: '800', fontSize: 14 }}>
                  {expanded ? 'See Less ▲' : `See More... (${getRemainingChars()} chars)`}
                </Text>
              </Pressable>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 18, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: DS.border, flexWrap: 'wrap' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="heart-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>0</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="chatbubble-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>0</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="share-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>Share</Text></View>
              <Ionicons name="bookmark-outline" size={18} color={DS.text} style={{ marginLeft: 'auto' }} />
            </View>
          </View>
          {progress > 0 ? <View style={{ marginTop: 16 }}><Text style={{ color: DS.text, textAlign: 'center', fontWeight: '700' }}>{isPublishing ? 'Uploading...' : 'Publishing...'} {progress}% • {getPostMB()} MB</Text><View style={{ height: 8, backgroundColor: DS.card2, borderRadius: 4, marginTop: 8, overflow: 'hidden' }}><View style={{ width: `${progress}%`, height: '100%', backgroundColor: DS.purple }} /></View></View> : null}
          <Pressable onPress={handlePublish} disabled={isPublishing} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8, opacity: isPublishing ? 0.6 : 1 }]}><Text style={styles.bigBtnText}>{isPublishing ? 'Publishing...' : 'Publish Article'}</Text><Ionicons name="rocket-outline" size={18} color="#fff" /></Pressable>
          <View style={{ height: 20 }} />
        </ScrollView>
        <BottomNav active="Upload" />
      </SafeAreaView>
    );
  }

  if (step === 1) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Write Article" onBack={() => setStep(0)} onNext={handleNext} nextLabel="Preview" />
        <ProgressBar />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}><Ionicons name="pricetag-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Category</Text></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 12 }}>
              {CATEGORIES.map(c => (
                <Pressable key={c} onPress={() => setCategory(c)} style={[styles.chip, { backgroundColor: category === c ? DS.purple : DS.card2, borderColor: category === c ? DS.purple : DS.border }]}>
                  <Text style={{ color: category === c ? '#fff' : DS.text, fontWeight: '700', fontSize: 12 }}>{c}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, marginBottom: 12 }}><Ionicons name="text-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Title</Text></View>
            <TextInput placeholder="Maine Nexo Kaise Banaya? Poori Kahani..." placeholderTextColor={DS.sub} style={[styles.input, { backgroundColor: DS.card2, borderColor: DS.border, color: DS.text }]} value={title} onChangeText={setTitle} maxLength={100} />
            <Text style={{ color: DS.sub, fontSize: 11, textAlign: 'right', marginTop: 4 }}>{title.length}/100</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 12 }}><Ionicons name="chatbox-ellipses-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Subtitle (Optional)</Text></View>
            <TextInput placeholder="Ek line me poori kahani ka saar..." placeholderTextColor={DS.sub} style={[styles.input, { backgroundColor: DS.card2, borderColor: DS.border, color: DS.text }]} value={subtitle} onChangeText={setSubtitle} maxLength={120} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, marginBottom: 12 }}><Ionicons name="create-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Apni Kahani Likho</Text></View>
            <TextInput
              placeholder={"Yaha apni poori kahani likho...\n\nMaine 2 saal me akele Nexo banaya...\nLog haste the, bolte the nahi hoga...\nPar maine haar nahi mani..."}
              placeholderTextColor={DS.sub}
              style={[styles.input, { backgroundColor: DS.card2, borderColor: DS.border, color: DS.text, height: 220, textAlignVertical: 'top', lineHeight: 22 }]}
              multiline
              value={content}
              onChangeText={setContent}
              maxLength={MAX_CONTENT}
            />
            <Text style={{ color: content.length >= MAX_CONTENT ? DS.red : DS.sub, fontSize: 12, marginTop: 8, textAlign: 'right', fontWeight: content.length >= MAX_CONTENT ? '800' : '500' }}>
              {content.length} / {MAX_CONTENT} {content.length >= MAX_CONTENT ? '• Limit Full' : ''}
            </Text>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 4, textAlign: 'right' }}>{content.split(' ').filter(w => w).length} words • {Math.max(1, Math.ceil(content.split(' ').filter(w => w).length / 150))} min read • {getPostMB()} MB</Text>
            {coverMB > 0 && <Text style={{ color: DS.sub, fontSize: 11, marginTop: 4, textAlign: 'right' }}>Cover: {coverMB} MB / {MAX_COVER_MB} MB • Post: {getPostMB()} MB / {MAX_POST_MB} MB</Text>}
          </View>
          <Pressable onPress={handleNext} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>Next - Preview</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
          <View style={{ height: 20 }} />
        </ScrollView>
        <BottomNav active="Upload" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <Header title="New Article" onBack={() => navigation.goBack()} onNext={cover ? handleNext : null} nextLabel={cover ? 'Write' : null} />
      <ProgressBar />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, alignItems: 'center', paddingVertical: 20 }]}>
          <View style={[styles.bigIcon, { backgroundColor: DS.purpleSoft }]}><Ionicons name="document-text-outline" size={44} color={DS.purple} /></View>
          <Text style={[styles.bigTitle, { color: DS.text }]}>Article Ka Cover</Text>
          <Text style={[styles.bigSub, { color: DS.sub }]}>Ek badi image select kar - Log pehle image dekhenge,{'\n'}fir Article padhenge.</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, backgroundColor: DS.purpleSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 }}>
            <Ionicons name="cloud-upload-outline" size={14} color={DS.purple2} />
            <Text style={{ color: DS.text, fontSize: 12, fontWeight: '700' }}>Max Cover: {MAX_COVER_MB} MB • Max Post: {MAX_POST_MB} MB</Text>
          </View>
          {cover ? (
            <View style={{ width: '100%', marginTop: 16 }}>
              <Image source={{ uri: cover }} style={{ width: '100%', height: 220, borderRadius: 14, backgroundColor: DS.card2 }} resizeMode="cover" />
              <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name="checkmark-circle" size={14} color={DS.green} /><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>COVER SELECTED • {coverMB > 0 ? `${coverMB} MB` : 'Compressed'}</Text></View>
              <Pressable onPress={pickCover} style={[styles.bigBtn, { backgroundColor: DS.card2, marginTop: 12, flexDirection: 'row', gap: 8 }]}><Ionicons name="image-outline" size={18} color="#fff" /><Text style={styles.bigBtnText}>Change Cover Image</Text></Pressable>
            </View>
          ) : (
            <Pressable onPress={pickCover} style={[styles.bigBtn, { backgroundColor: DS.purple, width: '100%', marginTop: 20, flexDirection: 'row', gap: 8 }]}><Ionicons name="image-outline" size={20} color="#fff" /><Text style={styles.bigBtnText}>Select Cover Image</Text></Pressable>
          )}
          {!cover ? <Text style={{ color: DS.sub, fontSize: 12, marginTop: 10, textAlign: 'center' }}>Bina Cover ke Article adhura lagega.</Text> : null}
        </View>
        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}><Ionicons name="bulb-outline" size={20} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>How to write a good Article?</Text></View>
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}><View style={styles.numBadge}><Text style={styles.numText}>1</Text></View><Text style={{ color: DS.sub, fontSize: 13, lineHeight: 20, flex: 1 }}>Ek badiya Cover Image lo - Jo dekhte hi click karne ka man kare.</Text></View>
            <View style={{ flexDirection: 'row', gap: 10 }}><View style={styles.numBadge}><Text style={styles.numText}>2</Text></View><Text style={{ color: DS.sub, fontSize: 13, lineHeight: 20, flex: 1 }}>Title aisa likho - Jo padhne ka man kare.</Text></View>
            <View style={{ flexDirection: 'row', gap: 10 }}><View style={styles.numBadge}><Text style={styles.numText}>3</Text></View><Text style={{ color: DS.sub, fontSize: 13, lineHeight: 20, flex: 1 }}>Kahani dil se likho - Log poora padhenge.</Text></View>
          </View>
        </View>
        {cover ? <Pressable onPress={handleNext} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>Next - Write Article</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable> : null}
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center' },
  headerSpacer: { width: 88 },
  nextBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 88, justifyContent: 'center' },
  nextText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 12 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  bigBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  bigIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 18, fontWeight: '800', marginTop: 14, textAlign: 'center' },
  bigSub: { fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 18, paddingHorizontal: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  miniPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  numBadge: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  bottomTabs: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 12, paddingBottom: 24, borderTopWidth: 1 },
  bottomIconBtn: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
  tabPlus: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});