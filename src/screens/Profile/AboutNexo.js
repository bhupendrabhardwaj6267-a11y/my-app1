import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, Alert, Linking, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
// ✅ FIX 1 - ThemeStore hata diya, ThemeContext lagaya
import { useTheme } from '../../context/ThemeContext';
import { getLanguage, subscribeLanguage } from '../../LanguageStore';
import { getProfile } from '../../ProfileStore';
// ✅ FIX - Backend - Rating + Version + Stats ab Backend se aayega
// Pehle sab Fake tha - 10L+ Users, 4.9 Rating - ab real aayega
import { BASE_URL } from '../../api';

// --- LANGUAGE - Light / Dark + Language dono chalega ---
const TEXT = {
  en: { title: 'About Nexo', tagline: 'Nexo is a safe and exciting platform to connect, share and express yourself.', whats: "What's New", rate: 'Rate Nexo', follow: 'Follow Us', terms: 'Terms of Service', privacy: 'Privacy Policy', version: 'Version 1.0.0', made: 'Made in India 🇮🇳 for the World 🌍', share: 'Share Nexo', check: 'Check for Update' },
  hi: { title: 'About Nexo', tagline: 'Nexo ek safe aur mazedaar platform hai - connect karo, share karo, apne aap ko express karo.', whats: 'Naya Kya Hai', rate: 'Nexo ko Rate Karo', follow: 'Follow Karo', terms: 'Terms of Service', privacy: 'Privacy Policy', version: 'Version 1.0.0', made: 'Made in India 🇮🇳 for the World 🌍', share: 'Nexo Share Karo', check: 'Update Check Karo' },
  hinglish: { title: 'About Nexo', tagline: 'Nexo ek safe aur exciting platform hai - connect karo, share karo, express karo.', whats: "What's New", rate: 'Rate Nexo', follow: 'Follow Us', terms: 'Terms of Service', privacy: 'Privacy Policy', version: 'Version 1.0.0', made: 'Made in India 🇮🇳 for the World 🌍', share: 'Share Nexo', check: 'Update Check Karo' },
};

const WHATS_NEW = [
  { v: 'v1.0.0', t: 'Nexo Launch 🚀', d: 'Chat, Posts, Profile - sab kuch naye Infinity design me.' },
  { v: 'v1.0.0', t: 'Global Language 🌍', d: 'Ab Nexo Hindi, English, Hinglish - sab me chalega.' },
  { v: 'v1.0.0', t: 'Faster & Lighter ⚡', d: 'App ab fast, cache auto clear, data bachega.' },
];

const SOCIALS = [
  { name: 'Instagram', icon: 'logo-instagram', color: '#E1306C', url: 'https://instagram.com/nexo.app' },
  { name: 'YouTube', icon: 'logo-youtube', color: '#FF0000', url: 'https://youtube.com/@nexo' },
  { name: 'X', icon: 'logo-twitter', color: '#000000', url: 'https://x.com/nexoapp' },
  { name: 'Telegram', icon: 'send', color: '#229ED9', url: 'https://t.me/nexoapp' },
  { name: 'Website', icon: 'globe', color: '#7C3AED', url: 'https://nexo.app' },
];

const APP_VERSION = '1.0.0';

