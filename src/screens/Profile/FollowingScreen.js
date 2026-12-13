// File: screens/FollowingScreen.js - FINAL FIXED - Backend + Store MERGE - Profile count + Andar list dono saath chalenge
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, FlatList, Alert, Vibration, Platform, RefreshControl, Modal, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { getMyFollowing, subscribeFollowing, unfollowMyFollowing, syncFromBackend, getFollowingCount, loadFollowingFromPhone } from '../../FollowingStore';
import { getProfile } from '../../ProfileStore';
import { API_URL } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';
const GREEN = '#22C55E';
const KNOWN_USERS = {
  'sneha.patel': { name: 'Sneha Patel', bio: 'Dancer | Reels ❤️', color: '#F59E0B', followersCount: 1200, verified: true },
  'vikash.kumar': { name: 'Vikash Kumar', bio: 'Fitness | Gym 💪', color: '#22C55E', followersCount: 1200, verified: false },
  'aarav.sharma': { name: 'Aarav Sharma', bio: 'Photographer | Delhi 📸', color: '#7C3AED', followersCount: 3200, verified: true },
  'priya.verma': { name: 'Priya Verma', bio: 'Travel • Food ✈️', color: '#EC4899', followersCount: 1800, verified: false },
  'sahil_07': { name: 'Sahil', bio: 'Mountain vibes', color: '#06B6D4', followersCount: 2100, verified: false },
  'sahil': { name: 'Sahil', bio: 'Mountain vibes', color: '#06B6D4', followersCount: 2100, verified: false },
  'tech.world': { name: 'Tech World', bio: 'Tech News • 128 Posts', color: '#7C3AED', followersCount: 45200, verified: true },
  'rohan.mehta': { name: 'Rohan Mehta', bio: 'Vlogger • Mumbai', color: '#EF4444', followersCount: 31000, verified: true },
  'ananya.sharma': { name: 'Ananya Sharma', bio: 'Travel • Creator', color: '#EC4899', followersCount: 22000, verified: true },
  'priya.sharma': { name: 'Priya Sharma', bio: 'Fashion • Lifestyle', color: '#9333EA', followersCount: 9100, verified: true },
  'kabir.joshi': { name: 'Kabir Joshi', bio: 'Tech • Coder', color: '#22C55E', followersCount: 15000, verified: false },
  'diya.patel': { name: 'Diya Patel', bio: 'Food • Travel', color: '#F97316', followersCount: 18400, verified: false },
  'arjun.beats': { name: 'Arjun Beats', bio: 'Music Producer • Beats', color: '#06B6D4', followersCount: 8900, verified: false },
};
const COLORS = ['#F59E0B', '#22C55E', '#7C3AED', '#EC4899', '#06B6D4', '#EF4444', '#9333EA', '#F97316'];
const colorFor = (username) => {
  const key = String(username || '').toLowerCase();
  if (KNOWN_USERS[key]) return KNOWN_USERS[key].color;
  let h = 0; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
};
const prettyName = (name, username) => {
  if (name && name !== username && !name.includes('.') && name !== String(username).replace('@', '')) return name;
  const clean = String(username || name || '').replace('@', '');
  return clean.split(/[._\s]+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || 'User';
};
const normalizeUser = (u, i = 0) => {
  if (typeof u === 'string') {
    const clean = u.replace('@', '').toLowerCase(); const known = KNOWN_USERS[clean];
    return { id: `follow_${clean.replace(/[^a-z0-9]/g, '_')}`, name: known ? known.name : prettyName(clean, clean), username: '@' + clean, bio: known ? known.bio : 'Following', color: known ? known.color : colorFor(clean), verified: known ? !!known.verified : false, followersCount: known ? known.followersCount : 0, avatarUri: null };
  }
  const username = u.username || u.handle || u.name || `user_${i}`;
  const clean = String(username).replace('@', '').toLowerCase(); const known = KNOWN_USERS[clean];
  const rawName = u.name || u.fullName || clean; const isNameBad = String(rawName).toLowerCase() === clean || String(rawName).includes('.');
  return { id: u.id || `follow_${clean.replace(/[^a-z0-9]/g, '_')}`, name: known ? known.name : (isNameBad ? prettyName(rawName, clean) : rawName), username: '@' + clean, bio: (u.bio && u.bio !== 'Following') ? u.bio : (known ? known.bio : 'Following'), color: (u.color && u.color !== '#7C3AED') ? u.color : (known ? known.color : colorFor(clean)), verified: u.verified !== undefined ? !!u.verified : (known ? !!known.verified : false), followersCount: u.followersCount || u.followers || (known ? known.followersCount : 0), avatarUri: u.avatarUri || u.avatar || u.photo || u.image || u.profilePic || null };
};
// ✅ FIX - MERGE helper - Backend + Store dono ko milao, kisi ko udao mat, duplicate nahi banega
const mergeUsers = (a, b) => {
  const map = new Map();
  [...(a || []), ...(b || [])].forEach(u => {
    const n = normalizeUser(u);
    const k = String(n.username || '').replace('@', '').toLowerCase();
    if (k) { if (!map.has(k)) map.set(k, n); }
  });
  return [...map.values()];
};

export default function FollowingScreen({ navigation, route }) {
  const theme = useTheme() || {};
  const themeC = theme?.C || theme?.colors || {};
  const PURPLE = themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : true);
  const C = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', border: isDark ? '#23232E' : '#E5E5EA', purple: PURPLE };
  const styles = makeStyles(isDark, PURPLE, C);
  const profileName = route?.params?.userName || route?.params?.name || 'User';
  const targetHandle = String(route?.params?.username || route?.params?.handle || route?.params?.userId || route?.params?.userName || '').replace('@', '').toLowerCase();
  const isOwnProfile = route?.params?.isOwnProfile !== false; // ✅ Apni profile hai to Store bhi use karo, dusre ki hai to sirf backend
  const [me, setMe] = useState('');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('Default');
  const [showSort, setShowSort] = useState(false);
  const [users, setUsers] = useState(() => (getMyFollowing() || []).map(normalizeUser));
  const usersRef = React.useRef(users); usersRef.current = users;

  useEffect(() => {
    (async () => {
      try {
        const p = getProfile?.();
        if (p?.username) { setMe(String(p.username).replace('@', '')); return; }
        const s = await AsyncStorage.getItem('nexo_user');
        if (s) { const u = JSON.parse(s); const un = u?.user?.username || u?.username; if (un) { setMe(String(un).replace('@', '')); return; } }
        const s2 = await AsyncStorage.getItem('user');
        if (s2) { const u = JSON.parse(s2); const un = u?.user?.username || u?.username; if (un) { setMe(String(un).replace('@', '')); return; } }
      } catch {}
    })();
  }, []);

  // ✅ FIX - BACKEND + STORE MERGE - Backend se aaye to Store wala mat udao
  const loadBackend = useCallback(async () => {
    const who = targetHandle || me;
    if (!who) { setLoading(false); return; }
    try {
      // Apni profile hai to pehle Store wala dikhao - turant dikhega, backend ka wait nahi
      if (isOwnProfile) {
        try { await loadFollowingFromPhone(); const storeList = getMyFollowing() || []; if (storeList.length) setUsers(prev => mergeUsers(prev, storeList)); } catch {}
      }
      const res = await fetch(`${API_URL}/users/${who}/following`).catch(() => null);
      if (!res?.ok) { setLoading(false); return; }
      const json = await res.json().catch(() => ({}));
      const list = json?.following || json?.users || (Array.isArray(json) ? json : []);
      if (Array.isArray(list)) {
        if (isOwnProfile) {
          // ✅ MERGE - Backend + Store + Pehle wali list, teeno milao
          setUsers(prev => mergeUsers(mergeUsers(prev, list), getMyFollowing() || []));
        } else {
          // ✅ Dusre ki profile - Sirf backend, mera Store uspe mat milao
          setUsers(list.map(normalizeUser));
        }
      }
    } catch {}
    setLoading(false);
  }, [targetHandle, me, isOwnProfile]);

  useEffect(() => { loadBackend(); }, [loadBackend]);
  useFocusEffect(useCallback(() => { loadBackend(); }, [loadBackend]));

  // ✅ FIX - Store se naya Follow aaye to turant list me jod do, purani list mat rakho
  useEffect(() => {
    if (!isOwnProfile) return; // Dusre ki profile me mera Store mat suno
    const unsub = subscribeFollowing((list) => {
      if (!list?.length && usersRef.current.length > 0) return; // Store khali hua to list mat udao
      setUsers(prev => mergeUsers(prev, list || []));
    });
    return () => { try { unsub(); } catch {} };
  }, [isOwnProfile]);

  const vibrate = () => { if (Platform.OS !== 'web') Vibration.vibrate(10); };

  // ✅ FIX - goBack kabhi count kam nahi karega - Profile ka 1 wapas 0 nahi hoga
  const goBack = useCallback(() => {
    const storeCount = isOwnProfile ? getFollowingCount() : usersRef.current.length;
    const finalFollowing = Math.max(usersRef.current.length, storeCount, Number(route?.params?.followingCount || route?.params?.count || 0) || 0);
    const finalFollowers = route?.params?.followersCount ?? route?.params?.followers ?? null;
    if (route?.params?.onFollowingChange) route.params.onFollowingChange(finalFollowing);
    if (route?.params?.onGoBack) route.params.onGoBack({ followers: finalFollowers, following: finalFollowing, followersCount: finalFollowers, followingCount: finalFollowing });
    if (navigation?.canGoBack?.()) navigation.goBack();
    else navigation?.navigate('Profile');
  }, [navigation, route, isOwnProfile]);

  const onRefresh = useCallback(async () => { setRefreshing(true); await loadBackend(); setRefreshing(false); }, [loadBackend]);

  // ✅ FIX - Unfollow - Backend + Store dono se hatao, phir sync se wapas na aaye
  const unfollow = useCallback((user) => {
    Alert.alert('Unfollow?', `Unfollow ${user.name}?\nYou will no longer see their posts.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unfollow', style: 'destructive', onPress: async () => {
          vibrate();
          const backup = [...usersRef.current];
          // 1. Pehle UI + Store se hatao - turant gayab dikhega
          setUsers(prev => prev.filter(u => u.id !== user.id));
          try { await unfollowMyFollowing(user); } catch {}
          try {
            const from = me || targetHandle;
            const target = String(user.username || '').replace('@', '');
            const res = await fetch(`${API_URL}/users/${target}/unfollow`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from, willFollow: false, action: 'unfollow' }) });
            const json = await res.json().catch(() => ({}));
            // ✅ Backend ne mana kiya to hi wapas lao, warna mat lao - pehle har baar wapas aa jata tha
            if (res && !res.ok && json?.success === false) throw new Error(json?.message || 'Backend me unfollow nahi hua');
            // ✅ syncFromBackend yahan mat chalao - wo backend ki purani list se wapas jod dega
          } catch (e) {
            setUsers(backup);
            // Store me bhi wapas jod do taaki Profile me bhi wapas aaye
            try { const { toggleFollowUser } = require('../../FollowingStore'); await toggleFollowUser(user, true).catch(() => {}); } catch {}
            Alert.alert('Unfollow nahi hua', e?.message || 'Backend band hai, dobara try karo.');
          }
        }
      },
    ]);
  }, [me, targetHandle]);

  const filtered = useMemo(() => {
    let l = [...users];
    if (search.trim()) { const q = search.toLowerCase(); l = l.filter(u => (u.name + u.username + u.bio).toLowerCase().includes(q)); }
    if (sort === 'Name A-Z') l.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'Name Z-A') l.sort((a, b) => b.name.localeCompare(a.name));
    if (sort === 'Most Followers') l.sort((a, b) => (b.followersCount || 0) - (a.followersCount || 0));
    return l;
  }, [users, search, sort]);
  const formatCount = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : `${n}`;
  const renderItem = ({ item, index }) => (
    <View style={styles.row}>
      <TouchableOpacity onPress={() => navigation?.navigate?.('UserProfile', { userId: item.id, username: item.username, name: item.name })} style={styles.rowLeft}>
        {item.avatarUri ? (<Image source={{ uri: item.avatarUri }} style={styles.avatarImg} />) : (<View style={[styles.avatar, { backgroundColor: item.color }]}><Text style={styles.avatarText}>{String(item.name || '?').charAt(0).toUpperCase()}</Text>{item.verified && <View style={styles.verifiedBadge}><Ionicons name="checkmark" size={10} color="#fff" /></View>}</View>)}
        <View style={styles.textBox}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Text style={[styles.name, { color: C.text }]} numberOfLines={1}>{item.name}</Text>{item.verified && <Ionicons name="checkmark-circle" size={16} color={PURPLE} />}</View><Text style={[styles.username, { color: C.sub }]} numberOfLines={1}>{item.username} • #{String(index + 1).padStart(2, '0')} • {item.username.replace('@', '')}</Text><Text style={[styles.bio, { color: C.sub }]} numberOfLines={1}>{item.bio} • {formatCount(item.followersCount)} followers</Text><Text style={[styles.mutual, { color: GREEN }]}>● Following</Text></View>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => unfollow(item)} style={[styles.followBtn, { borderColor: C.border }]}><Text style={[styles.followText, { color: C.text }]}>Following</Text></TouchableOpacity>
    </View>
  );
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}><TouchableOpacity onPress={goBack} style={styles.iconBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity><View style={{ flex: 1, alignItems: 'center' }}><Text style={[styles.headerTitle, { color: C.text }]}>Following</Text><Text style={[styles.headerSub, { color: C.sub }]}>{formatCount(users.length)} Following • {profileName}</Text></View><TouchableOpacity onPress={() => setShowSort(true)} style={styles.iconBtn}><Ionicons name="options-outline" size={22} color={C.text} /></TouchableOpacity></View>
      <View style={[styles.searchBox, { backgroundColor: C.card, borderWidth: 1, borderColor: C.border }]}><Ionicons name="search" size={18} color={C.sub} /><TextInput value={search} onChangeText={setSearch} placeholder="Search following by name, username..." placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} autoCapitalize="none" autoCorrect={false} selectionColor={PURPLE} />{search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={C.sub} /></TouchableOpacity>}</View>
      <FlatList data={filtered} keyExtractor={i => i.id} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />} ListHeaderComponent={<Text style={[styles.listTitle, { color: C.sub }]}>{search.trim() ? `SEARCH RESULTS • ${filtered.length} FOUND` : `ALL FOLLOWING • ${users.length} • SORT: ${sort.toUpperCase()}`}</Text>} ListEmptyComponent={<View style={{ padding: 30, alignItems: 'center' }}><Text style={{ fontSize: 40 }}>🔍</Text><Text style={[styles.emptyTitle, { color: C.text }]}>{loading ? 'Loading...' : 'No following found'}</Text><Text style={[styles.emptySub, { color: C.sub }]}>{loading ? 'Backend se Following aa rahi hai...' : 'Kisi ko Follow karo, wo yaha dikhega'}</Text></View>} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }} showsVerticalScrollIndicator={false} initialNumToRender={20} maxToRenderPerBatch={20} windowSize={10} renderItem={renderItem} />
      <Modal visible={showSort} transparent animationType="fade" onRequestClose={() => setShowSort(false)}><TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={() => setShowSort(false)}><View style={[styles.modalCard, { backgroundColor: C.card }]}><Text style={[styles.modalTitle, { color: C.text }]}>Sort Following</Text>{['Default', 'Name A-Z', 'Name Z-A', 'Most Followers'].map(s => (<TouchableOpacity key={s} onPress={() => { setSort(s); setShowSort(false); }} style={styles.modalRow}><Text style={[styles.modalText, { color: C.text }]}>{s}</Text>{sort === s && <Ionicons name="checkmark" size={20} color={PURPLE} />}</TouchableOpacity>))}</View></TouchableOpacity></Modal>
    </SafeAreaView>
  );
}
const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1 }, header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 }, iconBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }, headerTitle: { fontSize: 20, fontWeight: '800' }, headerSub: { fontSize: 12, marginTop: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, marginHorizontal: 16, marginBottom: 8 }, searchInput: { flex: 1, fontSize: 14 }, listTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 6, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 12 }, rowLeft: { flexDirection: 'row', flex: 1, alignItems: 'center', gap: 12, minWidth: 0 }, textBox: { flex: 1, flexShrink: 1, minWidth: 0 },
  avatar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, avatarImg: { width: 54, height: 54, borderRadius: 27, flexShrink: 0, backgroundColor: '#1A1A26' }, avatarText: { color: '#fff', fontSize: 28, fontWeight: '900', lineHeight: 30, textAlign: 'center', textTransform: 'uppercase' }, verifiedBadge: { position: 'absolute', bottom: 0, right: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: isDark ? '#000' : '#fff' },
  name: { fontSize: 16, fontWeight: '700', flexShrink: 1 }, username: { fontSize: 12, marginTop: 1 }, bio: { fontSize: 12, marginTop: 1 }, mutual: { fontSize: 11, marginTop: 2, fontWeight: '600' }, followBtn: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, minWidth: 96, alignItems: 'center', flexShrink: 0 }, followText: { fontSize: 13, fontWeight: '800' },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 10 }, emptySub: { fontSize: 13, marginTop: 4, textAlign: 'center' }, modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }, modalCard: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 30 }, modalTitle: { fontSize: 17, fontWeight: '800', marginBottom: 8 }, modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 }, modalText: { fontSize: 15, fontWeight: '600' },
});