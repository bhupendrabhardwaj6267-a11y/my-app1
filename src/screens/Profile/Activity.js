// src/screens/profile/Activity.js - FIXED - Backend Notifications + Backend Follow + Fake Data Remove
import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Alert, useWindowDimensions, TextInput, Switch, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { getProfile } from '../../ProfileStore';
import { getNotifications, markNotificationsRead, followUser, getFollowing, getNotificationSettings, saveNotificationSettings } from '../../api';

const KEYS = { SETTINGS: '@nexo_activity_settings', RECENT: '@nexo_activity_recent' };
const clean = (u) => String(u || '').trim().toLowerCase().replace('@', '');

// ✅ FIX - Backend se aaya type -> Activity type
const mapNotiToItem = (n) => {
  const t = String(n.type || 'like').toLowerCase();
  let type = 'like';
  if (['follow', 'following', 'follower'].includes(t)) type = 'follow';
  else if (['comment', 'reply'].includes(t)) type = 'comment';
  else if (['mention', 'tag', 'tagged', 'mentioned'].includes(t)) type = 'mention';
  else if (['share', 'sent', 'shared'].includes(t)) type = 'share';
  else if (['view', 'views'].includes(t)) type = 'view';
  else if (['save', 'saved'].includes(t)) type = 'save';
  else if (['like', 'liked'].includes(t)) type = 'like';
  const user = n.fromName || n.name || n.from || n.fromUsername || 'User';
  const username = clean(n.from || n.fromUsername || n.username || user);
  const created = Number(n.createdAt || 0);
  const diffMin = created ? Math.max(1, Math.floor((Date.now() - created) / 60000)) : 0;
  const time = diffMin < 60 ? `${diffMin}m` : diffMin < 1440 ? `${Math.floor(diffMin / 60)}h` : `${Math.floor(diffMin / 1440)}d`;
  const group = diffMin < 1440 ? 'Today' : diffMin < 2880 ? 'Yesterday' : 'This Week';
  return {
    id: String(n.id || `${username}_${created}`),
    type,
    text: n.text || `${user} ${type === 'follow' ? 'started following you' : type === 'like' ? 'liked your post' : type === 'comment' ? 'commented on your post' : type === 'mention' ? 'mentioned you' : type === 'share' ? 'shared your post' : type === 'save' ? 'saved your post' : 'viewed your post'}`,
    sub: n.commentText || n.messageText || n.postTitle || n.sub || '',
    time, group,
    user, username,
    avatar: n.avatar || n.photo || `https://i.pravatar.cc/200?u=${username}`,
    thumb: n.postImage || n.postCover || n.postVideo || null,
    postId: n.postId || null,
    unread: !n.read,
    likes: Number(n.likes || 0),
    isVideo: !!n.postVideo,
    showFollow: type === 'follow',
    showFollowBack: type === 'follow',
  };
};

const TYPE_META = {
  like: { icon: 'heart', color: '#FF3B30', label: 'Like' },
  follow: { icon: 'person-add', color: '#7C3AED', label: 'Follow' },
  comment: { icon: 'chatbubble', color: '#007AFF', label: 'Comment' },
  mention: { icon: 'at', color: '#FF9500', label: 'Mention' },
  view: { icon: 'eye', color: '#34C759', label: 'View' },
  save: { icon: 'bookmark', color: '#AF52DE', label: 'Save' },
  share: { icon: 'share-social', color: '#00C7BE', label: 'Share' },
};

