import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Appearance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { getProfile } from '../../ProfileStore';
import { getAppearanceSettings, saveAppearanceSettings } from '../../api';

const ACCENTS_30 = [
  { name: 'Nexo Purple', value: '#7C3AED' },
  { name: 'Royal Blue', value: '#2563EB' },
  { name: 'Sky Blue', value: '#0EA5E9' },
  { name: 'Cyan', value: '#06B6D4' },
  { name: 'Teal', value: '#14B8A6' },
  { name: 'Emerald', value: '#10B981' },
  { name: 'Green', value: '#22C55E' },
  { name: 'Lime', value: '#84CC16' },
  { name: 'Yellow', value: '#EAB308' },
  { name: 'Amber', value: '#F59E0B' },
  { name: 'Orange', value: '#F97316' },
  { name: 'Deep Orange', value: '#EA580C' },
  { name: 'Red', value: '#EF4444' },
  { name: 'Rose', value: '#F43F5E' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Magenta', value: '#B026A0' },
  { name: 'Fuchsia', value: '#D946EF' },
  { name: 'Violet', value: '#8B5CF6' },
  { name: 'Indigo', value: '#6366F1' },
  { name: 'Navy', value: '#1E3A8A' },
  { name: 'Slate', value: '#475569' },
  { name: 'Black', value: '#111111' },
  { name: 'Brown', value: '#92400E' },
  { name: 'Olive', value: '#4D7C0F' },
  { name: 'Forest', value: '#14532D' },
  { name: 'Ocean Deep', value: '#0E7490' },
  { name: 'Gold', value: '#CA8A04' },
  { name: 'Crimson', value: '#BE123C' },
  { name: 'Purple Dream', value: '#9333EA' },
  { name: 'Mint', value: '#059669' },
];
const CHAT_BGS = ['Default', 'Midnight', 'Ocean', 'Sunset', 'Forest', 'Purple Dream'];
const FONT_SIZES = ['Small', 'Medium', 'Large', 'Extra Large'];

export default function AppearanceSettings({ navigation }) {
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const setIsDark = theme.setIsDark || theme.setDarkMode || (() => {});
  const accent = theme.accent || theme.C?.purple || '#7C3AED';
  const setAccentGlobal = theme.setAccent || theme.setThemeAccent || null;

  const me = getProfile() || {};
  const myHandle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();

  const [mode, setMode] = useState(isDark ? 'Dark' : 'Light');
  const [font, setFont] = useState('Medium');
  const [chatBg, setChatBgState] = useState('Default');
  const [loaded, setLoaded] = useState(false);

  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
  };
  const styles = makeStyles(isDark, accent);

  // ✅ FIX - Hybrid - Pehle Local, phir Backend - Backend OFF ho to bhi Theme gayab nahi lagega
  useEffect(() => {
    (async () => {
      try {
        const m = await AsyncStorage.getItem('nexo_appearance_mode');
        const f = await AsyncStorage.getItem('nexo_font_size');
        const cb = await AsyncStorage.getItem('nexo_chat_bg');
        const ac = await AsyncStorage.getItem('nexo_accent');
        if (m) { setMode(m); applyMode(m); }
        if (f) setFont(f);
        if (cb) setChatBgState(cb);
        if (ac && setAccentGlobal) setAccentGlobal(ac);
      } catch {}
      if (myHandle) {
        try {
          const res = await getAppearanceSettings(myHandle);
          const d = res?.settings || res?.appearance || res || {};
          if (d && typeof d === 'object' && res?.success !== false && Object.keys(d).length > 0) {
            if (d.mode) { setMode(d.mode); applyMode(d.mode); try { await AsyncStorage.setItem('nexo_appearance_mode', String(d.mode)); } catch {} }
            if (d.font) { setFont(d.font); try { await AsyncStorage.setItem('nexo_font_size', String(d.font)); } catch {} }
            if (d.chatBg) { setChatBgState(d.chatBg); try { await AsyncStorage.setItem('nexo_chat_bg', String(d.chatBg)); } catch {} }
            if (d.accent && setAccentGlobal) { setAccentGlobal(d.accent); try { await AsyncStorage.setItem('nexo_accent', String(d.accent)); } catch {} }
          }
        } catch {}
      }
      setLoaded(true);
    })();
  }, [myHandle]);

  const applyMode = (m) => {
    if (m === 'Light') setIsDark(false);
    else if (m === 'Dark') setIsDark(true);
    else if (m === 'System') setIsDark(Appearance.getColorScheme() === 'dark');
  };

  // ✅ FIX - Local + Backend dono me save - Dusre phone me bhi same Theme milega
  const saveAll = async (obj) => {
    if (obj.mode) { try { await AsyncStorage.setItem('nexo_appearance_mode', String(obj.mode)); } catch {} }
    if (obj.font) { try { await AsyncStorage.setItem('nexo_font_size', String(obj.font)); } catch {} }
    if (obj.chatBg) { try { await AsyncStorage.setItem('nexo_chat_bg', String(obj.chatBg)); } catch {} }
    if (obj.accent) { try { await AsyncStorage.setItem('nexo_accent', String(obj.accent)); } catch {} }
    if (!myHandle) return;
    try {
      const cur = { mode, font, chatBg, accent, ...obj };
      await saveAppearanceSettings(myHandle, cur);
    } catch {}
  };

  const pickAccent = async (c) => {
    if (setAccentGlobal) setAccentGlobal(c);
    saveAll({ accent: c });
  };
  const pickMode = async (m) => {
    setMode(m);
    applyMode(m);
    saveAll({ mode: m });
  };
  const pickFont = async (f) => {
    setFont(f);
    saveAll({ font: f });
    Alert.alert('Font Size', `${f} select ho gaya. Ye abhi Preview me dikhega.`);
  };
  const pickChat = async (b) => {
    setChatBgState(b);
    // ✅ FIX - Pehle wala bug - Sirf wallpaper save karne se ChatSettings ki baaki setting delete ho jati thi - Ab merge karke save hoga
    try {
      const old = await AsyncStorage.getItem('nexo_chat_settings');
      const oldObj = old ? JSON.parse(old) : {};
      await AsyncStorage.setItem('nexo_chat_settings', JSON.stringify({ ...oldObj, wallpaper: b }));
    } catch {}
    saveAll({ chatBg: b });
  };

  const chatBgColor = chatBg === 'Midnight' ? '#0F172A' : chatBg === 'Ocean' ? '#0EA5E9' : chatBg === 'Sunset' ? '#F97316' : chatBg === 'Forest' ? '#14532D' : chatBg === 'Purple Dream' ? '#7C3AED' : C.card;
  const previewFontSize = font === 'Small' ? 12 : font === 'Large' ? 16 : font === 'Extra Large' ? 18 : 14;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Appearance</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        <View style={[styles.previewCard, { backgroundColor: C.card, borderColor: accent }]}>
          <View style={styles.previewHead}>
            <Ionicons name="sparkles" size={13} color={C.sub} />
            <Text style={[styles.previewLabel, { color: C.sub }]}>LIVE PREVIEW  •  {mode}  •  {font}</Text>
          </View>
          <View style={[styles.previewChat, { backgroundColor: chatBgColor }]}>
            <View style={[styles.bubble, { backgroundColor: accent, alignSelf: 'flex-end' }]}><Text style={[styles.bubbleText, { fontSize: previewFontSize }]}>Bhai Nexo ka colour badal gaya!</Text></View>
            <View style={[styles.bubble, { backgroundColor: isDark ? '#2C2C2E' : '#E5E7EB', alignSelf: 'flex-start' }]}><Text style={[styles.bubbleText, { color: C.text, fontSize: previewFontSize }]}>Haan bhai, paisa wasul lag raha hai!</Text></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <View style={[styles.previewBtn, { backgroundColor: accent }]}><Text style={styles.previewBtnText}>Follow</Text></View>
            <View style={[styles.previewBtn, { backgroundColor: C.border }]}><Text style={[styles.previewBtnText, { color: C.text }]}>Message</Text></View>
          </View>
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>THEME</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          {[
            { label: 'Light', icon: 'sunny-outline', val: 'Light' },
            { label: 'Dark', icon: 'moon-outline', val: 'Dark' },
            { label: 'System default', icon: 'phone-portrait-outline', val: 'System' },
          ].map((it, i, arr) => (
            <TouchableOpacity key={it.val} onPress={() => pickMode(it.val)} style={[styles.row, i !== arr.length - 1 && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
              <Ionicons name={it.icon} size={20} color={C.text} />
              <Text style={[styles.rowTitle, { color: C.text }]}>{it.label}</Text>
              {mode === it.val && <View style={[styles.check, { backgroundColor: accent }]}><Ionicons name="checkmark" size={14} color="#fff" /></View>}
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>ACCENT COLOR - PURE APP KA COLOUR  •  30 COLOURS</Text>
        <View style={[styles.card, { backgroundColor: C.card, padding: 16 }]}>
          <Text style={[styles.accentName, { color: C.text }]}>{ACCENTS_30.find(a => a.value === accent)?.name || 'Custom'} • {accent}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
            {ACCENTS_30.map(a => (
              <TouchableOpacity key={a.value} onPress={() => pickAccent(a.value)} style={[styles.colorDot, { backgroundColor: a.value, borderWidth: accent === a.value ? 3 : 0, borderColor: isDark ? '#fff' : '#111', shadowColor: a.value, shadowOpacity: 0.5, shadowRadius: 8, elevation: 4 }]}>
                {accent === a.value && <Ionicons name="checkmark" size={18} color="#fff" />}
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.hint, { color: C.sub }]}>Ye colour pura app me lagega - Button, Tick, Profile, Chat sab jagah! 30 me se koi bhi chuno.</Text>
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>CHAT BACKGROUND</Text>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          {CHAT_BGS.map(bg => {
            const col = bg === 'Midnight' ? '#0F172A' : bg === 'Ocean' ? '#0EA5E9' : bg === 'Sunset' ? '#F97316' : bg === 'Forest' ? '#14532D' : bg === 'Purple Dream' ? '#7C3AED' : '#E5E7EB';
            return (
              <TouchableOpacity key={bg} onPress={() => pickChat(bg)} style={[styles.chatBox, { backgroundColor: col, borderWidth: chatBg === bg ? 3 : 0, borderColor: accent }]}>
                <Text style={[styles.chatBoxText, { color: bg === 'Default' ? '#000' : '#fff' }]}>{bg[0]}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={[styles.hint, { color: C.sub, marginTop: 6 }]}>Selected: {chatBg} • Ye ChatSettings se bhi sync hoga</Text>

        <Text style={[styles.secTitle, { color: C.sub }]}>FONT SIZE</Text>
        <View style={[styles.card, { backgroundColor: C.card, padding: 14 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[styles.fontA, { color: C.text, fontSize: 14 }]}>A</Text>
            <Text style={[styles.fontMid, { color: C.text }]}>{font}</Text>
            <Text style={[styles.fontA, { color: C.text, fontSize: 26 }]}>A</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            {FONT_SIZES.map(f => (
              <TouchableOpacity key={f} onPress={() => pickFont(f)} style={[styles.fontBtn, { backgroundColor: font === f ? accent : C.border, flex: 1, minWidth: 70 }]}><Text style={[styles.fontBtnText, { color: font === f ? '#fff' : C.text }]}>{f}</Text></TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.bottomCard, { backgroundColor: C.card, borderColor: accent }]}>
          <Ionicons name="shield-checkmark" size={26} color={accent} />
          <Text style={[styles.bottomText, { color: C.text }]}>Customize the look and feel of Nexo your way. Har change turant pure app me dikhega.</Text>
        </View>
        <View style={styles.noteRow}>
          <Ionicons name="globe-outline" size={13} color="#888" />
          <Text style={styles.note}>Nexo • Made in India for the World • Paisa Wasul App</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, accent) => {
  const DS = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E' };
  return StyleSheet.create({
    safe: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center', color: DS.text },
    secTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginTop: 20, marginBottom: 8, marginLeft: 6, color: DS.sub },
    card: { borderRadius: 20, paddingHorizontal: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
    rowTitle: { fontSize: 15, fontWeight: '600', flex: 1, color: DS.text },
    check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    previewCard: { borderRadius: 24, padding: 16, borderWidth: 1.5, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 4 },
    previewHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    previewLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1, color: DS.sub },
    previewChat: { borderRadius: 16, padding: 12, marginTop: 10, gap: 8, minHeight: 90 },
    bubble: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, maxWidth: '85%' },
    bubbleText: { color: '#fff', fontSize: 13, fontWeight: '600' },
    previewBtn: { flex: 1, padding: 10, borderRadius: 12, alignItems: 'center' },
    previewBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
    accentName: { fontSize: 14, fontWeight: '700', color: DS.text },
    colorDot: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    hint: { fontSize: 12, lineHeight: 16, marginTop: 10, color: DS.sub },
    chatBox: { width: 56, height: 72, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    chatBoxText: { fontSize: 18, fontWeight: '800' },
    fontA: { fontWeight: '800', color: DS.text },
    fontMid: { fontSize: 15, fontWeight: '700', color: DS.text },
    fontBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
    fontBtnText: { fontSize: 12, fontWeight: '700' },
    bottomCard: { flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 20 },
    bottomText: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '500', color: DS.text },
    noteRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 12 },
    note: { color: '#888', fontSize: 11, textAlign: 'center' },
  });
};