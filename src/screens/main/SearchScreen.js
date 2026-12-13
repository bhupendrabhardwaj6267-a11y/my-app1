// src/screens/main/SearchScreen.js - SEARCH + BACKEND - Start Khali + Kahi se bhi ID dhoondhega
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet, Alert, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { toggleFollowUser, subscribeFollowing, getFollowingList, isFollowingUser, loadFollowingFromPhone } from '../../FollowingStore';
import { API_URL, getAllUsers, searchUsers } from '../../api';

const getTheme = (isDark, accent) => isDark ? {
  dark: true, bg: '#050508', card: '#12121A', cardUp: '#1A1A26', border: '#23232E', text: '#FFFFFF', sub: '#9C9CA8', inputBg: '#12121A', lightPurple: '#1E1B2E',
  purple: accent,
} : {
  dark: false, bg: '#FFFFFF', card: '#F2F2F7', cardUp: '#FFFFFF', border: '#E5E5EA', text: '#000000', sub: '#6B6B70', inputBg: '#F2F2F7', lightPurple: '#F3EFFC',
  purple: accent,
};

const AVATAR_COLORS = ['#EC4899', '#06B6D4', '#F59E0B', '#22C55E', '#9333EA', '#EF4444', '#8B5CF6'];
const getColor = (name) => { let h = 0; for (let i = 0; i < (name || 'A').length; i++) h += (name || 'A').charCodeAt(i); return AVATAR_COLORS[h % AVATAR_COLORS.length]; };
// Backend se aaye User ko Card jaisa banao - Naam / @id / Bio sab se search hoga
const normalizeUser = (u, i) => {
  const name = u.fullName || u.name || u.username || 'Nexo User';
  const username = (u.username || u.handle || `user${i}`).replace('@', '');
  return {
    id: String(u.id || u._id || i),
    name, handle: '@' + username, username,
    color: u.color || getColor(name), letter: name.charAt(0).toUpperCase(),
    followers: Number(u.followersCount || u.followers || 0),
    followersText: u.followersText || (Number(u.followersCount || u.followers || 0) >= 1000 ? (Number(u.followersCount || 0) / 1000).toFixed(1) + 'K' : String(u.followers || 0)),
    verified: !!u.verified,
    bio: u.bio || `${name} • Nexo Creator`,
    category: u.category || 'Creator',
    photo: u.photo || u.avatarUrl || null,
    raw: u,
  };
};

