import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Image, Alert, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');
const DRAFT_KEY = 'nexo_long_drafts';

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

// ✅ FIX - THUMBNAIL - Har naam se thumbnail dhoondho - koi ek to milega hi
const getThumb = (d) => {
  if (!d) return null;
  return d.coverUri || d.selectedCover || d.thumbnail || d.thumbnailUrl || d.cover || d.coverImage || d.image || d.customCover || null;
};

function DraftThumb({ draft, DS }) {
  const thumbUri = getThumb(draft);
  if (thumbUri) {
    return <Image source={{ uri: thumbUri }} style={styles.thumbVideo} resizeMode="cover" />;
  }
  return (
    <View style={styles.noThumb}>
      <Ionicons name="videocam" size={28} color={DS.sub} />
      <Text style={{ color: DS.sub, fontSize: 11, marginTop: 6 }}>No Thumbnail</Text>
    </View>
  );
}

export default function LongDraftScreen({ route, navigation }) {
  const incoming = route.params || {};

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
    bg: dark ? '#000000' : '#FFFFFF',
    card: dark ? '#1A1A1A' : '#F2F2F7',
    card2: dark ? '#1E1E1E' : '#FFFFFF',
    border: dark ? '#2A2A2A' : '#E0E0E8',
    purple: themeC?.purple ?? '#7C3AED',
    purpleLight: themeC?.purple2 ?? themeC?.lightPurple ?? themeC?.purple ?? '#A855F7',
    purpleSoft: dark ? '#1E1B2E' : '#EDE9FE',
    text: dark ? '#FFFFFF' : '#111111',
    sub: dark ? '#888888' : '#666666',
    sub2: dark ? '#666666' : '#999999',
    inputBg: dark ? '#1A1A1A' : '#F1F1F5',
    inputBorder: dark ? '#2A2A2A' : '#E2E2EA',
    iconBg: dark ? '#1E1E1E' : '#F1F1F5',
    thumbBg: dark ? '#111111' : '#EDEDF2',
    infoBg: dark ? '#1A1A1A' : '#F2F2F7',
    btnBg: dark ? '#222222' : '#FFFFFF',
    btnBorder: dark ? '#333333' : '#E0E0E8',
    red: '#EF4444',
  };

  const [drafts, setDrafts] = useState([]);

  const saveToStorage = async (list) => {
    try { await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(list)); } catch {}
  };

  useFocusEffect(useCallback(() => {
    const load = async () => {
      try {
        const saved = await AsyncStorage.getItem(DRAFT_KEY);
        let list = saved ? JSON.parse(saved) : [];

        if (incoming?.videoUri) {
          const exists = list.some(d => d.videoUri === incoming.videoUri && d.title === (incoming.title || 'Untitled Draft'));
          if (!exists) {
            // ✅ FIX - Thumbnail + Naam dono Draft me save karo
            const finalThumb = getThumb(incoming);
            const newDraft = {
              id: String(Date.now()),
              title: incoming.title || 'Untitled Draft',
              description: incoming.description || '',
              tags: incoming.tags || '#longvideo',
              videoUri: incoming.videoUri,
              coverUri: finalThumb,
              thumbnail: finalThumb,
              thumbnailUrl: finalThumb,
              cover: finalThumb,
              coverImage: finalThumb,
              image: finalThumb,
              selectedCover: finalThumb,
              customCover: incoming.customCover || null,
              duration: incoming.duration || incoming.durationSec || 60,
              category: incoming.category || 'Entertainment',
              visibility: incoming.visibility || 'public',
              commentSetting: incoming.commentSetting || 'all',
              chapters: incoming.chapters || [],
              speed: incoming.speed || 1,
              // ✅ FIX - NAAM - Draft me bhi kaun hai, ye save karo
              username: incoming.username || incoming.from || '',
              name: incoming.name || incoming.fullName || '',
              userId: incoming.userId || incoming.id || '',
              date: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              createdAt: Date.now(),
            };
            list = [newDraft, ...list];
            await saveToStorage(list);
          }
        }
        setDrafts(list);
      } catch { setDrafts([]); }
    };
    load();
  }, [incoming?.videoUri, incoming?.title]));

  const deleteDraft = (id) => {
    Alert.alert('Delete Draft', 'Are you sure? Ye wapas nahi aayega.', [
      { text: 'Cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const next = drafts.filter(d => String(d.id) !== String(id));
        setDrafts(next);
        await saveToStorage(next);
      }}
    ]);
  };

  const publishDraft = (item) => {
    const finalThumb = getThumb(item);
    navigation.navigate('LongPublishScreen', {
      ...item,
      videoUri: item.videoUri,
      title: item.title,
      description: item.description,
      tags: item.tags,
      duration: item.duration,
      chapters: item.chapters || [],
      category: item.category,
      selectedCover: finalThumb,
      coverUri: finalThumb,
      thumbnail: finalThumb,
      thumbnailUrl: finalThumb,
      cover: finalThumb,
      coverImage: finalThumb,
      image: finalThumb,
      customCover: item.customCover || null,
      speed: item.speed || 1,
      visibility: item.visibility,
      commentSetting: item.commentSetting,
      type: 'long', postTo: 'Long',
      fromDraft: true, draftId: item.id,
      // ✅ FIX - Draft se Publish tak naam pahunchao
      username: item.username || '',
      name: item.name || '',
      userId: item.userId || '',
    });
  };

  const editDraft = (item) => {
    const finalThumb = getThumb(item);
    navigation.navigate('LongCover', {
      ...item,
      videoUri: item.videoUri,
      title: item.title,
      description: item.description,
      tags: item.tags,
      duration: item.duration,
      chapters: item.chapters || [],
      category: item.category,
      selectedCover: finalThumb,
      coverUri: finalThumb,
      thumbnail: finalThumb,
      thumbnailUrl: finalThumb,
      cover: finalThumb,
      coverImage: finalThumb,
      image: finalThumb,
      customCover: item.customCover || null,
      visibility: item.visibility,
      commentSetting: item.commentSetting,
      fromDraft: true, draftId: item.id,
      username: item.username || '',
      name: item.name || '',
      userId: item.userId || '',
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: DS.bg }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: DS.iconBg }]}><Ionicons name="arrow-back" size={22} color={DS.text} /></Pressable>
        <Text style={[styles.headerTitle, { color: DS.text }]}>Saved Drafts ({drafts.length})</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={[styles.infoBox, { backgroundColor: DS.infoBg, borderColor: DS.border }]}>
        <Ionicons name="information-circle" size={20} color={DS.purpleLight} />
        <Text style={{ color: DS.sub, fontSize: 12, flex: 1, marginLeft: 8 }}>Drafts are saved on this device only. Publish within 7 days or they will expire.</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {drafts.length === 0 ? (
          <View style={{ alignItems: 'center', marginTop: 60, paddingHorizontal: 20 }}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: DS.card, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="videocam-outline" size={36} color={DS.sub} />
            </View>
            <Text style={{ color: DS.text, fontWeight: '800', fontSize: 16, marginTop: 16, textAlign: 'center' }}>Koi Draft Nahi Hai</Text>
            <Text style={{ color: DS.sub, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 18 }}>Abhi tak tune koi video Draft me save nahi kiya.{'\n'}Video banao, Cover pe jao, Save as Draft dabao - yahi dikhega.</Text>
            <Pressable style={[styles.newDraftBtn, { backgroundColor: DS.purple, borderColor: DS.purple, marginTop: 20 }]} onPress={() => navigation.navigate('Upload')}>
              <Ionicons name="add-circle" size={22} color="#fff" /><Text style={{ color: '#fff', fontWeight: '800', marginLeft: 8 }}>+ Create New Video</Text>
            </Pressable>
          </View>
        ) : drafts.map((d) => (
          <View key={String(d.id)} style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={[styles.thumbBox, { backgroundColor: DS.thumbBg }]}>
              <DraftThumb draft={d} DS={DS} />
              <View style={styles.durationBadge}><Text style={{ color: 'white', fontSize: 9, fontWeight: '700' }}>{Math.floor((d.duration || 0) / 60)}:{String(Math.floor((d.duration || 0) % 60)).padStart(2, '0')}</Text></View>
              <View style={[styles.draftBadge, { backgroundColor: DS.purple }]}><Text style={{ color: 'white', fontSize: 9, fontWeight: '800' }}>DRAFT</Text></View>
            </View>
            <View style={styles.cardInfo}>
              <Text style={[styles.cardTitle, { color: DS.text }]} numberOfLines={2}>{d.title || 'Untitled Draft'}</Text>
              <Text style={[styles.cardSub, { color: DS.sub }]}>{d.date || ''} • {d.tags || '#longvideo'}</Text>
              <View style={styles.actionRow}>
                <Pressable style={[styles.editBtn, { backgroundColor: DS.btnBg, borderColor: DS.btnBorder }]} onPress={() => editDraft(d)}><Text style={[styles.editTxt, { color: DS.text }]}>Edit</Text></Pressable>
                <Pressable style={[styles.publishBtn, { backgroundColor: DS.purple }]} onPress={() => publishDraft(d)}><Text style={styles.publishTxt}>Publish</Text></Pressable>
                <Pressable style={[styles.deleteBtn, { backgroundColor: DS.iconBg, borderColor: DS.btnBorder }]} onPress={() => deleteDraft(d.id)}><Ionicons name="trash-outline" size={18} color={DS.red} /></Pressable>
              </View>
            </View>
          </View>
        ))}

        {drafts.length > 0 ? (
          <Pressable style={[styles.newDraftBtn, { backgroundColor: DS.card, borderColor: DS.border }]} onPress={() => navigation.navigate('Upload')}>
            <Ionicons name="add-circle" size={22} color={DS.purpleLight} /><Text style={{ color: DS.text, fontWeight: '700', marginLeft: 8 }}>+ Create New Video</Text>
          </Pressable>
        ) : null}
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingTop: 50 },
  backBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontWeight: '800', fontSize: 16 },
  infoBox: { padding: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', borderWidth: 1, marginTop: 8, marginBottom: 12 },
  card: { borderRadius: 16, overflow: 'hidden', marginBottom: 14, borderWidth: 1 },
  thumbBox: { width: '100%', height: 170 },
  thumbVideo: { width: '100%', height: '100%' },
  noThumb: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  durationBadge: { position: 'absolute', bottom: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  draftBadge: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  cardInfo: { padding: 12 },
  cardTitle: { fontWeight: '700', fontSize: 14 },
  cardSub: { fontSize: 11, marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10, alignItems: 'center' },
  editBtn: { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1 },
  editTxt: { fontWeight: '700', fontSize: 12 },
  publishBtn: { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center' },
  publishTxt: { color: 'white', fontWeight: '800', fontSize: 12 },
  deleteBtn: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  newDraftBtn: { flexDirection: 'row', padding: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed' }
});