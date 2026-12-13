import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../LanguageStore';
import { getProfile } from '../../ProfileStore';
import { getContentPrefs, saveContentPrefs } from '../../api';

const TEXT = {
  en: { title: 'Content Preferences', subtitle: 'Your Feed, Your Rules', heroTitle: 'Your Feed Score', heroSub: 'Jitna choose karoge, utna mast feed banega', topics: 'Your Interests', topicsSub: 'Chuno, feed waisa hi banega', sensitive: 'Sensitive Content', feed: 'Feed Control', langTitle: 'Content Language', video: 'Video & Data', reset: 'Reset My Feed', save: 'Save Preferences', saved: 'Saved!', search: 'Search topic...' },
  hi: { title: 'Content Preferences', subtitle: 'Tera Feed, Teri Marzi', heroTitle: 'Tera Feed Score', heroSub: 'Jitna chunega, utna mast feed banega', topics: 'Tere Interests', topicsSub: 'Chun, feed waisa hi banega', sensitive: 'Sensitive Content', feed: 'Feed Control', langTitle: 'Content Ki Language', video: 'Video & Data', reset: 'Mera Feed Reset Karo', save: 'Save Karo', saved: 'Save Ho Gaya!', search: 'Topic dhoondo...' },
  hinglish: { title: 'Content Preferences', subtitle: 'Tera Feed, Teri Marzi', heroTitle: 'Tera Feed Score', heroSub: 'Jitna choose karoge, utna mast feed banega', topics: 'Tere Interests', topicsSub: 'Chuno, feed waisa hi banega', sensitive: 'Sensitive Content', feed: 'Feed Control', langTitle: 'Content Language', video: 'Video & Data', reset: 'Reset My Feed', save: 'Save Preferences', saved: 'Saved!', search: 'Search topic...' },
};

const ALL_TOPICS = [
  { id: 'cricket', name: 'Cricket', icon: 'trophy', color: '#22C55E' },
  { id: 'movies', name: 'Movies', icon: 'film', color: '#EF4444' },
  { id: 'music', name: 'Music', icon: 'musical-notes', color: '#EC4899' },
  { id: 'comedy', name: 'Comedy', icon: 'happy', color: '#F59E0B' },
  { id: 'gaming', name: 'Gaming', icon: 'game-controller', color: '#8B5CF6' },
  { id: 'tech', name: 'Tech', icon: 'laptop', color: '#0EA5E9' },
  { id: 'study', name: 'Study', icon: 'book', color: '#10B981' },
  { id: 'bhakti', name: 'Bhakti', icon: 'sparkles', color: '#F97316' },
  { id: 'fitness', name: 'Fitness', icon: 'barbell', color: '#84CC16' },
  { id: 'fashion', name: 'Fashion', icon: 'shirt', color: '#D946EF' },
  { id: 'food', name: 'Food', icon: 'pizza', color: '#F43F5E' },
  { id: 'travel', name: 'Travel', icon: 'airplane', color: '#06B6D4' },
  { id: 'news', name: 'News', icon: 'newspaper', color: '#64748B' },
  { id: 'sports', name: 'Sports', icon: 'football', color: '#16A34A' },
  { id: 'love', name: 'Love Shayari', icon: 'heart', color: '#FF3B30' },
  { id: 'business', name: 'Business', icon: 'briefcase', color: '#EAB308' },
];

const CONTENT_LANGS = [
  { code: 'all', label: 'Sab Kuch', icon: 'globe' },
  { code: 'hindi', label: 'Hindi', icon: 'language' },
  { code: 'english', label: 'English', icon: 'language' },
  { code: 'hinglish', label: 'Hinglish', icon: 'chatbubbles' },
  { code: 'marathi', label: 'Marathi', icon: 'location' },
];

const PREFS_KEY = 'nexo_content_prefs';
const DEFAULT_PREFS = { selectedTopics: ['cricket', 'movies', 'music', 'comedy'], sensitive: 'less', feedMode: 'all', contentLang: 'all', autoplay: true, dataSaver: false, hideLikes: false, showPolitical: false, showSuggested: true };

