// File: screens/FollowersScreen.js - FULL FIXED - Follow Back ab MERI list se check hoga, target ki list se nahi
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, FlatList, Alert, Vibration, Platform, RefreshControl, Modal, LayoutAnimation, UIManager, Animated, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useFocusEffect } from '@react-navigation/native';
import { getProfile } from '../../ProfileStore';
import { getFollowers, getFollowing, followUser, removeFollower } from '../../api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FALLBACK_PURPLE = '#7C3AED';
const GREEN = '#22C55E';
const CYAN = '#06B6D4';
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) UIManager.setLayoutAnimationEnabledExperimental(true);

const COLORS = ['#7C3AED','#EC4899','#0EA5E9','#F59E0B','#22C55E','#8B5CF6','#6366F1','#F97316','#06B6D4','#EF4444'];

const showId = (item, index) => {
  if (!item) return '#01';
  const n = String(index + 1).padStart(2, '0');
  return `#${n} • ${String(item.username || '').replace('@','')}`;
};
const getLetter = (item) => String(item?.name || item?.username || '?').replace('@','').charAt(0).toUpperCase();

const normalizeUser = (u, i) => {
  if (typeof u === 'string') {
    const clean = String(u).replace('@','');
    return { id: `user_${clean.replace(/[^a-z0-9_]/g,'_')}`, name: clean, username: '@' + clean, bio: 'Nexo Creator', color: COLORS[i % COLORS.length], verified: false, followersCount: 0, followingCount: 0, photo: null, isFollowingBack: false, mutual: false, isTop: false };
  }
  const clean = String(u.username || u.handle || '').replace('@','');
  return {
    id: u.id || `user_${clean.replace(/[^a-z0-9_]/g,'_')}`,
    name: u.name || u.fullName || clean || 'User',
    username: '@' + clean,
    bio: u.bio || 'Nexo Creator',
    color: u.color || COLORS[i % COLORS.length],
    verified: !!u.verified,
    followersCount: Number(u.followersCount ?? (Array.isArray(u.followers) ? u.followers.length : u.followers) ?? 0),
    followingCount: Number(u.followingCount ?? (Array.isArray(u.following) ? u.following.length : 0) ?? 0),
    postsCount: Number(u.postsCount || 0),
    photo: u.photo || u.avatar || null,
    isFollowingBack: !!u.isFollowingBack,
    mutual: false,
    isTop: !!u.isTop,
  };
};

const getUserStats = (user, liveFollowers, liveFollowing) => {
  if (!user) return { followers: liveFollowers || 0, following: liveFollowing || 0, posts: 12 };
  return { followers: user.followersCount || liveFollowers || 0, following: user.followingCount || liveFollowing || 0, posts: user.postsCount || 12 };
};

