// FILE: src/screens/Profile/Notifications.js - FINAL FIXED - Backend wala - Theme Fix - Dark me Safed, Light me Black
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { getNotiSettings, updateNoti, subscribeNoti } from '../../NotificationStore';
import { getProfile } from '../../ProfileStore';
import { getNotificationSettings, saveNotificationSettings } from '../../api';

const GAP = 16;

// ✅ FIX - Backend ke 13 field - Pehle ye sirf AsyncStorage me the, dusre phone pe wapas ON ho jate the
const DEFAULT_NOTI = {
  push: true, likes: true, comments: true, followers: true, mentions: true,
  messages: true, reposts: true, profileViews: true, liveEvents: true,
  email: false, emailLikes: false, emailDigest: true, quietHours: false,
};

export default function Notifications({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmall = width < 360;

  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const PURPLE = theme.accent || theme.C?.purple || '#7C3AED';
  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    card2: isDark ? '#1A1A26' : '#FFFFFF',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111',
    title: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
  };
  const styles = makeStyles(isDark, PURPLE);

  const me = getProfile() || {};
  const myHandle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();

  const [N, setN] = useState({ ...DEFAULT_NOTI, ...getNotiSettings() });
  const [view, setView] = useState('main'); // main | email
  const [loading, setLoading] = useState(true);
  const savingRef = useRef(false);

  useEffect(() => {
    const u2 = subscribeNoti((next) => setN(prev => ({ ...prev, ...(next || {}) })));
    (async () => {
      // ✅ Pehle Local dikhao - Screen khaali na lage
      if (myHandle) {
        try {
          const res = await getNotificationSettings(myHandle);
          const d = res?.settings || res?.notiSettings || res?.notifications || res || {};
          if (d && typeof d === 'object' && res?.success !== false) {
            const merged = {
              push: d.push !== undefined ? !!d.push : DEFAULT_NOTI.push,
              likes: d.likes !== undefined ? !!d.likes : DEFAULT_NOTI.likes,
              comments: d.comments !== undefined ? !!d.comments : DEFAULT_NOTI.comments,
              followers: d.followers !== undefined ? !!d.followers : DEFAULT_NOTI.followers,
              mentions: d.mentions !== undefined ? !!d.mentions : DEFAULT_NOTI.mentions,
              messages: d.messages !== undefined ? !!d.messages : DEFAULT_NOTI.messages,
              reposts: d.reposts !== undefined ? !!d.reposts : DEFAULT_NOTI.reposts,
              profileViews: d.profileViews !== undefined ? !!d.profileViews : DEFAULT_NOTI.profileViews,
              liveEvents: d.liveEvents !== undefined ? !!d.liveEvents : DEFAULT_NOTI.liveEvents,
              email: d.email !== undefined ? !!d.email : DEFAULT_NOTI.email,
              emailLikes: d.emailLikes !== undefined ? !!d.emailLikes : DEFAULT_NOTI.emailLikes,
              emailDigest: d.emailDigest !== undefined ? !!d.emailDigest : DEFAULT_NOTI.emailDigest,
              quietHours: d.quietHours !== undefined ? !!d.quietHours : DEFAULT_NOTI.quietHours,
            };
            setN(merged);
            updateNoti(merged); // Local cache bhi update - taaki baaki screen ko turant mile
          }
        } catch {}
      }
      setLoading(false);
    })();
    return () => { u2(); };
  }, [myHandle]);

  // ✅ FIX - Ek hi jagah se change hoga - Local + Backend dono me save hoga
  const change = async (patch) => {
    const next = { ...N, ...patch };
    setN(next);
    updateNoti(patch); // Local - turant UI ke liye
    if (myHandle && !savingRef.current) {
      savingRef.current = true;
      try { await saveNotificationSettings(myHandle, next); } catch {}
      setTimeout(() => { savingRef.current = false; }, 300);
    }
  };

  const Header = ({ title, onBack }) => (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} hitSlop={12} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
      <Text style={[styles.headerTitle, { color: C.text }]}>{title}</Text>
      <View style={styles.backBtn} />
    </View>
  );

  const ToggleRow = ({ icon, title, sub, value, onChange, last, disabled }) => (
    <View style={[styles.row, !last && { borderBottomWidth: 0.5, borderBottomColor: C.border }, disabled && { opacity: 0.4 }]}>
      <View style={[styles.iconBox, { backgroundColor: C.border }]}><Ionicons name={icon} size={19} color={C.text} /></View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: C.text }]}>{title}</Text>
        {sub ? <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      <Switch value={value} disabled={disabled} onValueChange={onChange} trackColor={{ false: '#D1D1D6', true: PURPLE }} thumbColor="#fff" />
    </View>
  );

  // ---------- EMAIL VIEW ----------
  if (view === 'email') return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Email Notifications" onBack={() => setView('main')} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: GAP }}>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <ToggleRow icon="mail-outline" title="Email Notifications" sub="Sab email band / chalu" value={N.email} onChange={(v) => change({ email: v })} />
          <ToggleRow icon="heart-outline" title="Likes on Email" sub="Koi like kare toh email aaye" value={N.emailLikes} onChange={(v) => change({ emailLikes: v })} disabled={!N.email} />
          <ToggleRow icon="newspaper-outline" title="Weekly Digest" sub="Hafte ka summary email pe" value={N.emailDigest} onChange={(v) => change({ emailDigest: v })} last disabled={!N.email} />
        </View>
        <Text style={{ color: C.sub, fontSize: 12, textAlign: 'center' }}>Email OFF hai toh neeche wale bhi kaam nahi karenge</Text>
      </ScrollView>
    </SafeAreaView>
  );

  // ---------- MAIN VIEW ----------
  const testNoti = () => {
    if (!N.push) { Alert.alert('Live Test', 'Push Notifications OFF hai - Koi notification nahi aayega.'); return; }
    const checks = [
      { on: N.likes, label: 'Likes' },
      { on: N.comments, label: 'Comments' },
      { on: N.messages, label: 'Messages' },
      { on: N.liveEvents, label: 'Live & Events' },
    ];
    const willShow = checks.filter(c => c.on).map(c => c.label).join(', ') || 'Kuch nahi';
    Alert.alert('Live Test', `Abhi ye notification aayenge:\n\n${willShow}\n\nJo OFF hai wo list me nahi aayega.`);
  };

  if (loading) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={PURPLE} />
      <Text style={{ color: C.sub, marginTop: 10 }}>Settings load ho rahi hai...</Text>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Notifications" onBack={() => navigation.goBack()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: isSmall ? 12 : 16, paddingBottom: 24, gap: GAP }}>
        <View style={{ gap: 10, marginTop: 6 }}>
          <Text style={[styles.section, { color: C.text }]}>Push Notifications</Text>
          <View style={[styles.card, { backgroundColor: C.card }]}>
            <ToggleRow icon="notifications-outline" title="Push Notifications" sub={N.push ? 'Sab notification chalu hai' : 'Master OFF hai - Sab band hai'} value={N.push} onChange={(v) => change({ push: v })} last />
          </View>
          {!N.push ? <Text style={{ color: '#FF3B30', fontSize: 12, marginLeft: 4 }}>Master OFF hai, neeche wale sab band hai</Text> : null}
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[styles.section, { color: C.text }]}>What You Receive</Text>
          <View style={[styles.card, { backgroundColor: C.card }]}>
            <ToggleRow icon="heart-outline" title="Likes" sub="Koi teri post like kare" value={N.likes} onChange={(v) => change({ likes: v })} disabled={!N.push} />
            <ToggleRow icon="chatbubble-outline" title="Comments" sub="Koi comment kare" value={N.comments} onChange={(v) => change({ comments: v })} disabled={!N.push} />
            <ToggleRow icon="person-add-outline" title="New Followers" sub="Koi follow kare" value={N.followers} onChange={(v) => change({ followers: v })} disabled={!N.push} />
            <ToggleRow icon="at-outline" title="Mentions" sub="Koi tag / mention kare" value={N.mentions} onChange={(v) => change({ mentions: v })} disabled={!N.push} />
            <ToggleRow icon="mail-outline" title="Messages" sub="Koi DM kare" value={N.messages} onChange={(v) => change({ messages: v })} disabled={!N.push} />
            <ToggleRow icon="repeat-outline" title="Reposts" sub="Koi repost kare" value={N.reposts} onChange={(v) => change({ reposts: v })} disabled={!N.push} />
            <ToggleRow icon="eye-outline" title="Profile Views" sub="Koi profile dekhe" value={N.profileViews} onChange={(v) => change({ profileViews: v })} disabled={!N.push} />
            <ToggleRow icon="radio-outline" title="Live & Events" sub="Live, event, trending" value={N.liveEvents} onChange={(v) => change({ liveEvents: v })} last disabled={!N.push} />
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[styles.section, { color: C.text }]}>More</Text>
          <View style={[styles.card, { backgroundColor: C.card }]}>
            <TouchableOpacity onPress={() => setView('email')} style={[styles.row, { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
              <View style={[styles.iconBox, { backgroundColor: C.border }]}><Ionicons name="mail-outline" size={19} color={C.text} /></View>
              <Text style={[styles.rowTitle, { color: C.text }]}>Email Notifications</Text>
              <Text style={{ color: C.sub, fontSize: 12 }}>{N.email ? 'On' : 'Off'}</Text>
              <Ionicons name="chevron-forward" size={18} color="#888" />
            </TouchableOpacity>
            <ToggleRow icon="moon-outline" title="Quiet Hours" sub="Raat 10 - Subah 7, koi notification nahi" value={N.quietHours} onChange={(v) => change({ quietHours: v })} last />
          </View>
        </View>

        <TouchableOpacity onPress={testNoti} style={[styles.testBtn, { backgroundColor: PURPLE }]}>
          <Ionicons name="flask-outline" size={18} color="#fff" />
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Live Test Karo - Kaunsa Aayega?</Text>
        </TouchableOpacity>
        <Text style={{ color: C.sub, fontSize: 11, textAlign: 'center' }}>OFF kiya hua notification, Notifications list me dikhega hi nahi</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE) => {
  const DS = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
  };
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: DS.bg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center', color: DS.text },
    section: { fontSize: 17, fontWeight: '600', marginLeft: 4, color: DS.text },
    card: { borderRadius: 18, paddingHorizontal: 14, overflow: 'hidden', paddingVertical: 4 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
    iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    rowTitle: { fontSize: 15, fontWeight: '600', flex: 1, color: DS.text },
    testBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 14 },
  });
};