export default function ContentPreferences({ navigation }) {
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#7C3AED';
  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    card2: isDark ? '#1C1C1E' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
  };
  const styles = makeStyles(isDark, ACCENT, C);
  const { lang } = useLanguage();
  const t = TEXT[lang] || TEXT.en;

  const me = getProfile() || {};
  const myHandle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();

  const [search, setSearch] = useState('');
  const [selectedTopics, setSelectedTopics] = useState(DEFAULT_PREFS.selectedTopics);
  const [sensitive, setSensitive] = useState('less');
  const [feedMode, setFeedMode] = useState('all');
  const [contentLang, setContentLang] = useState('all');
  const [autoplay, setAutoplay] = useState(true);
  const [dataSaver, setDataSaver] = useState(false);
  const [hideLikes, setHideLikes] = useState(false);
  const [showPolitical, setShowPolitical] = useState(false);
  const [showSuggested, setShowSuggested] = useState(true);
  const [showReset, setShowReset] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const dataRef = useRef({ ...DEFAULT_PREFS });

  const applyPrefs = (d) => {
    if (!d || typeof d !== 'object') return;
    dataRef.current = { ...dataRef.current, ...d };
    if (Array.isArray(d.selectedTopics)) setSelectedTopics(d.selectedTopics);
    if (d.sensitive) setSensitive(d.sensitive);
    if (d.feedMode) setFeedMode(d.feedMode);
    if (d.contentLang) setContentLang(d.contentLang);
    if (d.autoplay !== undefined) setAutoplay(!!d.autoplay);
    if (d.dataSaver !== undefined) setDataSaver(!!d.dataSaver);
    if (d.hideLikes !== undefined) setHideLikes(!!d.hideLikes);
    if (d.showPolitical !== undefined) setShowPolitical(!!d.showPolitical);
    if (d.showSuggested !== undefined) setShowSuggested(!!d.showSuggested);
  };

  // ✅ FIX - Hybrid - Pehle Local, phir Backend - Backend OFF ho to bhi Feed gayab nahi lagega
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem(PREFS_KEY);
        if (s) applyPrefs(JSON.parse(s));
      } catch {}
      if (myHandle) {
        try {
          const res = await getContentPrefs(myHandle);
          const d = res?.prefs || res?.settings || res?.contentPrefs || res || {};
          if (d && typeof d === 'object' && res?.success !== false && Object.keys(d).length > 0 && (d.selectedTopics || d.contentLang || d.feedMode)) {
            applyPrefs(d);
            try { await AsyncStorage.setItem(PREFS_KEY, JSON.stringify({ ...dataRef.current, ...d })); } catch {}
          }
        } catch {}
      }
      setLoaded(true);
    })();
  }, [myHandle]);

  const save = async (obj) => {
    dataRef.current = { ...dataRef.current, ...obj };
    try { await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(dataRef.current)); } catch {}
    // ✅ FIX - Local + Backend dono me save - Dusre phone me bhi same Feed milega
    if (myHandle) { try { await saveContentPrefs(myHandle, dataRef.current); } catch {} }
  };
  const toggle = (setter, key, v) => { setter(v); save({ [key]: v }); };

  const filteredTopics = ALL_TOPICS.filter(tp => tp.name.toLowerCase().includes(search.toLowerCase()));

  const toggleTopic = (id) => {
    const next = selectedTopics.includes(id) ? selectedTopics.filter(x => x !== id) : [...selectedTopics, id];
    setSelectedTopics(next); save({ selectedTopics: next });
  };

  const score = Math.min(100, 20 + selectedTopics.length * 6 + (contentLang !== 'all' ? 10 : 0) + (autoplay ? 5 : 0));
  const scoreLabel = score >= 85 ? 'INFINITY FEED' : score >= 60 ? 'Mast Feed' : score >= 35 ? 'Thik Hai' : 'Boring Feed';

  const doSave = () => {
    save({});
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 2000);
  };

  const doReset = async () => {
    const def = { selectedTopics: [], sensitive: 'less', feedMode: 'all', contentLang: 'all', autoplay: true, dataSaver: false, hideLikes: false, showPolitical: false, showSuggested: true };
    dataRef.current = def;
    setSelectedTopics([]); setSensitive('less'); setFeedMode('all'); setContentLang('all'); setAutoplay(true); setDataSaver(false); setHideLikes(false); setShowPolitical(false); setShowSuggested(true);
    try { await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(def)); } catch {}
    if (myHandle) { try { await saveContentPrefs(myHandle, def); } catch {} }
    setShowReset(false);
    Alert.alert('Feed Reset Ho Gaya!', 'Ab naya Infinity feed banega tere liye!');
  };

  const Pill = ({ active, onPress, children, icon }) => (
    <TouchableOpacity onPress={onPress} style={[styles.pill, { backgroundColor: active ? ACCENT : C.card2, borderColor: active ? ACCENT : C.border }]}>
      {icon ? <Ionicons name={icon} size={14} color={active ? '#fff' : C.text} /> : null}
      <Text style={[styles.pillText, { color: active ? '#fff' : C.text }]}>{children}</Text>
    </TouchableOpacity>
  );

  const ToggleRow = ({ icon, title, sub, value, onChange, bg }) => (
    <View style={[styles.toggleRow, { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: bg }]}><Ionicons name={icon} size={18} color="#fff" /></View>
      <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{title}</Text>{sub ? <Text style={[styles.rowSub, { color: C.sub }]}>{sub}</Text> : null}</View>
      <Switch value={value} onValueChange={onChange} trackColor={{ false: '#D1D1D6', true: ACCENT }} thumbColor="#fff" />
    </View>
  );

  if (!loaded) return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={ACCENT} size="large" /></SafeAreaView>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={[styles.headerTitle, { color: C.text }]}>{t.title}</Text>
          <Text style={[styles.headerSub, { color: C.sub }]}>{t.subtitle}</Text>
        </View>
        <View style={styles.backBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 110 }}>
        <View style={[styles.hero, { backgroundColor: '#000' }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View><Text style={styles.heroLabel}>{t.heroTitle}</Text><Text style={styles.heroScore}>{score}%</Text><Text style={styles.heroScoreLabel}>{scoreLabel}</Text></View>
            <View style={[styles.circle, { borderColor: ACCENT }]}><Ionicons name="infinite" size={30} color={ACCENT} /><Text style={[styles.circleText, { color: ACCENT }]}>{selectedTopics.length} Topics</Text></View>
          </View>
          <Text style={styles.heroSub}>{t.heroSub}</Text>
          <View style={styles.barBg}><View style={[styles.barFill, { width: `${score}%`, backgroundColor: ACCENT }]} /></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}><Ionicons name="bulb" size={14} color="#F59E0B" /><Text style={styles.heroHint}>Tip: 8+ topics chunega toh Feed Infinity ban jayega!</Text></View>
        </View>

        <Text style={[styles.sectionTitle, { color: C.text }]}>{t.topics}</Text>
        <Text style={[styles.sectionSub, { color: C.sub }]}>{t.topicsSub} • {selectedTopics.length} chune hai</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <View style={[styles.searchBox, { backgroundColor: C.card2 }]}>
            <Ionicons name="search" size={18} color="#888" /><TextInput value={search} onChangeText={setSearch} placeholder={t.search} placeholderTextColor="#888" style={[styles.searchInput, { color: C.text }]} />
            {search ? <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color="#888" /></TouchableOpacity> : null}
          </View>
          <View style={styles.topicGrid}>
            {filteredTopics.map(tp => {
              const active = selectedTopics.includes(tp.id);
              return (
                <TouchableOpacity key={tp.id} onPress={() => toggleTopic(tp.id)} style={[styles.topicChip, { backgroundColor: active ? tp.color : C.card2, borderColor: active ? tp.color : C.border }]}>
                  <Ionicons name={tp.icon} size={18} color={active ? '#fff' : tp.color} /><Text style={[styles.topicText, { color: active ? '#fff' : C.text }]}>{tp.name}</Text>
                  {active ? <Ionicons name="checkmark-circle" size={16} color="#fff" /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
          {filteredTopics.length === 0 ? <Text style={{ color: C.sub, textAlign: 'center', padding: 10 }}>Koi topic nahi mila</Text> : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <TouchableOpacity onPress={() => { const all = ALL_TOPICS.map(x => x.id); setSelectedTopics(all); save({ selectedTopics: all }); }} style={[styles.miniBtn, { backgroundColor: ACCENT }]}><Text style={styles.miniBtnText}>Sab Chuno</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => { setSelectedTopics([]); save({ selectedTopics: [] }); }} style={[styles.miniBtn, { backgroundColor: C.card2 }]}><Text style={[styles.miniBtnText, { color: C.text }]}>Sab Hatao</Text></TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: C.text }]}>{t.sensitive}</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Text style={[styles.cardLabel, { color: C.sub }]}>Sensitive / 18+ / Ladai wala content kitna dikhana hai?</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <Pill active={sensitive === 'less'} onPress={() => { setSensitive('less'); save({ sensitive: 'less' }); }} icon="eye-off">Kam Dikhao</Pill>
            <Pill active={sensitive === 'normal'} onPress={() => { setSensitive('normal'); save({ sensitive: 'normal' }); }} icon="eye">Normal</Pill>
            <Pill active={sensitive === 'more'} onPress={() => { setSensitive('more'); save({ sensitive: 'more' }); }} icon="eye">Zyada</Pill>
          </View>
          <Text style={[styles.cardHint, { color: C.sub }]}>{sensitive === 'less' ? 'Safe Mode On hai - family ke saath bhi dekh sakta hai!' : sensitive === 'normal' ? 'Normal Mode - thoda-thoda sab dikhega' : 'Tu bada hai bhai, sab dikhega - apni zimmedari pe!'}</Text>
          <ToggleRow icon="alert-circle" title="Political Content" sub="News, neta, election wala content" value={showPolitical} onChange={(v) => toggle(setShowPolitical, 'showPolitical', v)} bg="#64748B" />
          <View style={[styles.toggleRow, { borderBottomWidth: 0 }]}><View style={[styles.iconBox, { backgroundColor: '#EC4899' }]}><Ionicons name="eye-off" size={18} color="#fff" /></View><View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>Likes Chhupao</Text><Text style={[styles.rowSub, { color: C.sub }]}>Kisi ko likes count nahi dikhega</Text></View><Switch value={hideLikes} onValueChange={(v) => toggle(setHideLikes, 'hideLikes', v)} trackColor={{ false: '#D1D1D6', true: ACCENT }} thumbColor="#fff" /></View>
        </View>

        <Text style={[styles.sectionTitle, { color: C.text }]}>{t.feed}</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Text style={[styles.cardLabel, { color: C.sub }]}>Home me kya dikhe?</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <Pill active={feedMode === 'all'} onPress={() => { setFeedMode('all'); save({ feedMode: 'all' }); }} icon="globe">Sab Kuch</Pill>
            <Pill active={feedMode === 'following'} onPress={() => { setFeedMode('following'); save({ feedMode: 'following' }); }} icon="people">Sirf Following</Pill>
          </View>
          <ToggleRow icon="sparkles" title="Suggested Posts" sub="Naye log, naye content - explore karo" value={showSuggested} onChange={(v) => toggle(setShowSuggested, 'showSuggested', v)} bg="#F59E0B" />
        </View>

        <Text style={[styles.sectionTitle, { color: C.text }]}>{t.langTitle}</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Text style={[styles.cardLabel, { color: C.sub }]}>Feed me kis language ka content zyada dikhe?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {CONTENT_LANGS.map(l => (
              <TouchableOpacity key={l.code} onPress={() => { setContentLang(l.code); save({ contentLang: l.code }); }} style={[styles.langChip, { backgroundColor: contentLang === l.code ? ACCENT : C.card2, borderColor: contentLang === l.code ? ACCENT : C.border }]}>
                <Ionicons name={l.icon} size={16} color={contentLang === l.code ? '#fff' : C.text} /><Text style={[styles.langText, { color: contentLang === l.code ? '#fff' : C.text }]}>{l.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: C.text }]}>{t.video}</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <ToggleRow icon="play-circle" title="Autoplay Videos" sub="Feed scroll karte hi video chalega" value={autoplay} onChange={(v) => toggle(setAutoplay, 'autoplay', v)} bg="#0EA5E9" />
          <ToggleRow icon="cellular" title="Data Saver" sub="Kam data me chalega, quality thodi kam" value={dataSaver} onChange={(v) => toggle(setDataSaver, 'dataSaver', v)} bg="#10B981" />
        </View>

        <TouchableOpacity onPress={() => setShowReset(true)} style={[styles.resetBtn, { backgroundColor: C.card, borderColor: '#FF3B30' }]}>
          <Ionicons name="refresh" size={20} color="#FF3B30" /><Text style={styles.resetText}>{t.reset}</Text>
        </TouchableOpacity>
        <Text style={{ color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 8 }}>Reset karne se tera feed phir se naya ban jayega, jaise naya phone liya ho!</Text>
      </ScrollView>

      <View style={[styles.saveBar, { backgroundColor: C.card, borderTopColor: C.border }]}>
        <View><Text style={[styles.saveTitle, { color: C.text }]}>{selectedTopics.length} Topics • {contentLang === 'all' ? 'Sab Language' : contentLang}</Text><Text style={[styles.saveSub, { color: C.sub }]}>Feed ab Infinity ban jayega!</Text></View>
        <TouchableOpacity onPress={doSave} style={[styles.saveBtn, { backgroundColor: ACCENT }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={styles.saveBtnText}>{t.save}</Text><Ionicons name="checkmark" size={16} color="#fff" /></View></TouchableOpacity>
      </View>

      {showSavedToast ? <View style={[styles.toast, { backgroundColor: '#000' }]}><Ionicons name="checkmark-circle" size={20} color="#22C55E" /><Text style={styles.toastText}>{t.saved} Feed ab mast banega!</Text></View> : null}

      <Modal visible={showReset} transparent animationType="fade" onRequestClose={() => setShowReset(false)}>
        <View style={styles.overlay}>
          <View style={[styles.alertBox, { backgroundColor: C.card }]}>
            <Ionicons name="refresh" size={40} color="#FF3B30" style={{ alignSelf: 'center' }} />
            <Text style={[styles.alertTitle, { color: C.text }]}>Feed Reset Karu?</Text>
            <Text style={[styles.alertSub, { color: C.sub }]}>Sab topics, language, setting reset ho jayega. Wapas se naya feed banega.</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity onPress={() => setShowReset(false)} style={[styles.alertBtn, { backgroundColor: C.card2 }]}><Text style={[styles.alertBtnText, { color: C.text }]}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity onPress={doReset} style={[styles.alertBtn, { backgroundColor: '#FF3B30' }]}><Text style={styles.alertBtnText}>Reset Karo</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, ACCENT, C) => StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', color: C.text },
  headerSub: { fontSize: 11, marginTop: 1, color: C.sub },
  hero: { borderRadius: 24, padding: 18, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  heroLabel: { color: '#aaa', fontSize: 12, fontWeight: '700' },
  heroScore: { color: '#fff', fontSize: 36, fontWeight: '900', marginTop: 2 },
  heroScoreLabel: { color: '#22C55E', fontSize: 13, fontWeight: '800', marginTop: 2 },
  heroSub: { color: '#aaa', fontSize: 12, marginTop: 12, lineHeight: 16 },
  heroHint: { color: '#F59E0B', fontSize: 11, fontWeight: '600' },
  circle: { width: 84, height: 84, borderRadius: 42, borderWidth: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111' },
  circleText: { fontSize: 10, fontWeight: '800', marginTop: 2 },
  barBg: { height: 8, backgroundColor: '#222', borderRadius: 4, marginTop: 12, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginTop: 20, marginBottom: 4, color: C.text },
  sectionSub: { fontSize: 12, marginBottom: 8, color: C.sub },
  card: { borderRadius: 20, padding: 14, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardLabel: { fontSize: 12, lineHeight: 16, color: C.sub },
  cardHint: { fontSize: 11, marginTop: 10, lineHeight: 15, fontStyle: 'italic', color: C.sub },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 14, color: C.text },
  topicGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  topicChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  topicText: { fontSize: 13, fontWeight: '600' },
  miniBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  miniBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  pillText: { fontSize: 12, fontWeight: '700' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '600', color: C.text },
  rowSub: { fontSize: 11, marginTop: 2, color: C.sub },
  langChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  langText: { fontSize: 12, fontWeight: '600' },
  resetBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: 14, borderWidth: 1, marginTop: 20 },
  resetText: { color: '#FF3B30', fontSize: 14, fontWeight: '700' },
  saveBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 0.5 },
  saveTitle: { fontSize: 13, fontWeight: '700', color: C.text },
  saveSub: { fontSize: 11, marginTop: 2, color: C.sub },
  saveBtn: { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 20 },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  toast: { position: 'absolute', bottom: 90, alignSelf: 'center', flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, alignItems: 'center' },
  toastText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  alertBox: { width: '100%', borderRadius: 22, padding: 20, alignItems: 'center' },
  alertTitle: { fontSize: 18, fontWeight: '800', marginTop: 10, textAlign: 'center', color: C.text },
  alertSub: { fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 17, color: C.sub },
  alertBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  alertBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});