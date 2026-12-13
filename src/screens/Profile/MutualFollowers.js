// File: src/screens/Profile/MutualFollowersScreen.js - FINAL - ThemeContext + Followers Sync FIXED
import React, { useState, useMemo, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, FlatList, Alert, Vibration, Platform, RefreshControl, Modal, LayoutAnimation, UIManager, Animated, ScrollView, Pressable, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { toggleFollowUser } from '../../FollowStore';

const { width } = Dimensions.get('window');
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FALLBACK_PURPLE = '#7C3AED';
const PINK = '#EC4899';
const CYAN = '#06B6D4';
const GREEN = '#22C55E';

const FIRST = ['Tech','Travel','Creative','Motivation','Rohan','Priya','Aman','Sneha','Vikash','Neha','Rahul','Kavita','Arjun','Ishita','Dev','Ananya','Rohan','Meera','Karan','Pooja'];
const LAST = ['World','Diaries','Hub','Daily','Mehta','Verma','Singh','Patel','Kumar','Gupta','Yadav','Mehta','Rao','Iyer','Joshi','Nair','Chauhan','Thakur','Dubey','Mishra'];
const BIOS = ['Tech News Daily 🤖','Travel the world ✈️','Creator Community 🎨','Daily Motivation 💪','Photographer 📸','Travel • Food ✈️','Coder 💻','Dancer ❤️','Fitness 💪','Artist 🎨','Music 🎵','Chef 🍳','Tech 🤖','Fashion 👗','Writer ✍️','Creator ❤️','Dreamer 🚀','Explorer 🌍','Foodie 🍕','Fitness 💪'];
const COLORS = ['#7C3AED','#EC4899','#0EA5E9','#F59E0B','#22C55E','#8B5CF6','#6366F1','#F97316','#06B6D4','#EF4444'];

const makeMutual = (count) => {
  const list = [];
  for (let i = 0; i < count; i++) {
    const f = FIRST[i % FIRST.length];
    const l = LAST[i % LAST.length];
    const name = `${f} ${l}`;
    const username = `@${f.toLowerCase()}.${l.toLowerCase()}`;
    list.push({
      id: `mutual_${1001+i}`,
      name, username,
      bio: BIOS[i % BIOS.length],
      color: COLORS[i % COLORS.length],
      verified: i % 3 === 0,
      isFollowing: i !== 4,
      isCloseFriend: i % 5 === 0,
      mutualCount: 12 + (i*7)%80,
      followersCount: 1200 + (i*317)%9800,
      posts: 42 + (i*13)%200,
      lastActive: i % 2 === 0 ? 'Active now' : `${i+1}h ago`,
      isOnline: i % 2 === 0,
    });
  }
  return list;
};

export default function MutualFollowersScreen({ navigation, route }) {
  // ✅ FIX 1 - THEME - Hardcoded #000 HATA DIYA, ThemeContext LAGA DIYA - Bilkul Profile jaisa
  const theme = useTheme() || {};
  const themeC = theme?.C || theme?.colors || {};
  const PURPLE = themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : true);
  const C = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', border: isDark ? '#23232E' : '#E5E5EA', purple: PURPLE };
  const styles = makeStyles(isDark, PURPLE, C);

  // ✅ FIX 2 - SYNC - Followers se list aayi hai toh wahi use karo, nahi aayi toh 25 banao
  const initialMutual = route?.params?.mutual ?? route?.params?.mutualUsers ?? null;
  const [users, setUsers] = useState(() => initialMutual && initialMutual.length > 0 ? initialMutual : makeMutual(route?.params?.count ?? 25));
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState('Default');
  const [showSort, setShowSort] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const scaleAnims = useRef({}).current;

  const vibrate = () => { if (Platform.OS !== 'web') Vibration.vibrate(8); };
  const smooth = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  const onRefresh = useCallback(() => { setRefreshing(true); setTimeout(()=>setRefreshing(false), 800); }, []);

  // ✅ FIX 3 - GO BACK PE FOLLOWERS KO POORI LIST WAPAS BHEJO - Tabhi Mutual ka badlav Followers me dikhega
  const goBack = useCallback(() => {
    const followingCount = users.filter(u => u.isFollowing).length;
    if (route?.params?.onFollowingChange) route.params.onFollowingChange(followingCount);
    if (route?.params?.onMutualChange) route.params.onMutualChange(users);
    if (route?.params?.onGoBack) route.params.onGoBack({ mutual: users, mutualUsers: users, following: followingCount, followingCount });
    try { navigation?.navigate({ name: 'FollowersScreen', params: { updatedMutual: users, updatedFollowing: followingCount }, merge: true }); } catch(e) { navigation?.goBack?.(); }
  }, [navigation, users, route]);

  // ✅ FIX 4 - FOLLOW / UNFOLLOW - Store ko bhi batao + Followers ko bhi batao
  const toggleFollow = useCallback(async (id) => {
    vibrate(); smooth();
    if (!scaleAnims[id]) scaleAnims[id] = new Animated.Value(1);
    Animated.sequence([
      Animated.timing(scaleAnims[id], { toValue: 0.9, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnims[id], { toValue: 1, friction: 4, useNativeDriver: true })
    ]).start();
    const target = users.find(u => u.id === id);
    // 1. FollowStore ko batao - FollowersScreen isko sun raha hai, isliye waha bhi update hoga
    try { if (target && typeof toggleFollowUser === 'function') await toggleFollowUser(target.username); } catch(e) {}
    // 2. Local list update
    setUsers(prev => {
      const next = prev.map(u => u.id===id ? {...u, isFollowing: !u.isFollowing} : u);
      // 3. Followers ko turant batao - Back ka wait mat karo
      if (route?.params?.onFollowingChange) route.params.onFollowingChange(next.filter(u => u.isFollowing).length);
      if (route?.params?.onMutualChange) route.params.onMutualChange(next);
      return next;
    });
    setSelectedUser(prev => prev && prev.id===id ? {...prev, isFollowing: !prev.isFollowing} : prev);
  }, [scaleAnims, users, route]);

  const unfollowAlert = useCallback((user) => {
    vibrate();
    Alert.alert('Unfollow?', `${user.name} ko unfollow kar du?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unfollow', style: 'destructive', onPress: async () => {
        smooth();
        try { if (typeof toggleFollowUser === 'function') await toggleFollowUser(user.username); } catch(e) {}
        setUsers(prev => {
          const next = prev.map(u => u.id===user.id ? {...u, isFollowing:false} : u);
          if (route?.params?.onFollowingChange) route.params.onFollowingChange(next.filter(u => u.isFollowing).length);
          if (route?.params?.onMutualChange) route.params.onMutualChange(next);
          return next;
        });
      } },
    ]);
  }, [route]);

  const toggleCloseFriend = useCallback((id) => {
    vibrate(); smooth();
    setUsers(prev => {
      const next = prev.map(u => u.id===id ? {...u, isCloseFriend: !u.isCloseFriend} : u);
      if (route?.params?.onMutualChange) route.params.onMutualChange(next);
      return next;
    });
  }, [route]);

  const filtered = useMemo(() => {
    let l = [...users];
    if (filter === 'Following') l = l.filter(u => u.isFollowing);
    if (filter === 'Not Following') l = l.filter(u => !u.isFollowing);
    if (filter === 'Close Friends') l = l.filter(u => u.isCloseFriend);
    if (search.trim()) {
      const q = search.toLowerCase();
      l = l.filter(u => u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || u.bio.toLowerCase().includes(q));
    }
    if (sort === 'Name A-Z') l.sort((a,b)=>a.name.localeCompare(b.name));
    if (sort === 'Name Z-A') l.sort((a,b)=>b.name.localeCompare(a.name));
    if (sort === 'Most Followers') l.sort((a,b)=>b.followersCount-a.followersCount);
    if (sort === 'Most Mutual') l.sort((a,b)=>b.mutualCount-a.mutualCount);
    return l;
  }, [users, search, filter, sort]);

  const followingCount = users.filter(u=>u.isFollowing).length;
  const closeCount = users.filter(u=>u.isCloseFriend).length;

  const renderItem = ({ item, index }) => {
    if (!scaleAnims[item.id]) scaleAnims[item.id] = new Animated.Value(1);
    return (
      <Animated.View style={{ transform: [{ scale: scaleAnims[item.id] }] }}>
        <View style={[styles.card, { backgroundColor: C.card2, borderColor: C.border }]}>
          <Pressable onPress={() => { vibrate(); setSelectedUser(item); }} style={{ flexDirection: 'row', flex: 1, alignItems: 'center', gap: 12 }}>
            <View style={styles.avatarWrap}>
              <LinearGradient colors={[item.color, PINK, PURPLE]} style={styles.avatarRing}>
                <View style={[styles.avatar, { backgroundColor: item.color, borderColor: isDark ? '#000' : '#fff' }]}>
                  <Text style={styles.avatarText}>{item.name[0]}</Text>
                </View>
              </LinearGradient>
              {item.isOnline && <View style={[styles.onlineDot, { borderColor: isDark ? '#000' : '#fff' }]} />}
              {item.isCloseFriend && <View style={[styles.starBadge, { borderColor: isDark ? '#000' : '#fff' }]}><Text style={{ fontSize: 9 }}>⭐</Text></View>}
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={[styles.name, { color: C.text }]} numberOfLines={1}>{item.name}</Text>
                {item.verified && <Ionicons name="checkmark-circle" size={16} color="#A78BFA" />}
                {item.isCloseFriend && <View style={styles.closeChip}><Text style={styles.closeChipText}>CLOSE</Text></View>}
              </View>
              <Text style={[styles.username, { color: C.sub }]} numberOfLines={1}>{item.username}</Text>
              <Text style={[styles.bio, { color: C.sub }]} numberOfLines={1}>{item.bio}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
                <View style={[styles.mutualPill, { backgroundColor: isDark ? 'rgba(124,58,237,0.2)' : '#F3EFFF' }]}><Text style={[styles.mutualPillText, { color: isDark ? '#C4B5FD' : PURPLE }]}>👥 {item.mutualCount} mutual</Text></View>
                <Text style={{ color: item.isOnline ? GREEN : C.sub, fontSize: 11, fontWeight: '600' }}>• {item.lastActive}</Text>
              </View>
            </View>
          </Pressable>
          <View style={{ gap: 7, alignItems: 'flex-end' }}>
            {item.isFollowing ? (
              <TouchableOpacity onPress={() => unfollowAlert(item)} style={[styles.followingBtn, { borderColor: C.border }]}>
                <Text style={[styles.followingText, { color: C.text }]}>Following ✓</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => toggleFollow(item.id)} style={styles.followBtn}>
                <LinearGradient colors={[PURPLE, PINK]} style={styles.followGradient}>
                  <Text style={styles.followText}>Follow</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => toggleCloseFriend(item.id)} hitSlop={8}>
              <Text style={{ color: item.isCloseFriend ? '#F59E0B' : C.sub, fontSize: 11, fontWeight: '700' }}>
                {item.isCloseFriend ? '★ Close Friend' : '☆ Close Friend'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <LinearGradient colors={isDark ? ['#1A0B2E','#000','#1A0B2E'] : ['#F3EFFF','#FFFFFF','#F3EFFF']} style={styles.headerBg}>
        <View style={styles.header}>
          <TouchableOpacity onPress={goBack} style={[styles.iconBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }]}>
            <Ionicons name="arrow-back" size={24} color={C.text} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[styles.headerTitle, { color: C.text }]}>Mutual Followers</Text>
            <Text style={[styles.headerSub, { color: C.sub }]}>💜 {users.length} people • You follow each other</Text>
          </View>
          <TouchableOpacity onPress={() => { vibrate(); setShowSort(true); }} style={[styles.iconBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }]}>
            <Ionicons name="options" size={22} color={C.text} />
            <View style={styles.sortDot} />
          </TouchableOpacity>
        </View>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF', borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E9D5FF' }]}><Text style={[styles.statNum, { color: C.text }]}>{users.length}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Mutual</Text></View>
          <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF', borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E9D5FF' }]}><Text style={[styles.statNum, { color: PINK }]}>{followingCount}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Following</Text></View>
          <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF', borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E9D5FF' }]}><Text style={[styles.statNum, { color: '#F59E0B' }]}>{closeCount}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Close Friends</Text></View>
        </View>
        <View style={[styles.searchBox, { backgroundColor: C.card, borderColor: C.border }]}>
          <Ionicons name="search" size={19} color={C.sub} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search mutual followers..." placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} autoCapitalize="none" selectionColor={PURPLE} />
          {search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={19} color={C.sub} /></TouchableOpacity>}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 4 }}>
          {['All','Following','Not Following','Close Friends'].map(f => (
            <TouchableOpacity key={f} onPress={() => { vibrate(); setFilter(f); }} style={[styles.filterChip, { backgroundColor: filter===f ? PURPLE : C.card, borderColor: filter===f ? PURPLE : C.border }]}>
              <Text style={[styles.filterText, { color: filter===f ? '#fff' : C.sub }]}>{f} {f==='All' ? `(${users.length})` : f==='Following' ? `(${followingCount})` : f==='Close Friends' ? `(${closeCount})` : `(${users.length-followingCount})`}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </LinearGradient>

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[styles.listTitle, { color: C.sub }]}>ALL MUTUAL • {filtered.length} • SORT: {sort.toUpperCase()}</Text>
            <TouchableOpacity onPress={() => { vibrate(); setShowSort(true); }}><Text style={{ color: isDark ? '#A78BFA' : PURPLE, fontSize: 12, fontWeight: '800' }}>Sort ↕</Text></TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          <View style={{ padding: 40, alignItems: 'center' }}>
            <Text style={{ fontSize: 50 }}>🔍</Text>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '800', marginTop: 10 }}>No mutual found</Text>
            <Text style={{ color: C.sub, fontSize: 13, marginTop: 4, textAlign: 'center' }}>Try different search or filter</Text>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footerCard}>
            <LinearGradient colors={isDark ? ['rgba(124,58,237,0.25)','rgba(236,72,153,0.15)'] : ['#F3EFFF','#FFE4F1']} style={[styles.footerGradient, { borderColor: PURPLE }]}>
              <Text style={{ fontSize: 20 }}>⚠️</Text>
              <Text style={[styles.footerText, { color: C.text }]}>People you follow back.</Text>
              <Text style={[styles.footerSub, { color: C.sub }]}>Ye wo log hai jo tumhe bhi follow karte hai aur tum bhi unhe follow karte ho. 💜</Text>
            </LinearGradient>
          </View>
        }
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30 }}
        showsVerticalScrollIndicator={false}
      />

      <Modal visible={showSort} transparent animationType="fade" onRequestClose={() => setShowSort(false)}>
        <TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={() => setShowSort(false)}>
          <View style={[styles.modalCard, { backgroundColor: C.card }]}>
            <View style={styles.handle} />
            <Text style={[styles.modalTitle, { color: C.text }]}>Sort Mutual Followers</Text>
            {['Default','Name A-Z','Name Z-A','Most Followers','Most Mutual'].map(s => (
              <TouchableOpacity key={s} onPress={() => { smooth(); setSort(s); setShowSort(false); }} style={[styles.modalRow, { borderBottomColor: C.border }]}>
                <Text style={[styles.modalText, { color: C.text }]}>{s}</Text>
                {sort===s && <Ionicons name="checkmark" size={20} color={PURPLE} />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity onPress={() => setShowSort(false)} style={[styles.closeBtn, { backgroundColor: C.card2 }]}><Text style={[styles.closeText, { color: C.text }]}>Close</Text></TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={!!selectedUser} animationType="slide" onRequestClose={() => setSelectedUser(null)}>
        {selectedUser && (
          <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
              <View style={styles.header}>
                <TouchableOpacity onPress={() => setSelectedUser(null)} style={[styles.iconBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }]}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
                <Text style={[styles.headerTitle, { color: C.text }]}>{selectedUser.name}</Text>
                <View style={{ width: 38 }} />
              </View>
              <View style={[styles.profileCard, { backgroundColor: C.card2, borderColor: C.border }]}>
                <LinearGradient colors={[selectedUser.color, PURPLE]} style={styles.profileBanner} />
                <View style={{ alignItems: 'center', marginTop: -42 }}>
                  <View style={[styles.bigAvatar, { backgroundColor: selectedUser.color, borderColor: isDark ? '#000' : '#fff' }]}>
                    <Text style={{ color: '#fff', fontSize: 36, fontWeight: '800' }}>{selectedUser.name[0]}</Text>
                  </View>
                  <Text style={{ color: C.text, fontSize: 20, fontWeight: '800', marginTop: 8 }}>{selectedUser.name} {selectedUser.verified && <Ionicons name="checkmark-circle" size={18} color="#A78BFA" />}</Text>
                  <Text style={{ color: C.sub, fontSize: 13 }}>{selectedUser.username} • {selectedUser.bio}</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                    <View style={[styles.mutualPill, { backgroundColor: isDark ? 'rgba(124,58,237,0.2)' : '#F3EFFF' }]}><Text style={[styles.mutualPillText, { color: isDark ? '#C4B5FD' : PURPLE }]}>👥 {selectedUser.mutualCount} mutual</Text></View>
                    <View style={[styles.mutualPill, { backgroundColor: 'rgba(34,197,94,0.15)' }]}><Text style={[styles.mutualPillText, { color: '#4ADE80' }]}>● {selectedUser.lastActive}</Text></View>
                  </View>
                </View>
                <View style={[styles.countsRow, { backgroundColor: C.card }]}>
                  <View style={styles.countBox}><Text style={[styles.countNum, { color: C.text }]}>{selectedUser.posts}</Text><Text style={[styles.countLabel, { color: C.sub }]}>Posts</Text></View>
                  <View style={[styles.divider, { backgroundColor: C.border }]} />
                  <View style={styles.countBox}><Text style={[styles.countNum, { color: C.text }]}>{selectedUser.followersCount}</Text><Text style={[styles.countLabel, { color: C.sub }]}>Followers</Text></View>
                  <View style={[styles.divider, { backgroundColor: C.border }]} />
                  <View style={styles.countBox}><Text style={[styles.countNum, { color: C.text }]}>{selectedUser.followersCount-200}</Text><Text style={[styles.countLabel, { color: C.sub }]}>Following</Text></View>
                </View>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, paddingHorizontal: 16 }}>
                  <TouchableOpacity style={{ flex: 1 }} onPress={() => toggleFollow(selectedUser.id)}>
                    <LinearGradient colors={selectedUser.isFollowing ? [C.card, C.card] : [PURPLE, PINK]} style={styles.profileBtn}>
                      <Text style={{ color: selectedUser.isFollowing ? C.text : '#fff', fontWeight: '800' }}>{selectedUser.isFollowing ? 'Following ✓' : '+ Follow'}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.profileBtn, { backgroundColor: C.card, flex: 1 }]} onPress={() => { setSelectedUser(null); navigation?.navigate('ChatDetail', { name: selectedUser.name }); }}>
                    <Text style={{ color: C.text, fontWeight: '800' }}>Message</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity style={[styles.viewProfileBtn, { backgroundColor: isDark ? '#fff' : '#111111' }]} onPress={() => { const u = selectedUser; setSelectedUser(null); setTimeout(() => { try { navigation?.push('UserProfile', { username: u.username.replace('@',''), name: u.name }); } catch(e){} }, 150); }}>
                  <Text style={{ color: isDark ? '#000' : '#fff', fontWeight: '800' }}>View Full Profile →</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1 },
  headerBg: { paddingBottom: 12, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  iconBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, position: 'relative' },
  sortDot: { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: PINK },
  headerTitle: { fontSize: 20, fontWeight: '900' },
  headerSub: { fontSize: 12, marginTop: 1 },
  statsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 6, marginBottom: 10 },
  statCard: { flex: 1, borderWidth: 1, borderRadius: 16, paddingVertical: 10, alignItems: 'center' },
  statNum: { fontSize: 18, fontWeight: '900' },
  statLabel: { fontSize: 10, marginTop: 1, fontWeight: '700' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, marginHorizontal: 16, marginBottom: 10 },
  searchInput: { flex: 1, fontSize: 14 },
  filterChip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  filterText: { fontSize: 12, fontWeight: '800' },
  listTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 20, padding: 12, marginBottom: 10 },
  avatarWrap: { position: 'relative' },
  avatarRing: { padding: 2.5, borderRadius: 30 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 13, height: 13, borderRadius: 6.5, backgroundColor: GREEN, borderWidth: 2 },
  starBadge: { position: 'absolute', top: -4, right: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#F59E0B', alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  name: { fontSize: 15, fontWeight: '800' },
  username: { fontSize: 12, marginTop: 1 },
  bio: { fontSize: 12, marginTop: 1 },
  mutualPill: { borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3 },
  mutualPillText: { fontSize: 10, fontWeight: '800' },
  closeChip: { backgroundColor: '#F59E0B', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2 },
  closeChipText: { color: '#000', fontSize: 8, fontWeight: '900' },
  followingBtn: { backgroundColor: 'transparent', borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, minWidth: 100, alignItems: 'center' },
  followingText: { fontSize: 13, fontWeight: '800' },
  followBtn: { borderRadius: 20, overflow: 'hidden', minWidth: 100 },
  followGradient: { paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center' },
  followText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  footerCard: { marginTop: 10, borderRadius: 16, overflow: 'hidden' },
  footerGradient: { padding: 14, borderWidth: 1, borderRadius: 16, alignItems: 'flex-start', gap: 4 },
  footerText: { fontSize: 14, fontWeight: '800' },
  footerSub: { fontSize: 12, lineHeight: 17 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 28 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#444', alignSelf: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '900', marginBottom: 10 },
  modalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1 },
  modalText: { fontSize: 15, fontWeight: '600' },
  closeBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  closeText: { fontWeight: '800' },
  profileCard: { marginHorizontal: 16, borderRadius: 22, paddingBottom: 16, borderWidth: 1, overflow: 'hidden' },
  profileBanner: { height: 80 },
  bigAvatar: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  countsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, borderRadius: 14, paddingVertical: 10, marginHorizontal: 16 },
  countBox: { flex: 1, alignItems: 'center' },
  countNum: { fontSize: 17, fontWeight: '800' },
  countLabel: { fontSize: 11, marginTop: 2 },
  divider: { width: 1, height: 30 },
  profileBtn: { borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  viewProfileBtn: { borderRadius: 12, paddingVertical: 11, alignItems: 'center', marginHorizontal: 16, marginTop: 10 },
});
