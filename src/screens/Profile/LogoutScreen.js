import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, ActivityIndicator, Vibration, Platform, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
// ✅ FIX 1 - ThemeContext - Ab theme yahi se badlega, isliye change hoga
import { useTheme } from '../../context/ThemeContext';
import { getLanguage, subscribeLanguage } from '../../LanguageStore';
import { getProfile } from '../../ProfileStore';
// ✅ FIX - Backend Logout + Accent - Purple hard-coded nahi, theme se aayega
import { logoutSession, getDeviceId } from '../../api';

const RED = '#FF3B30';

export default function LogoutScreen({ navigation, onClose }) {
  // ✅ FIX 2 - ThemeContext se setTheme bhi lo - Pehle sirf read kar rahe the, set kar hi nahi rahe the
  const themeCtx = useTheme() || {};
  // ThemeContext me naam alag-alag ho sakta hai - Sab cover kar liya
  const setThemeMode = themeCtx.setTheme || themeCtx.setMode || themeCtx.setDarkMode || themeCtx.toggleTheme || null;
  const themeMode = themeCtx.mode || themeCtx.theme || (themeCtx.isDark ? 'dark' : 'light');
  const themeC = themeCtx?.colors || themeCtx?.C || {};
  const isDark = themeCtx?.isDark ?? themeCtx?.darkMode ?? themeCtx?.dark ?? themeC?.isDark ?? (themeMode === 'dark' ? true : false);
  // ✅ FIX - ACCENT ab theme se aayega, PURPLE hard-coded nahi rahega
  const ACCENT = themeCtx?.accent || themeC?.accent || themeC?.purple || '#7C3AED';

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
  const [loading, setLoading] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [confirmStep, setConfirmStep] = useState(0);
  const [loggedOut, setLoggedOut] = useState(false);

  const profileData = (() => { try { return getProfile(); } catch(e){ return {}; } })();
  const deviceName = profileData?.location || 'India';
  const deviceOS = Platform.OS === 'android' ? 'Android' : Platform.OS === 'ios' ? 'iOS' : 'Web';

  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const u1 = subscribeLanguage((l) => setLang(l));
    return () => { u1 && u1(); };
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  // ✅ FIX 3 - Logout ke baad Back dabane pe bhi andar nahi ja payega
  // Jab tak Signup me sahi Password nahi dalega, Profile nahi khulega
  useEffect(() => {
    if (!loggedOut) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // Back ko rok do - Signup se peeche nahi ja sakta
      return true;
    });
    return () => sub.remove();
  }, [loggedOut]);

  const goBack = () => {
    if (loggedOut) return; // Logout ho gaya to wapas mat jaane do
    if (onClose) onClose();
    else navigation.goBack();
  };

  // ✅ FIX 4 - Theme yahi se change hoga - Ab pakka change hoga
  const toggleTheme = async () => {
    const nextDark = !isDark;
    if (Platform.OS !== 'web') Vibration.vibrate(5);
    try {
      // 1. ThemeContext ko bolo
      if (setThemeMode) {
        // Context ke hisaab se call karo
        try { setThemeMode(nextDark ? 'dark' : 'light'); } catch(e){ try { setThemeMode(nextDark); } catch(e2){} }
      }
      // 2. AsyncStorage me bhi save karo, taaki logout ke baad bhi wahi theme rahe
      await AsyncStorage.setItem('@nexo_theme', nextDark ? 'dark' : 'light');
      await AsyncStorage.setItem('nexo_theme_v1', nextDark ? 'dark' : 'light');
      await AsyncStorage.setItem('@nexo_theme_v1', nextDark ? 'dark' : 'light');
    } catch(e){}
  };

  const onPressLogout = async () => {
    if (Platform.OS !== 'web') Vibration.vibrate(15);
    if (confirmStep === 0) {
      setConfirmStep(1);
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 8, duration: 40, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 40, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
      ]).start();
      return;
    }
    if (loading) return;
    setLoading(true);
    try {
      // ✅ FIX - Backend session bhi band karo - Pehle ye karo, kyuki neeche keys clear ho jayengi
      try {
        const me = String(profileData?.username || profileData?.handle || '').replace(/@/g, '');
        if (me) {
          const devId = await getDeviceId();
          if (devId) await logoutSession(me, devId);
        }
      } catch(e){}
      const allKeys = await AsyncStorage.getAllKeys();
      // ✅ FIX 5 - Session flag clear karo - Yahi batayega ki logout ho gaya hai
      // App.js Splash me isko check karega, agar false hai to Home nahi kholega
      const keysToRemove = allKeys.filter(k => {
        const lower = String(k).toLowerCase();
        if (lower.includes('theme') || lower.includes('lang') || lower.includes('nexo_theme') || lower.includes('nexo_lang')) return false;
        if (rememberDevice) {
          if (lower.includes('email') || lower.includes('username') || lower.includes('login') || lower.includes('remember') || lower.includes('saved_email')) return false;
        }
        return true;
      });
      if (keysToRemove.length > 0) await AsyncStorage.multiRemove(keysToRemove);
      if (!rememberDevice) {
        try {
          const emailKeys = allKeys.filter(k => String(k).toLowerCase().includes('email') || String(k).toLowerCase().includes('username'));
          if (emailKeys.length > 0) await AsyncStorage.multiRemove(emailKeys);
        } catch(e){}
      }
      // ✅ FIX 6 - Logged out flag set karo - Isse dobara andar nahi ja payega
      await AsyncStorage.setItem('@nexo_logged_in', 'false');
      await AsyncStorage.setItem('@nexo_session', 'logged_out');
      await AsyncStorage.removeItem('@nexo_token');
      await AsyncStorage.removeItem('nexo_token');

      setLoggedOut(true);
      setTimeout(() => {
        setLoading(false);
        // ✅ Stack poora clear - Peeche Profile / Home kuch nahi bachega
        navigation.reset({ index: 0, routes: [{ name: 'Signup' }] });
      }, 800);
    } catch (e) {
      setLoading(false);
      setConfirmStep(0);
      try { await AsyncStorage.setItem('@nexo_logged_in', 'false'); } catch(err){}
      setLoggedOut(true);
      navigation.reset({ index: 0, routes: [{ name: 'Signup' }] });
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} hitSlop={12} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Log Out</Text>
        {/* ✅ FIX 7 - Theme Toggle yahi pe - Ab theme change hota dikhega */}
        <TouchableOpacity onPress={toggleTheme} hitSlop={12} style={styles.backBtn}>
          <Ionicons name={isDark ? 'sunny' : 'moon'} size={22} color={C.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.center}>
        <Animated.View style={[styles.card, { backgroundColor: C.card, transform: [{ scale: scaleAnim }, { translateX: shakeAnim }], opacity: fadeAnim }]}>
          {/* ✅ FIX - Icon ab ACCENT se aayega, PURPLE hard-coded nahi */}
          <View style={[styles.iconCircle, { backgroundColor: isDark ? '#0A0A0A' : '#1A0A2E', shadowColor: ACCENT }]}>
            <Ionicons name="log-out-outline" size={44} color={ACCENT} />
          </View>

          <Text style={[styles.title, { color: C.text }]}>Log Out of Nexo</Text>
          <Text style={[styles.sub, { color: C.sub }]}>
            {confirmStep === 0
              ? 'You will need to log in again to access your account.'
              : 'Are you sure? Your drafts will be saved.'}
          </Text>

          {/* ✅ Theme ka live preview - Dark / Light dikhega */}
          <View style={[styles.themeRow, { backgroundColor: C.card2, borderColor: C.border }]}>
            <Text style={[styles.themeText, { color: C.text }]}>{isDark ? '🌙 Dark Mode ON' : '☀️ Light Mode ON'}</Text>
            <TouchableOpacity onPress={toggleTheme} style={[styles.themeBtn, { backgroundColor: ACCENT }]}>
              <Text style={styles.themeBtnText}>{isDark ? 'Light Karo' : 'Dark Karo'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity activeOpacity={0.7} onPress={() => setRememberDevice(!rememberDevice)} style={styles.checkRow}>
            {/* ✅ FIX - Checkbox ab ACCENT se aayega */}
            <View style={[styles.checkBox, { borderColor: rememberDevice ? ACCENT : C.sub, backgroundColor: rememberDevice ? ACCENT : 'transparent' }]}>
              {rememberDevice && <Ionicons name="checkmark" size={14} color="#fff" />}
            </View>
            <Text style={[styles.checkText, { color: C.text }]}>Remember this device</Text>
          </TouchableOpacity>
          <Text style={[styles.deviceText, { color: C.sub }]}>{rememberDevice ? '✅ Email saved rahega, dobara type nahi karna padega' : '⚠️ Email bhi clear ho jayega, naya login jaisa'}</Text>

          <Text style={[styles.deviceText, { color: C.sub }]}>📱 {deviceName} • {deviceOS} • Last active just now</Text>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onPressLogout}
            disabled={loading}
            style={[styles.logoutBtn, { backgroundColor: confirmStep === 0 ? RED : '#D32F2F', opacity: loading ? 0.7 : 1 }]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.logoutBtnText}>{confirmStep === 0 ? 'Log Out' : 'Yes, Log Out'}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={goBack} disabled={loading || loggedOut} style={styles.cancelBtn}>
            <Text style={[styles.cancelText, { color: loggedOut ? C.sub : C.text }]}>Cancel</Text>
          </TouchableOpacity>

          <Text style={[styles.safeText, { color: C.sub }]}>🔒 Your data stays safe. No one can access your account after logout.{'\n'}Logout ke baad sahi Password dale bina andar nahi ja payega.</Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center' },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 40 },
  card: { borderRadius: 22, padding: 24, alignItems: 'center', elevation: 8, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16 },
  iconCircle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 18, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 18, elevation: 8 },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 14, textAlign: 'center', marginTop: 10, lineHeight: 20, paddingHorizontal: 10 },
  themeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 16 },
  themeText: { fontSize: 13, fontWeight: '700' },
  themeBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  themeBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18, alignSelf: 'flex-start' },
  checkBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkText: { fontSize: 14, fontWeight: '600' },
  deviceText: { fontSize: 11, marginTop: 10, alignSelf: 'flex-start' },
  logoutBtn: { width: '100%', height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  logoutBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  cancelBtn: { paddingVertical: 14, marginTop: 4 },
  cancelText: { fontSize: 16, fontWeight: '600' },
  safeText: { fontSize: 11, textAlign: 'center', marginTop: 6, lineHeight: 15 },
});