export default function Activity({ navigation }) {
  const { width } = useWindowDimensions();
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const PURPLE = theme.accent || theme.C?.purple || '#7C3AED';
  const RED = '#FF3B30';
  const DS = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#FFFFFF', card2: isDark ? '#1A1A26' : '#F2F2F7', border: isDark ? '#23232E' : '#E5E5EA', purple: PURPLE, purpleSoft: isDark ? '#1E1B2E' : '#EDE9FE', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', red: RED, green: '#34C759' };
  const BG = DS.bg, CARD = DS.card, BORDER = DS.border, TEXT = DS.text, SUB = DS.sub;
  const styles = makeStyles(DS);

  const me = getProfile() || {};
  const myHandle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();

  // ✅ FIX - Fake INITIAL hata diya - Ab sirf Backend ka data dikhega
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState('list');
  const [filter, setFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('All Time');
  const [sortBy, setSortBy] = useState('Most Recent');
  const [selected, setSelected] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [recent, setRecent] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [summaryRange, setSummaryRange] = useState('This Week');
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [followMap, setFollowMap] = useState({});
  const [totalFollowing, setTotalFollowing] = useState(0);
  const [settings, setSettings] = useState({ likes: true, comments: true, followers: true, mentions: true, shares: true, fromFollow: true, onMyPosts: true });
  const [loaded, setLoaded] = useState(false);

  // ✅ FIX - Backend - Notifications + Following + Settings ek saath
  const loadAll = async (isRefresh = false) => {
    if (!myHandle) { setLoading(false); return; }
    if (!isRefresh) setLoading(true);
    try {
      const [notis, following, notiSet] = await Promise.all([
        getNotifications(myHandle),
        getFollowing(myHandle, myHandle),
        getNotificationSettings(myHandle),
      ]);
      if (Array.isArray(notis)) setItems(notis.map(mapNotiToItem));
      if (Array.isArray(following)) {
        const map = {};
        following.forEach(u => { const k = clean(u.username); if (k) map[k] = true; });
        setFollowMap(map);
        setTotalFollowing(following.length);
      }
      const s = notiSet?.settings || notiSet?.notiSettings || notiSet;
      if (s && typeof s === 'object') {
        setSettings(prev => ({ ...prev, likes: s.likes ?? prev.likes, comments: s.comments ?? prev.comments, followers: s.followers ?? prev.followers, mentions: s.mentions ?? prev.mentions, shares: s.reposts ?? prev.shares }));
      }
    } catch {} finally { setLoading(false); setRefreshing(false); }
  };
  useEffect(() => { loadAll(); }, [myHandle]);

  useEffect(() => {
    (async () => {
      try {
        const [savedSettings, savedRecent] = await Promise.all([AsyncStorage.getItem(KEYS.SETTINGS), AsyncStorage.getItem(KEYS.RECENT)]);
        if (savedSettings) setSettings(JSON.parse(savedSettings));
        if (savedRecent) setRecent(JSON.parse(savedRecent));
      } catch {}
      setLoaded(true);
    })();
  }, []);
  useEffect(() => { if (loaded) AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings)).catch(() => {}); }, [settings, loaded]);
  useEffect(() => { if (loaded) AsyncStorage.setItem(KEYS.RECENT, JSON.stringify(recent)).catch(() => {}); }, [recent, loaded]);

  const FILTERS = [
    { id: 'all', label: 'All' }, { id: 'like', label: 'Likes' }, { id: 'follow', label: 'Follows' },
    { id: 'comment', label: 'Comments' }, { id: 'mention', label: 'Mentions' }, { id: 'share', label: 'Shares' },
    { id: 'view', label: 'Views' }, { id: 'save', label: 'Saved' },
  ];

  const filtered = useMemo(() => {
    let list = filter === 'all' ? [...items] : items.filter(i => i.type === filter);
    list = list.filter(i => {
      if (i.type === 'like' && !settings.likes) return false;
      if (i.type === 'comment' && !settings.comments) return false;
      if (i.type === 'follow' && !settings.followers) return false;
      if (i.type === 'mention' && !settings.mentions) return false;
      if (i.type === 'share' && !settings.shares) return false;
      return true;
    });
    if (timeFilter === 'Today') list = list.filter(i => i.group === 'Today');
    if (timeFilter === 'Yesterday') list = list.filter(i => i.group === 'Yesterday');
    if (timeFilter === 'This Week') list = list.filter(i => i.group === 'This Week' || i.group === 'Today');
    if (searchText.trim() && (showSearchResults || view === 'search')) list = list.filter(i => i.user.toLowerCase().includes(searchText.toLowerCase()) || i.text.toLowerCase().includes(searchText.toLowerCase()));
    if (sortBy === 'Oldest First') list = [...list].reverse();
    return list;
  }, [items, filter, timeFilter, sortBy, searchText, settings, showSearchResults, view]);

  const unreadCount = items.filter(i => i.unread).length;
  const groups = ['Today', 'Yesterday', 'This Week', 'This Month'];
  const getGroupItems = (g) => filtered.filter(i => i.group === g);
  const isFollowed = (username) => !!followMap[clean(username)];

  const goToProfile = (item) => {
    if (!item?.username) return;
    if (item.username === 'you' || clean(item.username) === myHandle) { navigation.navigate('Profile'); return; }
    navigation.navigate('UserProfile', { username: item.username, name: item.user, avatar: item.avatar });
  };
  const goToPost = (item) => {
    if (!item?.postId) return;
    navigation.navigate('SavedPostViewer', { post: { id: item.postId, title: item.text, image: item.thumb, desc: item.sub, name: item.user, handle: '@' + item.username, type: item.isVideo ? 'long' : 'media', likes: item.likes }, postId: item.postId });
  };
  const openDetail = (item) => { setSelected(item); setItems(prev => prev.map(p => p.id === item.id ? { ...p, unread: false } : p)); setView('detail'); };

  // ✅ FIX - Follow / Follow Back - Ab Backend followUser - Local FollowingStore nahi
  const onFollowPress = async (item) => {
    const key = clean(item.username);
    if (!key || key === myHandle) return;
    const wasFollowing = isFollowed(key);
    setFollowMap(prev => { const next = { ...prev }; if (wasFollowing) delete next[key]; else next[key] = true; return next; });
    setTotalFollowing(prev => wasFollowing ? Math.max(0, prev - 1) : prev + 1);
    try {
      const res = await followUser(key, myHandle, !wasFollowing);
      if (res?.success === false) throw new Error(res?.message || 'fail');
      setFollowMap(prev => { const next = { ...prev }; const now = res?.isFollowing ?? res?.following ?? !wasFollowing; if (now) next[key] = true; else delete next[key]; return next; });
    } catch (e) {
      setFollowMap(prev => { const next = { ...prev }; if (wasFollowing) next[key] = true; else delete next[key]; return next; });
      setTotalFollowing(prev => wasFollowing ? prev + 1 : Math.max(0, prev - 1));
      Alert.alert('Try Again', 'Follow nahi hua, dobara try karo');
    }
  };

  const onMarkAllRead = async () => {
    setItems(prev => prev.map(i => ({ ...i, unread: false })));
    if (myHandle) { try { await markNotificationsRead(myHandle); } catch {} }
  };
  const onClearAll = () => { setItems([]); setView('empty'); };
  const onSaveSettings = async () => {
    setView('list');
    if (myHandle) { try { await saveNotificationSettings(myHandle, { likes: settings.likes, comments: settings.comments, followers: settings.followers, mentions: settings.mentions, reposts: settings.shares }); } catch {} }
  };

  // ✅ FIX - Summary - Ab fake SUMMARY_DATA nahi, real count se banega
  const summaryData = useMemo(() => {
    const c = { Likes: 0, Comments: 0, Follows: 0, Mentions: 0, Shares: 0, Views: 0 };
    items.forEach(i => {
      if (i.type === 'like') c.Likes++;
      if (i.type === 'comment') c.Comments++;
      if (i.type === 'follow') c.Follows++;
      if (i.type === 'mention') c.Mentions++;
      if (i.type === 'share') c.Shares++;
      if (i.type === 'view') c.Views++;
    });
    return c;
  }, [items]);

  const NexoHeader = ({ title, onBack }) => (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack || (() => { setShowSearchResults(false); setView('list'); })} hitSlop={12} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={TEXT} /></TouchableOpacity>
      <Text style={[styles.headerTitle, { color: TEXT }]} numberOfLines={1}>{title}</Text>
      <View style={styles.backBtn} />
    </View>
  );
  const NexoPrimary = ({ label, onPress, color }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={[styles.primaryBtn, { backgroundColor: color || PURPLE }]}><Text style={styles.primaryBtnText}>{label}</Text></TouchableOpacity>
  );
  const NexoSecondary = ({ label, onPress }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={[styles.secondaryBtn, { backgroundColor: CARD }]}><Text style={[styles.secondaryBtnText, { color: TEXT }]}>{label}</Text></TouchableOpacity>
  );
  const NexoSection = ({ title }) => <Text style={[styles.sectionTitle, { color: TEXT }]}>{title}</Text>;

  if (view === 'detail' && selected) {
    const meta = TYPE_META[selected.type] || TYPE_META.like;
    const followed = isFollowed(selected.username);
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: BG }]}>
        <NexoHeader title={meta.label} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity onPress={() => goToProfile(selected)}><Image source={{ uri: selected.avatar }} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: DS.card2 }} /></TouchableOpacity>
              <View style={{ flex: 1, marginLeft: 12, flexShrink: 1, minWidth: 0 }}>
                <Text style={[styles.detailName, { color: TEXT }]} numberOfLines={1}>{selected.user}</Text>
                <Text style={[styles.detailSub, { color: SUB }]} numberOfLines={2}>{selected.text}</Text>
                <Text style={[styles.detailSub, { color: SUB }]}>{selected.time} ago • {selected.group}</Text>
              </View>
            </View>
            <Text style={[styles.detailCaption, { color: TEXT }]}>{selected.sub}</Text>
            {selected.thumb ? (
              <TouchableOpacity onPress={() => goToPost(selected)} activeOpacity={0.9} style={{ position: 'relative', marginTop: 12 }}>
                <Image source={{ uri: selected.thumb }} style={styles.detailImage} resizeMode="cover" />
                {selected.isVideo ? <View style={styles.playBadge}><Ionicons name="play" size={28} color="#fff" /></View> : null}
                <View style={styles.tapHint}><Text style={styles.tapHintText}>Tap to view full post →</Text></View>
              </TouchableOpacity>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }}>
              <Ionicons name="heart" size={22} color={PURPLE} /><Text style={[styles.likeCount, { color: TEXT }]}>{selected.likes || 0}</Text>
              <View style={[styles.typePill, { backgroundColor: meta.color }]}><Text style={styles.typePillText}>{meta.label}</Text></View>
              <View style={[styles.typePill, { backgroundColor: '#111' }]}><Text style={styles.typePillText}>{selected.isVideo ? '▶ VIDEO' : '🖼 PHOTO'}</Text></View>
            </View>
          </View>
          <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER, marginTop: 12, flexDirection: 'row', alignItems: 'center' }]}>
            <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
              <Text style={[styles.yourPostTitle, { color: SUB }]}>Your post</Text>
              <Text style={[styles.yourPostText, { color: TEXT }]} numberOfLines={2}>{selected.sub}</Text>
            </View>
            {selected.thumb ? <TouchableOpacity onPress={() => goToPost(selected)}><Image source={{ uri: selected.thumb }} style={styles.yourPostThumb} /></TouchableOpacity> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            {selected.type === 'follow' ? (<><View style={{ flex: 1 }}><NexoPrimary label={followed ? 'Following ✓' : 'Follow Back'} onPress={() => onFollowPress(selected)} color={followed ? CARD : PURPLE} /></View><View style={{ flex: 1 }}><NexoSecondary label="View Profile" onPress={() => goToProfile(selected)} /></View></>)
              : (<><View style={{ flex: 1 }}><NexoPrimary label="View Post" onPress={() => goToPost(selected)} /></View><View style={{ flex: 1 }}><NexoSecondary label="View Profile" onPress={() => goToProfile(selected)} /></View></>)}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (view === 'filter') {
    const types = ['All', 'Likes', 'Comments', 'Follows', 'Mentions', 'Shares'];
    const times = ['All Time', 'Today', 'Yesterday', 'This Week', 'This Month'];
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: BG }]}><NexoHeader title="Filter Activity" />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER }]}>
            <NexoSection title="Activity Type" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {types.map(t => { const active = (filter === 'all' && t === 'All') || FILTERS.find(f => f.label === t)?.id === filter; return <TouchableOpacity key={t} onPress={() => { if (t === 'All') setFilter('all'); else setFilter(FILTERS.find(f => f.label === t).id); }} style={[styles.chip, { backgroundColor: active ? PURPLE : DS.card2, borderColor: active ? PURPLE : BORDER }]}><Text style={{ color: active ? '#fff' : TEXT, fontWeight: '700' }}>{t}</Text></TouchableOpacity>; })}
            </View>
          </View>
          <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER, marginTop: 12 }]}>
            <NexoSection title="Time" />
            <View style={{ gap: 8 }}>{times.map(t => <TouchableOpacity key={t} onPress={() => setTimeFilter(t)} style={[styles.timeRow, { backgroundColor: timeFilter === t ? PURPLE : DS.card2 }]}><Text style={{ color: timeFilter === t ? '#fff' : TEXT, fontWeight: '700' }}>{t}</Text>{timeFilter === t ? <Ionicons name="checkmark" size={20} color="#fff" /> : null}</TouchableOpacity>)}</View>
          </View>
          <View style={{ marginTop: 16 }}><NexoPrimary label="Apply Filters" onPress={() => setView('list')} /></View>
          <View style={{ marginTop: 10 }}><NexoSecondary label="Reset All" onPress={() => { setFilter('all'); setTimeFilter('All Time'); setView('list'); }} /></View>
        </ScrollView></SafeAreaView>
    );
  }

  if (view === 'sort') {
    const sorts = ['Most Recent', 'Oldest First', 'Most Interactions', 'People You Follow'];
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: BG }]}><NexoHeader title="Sort Activity" />
        <View style={{ padding: 16 }}><View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER }]}>
          <NexoSection title="Sort By" />
          <View style={{ gap: 8 }}>{sorts.map(sx => <TouchableOpacity key={sx} onPress={() => { setSortBy(sx); setView('list'); }} style={[styles.timeRow, { backgroundColor: sortBy === sx ? PURPLE : DS.card2 }]}><Text style={{ color: sortBy === sx ? '#fff' : TEXT, fontWeight: '700' }}>{sx}</Text>{sortBy === sx ? <Ionicons name="checkmark" size={20} color="#fff" /> : null}</TouchableOpacity>)}</View>
        </View></View></SafeAreaView>
    );
  }

  if (view === 'search') {
    const results = searchText.trim() ? items.filter(i => i.user.toLowerCase().includes(searchText.toLowerCase()) || i.text.toLowerCase().includes(searchText.toLowerCase())) : [];
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: BG }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 }}>
          <View style={[styles.searchBar, { backgroundColor: CARD, borderColor: BORDER, flex: 1 }]}><Ionicons name="search" size={20} color={SUB} /><TextInput value={searchText} onChangeText={(t) => { setSearchText(t); setShowSearchResults(false); }} placeholder="Search activity..." placeholderTextColor={SUB} style={{ flex: 1, color: TEXT, fontSize: 15 }} autoFocus /></View>
          <TouchableOpacity onPress={() => { setSearchText(''); setShowSearchResults(false); setView('list'); }}><Text style={{ color: PURPLE, fontWeight: '800', fontSize: 15 }}>Cancel</Text></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}>
          {showSearchResults ? (
            <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER }]}>
              <NexoSection title={`Results for "${searchText}" (${results.length})`} />
              {results.length === 0 ? <Text style={{ color: SUB, fontSize: 14 }}>No activity found for "{searchText}"</Text> :
                results.map(it => (
                  <TouchableOpacity key={it.id} onPress={() => openDetail(it)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
                    <Image source={{ uri: it.avatar }} style={{ width: 36, height: 36, borderRadius: 18 }} />
                    <View style={{ flex: 1, flexShrink: 1 }}><Text style={{ color: TEXT, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>{it.text}</Text><Text style={{ color: SUB, fontSize: 12 }}>{it.time} ago • {it.group}</Text></View>
                    {it.thumb ? <Image source={{ uri: it.thumb }} style={{ width: 44, height: 44, borderRadius: 8 }} /> : null}
                  </TouchableOpacity>
                ))}
              <View style={{ marginTop: 12 }}><NexoSecondary label="Back to All Activity" onPress={() => { setSearchText(''); setShowSearchResults(false); setView('list'); }} /></View>
            </View>
          ) : (
            <>
              <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER }]}>
                <NexoSection title="Recent Searches" />
                {recent.map(n => (
                  <View key={n} style={styles.searchRow}>
                    <TouchableOpacity onPress={() => { setSearchText(n); setShowSearchResults(true); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}><Ionicons name="search" size={18} color={SUB} /><Text style={{ color: TEXT, flex: 1, flexShrink: 1 }} numberOfLines={1}>{n}</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => setRecent(prev => prev.filter(x => x !== n))} hitSlop={10}><Ionicons name="close" size={18} color={SUB} /></TouchableOpacity>
                  </View>
                ))}
                {recent.length === 0 ? <Text style={{ color: SUB }}>No recent searches</Text> : null}
              </View>
              {searchText ? <View style={{ marginTop: 16 }}><NexoPrimary label="Show Results" onPress={() => { setShowSearchResults(true); if (!recent.includes(searchText)) setRecent(prev => [searchText, ...prev].slice(0, 5)); }} /></View> : null}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (view === 'settings') {
    const Row = ({ label, value, onChange }) => (<View style={styles.settingRow}><Text style={[styles.settingLabel, { color: TEXT }]}>{label}</Text><Switch value={value} onValueChange={onChange} trackColor={{ false: '#767577', true: PURPLE }} thumbColor="#fff" /></View>);
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: BG }]}><NexoHeader title="Activity Settings" />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER }]}>
            <NexoSection title="Show in Feed" />
            <Row label="Show Likes" value={settings.likes} onChange={v => setSettings(sx => ({ ...sx, likes: v }))} />
            <Row label="Show Comments" value={settings.comments} onChange={v => setSettings(sx => ({ ...sx, comments: v }))} />
            <Row label="Show Followers" value={settings.followers} onChange={v => setSettings(sx => ({ ...sx, followers: v }))} />
            <Row label="Show Mentions" value={settings.mentions} onChange={v => setSettings(sx => ({ ...sx, mentions: v }))} />
            <Row label="Show Shares" value={settings.shares} onChange={v => setSettings(sx => ({ ...sx, shares: v }))} />
          </View>
          <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER, marginTop: 12 }]}>
            <NexoSection title="Notify me about" />
            <Row label="Activity from people I follow" value={settings.fromFollow} onChange={v => setSettings(sx => ({ ...sx, fromFollow: v }))} />
            <Row label="Activity on my posts" value={settings.onMyPosts} onChange={v => setSettings(sx => ({ ...sx, onMyPosts: v }))} />
          </View>
          <View style={{ marginTop: 16 }}><NexoPrimary label="Save Settings" onPress={onSaveSettings} /></View>
        </ScrollView></SafeAreaView>
    );
  }

  if (view === 'summary') {
    const cards = [
      { label: 'Likes', value: summaryData.Likes, icon: 'heart', color: PURPLE },
      { label: 'Comments', value: summaryData.Comments, icon: 'chatbubble', color: '#FF2D9E' },
      { label: 'Follows', value: summaryData.Follows, icon: 'person', color: '#2D9CDB' },
      { label: 'Mentions', value: summaryData.Mentions, icon: 'at', color: '#2D5BFF' },
      { label: 'Shares', value: summaryData.Shares, icon: 'share-social', color: '#00C7BE' },
      { label: 'Views', value: summaryData.Views, icon: 'eye', color: '#34C759' },
    ];
    const ranges = ['Today', 'This Week', 'This Month', 'All Time'];
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: BG }]}><NexoHeader title="Activity Summary" />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER }]}>
            <TouchableOpacity onPress={() => setSummaryOpen(!summaryOpen)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: TEXT, fontWeight: '800', fontSize: 16 }}>{summaryRange}</Text>
              <Ionicons name={summaryOpen ? 'chevron-up' : 'chevron-down'} size={22} color={TEXT} />
            </TouchableOpacity>
            {summaryOpen ? (
              <View style={{ marginTop: 12, gap: 8 }}>
                {ranges.map(r => <TouchableOpacity key={r} onPress={() => { setSummaryRange(r); setSummaryOpen(false); }} style={[styles.timeRow, { backgroundColor: summaryRange === r ? PURPLE : DS.card2 }]}><Text style={{ color: summaryRange === r ? '#fff' : TEXT, fontWeight: '700' }}>{r}</Text>{summaryRange === r ? <Ionicons name="checkmark" size={20} color="#fff" /> : null}</TouchableOpacity>)}
              </View>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
            {cards.map(c => <View key={c.label} style={[styles.summaryCard, { backgroundColor: CARD, borderColor: BORDER, width: (width - 44) / 2 }]}><View style={[styles.summaryIcon, { backgroundColor: c.color }]}><Ionicons name={c.icon} size={22} color="#fff" /></View><Text style={[styles.summaryLabel, { color: SUB }]}>{c.label}</Text><Text style={[styles.summaryValue, { color: TEXT }]}>{c.value}</Text></View>)}
          </View>
          <View style={{ marginTop: 16 }}><NexoPrimary label="View All Activity" onPress={() => setView('list')} /></View>
        </ScrollView></SafeAreaView>
    );
  }

  if (view === 'clear') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: BG }]}>
        <View style={{ flex: 1, padding: 20, justifyContent: 'center', alignItems: 'center' }}>
          <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER, width: '100%', alignItems: 'center', paddingVertical: 28 }]}>
            <View style={[styles.bigIconCircle, { backgroundColor: '#2A1A1A' }]}><Ionicons name="trash" size={48} color={RED} /></View>
            <Text style={[styles.bigTitle, { color: TEXT }]}>Clear All Activity?</Text>
            <Text style={[styles.bigSub, { color: SUB }]}>This will remove all activity from your feed.</Text>
          </View>
          <View style={{ width: '100%', marginTop: 16 }}><NexoPrimary label="Clear All" onPress={onClearAll} color={RED} /></View>
          <View style={{ width: '100%', marginTop: 10 }}><NexoSecondary label="Cancel" onPress={() => setView('list')} /></View>
        </View>
      </SafeAreaView>
    );
  }

  if (view === 'empty' || (!loading && items.length === 0)) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: BG }]}><NexoHeader title="Activity" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER, width: '100%', alignItems: 'center', paddingVertical: 28 }]}>
            <View style={[styles.bigIconCircle, { backgroundColor: DS.purpleSoft }]}><Ionicons name="notifications-outline" size={48} color={PURPLE} /></View>
            <Text style={[styles.bigTitle, { color: TEXT }]}>No Activity Yet</Text>
            <Text style={[styles.bigSub, { color: SUB }]}>You're all caught up! Check back later.</Text>
          </View>
          <View style={{ width: '100%', marginTop: 16 }}><NexoPrimary label="Refresh" onPress={() => loadAll(true)} /></View>
        </View></SafeAreaView>
    );
  }

  const renderRow = (item) => {
    const meta = TYPE_META[item.type] || TYPE_META.like;
    const followed = isFollowed(item.username);
    const showFollowBtn = !!(item.showFollow || item.showFollowBack);
    return (
      <View style={[styles.row, { backgroundColor: item.unread ? DS.purpleSoft : 'transparent' }]}>
        <TouchableOpacity onPress={() => goToProfile(item)} activeOpacity={0.7} style={{ position: 'relative', flexShrink: 0 }}>
          <Image source={{ uri: item.avatar }} style={styles.avatar} />
          <View style={[styles.typeBadge, { backgroundColor: meta.color }]}><Ionicons name={meta.icon} size={10} color="#fff" /></View>
          {item.unread ? <View style={styles.unreadDot} /> : null}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => openDetail(item)} activeOpacity={0.7} style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text style={[styles.rowText, { color: TEXT }]} numberOfLines={2}>{item.text}</Text>
          <Text style={[styles.rowTime, { color: SUB }]} numberOfLines={1}>{item.time} ago • {item.group} • {meta.label}</Text>
        </TouchableOpacity>
        {showFollowBtn ? (
          <TouchableOpacity hitSlop={10} activeOpacity={0.7} onPress={() => onFollowPress(item)} style={[styles.followBtn, { backgroundColor: followed ? DS.card2 : PURPLE }]}>
            <Text style={{ color: followed ? TEXT : '#fff', fontSize: 12, fontWeight: '800' }} numberOfLines={1}>{followed ? 'Following ✓' : item.showFollowBack ? 'Follow Back' : 'Follow'}</Text>
          </TouchableOpacity>
        ) : item.thumb ? (
          <TouchableOpacity onPress={() => goToPost(item)} activeOpacity={0.8} style={{ flexShrink: 0, position: 'relative' }}>
            <Image source={{ uri: item.thumb }} style={styles.thumb} resizeMode="cover" />
            {item.isVideo ? <View style={styles.miniPlay}><Ionicons name="play" size={12} color="#fff" /></View> : null}
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: BG }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={TEXT} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: TEXT }]}>Activity</Text>
        <View style={{ flexDirection: 'row', flexShrink: 0 }}>
          <TouchableOpacity onPress={() => setView('search')} hitSlop={10} style={styles.backBtn}><Ionicons name="search" size={20} color={TEXT} /></TouchableOpacity>
          <TouchableOpacity onPress={() => setView('settings')} hitSlop={10} style={styles.backBtn}><Ionicons name="settings-outline" size={20} color={TEXT} /></TouchableOpacity>
          <TouchableOpacity onPress={() => setView('clear')} hitSlop={10} style={styles.backBtn}><Ionicons name="trash-outline" size={20} color={SUB} /></TouchableOpacity>
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: CARD, borderColor: BORDER, marginHorizontal: 16 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={[styles.iconBox, { backgroundColor: PURPLE }]}><Ionicons name="pulse" size={20} color="#fff" /></View>
          <View style={{ flex: 1, flexShrink: 1, marginLeft: 10, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: TEXT, fontWeight: '800', fontSize: 15 }}>{unreadCount > 0 ? `${unreadCount} new activities` : 'All caught up 🎉'}</Text>
            <Text numberOfLines={1} style={{ color: SUB, fontSize: 12 }}>{items.length} total • Following: {totalFollowing}</Text>
          </View>
          {unreadCount > 0 ? <TouchableOpacity onPress={onMarkAllRead} style={[styles.markBtn, { backgroundColor: PURPLE }]}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>Mark Read</Text></TouchableOpacity> : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 12 }}>
          <TouchableOpacity onPress={() => setView('summary')} style={[styles.smallAction, { backgroundColor: DS.card2 }]}><Ionicons name="stats-chart" size={14} color={PURPLE} /><Text style={{ color: TEXT, fontSize: 12, fontWeight: '700' }}>Summary</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setView('filter')} style={[styles.smallAction, { backgroundColor: DS.card2 }]}><Ionicons name="filter" size={14} color={PURPLE} /><Text style={{ color: TEXT, fontSize: 12, fontWeight: '700' }} numberOfLines={1}>Filter • {timeFilter}</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setView('sort')} style={[styles.smallAction, { backgroundColor: DS.card2 }]}><Ionicons name="swap-vertical" size={14} color={PURPLE} /><Text style={{ color: TEXT, fontSize: 12, fontWeight: '700' }} numberOfLines={1}>Sort • {sortBy}</Text></TouchableOpacity>
        </ScrollView>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingRight: 24, paddingVertical: 12, gap: 8, alignItems: 'center' }} style={{ flexGrow: 0, flexShrink: 0, minHeight: 48 }}>
        {FILTERS.map(f => { const isActive = filter === f.id; return <TouchableOpacity key={f.id} onPress={() => setFilter(f.id)} style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, minWidth: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: isActive ? PURPLE : DS.card2, borderWidth: 0.5, borderColor: isActive ? PURPLE : BORDER }}><Text style={{ color: isActive ? '#fff' : TEXT, fontSize: 13, fontWeight: '800' }}>{f.label}</Text></TouchableOpacity>; })}
      </ScrollView>
      <View style={{ height: 0.5, backgroundColor: BORDER, marginHorizontal: 16 }} />
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={PURPLE} size="large" /></View>
      ) : filtered.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Ionicons name="notifications-off-outline" size={56} color={SUB} /><Text style={{ color: TEXT, fontWeight: '700', fontSize: 17, marginTop: 12 }}>No Activity</Text>
          <TouchableOpacity onPress={() => { setFilter('all'); setTimeFilter('All Time'); setSearchText(''); setShowSearchResults(false); }} style={[styles.emptyBtn, { backgroundColor: PURPLE }]}><Text style={{ color: '#fff', fontWeight: '700' }}>Show All</Text></TouchableOpacity>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadAll(true); }} colors={[PURPLE]} />}>
          {groups.map(g => { const list = getGroupItems(g); if (list.length === 0) return null; return (
            <View key={g}><Text style={[styles.groupTitle, { color: TEXT }]}>{g}</Text>
              <View style={[styles.groupCard, { backgroundColor: CARD, borderColor: BORDER }]}>
                {list.map((item, idx) => <View key={item.id}>{renderRow(item)}{idx !== list.length - 1 ? <View style={[styles.divider, { backgroundColor: BORDER }]} /> : null}</View>)}
              </View></View>); })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const makeStyles = (DS) => StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center', flexShrink: 1 },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  markBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, flexShrink: 0, marginLeft: 8 },
  smallAction: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, flexShrink: 0 },
  groupTitle: { fontSize: 15, fontWeight: '700', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  groupCard: { marginHorizontal: 16, borderRadius: 16, overflow: 'hidden', paddingHorizontal: 12, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 2, borderRadius: 12, overflow: 'hidden' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#1A1A26' },
  typeBadge: { position: 'absolute', bottom: -2, right: -2, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  unreadDot: { position: 'absolute', top: -2, left: -2, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: '#fff', backgroundColor: '#7C3AED' },
  rowText: { fontSize: 14, fontWeight: '600', lineHeight: 19 },
  rowTime: { fontSize: 11, marginTop: 3 },
  thumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: '#1A1A26' },
  miniPlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 10 },
  followBtn: { width: 92, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginLeft: 4 },
  divider: { height: 0.5, marginLeft: 56 },
  emptyBtn: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 20, marginTop: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13, borderRadius: 14 },
  detailName: { fontSize: 18, fontWeight: '800' },
  detailSub: { fontSize: 13, marginTop: 2 },
  detailCaption: { fontSize: 16, fontWeight: '600', marginTop: 16 },
  detailImage: { width: '100%', height: 340, borderRadius: 16, backgroundColor: '#1A1A26' },
  playBadge: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 16 },
  tapHint: { position: 'absolute', bottom: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  tapHintText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  likeCount: { fontSize: 16, fontWeight: '800' },
  typePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginLeft: 8 },
  typePillText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  yourPostTitle: { fontSize: 12, fontWeight: '700' },
  yourPostText: { fontSize: 14, fontWeight: '600', marginTop: 4 },
  yourPostThumb: { width: 64, height: 64, borderRadius: 10, backgroundColor: '#1A1A26' },
  primaryBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  secondaryBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  secondaryBtnText: { fontSize: 16, fontWeight: '800' },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: '#23232E' },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 13, borderBottomWidth: 0.5, borderBottomColor: '#23232E' },
  settingLabel: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  summaryCard: { borderRadius: 16, padding: 16, borderWidth: 1 },
  summaryIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  summaryLabel: { fontSize: 13, marginTop: 12 },
  summaryValue: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  bigIconCircle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 22, fontWeight: '800', marginTop: 16, textAlign: 'center' },
  bigSub: { fontSize: 14, marginTop: 8, textAlign: 'center', lineHeight: 20, paddingHorizontal: 12 },
});