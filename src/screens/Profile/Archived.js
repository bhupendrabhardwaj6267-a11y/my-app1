// src/screens/profile/Archived.js - FIXED - ThemeContext + Home Type + Real-time + Persist + Backend Archive + Poll/Text Remove
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, FlatList, Image, Alert, useWindowDimensions, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { getArchived, unarchivePost, deleteArchived, subscribeArchived, setArchivedList } from '../../ArchiveStore';
import { getProfile } from '../../ProfileStore';
import { getArchivedPosts, toggleArchivePost, deletePost } from '../../api';
import SavedPostViewer from './SavedPostViewer';

const GAP = 10;
const normalizeType = (t) => {
  const v = String(t || 'post').toLowerCase().trim();
  if (v === 'moment' || v === 'reel' || v === 'reels') return 'short';
  if (v === 'photo' || v === 'image' || v === 'picture') return 'media';
  if (v === 'video') return 'long';
  // ✅ FIX - Poll / Text hata diye - Ab ye Archived me dikhenge hi nahi
  if (['media', 'short', 'long', 'article'].includes(v)) return v;
  return 'post';
};
const TYPE_META = {
  post: { label: 'Post', icon: 'document-text-outline' },
  long: { label: 'Video', icon: 'videocam-outline' },
  short: { label: 'Shorts', icon: 'flash-outline' },
  article: { label: 'Article', icon: 'newspaper-outline' },
  media: { label: 'Media', icon: 'images-outline' },
};
const getThumb = (item) => {
  if (!item) return 'https://picsum.photos/seed/nexo/600/600';
  if (item.image) return item.image;
  if (item.thumbnail) return item.thumbnail;
  if (item.images?.[0]) return item.images[0];
  return `https://picsum.photos/seed/${String(item.id || 'nexo')}/600/600`;
};
// ✅ FIX - Poll / Text wale Archived ko list se hi hata do
const isAllowedArchived = (s) => {
  const t = String(s?.type || '').toLowerCase().trim();
  return t !== 'poll' && t !== 'text' && t !== 'textpost' && t !== 'status' && t !== 'caption' && t !== 'thought' && t !== 'quote';
};

