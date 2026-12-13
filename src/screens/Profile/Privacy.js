import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, TextInput, Alert, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getTheme, subscribeTheme, getColors } from '../../ThemeStore';
import { getPrivacy, updatePrivacy, subscribePrivacy } from '../../PrivacyStore';
import { getProfile } from '../../ProfileStore';
// ✅ FIX - Privacy - Pehle sab kuch sirf PrivacyStore me tha, Login karte hi sab reset ho jata tha
// Ab Backend me save hoga - Block wala jo pehle se index.js me hai wahi use hoga, naya nahi banaya
import { getPrivacy as getPrivacyBackend, savePrivacy as savePrivacyBackend, getBlocked as getBlockedBackend, unblockUser as unblockUserBackend, downloadMyData, deleteAccount } from '../../api';

const PURPLE = '#7C3AED';
const GAP = 16; // ✅ 15-20 ka gap, sab jagah yahi chalega

export default function Privacy({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmall = width < 360;
  const [isDark, setIsDark] = useState(getTheme());
  const [P, setP] = useState(getPrivacy());
  const [view, setView] = useState('main');
  const [newWord, setNewWord] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const C = getColors(isDark);

  const getHandle = useCallback(() => String(getProfile()?.username || '').replace(/@/g, '').trim().toLowerCase(), []);

  // ✅ FIX - Pehle Backend se Privacy lao, fir Local me daalo - nahi to dusre phone me sab Public dikhega
  const loadFromBackend = useCallback(async () => {
    const handle = getHandle();
    if (!handle) { setLoading(false); return; }
    try {
      const [priv, blockedRes] = await Promise.all([
        getPrivacyBackend(handle),
        getBlockedBackend(handle),
      ]);
      // ✅ FIX - Hidden Words + Muted + Private sab Backend se aayega
      const patch = {};
      if (priv && priv.success !== false) {
        const d = priv.privacy || priv || {};
        if (d.isPrivate !== undefined) patch.isPrivate = !!d.isPrivate;
        if (d.muted !== undefined) patch.muted = Array.isArray(d.muted) ? d.muted : [];
        if (d.hiddenWords !== undefined) patch.hiddenWords = Array.isArray(d.hiddenWords) ? d.hiddenWords : [];
        if (d.commentSetting) patch.commentSetting = d.commentSetting;
        if (d.messagePermission) patch.messagePermission = d.messagePermission;
        if (d.whoCanTag) patch.whoCanTag = d.whoCanTag;
        if (d.showActivity !== undefined) patch.showActivity = !!d.showActivity;
      }
      // ✅ FIX - Block - Wahi purana Backend wala Block - PrivacyStore wala nakli Block nahi
      // Backend se blocked aata hai [{target, blockedBy}] - usko person card jaisa banao
      if (Array.isArray(blockedRes)) {
        patch.blocked = blockedRes.map((b, i) => {
          const h = String(b.target || b.username || b.handle || '').replace(/@/g, '');
          return { id: b.id || `blocked_${h}_${i}`, name: b.name || b.fullName || h || 'User', handle: '@' + h, username: h };
        }).filter(x => x.username);
      } else if (blockedRes?.blocked && Array.isArray(blockedRes.blocked)) {
        patch.blocked = blockedRes.blocked.map((b, i) => {
          const h = String(b.target || b.username || b.handle || '').replace(/@/g, '');
          return { id: b.id || `blocked_${h}_${i}`, name: b.name || b.fullName || h || 'User', handle: '@' + h, username: h };
        }).filter(x => x.username);
      }
      if (Object.keys(patch).length > 0) updatePrivacy(patch);
    } catch {}
    setLoading(false);
  }, [getHandle]);

  useEffect(() => {
    const u1 = subscribeTheme(setIsDark);
    const u2 = subscribePrivacy(setP);
    loadFromBackend();
    return () => { u1(); u2(); };
  }, [loadFromBackend]);

  // ✅ FIX - Ek hi jagah se save hoga - Pehle Local, fir Backend - Dono me same rahega
  const savePrivacy = async (patch) => {
    updatePrivacy(patch);
    const handle = getHandle();
    if (!handle) return;
    setSaving(true);
    try {
      // ✅ FIX - Blocked / Block yahan se save nahi hoga - Block ka alag Backend hai, wahi chalega
      const { blocked, ...rest } = patch;
      if (Object.keys(rest).length > 0) await savePrivacyBackend(handle, rest);
    } catch {}
    setSaving(false);
  };

  // ✅ FIX - Unblock - Wahi purana Backend wala /unblock - PrivacyStore wala nakli Unblock nahi
  const doUnblock = async (b) => {
    const handle = getHandle();
    const target = String(b.username || b.handle || '').replace(/@/g, '');
    if (!handle || !target) return;
    Alert.alert('Unblock?', `@${target} ko unblock kar du?`, [
      { text: 'Cancel' },
      { text: 'Unblock', onPress: async () => {
        // Pehle Local se hatao taaki turant gayab lage
        updatePrivacy({ blocked: P.blocked.filter(x => x.id !== b.id) });
        try { await unblockUserBackend(target, handle); } catch {}
        // Backend se dobara lao taaki pakka confirm ho jaye
        loadFromBackend();
      } },
    ]);
  };

  // ✅ FIX - Hidden Words - Pehle sirf Local me tha, ab Backend me bhi jayega + duplicate nahi aayega
  const addHiddenWord = async () => {
    const w = newWord.trim().toLowerCase();
    if (!w) return;
    if (P.hiddenWords.includes(w)) { Alert.alert('Pehle se hai', `"${w}" pehle se hidden hai`); setNewWord(''); return; }
    const list = [...(P.hiddenWords || []), w];
    setNewWord('');
    await savePrivacy({ hiddenWords: list });
  };
  const removeHiddenWord = async (w) => {
    await savePrivacy({ hiddenWords: (P.hiddenWords || []).filter(x => x !== w) });
  };

  const Row = ({ icon, title, right, onPress, toggle, toggleValue, last }) => (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={[styles.row, !last && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: C.border }]}><Ionicons name={icon} size={19} color={C.text} /></View>
      <Text style={[styles.rowTitle, { color: C.text }]}>{title}</Text>
      {right ? <Text style={{ color: C.sub, fontSize: 13, marginRight: 4 }}>{right}</Text> : null}
      {toggle ? <Switch value={toggleValue} onValueChange={onPress} trackColor={{ false: '#D1D1D6', true: PURPLE }} thumbColor="#fff" /> : <Ionicons name="chevron-forward" size={18} color="#888" />}
    </TouchableOpacity>
  );

  const Header = ({ title, onBack }) => (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} hitSlop={12} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
      <Text style={[styles.headerTitle, { color: C.text }]}>{title}</Text>
      <View style={styles.backBtn} />
    </View>
  );

  // ✅ Avatar - Naam ka pehla letter
  const Avatar = ({ name }) => (
    <View style={[styles.avatar, { backgroundColor: PURPLE }]}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{name ? name.charAt(0).toUpperCase() : '?'}</Text>
    </View>
  );

  if (loading) return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }]}>
      <ActivityIndicator size="large" color={PURPLE} />
      <Text style={{ color: C.sub, marginTop: 10 }}>Privacy load ho rahi hai...</Text>
    </SafeAreaView>
  );

  // ---------- BLOCKED - FIXED - Wahi purana Backend Block ----------
  if (view === 'blocked') return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <Header title="Blocked Accounts" onBack={() => setView('main')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: GAP, paddingBottom: 24 }}>
        {P.blocked.length === 0 ? <Text style={{ color: C.sub, textAlign: 'center', marginTop: 40 }}>Koi blocked nahi hai</Text> : null}
        {(P.blocked || []).map(b => (
          <View key={b.id} style={[styles.personCard, { backgroundColor: C.card }]}>
            <Avatar name={b.name} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{b.name}</Text>
              <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{b.handle}</Text>
            </View>
            <TouchableOpacity onPress={() => doUnblock(b)} style={[styles.unblockBtn, { backgroundColor: PURPLE }]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Unblock</Text></TouchableOpacity>
          </View>
        ))}
        <Text style={{ color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 4 }}>Unblock karte hi wo tujhe phir se dekh payega - Real Time</Text>
      </ScrollView>
    </SafeAreaView>
  );

  // ---------- MUTED - FIXED - Ab Backend me save hoga ----------
  if (view === 'muted') return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <Header title="Muted Accounts" onBack={() => setView('main')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: GAP, paddingBottom: 24 }}>
        {(P.muted || []).map(m => (
          <View key={m.id} style={[styles.personCard, { backgroundColor: C.card }]}>
            <Avatar name={m.name} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{m.name}</Text>
              <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{m.handle} • Muted</Text>
            </View>
            <TouchableOpacity onPress={() => savePrivacy({ muted: P.muted.filter(x => x.id !== m.id) })} style={[styles.unblockBtn, { backgroundColor: PURPLE }]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Unmute</Text></TouchableOpacity>
          </View>
        ))}
        {(P.muted || []).length === 0 ? <Text style={{ color: C.sub, textAlign: 'center', marginTop: 40 }}>Koi muted nahi hai</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );

  // ---------- HIDDEN WORDS - FIXED - Ab Backend me save hoga + Duplicate nahi aayega ----------
  if (view === 'hidden') return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <Header title="Hidden Words" onBack={() => setView('main')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: GAP, paddingBottom: 24 }}>
        <View style={[styles.card, { backgroundColor: C.card, flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 12 }]}>
          <TextInput value={newWord} onChangeText={setNewWord} placeholder="Naya word likho..." placeholderTextColor={C.sub} style={{ flex: 1, color: C.text, fontSize: 15 }} autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={addHiddenWord} />
          <TouchableOpacity onPress={addHiddenWord} style={{ backgroundColor: PURPLE, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 }}><Text style={{ color: '#fff', fontWeight: '700' }}>Add</Text></TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {(P.hiddenWords || []).map(w => (
            <TouchableOpacity key={w} onPress={() => removeHiddenWord(w)} style={{ backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <Text style={{ color: C.text, fontWeight: '600' }}>{w}</Text><Text style={{ color: '#FF3B30', fontWeight: '800', fontSize: 16 }}>×</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={{ color: C.sub, fontSize: 12, textAlign: 'center' }}>In words wale comment auto-hide honge. Tap karke delete karo.{saving ? ' Saving...' : ''}</Text>
      </ScrollView>
    </SafeAreaView>
  );

  // ---------- COMMENT / MESSAGE / TAG - FIXED - Ab Backend me save hoga ----------
  if (view === 'comment' || view === 'message' || view === 'tag') {
    const options = ['Everyone', 'Followers', 'Nobody'];
    const key = view === 'comment' ? 'commentSetting' : view === 'message' ? 'messagePermission' : 'whoCanTag';
    const title = view === 'comment' ? 'Comment Settings' : view === 'message' ? 'Message Permissions' : 'Who can tag you';
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
        <Header title={title} onBack={() => setView('main')} />
        <View style={{ padding: 16, gap: GAP }}>
          <View style={[styles.card, { backgroundColor: C.card }]}>
            {options.map((o, i) => (
              <TouchableOpacity key={o} onPress={async () => { await savePrivacy({ [key]: o }); setView('main'); }} style={[styles.row, i !== options.length - 1 && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
                <Text style={{ color: C.text, fontWeight: '600', flex: 1 }}>{o}</Text>
                {P[key] === o ? <Ionicons name="checkmark-circle" size={22} color={PURPLE} /> : null}
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ color: C.sub, fontSize: 12, textAlign: 'center' }}>Select karte hi main page pe value update ho jayegi</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ---------- DATA - FIXED - Pehle sirf Alert tha, ab asli Download / Delete ----------
  if (view === 'data') return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <Header title="Data & History" onBack={() => setView('main')} />
      <View style={{ padding: 16 }}>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="time-outline" title="Search History Clear Karo" onPress={() => Alert.alert('Cleared', 'Search history clear ho gayi')} />
          <Row icon="download-outline" title="Apna Data Download Karo" onPress={async () => {
            const handle = getHandle();
            const res = await downloadMyData(handle);
            if (res?.success === false) return Alert.alert('Error', res.message || 'Data nahi mila');
            const c = res.data?.counts || res.counts || {};
            Alert.alert('Data Ready ✅', `${c.posts || 0} Posts • ${c.comments || 0} Comments • ${c.chats || 0} Chats`);
          }} />
          <Row icon="trash-outline" title="Account Delete Karo" onPress={() => Alert.alert('Delete Account?', 'Ye permanent hoga', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => {
            const handle = getHandle();
            const res = await deleteAccount(handle, 'Privacy se delete');
            if (res?.success === false) return Alert.alert('Error', res.message || 'Delete nahi hua');
            Alert.alert('Deleted ✅', 'Account delete ho gaya');
          } }])} last />
        </View>
      </View>
    </SafeAreaView>
  );

  // ---------- MAIN VIEW - FIXED ----------
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <Header title="Privacy & Safety" onBack={() => navigation.goBack()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: isSmall ? 12 : 16, paddingBottom: 24, gap: GAP }}>
        <View style={{ gap: 10, marginTop: 6 }}>
          <Text style={[styles.section, { color: C.text }]}>Account Privacy</Text>
          <View style={[styles.card, { backgroundColor: C.card }]}>
            <View style={[styles.row, { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
              <View style={[styles.iconBox, { backgroundColor: C.border }]}><Ionicons name="lock-closed-outline" size={19} color={C.text} /></View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: C.text }]}>Privacy Account</Text>
                <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>Only approved followers can see your content and interact you.</Text>
              </View>
              <Switch value={P.isPrivate} onValueChange={(v) => savePrivacy({ isPrivate: v })} trackColor={{ false: '#D1D1D6', true: PURPLE }} thumbColor="#fff" />
            </View>
            <Row icon="ban-outline" title="Blocked Accounts" right={String((P.blocked || []).length)} onPress={() => setView('blocked')} />
            <Row icon="volume-mute-outline" title="Muted Accounts" right={String((P.muted || []).length)} onPress={() => setView('muted')} />
            <Row icon="eye-off-outline" title="Hidden Words" right={String((P.hiddenWords || []).length)} onPress={() => setView('hidden')} last />
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[styles.section, { color: C.text }]}>Safety</Text>
          <View style={[styles.card, { backgroundColor: C.card }]}>
            <Row icon="chatbubble-outline" title="Comment Settings" right={P.commentSetting} onPress={() => setView('comment')} />
            <Row icon="mail-outline" title="Message Permissions" right={P.messagePermission} onPress={() => setView('message')} />
            <Row icon="pricetag-outline" title="Who can tag you" right={P.whoCanTag} onPress={() => setView('tag')} />
            <Row icon="radio-outline" title="Show Activity Status" toggle toggleValue={P.showActivity} onPress={() => savePrivacy({ showActivity: !P.showActivity })} />
            <Row icon="time-outline" title="Data & History" onPress={() => setView('data')} last />
          </View>
        </View>

        <Text style={{ color: C.sub, fontSize: 11, textAlign: 'center' }}>{P.isPrivate ? 'Account Private hai • Sirf approved followers dekh sakte hai' : 'Account Public hai • Sab dekh sakte hai'}{saving ? ' • Saving...' : ''}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center' },
  section: { fontSize: 17, fontWeight: '600', marginLeft: 4 },
  card: { borderRadius: 18, paddingHorizontal: 14, overflow: 'hidden', paddingVertical: 4 },
  // ✅ NAYA - Blocked / Muted ke liye alag card, chipkega nahi
  personCard: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '600', flex: 1 },
  unblockBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20 },
});