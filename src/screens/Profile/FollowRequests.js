// File: src/screens/Profile/FollowRequests.js - FULL FIXED - 0 vs 4 bug fixed
import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Vibration, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { addFollower } from '../../FollowStore';
import { loadFollowRequests, subscribeFollowRequests, removeReceivedRequest, removeSentRequest, clearReceivedRequests } from '../../store/FollowRequestsStore';

const FALLBACK_PURPLE = '#7C3AED';

export default function FollowRequests({ navigation }) {
  const theme = useTheme() || {};
  const themeC = theme?.C || theme?.colors || {};
  const PURPLE = themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : true);
  const C = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', border: isDark ? '#23232E' : '#E5E5EA', purple: PURPLE };
  const styles = makeStyles(isDark, PURPLE, C);

  const [tab, setTab] = useState('Received');
  const [search, setSearch] = useState('');
  // ✅ FIX 1: Shuru me khaali - ab Store hi batayega 0 hai ya 4 hai, hardcoded 4 nahi
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);

  // ✅ FIX 2: if (length > 0) hata diya - ab 0 aayega to 0 dikhega, 4 aayega to 4 dikhega
  useEffect(() => {
    loadFollowRequests().then(d => { setReceived(d.received); setSent(d.sent); });
    const unsub = subscribeFollowRequests((d) => { setReceived(d.received); setSent(d.sent); });
    return unsub;
  }, []);

  const vibrate = () => { if (Platform.OS !== 'web') Vibration.vibrate(8); };
  // ✅ FIX 3: Local setReceived hata diya - sirf Store ko bolo, subscribe khud update karega
  const onConfirm = (u) => { vibrate(); removeReceivedRequest(u.id); addFollower({ id: u.id, name: u.name, username: u.username, bio: u.bio, color: u.color, verified: u.verified, isFollowingBack: false, mutual: false, followersCount: 1200 }); };
  const onDelete = (u) => {
    vibrate();
    Alert.alert('Delete Request?', `${u.name} ki request delete kar du?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { removeReceivedRequest(u.id); } },
    ]);
  };
  const onCancel = (u) => { vibrate(); removeSentRequest(u.id); };
  const onConfirmAll = () => {
    Alert.alert('Confirm All?', `${received.length} saari requests confirm kar du?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm All', onPress: () => { received.forEach(u => addFollower({ id: u.id, name: u.name, username: u.username, bio: u.bio, color: u.color, verified: u.verified, isFollowingBack: false, mutual: false, followersCount: 1200 })); clearReceivedRequests(); } },
    ]);
  };
  const openUser = (u) => {
    const clean = (u.username || '').replace('@', '');
    navigation.navigate('UserProfile', { username: clean, name: u.name, user: u.name, avatar: null });
  };

  const list = tab === 'Received' ? received : sent;
  const filtered = useMemo(() => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(u => (u.name + u.username + u.bio).toLowerCase().includes(q));
  }, [list, search]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.topGlow}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}><Ionicons name="arrow-back" size={22} color={isDark ? '#fff' : '#111111'} /></TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}><Text style={[styles.title, { color: C.text }]}>Follow Requests</Text><Text style={[styles.subTitle, { color: isDark ? '#A78BFA' : PURPLE }]}>{received.length} pending • Review karo</Text></View>
          <TouchableOpacity onPress={() => navigation.navigate('FollowersScreen')} style={styles.iconBtn}><Ionicons name="ellipsis-vertical" size={20} color={isDark ? '#fff' : '#111111'} /></TouchableOpacity>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statBox}><Text style={[styles.statNum, { color: C.text }]}>{received.length}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Received</Text></View>
          <View style={[styles.statDiv, { backgroundColor: C.border }]} />
          <View style={styles.statBox}><Text style={[styles.statNum, { color: isDark ? '#A78BFA' : PURPLE }]}>{sent.length}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Sent</Text></View>
          <View style={[styles.statDiv, { backgroundColor: C.border }]} />
          <View style={styles.statBox}><Text style={[styles.statNum, { color: C.text }]}>98%</Text><Text style={[styles.statLabel, { color: C.sub }]}>Response</Text></View>
        </View>
      </View>

      <View style={styles.tabWrap}>
        <TouchableOpacity onPress={() => setTab('Received')} style={[styles.tab, { backgroundColor: tab === 'Received' ? PURPLE : C.card, borderColor: tab === 'Received' ? PURPLE : C.border }]}><Text style={[styles.tabText, { color: tab === 'Received' ? '#fff' : C.sub }]}>Received</Text><View style={[styles.badge, { backgroundColor: tab === 'Received' ? 'rgba(255,255,255,0.25)' : C.card2 }]}><Text style={[styles.badgeText, { color: tab === 'Received' ? '#fff' : C.sub }]}>{received.length}</Text></View></TouchableOpacity>
        <TouchableOpacity onPress={() => setTab('Sent')} style={[styles.tab, { backgroundColor: tab === 'Sent' ? PURPLE : C.card, borderColor: tab === 'Sent' ? PURPLE : C.border }]}><Text style={[styles.tabText, { color: tab === 'Sent' ? '#fff' : C.sub }]}>Sent</Text><View style={[styles.badge, { backgroundColor: tab === 'Sent' ? 'rgba(255,255,255,0.25)' : C.card2 }]}><Text style={[styles.badgeText, { color: tab === 'Sent' ? '#fff' : C.sub }]}>{sent.length}</Text></View></TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <View style={[styles.search, { backgroundColor: C.card, borderWidth: 1, borderColor: C.border }]}><Ionicons name="search" size={18} color={C.sub} /><TextInput value={search} onChangeText={setSearch} placeholder="Search requests..." placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} autoCapitalize="none" selectionColor={PURPLE} />{search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={C.sub} /></TouchableOpacity>}</View>
        {tab === 'Received' && received.length > 0 && <TouchableOpacity onPress={onConfirmAll} style={[styles.confirmAll, { backgroundColor: isDark ? '#1A3A1A' : '#E6F7E6' }]}><Text style={styles.confirmAllText}>Confirm All ✓</Text></TouchableOpacity>}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}>
        {filtered.map(u => (
          <View key={u.id} style={[styles.card, { backgroundColor: C.card2, borderColor: C.border }]}>
            <TouchableOpacity onPress={() => openUser(u)} style={{ flexDirection: 'row', flex: 1, alignItems: 'center', gap: 12 }}>
              <View style={[styles.avatarRing, { borderColor: PURPLE }]}><View style={[styles.avatar, { backgroundColor: u.color }]}><Text style={styles.avatarText}>{u.name[0]}</Text></View><View style={[styles.onlineDot, { borderColor: isDark ? '#000' : '#fff' }]} /></View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={[styles.name, { color: C.text }]}>{u.name}</Text>{u.verified && <Ionicons name="checkmark-circle" size={15} color="#A78BFA" />}</View>
                <Text style={[styles.user, { color: C.sub }]}>{u.username} • {u.time} ago</Text>
                <Text style={[styles.bio, { color: C.sub }]} numberOfLines={1}>{u.bio}</Text>
                {u.mutual ? <Text style={[styles.mutual, { color: isDark ? '#A78BFA' : PURPLE }]}>👥 {u.mutual} • Follows you</Text> : null}
              </View>
            </TouchableOpacity>
            {tab === 'Received' ? (
              <View style={{ gap: 7 }}><TouchableOpacity onPress={() => onConfirm(u)} style={[styles.confirmBtn, { backgroundColor: PURPLE }]}><Text style={styles.confirmText}>Confirm</Text></TouchableOpacity><TouchableOpacity onPress={() => onDelete(u)} style={[styles.deleteBtn, { borderColor: C.border }]}><Text style={[styles.deleteText, { color: C.sub }]}>Delete</Text></TouchableOpacity></View>
            ) : (
              <TouchableOpacity onPress={() => onCancel(u)} style={[styles.deleteBtn, { borderColor: C.border }]}><Text style={[styles.deleteText, { color: C.sub }]}>Cancel</Text></TouchableOpacity>
            )}
          </View>
        ))}
        {filtered.length === 0 && (
          <View style={[styles.emptyBox, { backgroundColor: C.card2, borderColor: C.border }]}><View style={[styles.emptyIcon, { backgroundColor: isDark ? 'rgba(124,58,237,0.15)' : '#F3EFFF' }]}><Ionicons name="checkmark-done" size={32} color="#A78BFA" /></View><Text style={[styles.emptyTitle, { color: C.text }]}>All Clear! 🎉</Text><Text style={[styles.emptySub, { color: C.sub }]}>Koi pending request nahi hai!</Text></View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1 },
  topGlow: { backgroundColor: isDark ? '#150826' : '#F3EFFF', borderBottomLeftRadius: 28, borderBottomRightRadius: 28, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: isDark ? '#2A1450' : '#E9D5FF' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 21, fontWeight: '900' },
  subTitle: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF', marginHorizontal: 16, marginTop: 14, borderRadius: 16, paddingVertical: 12, borderWidth: 1, borderColor: isDark ? 'transparent' : '#E9D5FF' },
  statBox: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 17, fontWeight: '900' },
  statLabel: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  statDiv: { width: 1, height: 30 },
  tabWrap: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 14 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderRadius: 14, paddingVertical: 11 },
  tabText: { fontWeight: '800', fontSize: 14 },
  badge: { borderRadius: 10, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  searchRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginVertical: 12, alignItems: 'center' },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11 },
  searchInput: { flex: 1, fontSize: 14 },
  confirmAll: { borderWidth: 1, borderColor: '#22C55E', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11 },
  confirmAllText: { color: '#4ADE80', fontSize: 12, fontWeight: '800' },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 18, padding: 12, marginBottom: 10 },
  avatarRing: { padding: 2, borderRadius: 30, borderWidth: 2 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#22C55E', borderWidth: 2 },
  name: { fontSize: 15, fontWeight: '800' },
  user: { fontSize: 12, marginTop: 1 },
  bio: { fontSize: 12, marginTop: 1 },
  mutual: { fontSize: 11, fontWeight: '700', marginTop: 3 },
  confirmBtn: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, minWidth: 86, alignItems: 'center' },
  confirmText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  deleteBtn: { backgroundColor: 'transparent', borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, minWidth: 86, alignItems: 'center' },
  deleteText: { fontSize: 13, fontWeight: '700' },
  emptyBox: { alignItems: 'center', marginTop: 40, borderRadius: 20, padding: 24, borderWidth: 1 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '900', marginTop: 12 },
  emptySub: { fontSize: 13, textAlign: 'center', marginTop: 6 },
});