export default function Archived({ navigation }) {
  const { width } = useWindowDimensions();
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const PURPLE = theme.accent || theme.C?.purple || '#7C3AED';
  const C = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1C1C1E' : '#F2F2F7', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E' };
  const styles = makeStyles(isDark, PURPLE, C);

  const me = getProfile() || {};
  const myHandle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();

  const [archived, setArchived] = useState(getArchived());
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [openedFrom, setOpenedFrom] = useState('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => { const u = subscribeArchived(setArchived); return () => u(); }, []);

  // ✅ FIX - Backend - Login ke baad Backend se Archived lao, Local se merge karo
  useEffect(() => {
    (async () => {
      if (!myHandle) return;
      setLoading(true);
      try {
        const res = await getArchivedPosts(myHandle);
        const list = Array.isArray(res) ? res : (res?.archived || res?.posts || res?.data || []);
        if (Array.isArray(list) && list.length > 0) {
          const cleaned = list.filter(isAllowedArchived).map(s => ({ ...s, type: normalizeType(s.type) }));
          const seen = new Set();
          const merged = [...cleaned, ...(getArchived() || [])].filter(x => {
            const k = String(x.id || x.postId || '');
            if (!k || seen.has(k)) return false;
            seen.add(k);
            return isAllowedArchived(x);
          });
          setArchived(merged);
          try { if (setArchivedList) setArchivedList(merged); } catch {}
        }
      } catch {} finally { setLoading(false); }
    })();
  }, [myHandle]);

  // ✅ FIX - Poll / Text filter hata diye
  const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'media', label: 'Media' },
    { id: 'short', label: 'Shorts' },
    { id: 'long', label: 'Video' },
    { id: 'article', label: 'Article' },
  ];

  const normalized = useMemo(() => (archived || []).filter(isAllowedArchived).map(s => ({ ...s, type: normalizeType(s.type) })), [archived]);
  const list = useMemo(() => filter === 'all' ? normalized : normalized.filter(s => s.type === filter), [normalized, filter]);
  const counts = useMemo(() => { const c = { all: normalized.length }; normalized.forEach(s => { c[s.type] = (c[s.type] || 0) + 1; }); return c; }, [normalized]);
  const col = 3;
  const size = (width - 32 - GAP * (col - 1)) / col;

  const goToFullPost = useCallback((item) => {
    setSelected(null);
    navigation.navigate('SavedPostViewer', { post: item, postId: item.id, type: normalizeType(item?.type), from: 'Archived' });
  }, [navigation]);
  const onOpen = useCallback((item) => { goToFullPost(item); }, [goToFullPost]);
  const onPreview = useCallback((item) => { setOpenedFrom(filter); setSelected(item); }, [filter]);
  const onClose = useCallback(() => setSelected(null), []);

  const onUnarchive = (item) => {
    Alert.alert('Unarchive?', 'Ye wapas Profile / Feed me dikhega', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unarchive', onPress: async () => {
        unarchivePost(item.id);
        setSelected(null);
        // ✅ FIX - Backend se bhi Unarchive - Dusre phone me bhi Feed me wapas aayega
        if (myHandle) { try { await toggleArchivePost(item.id, myHandle, false); } catch {} }
        Alert.alert('Done', 'Post wapas aa gaya');
      } },
    ]);
  };
  const onDelete = (id) => {
    Alert.alert('Delete Forever?', 'Ye kabhi wapas nahi aayega', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        deleteArchived(id);
        setSelected(null);
        // ✅ FIX - Backend se bhi Delete - Archived se hi nahi, sab jagah se hatega
        if (myHandle) { try { await deletePost(id, myHandle); } catch {} }
      } },
    ]);
  };

  const renderItem = ({ item }) => {
    const meta = TYPE_META[item.type] || TYPE_META.post;
    const isVideo = item.type === 'short' || item.type === 'long';
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={() => onOpen(item)} onLongPress={() => onPreview(item)} style={[styles.tile, { width: size, height: size, backgroundColor: '#222' }]}>
        <Image source={{ uri: getThumb(item) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <View style={styles.darkOverlay} />
        <View style={styles.badge}><Ionicons name={meta.icon} size={11} color="#fff" /><Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{meta.label}</Text></View>
        {isVideo ? <View style={styles.play}><Ionicons name="play" size={14} color="#fff" /></View> : null}
        <View style={styles.lock}><Ionicons name="lock-closed" size={11} color="#fff" /></View>
        <View style={styles.tileBottom}>
          <Text numberOfLines={2} style={styles.tileTitle}>{item.title || 'Archived Post'}</Text>
          <Text numberOfLines={1} style={styles.tileAuthor}>{item.author || item.name || ''}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Archived Posts</Text>
        <View style={styles.backBtn} />
      </View>
      <View style={{ alignItems: 'center', marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 }}>
          <Ionicons name="information-circle-outline" size={16} color={C.sub} />
          <Text style={{ color: C.sub, fontSize: 12, fontWeight: '600' }}>Only you can see your archived posts</Text>
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: 4, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: C.sub, fontSize: 12 }}>{counts.all} archived • {filter === 'all' ? 'Sab dikh raha hai' : `${TYPE_META[filter]?.label} • ${counts[filter] || 0}`}</Text>
        {filter !== 'all' ? <TouchableOpacity onPress={() => setFilter('all')}><Text style={{ color: PURPLE, fontSize: 12, fontWeight: '700' }}>Clear ✕</Text></TouchableOpacity> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingRight: 32, paddingVertical: 12, gap: 8 }} style={{ flexGrow: 0 }}>
        {FILTERS.map(f => {
          const isActive = filter === f.id;
          const count = f.id === 'all' ? counts.all : (counts[f.id] || 0);
          return <TouchableOpacity key={f.id} onPress={() => setFilter(f.id)} style={[styles.chip, { backgroundColor: isActive ? PURPLE : C.card, borderColor: C.border, borderWidth: isActive ? 0 : 0.5 }]}><Text style={{ color: isActive ? '#fff' : C.text, fontSize: 12, fontWeight: '700' }}>{f.label} {count > 0 ? `(${count})` : ''}</Text></TouchableOpacity>;
        })}
      </ScrollView>
      <View style={{ height: 0.5, backgroundColor: C.border, marginHorizontal: 16 }} />
      {loading && list.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={PURPLE} size="large" /></View>
      ) : list.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Ionicons name="archive-outline" size={56} color={C.sub} />
          <Text style={{ color: C.text, fontWeight: '700', fontSize: 17, marginTop: 12 }}>Kuch Archived Nahi Hai</Text>
          <Text style={{ color: C.sub, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 18 }}>Apne kisi Post pe ... dabake Archive karo, wo yahan aa jayega. Feed se gayab ho jayega, sirf tu dekhega.</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.emptyBtn, { backgroundColor: PURPLE }]}><Text style={{ color: '#fff', fontWeight: '700' }}>Profile Pe Jao</Text></TouchableOpacity>
        </View>
      ) : (
        <FlatList data={list} keyExtractor={i => String(i.id)} renderItem={renderItem} numColumns={3} extraData={filter} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, paddingTop: 12, gap: GAP }} columnWrapperStyle={{ gap: GAP }} showsVerticalScrollIndicator={false} />
      )}
      <Text style={{ color: C.sub, fontSize: 11, textAlign: 'center', paddingBottom: 8 }}>Tap = Full Post khulega • Long Press = Preview</Text>
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={onClose}>
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: C.card }]}>
            <View style={styles.modalHandle} />
            <ScrollView showsVerticalScrollIndicator={false} style={{ width: '100%' }} contentContainerStyle={{ paddingBottom: 10 }}>
              <SavedPostViewer
                post={selected}
                isSaved={false}
                onLike={() => {}}
                onVote={() => {}}
                onComment={(p) => { setSelected(null); navigation.navigate('PostComments', { post: p }); }}
                onOpenProfile={(p) => { setSelected(null); navigation.navigate('UserProfile', { name: p.name, username: p.handle }); }}
                onSave={() => {}}
                onOpenFullPost={(p) => goToFullPost(p)}
              />
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12, width: '100%' }}>
                <TouchableOpacity onPress={() => onUnarchive(selected)} style={[styles.modalBtn, { backgroundColor: PURPLE, flex: 1 }]}><Text style={{ color: '#fff', fontWeight: '700' }}>Unarchive</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => onDelete(selected.id)} style={[styles.modalBtn, { backgroundColor: '#FF3B30', flex: 1 }]}><Text style={{ color: '#fff', fontWeight: '700' }}>Delete</Text></TouchableOpacity>
              </View>
              <TouchableOpacity onPress={onClose} style={{ marginTop: 12, padding: 6, alignItems: 'center' }}><Text style={{ color: C.sub }}>Close</Text></TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center', color: C.text },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tile: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#222' },
  darkOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.22)' },
  badge: { position: 'absolute', top: 8, left: 8, flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 10 },
  play: { position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  lock: { position: 'absolute', bottom: 8, right: 8, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  tileBottom: { position: 'absolute', bottom: 8, left: 8, right: 8 },
  tileTitle: { color: '#fff', fontSize: 11, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.9)', textShadowRadius: 4 },
  tileAuthor: { color: '#ddd', fontSize: 10, marginTop: 2, textShadowColor: 'rgba(0,0,0,0.9)', textShadowRadius: 4 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingTop: 10, maxHeight: '92%' },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#888', marginBottom: 12, alignSelf: 'center' },
  modalBtn: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  emptyBtn: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 20, marginTop: 16 },
});