export default function SearchScreen({ navigation, route }) {
  const { isDark, C: themeC } = useTheme();
  const accent = themeC?.purple ?? '#7C3AED';
  const T = useMemo(() => {
    const base = getTheme(isDark, accent);
    return { ...base, bg: themeC?.bg ?? base.bg, card: themeC?.card ?? base.card, cardUp: themeC?.cardUp ?? base.cardUp, border: themeC?.border ?? base.border, text: themeC?.title ?? themeC?.text ?? base.text, sub: themeC?.sub ?? themeC?.subText ?? base.sub, lightPurple: themeC?.lightPurple ?? base.lightPurple };
  }, [isDark, accent, themeC]);

  const [q, setQ] = useState(route?.params?.query || '');
  const [recent, setRecent] = useState([]); // ✅ FIX - Start me khali, koi nakli recent nahi
  const [followMap, setFollowMap] = useState({});
  const [allUsers, setAllUsers] = useState([]); // ✅ Backend se aayenge
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  // ✅ Backend se saare User lao - Start me khali, phir Backend se bharenge
  const loadUsers = useCallback(async () => {
    setLoading(true);
    const list = await getAllUsers();
    setAllUsers(list.map(normalizeUser));
    setLoading(false);
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  // Recent - Phone me save hoga
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem('nexo_recent_search');
        if (s) setRecent(JSON.parse(s));
      } catch {}
    })();
  }, []);

  const saveRecent = async (list) => {
    setRecent(list);
    try { await AsyncStorage.setItem('nexo_recent_search', JSON.stringify(list)); } catch {}
  };

  const syncFollow = useCallback(() => {
    try {
      const list = getFollowingList() || [];
      const map = {};
      list.forEach(u => {
        const un = String(u.username || '').replace('@', '').toLowerCase();
        if (un) map[un] = true;
      });
      setFollowMap(map);
    } catch (e) {}
  }, []);

  useEffect(() => {
    loadFollowingFromPhone?.().then(() => syncFollow()).catch(() => syncFollow());
    const unsub = subscribeFollowing ? subscribeFollowing(() => syncFollow()) : () => {};
    syncFollow();
    return () => unsub && unsub();
  }, [syncFollow]);

  const isFollowed = (creator) => {
    const un = String(creator.username || creator.handle || '').replace('@', '').toLowerCase();
    return !!followMap[un] || (isFollowingUser ? isFollowingUser(creator.handle) : false);
  };

  const onFollowPress = async (creator) => {
    const handle = creator.handle;
    const was = isFollowed(creator);
    const un = String(creator.username).toLowerCase();
    setFollowMap(prev => {
      const next = { ...prev };
      if (was) delete next[un]; else next[un] = true;
      return next;
    });
    try {
      await toggleFollowUser(handle);
      setTimeout(() => syncFollow(), 50);
    } catch (e) {
      setFollowMap(prev => {
        const next = { ...prev };
        if (was) next[un] = true; else delete next[un];
        return next;
      });
      Alert.alert('Try Again', 'Follow nahi hua');
    }
  };

  const addToRecent = (val) => {
    const v = (val || '').trim();
    if (!v) return;
    const next = [v, ...recent.filter(x => x.toLowerCase() !== v.toLowerCase())].slice(0, 5);
    saveRecent(next);
  };
  const pick = (t) => { setQ(t); addToRecent(t); };

  // ✅ FIX - Search - Backend + Local dono se - Naam / @id / Bio / Category sab se milega
  const creators = useMemo(() => {
    const query = q.toLowerCase().trim().replace('@', '');
    if (!query) return [];
    const list = allUsers.filter(u => (u.name + ' ' + u.handle + ' ' + u.username + ' ' + u.bio + ' ' + u.category).toLowerCase().includes(query));
    return list.sort((a, b) => b.followers - a.followers);
  }, [q, allUsers]);

  // ✅ Backend Search - Type karte hi Backend se bhi dhoondhega
  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) return;
    setSearching(true);
    const t = setTimeout(async () => {
      const backendList = await searchUsers(query);
      if (backendList.length > 0) {
        const norm = backendList.map(normalizeUser);
        setAllUsers(prev => {
          const map = new Map(prev.map(p => [p.username.toLowerCase(), p]));
          norm.forEach(n => map.set(n.username.toLowerCase(), n));
          return Array.from(map.values());
        });
      }
      setSearching(false);
    }, 500);
    return () => clearTimeout(t);
  }, [q]);

  const TRENDING = useMemo(() => [...allUsers].sort((a, b) => b.followers - a.followers).slice(0, 4), [allUsers]);

  const goToUserProfile = (u) => {
    try { navigation.navigate('UserProfile', { userId: u.id, username: u.handle, name: u.name, avatarColor: u.color, avatarText: u.letter, bio: u.bio, followers: u.followersText, verified: u.verified, isFollowing: isFollowed(u), photo: u.photo }); }
    catch (e) { Alert.alert('Profile', u.name); }
  };

  const FollowButton = ({ creator }) => {
    const isF = isFollowed(creator);
    return (
      <Pressable onPress={() => onFollowPress(creator)} style={[styles.followBtn, isF ? { backgroundColor: T.cardUp, borderWidth: 1, borderColor: T.border } : { backgroundColor: T.purple }]}>
        {isF && <Ionicons name="checkmark" size={14} color={T.purple} />}
        <Text style={[styles.followBtnText, { color: isF ? T.purple : '#fff' }]}>{isF ? 'Following' : 'Follow'}</Text>
      </Pressable>
    );
  };

  const CreatorCard = ({ u }) => (
    <Pressable onPress={() => goToUserProfile(u)} style={[styles.userCard, { backgroundColor: T.card, borderColor: T.border }]}>
      {u.photo ? <Image source={{ uri: u.photo }} style={[styles.avatar, { backgroundColor: u.color }]} /> : <View style={[styles.avatar, { backgroundColor: u.color }]}><Text style={styles.avatarText}>{u.letter}</Text></View>}
      <View style={{ flex: 1, flexShrink: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={[styles.rowText, { color: T.text }]} numberOfLines={1}>{u.name}</Text>{u.verified && <Ionicons name="checkmark-circle" size={16} color="#34C759" />}</View>
        <Text style={[styles.userSub, { color: T.sub }]} numberOfLines={1}>{u.handle} • {u.followersText} followers • {u.category}</Text>
        <Text style={[styles.userBio, { color: T.sub }]} numberOfLines={1}>{u.bio}</Text>
      </View>
      <FollowButton creator={u} />
    </Pressable>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: T.bg }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.iconBtn, { backgroundColor: T.card, borderColor: T.border }]}><Ionicons name="chevron-back" size={24} color={T.text} /></Pressable>
        <View style={[styles.searchBox, { backgroundColor: T.inputBg, borderColor: T.border }]}>
          <Ionicons name="search" size={20} color={T.purple} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search Creator by name / @id..." placeholderTextColor={T.sub} style={[styles.input, { color: T.text }]} returnKeyType="search" onSubmitEditing={() => addToRecent(q)} />
          {q.length > 0 && <Pressable onPress={() => setQ('')} hitSlop={8}><Ionicons name="close-circle" size={20} color={T.sub} /></Pressable>}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        {q.trim() === '' ? (
          <View>
            <Text style={[styles.heroSmall, { color: T.purple }]}>NEXO • CREATORS</Text>
            <Text style={[styles.heroTitle, { color: T.text }]}>Find Creator,{'\n'}<Text style={{ color: T.purple }}>Follow Creator.</Text></Text>
            <Text style={[styles.heroSub, { color: T.sub }]}>Post mat dhoondo, Creator dhoondo. Popular pehle dikhega.</Text>

            {loading ? <ActivityIndicator color={T.purple} style={{ marginTop: 30 }} /> : (
              <>
                <Text style={[styles.section, { color: T.text, marginTop: 20 }]}>🔥 Trending Creators • Most Followed</Text>
                {TRENDING.length === 0 && <Text style={{ color: T.sub, fontSize: 13 }}>Abhi koi Creator nahi hai. Signup karte hi yaha dikhega.</Text>}
                {TRENDING.map(u => <CreatorCard key={u.id} u={u} />)}

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
                  <Text style={[styles.section, { color: T.text }]}>Recent Searches</Text>
                  <Pressable onPress={() => saveRecent([])}><Text style={{ color: T.purple, fontWeight: '800', fontSize: 13 }}>Clear All</Text></Pressable>
                </View>
                {recent.length === 0 && <Text style={{ color: T.sub, fontSize: 13 }}>Koi recent search nahi hai.</Text>}
                {recent.map(r => (
                  <View key={r} style={[styles.recentRow, { borderBottomColor: T.border }]}>
                    <Pressable onPress={() => pick(r)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                      <View style={[styles.recentIcon, { backgroundColor: T.lightPurple }]}><Ionicons name="time-outline" size={18} color={T.purple} /></View>
                      <Text style={[styles.rowText, { color: T.text }]} numberOfLines={1}>{r}</Text>
                    </Pressable>
                    <Pressable onPress={() => saveRecent(recent.filter(x => x !== r))} hitSlop={8}><Ionicons name="close" size={18} color={T.sub} /></Pressable>
                  </View>
                ))}

                <Text style={[styles.section, { color: T.text, marginTop: 20 }]}>All Creators • {allUsers.length}</Text>
                {allUsers.map(u => <CreatorCard key={u.id} u={u} />)}
              </>
            )}
          </View>
        ) : (
          <View>
            <Text style={[styles.resultText, { color: T.text }]}>Creators for <Text style={{ color: T.purple, fontWeight: '900' }}>"{q}"</Text> • {creators.length} found {searching ? '...' : ''}</Text>
            <Text style={{ color: T.sub, fontSize: 12, marginBottom: 12 }}>Popular Creator pehle • Sirf ID dikhega, Post nahi</Text>
            {creators.map(u => <CreatorCard key={u.id} u={u} />)}
            {creators.length === 0 && !searching && (
              <View style={{ alignItems: 'center', marginTop: 30 }}>
                <View style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: T.lightPurple, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="search" size={40} color={T.purple} /></View>
                <Text style={{ color: T.text, fontWeight: '800', fontSize: 17, marginTop: 14, textAlign: 'center' }}>No Creator for "{q}"</Text>
                <Text style={{ color: T.sub, textAlign: 'center', marginTop: 6 }}>Spelling check karo ya @id se try karo. Ex: @rohan.mehta</Text>
                <Pressable onPress={() => setQ('')} style={{ backgroundColor: T.purple, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 12, marginTop: 16 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Clear Search</Text></Pressable>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 25, paddingHorizontal: 14, height: 50 },
  input: { flex: 1, fontSize: 15, height: 50 },
  heroSmall: { fontSize: 11, fontWeight: '800', letterSpacing: 2, marginTop: 6 },
  heroTitle: { fontSize: 30, fontWeight: '900', lineHeight: 34, marginTop: 4 },
  heroSub: { fontSize: 14, marginTop: 4 },
  section: { fontSize: 17, fontWeight: '800', marginBottom: 10 },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 0.5 },
  recentIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  rowText: { fontSize: 15, fontWeight: '700' },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 12, marginBottom: 10 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '900', fontSize: 18 },
  userSub: { fontSize: 12, marginTop: 1 },
  userBio: { fontSize: 12, marginTop: 2 },
  followBtn: { height: 32, minWidth: 82, paddingHorizontal: 14, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  followBtnText: { fontWeight: '800', fontSize: 13 },
  resultText: { fontSize: 15, marginBottom: 4 },
});
