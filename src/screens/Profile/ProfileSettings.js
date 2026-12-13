// FILE: src/screens/main/ProfileSettings.js - FINAL FIXED - Light me Black / Dark me White - 2 Theme ka jhagda khatam + Premium Not Started
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ScrollView, Alert, Modal, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getTheme, subscribeTheme, getColors } from '../../ThemeStore';
import { LANGUAGES, getLanguage, subscribeLanguage } from '../../LanguageStore';
import { getProfile, subscribeProfile, updateProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
// ✅ FIX - Backend me bhi Link hatana hai, nahi to Login karte hi Link wapas aa jayega
import { updateProfile as updateProfileBackend } from '../../api';
import LanguageSettings from './LanguageSettings';
import HelpSupport from './HelpSupport';
import LogoutScreen from './LogoutScreen';
import AccountSettings from './AccountSettings';
import PrivacySetting from './PrivacySetting';
import PrivacySafety from './PrivacySafety';
import SecuritySettings from './SecuritySettings';
import AppearanceSettings from './AppearanceSettings';
import ChatSettings from './ChatSettings';
import DataStorage from './DataStorage';
import AboutNexo from './AboutNexo';
import ContentPreferences from './ContentPreferences';
import GoPremium from './GoPremium';

const FALLBACK_PURPLE = '#7C3AED';
const READY_SCREENS = ['Notifications', 'Saved', 'Archived', 'Activity'];

export default function ProfileSettings({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmall = width < 360;
  const theme = useTheme() || {};
  const themeC = theme?.C || theme?.colors || {};

  // ✅ FIX - Ab 2 theme nahi, sirf 1 chalega - ThemeContext wala hi asli hai
  // Pehle getTheme() Dark bol raha tha, ThemeContext Light bol raha tha, isliye text Safed reh jata tha
  const themeIsDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? null;
  const [isDarkStore, setIsDarkStore] = useState(getTheme());
  // Agar ThemeContext se mil gaya to wahi, nahi to Store wala
  const isDark = themeIsDark !== null && themeIsDark !== undefined ? themeIsDark : isDarkStore;

  const THEME_PURPLE = themeC?.purple ?? themeC?.primary ?? themeC?.accent ?? theme?.purple ?? theme?.primary ?? FALLBACK_PURPLE;
  const [lang, setLang] = useState(getLanguage());
  const [showLang, setShowLang] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showPrivacySafety, setShowPrivacySafety] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showData, setShowData] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [showPremium, setShowPremium] = useState(false);

  // ✅ FIX - Light = #111111 Black, Dark = #FFFFFF White - Ab isDark sahi aayega to text bhi sahi aayega
  const base = getColors(isDark) || {};
  const C = {
    purple: THEME_PURPLE,
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
    icon: isDark ? '#CCCCCC' : '#111111',
  };

  const [profileData, setProfileData] = useState(getProfile());
  // ✅ FIX - removedLinks wala jugaad hata diya - ab asli me hatayenge, screen pe chhupayenge nahi
  // Pehle removedLinks sirf is screen ke liye tha, wapas aate hi Link wapas aa jata tha
  useEffect(() => {
    const u1 = subscribeTheme(setIsDarkStore);
    const u2 = subscribeLanguage((l) => setLang(l));
    const u3 = subscribeProfile ? subscribeProfile((p) => setProfileData(p)) : () => {};
    return () => { u1(); u2(); u3(); };
  }, []);

  // ✅ FIX - Appearance se wapas aane pe theme turant refresh ho
  useFocusEffect(useCallback(() => {
    setIsDarkStore(getTheme());
    setProfileData(getProfile());
  }, []));

  const displayName = profileData?.name || profileData?.fullName || 'Your Name';
  const displayUsername = profileData?.username ? '@' + String(profileData.username).replace(/@/g, '') : '@username';
  const displayUsernameClean = String(displayUsername).replace('@', '');
  const displayAvatar = profileData?.avatar || profileData?.photo || null;
  const avatarLetter = displayName ? displayName.charAt(0).toUpperCase() : 'A';

  const currentLang = LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];
  const socialLinks = useMemo(() => {
    const src = profileData || {};
    const all = [
      { id: 'instagram', label: 'Instagram', icon: 'logo-instagram', color: '#E1306C', val: src?.instagram },
      { id: 'youtube', label: 'YouTube', icon: 'logo-youtube', color: '#FF0000', val: src?.youtube },
      { id: 'twitter', label: 'Twitter / X', icon: 'logo-twitter', color: '#1DA1F2', val: src?.twitter },
      { id: 'facebook', label: 'Facebook', icon: 'logo-facebook', color: '#1877F2', val: src?.facebook },
      { id: 'linkedin', label: 'LinkedIn', icon: 'logo-linkedin', color: '#0A66C2', val: src?.linkedin },
      { id: 'twitch', label: 'Twitch', icon: 'logo-twitch', color: '#9146FF', val: src?.twitch },
      { id: 'website', label: 'Website', icon: 'globe-outline', color: THEME_PURPLE, val: src?.link || src?.website },
    ];
    // ✅ FIX - Fake Links hata diye - Pehle koi Link nahi hota tha to ye jhoothe Instagram/YouTube bana ke dikha deta tha
    // Ab koi Link nahi hai to khaali list aayegi, "Koi link nahi hai + Add Link" dikhega
    return all.filter(l => l.val && String(l.val).trim() !== '');
  }, [profileData, THEME_PURPLE]);
  const removeLink = (link) => {
    Alert.alert('Remove Link?', `${link.label} - ${link.val}\nKo hataye?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try {
          const key = link.id === 'website' ? 'link' : link.id;
          const handle = String(profileData?.username || '').replace(/@/g, '').trim().toLowerCase();
          // ✅ FIX - YAHI THA ASLI BUG - Pehle sirf Local me hataya tha, Backend me nahi
          // Isliye Login karte hi Link wapas aa jata tha
          // Ab pehle Backend me hatao, fir Local me
          if (handle) {
            const res = await updateProfileBackend(handle, { [key]: '' });
            if (res && res.success === false) { Alert.alert('Error', res.message || 'Link hat nahi paya'); return; }
          }
          await updateProfile({ [key]: '', website: key === 'link' ? '' : undefined });
          Alert.alert('Removed!', `${link.label} hat gaya`);
        } catch(e) { Alert.alert('Error', 'Link hat nahi paya, dobara try karo'); }
      } },
    ]);
  };
  const removeAllLinks = () => {
    if (socialLinks.length === 0) return;
    Alert.alert('Sab Hataye?', 'Saare social links hataye?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sab Hatao', style: 'destructive', onPress: async () => {
        try {
          const handle = String(profileData?.username || '').replace(/@/g, '').trim().toLowerCase();
          const patch = { instagram: '', youtube: '', twitter: '', facebook: '', linkedin: '', twitch: '', link: '', website: '' };
          // ✅ FIX - Pehle removeAllLinks sirf screen pe chhupata tha, Local/Backend me hatata hi nahi tha
          if (handle) {
            const res = await updateProfileBackend(handle, patch);
            if (res && res.success === false) { Alert.alert('Error', res.message || 'Links hat nahi paye'); return; }
          }
          await updateProfile(patch);
          Alert.alert('Removed!', 'Saare links hat gaye');
        } catch(e) { Alert.alert('Error', 'Links hat nahi paye, dobara try karo'); }
      } },
    ]);
  };
  const go = (screen, title) => {
    if (screen === 'Language' || screen === 'LanguageSettings') { setShowLang(true); return; }
    if (screen === 'HelpSupport' || screen === 'Help' || screen === 'HelpAndSupport') { setShowHelp(true); return; }
    if (screen === 'AccountSettings' || screen === 'Account') { setShowAccount(true); return; }
    if (screen === 'Privacy' || screen === 'PrivacySetting' || screen === 'PrivacySettings') { setShowPrivacy(true); return; }
    if (screen === 'PrivacySafety' || screen === 'Privacy & Safety' || screen === 'PrivacyAndSafety') { setShowPrivacySafety(true); return; }
    if (screen === 'SecuritySettings' || screen === 'Security' || screen === 'Security Settings') { setShowSecurity(true); return; }
    if (screen === 'Appearance' || screen === 'AppearanceSettings') { setShowAppearance(true); return; }
    if (screen === 'ChatSettings' || screen === 'Chat' || screen === 'Chat Settings') { setShowChat(true); return; }
    if (screen === 'DataStorage' || screen === 'Data & Storage' || screen === 'Data' || screen === 'DataStorageSettings') { setShowData(true); return; }
    if (screen === 'AboutNexo' || screen === 'About' || screen === 'About Nexo' || screen === 'AboutNexoSettings') { setShowAbout(true); return; }
    if (screen === 'ContentPreferences' || screen === 'Content' || screen === 'Content Preferences') { setShowContent(true); return; }
    // ✅ FIX - Premium Not Started - Abhi HD / Blue Tick / No Ads fix nahi hua hai, isliye Premium kholenge hi nahi
    // Pehle setShowPremium(true) hota tha, ab sirf Not Started popup aayega
    // Isse user ko lagega kaam chal raha hai, aur YouTube / Instagram se compare nahi karega
    if (screen === 'Premium' || screen === 'GoPremium' || screen === 'Go Premium') {
      Alert.alert(
        'Not Started',
        'Premium abhi Not Started hai bhai.\n\nHD Video, Blue Tick aur No Ads wala kaam abhi fix ho raha hai.\nJaldi hi aayega, tab tak Free me enjoy karo.',
        [{ text: 'OK' }]
      );
      return;
    }
    if (screen === 'Profile' || screen === 'MyProfile' || screen === 'ArjunProfile') { try { navigation.navigate('Profile'); } catch(e) { Alert.alert('Profile', 'Profile page App.js me add karna baki hai'); } return; }
    if (READY_SCREENS.includes(screen)) navigation.navigate(screen);
    else Alert.alert(title, 'Ye page abhi ban raha hai', [{ text: 'OK' }]);
  };
  const SECTIONS = [
    { title: 'Profile', data: [{ id: 'account', icon: 'settings-outline', title: 'Account Settings', go: 'AccountSettings' }] },
    { title: 'App Settings', data: [
      { id: 'privacy', icon: 'lock-closed-outline', title: 'Privacy Settings', go: 'PrivacySetting' },
      { id: 'privacySafety', icon: 'shield-checkmark-outline', title: 'Privacy & Safety', go: 'PrivacySafety' },
      { id: 'security', icon: 'key-outline', title: 'Security Settings', go: 'SecuritySettings' },
      { id: 'noti', icon: 'notifications-outline', title: 'Notifications', go: 'Notifications' },
      { id: 'chat', icon: 'chatbubble-ellipses-outline', title: 'Chat Settings', go: 'ChatSettings' },
      { id: 'appearance', icon: 'contrast-outline', title: 'Appearance', right: isDark ? 'Dark' : 'Light', go: 'Appearance' },
      { id: 'lang', icon: 'globe-outline', title: 'Language', right: `${currentLang.flag} ${currentLang.native}`, go: 'LanguageSettings' },
      { id: 'content', icon: 'color-wand-outline', title: 'Content Preferences', go: 'ContentPreferences' },
      { id: 'data', icon: 'server-outline', title: 'Data & Storage', go: 'DataStorage' },
    ]},
    { title: 'My Content', data: [
      { id: 'saved', icon: 'bookmark-outline', title: 'Saved Posts', go: 'Saved' },
      { id: 'archived', icon: 'archive-outline', title: 'Archived Posts', go: 'Archived' },
      { id: 'activity', icon: 'pulse-outline', title: 'Activity', go: 'Activity' },
    ]},
    { title: 'Premium & Help', data: [
      // ✅ FIX - Premium - ₹99/mo aur Blue Tick + No Ads hata diya, ab sirf Not Started dikhega
      { id: 'premium', icon: 'diamond-outline', title: 'Go Premium', right: 'Not Started', go: 'Premium' },
      { id: 'help', icon: 'help-circle-outline', title: 'Help & Support', right: '24/7', go: 'HelpSupport' },
      { id: 'about', icon: 'information-circle-outline', title: 'About Nexo', right: 'v1.0.0', go: 'AboutNexo' },
    ]},
  ];
  const renderRow = (m, isLast) => (
    <TouchableOpacity key={m.id} activeOpacity={0.7} style={[styles.row, !isLast && { borderBottomWidth: 0.5, borderBottomColor: C.border }]} onPress={() => go(m.go, m.title)}>
      <View style={[styles.iconBox, { backgroundColor: C.border }]}><Ionicons name={m.icon} size={20} color={C.text} /></View>
      <Text style={[styles.rowTitle, { color: C.text }]}>{m.title}</Text>
      {m.right ? <Text style={[styles.rightText, { color: C.sub }]}>{m.right}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={C.icon} />
    </TouchableOpacity>
  );
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} style={styles.backBtn}><Ionicons name="arrow-back" size={isSmall ? 22 : 24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { fontSize: isSmall ? 19 : 22, color: C.text }]}>Profile Settings</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scroll, { paddingHorizontal: isSmall ? 12 : 16 }]}>
        <TouchableOpacity activeOpacity={0.8} style={[styles.userCard, { backgroundColor: C.card }]} onPress={() => go('Profile', 'Profile')}>
          {displayAvatar ? (
            <Image source={{ uri: displayAvatar }} style={styles.avatarImg} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: THEME_PURPLE }]}><Text style={styles.avatarText}>{avatarLetter}</Text></View>
          )}
          <View style={{ flex: 1 }}><Text style={[styles.userName, { color: C.text }]}>{displayName}</Text><Text style={[styles.userHandle, { color: C.sub }]}>{displayUsername}</Text></View>
          <Ionicons name="chevron-forward" size={20} color={C.icon} />
        </TouchableOpacity>
        {SECTIONS.map((sec) => (
          <View key={sec.title}>
            <Text style={[styles.sectionTitle, { color: C.sub }]}>{sec.title}</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>{sec.data.map((m, i) => renderRow(m, i === sec.data.length - 1))}</View>
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[styles.sectionTitle, { color: C.sub }]}>Social Links</Text>
          {socialLinks.length > 0 && <TouchableOpacity onPress={removeAllLinks}><Text style={{ color: '#FF3B30', fontSize: 12, fontWeight: '800' }}>Remove All</Text></TouchableOpacity>}
        </View>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          {socialLinks.length === 0 ? (
            <View style={{ paddingVertical: 14, alignItems: 'center' }}>
              <Text style={{ color: C.sub, fontSize: 13 }}>Koi link nahi hai</Text>
              <TouchableOpacity onPress={() => navigation.navigate('EditProfile')} style={{ marginTop: 8 }}><Text style={{ color: THEME_PURPLE, fontWeight: '800', fontSize: 13 }}>+ Add Link</Text></TouchableOpacity>
            </View>
          ) : socialLinks.map((l, i) => (
            <View key={l.id} style={[styles.row, i !== socialLinks.length - 1 && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
              <View style={[styles.iconBox, { backgroundColor: C.border }]}><Ionicons name={l.icon} size={20} color={l.color} /></View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: C.text, flex: 0 }]}>{l.label}</Text>
                <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }} numberOfLines={1}>{l.val}</Text>
              </View>
              <TouchableOpacity onPress={() => removeLink(l)} hitSlop={10} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,59,48,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="trash-outline" size={16} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
        <Text style={{ color: C.sub, fontSize: 11, marginTop: 6, marginLeft: 6 }}>Trash dabao = Link hat jayega • Profile me bhi turant hat jayega</Text>
        <TouchableOpacity activeOpacity={0.8} style={[styles.logoutBtn, { backgroundColor: C.card }]} onPress={() => setShowLogout(true)}>
          <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
        <Text style={[styles.note, { color: C.sub }]}>{isDark ? 'Dark Mode On hai' : 'Light Mode On hai'} • {currentLang.flag} {currentLang.name} • Theme Colour: {THEME_PURPLE}</Text>
      </ScrollView>
      <Modal visible={showLang} animationType="slide" onRequestClose={() => setShowLang(false)}><LanguageSettings navigation={{ goBack: () => setShowLang(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showHelp} animationType="slide" onRequestClose={() => setShowHelp(false)}><HelpSupport navigation={{ goBack: () => setShowHelp(false), navigate: () => {}, reset: () => {}, getState: () => ({ routeNames: [], index: 0 }) }} /></Modal>
      <Modal visible={showLogout} animationType="slide" onRequestClose={() => setShowLogout(false)}><LogoutScreen navigation={navigation} onClose={() => setShowLogout(false)} /></Modal>
      <Modal visible={showAccount} animationType="slide" onRequestClose={() => setShowAccount(false)}><AccountSettings navigation={{ goBack: () => setShowAccount(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showPrivacy} animationType="slide" onRequestClose={() => setShowPrivacy(false)}><PrivacySetting navigation={{ goBack: () => setShowPrivacy(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showPrivacySafety} animationType="slide" onRequestClose={() => setShowPrivacySafety(false)}><PrivacySafety navigation={{ goBack: () => setShowPrivacySafety(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showSecurity} animationType="slide" onRequestClose={() => setShowSecurity(false)}><SecuritySettings navigation={{ goBack: () => setShowSecurity(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showAppearance} animationType="slide" onRequestClose={() => setShowAppearance(false)}><AppearanceSettings navigation={{ goBack: () => setShowAppearance(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showChat} animationType="slide" onRequestClose={() => setShowChat(false)}><ChatSettings navigation={{ goBack: () => setShowChat(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showData} animationType="slide" onRequestClose={() => setShowData(false)}><DataStorage navigation={{ goBack: () => setShowData(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showAbout} animationType="slide" onRequestClose={() => setShowAbout(false)}><AboutNexo navigation={{ goBack: () => setShowAbout(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showContent} animationType="slide" onRequestClose={() => setShowContent(false)}><ContentPreferences navigation={{ goBack: () => setShowContent(false), navigate: () => {}, reset: () => {} }} /></Modal>
      <Modal visible={showPremium} animationType="slide" onRequestClose={() => setShowPremium(false)}><GoPremium navigation={{ goBack: () => setShowPremium(false), navigate: () => {}, reset: () => {} }} /></Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontWeight: '800', flex: 1, textAlign: 'center' },
  scroll: { paddingBottom: 24, paddingTop: 6 },
  sectionTitle: { fontSize: 12, fontWeight: '700', marginTop: 16, marginBottom: 8, marginLeft: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { borderRadius: 18, paddingHorizontal: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '600', flex: 1 },
  rightText: { fontSize: 12, marginRight: 4 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16, height: 52, borderRadius: 12 },
  logoutText: { color: '#FF3B30', fontSize: 16, fontWeight: '700' },
  note: { fontSize: 11, textAlign: 'center', marginTop: 12 },
  userCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 18, gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 48, height: 48, borderRadius: 24 },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  userName: { fontSize: 16, fontWeight: '700' },
  userHandle: { fontSize: 13, marginTop: 2 },
});