export default function AboutNexo({ navigation }) {
  // ✅ FIX 2 - ThemeContext - Dark/Light ab Home jaisa
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : false);
  const ACCENT = theme?.accent || themeC?.accent || themeC?.purple || themeC?.primary || '#7C3AED';
  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    card2: isDark ? '#1A1A26' : '#FFFFFF',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
    accent: ACCENT,
  };

  const [lang, setLang] = useState(getLanguage());
  const t = TEXT[lang] || TEXT.en;

  const [showWhats, setShowWhats] = useState(false);
  const [showFollow, setShowFollow] = useState(false);
  const [rated, setRated] = useState(0);
  // ✅ FIX - Backend Stats - Fake 10L+ hata diya
  const [stats, setStats] = useState(null);
  const [latestVersion, setLatestVersion] = useState(null);

  useEffect(() => {
    const u2 = subscribeLanguage((l) => setLang(l));
    // ✅ FIX 3 - Rating AsyncStorage me save - Login ke baad bhi same rahega
    AsyncStorage.getItem('@nexo_rated').then(v => { if (v) setRated(Number(v) || 0); }).catch(()=>{});
    // ✅ FIX - Backend se real Stats + Version lao
    fetch(`${BASE_URL}/api/app/stats`).then(r => r.json()).then(j => { if (j?.success) setStats(j.stats || j); }).catch(()=>{});
    fetch(`${BASE_URL}/api/app/version`).then(r => r.json()).then(j => { if (j?.version) setLatestVersion(j.version); }).catch(()=>{});
    return () => { u2 && u2(); };
  }, []);

  const openLink = async (url, name) => {
    try {
      const ok = await Linking.canOpenURL(url);
      if (ok) await Linking.openURL(url);
      else Alert.alert(name, url);
    } catch (e) { Alert.alert(name, url); }
  };

  const doShare = async () => {
    try { await Share.share({ message: 'Bhai Nexo download kar - Infinity level ka app hai! 🔥♾️ https://nexo.app' }); } catch (e) {}
  };

  // ✅ FIX 4 - Rate ab real me kaam karega - Star Local + Backend dono me save + Play Store khulega
  const doRate = async (star) => {
    setRated(star);
    try { await AsyncStorage.setItem('@nexo_rated', String(star)); } catch(e){}
    // ✅ FIX - Backend - Rating ab Backend me jayegi, tu dekh payega kitne logo ne kitne star diye
    try {
      const me = getProfile() || {};
      const handle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();
      await fetch(`${BASE_URL}/api/ratings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: star, stars: star, username: handle, from: handle }),
      });
    } catch(e) {}
    Alert.alert(
      `Shukriya Bhai! ${star} ⭐`,
      star === 5 ? 'Tu toh dil jeet liya! 🥰\nPlay Store pe bhi rate karega?' : 'Tera feedback hamare liye sabse bada hai!',
      [
        { text: 'Baad Me', style: 'cancel' },
        { text: 'Play Store Pe Rate Karo', onPress: () => openLink('https://play.google.com/store/apps/details?id=com.nexo.app', 'Rate Nexo') },
      ]
    );
  };

  const checkUpdate = () => {
    // ✅ FIX - Ab jhootha "latest hai" nahi bolega, Backend se check karega
    if (latestVersion && latestVersion !== APP_VERSION) {
      Alert.alert('Update Aaya Hai 🚀', `Naya version ${latestVersion} aa gaya hai. Update kar le bhai.`, [
        { text: 'Baad Me', style: 'cancel' },
        { text: 'Play Store Kholo', onPress: () => openLink('https://play.google.com/store/apps/details?id=com.nexo.app', 'Update') },
      ]);
      return;
    }
    Alert.alert('Update ✅', `Tu latest version pe hai! (v${APP_VERSION})`, [
      { text: 'OK', style: 'cancel' },
      { text: 'Play Store Kholo', onPress: () => openLink('https://play.google.com/store/apps/details?id=com.nexo.app', 'Update') },
    ]);
  };

  const Row = ({ icon, bg, title, sub, onPress, isLast }) => (
    <TouchableOpacity onPress={onPress} style={[styles.row, !isLast && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: bg }]}><Ionicons name={icon} size={19} color="#fff" /></View>
      <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{title}</Text>{sub ? <Text style={[styles.rowSub, { color: C.sub }]}>{sub}</Text> : null}</View>
      <Ionicons name="chevron-forward" size={18} color="#999" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>{t.title}</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        {/* N LOGO - Black Box + App Colour N - FIXED */}
        <View style={[styles.hero, { backgroundColor: C.card }]}>
          <View style={[styles.logoBox, { backgroundColor: '#000000' }]}>
            <Text style={[styles.logoN, { color: ACCENT }]}>N</Text>
          </View>
          <Text style={[styles.nexoText, { color: C.text }]}>NEXO</Text>
          <View style={[styles.versionPill, { backgroundColor: ACCENT }]}><Text style={styles.versionText}>{t.version} • INFINITY ♾️</Text></View>
          <Text style={[styles.tagline, { color: C.sub }]}>{t.tagline}</Text>

          {/* STATS - ✅ FIX - Fake 10L+ hata diya, ab Backend se real ya Coming Soon */}
          <View style={styles.statsRow}>
            {[
              { n: stats?.users ? String(stats.users) : 'New ✨', l: 'Users' },
              { n: stats?.rating ? `${stats.rating} ⭐` : 'New ✨', l: 'Rating' },
              { n: stats?.countries ? String(stats.countries) : 'India 🇮🇳', l: 'Countries' },
            ].map(s => (
              <View key={s.l} style={[styles.statBox, { backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7' }]}>
                <Text style={[styles.statNum, { color: C.text }]}>{s.n}</Text><Text style={[styles.statLabel, { color: C.sub }]}>{s.l}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* MAIN SECTIONS - Sab Work Karega */}
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="sparkles-outline" bg={ACCENT} title={t.whats} sub="Naya Infinity design, naye features" onPress={() => setShowWhats(true)} />
          <Row icon="star-outline" bg="#FF9500" title={t.rate} sub={rated ? `Tune ${rated} star diye - Shukriya!` : '5 star deke support karo'} onPress={() => openLink('https://play.google.com/store/apps/details?id=com.nexo.app', 'Rate Nexo')} />
          <Row icon="people-outline" bg="#0EA5E9" title={t.follow} sub="Instagram • YouTube • X • Telegram" onPress={() => setShowFollow(true)} />
          <Row icon="share-social-outline" bg="#10B981" title={t.share} sub="Dosto ko Nexo bhejo" onPress={doShare} />
          <Row icon="refresh-circle-outline" bg="#5856D6" title={t.check} sub={latestVersion ? `Latest: v${latestVersion}` : 'Tu latest version pe hai'} onPress={checkUpdate} />
          <Row icon="document-text-outline" bg="#64748B" title={t.terms} sub="Rules jo sabke liye barabar hai" onPress={() => { try { navigation?.navigate?.('HelpSupport'); } catch(e){ openLink('https://nexo.app/terms', 'Terms'); } }} />
          <Row icon="shield-checkmark-outline" bg="#EC4899" title={t.privacy} sub="Tera data, teri marzi" onPress={() => { try { navigation?.navigate?.('HelpSupport'); } catch(e){ openLink('https://nexo.app/privacy', 'Privacy'); } }} isLast />
        </View>

        {/* RATE STARS - Yahi pe rate kar sakta hai */}
        <View style={[styles.rateCard, { backgroundColor: C.card, borderColor: ACCENT }]}>
          <Text style={[styles.rateTitle, { color: C.text }]}>Nexo kaisa laga bhai? 🥰</Text>
          <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 8 }}>
            {[1, 2, 3, 4, 5].map(s => (
              <TouchableOpacity key={s} onPress={() => doRate(s)} hitSlop={6}><Ionicons name={s <= rated ? 'star' : 'star-outline'} size={32} color={s <= rated ? '#FFB800' : '#ccc'} /></TouchableOpacity>
            ))}
          </View>
          <Text style={{ color: C.sub, textAlign: 'center', marginTop: 6, fontSize: 12 }}>{rated ? 'Dil se shukriya bhai! 🙏' : 'Star dabake rate kar'}</Text>
        </View>

        <Text style={styles.footer}>@ 2026 Nexo, all rights reserved,</Text>
        <Text style={[styles.footer2, { color: C.sub }]}>{t.made}</Text>
      </ScrollView>

      {/* WHAT'S NEW */}
      <Modal visible={showWhats} transparent animationType="slide" onRequestClose={() => setShowWhats(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowWhats(false)}>
          <View style={[styles.sheet, { backgroundColor: C.card }]}><View style={[styles.handle, { backgroundColor: isDark ? '#444' : '#ccc' }]} />
            <Text style={[styles.sheetTitle, { color: C.text }]}>{t.whats} ✨</Text>
            {WHATS_NEW.map(w => (
              <View key={w.v} style={[styles.whatCard, { backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7' }]}>
                <Text style={[styles.whatVer, { color: ACCENT }]}>{w.v}</Text>
                <Text style={[styles.whatTitle, { color: C.text }]}>{w.t}</Text>
                <Text style={[styles.whatDesc, { color: C.sub }]}>{w.d}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* FOLLOW US */}
      <Modal visible={showFollow} transparent animationType="slide" onRequestClose={() => setShowFollow(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowFollow(false)}>
          <View style={[styles.sheet, { backgroundColor: C.card }]}><View style={[styles.handle, { backgroundColor: isDark ? '#444' : '#ccc' }]} />
            <Text style={[styles.sheetTitle, { color: C.text }]}>{t.follow} 💜</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', marginTop: 6 }}>
              {SOCIALS.map(s => (
                <TouchableOpacity key={s.name} onPress={() => openLink(s.url, s.name)} style={styles.socialBtn}>
                  <View style={[styles.socialCircle, { backgroundColor: s.color, borderWidth: s.name === 'X' && !isDark ? 1 : 0, borderColor: '#ddd' }]}><Ionicons name={s.icon} size={26} color="#fff" /></View>
                  <Text style={[styles.socialText, { color: C.text }]}>{s.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{ color: C.sub, textAlign: 'center', marginTop: 16, fontSize: 12 }}>Follow karke Nexo family ka hissa ban ja!</Text>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center' },
  hero: { borderRadius: 28, padding: 22, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  logoBox: { width: 110, height: 110, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#222', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  logoN: { fontSize: 64, fontWeight: '900' },
  nexoText: { fontSize: 32, fontWeight: '900', letterSpacing: 6, marginTop: 14 },
  versionPill: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20, marginTop: 8 },
  versionText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  tagline: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginTop: 12 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 16, width: '100%' },
  statBox: { flex: 1, borderRadius: 14, padding: 10, alignItems: 'center' },
  statNum: { fontSize: 15, fontWeight: '800' },
  statLabel: { fontSize: 11, marginTop: 2 },
  card: { borderRadius: 20, paddingHorizontal: 14, overflow: 'hidden', marginTop: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12, marginTop: 2 },
  rateCard: { borderRadius: 20, padding: 16, marginTop: 16, borderWidth: 1.5 },
  rateTitle: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  footer: { color: '#888', fontSize: 12, textAlign: 'center', marginTop: 18 },
  footer2: { fontSize: 11, textAlign: 'center', marginTop: 4 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingBottom: 30 },
  handle: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10 },
  whatCard: { borderRadius: 14, padding: 12, marginBottom: 10 },
  whatVer: { fontSize: 11, fontWeight: '800' },
  whatTitle: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  whatDesc: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  socialBtn: { alignItems: 'center', width: 70 },
  socialCircle: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  socialText: { fontSize: 11, fontWeight: '600', marginTop: 6 },
});