// File: screens/UserFollowingScreen.js - FULL FIXED - Backend Connected - Sirf Following - sahil_07 fallback + Own Unfollow fix
import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, FlatList, Alert, Vibration, Platform, RefreshControl, Modal, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getProfile } from '../../ProfileStore';
import { getFollowing, followUser } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';
const GREEN = '#22C55E';

const COLORS = ['#F59E0B', '#22C55E', '#7C3AED', '#EC4899', '#06B6D4', '#EF4444', '#9333EA', '#F97316'];
const colorFor = (username) => {
  const key = String(username || '').toLowerCase();
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
};

const prettyName = (name, username) => {
  const n = String(name || '').trim();
  if (n && n.toLowerCase() !== String(username || '').replace(/@/g, '').toLowerCase()) return n;
  const clean = String(username || name || '').replace(/@/g, '');
  return clean.split(/[._\s]+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || 'User';
};

const normalizeUser = (u, i) => {
  if (typeof u === 'string') {
    const clean = String(u).replace(/@/g, '').toLowerCase();
    return { id: `follow_${clean.replace(/[^a-z0-9]/g, '_')}`, name: prettyName(clean, clean), username: '@' + clean, bio: 'Following', color: colorFor(clean), verified: false, followersCount: 0, followingCount: 0, avatarUri: null, photo: null };
  }
  const username = u.username || u.handle || u.name || `user_${i}`;
  const clean = String(username).replace(/@/g, '').toLowerCase();
  // FIX - followersCount / followingCount ka bracket fix - pehle Number(a ?? b ?? 0) me kabhi NaN aa jata tha
  const fc = Array.isArray(u.followers) ? u.followers.length : Number(u.followersCount ?? u.followers ?? 0);
  const foc = Array.isArray(u.following) ? u.following.length : Number(u.followingCount ?? u.following ?? 0);
  return {
    id: u.id || `follow_${clean.replace(/[^a-z0-9]/g, '_')}`,
    name: u.name || u.fullName || prettyName(clean, clean),
    username: '@' + clean,
    bio: u.bio || 'Following',
    color: u.color || colorFor(clean),
    verified: !!u.verified,
    followersCount: isNaN(fc) ? 0 : fc,
    followingCount: isNaN(foc) ? 0 : foc,
    avatarUri: u.photo || u.avatar || u.avatarUri || null,
    photo: u.photo || u.avatar || null,
  };
};

export default function UserFollowingScreen({ navigation, route }) {
  const theme = useTheme() || {};
  const themeC = theme?.C || theme?.colors || {};
  const PURPLE = themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : true);
  const C = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', border: isDark ? '#23232E' : '#E5E5EA', purple: PURPLE };
  const styles = makeStyles(isDark, PURPLE, C);

  // FIX 1 - Jis User ka Profile khola hai - Sahil ki Following dikhani hai
  // PEHLE: || 'sahil_07' tha - username khaali aaye to galat bande ki list dikhti thi
  // AB: || '' hai - khaali hai to khaali dikhega, sahil ki list nahi
  const profileName = route?.params?.userName || route?.params?.name || route?.params?.profileName || 'User';
  const profileUsername = String(route?.params?.username || route?.params?.user || route?.params?.handle || '').replace(/@/g, '').toLowerCase();

  // FIX - Me kaun hu - ProfileStore khaali ho to AsyncStorage se
  const [meHandle, setMeHandle] = useState(() => {
    try { const p = getProfile() || {}; return String(p.username || p.handle || '').replace(/@/g, '').trim().toLowerCase(); } catch { return ''; }
  });
  useEffect(() => {
    (async () => {
      if (meHandle) return;
      try {
        const p = getProfile() || {};
        if (p.username) { setMeHandle(String(p.username).replace(/@/g, '').toLowerCase()); return; }
        const s = await AsyncStorage.getItem('nexo_user');
        if (s) { const u = JSON.parse(s); const un = u?.user?.username || u?.username; if (un) { setMeHandle(String(un).replace(/@/g, '').toLowerCase()); return; } }
        const s2 = await AsyncStorage.getItem('user');
        if (s2) { const u = JSON.parse(s2); const un = u?.user?.username || u?.username; if (un) setMeHandle(String(un).replace(/@/g, '').toLowerCase()); }
      } catch {}
    })();
  }, [meHandle]);
  const myHandleWithAt = meHandle ? '@' + meHandle : '';
  // FIX - Kya MAIN apni hi Following dekh raha hu? - Own Unfollow ke liye chahiye
  const isOwnFollowing = !!meHandle && !!profileUsername && meHandle === profileUsername;

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('Default');
  const [showSort, setShowSort] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [users, setUsers] = useState(() => {
    const incoming = route?.params?.followingList || route?.params?.following || route?.params?.users || [];
    return (incoming || []).map(normalizeUser);
  });

  const [myFollowing, setMyFollowing] = useState([]);

  const fetchAll = useCallback(async (showLoader = false) => {
    if (!profileUsername) { setLoading(false); return; }
    if (showLoader) setLoading(true);
    try {
      const [fo, myFol] = await Promise.all([
        getFollowing('@' + profileUsername, myHandleWithAt).catch(() => []),
        meHandle ? getFollowing(myHandleWithAt, myHandleWithAt).catch(() => []) : Promise.resolve([]),
      ]);
      if (Array.isArray(fo)) setUsers(fo.map(normalizeUser));
      if (Array.isArray(myFol)) setMyFollowing(myFol.map(normalizeUser));
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, [profileUsername, meHandle, myHandleWithAt]);

  useFocusEffect(useCallback(() => {
    fetchAll(true);
  }, [fetchAll]));

  const vibrate = () => { if (Platform.OS !== 'web') Vibration.vibrate(10); };

  const isUserFollowing = useCallback((u) => {
    if (!u) return false;
    const un = String(u.username || '').toLowerCase().replace(/@/g, '');
    if (un && un === meHandle) return true;
    return myFollowing.some(f => String(f.username || '').toLowerCase().replace(/@/g, '') === un);
  }, [myFollowing, meHandle]);

  const goBack = useCallback(() => {
    if (navigation?.canGoBack?.()) navigation.goBack();
    else navigation?.navigate('UserProfile', { username: profileUsername, name: profileName });
  }, [navigation, profileUsername, profileName]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAll(false);
  }, [fetchAll]);

  // FIX 2 - Follow / Unfollow - BACKEND se
  // Dusre ki Following me Unfollow karo to list se MAT hatao - wo uski Following hai
  // APNI Following me Unfollow karo to list se HATAO - warna Unfollow ke baad bhi chipka rahega
  const onToggleFollow = useCallback(async (user) => {
    if (busyId === user.id) return;
    setBusyId(user.id); vibrate();
    const followingNow = isUserFollowing(user);
    const willFollow = !followingNow;
    const backup = myFollowing;
    const backupUsers = users;
    if (willFollow) setMyFollowing(prev => [...prev, normalizeUser(user, prev.length)]);
    else setMyFollowing(prev => prev.filter(x => String(x.username).toLowerCase().replace(/@/g, '') !== String(user.username).toLowerCase().replace(/@/g, '')));
    // FIX - Own Following me Unfollow hai to users se bhi turant hatao, backend confirm hone tak wait mat karo
    if (!willFollow && isOwnFollowing) {
      setUsers(prev => prev.filter(x => String(x.username).toLowerCase().replace(/@/g, '') !== String(user.username).toLowerCase().replace(/@/g, '')));
    }
    try {
      const res = await followUser(user.username, myHandleWithAt, willFollow);
      if (res && res.success === false) {
        setMyFollowing(backup);
        setUsers(backupUsers);
        Alert.alert('Follow nahi hua', res.message || 'User nahi mila');
        setBusyId(null); return;
      }
    } catch (e) {
      setMyFollowing(backup);
      setUsers(backupUsers);
      Alert.alert('Follow nahi hua', 'Backend band hai, dobara try karo.');
    }
    setTimeout(() => fetchAll(false), 400);
    setTimeout(() => setBusyId(null), 350);
  }, [busyId, isUserFollowing, myFollowing, users, isOwnFollowing, myHandleWithAt, fetchAll]);

  const filtered = useMemo(() => {
    let l = [...users];
    if (search.trim()) { const q = search.toLowerCase(); l = l.filter(u => (u.name + u.username + u.bio).toLowerCase().includes(q)); }
    if (sort === 'Name A-Z') l.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'Name Z-A') l.sort((a, b) => b.name.localeCompare(a.name));
    if (sort === 'Most Followers') l.sort((a, b) => (b.followersCount || 0) - (a.followersCount || 0));
    return l;
  }, [users, search, sort]);

  const formatCount = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : `${n}`;

  const renderItem = ({ item, index }) => {
    const followingNow = isUserFollowing(item);
    const isSelf = String(item.username).replace(/@/g, '').toLowerCase() === String(profileUsername).replace(/@/g, '').toLowerCase();
    const isMe = String(item.username).replace(/@/g, '').toLowerCase() === meHandle;
    return (
      <View style={styles.row}>
        <TouchableOpacity onPress={() => navigation?.navigate?.('UserProfile', { userId: item.id, username: item.username, name: item.name })} style={styles.rowLeft}>
          {item.avatarUri ? (
            <Image source={{ uri: item.avatarUri }} style={styles.avatarImg} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: item.color }]}>
              <Text style={styles.avatarText}>{String(item.name || '?').charAt(0).toUpperCase()}</Text>
              {item.verified && <View style={styles.verifiedBadge}><Ionicons name="checkmark" size={10} color="#fff" /></View>}
            </View>
          )}
          <View style={styles.textBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={[styles.name, { color: C.text }]} numberOfLines={1}>{item.name}</Text>
              {item.verified && <Ionicons name="checkmark-circle" size={16} color={PURPLE} />}
            </View>
            <Text style={[styles.username, { color: C.sub }]} numberOfLines={1}>{item.username} • #{String(index + 1).padStart(2, '0')} • {item.username.replace(/@/g, '')}</Text>
            <Text style={[styles.bio, { color: C.sub }]} numberOfLines={1}>{item.bio} • {formatCount(item.followersCount)} followers</Text>
            {followingNow && !isMe ? <Text style={[styles.mutual, { color: GREEN }]}>● Following</Text> : null}
          </View>
        </TouchableOpacity>
        {!isSelf && !isMe && (
          <TouchableOpacity
            onPress={() => onToggleFollow(item)}
            disabled={busyId === item.id}
            style={[styles.followBtn, { borderColor: followingNow ? C.border : PURPLE, backgroundColor: followingNow ? 'transparent' : PURPLE, opacity: busyId === item.id ? 0.6 : 1 }]}
          >
            <Text style={[styles.followText, { color: followingNow ? C.text : '#fff' }]}>{followingNow ? 'Following ✓' : 'Follow'}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}><TouchableOpacity onPress={goBack} style={styles.iconBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity><View style={{ flex: 1, alignItems: 'center' }}><Text style={[styles.headerTitle, { color: C.text }]}>Following</Text><Text style={[styles.headerSub, { color: C.sub }]}>{formatCount(users.length)} Following • {profileName}</Text></View><TouchableOpacity onPress={() => setShowSort(true)} style={styles.iconBtn}><Ionicons name="options-outline" size={22} color={C.text} /></TouchableOpacity></View>
      <View style={[styles.searchBox, { backgroundColor: C.card, borderWidth: 1, borderColor: C.border }]}><Ionicons name="search" size={18} color={C.sub} /><TextInput value={search} onChangeText={setSearch} placeholder="Search following by name, username..." placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} autoCapitalize="none" autoCorrect={false} selectionColor={PURPLE} />{search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={C.sub} /></TouchableOpacity>}</View>
      {loading ? <Text style={{ color: C.sub, textAlign: 'center', marginTop: 10 }}>Loading following...</Text> : null}
      <FlatList data={filtered} keyExtractor={i => i.id} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />} ListHeaderComponent={<Text style={[styles.listTitle, { color: C.sub }]}>{search.trim() ? `SEARCH RESULTS • ${filtered.length} FOUND` : `ALL FOLLOWING • ${users.length} • SORT: ${sort.toUpperCase()}`}</Text>} ListEmptyComponent={!loading ? <View style={{ padding: 30, alignItems: 'center' }}><Text style={{ fontSize: 40 }}>🔍</Text><Text style={[styles.emptyTitle, { color: C.text }]}>No following found</Text><Text style={[styles.emptySub, { color: C.sub }]}>{search.trim() ? `Try searching "${search}"` : `${profileName} ne abhi kisi ko Follow nahi kiya`}</Text></View> : null} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }} showsVerticalScrollIndicator={false} initialNumToRender={20} maxToRenderPerBatch={20} windowSize={10} renderItem={renderItem} />
      <Modal visible={showSort} transparent animationType="fade" onRequestClose={() => setShowSort(false)}><TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={() => setShowSort(false)}><View style={[styles.modalCard, { backgroundColor: C.card }]}><Text style={[styles.modalTitle, { color: C.text }]}>Sort Following</Text>{['Default', 'Name A-Z', 'Name Z-A', 'Most Followers'].map(s => (<TouchableOpacity key={s} onPress={() => { setSort(s); setShowSort(false); }} style={styles.modalRow}><Text style={[styles.modalText, { color: C.text }]}>{s}</Text>{sort === s && <Ionicons name="checkmark" size={20} color={PURPLE} />}</TouchableOpacity>))}</View></TouchableOpacity></Modal>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  iconBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  headerSub: { fontSize: 12, marginTop: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, marginHorizontal: 16, marginBottom: 8 },
  searchInput: { flex: 1, fontSize: 14 },
  listTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 6, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 12 },
  rowLeft: { flexDirection: 'row', flex: 1, alignItems: 'center', gap: 12, minWidth: 0 },
  textBox: { flex: 1, flexShrink: 1, minWidth: 0 },
  avatar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarImg: { width: 54, height: 54, borderRadius: 27, flexShrink: 0, backgroundColor: '#1A1A26' },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: '900', lineHeight: 30, textAlign: 'center', textTransform: 'uppercase' },
  verifiedBadge: { position: 'absolute', bottom: 0, right: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: isDark ? '#000' : '#fff' },
  name: { fontSize: 16, fontWeight: '700', flexShrink: 1 },
  username: { fontSize: 12, marginTop: 1 },
  bio: { fontSize: 12, marginTop: 1 },
  mutual: { fontSize: 11, marginTop: 2, fontWeight: '600' },
  followBtn: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, minWidth: 96, alignItems: 'center', flexShrink: 0 },
  followText: { fontSize: 13, fontWeight: '800' },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 10 },
  emptySub: { fontSize: 13, marginTop: 4, textAlign: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 30 },
  modalTitle: { fontSize: 17, fontWeight: '800', marginBottom: 8 },
  modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 },
  modalText: { fontSize: 15, fontWeight: '600' },
});