export default function FollowersScreen({ navigation, route }) {
  const theme = useTheme() || {};
  const themeC = theme?.C || theme?.colors || {};
  const PURPLE = themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : true);
  const C = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', border: isDark ? '#23232E' : '#E5E5EA', purple: PURPLE };
  const styles = makeStyles(isDark, PURPLE, C);

  // FIX - Me kaun hu - ProfileStore khaali ho to AsyncStorage se lao, warna myHandle khaali reh jayega
  const [meHandle, setMeHandle] = useState(() => {
    try { const p = getProfile() || {}; return String(p.username || p.handle || '').replace('@','').trim().toLowerCase(); } catch { return ''; }
  });
  useEffect(() => {
    (async () => {
      if (meHandle) return;
      try {
        const p = getProfile() || {};
        if (p.username) { setMeHandle(String(p.username).replace('@','').toLowerCase()); return; }
        const s = await AsyncStorage.getItem('nexo_user');
        if (s) { const u = JSON.parse(s); const un = u?.user?.username || u?.username; if (un) { setMeHandle(String(un).replace('@','').toLowerCase()); return; } }
        const s2 = await AsyncStorage.getItem('user');
        if (s2) { const u = JSON.parse(s2); const un = u?.user?.username || u?.username; if (un) setMeHandle(String(un).replace('@','').toLowerCase()); }
      } catch {}
    })();
  }, [meHandle]);

  const meProfile = getProfile() || {};
  const myHandle = meHandle;
  const targetClean = String(route?.params?.username || route?.params?.handle || myHandle || '').replace('@','').trim().toLowerCase();
  const targetWithAt = targetClean ? '@' + targetClean : '@' + myHandle;
  const profileName = route?.params?.userName || route?.params?.name || meProfile.name || meProfile.fullName || targetClean || 'User';
  const myHandleWithAt = myHandle ? '@' + myHandle : '';

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('Default');
  const [showSort, setShowSort] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('Followers');
  const [followingUsers, setFollowingUsers] = useState([]);
  // FIX - MERI Following alag se - Follow Back button isi se check hoga, target ki list se nahi
  const [myFollowing, setMyFollowing] = useState([]);
  const [closeIds, setCloseIds] = useState(() => new Set([]));

  // FIX - Backend se REAL followers + target ki following + MERI following - teeno alag alag
  const fetchAll = useCallback(async (showLoader = false) => {
    if (!targetClean) { setLoading(false); return; }
    if (showLoader) setLoading(true);
    try {
      const [fl, fol, myFol] = await Promise.all([
        getFollowers(targetWithAt).catch(() => []),
        getFollowing(targetWithAt).catch(() => []),
        myHandle ? getFollowing(myHandleWithAt).catch(() => []) : Promise.resolve([]),
      ]);
      const normFollowers = (fl || []).map(normalizeUser);
      const normFollowing = (fol || []).map(normalizeUser);
      const normMyFollowing = (myFol || []).map(normalizeUser);
      setMyFollowing(normMyFollowing);
      // Mutual = Jo target ko follow karta hai + jisko TARGET ne follow kiya hai (target ke hisab se)
      // Follow Back = Jo list me hai, usko MAINE follow kiya hai ya nahi (meri list se)
      const followingSet = new Set(normFollowing.map(f => f.username.toLowerCase()));
      const mySet = new Set(normMyFollowing.map(f => f.username.toLowerCase()));
      const withMutual = normFollowers.map(u => ({ ...u, isFollowingBack: mySet.has(u.username.toLowerCase()), mutual: followingSet.has(u.username.toLowerCase()) }));
      setUsers(withMutual);
      setFollowingUsers(normFollowing);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, [targetClean, targetWithAt, myHandle, myHandleWithAt]);

  // FIX - 5 sec wala interval hataya - usse list baar-baar hilti thi aur Follow dabate hi wapas palat jata tha
  // Ab sirf screen khulte hi + wapas aane pe + pull-to-refresh pe load hoga
  useFocusEffect(useCallback(() => {
    fetchAll(true);
  }, [fetchAll]));

  useEffect(() => {
    (async () => {
      try {
        const c = await AsyncStorage.getItem('nexo_close');
        if (c) setCloseIds(new Set(JSON.parse(c)));
      } catch {}
    })();
  }, []);

  const liveFollowers = users.length;
  const liveFollowing = followingUsers.length;

  // FIX - Ye sabse bada fix hai - Pehle ye target ki list se check hota tha, ab MERI list se hoga
  const isUserFollowing = useCallback((u) => {
    if (!u) return false;
    const un = String(u.username || '').toLowerCase().replace('@','');
    // Khud ko to Follow dikhana hi nahi hai
    if (un && un === myHandle) return true;
    return myFollowing.some(f => String(f.username).toLowerCase().replace('@','') === un);
  }, [myFollowing, myHandle]);

  const mutualUsers = useMemo(() => {
    // Mutual = target ke followers me se jinko TARGET ne bhi follow kiya hai
    return users.filter(u => {
      const un = String(u.username || '').toLowerCase();
      return followingUsers.some(f => String(f.username).toLowerCase() === un);
    }).map(u => ({ ...u, isFollowingBack: isUserFollowing(u), time: 'Active now', mutual: '12 mutual', isClose: closeIds.has(u.username.toLowerCase()) || closeIds.has(u.id), isOnline: true, followersCount: u.followersCount || 0 }));
  }, [users, followingUsers, isUserFollowing, closeIds]);

  const [topIndex, setTopIndex] = useState(0);
  const [selectedUser, setSelectedUser] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const scaleAnims = useRef({}).current;
  const vibrate = useCallback(() => { if (Platform.OS !== 'web') Vibration.vibrate(5); }, []);
  const smoothUpdate = useCallback(() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); }, []);

  useEffect(() => { AsyncStorage.setItem('nexo_close', JSON.stringify([...closeIds])).catch(()=>{}); }, [closeIds]);

  const goToMutual = useCallback(() => { vibrate(); setShowMenu(false); try { navigation?.navigate('MutualFollowers', { count: mutualUsers.length, mutual: mutualUsers, mutualUsers, onMutualChange: (next) => { setUsers(prev => prev.map(u => { const m = next.find(x => x.username === u.username); return m ? { ...u, isFollowingBack: m.isFollowingBack } : u; })); }, onFollowingChange: (v) => {} }); return; } catch (e) {} setSearch(''); setActiveTab('Mutual'); }, [navigation, mutualUsers, vibrate]);
  const openUserProfile = useCallback((item) => { setSelectedUser(item); }, []);

  const goBack = useCallback(() => {
    const finalFollowers = users.length;
    const finalFollowing = followingUsers.length;
    if (route?.params?.onGoBack) route.params.onGoBack({ followers: finalFollowers, following: finalFollowing, followersCount: finalFollowers, followingCount: finalFollowing });
    if (route?.params?.onFollowingChange) route.params.onFollowingChange(finalFollowing);
    if (route?.params?.onFollowersChange) route.params.onFollowersChange(finalFollowers);
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      try { navigation?.navigate({ name: 'Profile', params: { updatedFollowers: finalFollowers, updatedFollowing: finalFollowing }, merge: true }); } catch(e) {}
    }
  }, [navigation, users.length, followingUsers.length, route]);

  const onRefresh = useCallback(() => { setRefreshing(true); fetchAll(false); }, [fetchAll]);

  // FIX - Follow / Follow Back - Backend se, aur UI turant update karo, phir backend se confirm karo
  const toggleFollow = useCallback(async (id) => {
    if (busyId === id) return; setBusyId(id); vibrate();
    if (!scaleAnims[id]) scaleAnims[id] = new Animated.Value(1);
    Animated.sequence([Animated.timing(scaleAnims[id], { toValue: 0.92, duration: 80, useNativeDriver: true }), Animated.spring(scaleAnims[id], { toValue: 1, friction: 5, useNativeDriver: true })]).start();
    const target = users.find(u => u.id === id) || followingUsers.find(u => u.id === id) || mutualUsers.find(u => u.id === id) || myFollowing.find(u => u.id === id);
    const targetUsername = target?.username || id;
    const alreadyFollowing = isUserFollowing(target);
    const willFollow = !alreadyFollowing;
    // Pehle UI me dikha do - taaki button turant palte
    const backupMy = myFollowing;
    if (willFollow) setMyFollowing(prev => [...prev, normalizeUser(target, prev.length)]);
    else setMyFollowing(prev => prev.filter(u => u.id !== id && String(u.username).toLowerCase() !== String(targetUsername).replace('@','').toLowerCase()));
    setUsers(prev => prev.map(u => u.id === id ? { ...u, isFollowingBack: willFollow } : u));
    setSelectedUser(prev => prev && prev.id === id ? { ...prev, isFollowingBack: willFollow } : prev);
    try {
      const res = await followUser(targetUsername, myHandleWithAt || targetWithAt, willFollow);
      if (res && res.success === false) {
        // Fail hua to wapas purani wali list le aao
        setMyFollowing(backupMy);
        Alert.alert('Follow nahi hua', res.message || 'User nahi mila');
        setBusyId(null); return;
      }
    } catch(e) {
      setMyFollowing(backupMy);
    }
    // Backend se dobara fetch karo taaki Following count sahi aaye
    setTimeout(() => fetchAll(false), 400);
    setTimeout(() => setBusyId(null), 350);
  }, [busyId, vibrate, scaleAnims, users, followingUsers, mutualUsers, myFollowing, isUserFollowing, myHandleWithAt, targetWithAt, fetchAll]);

  const toggleMutualFollow = useCallback(async (id) => {
    vibrate();
    const target = mutualUsers.find(u => u.id === id);
    if (!target) return;
    const real = users.find(u => u.username === target.username) || followingUsers.find(u => u.username === target.username);
    if (real) { await toggleFollow(real.id); return; }
    try { await followUser(target.username, myHandleWithAt || targetWithAt, !isUserFollowing(target)); } catch(e) {}
    setTimeout(() => fetchAll(false), 400);
  }, [vibrate, mutualUsers, users, followingUsers, toggleFollow, isUserFollowing, myHandleWithAt, targetWithAt, fetchAll]);

  const toggleMutualClose = useCallback((id) => {
    vibrate();
    const target = mutualUsers.find(u => u.id === id);
    const key = (target?.username || id).toLowerCase();
    setCloseIds(prev => {
      const next = new Set(prev);
      if (next.has(key) || next.has(id)) { next.delete(key); next.delete(id); }
      else next.add(key);
      AsyncStorage.setItem('nexo_close', JSON.stringify([...next])).catch(()=>{});
      return next;
    });
  }, [vibrate, mutualUsers]);

  // FIX - Remove Follower - Backend se hatayega, sirf UI se nahi + turant list se hatayega
  const removeFollowerFn = useCallback((user) => { Alert.alert('Remove Follower?', `${user.name} will no longer follow you.\nThey will not be notified.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: async () => { vibrate(); smoothUpdate(); const backup = users; setUsers(prev => prev.filter(u => u.id !== user.id)); try { const r = await removeFollower(targetWithAt, user.username); if (r && r.success === false) { setUsers(backup); Alert.alert('Remove nahi hua', r.message || 'Dobara try karo'); return; } } catch(e) { setUsers(backup); } if (route?.params?.onFollowersChange) route.params.onFollowersChange(Math.max(0, users.length - 1)); setTimeout(() => fetchAll(false), 400); } }]); }, [vibrate, smoothUpdate, route, users, users.length, targetWithAt, fetchAll]);

  const filtered = useMemo(() => {
    let l = activeTab === 'Mutual' ? [...mutualUsers] : [...users];
    if (search.trim()) { const q = search.toLowerCase(); l = l.filter(u => u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || (u.bio||'').toLowerCase().includes(q)); }
    if (sort === 'Name A-Z') l.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'Name Z-A') l.sort((a, b) => b.name.localeCompare(a.name));
    if (sort === 'Most Followers') l.sort((a, b) => (b.followersCount || 0) - (a.followersCount || 0));
    return l;
  }, [users, mutualUsers, search, sort, activeTab]);
  const topFollowers = useMemo(() => users.slice(0, 8).map((u, i) => ({ ...u, isTop: true })), [users]);
  const formatCount = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : `${n}`;
  const TABS = [{ key: 'Followers', label: `Followers (${liveFollowers})` }, { key: 'Mutual', label: `Mutual 💜 (${mutualUsers.length})` }];

  const renderItem = ({ item, index }) => {
    if (!scaleAnims[item.id]) scaleAnims[item.id] = new Animated.Value(1);
    const followingNow = isUserFollowing(item);
    if (activeTab === 'Mutual') {
      const isClose = closeIds.has(item.username.toLowerCase()) || closeIds.has(item.id) || item.isClose;
      return (
        <View style={[styles.row, { backgroundColor: C.card2, borderWidth: 1, borderColor: isClose ? '#F59E0B' : C.border, borderRadius: 20, padding: 12, marginBottom: 10 }]}>
          <Pressable onPress={() => openUserProfile(item)} hitSlop={8} style={{ flexDirection: 'row', flex: 1, alignItems: 'center', gap: 12 }}>
            <View style={[styles.reqAvatarRing, { borderColor: isClose ? '#F59E0B' : PURPLE }]}><View style={[styles.avatar, { backgroundColor: item.color }]}><Text style={styles.avatarText}>{getLetter(item)}</Text></View>{item.isOnline && <View style={styles.onlineDot} />}{isClose && <View style={styles.mutualStar}><Text style={{ fontSize: 9 }}>⭐</Text></View>}</View>
            <View style={{ flex: 1 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Text style={[styles.name, { color: C.text }]} numberOfLines={1}>{item.name}</Text>{item.verified && <Ionicons name="checkmark-circle" size={15} color="#A78BFA" />}{isClose && <View style={styles.closeMini}><Text style={styles.closeMiniText}>CLOSE</Text></View>}</View><Text style={[styles.username, { color: C.sub }]} numberOfLines={1}>{item.username} • {item.time}</Text><Text style={[styles.bio, { color: C.sub }]} numberOfLines={1}>{item.bio}</Text><Text style={{ color: isDark ? '#C4B5FD' : '#7C3AED', fontSize: 11, fontWeight: '700', marginTop: 2 }}>💜 {item.mutual} • You follow each other</Text></View>
          </Pressable>
          <View style={{ gap: 7, alignItems: 'flex-end' }}><Animated.View style={{ transform: [{ scale: scaleAnims[item.id] }] }}><Pressable onPress={(e) => { e.stopPropagation(); toggleMutualFollow(item.id); }} hitSlop={6} style={[styles.followBtn, { backgroundColor: followingNow ? 'transparent' : PURPLE, borderColor: followingNow ? C.border : PURPLE, minWidth: 100 }]}><Text style={[styles.followText, { color: followingNow ? C.text : '#fff' }]}>{followingNow ? 'Following ✓' : 'Follow'}</Text></Pressable></Animated.View><Pressable onPress={(e) => { e.stopPropagation(); toggleMutualClose(item.id); }} hitSlop={8}><Text style={{ color: isClose ? '#F59E0B' : C.sub, fontSize: 11, fontWeight: '700' }}>{isClose ? '★ Close Friend' : '☆ Close Friend'}</Text></Pressable></View>
        </View>
      );
    }
    return (
      <View style={styles.row}><Pressable onPress={() => openUserProfile(item)} hitSlop={8} style={{ flexDirection: 'row', flex: 1, alignItems: 'center', gap: 12, paddingVertical: 4 }}><View style={[styles.avatar, { backgroundColor: item.color }]}><Text style={styles.avatarText}>{getLetter(item)}</Text>{item.verified && <View style={styles.verifiedBadge}><Ionicons name="checkmark" size={10} color="#fff" /></View>}</View><View style={{ flex: 1 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Text style={[styles.name, { color: C.text }]} numberOfLines={1}>{item.name}</Text>{item.verified && <Ionicons name="checkmark-circle" size={16} color={PURPLE} />}</View><Text style={[styles.username, { color: C.sub }]} numberOfLines={1}>{item.username} • {showId(item, index)}</Text><Text style={[styles.bio, { color: C.sub }]} numberOfLines={1}>{item.bio} • {formatCount(item.followersCount)} followers</Text>{followingNow && String(item.username).toLowerCase().replace('@','') !== myHandle && <Text style={[styles.mutual, { color: GREEN }]}>● Follows you back</Text>}</View></Pressable><View style={{ gap: 6, alignItems: 'flex-end' }}><Animated.View style={{ transform: [{ scale: scaleAnims[item.id] }] }}><Pressable onPress={(e) => { e.stopPropagation(); toggleFollow(item.id); }} hitSlop={6} style={[styles.followBtn, { backgroundColor: followingNow ? 'transparent' : PURPLE, borderColor: followingNow ? C.border : PURPLE }]}><Text style={[styles.followText, { color: followingNow ? C.text : '#fff' }]}>{followingNow ? 'Following ✓' : 'Follow Back'}</Text></Pressable></Animated.View><Pressable onPress={(e) => { e.stopPropagation(); removeFollowerFn(item); }} hitSlop={10}><Text style={[styles.removeText, { color: C.sub }]}>Remove</Text></Pressable></View></View>
    );
  };
  const selectedStats = getUserStats(selectedUser, liveFollowers, liveFollowing);
  const selectedFollowing = selectedUser ? isUserFollowing(selectedUser) : false;
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}><Pressable onPress={goBack} hitSlop={10} style={styles.iconBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></Pressable><View style={{ flex: 1, alignItems: 'center' }}><Text style={[styles.headerTitle, { color: C.text }]}>{activeTab === 'Mutual' ? 'Mutual Followers 💜' : activeTab}</Text><Text style={[styles.headerSub, { color: C.sub }]}>{formatCount(liveFollowers)} Followers • {profileName}</Text></View><Pressable onPress={() => { vibrate(); setShowMenu(true); }} hitSlop={12} style={[styles.iconBtn, { backgroundColor: C.card }]}><Ionicons name="ellipsis-vertical" size={22} color={C.text} /></Pressable></View>
      <View style={[styles.liveBar, { backgroundColor: C.card }]}><View style={styles.liveBox}><Text style={[styles.liveNum, { color: C.text }]}>{liveFollowers}</Text><Text style={[styles.liveLabel, { color: C.sub }]}>Followers</Text></View><View style={[styles.liveDivider, { backgroundColor: C.border }]} /><View style={styles.liveBox}><Text style={[styles.liveNum, { color: PURPLE }]}>{liveFollowing}</Text><Text style={[styles.liveLabel, { color: C.sub }]}>Following • Live</Text></View><View style={[styles.liveDivider, { backgroundColor: C.border }]} /><View style={styles.liveBox}><Text style={[styles.liveNum, { color: CYAN }]}>{mutualUsers.length}</Text><Text style={[styles.liveLabel, { color: C.sub }]}>Mutual 💜</Text></View></View>
      <View style={{ height: 46 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, alignItems: 'center', height: 46 }} style={{ height: 46 }}>
          {TABS.map(t => { const active = activeTab === t.key; let bg = C.card; let border = C.border; if (active && t.key === 'Mutual') { bg = CYAN; border = CYAN; } else if (active) { bg = PURPLE; border = PURPLE; } return (<Pressable key={t.key} onPress={() => { vibrate(); setActiveTab(t.key); setSearch(''); }} hitSlop={4} style={{ height: 38, minWidth: 110, paddingHorizontal: 14, borderRadius: 19, backgroundColor: bg, borderWidth: 1, borderColor: border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, flexShrink: 0 }}><Text style={{ color: active ? '#fff' : C.sub, fontSize: 12, fontWeight: '800' }} numberOfLines={1}>{t.label}</Text></Pressable>); })}
        </ScrollView>
      </View>
      <View style={[styles.searchBox, { backgroundColor: C.card, borderWidth: 1, borderColor: C.border }]}><Ionicons name="search" size={18} color={C.sub} /><TextInput value={search} onChangeText={setSearch} placeholder={activeTab === 'Mutual' ? 'Search mutual followers...' : `Search ${activeTab.toLowerCase()} by name, username...`} placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} autoCapitalize="none" autoCorrect={false} selectionColor={PURPLE} /><Pressable onPress={() => setSearch('')} hitSlop={8}>{search.length > 0 ? <Ionicons name="close-circle" size={18} color={C.sub} /> : null}</Pressable></View>
      {activeTab === 'Mutual' && mutualUsers.length > 0 && (<View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 8 }}><Text style={{ color: isDark ? '#67E8F9' : '#0891B2', fontSize: 12, fontWeight: '700' }}>People you follow back. 💜</Text><Pressable onPress={() => goToMutual()} hitSlop={6} style={[styles.confirmAll, { backgroundColor: isDark ? '#0E2A33' : '#E0F7FF', borderColor: CYAN }]}><Text style={[styles.confirmAllText, { color: '#0891B2' }]}>Open Full Page →</Text></Pressable></View>)}
      {loading ? <Text style={{ color: C.sub, textAlign: 'center', marginTop: 20 }}>Loading followers...</Text> : null}
      <FlatList data={filtered} keyExtractor={i => i.id} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />}
        ListHeaderComponent={search.trim() === '' && activeTab === 'Followers' ? (<View><Text style={[styles.secTitle, { color: C.text }]}>Top Followers</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingVertical: 8, paddingHorizontal: 2 }} nestedScrollEnabled><View style={{ flexDirection: 'row', gap: 14 }}>{topFollowers.map((item) => (<Pressable key={item.id} onPress={() => { setTopIndex(topFollowers.findIndex(x => x.id === item.id)); openUserProfile(item); }} hitSlop={8} style={{ alignItems: 'center', width: 68 }}><View style={[styles.topAvatar, { backgroundColor: item.color, borderColor: topIndex === topFollowers.findIndex(x => x.id === item.id) ? PURPLE : 'transparent' }]}><Text style={styles.avatarText}>{getLetter(item)}</Text></View><Text numberOfLines={1} style={[styles.topName, { color: C.text }]}>{item.name.split(' ')[0]}</Text><Text numberOfLines={1} style={[styles.topUser, { color: C.sub }]}>{item.username}</Text></Pressable>))}</View></ScrollView><View style={styles.dividerLine} /><Text style={[styles.listTitle, { color: C.sub }]}>ALL FOLLOWERS • {liveFollowers} IDs • SORT: {sort.toUpperCase()}</Text></View>) : activeTab === 'Mutual' ? <Text style={[styles.listTitle, { color: C.sub }]}>MUTUAL FOLLOWERS 💜 • {filtered.length} • YOU FOLLOW EACH OTHER</Text> : <Text style={[styles.listTitle, { color: C.sub }]}>SEARCH RESULTS • {filtered.length} FOUND</Text>}
        ListEmptyComponent={!loading ? <View style={{ padding: 30, alignItems: 'center' }}><Text style={{ fontSize: 40 }}>{activeTab === 'Mutual' ? '🎉' : '🔍'}</Text><Text style={[styles.emptyTitle, { color: C.text }]}>{activeTab === 'Mutual' ? 'No mutual followers!' : 'No follower found'}</Text><Text style={[styles.emptySub, { color: C.sub }]}>{activeTab === 'Mutual' ? 'Abhi koi mutual nahi hai!' : `Try searching "${search}" with different spelling`}</Text></View> : null}
        ListFooterComponent={activeTab === 'Mutual' ? (<View style={{ backgroundColor: isDark ? '#0E2A33' : '#E0F7FF', borderWidth: 1, borderColor: CYAN, borderRadius: 14, padding: 12, marginTop: 8, flexDirection: 'row', gap: 10, alignItems: 'center' }}><Text style={{ fontSize: 20 }}>⚠️</Text><View style={{ flex: 1 }}><Text style={{ color: C.text, fontWeight: '800', fontSize: 13 }}>People you follow back.</Text><Text style={{ color: C.sub, fontSize: 11, marginTop: 2 }}>Ye wo log hai jo tumhe bhi follow karte hai aur tum bhi unhe follow karte ho. 💜</Text></View></View>) : null}
        renderItem={renderItem} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }} showsVerticalScrollIndicator={false} initialNumToRender={20} maxToRenderPerBatch={20} windowSize={10} removeClippedSubviews={false} keyboardShouldPersistTaps="handled" />
      <Modal visible={showMenu} transparent animationType="fade" onRequestClose={() => setShowMenu(false)}><Pressable style={styles.modalBg} onPress={() => setShowMenu(false)}><View style={[styles.menuCard, { backgroundColor: C.card }]}><View style={styles.menuHandle} /><Text style={[styles.menuTitle, { color: C.text }]}>Options</Text><Text style={[styles.menuSec, { color: '#67E8F9', marginTop: 10 }]}>MUTUAL FOLLOWERS 💜</Text><Pressable onPress={goToMutual} hitSlop={4} style={[styles.menuRow, { backgroundColor: 'rgba(6,182,212,0.12)', borderWidth: 1, borderColor: CYAN, borderRadius: 14, paddingHorizontal: 10 }]}><View style={[styles.menuIcon, { backgroundColor: CYAN }]}><Ionicons name="people" size={20} color="#fff" /></View><View style={{ flex: 1 }}><Text style={[styles.menuText, { color: C.text }]}>Mutual Followers 💜</Text><Text style={[styles.menuSub, { color: C.sub }]}>{mutualUsers.length} mutual • You follow each other</Text></View><View style={[styles.menuBadge, { backgroundColor: CYAN }]}><Text style={styles.menuBadgeText}>{mutualUsers.length}</Text></View><Ionicons name="chevron-forward" size={18} color={C.sub} /></Pressable><View style={[styles.menuDivider, { backgroundColor: C.border }]} /><Text style={[styles.menuSec, { color: C.sub }]}>FOR FOLLOWERS • SORT BY</Text>{['Default', 'Name A-Z', 'Name Z-A', 'Most Followers'].map(s => (<Pressable key={s} onPress={() => { smoothUpdate(); setSort(s); setShowMenu(false); }} hitSlop={4} style={styles.menuRow}><Text style={[styles.menuText, { color: C.text }]}>{s}</Text>{sort === s && <Ionicons name="checkmark" size={20} color={PURPLE} />}</Pressable>))}<Pressable onPress={() => setShowMenu(false)} hitSlop={6} style={[styles.menuClose, { backgroundColor: C.card2 }]}><Text style={[styles.menuCloseText, { color: C.text }]}>Close</Text></Pressable></View></Pressable></Modal>
      <Modal visible={showSort} transparent animationType="fade" onRequestClose={() => setShowSort(false)}><Pressable style={styles.modalBg} onPress={() => setShowSort(false)}><View style={[styles.modalCard, { backgroundColor: C.card }]}><Text style={[styles.modalTitle, { color: C.text }]}>Sort {activeTab}</Text>{['Default', 'Name A-Z', 'Name Z-A', 'Most Followers'].map(s => (<Pressable key={s} onPress={() => { smoothUpdate(); setSort(s); setShowSort(false); }} hitSlop={4} style={styles.modalRow}><Text style={[styles.modalText, { color: C.text }]}>{s}</Text>{sort === s && <Ionicons name="checkmark" size={20} color={PURPLE} />}</Pressable>))}</View></Pressable></Modal>
      <Modal visible={!!selectedUser} animationType="slide" onRequestClose={() => setSelectedUser(null)}>{selectedUser && (<SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }} keyboardShouldPersistTaps="handled"><View style={styles.header}><Pressable onPress={() => setSelectedUser(null)} hitSlop={10} style={styles.iconBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></Pressable><Text style={[styles.headerTitle, { color: C.text }]}>{selectedUser.name}</Text><View style={{ width: 38 }} /></View><View style={[styles.profileCard, { backgroundColor: C.card2, borderColor: C.border }]}><View style={{ flexDirection: 'row' }}><View style={[styles.bigAvatar, { backgroundColor: selectedUser.color, borderColor: PURPLE }]}><Text style={{ color: '#fff', fontSize: 36, fontWeight: '800' }}>{getLetter(selectedUser)}</Text></View><View style={{ flex: 1, marginLeft: 14 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.name, { fontSize: 20, color: C.text }]}>{selectedUser.name}</Text>{selectedUser.verified && <MaterialIcons name="verified" size={18} color="#1D9BF0" style={{ marginLeft: 5 }} />}</View><Text style={[styles.username, { fontSize: 13, color: C.sub }]}>{selectedUser.username} • Creator</Text><Text style={{ color: C.sub, fontSize: 13, marginTop: 6, lineHeight: 18 }}>{selectedUser.bio}{'\n'}Dreamer | Creator | Explorer</Text></View></View><View style={[styles.countsRow, { backgroundColor: C.card }]}><View style={styles.countBox}><Text style={[styles.countNum, { color: C.text }]}>{selectedStats.posts}</Text><Text style={[styles.countLabel, { color: C.sub }]}>Posts</Text></View><View style={[styles.divider, { backgroundColor: C.border }]} /><View style={styles.countBox}><Text style={[styles.countNum, { color: C.text }]}>{selectedStats.followers}</Text><Text style={[styles.countLabel, { color: C.sub }]}>Followers</Text></View><View style={[styles.divider, { backgroundColor: C.border }]} /><View style={styles.countBox}><Text style={[styles.countNum, { color: C.text }]}>{selectedStats.following}</Text><Text style={[styles.countLabel, { color: C.sub }]}>Following</Text></View></View><View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Pressable style={[styles.editBtn, { backgroundColor: selectedFollowing ? C.card : PURPLE }]} onPress={() => toggleFollow(selectedUser.id)} hitSlop={6}><Text style={[styles.editText, { color: selectedFollowing ? C.text : '#fff' }]}>{selectedFollowing ? 'Following ✓' : '+ Follow'}</Text></Pressable><Pressable style={[styles.shareBtn, { backgroundColor: C.card }]} onPress={() => { setSelectedUser(null); navigation?.navigate('ChatDetail', { name: selectedUser.name }); }} hitSlop={6}><Text style={[styles.editText, { color: C.text }]}>Message</Text></Pressable></View><Pressable style={{ backgroundColor: PURPLE, borderRadius: 12, paddingVertical: 11, alignItems: 'center', marginTop: 10 }} onPress={() => { const clean = selectedUser.username.replace('@',''); const u = selectedUser; setSelectedUser(null); setTimeout(() => { try { navigation?.push('UserProfile', { username: clean, name: u.name, user: u.name, avatar: null }); } catch(e){} }, 150); }} hitSlop={6}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>View Full Profile →</Text></Pressable><Text style={{ color: C.sub, fontSize: 11, marginTop: 8 }}>ID: {selectedUser ? showId(selectedUser, 0) : ''} • {selectedUser.bio}</Text><View style={{ marginTop: 16, gap: 10 }}><Text style={{ color: C.text, fontSize: 15, fontWeight: '800' }}>About {selectedUser.name.split(' ')[0]}</Text><Text style={{ color: C.sub, fontSize: 13, lineHeight: 19 }}>Hi! Main {selectedUser.name} hu. {selectedUser.bio} Mujhe follow karo, roz naye posts dalta hu. Raipur se hu, Nexo pe active rehta hu. 🚀</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{['Photography','Travel','Fashion','Nature'].map(t => (<View key={t} style={[styles.chip, { backgroundColor: PURPLE }]}><Text style={styles.chipText}>{t}</Text></View>))}</View></View></View><Text style={{ color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 12 }}>Ye {selectedUser.name} ka profile hai - Back dabake Followers pe wapas jao</Text></ScrollView></SafeAreaView>)}</Modal>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1 }, header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 }, iconBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, position: 'relative' }, headerTitle: { fontSize: 20, fontWeight: '800' }, headerSub: { fontSize: 12, marginTop: 1 },
  liveBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, borderRadius: 14, paddingVertical: 10, marginBottom: 10 }, liveBox: { flex: 1, alignItems: 'center' }, liveNum: { fontSize: 16, fontWeight: '800' }, liveLabel: { fontSize: 10, marginTop: 1 }, liveDivider: { width: 1, height: 28 },
  confirmAll: { backgroundColor: isDark ? '#1A3A1A' : '#E6F7E6', borderWidth: 1, borderColor: '#22C55E', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }, confirmAllText: { color: '#22C55E', fontSize: 12, fontWeight: '800' }, reqAvatarRing: { padding: 2, borderRadius: 30, borderWidth: 2, borderColor: PURPLE, position: 'relative' }, onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#22C55E', borderWidth: 2, borderColor: isDark ? '#000' : '#fff' }, mutualStar: { position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: '#F59E0B', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: isDark ? '#000' : '#fff' }, closeMini: { backgroundColor: '#F59E0B', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2 }, closeMiniText: { color: '#000', fontSize: 8, fontWeight: '900' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, marginHorizontal: 16, marginBottom: 8, marginTop: 4 }, searchInput: { flex: 1, fontSize: 14 },
  secTitle: { fontSize: 16, fontWeight: '800', marginTop: 8 }, topAvatar: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5 }, topName: { fontSize: 12, fontWeight: '700', marginTop: 6 }, topUser: { fontSize: 10, marginTop: 1 }, dividerLine: { height: 1, backgroundColor: 'rgba(128,128,128,0.15)', marginVertical: 12 }, listTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 8, minHeight: 76 }, avatar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontSize: 28, fontWeight: '900', lineHeight: 30, textAlign: 'center', textTransform: 'uppercase' }, verifiedBadge: { position: 'absolute', bottom: 0, right: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: isDark ? '#000' : '#fff' },
  name: { fontSize: 15, fontWeight: '700' }, username: { fontSize: 12, marginTop: 1 }, bio: { fontSize: 12, marginTop: 1 }, mutual: { fontSize: 11, marginTop: 2, fontWeight: '600' }, followBtn: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, minWidth: 104, alignItems: 'center' }, followText: { fontSize: 13, fontWeight: '800' }, removeText: { fontSize: 11, fontWeight: '600' }, emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 10 }, emptySub: { fontSize: 13, marginTop: 4, textAlign: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }, modalCard: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 30 }, modalTitle: { fontSize: 17, fontWeight: '800', marginBottom: 8 }, modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 }, modalText: { fontSize: 15, fontWeight: '600' },
  menuCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 28 }, menuHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#444', alignSelf: 'center', marginBottom: 12 }, menuTitle: { fontSize: 18, fontWeight: '900', marginBottom: 10 }, menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }, menuIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center' }, menuText: { fontSize: 15, fontWeight: '800' }, menuSub: { fontSize: 12, marginTop: 1 }, menuBadge: { backgroundColor: '#FF3B30', borderRadius: 12, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }, menuBadgeText: { color: '#fff', fontSize: 12, fontWeight: '900' }, menuDivider: { height: 1, marginVertical: 10 }, menuSec: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 8 }, menuClose: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 }, menuCloseText: { fontWeight: '800', fontSize: 14 },
  profileCard: { marginHorizontal: 16, borderRadius: 20, padding: 16, borderWidth: 1 }, bigAvatar: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 3 }, countsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, borderRadius: 14, paddingVertical: 10 }, countBox: { flex: 1, alignItems: 'center' }, countNum: { fontSize: 17, fontWeight: '800' }, countLabel: { fontSize: 11, marginTop: 2 }, divider: { width: 1, height: 30 }, editBtn: { flex: 1, borderRadius: 12, paddingVertical: 11, alignItems: 'center' }, shareBtn: { borderRadius: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, editText: { fontWeight: '700', fontSize: 14 }, chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 }, chipText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});