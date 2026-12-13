// src/screens/chat/ChatMedia.js
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, FlatList, Image, StyleSheet, TextInput, Dimensions, Modal, Linking, Share, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { getProfile } from '../../ProfileStore';

const W = Dimensions.get('window').width;
const BOX = (W - 40) / 3;
const API_BASE = 'https://nexobackend-1.onrender.com';

export default function ChatMedia({ navigation, route }) {
  const themeCtx = useTheme() || {};
  const isDark = themeCtx.isDark === true || themeCtx.darkMode === true || themeCtx.dark === true;
  const ACCENT = themeCtx.accent || themeCtx.C?.purple || '#B026A0';
  const C = {
    bg: isDark ? '#000000' : '#FFFFFF',
    card: isDark ? '#1C1C1E' : '#F2F2F7',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#AAAAAA' : '#6A6A6A',
    border: isDark ? '#2C2C2E' : '#E5E5EA',
    boxBg: isDark ? '#1C1C1E' : '#E9E9EB',
    color: ACCENT,
  };

  const name = route?.params?.name || 'Aananya sharma';
  const [tab, setTab] = useState('Media');
  const [search, setSearch] = useState('');
  const [mediaList, setMediaList] = useState([]);
  const [linksList, setLinksList] = useState([]);
  const [docsList, setDocsList] = useState([]);
  const [selected, setSelected] = useState([]);
  const [viewImage, setViewImage] = useState(null);
  const [downloaded, setDownloaded] = useState([]);
  const [loading, setLoading] = useState(false);

  // ✅ FIX - To username route se lo, sirf name se nahi
  const myProfile = (() => { try { return getProfile(); } catch(e){ return {}; } })();
  const myUsername = String(myProfile?.username || myProfile?.handle || '').replace(/@/g, '').toLowerCase();
  const toUsername = String(route?.params?.username || route?.params?.toUsername || route?.params?.handle || name).replace(/@/g, '').toLowerCase();

  // ✅ BACKEND + LOCAL - Dono se media lao
  const loadRealMedia = async () => {
    try {
      setLoading(true);
      const chatKey = `@chat_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      const raw = await AsyncStorage.getItem(chatKey);
      const msgs = raw ? JSON.parse(raw) : [];

      // 1. LOCAL - Pehle local dikhao taaki khaali na lage
      const localMedia = msgs
        .filter(m => (m.type === 'image' || m.type === 'video') && m.image)
        .map(m => ({ id: String(m.id), image: m.image, duration: m.type === 'video' ? '0:12' : null, type: m.type, createdAt: Number(m.createdAt || m.id || 0) }));
      const urlRegex = /(https?:\/\/[^\s]+)/g;
      const localLinks = [];
      msgs.forEach(m => {
        if (m.text && !String(m.text).startsWith('E2EE::')) {
          const found = m.text.match(urlRegex);
          if (found) found.forEach((u, idx) => localLinks.push({ id: `${m.id}-${idx}`, title: u, url: u, time: m.time || '', icon: 'link-outline', color: ACCENT }));
        }
      });
      setMediaList(localMedia);
      setLinksList(localLinks);

      // 2. BACKEND - Asli data, dusre phone se bheja hua bhi aayega
      if (myUsername && toUsername) {
        try {
          const res = await fetch(`${API_BASE}/api/chats/media?from=${myUsername}&to=${toUsername}`);
          const data = await res.json();
          const bMedia = (data.media || []).map(m => ({ ...m, id: String(m.id) }));
          const bLinks = (data.links || []).map(l => ({ ...l, id: String(l.id), icon: 'link-outline', color: ACCENT }));
          const bDocs = (data.docs || []).map(d => ({ ...d, id: String(d.id), color: d.color || ACCENT }));

          // Local + Backend merge, duplicate mat lao
          const seen = new Set();
          const mergedMedia = [...bMedia, ...localMedia].filter(m => {
            if (seen.has(String(m.id))) return false;
            seen.add(String(m.id));
            return true;
          });
          setMediaList(mergedMedia);
          setLinksList(bLinks.length > 0 ? bLinks : localLinks);
          setDocsList(bDocs);
        } catch (e) {}
      }

      // 3. Docs - Local me bhi doc ho to dikhao
      const localDocs = msgs.filter(m => m.type === 'doc' || m.type === 'file' || m.fileName).map(m => ({
        id: String(m.id), name: m.fileName || m.name || 'Document', url: m.fileUrl || m.image || '',
        ext: String(m.fileName || 'DOC').split('.').pop().toUpperCase().slice(0, 4),
        size: m.fileSize || '', time: m.time || '', color: ACCENT,
      }));
      if (localDocs.length > 0) setDocsList(prev => {
        const ids = new Set(prev.map(x => String(x.id)));
        return [...prev, ...localDocs.filter(x => !ids.has(String(x.id)))];
      });
    } catch (e) { setMediaList([]); setLinksList([]); setDocsList([]); }
    setLoading(false);
  };

  useEffect(() => { loadRealMedia(); }, [name]);
  useFocusEffect(useCallback(() => { loadRealMedia(); }, [name]));

  const q = search.trim().toLowerCase();
  // ✅ FIX - Pehle Media me search kaam nahi karta tha, ab karega
  const filteredMedia = useMemo(() => !q ? mediaList : mediaList.filter(x => String(x.type || '').toLowerCase().includes(q) || String(x.time || '').toLowerCase().includes(q)), [q, mediaList]);
  const filteredLinks = useMemo(() => !q ? linksList : linksList.filter(x => (x.title + x.url).toLowerCase().includes(q)), [q, linksList]);
  const filteredDocs = useMemo(() => !q ? docsList : docsList.filter(x => x.name.toLowerCase().includes(q)), [q, docsList]);

  const toggleSelect = (id) => setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const openMedia = (item) => { if (selected.length > 0) { toggleSelect(item.id); return; } setViewImage(item); };

  // ✅ FIX - Delete ab backend + local dono se hoga, warna wapas aa jata tha
  const deleteSelected = () => {
    Alert.alert('Delete', `${selected.length} item delete karein?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const ids = [...selected];
        try {
          await fetch(`${API_BASE}/api/chats/media/delete`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ from: myUsername, to: toUsername, messageIds: ids.map(String), mode: 'me' }),
          });
        } catch (e) {}
        try {
          const chatKey = `@chat_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
          const raw = await AsyncStorage.getItem(chatKey);
          if (raw) {
            const msgs = JSON.parse(raw).filter(m => !ids.includes(String(m.id)));
            await AsyncStorage.setItem(chatKey, JSON.stringify(msgs));
          }
          const rawDel = await AsyncStorage.getItem('@deleted_msg_ids_v1');
          const delIds = rawDel ? JSON.parse(rawDel) : [];
          for (const id of ids) if (!delIds.includes(String(id))) delIds.push(String(id));
          await AsyncStorage.setItem('@deleted_msg_ids_v1', JSON.stringify(delIds));
        } catch (e) {}
        setMediaList(p => p.filter(x => !selected.includes(x.id)));
        setDocsList(p => p.filter(x => !selected.includes(x.id)));
        setSelected([]);
      } },
    ]);
  };

  const shareSelected = async () => {
    try { await Share.share({ message: selected.map(id => mediaList.find(m => m.id === id)?.image).join('\n') }); } catch (e) {}
  };

  const openLink = async (item) => {
    try { await Linking.openURL(item.url); } catch (e) { Alert.alert('Error', 'Link nahi khula'); }
  };

  const openDoc = async (item) => {
    try {
      await Linking.openURL(item.url);
      if (!downloaded.includes(item.id)) setDownloaded(p => [...p, item.id]);
    } catch (e) { Alert.alert('Error', 'File nahi khuli'); }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => selected.length > 0 ? setSelected([]) : navigation?.goBack?.()}>
          <Ionicons name={selected.length > 0 ? 'close' : 'arrow-back'} size={24} color={C.text} />
        </TouchableOpacity>
        {selected.length > 0 ? <Text style={[styles.name, { color: C.text }]}>{selected.length} selected</Text> : (
          <>
            <View style={[styles.avatar, { backgroundColor: C.boxBg }]}><Ionicons name="person" size={24} color="#888" /></View>
            <View style={{ flex: 1 }}><Text style={[styles.name, { color: C.text }]}>{name}</Text><Text style={[styles.sub, { color: C.sub }]}>{mediaList.length} items {loading ? '• Loading...' : ''}</Text></View>
          </>
        )}
        {selected.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <TouchableOpacity onPress={shareSelected}><Ionicons name="share-outline" size={22} color={C.text} /></TouchableOpacity>
            <TouchableOpacity onPress={deleteSelected}><Ionicons name="trash-outline" size={22} color="#FF3B30" /></TouchableOpacity>
          </View>
        )}
      </View>

      <View style={[styles.searchBox, { backgroundColor: C.card }]}>
        <Ionicons name="search-outline" size={18} color="#888" />
        <TextInput value={search} onChangeText={setSearch} placeholder={`Search in ${tab.toLowerCase()}...`} placeholderTextColor="#888" style={[styles.searchInput, { color: C.text }]} />
        {search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color="#888" /></TouchableOpacity>}
      </View>

      <View style={[styles.tabs, { borderBottomColor: C.border }]}>
        {[{ label: 'Media', count: filteredMedia.length }, { label: 'Links', count: filteredLinks.length }, { label: 'Docs', count: filteredDocs.length }].map(t => (
          <TouchableOpacity key={t.label} style={[styles.tab, tab === t.label && { borderBottomColor: C.color }]} onPress={() => { setTab(t.label); setSelected([]); }}>
            <Text style={[styles.tabText, { color: C.sub }, tab === t.label && { color: C.text, fontWeight: '700' }]}>{t.label} <Text style={styles.count}> {t.count}</Text></Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'Media' && (
        <FlatList data={filteredMedia} keyExtractor={i => String(i.id)} numColumns={3} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 20 }} columnWrapperStyle={{ gap: 4 }}
          ListHeaderComponent={filteredMedia.length > 0 ? <Text style={[styles.section, { color: C.sub }]}>This Week</Text> : null}
          ListEmptyComponent={<View style={{ alignItems: 'center', marginTop: 60 }}><Ionicons name="images-outline" size={48} color={C.sub} /><Text style={[styles.empty, { color: C.sub }]}>No media yet{'\n'}Is chat me jo Photo / Video bhejoge,{'\n'}wo yaha dikhega</Text></View>}
          renderItem={({ item }) => {
            const isSel = selected.includes(item.id);
            return (
              <TouchableOpacity style={[styles.box, { backgroundColor: C.boxBg }]} onPress={() => openMedia(item)} onLongPress={() => toggleSelect(item.id)}>
                <Image source={{ uri: item.image }} style={styles.img} />
                {isSel && <View style={[styles.selectedOverlay, { backgroundColor: C.color + '55' }]}><Ionicons name="checkmark-circle" size={26} color="#fff" /></View>}
                {item.type === 'video' && !isSel && <View style={styles.dur}><Ionicons name="play" size={10} color="#fff" /><Text style={styles.durText}>{item.duration}</Text></View>}
              </TouchableOpacity>
            );
          }} />
      )}

      {tab === 'Links' && (
        <FlatList data={filteredLinks} keyExtractor={i => String(i.id)} contentContainerStyle={{ padding: 16 }} ListEmptyComponent={<View style={{ alignItems: 'center', marginTop: 60 }}><Ionicons name="link-outline" size={48} color={C.sub} /><Text style={[styles.empty, { color: C.sub }]}>No links yet{'\n'}Chat me jo link bhejoge, wo yaha aayega</Text></View>}
          renderItem={({ item }) => (
            <TouchableOpacity style={[styles.card, { backgroundColor: C.card }]} onPress={() => openLink(item)}>
              <View style={[styles.linkIcon, { backgroundColor: item.color + '22' }]}><Ionicons name={item.icon} size={22} color={item.color} /></View>
              <View style={{ flex: 1 }}><Text style={[styles.cardTitle, { color: C.text }]} numberOfLines={1}>{item.title}</Text><Text style={[styles.cardSub, { color: C.sub }]} numberOfLines={1}>{item.url}</Text><Text style={styles.cardTime}>{item.time}</Text></View>
              <Ionicons name="open-outline" size={18} color="#888" />
            </TouchableOpacity>
          )} />
      )}

      {tab === 'Docs' && (
        <FlatList data={filteredDocs} keyExtractor={i => String(i.id)} contentContainerStyle={{ padding: 16 }} ListEmptyComponent={<View style={{ alignItems: 'center', marginTop: 60 }}><Ionicons name="document-text-outline" size={48} color={C.sub} /><Text style={[styles.empty, { color: C.sub }]}>No docs yet{'\n'}Is chat me jo file bhejoge, wo yaha dikhegi</Text></View>}
          renderItem={({ item }) => {
            const isDown = downloaded.includes(item.id);
            return (
              <TouchableOpacity style={[styles.card, { backgroundColor: C.card }]} onPress={() => openDoc(item)}>
                <View style={[styles.docIcon, { backgroundColor: item.color + '22' }]}><Text style={[styles.docExt, { color: item.color }]}>{item.ext}</Text></View>
                <View style={{ flex: 1 }}><Text style={[styles.cardTitle, { color: C.text }]} numberOfLines={1}>{item.name}</Text><Text style={[styles.cardSub, { color: C.sub }]}>{item.size} • {item.time} {isDown ? '• Downloaded' : ''}</Text></View>
                <Ionicons name={isDown ? 'checkmark-circle' : 'download-outline'} size={22} color={isDown ? '#34C759' : C.text} />
              </TouchableOpacity>
            );
          }} />
      )}

      <Modal visible={!!viewImage} transparent animationType="fade" onRequestClose={() => setViewImage(null)}>
        <View style={styles.viewer}>
          <TouchableOpacity style={styles.viewerClose} onPress={() => setViewImage(null)}><Ionicons name="close" size={28} color="#fff" /></TouchableOpacity>
          {viewImage && <Image source={{ uri: viewImage.image }} style={styles.fullImg} resizeMode="contain" />}
          <Text style={styles.viewerText}>{viewImage?.type === 'video' ? 'Video • ' + viewImage?.duration : 'Photo'}</Text>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '700', flex: 1 },
  sub: { fontSize: 12 },
  searchBox: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginVertical: 8, borderRadius: 12, paddingHorizontal: 12, height: 42, gap: 8 },
  searchInput: { flex: 1, fontSize: 15 },
  tabs: { flexDirection: 'row', paddingHorizontal: 16, borderBottomWidth: 0.5 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2.5, borderBottomColor: 'transparent' },
  tabText: { fontSize: 16 },
  count: { color: '#888', fontSize: 12, fontWeight: '400' },
  section: { fontSize: 14, fontWeight: '600', paddingVertical: 12 },
  box: { width: BOX, height: BOX, borderRadius: 10, overflow: 'hidden', marginBottom: 4 },
  img: { width: '100%', height: '100%' },
  dur: { position: 'absolute', right: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 3 },
  durText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  selectedOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  empty: { textAlign: 'center', marginTop: 12, fontSize: 14, lineHeight: 20 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16, marginBottom: 10, gap: 12 },
  linkIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  docIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  docExt: { fontSize: 12, fontWeight: '800' },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  cardSub: { fontSize: 13, marginTop: 2 },
  cardTime: { color: '#666', fontSize: 11, marginTop: 2 },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center' },
  viewerClose: { position: 'absolute', top: 50, right: 20, zIndex: 10 },
  fullImg: { width: W - 20, height: W, borderRadius: 12 },
  viewerText: { color: '#fff', marginTop: 16, fontSize: 15 },
});