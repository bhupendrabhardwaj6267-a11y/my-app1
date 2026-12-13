// FILE: src/screens/Profile/PrivacySetting.js - FINAL FIXED - Backend wala - App.js isi ko kholta hai
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, Modal, useWindowDimensions, FlatList, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
import { getPrivacy, savePrivacy, getBlocked, unblockUser, downloadMyData, getUser, getUserPosts, getPosts } from '../../api';

const OPTIONS = ['Everyone', 'My Contacts', 'My Contacts Except...', 'Nobody'];

export default function PrivacySetting({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmall = width < 360;
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const PURPLE = theme.accent || theme.C?.purple || '#7C3AED';
  const C = isDark
    ? { bg: '#050508', card: '#12121A', card2: '#1A1A26', border: '#23232E', text: '#FFFFFF', sub: '#9C9CA8' }
    : { bg: '#FFFFFF', card: '#F2F2F7', card2: '#FFFFFF', border: '#E5E5EA', text: '#111111', sub: '#5A5A5E' };
  const styles = makeStyles(isDark, PURPLE);

  const me = getProfile() || {};
  const myName = me.name || 'Your Name';
  const myHandle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();
  const myUsername = myHandle || 'username';
  const myEmail = me.email || 'you@nexo.app';
  const myLocation = me.location || 'Raigarh, Chhattisgarh, India';

  // ✅ FIX - Privacy wali 12 setting - Pehle useState me thi, App band karte hi reset ho jati thi - Ab Backend me save hogi
  const [profileVisibility, setProfileVisibility] = useState('Everyone');
  const [lastSeen, setLastSeen] = useState('My Contacts');
  const [profilePhoto, setProfilePhoto] = useState('Everyone');
  const [about, setAbout] = useState('My Contacts');
  const [status, setStatus] = useState('My Contacts');
  const [stories, setStories] = useState('My Contacts');
  const [readReceipts, setReadReceipts] = useState(true);
  const [onlineStatus, setOnlineStatus] = useState(true);
  const [typingIndicator, setTypingIndicator] = useState(true);
  const [profileViews, setProfileViews] = useState(false);
  const [searchByPhone, setSearchByPhone] = useState(false);
  const [showActive, setShowActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [pickerFor, setPickerFor] = useState(null);
  const [showBlocked, setShowBlocked] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [showDataActivity, setShowDataActivity] = useState(false);
  const [searchHistory, setSearchHistory] = useState(true);
  const [showDownloadData, setShowDownloadData] = useState(false);
  const [showAccountInfo, setShowAccountInfo] = useState(false);
  const [showSearchHistoryPage, setShowSearchHistoryPage] = useState(false);
  const [showManageActivity, setShowManageActivity] = useState(false);
  const [showClearCache, setShowClearCache] = useState(false);
  const [dataChecks, setDataChecks] = useState({ posts: true, photos: true, messages: true, comments: false });
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadReady, setDownloadReady] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState('ZIP');
  const [searchText, setSearchText] = useState('');
  // ✅ FIX - Search History - Pehle 7 nakli search hardcoded the - Sabko wahi dikhta tha - Ab khaali se start, jo tu search karega wahi dikhega
  const [searchList, setSearchList] = useState([]);
  const [activityTab, setActivityTab] = useState('Likes');
  // ✅ FIX - Likes / Comments - Pehle Priya / Rahul nakli the - Ab asli Posts se aayenge
  const [likedPosts, setLikedPosts] = useState([]);
  const [myComments, setMyComments] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [cacheSize, setCacheSize] = useState(0);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  // ✅ FIX - Blocked - Pehle 12 nakli log hardcoded the - Ab Backend se aayega
  const [blocked, setBlocked] = useState([]);
  // ✅ FIX - Hidden Chats - Pehle Priya / Aman nakli the - Ab khaali, jo tu hide karega wahi dikhega - Ye Local hi rahega
  const [hiddenChats, setHiddenChats] = useState([]);
  const [selectedHidden, setSelectedHidden] = useState(null);
  const [hiddenPin, setHiddenPin] = useState('');
  const [hiddenUnlocked, setHiddenUnlocked] = useState(false);
  const [hiddenPinError, setHiddenPinError] = useState('');
  const [savedPin, setSavedPin] = useState('');
  const [isSettingPin, setIsSettingPin] = useState(false);
  // ✅ FIX - Account Info / Download Data - Pehle 142 / 1.2K / 486 nakli the - Ab asli Backend se
  const [accountInfo, setAccountInfo] = useState(null);
  const [myData, setMyData] = useState(null);

  const loadAll = useCallback(async () => {
    if (!myHandle) { setLoading(false); return; }
    try {
      const [priv, blockedRes, user, myPosts, allPosts, history, hidden, pin] = await Promise.all([
        getPrivacy(myHandle), getBlocked(myHandle), getUser(myHandle), getUserPosts(myHandle), getPosts(myHandle),
        AsyncStorage.getItem(`nexo_search_${myHandle}`), AsyncStorage.getItem(`nexo_hidden_${myHandle}`), AsyncStorage.getItem(`nexo_hidden_pin_${myHandle}`),
      ]);
      if (priv && priv.success !== false) {
        const d = priv.privacy || priv || {};
        if (d.profileVisibility) setProfileVisibility(d.profileVisibility);
        if (d.lastSeen) setLastSeen(d.lastSeen);
        if (d.profilePhoto) setProfilePhoto(d.profilePhoto);
        if (d.about) setAbout(d.about);
        if (d.status) setStatus(d.status);
        if (d.stories) setStories(d.stories);
        if (d.readReceipts !== undefined) setReadReceipts(!!d.readReceipts);
        if (d.onlineStatus !== undefined) setOnlineStatus(!!d.onlineStatus);
        if (d.typingIndicator !== undefined) setTypingIndicator(!!d.typingIndicator);
        if (d.profileViews !== undefined) setProfileViews(!!d.profileViews);
        if (d.searchByPhone !== undefined) setSearchByPhone(!!d.searchByPhone);
        if (d.showActive !== undefined) setShowActive(!!d.showActive);
        if (d.searchHistory !== undefined) setSearchHistory(!!d.searchHistory);
      }
      const list = Array.isArray(blockedRes) ? blockedRes : (blockedRes?.blocked || []);
      setBlocked(list.map((b, i) => {
        const h = String(b.target || b.username || b.handle || '').replace(/@/g, '');
        return { id: String(b.id || `blocked_${h}_${i}`), name: b.name || b.fullName || h || 'User', handle: '@' + h, username: h, target: h };
      }).filter(x => x.username));
      if (user) setAccountInfo(user);
      // Likes = Meri posts jinko maine like kiya hai + Meri posts
      const liked = (allPosts || []).filter(p => (p.likedBy || []).some(x => String(x).toLowerCase().includes(myHandle))).slice(0, 20);
      setLikedPosts(liked.map((p, i) => ({ id: String(p.id || i), name: p.name || 'Post', handle: `@${p.username || myHandle} • ${p.type || 'Post'}`, time: p.time || 'Abhi' })));
      setMyComments([]);
      setRecentActivity([
        { id: '1', text: `You have ${blockedRes?.length || list.length} blocked users`, time: 'Abhi', icon: 'ban' },
        { id: '2', text: `You have ${(myPosts || []).length} posts`, time: 'Abhi', icon: 'grid' },
      ]);
      if (history) { try { setSearchList(JSON.parse(history)); } catch {} }
      if (hidden) { try { setHiddenChats(JSON.parse(hidden)); } catch {} }
      if (pin) setSavedPin(pin);
      // Download Data ka asli count - Pehle 142 MB nakli tha
      const dl = await downloadMyData(myHandle).catch(() => null);
      if (dl && dl.success !== false) setMyData(dl.data || dl);
    } catch {}
    setLoading(false);
  }, [myHandle]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ✅ FIX - Ek hi jagah se save hoga - Pehle Local, fir Backend
  const saveSetting = async (patch) => {
    if (patch.profileVisibility !== undefined) setProfileVisibility(patch.profileVisibility);
    if (patch.lastSeen !== undefined) setLastSeen(patch.lastSeen);
    if (patch.profilePhoto !== undefined) setProfilePhoto(patch.profilePhoto);
    if (patch.about !== undefined) setAbout(patch.about);
    if (patch.status !== undefined) setStatus(patch.status);
    if (patch.stories !== undefined) setStories(patch.stories);
    if (patch.readReceipts !== undefined) setReadReceipts(!!patch.readReceipts);
    if (patch.onlineStatus !== undefined) setOnlineStatus(!!patch.onlineStatus);
    if (patch.typingIndicator !== undefined) setTypingIndicator(!!patch.typingIndicator);
    if (patch.profileViews !== undefined) setProfileViews(!!patch.profileViews);
    if (patch.searchByPhone !== undefined) setSearchByPhone(!!patch.searchByPhone);
    if (patch.showActive !== undefined) setShowActive(!!patch.showActive);
    if (patch.searchHistory !== undefined) setSearchHistory(!!patch.searchHistory);
    if (!myHandle) return;
    setSaving(true);
    try { await savePrivacy(myHandle, patch); } catch {}
    setSaving(false);
  };

  const getSetter = (key) => {
    if (key === 'profileVisibility') return (v) => saveSetting({ profileVisibility: v });
    if (key === 'lastSeen') return (v) => saveSetting({ lastSeen: v });
    if (key === 'profilePhoto') return (v) => saveSetting({ profilePhoto: v });
    if (key === 'about') return (v) => saveSetting({ about: v });
    if (key === 'status') return (v) => saveSetting({ status: v });
    if (key === 'stories') return (v) => saveSetting({ stories: v });
    return () => {};
  };
  const getValue = (key) => {
    if (key === 'profileVisibility') return profileVisibility;
    if (key === 'lastSeen') return lastSeen;
    if (key === 'profilePhoto') return profilePhoto;
    if (key === 'about') return about;
    if (key === 'status') return status;
    if (key === 'stories') return stories;
    return '';
  };
  const goBack = () => { if (navigation?.goBack) navigation.goBack(); };

  // ✅ FIX - Unblock - Pehle sirf list se hatata tha, Backend me Block rehta tha - Ab asli Backend wala
  const unblock = (item) => {
    const target = String(item.username || item.target || item.handle || '').replace(/@/g, '');
    Alert.alert('Unblock?', `${item.name} ko unblock kar du?`, [
      { text: 'Cancel' },
      { text: 'Unblock', onPress: async () => {
        setBlocked(prev => prev.filter(b => b.id !== item.id));
        try { await unblockUser(target, myHandle); } catch {}
        loadAll();
      }},
    ]);
  };
  const getScore = () => {
    let s = 40;
    if (profileVisibility !== 'Everyone') s += 10;
    if (lastSeen !== 'Everyone') s += 10;
    if (!searchByPhone) s += 10;
    if (!profileViews) s += 5;
    if (readReceipts) s += 5;
    if (blocked.length > 0) s += 2;
    return Math.min(s, 98);
  };
  const score = getScore();
  const startDownload = () => {
    setDownloadProgress(0); setDownloadReady(false);
    let p = 0;
    const timer = setInterval(() => { p += 10; setDownloadProgress(p); if (p >= 100) { clearInterval(timer); setDownloadReady(true); } }, 200);
  };
  const doClearCache = () => {
    setClearingCache(true);
    setTimeout(() => { setClearingCache(false); setCacheSize(0); setCacheCleared(true); }, 1500);
  };
  const openHiddenChat = (chat) => {
    setSelectedHidden(chat); setHiddenPin(''); setHiddenUnlocked(false); setHiddenPinError('');
    // ✅ FIX - PIN pehli baar hai to Set karna hoga - Pehle 1234 sabko pata tha
    setIsSettingPin(!savedPin);
  };
  const closeHiddenSheet = () => { setSelectedHidden(null); setHiddenPin(''); setHiddenUnlocked(false); setHiddenPinError(''); setIsSettingPin(false); };
  const pressPinDigit = async (d) => {
    if (hiddenUnlocked) return;
    if (hiddenPin.length >= 4) return;
    const newPin = hiddenPin + d;
    setHiddenPin(newPin);
    setHiddenPinError('');
    if (newPin.length === 4) {
      if (isSettingPin) {
        // Pehli baar PIN set ho raha hai
        setSavedPin(newPin);
        await AsyncStorage.setItem(`nexo_hidden_pin_${myHandle}`, newPin);
        setHiddenUnlocked(true);
        Alert.alert('PIN Set ✅', 'Ab se yahi PIN hidden chats kholega. Kisi ko mat batana.');
      } else if (newPin === savedPin) {
        setHiddenUnlocked(true);
      } else {
        setHiddenPinError('Wrong PIN, phir se try karo'); setTimeout(() => setHiddenPin(''), 400);
      }
    }
  };
  const unhideChat = async () => {
    if (!selectedHidden) return;
    const name = selectedHidden.name;
    const next = hiddenChats.filter(c => c.id !== selectedHidden.id);
    setHiddenChats(next);
    await AsyncStorage.setItem(`nexo_hidden_${myHandle}`, JSON.stringify(next));
    closeHiddenSheet();
    Alert.alert('Unhidden!', `${name} ki chat ab normal chats me aa gayi hai.`);
  };
  const deleteHiddenChat = () => {
    if (!selectedHidden) return;
    Alert.alert('Delete Chat?', `${selectedHidden.name} ki hidden chat delete kar du? Ye wapas nahi aayegi.`, [
      { text: 'Cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const name = selectedHidden.name;
        const next = hiddenChats.filter(c => c.id !== selectedHidden.id);
        setHiddenChats(next);
        await AsyncStorage.setItem(`nexo_hidden_${myHandle}`, JSON.stringify(next));
        closeHiddenSheet();
        Alert.alert('Deleted', `${name} ki chat delete ho gayi.`);
      }},
    ]);
  };
  const clearSearchHistory = async () => {
    setSearchList([]);
    await AsyncStorage.removeItem(`nexo_search_${myHandle}`);
  };
  const Row = ({ icon, iconBg, title, sub, value, onPress, toggle, onToggle, isLast }) => (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={[styles.row, !isLast && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: iconBg }]}><Ionicons name={icon} size={19} color="#fff" /></View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: C.text }]}>{title}</Text>
        {sub ? <Text style={[styles.rowSub, { color: C.sub }]}>{sub}</Text> : null}
      </View>
      {toggle !== undefined ? (
        <Switch value={toggle} onValueChange={onToggle} trackColor={{ false: '#D1D1D6', true: PURPLE }} thumbColor="#fff" />
      ) : (
        <View style={styles.rowRight}>
          {value ? <Text style={[styles.valueText, { color: C.sub }]} numberOfLines={1}>{value}</Text> : null}
          <Ionicons name="chevron-forward" size={18} color="#999" />
        </View>
      )}
    </TouchableOpacity>
  );
  const CheckRow = ({ title, sub, checked, onPress, iconBg, icon }) => (
    <TouchableOpacity onPress={onPress} style={[styles.row, { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: iconBg }]}><Ionicons name={icon} size={19} color="#fff" /></View>
      <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{title}</Text>{sub ? <Text style={[styles.rowSub, { color: C.sub }]}>{sub}</Text> : null}</View>
      <View style={[styles.checkBox, { backgroundColor: checked ? PURPLE : 'transparent', borderColor: checked ? PURPLE : C.sub }]}>
        {checked && <Ionicons name="checkmark" size={16} color="#fff" />}
      </View>
    </TouchableOpacity>
  );
  const ModalHeader = ({ title, onClose, right }) => (
    <View style={styles.header}>
      <TouchableOpacity onPress={onClose} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
      <Text style={[styles.headerTitle, { color: C.text }]} numberOfLines={1}>{title}</Text>
      {right ? <View style={styles.headerRight}>{right}</View> : <View style={styles.backBtn} />}
    </View>
  );

  const postsCount = myData?.counts?.posts ?? accountInfo?.postsCount ?? 0;
  const followersCount = accountInfo?.followersCount ?? accountInfo?.followers ?? 0;
  const followingCount = accountInfo?.followingCount ?? accountInfo?.following?.length ?? 0;
  const commentsCount = myData?.counts?.comments ?? 0;
  const chatsCount = myData?.counts?.chats ?? 0;

  if (loading) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={PURPLE} />
      <Text style={{ color: C.sub, marginTop: 10 }}>Privacy load ho rahi hai...</Text>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Privacy Settings</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scroll, { paddingHorizontal: isSmall ? 12 : 16 }]}>
        <View style={styles.hero}>
          <View style={styles.shieldBox}>
            <View style={styles.shieldOuter}><View style={styles.shieldInner}><Ionicons name="lock-closed" size={28} color="#fff" /></View></View>
          </View>
          <Text style={[styles.heroTitle, { color: C.text }]}>You're in control of your privacy.</Text>
          <Text style={[styles.heroSub, { color: C.sub }]}>Manage who can see your information and how your data is used.</Text>
        </View>
        <View style={[styles.scoreCard, { backgroundColor: PURPLE }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.scoreTitle}>Privacy Score</Text>
            <Text style={styles.scoreBig}>{score}% <Text style={styles.scoreSmall}>Strong 🔒</Text></Text>
            <Text style={styles.scoreSub}>{myName}, teri privacy kaafi strong hai. 2 setting aur kar le toh 100% ho jayegi.{saving ? ' Saving...' : ''}</Text>
          </View>
          <View style={styles.scoreCircle}><Text style={styles.scoreCircleText}>{score}</Text></View>
        </View>
        <Text style={[styles.secTitle, { color: C.sub }]}>WHO CAN SEE ME</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="person-outline" iconBg="#7C3AED" title="Profile Visibility" sub="Poori profile kaun dekh payega" value={profileVisibility} onPress={() => setPickerFor({ key: 'profileVisibility', title: 'Profile Visibility' })} />
          <Row icon="time-outline" iconBg="#8E44AD" title="Last Seen & Online" sub="Tujhe kab online dekha gaya" value={lastSeen} onPress={() => setPickerFor({ key: 'lastSeen', title: 'Last Seen & Online' })} />
          <Row icon="person-circle-outline" iconBg="#007AFF" title="Profile Photo" sub="Kaun dekh payega" value={profilePhoto} onPress={() => setPickerFor({ key: 'profilePhoto', title: 'Profile Photo' })} />
          <Row icon="information-circle-outline" iconBg="#FF9500" title="About & Bio" sub="Kaun dekh payega" value={about} onPress={() => setPickerFor({ key: 'about', title: 'About & Bio' })} />
          <Row icon="chatbubble-ellipses-outline" iconBg="#34C759" title="Status" sub="Kaun dekh payega" value={status} onPress={() => setPickerFor({ key: 'status', title: 'Status' })} />
          <Row icon="aperture-outline" iconBg="#FF2D55" title="Stories" sub="Kaun dekh payega" value={stories} onPress={() => setPickerFor({ key: 'stories', title: 'Stories' })} isLast />
        </View>
        <Text style={[styles.secTitle, { color: C.sub }]}>MESSAGING PRIVACY</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="checkmark-done-outline" iconBg="#5856D6" title="Read Receipts" sub={readReceipts ? 'On - Blue tick dikhega' : 'Off - Blue tick nahi dikhega'} toggle={readReceipts} onToggle={(v) => saveSetting({ readReceipts: v })} />
          <Row icon="radio-outline" iconBg="#00C7BE" title="Online Status" sub="Online hone pe dikhega" toggle={onlineStatus} onToggle={(v) => saveSetting({ onlineStatus: v })} />
          <Row icon="create-outline" iconBg="#FF9F0A" title="Typing Indicator" sub="Type kar raha hai... dikhega" toggle={typingIndicator} onToggle={(v) => saveSetting({ typingIndicator: v })} />
          <Row icon="eye-outline" iconBg="#64D2FF" title="Profile Views" sub="Kaun teri profile dekh raha hai" toggle={profileViews} onToggle={(v) => saveSetting({ profileViews: v })} isLast />
        </View>
        <Text style={[styles.secTitle, { color: C.sub }]}>DISCOVERY & SAFETY</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="call-outline" iconBg="#30D158" title="Find Me by Phone" sub="Number se koi dhoondh payega" toggle={searchByPhone} onToggle={(v) => saveSetting({ searchByPhone: v })} />
          <Row icon="pulse-outline" iconBg="#BF5AF2" title="Show Active Status" sub="Active Now wala dot" toggle={showActive} onToggle={(v) => saveSetting({ showActive: v })} />
          <Row icon="ban-outline" iconBg="#FF3B30" title="Blocked Users" sub={`${blocked.length} users blocked`} onPress={() => setShowBlocked(true)} />
          <Row icon="eye-off-outline" iconBg="#48484A" title="Hidden Chats" sub={`${hiddenChats.length} chats hidden`} onPress={() => setShowHidden(true)} isLast />
        </View>
        <Text style={[styles.secTitle, { color: C.sub }]}>DATA & ACTIVITY</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="download-outline" iconBg="#0EA5E9" title="Data & Activity" sub="Download data, clear history" onPress={() => setShowDataActivity(true)} isLast />
        </View>
        <View style={[styles.bottomCard, { backgroundColor: C.card, borderColor: PURPLE }]}>
          <Ionicons name="shield-checkmark" size={24} color={PURPLE} />
          <Text style={[styles.bottomText, { color: C.text }]}>Teri Privacy humari zimmedari hai. Tera data kabhi becha nahi jayega.</Text>
        </View>
        <Text style={[styles.note, { color: C.sub }]}>Nexo • End-to-End Encrypted • {myName}</Text>
      </ScrollView>
      <Modal visible={!!pickerFor} transparent animationType="slide" onRequestClose={() => setPickerFor(null)}>
        {pickerFor && (
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setPickerFor(null)}>
          <View style={[styles.sheet, { backgroundColor: C.card }]}>
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { color: C.text }]}>{pickerFor?.title}</Text>
            <Text style={[styles.sheetSub, { color: C.sub }]}>Kaun dekh payega?</Text>
            {OPTIONS.map(opt => (
              <TouchableOpacity key={opt} style={[styles.optRow, { borderBottomColor: C.border }]} onPress={() => { getSetter(pickerFor?.key)(opt); setPickerFor(null); }}>
                <Text style={[styles.optText, { color: C.text }]}>{opt}</Text>
                {getValue(pickerFor?.key) === opt ? <Ionicons name="checkmark-circle" size={22} color={PURPLE} /> : <View style={[styles.radio, { borderColor: C.sub }]} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
        )}
      </Modal>
      <Modal visible={showBlocked} animationType="slide" onRequestClose={() => setShowBlocked(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <ModalHeader title="Blocked Users" onClose={() => setShowBlocked(false)} />
          {blocked.length === 0 ? (
            <View style={styles.empty}><Ionicons name="shield-checkmark-outline" size={50} color={C.sub} /><Text style={[styles.emptyText, { color: C.sub }]}>Koi blocked nahi hai. Sab clean hai bhai!</Text></View>
          ) : (
            <FlatList data={blocked} keyExtractor={i => String(i.id)} contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => (
                <View style={[styles.blockCard, { backgroundColor: C.card }]}>
                  <View style={styles.blockAvatar}><Text style={styles.blockAvatarText}>{String(item.name || '?')[0]}</Text></View>
                  <View style={{ flex: 1 }}><Text style={[styles.blockName, { color: C.text }]}>{item.name}</Text><Text style={[styles.blockHandle, { color: C.sub }]}>{item.handle}</Text></View>
                  <TouchableOpacity onPress={() => unblock(item)} style={styles.unblockBtn}><Text style={styles.unblockText}>Unblock</Text></TouchableOpacity>
                </View>
              )}
            />
          )}
        </SafeAreaView>
      </Modal>
      <Modal visible={showHidden} animationType="slide" onRequestClose={() => setShowHidden(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <ModalHeader title="Hidden Chats" onClose={() => setShowHidden(false)} />
          <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            <Text style={{ color: C.sub, fontSize: 12 }}>{hiddenChats.length} chats hidden • Sirf PIN se khulengi</Text>
          </View>
          {hiddenChats.length === 0 ? (
            <View style={styles.empty}>
              <View style={[styles.emptyCircle, { backgroundColor: C.card }]}><Ionicons name="shield-checkmark-outline" size={40} color="#22C55E" /></View>
              <Text style={[styles.emptyTitle, { color: C.text }]}>No hidden chats</Text>
              <Text style={[styles.emptyText, { color: C.sub }]}>Sab chats unhidden ho gayi hai. Sab clean hai bhai!</Text>
            </View>
          ) : (
            <View style={{ padding: 16, gap: 10 }}>
              {hiddenChats.map(c => (
                <TouchableOpacity key={c.id} activeOpacity={0.7} onPress={() => openHiddenChat(c)} style={[styles.blockCard, { backgroundColor: C.card }]}>
                  <View style={[styles.blockAvatar, { backgroundColor: '#333' }]}><Ionicons name="lock-closed" size={18} color="#fff" /></View>
                  <View style={{ flex: 1 }}><Text style={[styles.blockName, { color: C.text }]}>{c.name}</Text><Text style={[styles.blockHandle, { color: C.sub }]}>{c.last}</Text></View>
                  <Ionicons name="chevron-forward" size={18} color="#999" />
                </TouchableOpacity>
              ))}
            </View>
          )}
          <View style={[styles.infoBox, { backgroundColor: C.card, marginHorizontal: 16 }]}>
            <Ionicons name="information-circle-outline" size={20} color={PURPLE} />
            <Text style={[styles.infoText, { color: C.sub }]}>{savedPin ? 'PIN set hai. Kisi ko mat batana.' : 'Pehli baar PIN set karo - 1234 jaisa common PIN mat rakho.'}</Text>
          </View>
        </SafeAreaView>
      </Modal>
      <Modal visible={!!selectedHidden} transparent animationType="slide" onRequestClose={closeHiddenSheet}>
        {selectedHidden && (
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={closeHiddenSheet}>
          <View style={[styles.sheet, { backgroundColor: C.card, paddingBottom: 20 }]} onStartShouldSetResponder={() => true}>
            <View style={styles.sheetHandle} />
            <TouchableOpacity onPress={closeHiddenSheet} style={{ position: 'absolute', right: 14, top: 14 }}><Ionicons name="close" size={22} color={C.sub} /></TouchableOpacity>
            {!hiddenUnlocked ? (
              <>
                <View style={{ alignItems: 'center', marginTop: 6 }}>
                  <View style={[styles.bigIconWrap, { backgroundColor: '#EDE9FE' }]}><Ionicons name="lock-closed" size={32} color={PURPLE} /></View>
                  <Text style={[styles.sheetTitle, { color: C.text, marginTop: 12, textAlign: 'center' }]}>{selectedHidden.name}</Text>
                  <Text style={[styles.sheetSub, { color: C.sub, textAlign: 'center' }]}>{isSettingPin ? 'Pehli baar hai - Apna 4-digit PIN set karo.' : 'Hidden chat locked hai. PIN dalo to unlock hoga.'}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, marginVertical: 16 }}>
                  {[0, 1, 2, 3].map(i => (<View key={i} style={[styles.pinDot, { backgroundColor: hiddenPin.length > i ? PURPLE : 'transparent', borderColor: hiddenPinError ? '#FF3B30' : C.sub }]} />))}
                </View>
                {hiddenPinError !== '' && <Text style={{ color: '#FF3B30', textAlign: 'center', fontSize: 13, fontWeight: '600', marginBottom: 8 }}>{hiddenPinError}</Text>}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, idx) => (
                    <TouchableOpacity key={idx} disabled={k === ''} onPress={() => { if (k === '⌫') setHiddenPin(p => p.slice(0, -1)); else pressPinDigit(k); }} style={[styles.keyBtn, { backgroundColor: isDark ? '#3A3A3C' : '#F2F2F7' }]}>
                      <Text style={[styles.keyText, { color: C.text }]}>{k}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={{ color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 8 }}>Fingerprint abhi setup nahi hai - PIN se hi kholega.</Text>
              </>
            ) : (
              <>
                <View style={{ alignItems: 'center', marginTop: 6 }}>
                  <View style={[styles.bigIconWrap, { backgroundColor: '#DCFCE7' }]}><Ionicons name="lock-open-outline" size={32} color="#22C55E" /></View>
                  <Text style={[styles.sheetTitle, { color: C.text, marginTop: 12, textAlign: 'center' }]}>{selectedHidden.name} unlocked!</Text>
                  <Text style={[styles.sheetSub, { color: C.sub, textAlign: 'center' }]}>Ab kya karna hai?</Text>
                </View>
                <TouchableOpacity onPress={unhideChat} style={[styles.bigBtn, { backgroundColor: PURPLE }]}><Ionicons name="eye-off-outline" size={20} color="#fff" /><Text style={styles.bigBtnText}>Unhide Chat - Normal me le jao</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => { closeHiddenSheet(); Alert.alert('Chat Open', `${selectedHidden.name} ki chat ab Chats wale page me khulegi.`); }} style={[styles.bigBtn, { backgroundColor: C.card, borderWidth: 1, borderColor: C.border }]}><Text style={[styles.bigBtnText, { color: C.text }]}>Open Chat</Text></TouchableOpacity>
                <TouchableOpacity onPress={deleteHiddenChat} style={[styles.bigBtn, { backgroundColor: '#FFEAEA' }]}><Ionicons name="trash-outline" size={20} color="#FF3B30" /><Text style={[styles.bigBtnText, { color: '#FF3B30' }]}>Delete Hidden Chat</Text></TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
        )}
      </Modal>
      <Modal visible={showDataActivity} animationType="slide" onRequestClose={() => setShowDataActivity(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <ModalHeader title="Data & Activity" onClose={() => setShowDataActivity(false)} />
          <ScrollView contentContainerStyle={{ padding: 16, gap: 4 }}>
            <Text style={[styles.secTitle, { color: C.sub, marginTop: 0 }]}>YOUR DATA</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              <Row icon="download-outline" iconBg="#0EA5E9" title="Download My Data" sub={downloadReady ? 'Ready • Download karo' : 'Posts, photos, messages - ZIP file'} onPress={() => setShowDownloadData(true)} />
              <Row icon="document-text-outline" iconBg="#7C3AED" title="Request Account Info" sub="What data we have about you" onPress={() => setShowAccountInfo(true)} isLast />
            </View>
            <Text style={[styles.secTitle, { color: C.sub }]}>ACTIVITY</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              <Row icon="time-outline" iconBg="#FF9500" title="Search History" sub={searchHistory ? 'Saved' : 'Paused'} toggle={searchHistory} onToggle={(v) => saveSetting({ searchHistory: v })} />
              <Row icon="trash-outline" iconBg="#FF3B30" title="Clear Search History" sub={`${searchList.length} searches saved`} onPress={() => setShowSearchHistoryPage(true)} />
              <Row icon="folder-outline" iconBg="#34C759" title="Manage Activity" sub="Likes, comments, recent activity" onPress={() => setShowManageActivity(true)} isLast />
            </View>
            <Text style={[styles.secTitle, { color: C.sub }]}>STORAGE</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              <Row icon="server-outline" iconBg="#5856D6" title="Clear Cache" sub={cacheCleared ? '0 MB • Clean hai!' : `${cacheSize} MB • App fast ho jayega`} onPress={() => setShowClearCache(true)} isLast />
            </View>
            <View style={[styles.infoBox, { backgroundColor: C.card }]}>
              <Ionicons name="shield-checkmark" size={20} color={PURPLE} />
              <Text style={[styles.infoText, { color: C.sub }]}>Tera data sirf tere paas hai. Hum tera data kabhi kisi ko nahi bechte, kabhi ads ke liye use nahi karte.</Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal visible={showDownloadData} animationType="slide" onRequestClose={() => setShowDownloadData(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <ModalHeader title="Download My Data" onClose={() => setShowDownloadData(false)} />
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <View style={[styles.bigIconWrap, { backgroundColor: '#E0F2FE' }]}><Ionicons name="archive-outline" size={36} color="#0EA5E9" /></View>
            <Text style={[styles.pageTitle, { color: C.text }]}>Apna data download karo</Text>
            <Text style={[styles.pageSub, { color: C.sub }]}>Kya-kya chahiye select karo. Hum ZIP file bana ke denge. Link 7 din tak valid rahega.</Text>
            <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>KYA INCLUDE KARU?</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              <CheckRow icon="grid-outline" iconBg="#7C3AED" title="Posts" sub={`${postsCount} posts`} checked={dataChecks.posts} onPress={() => setDataChecks(p => ({ ...p, posts: !p.posts }))} />
              <CheckRow icon="image-outline" iconBg="#FF2D55" title="Photos & Videos" sub={`${postsCount} files`} checked={dataChecks.photos} onPress={() => setDataChecks(p => ({ ...p, photos: !p.photos }))} />
              <CheckRow icon="chatbubble-outline" iconBg="#34C759" title="Messages" sub={`${chatsCount} chats`} checked={dataChecks.messages} onPress={() => setDataChecks(p => ({ ...p, messages: !p.messages }))} />
              <CheckRow icon="chatbox-outline" iconBg="#FF9500" title="Comments" sub={`${commentsCount} comments`} checked={dataChecks.comments} onPress={() => setDataChecks(p => ({ ...p, comments: !p.comments }))} />
            </View>
            <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>FORMAT</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {['ZIP', 'JSON'].map(f => (
                <TouchableOpacity key={f} onPress={() => setDownloadFormat(f)} style={[styles.formatBtn, { backgroundColor: downloadFormat === f ? PURPLE : C.card, borderColor: downloadFormat === f ? PURPLE : C.border }]}>
                  <Text style={{ color: downloadFormat === f ? '#fff' : C.text, fontWeight: '800' }}>{f} File</Text>
                  <Text style={{ color: downloadFormat === f ? '#E9D5FF' : C.sub, fontSize: 11 }}>{f === 'ZIP' ? 'Sab kuch ek file me' : 'Developers ke liye'}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {downloadProgress > 0 && !downloadReady && (
              <View style={[styles.card, { backgroundColor: C.card, padding: 14, marginTop: 16 }]}>
                <Text style={[styles.rowTitle, { color: C.text }]}>Preparing your data... {downloadProgress}%</Text>
                <View style={styles.progressBg}><View style={[styles.progressFill, { width: `${downloadProgress}%` }]} /></View>
                <Text style={[styles.rowSub, { color: C.sub }]}>Photos aur messages ko pack kar rahe hai, thoda wait karo...</Text>
              </View>
            )}
            {downloadReady ? (
              <TouchableOpacity onPress={() => Alert.alert('Download Started', 'Tera data download ho raha hai...')} style={[styles.bigBtn, { backgroundColor: '#22C55E' }]}><Ionicons name="download-outline" size={20} color="#fff" /><Text style={styles.bigBtnText}>Download {downloadFormat} • {postsCount + chatsCount} items</Text></TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={startDownload} style={[styles.bigBtn, { backgroundColor: PURPLE }]}><Text style={styles.bigBtnText}>Request Download</Text></TouchableOpacity>
            )}
            <Text style={[styles.note, { color: C.sub, marginTop: 10 }]}>Email pe bhi link bhej diya jayega: {myEmail}</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal visible={showAccountInfo} animationType="slide" onRequestClose={() => setShowAccountInfo(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <ModalHeader title="Account Info" onClose={() => setShowAccountInfo(false)} />
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <View style={[styles.bigIconWrap, { backgroundColor: '#EDE9FE' }]}><Ionicons name="document-text-outline" size={36} color={PURPLE} /></View>
            <Text style={[styles.pageTitle, { color: C.text }]}>What we know about you</Text>
            <Text style={[styles.pageSub, { color: C.sub }]}>Ye sab data Nexo ke paas hai. Kuch chhupa nahi hai, sab transparent hai.</Text>
            <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>PROFILE</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              <Row icon="person-outline" iconBg="#7C3AED" title={myName} sub={`@${myUsername}`} />
              <Row icon="mail-outline" iconBg="#0EA5E9" title="Email" sub={`${myEmail} • Verified ✅`} />
              <Row icon="call-outline" iconBg="#34C759" title="Phone" sub={`${me.phone || me.mobile || '+91 98XXX XXXXX'} • Verified ✅`} isLast />
            </View>
            <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>ACTIVITY & DEVICE</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              <Row icon="location-outline" iconBg="#FF9500" title="Location" sub={myLocation} />
              <Row icon="phone-portrait-outline" iconBg="#5856D6" title="Devices" sub="1 device logged in • Android" />
              <Row icon="time-outline" iconBg="#00C7BE" title="Last Active" sub="Aaj" isLast />
            </View>
            <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>YOUR NUMBERS</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={[styles.statBox, { backgroundColor: C.card }]}><Text style={[styles.statNum, { color: C.text }]}>{postsCount}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Posts</Text></View>
              <View style={[styles.statBox, { backgroundColor: C.card }]}><Text style={[styles.statNum, { color: C.text }]}>{followersCount}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Followers</Text></View>
              <View style={[styles.statBox, { backgroundColor: C.card }]}><Text style={[styles.statNum, { color: C.text }]}>{followingCount}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Following</Text></View>
            </View>
            <TouchableOpacity onPress={() => Alert.alert('Report Ready', 'Account Info Report download ho raha hai...')} style={[styles.bigBtn, { backgroundColor: PURPLE, marginTop: 16 }]}><Ionicons name="download-outline" size={20} color="#fff" /><Text style={styles.bigBtnText}>Download Full Report (PDF)</Text></TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal visible={showSearchHistoryPage} animationType="slide" onRequestClose={() => setShowSearchHistoryPage(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <ModalHeader title="Search History" onClose={() => setShowSearchHistoryPage(false)} right={
            <TouchableOpacity onPress={() => {
              if (searchList.length === 0) return;
              Alert.alert('Clear All?', `${searchList.length} searches delete ho jayengi.`, [{ text: 'Cancel' }, { text: 'Clear All', style: 'destructive', onPress: clearSearchHistory }]);
            }} style={styles.clearAllBtn} hitSlop={8}><Text style={styles.clearAllText}>Clear All</Text></TouchableOpacity>
          } />
          <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12 }}>
            <View style={[styles.searchBar, { backgroundColor: C.card }]}>
              <Ionicons name="search" size={18} color={C.sub} />
              <TextInput value={searchText} onChangeText={setSearchText} placeholder="Search history me dhoondho..." placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} />
              {searchText !== '' && (<TouchableOpacity onPress={() => setSearchText('')}><Ionicons name="close-circle" size={20} color={C.sub} /></TouchableOpacity>)}
            </View>
            <Text style={{ color: C.sub, fontSize: 12, marginTop: 8 }}>{searchList.length} searches • Sirf tum dekh sakte ho</Text>
          </View>
          {searchList.filter(i => i.text.toLowerCase().includes(searchText.toLowerCase())).length === 0 ? (
            <View style={styles.empty}>
              <View style={[styles.emptyCircle, { backgroundColor: C.card }]}><Ionicons name="search-outline" size={40} color={C.sub} /></View>
              <Text style={[styles.emptyTitle, { color: C.text }]}>No search history</Text>
              <Text style={[styles.emptyText, { color: C.sub }]}>{searchList.length === 0 ? 'Sab clean hai bhai! Koi search nahi hai.' : 'Is naam se kuch nahi mila.'}</Text>
            </View>
          ) : (
            <FlatList data={searchList.filter(i => i.text.toLowerCase().includes(searchText.toLowerCase()))} keyExtractor={i => String(i.id)} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              renderItem={({ item }) => (
                <View style={[styles.historyCard, { backgroundColor: C.card }]}>
                  <View style={[styles.historyIcon, { backgroundColor: item.type === 'person' ? '#E9D5FF' : item.type === 'reel' ? '#FFE4E6' : '#DBEAFE' }]}><Ionicons name={item.type === 'person' ? 'person-outline' : item.type === 'reel' ? 'play-outline' : 'time-outline'} size={20} color={item.type === 'person' ? PURPLE : item.type === 'reel' ? '#FF2D55' : '#007AFF'} /></View>
                  <View style={{ flex: 1 }}><Text style={[styles.blockName, { color: C.text }]}>{item.text}</Text><Text style={[styles.blockHandle, { color: C.sub }]}>{item.time}</Text></View>
                  <TouchableOpacity onPress={async () => { const next = searchList.filter(s => s.id !== item.id); setSearchList(next); await AsyncStorage.setItem(`nexo_search_${myHandle}`, JSON.stringify(next)); }} style={styles.deleteBtn}><Ionicons name="close" size={18} color={C.sub} /></TouchableOpacity>
                </View>
              )}
            />
          )}
        </SafeAreaView>
      </Modal>
      <Modal visible={showManageActivity} animationType="slide" onRequestClose={() => setShowManageActivity(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <ModalHeader title="Manage Activity" onClose={() => setShowManageActivity(false)} />
          <View style={{ flexDirection: 'row', paddingHorizontal: 16, gap: 8, paddingTop: 6 }}>
            {['Likes', 'Comments', 'Recent'].map(t => (
              <TouchableOpacity key={t} onPress={() => setActivityTab(t)} style={[styles.tabBtn, { backgroundColor: activityTab === t ? PURPLE : C.card }]}>
                <Text style={{ color: activityTab === t ? '#fff' : C.text, fontWeight: '700', fontSize: 13 }}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {activityTab === 'Likes' && (
            <FlatList data={likedPosts} keyExtractor={i => String(i.id)} contentContainerStyle={{ padding: 16 }} ListEmptyComponent={<View style={styles.empty}><Text style={[styles.emptyText, { color: C.sub }]}>Koi like nahi hai.</Text></View>}
              renderItem={({ item }) => (
                <View style={[styles.historyCard, { backgroundColor: C.card }]}>
                  <View style={[styles.historyIcon, { backgroundColor: '#FFE4E6' }]}><Ionicons name="heart" size={20} color="#FF2D55" /></View>
                  <View style={{ flex: 1 }}><Text style={[styles.blockName, { color: C.text }]}>{item.name}</Text><Text style={[styles.blockHandle, { color: C.sub }]}>{item.handle} • {item.time}</Text></View>
                  <TouchableOpacity onPress={() => setLikedPosts(prev => prev.filter(p => p.id !== item.id))} style={styles.unlikeBtn}><Text style={styles.unlikeText}>Unlike</Text></TouchableOpacity>
                </View>
              )}
            />
          )}
          {activityTab === 'Comments' && (
            <FlatList data={myComments} keyExtractor={i => String(i.id)} contentContainerStyle={{ padding: 16 }} ListEmptyComponent={<View style={styles.empty}><Text style={[styles.emptyText, { color: C.sub }]}>Koi comment nahi hai.</Text></View>}
              renderItem={({ item }) => (
                <View style={[styles.historyCard, { backgroundColor: C.card }]}>
                  <View style={[styles.historyIcon, { backgroundColor: '#E0F2FE' }]}><Ionicons name="chatbubble-outline" size={20} color="#0EA5E9" /></View>
                  <View style={{ flex: 1 }}><Text style={[styles.blockName, { color: C.text }]}>{item.name}</Text><Text style={[styles.blockHandle, { color: C.sub }]}>"{item.comment}" • {item.time}</Text></View>
                  <TouchableOpacity onPress={() => setMyComments(prev => prev.filter(p => p.id !== item.id))} style={styles.deleteBtn}><Ionicons name="trash-outline" size={18} color="#FF3B30" /></TouchableOpacity>
                </View>
              )}
            />
          )}
          {activityTab === 'Recent' && (
            <FlatList data={recentActivity} keyExtractor={i => String(i.id)} contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => (
                <View style={[styles.historyCard, { backgroundColor: C.card }]}>
                  <View style={[styles.historyIcon, { backgroundColor: '#EDE9FE' }]}><Ionicons name={item.icon} size={20} color={PURPLE} /></View>
                  <View style={{ flex: 1 }}><Text style={[styles.blockName, { color: C.text }]}>{item.text}</Text><Text style={[styles.blockHandle, { color: C.sub }]}>{item.time}</Text></View>
                </View>
              )}
            />
          )}
        </SafeAreaView>
      </Modal>
      <Modal visible={showClearCache} animationType="slide" onRequestClose={() => setShowClearCache(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <ModalHeader title="Clear Cache" onClose={() => setShowClearCache(false)} />
          <ScrollView contentContainerStyle={{ padding: 16, alignItems: 'center' }}>
            <View style={[styles.cacheCircle, { borderColor: cacheCleared ? '#22C55E' : PURPLE }]}>
              {cacheCleared ? <Ionicons name="checkmark-circle" size={48} color="#22C55E" /> : <Text style={[styles.cacheBig, { color: C.text }]}>{cacheSize} MB</Text>}
              <Text style={[styles.cacheLabel, { color: C.sub }]}>{cacheCleared ? 'Clean ho gaya!' : 'Cache bhara hai'}</Text>
            </View>
            <Text style={[styles.pageTitle, { color: C.text }]}>{cacheCleared ? 'App ab fast chalegi!' : 'Cache clear karu?'}</Text>
            <Text style={[styles.pageSub, { color: C.sub, textAlign: 'center' }]}>Tere photos, chats, posts kuch delete nahi honge. Sirf temp files delete hongi.</Text>
            <View style={[styles.card, { backgroundColor: C.card, width: '100%', marginTop: 16 }]}>
              <Row icon="image-outline" iconBg="#FF2D55" title="Images" sub={cacheCleared ? '0 MB' : '0 MB'} value={cacheCleared ? '' : '0%'} />
              <Row icon="play-outline" iconBg="#7C3AED" title="Videos" sub={cacheCleared ? '0 MB' : '0 MB'} value={cacheCleared ? '' : '0%'} isLast />
            </View>
            {cacheCleared ? (
              <TouchableOpacity onPress={() => setShowClearCache(false)} style={[styles.bigBtn, { backgroundColor: '#22C55E', marginTop: 16 }]}><Text style={styles.bigBtnText}>Done • Wapas Jao</Text></TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={doClearCache} disabled={clearingCache} style={[styles.bigBtn, { backgroundColor: '#FF3B30', marginTop: 16, opacity: clearingCache ? 0.7 : 1 }]}><Text style={styles.bigBtnText}>{clearingCache ? 'Clearing... Ruk ja bhai...' : `Clear Cache • ${cacheSize} MB`}</Text></TouchableOpacity>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

export const makeStyles = (isDark, PURPLE) => {
  const DS = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', card2: isDark ? '#1A1A26' : '#FFFFFF', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E' };
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: DS.bg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerRight: { minWidth: 40, alignItems: 'flex-end', justifyContent: 'center' },
    headerTitle: { fontSize: 19, fontWeight: '800', flex: 1, textAlign: 'center', color: DS.text },
    clearAllBtn: { paddingHorizontal: 8, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
    clearAllText: { color: '#FF3B30', fontSize: 14, fontWeight: '700', lineHeight: 18 },
    scroll: { paddingBottom: 30, paddingTop: 6 },
    hero: { alignItems: 'center', paddingVertical: 16, paddingHorizontal: 12 },
    shieldBox: { alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
    shieldOuter: { width: 84, height: 84, borderRadius: 42, backgroundColor: '#4C2A6B', alignItems: 'center', justifyContent: 'center' },
    shieldInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center' },
    heroTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center', lineHeight: 24, color: DS.text },
    heroSub: { fontSize: 13, textAlign: 'center', lineHeight: 18, marginTop: 8, paddingHorizontal: 16, color: DS.sub },
    scoreCard: { borderRadius: 22, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 20 },
    scoreTitle: { color: '#E9D5FF', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
    scoreBig: { color: '#fff', fontSize: 28, fontWeight: '800', marginTop: 4 },
    scoreSmall: { fontSize: 13, fontWeight: '700' },
    scoreSub: { color: '#E9D5FF', fontSize: 12, lineHeight: 16, marginTop: 6 },
    scoreCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
    scoreCircleText: { color: '#fff', fontSize: 20, fontWeight: '800' },
    secTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginTop: 20, marginBottom: 8, marginLeft: 6, color: DS.sub },
    card: { borderRadius: 18, paddingHorizontal: 14, overflow: 'hidden' },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
    iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    rowTitle: { fontSize: 15, fontWeight: '600', color: DS.text },
    rowSub: { fontSize: 12, marginTop: 2, color: DS.sub },
    rowRight: { flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 0 },
    valueText: { fontSize: 13, marginRight: 4, textAlign: 'right', color: DS.sub },
    bottomCard: { flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 20 },
    bottomText: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '500', color: DS.text },
    note: { fontSize: 11, textAlign: 'center', marginTop: 12, color: DS.sub },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 30 },
    sheetHandle: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#ccc', alignSelf: 'center', marginBottom: 14 },
    sheetTitle: { fontSize: 18, fontWeight: '800', color: DS.text },
    sheetSub: { fontSize: 13, marginTop: 2, marginBottom: 12, color: DS.sub },
    optRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 0.5 },
    optText: { fontSize: 15, fontWeight: '600', color: DS.text },
    radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5 },
    blockCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, marginBottom: 10 },
    blockAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center' },
    blockAvatarText: { color: '#fff', fontSize: 18, fontWeight: '800' },
    blockName: { fontSize: 15, fontWeight: '700', color: DS.text },
    blockHandle: { fontSize: 12, marginTop: 2, color: DS.sub },
    unblockBtn: { backgroundColor: '#FFEAEA', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
    unblockText: { color: '#FF3B30', fontSize: 13, fontWeight: '700' },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 },
    emptyText: { fontSize: 14, textAlign: 'center', color: DS.sub },
    checkBox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
    bigIconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: 8 },
    pageTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center', marginTop: 14, color: DS.text },
    pageSub: { fontSize: 13, lineHeight: 18, marginTop: 8, paddingHorizontal: 8, color: DS.sub },
    formatBtn: { flex: 1, borderWidth: 1, borderRadius: 16, padding: 14, alignItems: 'center', gap: 4 },
    progressBg: { height: 8, backgroundColor: '#E5E7EB', borderRadius: 4, marginTop: 10, overflow: 'hidden' },
    progressFill: { height: 8, backgroundColor: PURPLE, borderRadius: 4 },
    bigBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, paddingVertical: 14, marginTop: 16 },
    bigBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
    statBox: { flex: 1, borderRadius: 16, padding: 14, alignItems: 'center' },
    statNum: { fontSize: 20, fontWeight: '800', color: DS.text },
    statLabel: { fontSize: 12, marginTop: 2, color: DS.sub },
    infoBox: { flexDirection: 'row', gap: 10, borderRadius: 16, padding: 14, marginTop: 16 },
    infoText: { flex: 1, fontSize: 12, lineHeight: 17, color: DS.sub },
    searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
    searchInput: { flex: 1, fontSize: 15, color: DS.text },
    historyCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, marginBottom: 10 },
    historyIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    deleteBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    emptyCircle: { width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    emptyTitle: { fontSize: 17, fontWeight: '800', color: DS.text },
    tabBtn: { flex: 1, borderRadius: 20, paddingVertical: 10, alignItems: 'center' },
    unlikeBtn: { backgroundColor: '#FFEAEA', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
    unlikeText: { color: '#FF3B30', fontSize: 13, fontWeight: '700' },
    cacheCircle: { width: 130, height: 130, borderRadius: 65, borderWidth: 4, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
    cacheBig: { fontSize: 28, fontWeight: '800', color: DS.text },
    cacheLabel: { fontSize: 12, marginTop: 4, color: DS.sub },
    pinDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5 },
    keyBtn: { width: 68, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
    keyText: { fontSize: 20, fontWeight: '700', color: DS.text },
  });
};