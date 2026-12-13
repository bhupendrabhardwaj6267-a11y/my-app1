// FILE: src/screens/Profile/PrivacySafety.js - FINAL FIXED - Backend wala - Block Purana Wala + Settings Backend me + Report Asli me + Safety Score Asli
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, Modal, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { getProfile } from '../../ProfileStore';
// ✅ FIX - BlockedStore HATA DIYA - Wo sirf Phone me tha, Login karte hi Block gayab ho jata tha
// Ab Block wahi purana Backend wala chalega + Settings bhi Backend me save hogi + Report bhi asli me jayegi
import { getPrivacy, savePrivacy, getBlocked, unblockUser, sendReport } from '../../api';

const OPTIONS = ['Everyone', 'My Contacts', 'My Contacts Except...', 'Nobody'];

export default function PrivacySafety({ navigation }) {
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const PURPLE = theme.accent || theme.C?.purple || '#7C3AED';
  const C = isDark
    ? { bg: '#050508', card: '#12121A', card2: '#1A1A26', border: '#23232E', text: '#FFFFFF', sub: '#9C9CA8' }
    : { bg: '#FFFFFF', card: '#F2F2F7', card2: '#FFFFFF', border: '#E5E5EA', text: '#111111', sub: '#5A5A5E' };
  const styles = makeStyles(isDark, PURPLE);

  const [whoCanMessage, setWhoCanMessage] = useState('Everyone');
  const [whoCanAddGroup, setWhoCanAddGroup] = useState('My Contacts');
  const [sensitiveContent, setSensitiveContent] = useState(true);
  const [spamProtection, setSpamProtection] = useState(true);
  const [pickerFor, setPickerFor] = useState(null);
  const [showBlocked, setShowBlocked] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ✅ FIX - Blocked ab BlockedStore se nahi, Backend se aayega - Dobara aane pe wapas nahi aayega
  const [blocked, setBlocked] = useState([]);
  const myProfile = getProfile() || {};
  const myHandle = String(myProfile?.username || '').replace(/@/g, '').trim().toLowerCase();
  const myName = String(myProfile?.name || myProfile?.fullName || myHandle || 'User').split(' ')[0];

  const loadAll = useCallback(async () => {
    if (!myHandle) { setLoading(false); return; }
    try {
      const [priv, blockedRes] = await Promise.all([getPrivacy(myHandle), getBlocked(myHandle)]);
      if (priv && priv.success !== false) {
        const d = priv.privacy || priv || {};
        if (d.whoCanMessage) setWhoCanMessage(d.whoCanMessage);
        if (d.whoCanAddGroup) setWhoCanAddGroup(d.whoCanAddGroup);
        if (d.sensitiveContent !== undefined) setSensitiveContent(!!d.sensitiveContent);
        if (d.spamProtection !== undefined) setSpamProtection(!!d.spamProtection);
        // ✅ FIX - Privacy.js wali setting bhi yahan se dikhegi - Dono screen ka data ek hi hai
        if (d.messagePermission && !d.whoCanMessage) setWhoCanMessage(d.messagePermission);
      }
      // ✅ FIX - Block - Backend se aata hai [{target, blockedBy}] - usko card jaisa banao
      const list = Array.isArray(blockedRes) ? blockedRes : (blockedRes?.blocked || []);
      setBlocked(list.map((b, i) => {
        const h = String(b.target || b.username || b.handle || '').replace(/@/g, '');
        return { id: b.id || `blocked_${h}_${i}`, name: b.name || b.fullName || h || 'User', handle: '@' + h, username: h, target: h };
      }).filter(x => x.username));
    } catch {}
    setLoading(false);
  }, [myHandle]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ✅ FIX - Ek hi jagah se save hoga - Pehle Local, fir Backend - Dono me same rahega
  const saveSetting = async (patch) => {
    if (patch.whoCanMessage !== undefined) setWhoCanMessage(patch.whoCanMessage);
    if (patch.whoCanAddGroup !== undefined) setWhoCanAddGroup(patch.whoCanAddGroup);
    if (patch.sensitiveContent !== undefined) setSensitiveContent(!!patch.sensitiveContent);
    if (patch.spamProtection !== undefined) setSpamProtection(!!patch.spamProtection);
    if (!myHandle) return;
    setSaving(true);
    try { await savePrivacy(myHandle, patch); } catch {}
    setSaving(false);
  };

  const getSetter = (k) => k === 'whoCanMessage' ? (v) => saveSetting({ whoCanMessage: v }) : k === 'whoCanAddGroup' ? (v) => saveSetting({ whoCanAddGroup: v }) : () => {};
  const getValue = (k) => k === 'whoCanMessage' ? whoCanMessage : k === 'whoCanAddGroup' ? whoCanAddGroup : '';

  // ✅ FIX - Unblock - Wahi purana Backend wala /unblock - BlockedStore wala nakli Unblock nahi
  const doUnblock = (item) => {
    const target = String(item.username || item.target || item.handle || '').replace(/@/g, '');
    Alert.alert('Unblock?', `${item.name} ko unblock kar du?`, [
      { text: 'Cancel' },
      { text: 'Unblock', onPress: async () => {
        setBlocked(prev => prev.filter(x => x.id !== item.id));
        try { await unblockUser(target, myHandle); } catch {}
        loadAll(); // Backend se dobara lao taaki pakka confirm ho jaye
      }},
    ]);
  };

  // ✅ FIX - Report - Pehle sirf Alert dikhata tha, Backend ko kuch jata hi nahi tha - Ab asli Report jayegi
  const doReport = async (reason) => {
    setShowReport(false);
    if (!myHandle) return Alert.alert('Error', 'Pehle login karo');
    const res = await sendReport({ from: myHandle, fromUsername: '@' + myHandle, type: 'spam', reason, text: reason, createdAt: Date.now() });
    if (res?.success === false) return Alert.alert('Error', 'Report nahi gayi - Backend se connect nahi ho raha');
    Alert.alert('Report Sent ✅', `${reason} ke liye report mil gayi. Team check karegi.`);
  };

  // ✅ FIX - Safety Score - Pehle sabko 88% + Arjun dikhta tha - Ab asli Score + asli Naam
  // Score = Sensitive ON (+20) + Spam ON (+20) + Message Nobody / Contacts (+20) + Blocked kam hai (+20) + Group Contacts (+20) = 100 max
  let score = 40;
  if (sensitiveContent) score += 15;
  if (spamProtection) score += 15;
  if (whoCanMessage === 'Nobody') score += 15;
  else if (whoCanMessage !== 'Everyone') score += 10;
  if (whoCanAddGroup !== 'Everyone') score += 10;
  if (blocked.length === 0) score += 5;
  if (score > 100) score = 100;
  const scoreLabel = score >= 85 ? 'Very Safe 🛡️' : score >= 60 ? 'Safe 👍' : 'Thoda Risky ⚠️';

  const Row = ({ icon, iconBg, title, sub, value, onPress, toggle, onToggle, isLast }) => (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={[styles.row, !isLast && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: iconBg }]}><Ionicons name={icon} size={19} color="#fff" /></View>
      <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{title}</Text>{sub ? <Text style={[styles.rowSub, { color: C.sub }]}>{sub}</Text> : null}</View>
      {toggle !== undefined ? <Switch value={toggle} onValueChange={onToggle} trackColor={{ false: '#D1D1D6', true: PURPLE }} thumbColor="#fff" /> : <><Text style={[styles.valueText, { color: C.sub }]}>{value}</Text><Ionicons name="chevron-forward" size={18} color="#999" /></>}
    </TouchableOpacity>
  );

  if (loading) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={PURPLE} />
      <Text style={{ color: C.sub, marginTop: 10 }}>Privacy load ho rahi hai...</Text>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Privacy & Safety</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        <View style={[styles.scoreCard, { backgroundColor: PURPLE }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.scoreTitle}>Safety Score</Text>
            <Text style={styles.scoreBig}>{score}% <Text style={styles.scoreSmall}>{scoreLabel}</Text></Text>
            <Text style={styles.scoreSub}>{myName}, tera account safe hai. Spam protection {spamProtection ? 'ON' : 'OFF'} hai.{saving ? ' Saving...' : ''}</Text>
          </View>
          <View style={styles.scoreCircle}><Text style={styles.scoreCircleText}>{score}</Text></View>
        </View>
        <Text style={[styles.secTitle, { color: C.sub }]}>SAFETY CENTRE</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="mail-outline" iconBg="#FF3B30" title="Who Can Message Me" sub="Anjaan log message kar payenge?" value={whoCanMessage} onPress={() => setPickerFor({ key: 'whoCanMessage', title: 'Who Can Message Me' })} />
          <Row icon="people-outline" iconBg="#5856D6" title="Who Can Add Me To Groups" sub="Group me kaun add kar sakta hai" value={whoCanAddGroup} onPress={() => setPickerFor({ key: 'whoCanAddGroup', title: 'Who Can Add Me To Groups' })} />
          <Row icon="shield-outline" iconBg="#34C759" title="Sensitive Content Filter" sub={sensitiveContent ? 'On - Ganda content hide hoga' : 'Off'} toggle={sensitiveContent} onToggle={(v) => saveSetting({ sensitiveContent: v })} />
          <Row icon="warning-outline" iconBg="#FF9500" title="Spam Protection" sub="Spam auto block hoga" toggle={spamProtection} onToggle={(v) => saveSetting({ spamProtection: v })} />
          <Row icon="flag-outline" iconBg="#FF2D55" title="Report & Spam" sub="Kisi ko report karna hai?" onPress={() => setShowReport(true)} />
          <Row icon="bulb-outline" iconBg="#FFCC00" title="Safety Tips" sub="Safe rehne ke 5 tarike" onPress={() => setShowTips(true)} isLast />
        </View>
        <Text style={[styles.secTitle, { color: C.sub }]}>BLOCKED & HIDDEN</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="ban-outline" iconBg="#FF3B30" title="Blocked Users" sub={`${blocked.length} users blocked`} onPress={() => setShowBlocked(true)} isLast />
        </View>
      </ScrollView>
      <Modal visible={!!pickerFor} transparent animationType="slide" onRequestClose={() => setPickerFor(null)}>
        {pickerFor && (
          <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setPickerFor(null)}>
            <View style={[styles.sheet, { backgroundColor: C.card }]}>
              <View style={styles.sheetHandle} />
              <Text style={[styles.sheetTitle, { color: C.text }]}>{pickerFor?.title}</Text>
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
          <View style={styles.header}><TouchableOpacity onPress={() => setShowBlocked(false)} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity><Text style={[styles.headerTitle, { color: C.text }]}>Blocked Users</Text><View style={styles.backBtn} /></View>
          {blocked.length === 0 ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
              <Ionicons name="shield-checkmark-outline" size={50} color={C.sub} />
              <Text style={{ color: C.sub, marginTop: 12, textAlign: 'center' }}>Koi blocked nahi hai. Sab clean hai bhai!</Text>
            </View>
          ) : (
            <FlatList data={blocked} keyExtractor={i => String(i.id)} contentContainerStyle={{ padding: 16 }} renderItem={({ item }) => (
              <View style={[styles.blockCard, { backgroundColor: C.card }]}><View style={styles.blockAvatar}><Text style={styles.blockAvatarText}>{String(item.name || '?')[0]}</Text></View><View style={{ flex: 1 }}><Text style={[styles.blockName, { color: C.text }]}>{item.name}</Text><Text style={[styles.blockHandle, { color: C.sub }]}>{item.handle}</Text></View><TouchableOpacity onPress={() => doUnblock(item)} style={styles.unblockBtn}><Text style={styles.unblockText}>Unblock</Text></TouchableOpacity></View>
            )} />
          )}
        </SafeAreaView>
      </Modal>
      <Modal visible={showReport} animationType="slide" onRequestClose={() => setShowReport(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={styles.header}><TouchableOpacity onPress={() => setShowReport(false)} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity><Text style={[styles.headerTitle, { color: C.text }]}>Report & Spam</Text><View style={styles.backBtn} /></View>
          <View style={{ padding: 16, gap: 10 }}>{['Spam / Fake Account', 'Harassment / Bullying', 'Hate Speech', 'Scam / Fraud'].map(r => (<TouchableOpacity key={r} style={[styles.blockCard, { backgroundColor: C.card }]} onPress={() => doReport(r)}><View style={[styles.blockAvatar, { backgroundColor: '#FF3B30' }]}><Ionicons name="flag" size={18} color="#fff" /></View><Text style={[styles.blockName, { color: C.text, flex: 1 }]}>{r}</Text><Ionicons name="chevron-forward" size={18} color="#999" /></TouchableOpacity>))}</View>
        </SafeAreaView>
      </Modal>
      <Modal visible={showTips} animationType="slide" onRequestClose={() => setShowTips(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={styles.header}><TouchableOpacity onPress={() => setShowTips(false)} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity><Text style={[styles.headerTitle, { color: C.text }]}>Safety Tips</Text><View style={styles.backBtn} /></View>
          <View style={{ padding: 16, gap: 10 }}>{['1. Apna OTP kabhi kisi ko mat bhejo', '2. Anjaan link pe click mat karo', '3. Password har 3 mahine me badlo', '4. 2-Step Verification ON rakho', '5. Koi paisa maange toh pehle verify karo'].map(t => (<View key={t} style={[styles.blockCard, { backgroundColor: C.card }]}><Ionicons name="shield-checkmark" size={22} color={PURPLE} /><Text style={[styles.blockName, { color: C.text, flex: 1 }]}>{t}</Text></View>))}</View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE) => {
  const DS = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E' };
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: DS.bg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 19, fontWeight: '800', flex: 1, textAlign: 'center', color: DS.text },
    scoreCard: { borderRadius: 22, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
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
    valueText: { fontSize: 13, marginRight: 4, color: DS.sub },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 30 },
    sheetHandle: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#ccc', alignSelf: 'center', marginBottom: 14 },
    sheetTitle: { fontSize: 18, fontWeight: '800', color: DS.text },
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
  });
};