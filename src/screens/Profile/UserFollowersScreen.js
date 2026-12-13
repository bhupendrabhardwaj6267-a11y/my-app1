// File: screens/UserFollowersScreen.js - FULL FIXED - Backend Connected - Sirf Followers - No Following / No Mutual / No Remove
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, Alert, Vibration, Platform, RefreshControl, Modal, LayoutAnimation, UIManager, Animated, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getProfile } from '../../ProfileStore';
import { getFollowers, getFollowing, followUser } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';
const GREEN = '#22C55E';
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
    const clean = String(u).replace('@','').toLowerCase();
    return { id: `user_${clean.replace(/[^a-z0-9]/g,'_')}`, name: clean, username: '@' + clean, bio: 'Follower', color: COLORS[i % COLORS.length], verified: false, followersCount: 0, followingCount: 0, photo: null, isTop: false };
  }
  const clean = String(u.username || u.handle || '').replace('@','').toLowerCase();
  return {
    id: u.id || `user_${clean.replace(/[^a-z0-9]/g,'_')}`,
    name: u.name || u.fullName || clean || 'User',
    username: '@' + clean,
    bio: u.bio || 'Follower',
    color: u.color || COLORS[i % COLORS.length],
    verified: !!u.verified,
    followersCount: Number(u.followersCount ?? (Array.isArray(u.followers) ? u.followers.length : u.followers) ?? 0),
    followingCount: Number(u.followingCount ?? (Array.isArray(u.following) ? u.following.length : 0) ?? 0),
    photo: u.photo || u.avatar || null,
    isTop: !!u.isTop,
  };
};

