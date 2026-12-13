// File: src/screens/Profile/SentRequests.js
// INFINITY LEVEL - Star se End tak! - Pura Worked Code - THEME FIX ONLY
import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Vibration, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

const FALLBACK_PURPLE = '#7C3AED';
const PINK = '#EC4899';

export default function SentRequests({ navigation, route }) {
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : false);
  const PURPLE = themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const C = { bg: isDark ? '#000000' : '#FFFFFF', card: isDark ? '#1C1C1E' : '#F2F2F7', card2: isDark ? '#111111' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#888888' : '#5A5A5E', border: isDark ? '#2A1450' : '#E5E5EA', purple: PURPLE };
  const styles = makeStyles(isDark, PURPLE, C);

  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('Sent');

  const passedSent = route?.params?.sent || route?.params?.sentRequests || null;
  const passedReceived = route?.params?.requests || route?.params?.received || null;

  const [sent, setSent] = useState(() => {
    if (passedSent && passedSent.length > 0) return passedSent;
    return [
      { id: 's1', name: 'Rohan Mehta', username: '@rohan.mehta', bio: 'Photographer 📸 | Mumbai', color: '#7C3AED', time: '1d', verified: true, mutual: '12 mutual' },
      { id: 's2', name: 'Tech World', username: '@tech.world', bio: 'Tech News Daily 🤖', color: '#0EA5E9', time: '2d', verified: true, mutual: '45 mutual' },
      { id: 's3', name: 'Travel Diaries', username: '@travel.diaries', bio: 'Travel the world ✈️', color: '#EC4899', time: '2d', verified: true, mutual: '21 mutual' },
      { id: 's4', name: 'Priya Verma', username: '@priya.verma', bio: 'Travel • Food • Life ✈️', color: '#F59E0B', time: '3d', verified: false, mutual: '8 mutual' },
      { id: 's5', name: 'Aman Singh', username: '@aman.singh', bio: 'Coder | Builder 💻', color: '#10B981', time: '4d', verified: false, mutual: '5 mutual' },
      { id: 's6', name: 'Sneha Patel', username: '@sneha.patel', bio: 'Dancer | Reels ❤️', color: '#8B5CF6', time: '5d', verified: true, mutual: '18 mutual' },
    ];
  });

  const [received, setReceived] = useState(() => {
    if (passedReceived && passedReceived.length > 0) return passedReceived;
    return [
      { id: 'r1', name: 'Aarav Sharma', username: '@aarav.sharma', bio: 'Photographer | Delhi 📸', color: '#7C3AED', time: '2m', verified: true, mutual: '12 mutual' },
      { id: 'r2', name: 'Priya Verma', username: '@priya.verma', bio: 'Travel • Food ✈️', color: '#EC4899', time: '15m', verified: false, mutual: '8 mutual' },
      { id: 'r3', name: 'Aman Singh', username: '@aman.singh', bio: 'Coder 💻', color: '#0EA5E9', time: '1h', verified: false, mutual: '5 mutual' },
      { id: 'r4', name: 'Sneha Patel', username: '@sneha.patel', bio: 'Dancer ❤️', color: '#F59E0B', time: '2h', verified: true, mutual: '21 mutual' },
      { id: 'r5', name: 'Vikash Kumar', username: '@vikash.kumar', bio: 'Fitness 💪', color: '#10B981', time: '5h', verified: false, mutual: '3 mutual' },
    ];
  });

  const vibrate = () => { if (Platform.OS !== 'web') Vibration.vibrate(8); };

  const onCancel = (u) => {
    vibrate();
    Alert.alert('Cancel Request?', `${u.name} ko bheji hui request cancel kar du?`, [
      { text: 'No', style: 'cancel' },
      { text: 'Yes, Cancel', style: 'destructive', onPress: () => setSent(prev => prev.filter(x => x.id !== u.id)) },
    ]);
  };

  const onConfirm = (u) => { vibrate(); setReceived(prev => prev.filter(x => x.id !== u.id)); };
  const onDelete = (u) => {
    vibrate();
    Alert.alert('Delete Request?', `${u.name} ki request delete kar du?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => setReceived(prev => prev.filter(x => x.id !== u.id)) },
    ]);
  };

  const onCancelAll = () => {
    Alert.alert('Cancel All?', `${sent.length} saari sent requests cancel kar du?`, [
      { text: 'No', style: 'cancel' },
      { text: 'Cancel All', style: 'destructive', onPress: () => setSent([]) },
    ]);
  };

  const onConfirmAll = () => {
    Alert.alert('Confirm All?', `${received.length} saari requests confirm kar du?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm All', onPress: () => setReceived([]) },
    ]);
  };

  const openUser = (u) => {
    const clean = (u.username || '').replace('@', '');
    try { navigation.navigate('UserProfile', { username: clean, name: u.name, user: u.name, avatar: null }); } catch(e) {}
  };

  const list = tab === 'Sent' ? sent : received;
  const filtered = useMemo(() => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(u => (u.name + u.username + u.bio).toLowerCase().includes(q));
  }, [list, search]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topGlow}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}><Text style={styles.title}>Sent Requests ⭐</Text><Text style={styles.subTitle}>{sent.length} sent • {received.length} received • Infinity Level ∞</Text></View>
          <TouchableOpacity onPress={() => navigation.navigate('Followers')} style={styles.iconBtn}><Ionicons name="ellipsis-vertical" size={20} color="#fff" /></TouchableOpacity>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statBox}><Text style={styles.statNum}>{sent.length}</Text><Text style={styles.statLabel}>Sent ⭐</Text></View>
          <View style={styles.statDiv} />
          <View style={styles.statBox}><Text style={[styles.statNum, { color: '#F472B6' }]}>{received.length}</Text><Text style={styles.statLabel}>Received</Text></View>
          <View style={styles.statDiv} />
          <View style={styles.statBox}><Text style={styles.statNum}>∞</Text><Text style={styles.statLabel}>Infinity</Text></View>
        </View>
        <View style={styles.starStrip}>
          <Text style={styles.starText}>⭐ ⭐ ⭐  STAR TO END  •  INFINITY LEVEL  ⭐ ⭐ ⭐</Text>
        </View>
      </View>
      <View style={styles.tabWrap}>
        <TouchableOpacity onPress={() => { vibrate(); setTab('Sent'); }} style={[styles.tab, tab === 'Sent' && styles.tabActive]}><Text style={[styles.tabText, tab === 'Sent' && styles.tabTextActive]}>Sent</Text><View style={[styles.badge, tab === 'Sent' && styles.badgeActive]}><Text style={[styles.badgeText, tab === 'Sent' && styles.badgeTextActive]}>{sent.length}</Text></View></TouchableOpacity>
        <TouchableOpacity onPress={() => { vibrate(); setTab('Received'); }} style={[styles.tab, tab === 'Received' && styles.tabActivePink]}><Text style={[styles.tabText, tab === 'Received' && styles.tabTextActive]}>Received</Text><View style={[styles.badge, tab === 'Received' && styles.badgeActive]}><Text style={[styles.badgeText, tab === 'Received' && styles.badgeTextActive]}>{received.length}</Text></View></TouchableOpacity>
      </View>
      <View style={styles.searchRow}>
        <View style={styles.search}><Ionicons name="search" size={18} color={C.sub} /><TextInput value={search} onChangeText={setSearch} placeholder={tab === 'Sent' ? 'Search sent requests...' : 'Search received requests...'} placeholderTextColor={C.sub} style={styles.searchInput} autoCapitalize="none" />{search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={C.sub} /></TouchableOpacity>}</View>
        {tab === 'Sent' && sent.length > 0 && <TouchableOpacity onPress={onCancelAll} style={styles.cancelAll}><Text style={styles.cancelAllText}>Cancel All</Text></TouchableOpacity>}
        {tab === 'Received' && received.length > 0 && <TouchableOpacity onPress={onConfirmAll} style={styles.confirmAll}><Text style={styles.confirmAllText}>Confirm All ✓</Text></TouchableOpacity>}
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}>
        {filtered.map(u => (
          <View key={u.id} style={styles.card}>
            <TouchableOpacity onPress={() => openUser(u)} style={{ flexDirection: 'row', flex: 1, alignItems: 'center', gap: 12 }}>
              <View style={styles.avatarRing}><View style={[styles.avatar, { backgroundColor: u.color }]}><Text style={styles.avatarText}>{u.name[0]}</Text></View><View style={styles.onlineDot} /></View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={styles.name}>{u.name}</Text>{u.verified && <Ionicons name="checkmark-circle" size={15} color="#A78BFA" />}</View>
                <Text style={styles.user}>{u.username} • {u.time} ago</Text>
                <Text style={styles.bio} numberOfLines={1}>{u.bio}</Text>
                {u.mutual ? <Text style={styles.mutual}>👥 {u.mutual} • {tab === 'Sent' ? 'Waiting for Accept' : 'Follows you'}</Text> : null}
              </View>
            </TouchableOpacity>
            {tab === 'Sent' ? (
              <TouchableOpacity onPress={() => onCancel(u)} style={styles.cancelBtn}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
            ) : (
              <View style={{ gap: 7 }}><TouchableOpacity onPress={() => onConfirm(u)} style={styles.confirmBtn}><Text style={styles.confirmText}>Confirm</Text></TouchableOpacity><TouchableOpacity onPress={() => onDelete(u)} style={styles.deleteBtn}><Text style={styles.deleteText}>Delete</Text></TouchableOpacity></View>
            )}
          </View>
        ))}
        {filtered.length === 0 && (
          <View style={styles.emptyBox}><View style={styles.emptyIcon}><Ionicons name="checkmark-done" size={32} color="#A78BFA" /></View><Text style={styles.emptyTitle}>All Clear! 🎉</Text><Text style={styles.emptySub}>{tab === 'Sent' ? 'Koi pending sent request nahi hai!' : 'Koi pending received request nahi hai!'}</Text></View>
        )}
        <View style={styles.noteBox}>
          <Ionicons name="alert-circle-outline" size={20} color={PURPLE} />
          <Text style={styles.noteText}>You can cancel a request anytime. ⭐ Infinity Level!</Text>
        </View>
        <Text style={styles.footer}>⭐ STAR TO END • INFINITY LEVEL • NEXO ⭐</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  topGlow: { backgroundColor: isDark ? '#150826' : '#7C3AED', borderBottomLeftRadius: 28, borderBottomRightRadius: 28, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: isDark ? '#2A1450' : '#E5E5EA' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 21, fontWeight: '900' },
  subTitle: { color: isDark ? '#A78BFA' : '#E9D5FF', fontSize: 12, fontWeight: '600', marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.22)', marginHorizontal: 16, marginTop: 14, borderRadius: 16, paddingVertical: 12 },
  statBox: { flex: 1, alignItems: 'center' },
  statNum: { color: '#fff', fontSize: 17, fontWeight: '900' },
  statLabel: { color: isDark ? '#C4B5FD' : '#FFFFFF', fontSize: 11, fontWeight: '600', marginTop: 1 },
  statDiv: { width: 1, height: 30, backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.4)' },
  starStrip: { backgroundColor: isDark ? 'rgba(124,58,237,0.20)' : 'rgba(255,255,255,0.22)', borderWidth: 1, borderColor: isDark ? PURPLE : '#fff', marginHorizontal: 16, marginTop: 12, borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
  starText: { color: isDark ? '#E9D5FF' : '#fff', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  tabWrap: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 14 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingVertical: 11 },
  tabActive: { backgroundColor: PURPLE, borderColor: PURPLE },
  tabActivePink: { backgroundColor: PINK, borderColor: PINK },
  tabText: { color: C.sub, fontWeight: '800', fontSize: 14 },
  tabTextActive: { color: '#fff' },
  badge: { backgroundColor: isDark ? '#333' : '#E5E5EA', borderRadius: 10, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  badgeText: { color: isDark ? '#DDD' : '#111', fontSize: 11, fontWeight: '800' },
  badgeTextActive: { color: '#fff' },
  searchRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginVertical: 12, alignItems: 'center' },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, borderWidth: 1, borderColor: C.border },
  searchInput: { flex: 1, color: C.text, fontSize: 14 },
  cancelAll: { backgroundColor: isDark ? '#2A1111' : '#FFE9E9', borderWidth: 1, borderColor: '#FF3B30', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11 },
  cancelAllText: { color: '#FF6B6B', fontSize: 12, fontWeight: '800' },
  confirmAll: { backgroundColor: isDark ? '#1A3A1A' : '#E6F7E6', borderWidth: 1, borderColor: '#22C55E', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11 },
  confirmAllText: { color: '#4ADE80', fontSize: 12, fontWeight: '800' },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card2, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 12, marginBottom: 10 },
  avatarRing: { padding: 2, borderRadius: 30, borderWidth: 2, borderColor: PURPLE },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#22C55E', borderWidth: 2, borderColor: isDark ? '#000' : '#fff' },
  name: { color: C.text, fontSize: 15, fontWeight: '800' },
  user: { color: C.sub, fontSize: 12, marginTop: 1 },
  bio: { color: C.sub, fontSize: 12, marginTop: 1 },
  mutual: { color: '#A78BFA', fontSize: 11, fontWeight: '700', marginTop: 3 },
  cancelBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.border, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, minWidth: 86, alignItems: 'center' },
  cancelText: { color: C.text, fontSize: 13, fontWeight: '700' },
  confirmBtn: { backgroundColor: PURPLE, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, minWidth: 86, alignItems: 'center' },
  confirmText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  deleteBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.border, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, minWidth: 86, alignItems: 'center' },
  deleteText: { color: C.text, fontSize: 13, fontWeight: '700' },
  emptyBox: { alignItems: 'center', marginTop: 20, backgroundColor: C.card2, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: C.border },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(124,58,237,0.15)', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: C.text, fontSize: 18, fontWeight: '900', marginTop: 12 },
  emptySub: { color: C.sub, fontSize: 13, textAlign: 'center', marginTop: 6 },
  noteBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: isDark ? 'rgba(124,58,237,0.10)' : '#F3EFFF', borderWidth: 1, borderColor: PURPLE, borderRadius: 12, padding: 12, marginTop: 6 },
  noteText: { color: isDark ? '#A78BFA' : PURPLE, fontSize: 13, flex: 1 },
  footer: { color: C.sub, fontSize: 11, fontWeight: '800', textAlign: 'center', marginTop: 16, letterSpacing: 1 },
});