export default function UserFollowersScreen({ navigation, route }) {
  const theme = useTheme() || {};
  const themeC = theme?.C || theme?.colors || {};
  const PURPLE = themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : true);
  const C = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', border: isDark ? '#23232E' : '#E5E5EA', purple: PURPLE };
  const styles = makeStyles(isDark, PURPLE, C);

  // FIX - Jis User ka Profile khola hai, uska handle - Sahil ka ho ya kisi aur ka
  const profileName = route?.params?.userName || route?.params?.name || route?.params?.profileName || 'User';
  const profileUsername = String(route?.params?.username || route?.params?.user || route?.params?.handle || '').replace('@','').toLowerCase() || 'sahil_07';

  // FIX - Me kaun hu - ProfileStore khaali ho to AsyncStorage se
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
  const myHandleWithAt = meHandle ? '@' + meHandle : '';

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('Default');
  const [showSort, setShowSort] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  // FIX - Users = IS User ke Followers - BACKEND se aayenge, route se nahi
  // Route wali list sirf pehli baar dikhane ke liye rakhi hai, taaki screen khaali na lage - backend aate hi backend wali aa jayegi
  const [users, setUsers] = useState(() => {
    const incoming = route?.params?.followersList || route?.params?.followers || route?.params?.users || [];
    return (incoming || []).map(normalizeUser);
  });

  // FIX - Meri Following - BACKEND se - Sirf Button ke liye - Kya MAIN isko Follow karta hu?
  const [myFollowing, setMyFollowing] = useState([]);

  const liveFollowers = users.length;

  // FIX - BACKEND - Is user ke followers + meri following - dono ek saath lao
  const fetchAll = useCallback(async (showLoader = false) => {
    if (!profileUsername) { setLoading(false); return; }
    if (showLoader) setLoading(true);
    try {
      const [fl, myFol] = await Promise.all([
        getFollowers('@' + profileUsername).catch(() => []),
        meHandle ? getFollowing(myHandleWithAt).catch(() => []) : Promise.resolve([]),
      ]);
      if (Array.isArray(fl) && fl.length > 0) setUsers(fl.map(normalizeUser));
      // Agar backend se khaali aaya aur route se aaya tha to route wala hi rehne do, khaali mat karo
      // Lekin agar backend se khaali aaya aur pehle se kuch tha to bhi khaali mat karo - refresh pe gayab ho jata tha
      else if (Array.isArray(fl) && fl.length === 0) {
        // Sirf tab khaali karo jab route se bhi kuch nahi aaya tha
        setUsers(prev => prev.length === 0 ? [] : prev);
      }
      if (Array.isArray(myFol)) setMyFollowing(myFol.map(normalizeUser));
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, [profileUsername, meHandle, myHandleWithAt]);

  // FIX - Screen khulte hi + wapas aane pe backend se load karo
  useFocusEffect(useCallback(() => {
    fetchAll(true);
  }, [fetchAll]));

  // FIX - Button Logic - Sahil karta hai ya nahi, isse matlab nahi - MAIN karta hu ya nahi?
  const isUserFollowing = useCallback((u) => {
    if (!u) return false;
    const un = String(u.username || '').toLowerCase().replace('@','');
    if (un && un === meHandle) return true;
    return myFollowing.some(f => String(f.username || '').toLowerCase().replace('@','') === un);
  }, [myFollowing, meHandle]);

  const [topIndex, setTopIndex] = useState(0);
  const [selectedUser, setSelectedUser] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const scaleAnims = useRef({}).current;
  const vibrate = useCallback(() => { if (Platform.OS !== 'web') Vibration.vibrate(5); }, []);
  const smoothUpdate = useCallback(() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); }, []);

  const openUserProfile = useCallback((item) => { setSelectedUser(item); }, []);

  const goBack = useCallback(() => {
    if (navigation?.canGoBack?.()) navigation.goBack();
    else navigation?.navigate('UserProfile', { username: profileUsername, name: profileName });
  }, [navigation, profileUsername, profileName]);

  const onRefresh = useCallback(() => { setRefreshing(true); fetchAll(false); }, [fetchAll]);

  // FIX - Follow / Unfollow - BACKEND se - Sirf MERI list badlegi, Is User ki Followers list nahi badlegi
  const toggleFollow = useCallback(async (id) => {
    if (busyId === id) return; setBusyId(id); vibrate();
    if (!scaleAnims[id]) scaleAnims[id] = new Animated.Value(1);
    Animated.sequence([Animated.timing(scaleAnims[id], { toValue: 0.92, duration: 80, useNativeDriver: true }), Animated.spring(scaleAnims[id], { toValue: 1, friction: 5, useNativeDriver: true })]).start();
    const target = users.find(u => u.id === id);
    const targetUsername = target?.username || id;
    const already = isUserFollowing(target);
    const willFollow = !already;
    // Pehle UI me dikha do
    const backup = myFollowing;
    if (willFollow) setMyFollowing(prev => [...prev, normalizeUser(target, prev.length)]);
    else setMyFollowing(prev => prev.filter(u => String(u.username).toLowerCase() !== String(targetUsername).replace('@','').toLowerCase()));
    setSelectedUser(prev => prev && prev.id === id ? { ...prev } : prev);
    try {
      const res = await followUser(targetUsername, myHandleWithAt, willFollow);
      if (res && res.success === false) {
        setMyFollowing(backup);
        Alert.alert('Follow nahi hua', res.message || 'User nahi mila');
        setBusyId(null); return;
      }
    } catch (e) {
      setMyFollowing(backup);
      Alert.alert('Follow nahi hua', 'Backend band hai, dobara try karo.');
    }
    // Users list se HATAO MAT - Ye is user ke Followers hai, Tere Follow karne se ye gayab nahi honge
    // Sirf meri Following backend se dobara confirm kar lo
    setTimeout(() => fetchAll(false), 400);
    setTimeout(() => setBusyId(null), 350);
  }, [busyId, vibrate, scaleAnims, users, isUserFollowing, myFollowing, myHandleWithAt, fetchAll]);

  const filtered = useMemo(() => {
    let l = [...users];
    if (search.trim()) { const q = search.toLowerCase(); l = l.filter(u => u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || (u.bio||'').toLowerCase().includes(q)); }
    if (sort === 'Name A-Z') l.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'Name Z-A') l.sort((a, b) => b.name.localeCompare(a.name));
    if (sort === 'Most Followers') l.sort((a, b) => (b.followersCount || 0) - (a.followersCount || 0));
    return l;
  }, [users, search, sort]);
  const topFollowers = useMemo(() => users.slice(0, 8), [users]);
  const formatCount = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : `${n}`;

  const renderItem = ({ item, index }) => {
    if (!scaleAnims[item.id]) scaleAnims[item.id] = new Animated.Value(1);
    const followingNow = isUserFollowing(item);
    const isSelf = String(item.username).replace('@','').toLowerCase() === String(profileUsername).replace('@','').toLowerCase();
    const isMe = String(item.username).replace('@','').toLowerCase() === meHandle;
    return (
      <View style={styles.row}>
        <Pressable onPress={() => openUserProfile(item)} hitSlop={8} style={{ flexDirection: 'row', flex: 1, alignItems: 'center', gap: 12, paddingVertical: 4 }}>
          <View style={[styles.avatar, { backgroundColor: item.color }]}><Text style={styles.avatarText}>{getLetter(item)}</Text>{item.verified && <View style={styles.verifiedBadge}><Ionicons name="checkmark" size={10} color="#fff" /></View>}</View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Text style={[styles.name, { color: C.text }]} numberOfLines={1}>{item.name}</Text>{item.verified && <Ionicons name="checkmark-circle" size={16} color={PURPLE} />}</View>
            <Text style={[styles.username, { color: C.sub }]} numberOfLines={1}>{item.username} • {showId(item, index)}</Text>
            <Text style={[styles.bio, { color: C.sub }]} numberOfLines={1}>{item.bio} • {formatCount(item.followersCount)} followers</Text>
          </View>
        </Pressable>
        {!isSelf && !isMe && (
          <Animated.View style={{ transform: [{ scale: scaleAnims[item.id] }] }}>
            <Pressable onPress={(e) => { e.stopPropagation(); toggleFollow(item.id); }} hitSlop={6} style={[styles.followBtn, { backgroundColor: followingNow ? 'transparent' : PURPLE, borderColor: followingNow ? C.border : PURPLE }]}>
              <Text style={[styles.followText, { color: followingNow ? C.text : '#fff' }]}>{followingNow ? 'Following ✓' : 'Follow'}</Text>
            </Pressable>
          </Animated.View>
        )}
      </View>
    );
  };

  const selectedFollowing = selectedUser ? isUserFollowing(selectedUser) : false;
  const selectedIsSelf = selectedUser ? String(selectedUser.username).replace('@','').toLowerCase() === String(profileUsername).replace('@','').toLowerCase() : false;
  const selectedIsMe = selectedUser ? String(selectedUser.username).replace('@','').toLowerCase() === meHandle : false;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={10} style={styles.iconBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}><Text style={[styles.headerTitle, { color: C.text }]}>Followers</Text><Text style={[styles.headerSub, { color: C.sub }]}>{formatCount(liveFollowers)} Followers • {profileName}</Text></View>
        <Pressable onPress={() => { vibrate(); setShowMenu(true); }} hitSlop={12} style={[styles.iconBtn, { backgroundColor: C.card }]}><Ionicons name="ellipsis-vertical" size={22} color={C.text} /></Pressable>
      </View>

      <View style={[styles.liveBarSingle, { backgroundColor: C.card }]}>
        <Text style={[styles.liveNumSingle, { color: C.text }]}>{liveFollowers}</Text>
        <Text style={[styles.liveLabelSingle, { color: C.sub }]}>Followers • {profileName}</Text>
      </View>

      <View style={[styles.searchBox, { backgroundColor: C.card, borderWidth: 1, borderColor: C.border }]}><Ionicons name="search" size={18} color={C.sub} /><TextInput value={search} onChangeText={setSearch} placeholder={`Search followers by name, username...`} placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} autoCapitalize="none" autoCorrect={false} selectionColor={PURPLE} /><Pressable onPress={() => setSearch('')} hitSlop={8}>{search.length > 0 ? <Ionicons name="close-circle" size={18} color={C.sub} /> : null}</Pressable></View>

      {loading ? <Text style={{ color: C.sub, textAlign: 'center', marginTop: 10 }}>Loading followers...</Text> : null}
      <FlatList data={filtered} keyExtractor={i => i.id} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />}
        ListHeaderComponent={search.trim() === '' ? (<View><Text style={[styles.secTitle, { color: C.text }]}>Top Followers</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingVertical: 8, paddingHorizontal: 2 }} nestedScrollEnabled><View style={{ flexDirection: 'row', gap: 14 }}>{topFollowers.map((item) => (<Pressable key={item.id} onPress={() => { setTopIndex(topFollowers.findIndex(x => x.id === item.id)); openUserProfile(item); }} hitSlop={8} style={{ alignItems: 'center', width: 68 }}><View style={[styles.topAvatar, { backgroundColor: item.color, borderColor: topIndex === topFollowers.findIndex(x => x.id === item.id) ? PURPLE : 'transparent' }]}><Text style={styles.avatarText}>{getLetter(item)}</Text></View><Text numberOfLines={1} style={[styles.topName, { color: C.text }]}>{item.name.split(' ')[0]}</Text><Text numberOfLines={1} style={[styles.topUser, { color: C.sub }]}>{item.username}</Text></Pressable>))}</View></ScrollView><View style={styles.dividerLine} /><Text style={[styles.listTitle, { color: C.sub }]}>ALL FOLLOWERS • {liveFollowers} IDs • SORT: {sort.toUpperCase()}</Text></View>) : <Text style={[styles.listTitle, { color: C.sub }]}>SEARCH RESULTS • {filtered.length} FOUND</Text>}
        ListEmptyComponent={!loading ? <View style={{ padding: 30, alignItems: 'center' }}><Text style={{ fontSize: 40 }}>🔍</Text><Text style={[styles.emptyTitle, { color: C.text }]}>No follower found</Text><Text style={[styles.emptySub, { color: C.sub }]}>{search.trim() ? `Try searching "${search}" with different spelling` : 'Is user ko abhi kisi ne follow nahi kiya'}</Text></View> : null}
        renderItem={renderItem} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }} showsVerticalScrollIndicator={false} initialNumToRender={20} maxToRenderPerBatch={20} windowSize={10} removeClippedSubviews={false} keyboardShouldPersistTaps="handled" />

      <Modal visible={showMenu} transparent animationType="fade" onRequestClose={() => setShowMenu(false)}><Pressable style={styles.modalBg} onPress={() => setShowMenu(false)}><View style={[styles.menuCard, { backgroundColor: C.card }]}><View style={styles.menuHandle} /><Text style={[styles.menuTitle, { color: C.text }]}>Options</Text><Text style={[styles.menuSec, { color: C.sub }]}>FOR FOLLOWERS • SORT BY</Text>{['Default', 'Name A-Z', 'Name Z-A', 'Most Followers'].map(s => (<Pressable key={s} onPress={() => { smoothUpdate(); setSort(s); setShowMenu(false); }} hitSlop={4} style={styles.menuRow}><Text style={[styles.menuText, { color: C.text }]}>{s}</Text>{sort === s && <Ionicons name="checkmark" size={20} color={PURPLE} />}</Pressable>))}<Pressable onPress={() => setShowMenu(false)} hitSlop={6} style={[styles.menuClose, { backgroundColor: C.card2 }]}><Text style={[styles.menuCloseText, { color: C.text }]}>Close</Text></Pressable></View></Pressable></Modal>
      <Modal visible={showSort} transparent animationType="fade" onRequestClose={() => setShowSort(false)}><Pressable style={styles.modalBg} onPress={() => setShowSort(false)}><View style={[styles.modalCard, { backgroundColor: C.card }]}><Text style={[styles.modalTitle, { color: C.text }]}>Sort Followers</Text>{['Default', 'Name A-Z', 'Name Z-A', 'Most Followers'].map(s => (<Pressable key={s} onPress={() => { smoothUpdate(); setSort(s); setShowSort(false); }} hitSlop={4} style={styles.modalRow}><Text style={[styles.modalText, { color: C.text }]}>{s}</Text>{sort === s && <Ionicons name="checkmark" size={20} color={PURPLE} />}</Pressable>))}</View></Pressable></Modal>

      <Modal visible={!!selectedUser} animationType="slide" onRequestClose={() => setSelectedUser(null)}>{selectedUser && (<SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }} keyboardShouldPersistTaps="handled"><View style={styles.header}><Pressable onPress={() => setSelectedUser(null)} hitSlop={10} style={styles.iconBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></Pressable><Text style={[styles.headerTitle, { color: C.text }]}>{selectedUser.name}</Text><View style={{ width: 38 }} /></View><View style={[styles.profileCard, { backgroundColor: C.card2, borderColor: C.border }]}><View style={{ flexDirection: 'row' }}><View style={[styles.bigAvatar, { backgroundColor: selectedUser.color, borderColor: PURPLE }]}><Text style={{ color: '#fff', fontSize: 36, fontWeight: '800' }}>{getLetter(selectedUser)}</Text></View><View style={{ flex: 1, marginLeft: 14 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.name, { fontSize: 20, color: C.text }]}>{selectedUser.name}</Text>{selectedUser.verified && <MaterialIcons name="verified" size={18} color="#1D9BF0" style={{ marginLeft: 5 }} />}</View><Text style={[styles.username, { fontSize: 13, color: C.sub }]}>{selectedUser.username} • Creator</Text><Text style={{ color: C.sub, fontSize: 13, marginTop: 6, lineHeight: 18 }}>{selectedUser.bio}{'\n'}Dreamer | Creator | Explorer</Text></View></View><View style={[styles.countsRow, { backgroundColor: C.card }]}><View style={styles.countBox}><Text style={[styles.countNum, { color: C.text }]}>12</Text><Text style={[styles.countLabel, { color: C.sub }]}>Posts</Text></View><View style={[styles.divider, { backgroundColor: C.border }]} /><View style={styles.countBox}><Text style={[styles.countNum, { color: C.text }]}>{selectedUser.followersCount || 0}</Text><Text style={[styles.countLabel, { color: C.sub }]}>Followers</Text></View></View><View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>{!selectedIsSelf && !selectedIsMe && (<Pressable style={[styles.editBtn, { backgroundColor: selectedFollowing ? C.card : PURPLE }]} onPress={() => toggleFollow(selectedUser.id)} hitSlop={6}><Text style={[styles.editText, { color: selectedFollowing ? C.text : '#fff' }]}>{selectedFollowing ? 'Following ✓' : '+ Follow'}</Text></Pressable>)}<Pressable style={[styles.shareBtn, { backgroundColor: C.card }]} onPress={() => { setSelectedUser(null); navigation?.navigate('ChatDetail', { name: selectedUser.name }); }} hitSlop={6}><Text style={[styles.editText, { color: C.text }]}>Message</Text></Pressable></View><Pressable style={{ backgroundColor: PURPLE, borderRadius: 12, paddingVertical: 11, alignItems: 'center', marginTop: 10 }} onPress={() => { const clean = selectedUser.username.replace('@',''); const u = selectedUser; setSelectedUser(null); setTimeout(() => { try { navigation?.push('UserProfile', { username: clean, name: u.name, user: u.name, avatar: null }); } catch(e){} }, 150); }} hitSlop={6}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>View Full Profile →</Text></Pressable><Text style={{ color: C.sub, fontSize: 11, marginTop: 8 }}>ID: {selectedUser ? showId(selectedUser, 0) : ''} • {selectedUser.bio}</Text><View style={{ marginTop: 16, gap: 10 }}><Text style={{ color: C.text, fontSize: 15, fontWeight: '800' }}>About {selectedUser.name.split(' ')[0]}</Text><Text style={{ color: C.sub, fontSize: 13, lineHeight: 19 }}>Hi! Main {selectedUser.name} hu. {selectedUser.bio} Mujhe follow karo, roz naye posts dalta hu. Raipur se hu, Nexo pe active rehta hu. 🚀</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{['Photography','Travel','Fashion','Nature'].map(t => (<View key={t} style={[styles.chip, { backgroundColor: PURPLE }]}><Text style={styles.chipText}>{t}</Text></View>))}</View></View></View><Text style={{ color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 12 }}>Ye {selectedUser.name} ka profile hai - Back dabake Followers pe wapas jao</Text></ScrollView></SafeAreaView>)}</Modal>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1 }, header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 }, iconBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, position: 'relative' }, headerTitle: { fontSize: 20, fontWeight: '800' }, headerSub: { fontSize: 12, marginTop: 1 },
  liveBarSingle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 16, borderRadius: 14, paddingVertical: 12, marginBottom: 10 }, liveNumSingle: { fontSize: 18, fontWeight: '800' }, liveLabelSingle: { fontSize: 13, fontWeight: '600' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, marginHorizontal: 16, marginBottom: 8, marginTop: 4 }, searchInput: { flex: 1, fontSize: 14 },
  secTitle: { fontSize: 16, fontWeight: '800', marginTop: 8 }, topAvatar: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5 }, topName: { fontSize: 12, fontWeight: '700', marginTop: 6 }, topUser: { fontSize: 10, marginTop: 1 }, dividerLine: { height: 1, backgroundColor: 'rgba(128,128,128,0.15)', marginVertical: 12 }, listTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 8, minHeight: 76 }, avatar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontSize: 28, fontWeight: '900', lineHeight: 30, textAlign: 'center', textTransform: 'uppercase' }, verifiedBadge: { position: 'absolute', bottom: 0, right: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: isDark ? '#000' : '#fff' },
  name: { fontSize: 15, fontWeight: '700' }, username: { fontSize: 12, marginTop: 1 }, bio: { fontSize: 12, marginTop: 1 }, followBtn: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, minWidth: 104, alignItems: 'center' }, followText: { fontSize: 13, fontWeight: '800' }, emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 10 }, emptySub: { fontSize: 13, marginTop: 4, textAlign: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }, modalCard: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 30 }, modalTitle: { fontSize: 17, fontWeight: '800', marginBottom: 8 }, modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 }, modalText: { fontSize: 15, fontWeight: '600' },
  menuCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 28 }, menuHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#444', alignSelf: 'center', marginBottom: 12 }, menuTitle: { fontSize: 18, fontWeight: '900', marginBottom: 10 }, menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }, menuText: { fontSize: 15, fontWeight: '800' }, menuDivider: { height: 1, marginVertical: 10 }, menuSec: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 8 }, menuClose: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 }, menuCloseText: { fontWeight: '800', fontSize: 14 },
  profileCard: { marginHorizontal: 16, borderRadius: 20, padding: 16, borderWidth: 1 }, bigAvatar: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 3 }, countsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, borderRadius: 14, paddingVertical: 10 }, countBox: { flex: 1, alignItems: 'center' }, countNum: { fontSize: 17, fontWeight: '800' }, countLabel: { fontSize: 11, marginTop: 2 }, divider: { width: 1, height: 30 }, editBtn: { flex: 1, borderRadius: 12, paddingVertical: 11, alignItems: 'center' }, shareBtn: { borderRadius: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, editText: { fontWeight: '700', fontSize: 14 }, chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 }, chipText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});