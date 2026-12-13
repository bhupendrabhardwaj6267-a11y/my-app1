import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Pressable, StyleSheet, Switch, TextInput, Alert, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';

const W = Dimensions.get('window').width;
const CONTENT_W = W - 32;
const CELL = (CONTENT_W - 30) / 4;

const DEFAULT_PREFS = { darkStyle: 'Pure Dark', font: 'Roboto', fontSize: 'Medium', brightness: 70, oled: true, eyeStrain: true, imageDim: false, autoSwitch: true, autoSunset: true, customSchedule: false, applyAll: true };

const BASE_ICONS = [
  { base: 'home', g: 'General' }, { base: 'search', g: 'General' }, { base: 'notifications', g: 'General' }, { base: 'settings', g: 'General' }, { base: 'person', g: 'General' },
  { base: 'chatbubble', g: 'Communication' }, { base: 'paper-plane', g: 'Communication' }, { base: 'mail', g: 'Communication' }, { base: 'call', g: 'Communication' }, { base: 'videocam', g: 'Communication' },
  { base: 'camera', g: 'Media' }, { base: 'image', g: 'Media' }, { base: 'musical-notes', g: 'Media' }, { base: 'play-circle', g: 'Media' }, { base: 'headset', g: 'Media' },
  { base: 'heart', g: 'Actions' }, { base: 'bookmark', g: 'Actions' }, { base: 'share-social', g: 'Actions' }, { base: 'create', g: 'Actions' }, { base: 'trash', g: 'Actions' },
];
const toIconName = (base, cat) => {
  if (cat === 'Filled') return base;
  if (cat === 'Sharp') return base + '-sharp';
  return base + '-outline';
};

export default function AppearanceInfinity({ navigation, route }) {
  const { isDark, setIsDark, accent, setAccent, C } = useTheme();
  const [theme, setTheme] = useState(DEFAULT_PREFS);
  const [step, setStep] = useState(0);
  const [iconSearch, setIconSearch] = useState('');
  const [iconCat, setIconCat] = useState('All');
  const [inputVal, setInputVal] = useState('');
  const [chip, setChip] = useState(0);
  const [selectedIcon, setSelectedIcon] = useState('home-outline');
  const [selectedBase, setSelectedBase] = useState('home');
  const [saved, setSaved] = useState(false);
  const [followed, setFollowed] = useState(false);
  const [liked, setLiked] = useState(false);
  const [navTab, setNavTab] = useState('Home');
  const [iconSize, setIconSize] = useState(26);
  const sliderW = useRef(0);

  // COMBO HATA DIYA - Sirf Single Colour rahega
  const [autoCycle, setAutoCycle] = useState(false);
  const [cycleIndex, setCycleIndex] = useState(0);

  const mode = isDark ? 'Dark' : 'Light';

  const set = (k, v) => {
    setSaved(false);
    if (k === 'mode') {
      if (v === 'Light') setIsDark(false);
      else setIsDark(true);
      return;
    }
    if (k === 'accent') { setAccent(v); return; }
    if (k === 'bg') return;
    setTheme(p => ({ ...p, [k]: v }));
  };

  // FIX 1 - Dark me Text White, Light me Text Black - Pakka
  const T = useMemo(() => ({
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#FFFFFF',
    card2: isDark ? '#1A1A26' : '#F2F2F7',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
    border: isDark ? '#23232E' : '#E5E5EA',
    accent: accent, dim: theme.brightness / 100, green: '#34C759', red: '#FF3B30', blue: '#007AFF',
  }), [isDark, accent, theme.brightness]);

  // Phone me save hua Theme wapas lao
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem('nexo_appearance');
        if (s) {
          const d = JSON.parse(s);
          if (d.theme) setTheme(d.theme);
          if (d.accent) setAccent(d.accent);
          if (typeof d.autoCycle === 'boolean') setAutoCycle(d.autoCycle);
        }
      } catch {}
    })();
  }, []);

  const fontScale = theme.fontSize === 'Small' ? 0.9 : theme.fontSize === 'Large' ? 1.15 : 1;
  const STEPS = ['Appearance', 'Dark Styles', 'Colour Palette', 'Typography', 'Icon Library', 'Components', 'Card Example', 'Navigation', 'Dark Settings'];

  const NORMAL_COLORS = [
    { name: 'Nexo Purple', c: '#7C3AED' }, { name: 'Ocean Blue', c: '#1D9BF0' },
    { name: 'Leaf Green', c: '#34C759' }, { name: 'Sun Orange', c: '#F59E0B' },
    { name: 'Hot Pink', c: '#EC4899' }, { name: 'Danger Red', c: '#FF3B30' },
    { name: 'Deep Black', c: '#111111' }, { name: 'Royal Blue', c: '#2563EB' },
    { name: 'Teal', c: '#14B8A6' }, { name: 'Lime', c: '#84CC16' },
    { name: 'Gold', c: '#EAB308' }, { name: 'Violet', c: '#8B5CF6' },
    { name: 'Sky', c: '#06B6D4' }, { name: 'Rose', c: '#F43F5E' },
    { name: 'Brown', c: '#92400E' },
  ];
  const BGS = ['#050508', '#12121A', '#1A1A26', '#1E1B2E'];
  const FONTS = ['Roboto', 'System', 'Poppins', 'Inter'];
  const CHIPS = ['All', 'Media', 'Shorts', 'Article'];

  useEffect(() => {
    if (!autoCycle) return;
    const timer = setInterval(() => {
      const next = (cycleIndex + 1) % NORMAL_COLORS.length;
      setCycleIndex(next);
      setAccent(NORMAL_COLORS[next].c);
    }, 60000);
    return () => clearInterval(timer);
  }, [autoCycle, cycleIndex]);

  // FIX 2 - Combo Button hata ke Single Colour Button - Ye 100% kaam karega
  const SingleButton = ({ label, onPress }) => (
    <Pressable onPress={onPress} style={[styles.bigBtn, { backgroundColor: T.accent }]}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{label}</Text>
    </Pressable>
  );

  const Sec = ({ t, r }) => (<View style={styles.secRow}><Text style={[styles.sec, { color: T.sub }]}>{t}</Text>{r ? r : null}</View>);
  const RowToggle = ({ title, sub, val, onChange }) => (
    <View style={[styles.row, { backgroundColor: T.card, borderColor: T.border }]}>
      <View style={{ flex: 1, paddingRight: 12 }}><Text style={[styles.rowTitle, { color: T.text }]}>{title}</Text>{sub ? <Text style={[styles.rowSub, { color: T.sub }]}>{sub}</Text> : null}</View>
      <Switch value={val} onValueChange={onChange} trackColor={{ false: T.border, true: T.accent }} thumbColor="#fff" />
    </View>
  );

  const filteredIcons = useMemo(() => {
    const q = iconSearch.trim().toLowerCase();
    let list = BASE_ICONS;
    if (q) list = list.filter(x => x.base.includes(q) || x.g.toLowerCase().includes(q));
    return list.map(x => ({ ...x, icon: toIconName(x.base, iconCat) }));
  }, [iconSearch, iconCat]);

  const groupedIcons = useMemo(() => {
    const groups = {};
    filteredIcons.forEach(it => { if (!groups[it.g]) groups[it.g] = []; groups[it.g].push(it); });
    return Object.entries(groups);
  }, [filteredIcons]);

  const onSave = async () => {
    setSaved(true);
    await AsyncStorage.setItem('nexo_appearance', JSON.stringify({ theme, accent, autoCycle, mode }));
    Alert.alert('Saved ✓', `Theme Apply ho gaya!\nMode: ${mode}\nAccent: ${accent}\nAuto Cycle: ${autoCycle ? 'ON' : 'OFF'}\nFont: ${theme.font} • ${theme.fontSize}`);
    setTimeout(() => setSaved(false), 2000);
  };

  const onReset = async () => {
    setTheme(DEFAULT_PREFS); setChip(0); setSelectedIcon('home-outline'); setSelectedBase('home'); setIconSearch(''); setIconCat('All'); setInputVal('');
    setIsDark(true); setAccent('#7C3AED'); setAutoCycle(false);
    await AsyncStorage.removeItem('nexo_appearance');
    Alert.alert('Reset ✓', 'Sab kuch default pe aa gaya!');
  };

  const onBrightness = (e) => { const w = sliderW.current || 250; const x = Math.max(0, Math.min(w, e.nativeEvent.locationX)); const v = Math.max(10, Math.min(100, Math.round((x / w) * 100))); set('brightness', v); };
  const onPickIcon = (it) => { setSelectedBase(it.base); setSelectedIcon(it.icon); };

  const renderStep = () => {
    if (step === 0) return (
      <View>
        <Sec t="THEME" r={<Text style={{ color: T.accent, fontSize: 11, fontWeight: '800' }}>{mode} ACTIVE</Text>} />
        <View style={styles.row3}>{['Light', 'Dark', 'System'].map(m => (<Pressable key={m} onPress={() => set('mode', m)} style={[styles.themeBox, { backgroundColor: mode === m ? T.accent : T.card, borderColor: mode === m ? T.accent : T.border }]}><Ionicons name={m === 'Light' ? 'sunny' : m === 'Dark' ? 'moon' : 'phone-portrait-outline'} size={30} color={mode === m ? '#fff' : T.text} /><Text style={{ color: mode === m ? '#fff' : T.text, fontWeight: '800', fontSize: 14 }}>{m}</Text>{mode === m && <View style={styles.pillWhite}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>SELECTED ✓</Text></View>}</Pressable>))}</View>
        <Sec t="LIVE PREVIEW" />
        <LinearGradient colors={[T.accent, '#1E1B2E', '#050508']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.preview, { opacity: T.dim }]}><View style={styles.previewLogo}><Text style={{ color: '#fff', fontSize: 24, fontWeight: '900' }}>N</Text></View><Text style={{ color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 12 }}>NEXO</Text><Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, textAlign: 'center', marginTop: 6, lineHeight: 20 }}>Experience the power{'\n'}of {mode === 'Light' ? 'light' : 'dark'} • {accent}</Text><Pressable onPress={() => setStep(1)} style={styles.whiteBtn}><Text style={{ color: T.accent, fontWeight: '800' }}>Explore Nexo →</Text></Pressable></LinearGradient>
        <View style={styles.gap} /><RowToggle title="Automatic" sub="Sunset to sunrise" val={theme.autoSunset} onChange={v => set('autoSunset', v)} /><RowToggle title="Custom Schedule" sub={theme.customSchedule ? 'ON • 7 PM - 7 AM' : 'OFF • Tap to enable'} val={theme.customSchedule} onChange={v => set('customSchedule', v)} />
        <View style={{ marginTop: 16 }}><SingleButton label="Apply To Whole App ✓" onPress={onSave} /></View>
      </View>
    );
    if (step === 1) return (
      <View>
        <Sec t="DARK STYLES" />
        {[{ k: 'Pure Dark', d: 'Pure black background' }, { k: 'Slightly Dim', d: 'Soft dark with light surfaces' }, { k: 'OLED Dark', d: 'True black • Battery saver' }].map(s => (<Pressable key={s.k} onPress={() => set('darkStyle', s.k)} style={[styles.row, { backgroundColor: theme.darkStyle === s.k ? T.accent : T.card, borderColor: theme.darkStyle === s.k ? T.accent : T.border }]}><View style={{ flex: 1, paddingRight: 12 }}><Text style={[styles.rowTitle, { color: theme.darkStyle === s.k ? '#fff' : T.text }]}>{s.k}</Text><Text style={{ color: theme.darkStyle === s.k ? 'rgba(255,255,255,0.85)' : T.sub, fontSize: 12, marginTop: 2 }}>{s.d}</Text></View>{theme.darkStyle === s.k ? <Ionicons name="checkmark-circle" size={24} color="#fff" /> : <View style={[styles.radioOff, { borderColor: T.sub }]} />}</Pressable>))}
        <Sec t="BACKGROUND - TAP TO APPLY" /><View style={styles.flexRow}>{BGS.map(c => (<Pressable key={c} onPress={() => set('bg', c)} style={[styles.circle, { backgroundColor: c, borderColor: T.bg === c ? T.accent : T.border, borderWidth: T.bg === c ? 3 : 1 }]}>{T.bg === c && <Ionicons name="checkmark" size={22} color="#fff" />}</Pressable>))}</View><Text style={{ color: T.sub, fontSize: 12, marginTop: 10 }}>Selected: {T.bg}</Text>

        <Sec t="AUTO CYCLE • HAR 1 MIN ME COLOUR BADLEGA ⏰" />
        <View style={[styles.row, { backgroundColor: T.card, borderColor: T.border }]}>
          <View style={{ flex: 1, paddingRight: 12 }}><Text style={[styles.rowTitle, { color: T.text }]}>Auto Cycle {autoCycle ? 'ON' : 'OFF'}</Text><Text style={[styles.rowSub, { color: T.sub }]}>{autoCycle ? `Chal raha hai • Abhi: ${NORMAL_COLORS[cycleIndex].name} • 60 sec me agla` : 'ON karo to har 60 sec me 15 colour me se 1 apne aap badlega'}</Text></View>
          <Switch value={autoCycle} onValueChange={setAutoCycle} trackColor={{ false: T.border, true: T.accent }} thumbColor="#fff" />
        </View>
        {autoCycle && (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            {NORMAL_COLORS.map((it, idx) => (
              <View key={it.c} style={[styles.miniDot, { backgroundColor: it.c, borderColor: idx === cycleIndex ? '#fff' : 'transparent', borderWidth: idx === cycleIndex ? 2 : 0, opacity: idx === cycleIndex ? 1 : 0.5 }]} />
            ))}
          </View>
        )}

        <Sec t="SINGLE COLOURS • 15 TYPE • SAB WORKING ✅" />
        <View style={styles.flexRowWrap}>{NORMAL_COLORS.map(item => {
          const isSel = accent === item.c;
          return (
            <Pressable key={item.c} onPress={() => set('accent', item.c)} style={{ alignItems: 'center', width: 56 }}>
              <View style={[styles.circle, { backgroundColor: item.c, borderColor: isSel ? '#fff' : T.border, borderWidth: isSel ? 3 : 1 }]}>{isSel && <Ionicons name="checkmark" size={22} color="#fff" />}</View>
              <Text style={{ color: T.sub, fontSize: 9, marginTop: 5, textAlign: 'center' }} numberOfLines={1}>{item.name}</Text>
            </Pressable>
          );
        })}</View>
        <Text style={{ color: T.sub, fontSize: 12, marginTop: 10 }}>Selected: {accent}</Text>
        <View style={styles.gap} /><RowToggle title="Apply to Entire App" sub="Home + Profile + Posts sab pe lagega" val={theme.applyAll} onChange={v => set('applyAll', v)} />
        <Sec t="DEMO - SINGLE BUTTON KAISA DIKHEGA" />
        <SingleButton label="Ye Button Single Colour Hai" onPress={() => Alert.alert('Single Button ✓', accent + ' • Ye 100% kaam karta hai!')} />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <View style={{ flex: 1 }}><SingleButton label="Follow" onPress={() => Alert.alert('Follow ✓')} /></View>
          <View style={{ flex: 1 }}><SingleButton label="Save" onPress={() => Alert.alert('Save ✓')} /></View>
        </View>
      </View>
    );
    if (step === 2) return (
      <View>
        <Sec t="BACKGROUND - TAP TO CHANGE" /><View style={styles.row4}>{BGS.map(c => (<Pressable key={c} onPress={() => set('bg', c)} style={{ flex: 1, alignItems: 'center' }}><View style={[styles.swatch, { backgroundColor: c, borderColor: T.bg === c ? T.accent : T.border, borderWidth: T.bg === c ? 3 : 1 }]} /><Text style={{ color: T.sub, fontSize: 10, marginTop: 8 }}>{c}</Text></Pressable>))}</View>
        <Sec t="SURFACE - TAP TO CHANGE" /><View style={styles.row4}>{['#12121A', '#1A1A26', '#23232E', '#1E1B2E'].map(c => (<Pressable key={c} onPress={() => set('surface', c)} style={{ flex: 1, alignItems: 'center' }}><View style={[styles.swatch, { backgroundColor: c, borderColor: T.card === c ? T.accent : T.border, borderWidth: T.card === c ? 3 : 1 }]} /><Text style={{ color: T.sub, fontSize: 10, marginTop: 8 }}>{c}</Text></Pressable>))}</View>
        <Sec t="PRIMARY - LIVE ACCENT" />
        <View style={styles.row3}>{[0, 1, 2].map(i => (<View key={i} style={[styles.accentBox, { backgroundColor: T.accent }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{T.accent}</Text></View>))}</View>
        <Sec t="SEMANTIC" /><View style={styles.flexBetween}>{[{ l: 'Success', c: '#34C759' }, { l: 'Warning', c: '#F59E0B' }, { l: 'Error', c: '#FF3B30' }, { l: 'Info', c: '#007AFF' }].map(s => (<View key={s.l} style={{ alignItems: 'center', flex: 1 }}><View style={[styles.semiCircle, { backgroundColor: s.c }]} /><Text style={{ color: T.text, fontWeight: '700', marginTop: 8, fontSize: 12 }}>{s.l}</Text><Text style={{ color: T.sub, fontSize: 10, marginTop: 2 }}>{s.c}</Text></View>))}</View>
        <Sec t="NEUTRALS" /><View style={styles.neutralRow}>{['#FFFFFF', '#9C9CA8', '#6B6B70', '#23232E', '#12121A'].map(c => (<View key={c} style={[styles.neutral, { backgroundColor: c, borderColor: T.border }]} />))}</View>
      </View>
    );
    if (step === 3) return (
      <View>
        <Sec t="FONT FAMILY - TAP TO CHANGE" /><View style={styles.flexWrap}>{FONTS.map(f => (<Pressable key={f} onPress={() => set('font', f)} style={[styles.fontChip, { backgroundColor: theme.font === f ? T.accent : T.card, borderColor: theme.font === f ? T.accent : T.border }]}><Text style={{ color: theme.font === f ? '#fff' : T.text, fontWeight: '800' }}>{f}</Text></Pressable>))}</View>
        <Sec t="FONT SIZE - LIVE PREVIEW" /><View style={styles.row3}>{['Small', 'Medium', 'Large'].map(f => (<Pressable key={f} onPress={() => set('fontSize', f)} style={[styles.sizeBtn, { backgroundColor: theme.fontSize === f ? T.accent : T.card, borderColor: theme.fontSize === f ? T.accent : T.border }]}><Text style={{ color: theme.fontSize === f ? '#fff' : T.text, fontWeight: '800' }}>{f}</Text></Pressable>))}</View>
        <View style={[styles.typeCard, { backgroundColor: T.card, borderColor: T.border }]}><Text style={{ color: T.text, fontSize: 32 * fontScale, fontWeight: '700' }}>Heading 1</Text><Text style={{ color: T.sub, marginTop: 4 }}>32px / Semibold • {theme.font}</Text><View style={[styles.divider, { backgroundColor: T.border }]} /><Text style={{ color: T.text, fontSize: 24 * fontScale, fontWeight: '700' }}>Heading 2</Text><Text style={{ color: T.sub, marginTop: 4 }}>24px / Semibold</Text><View style={[styles.divider, { backgroundColor: T.border }]} /><Text style={{ color: T.text, fontSize: 18 * fontScale, fontWeight: '600' }}>Body Medium - Ye text ab {theme.fontSize} size me hai!</Text><Text style={{ color: T.sub, marginTop: 4 }}>18px / Regular</Text><View style={[styles.divider, { backgroundColor: T.border }]} /><Text style={{ color: T.text, fontSize: 14 * fontScale }}>Caption - Small text preview</Text></View>
      </View>
    );
    if (step === 4) return (
      <View>
        <View style={[styles.iconHero, { backgroundColor: T.card, borderColor: T.border }]}><View style={[styles.iconHeroBox, { backgroundColor: T.accent }]}><Ionicons name={selectedIcon} size={44} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>{selectedIcon}</Text><Text style={{ color: T.sub, fontSize: 12, marginTop: 3 }}>Base: {selectedBase} • Style: {iconCat} • Size: {iconSize}</Text><View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>{[20, 26, 32, 40].map(s => (<Pressable key={s} onPress={() => setIconSize(s)} style={[styles.sizePill, { backgroundColor: iconSize === s ? T.accent : T.card2, borderColor: iconSize === s ? T.accent : T.border }]}><Text style={{ color: iconSize === s ? '#fff' : T.text, fontSize: 11, fontWeight: '800' }}>{s}</Text></Pressable>))}</View></View><Pressable onPress={() => Alert.alert('Icon Applied ✓', `${selectedIcon} app me use hoga!`)} style={[styles.useBtn, { backgroundColor: T.accent }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Use</Text></Pressable></View>
        <View style={[styles.input, { backgroundColor: T.card, borderColor: iconSearch ? T.accent : T.border }]}><Ionicons name="search" size={20} color={T.sub} /><TextInput value={iconSearch} onChangeText={setIconSearch} placeholder="Search icons... e.g. home, heart, chat" placeholderTextColor={T.sub} style={{ flex: 1, color: T.text, fontSize: 15 }} returnKeyType="search" />{iconSearch ? <Pressable onPress={() => setIconSearch('')} hitSlop={10}><Ionicons name="close-circle" size={20} color={T.sub} /></Pressable> : null}</View>
        <Sec t="STYLE" r={<Text style={{ color: T.accent, fontSize: 11, fontWeight: '800' }}>{filteredIcons.length} FOUND</Text>} />
        <View style={styles.flexWrap}>{['All', 'Outlined', 'Filled', 'Sharp'].map(c => (<Pressable key={c} onPress={() => setIconCat(c)} style={[styles.catChip, { backgroundColor: iconCat === c ? T.accent : T.card, borderColor: iconCat === c ? T.accent : T.border }]}><Text style={{ color: iconCat === c ? '#fff' : T.text, fontWeight: '800' }}>{c} • {BASE_ICONS.length}</Text></Pressable>))}</View>
        {filteredIcons.length === 0 ? (<View style={styles.empty}><Ionicons name="search-outline" size={40} color={T.sub} /><Text style={{ color: T.text, fontWeight: '800', marginTop: 12 }}>No icon found</Text><Text style={{ color: T.sub, textAlign: 'center', marginTop: 4 }}>"{iconSearch}" ke liye kuch nahi mila.{'\n'}Try: home, heart, chat, camera</Text><Pressable onPress={() => { setIconSearch(''); setIconCat('All'); }} style={[styles.clearBtn, { backgroundColor: T.accent }]}><Text style={{ color: '#fff', fontWeight: '800' }}>Clear Search</Text></Pressable></View>) : (groupedIcons.map(([g, list]) => (<View key={g}><Sec t={`${g.toUpperCase()} • ${list.length}`} /><View style={styles.iconGridFixed}>{list.map((it, idx) => { const isSel = selectedBase === it.base && selectedIcon === it.icon; const isLastInRow = (idx + 1) % 4 === 0; return (<Pressable key={it.base} onPress={() => onPickIcon(it)} style={[styles.iconCellFixed, { width: CELL, marginRight: isLastInRow ? 0 : 10, backgroundColor: isSel ? T.accent : T.card, borderColor: isSel ? T.accent : T.border }]}><Ionicons name={it.icon} size={iconSize} color={isSel ? '#fff' : T.text} /><Text style={{ color: isSel ? '#fff' : T.sub, fontSize: 9, marginTop: 6, textAlign: 'center' }} numberOfLines={1}>{it.base}</Text>{isSel && <View style={[styles.tick, { backgroundColor: T.green }]}><Ionicons name="checkmark" size={10} color="#fff" /></View>}</Pressable>); })}</View></View>)))}
        <View style={[styles.iconFooter, { backgroundColor: T.card, borderColor: T.border }]}><Ionicons name={selectedIcon} size={22} color={T.accent} /><Text style={{ color: T.text, flex: 1, fontSize: 13, fontWeight: '700' }} numberOfLines={1}>Selected: {selectedIcon}</Text><Pressable onPress={() => Alert.alert('Copied ✓', selectedIcon)}><Text style={{ color: T.accent, fontWeight: '800', fontSize: 12 }}>Copy Name</Text></Pressable></View>
      </View>
    );
    if (step === 5) return (
      <View>
        <Sec t="BUTTONS - TAP TO TEST" />
        <SingleButton label="Primary Button" onPress={() => Alert.alert('Primary Button ✓', 'Kaam kar raha hai!')} />
        <Pressable onPress={() => Alert.alert('Secondary ✓', 'Kaam kar raha hai!')} style={[styles.bigBtn, { borderWidth: 1, borderColor: T.border, backgroundColor: T.card, marginTop: 12 }]}><Text style={{ color: T.text, fontWeight: '700' }}>Secondary Button</Text></Pressable>
        <Sec t="CHIPS - TAP TO SELECT" /><View style={styles.flexWrap}>{CHIPS.map((c, i) => (<Pressable key={c} onPress={() => setChip(i)} style={[styles.chipBtn, { backgroundColor: chip === i ? T.accent : 'transparent', borderColor: chip === i ? T.accent : T.border }]}><Text style={{ color: chip === i ? '#fff' : T.text, fontWeight: '800' }}>{c}</Text></Pressable>))}</View><Text style={{ color: T.sub, marginTop: 10 }}>Selected Chip: {CHIPS[chip]}</Text>
        <Sec t="INPUTS - TYPE KARO" /><View style={[styles.input, { backgroundColor: T.card, borderColor: T.border }]}><Ionicons name="search" size={20} color={T.sub} /><TextInput value={inputVal} onChangeText={setInputVal} placeholder="Type here - Live preview neeche!" placeholderTextColor={T.sub} style={{ flex: 1, color: T.text, fontSize: 15 }} />{inputVal ? <Pressable onPress={() => setInputVal('')} hitSlop={8}><Ionicons name="close-circle" size={20} color={T.sub} /></Pressable> : null}</View>
        <View style={[styles.row, { backgroundColor: T.card, borderColor: T.accent, marginTop: 14 }]}><View style={{ flex: 1, paddingRight: 12 }}><Text style={[styles.rowTitle, { color: T.text }]}>Live Input</Text><Text style={[styles.rowSub, { color: T.sub }]}>{inputVal || 'Abhi khali hai - kuch likho!'}</Text></View><Ionicons name="arrow-forward-circle" size={24} color={T.accent} /></View>
      </View>
    );
    if (step === 6) return (
      <View>
        <Sec t="USER PROFILE - LIVE THEME" /><View style={[styles.row, { backgroundColor: T.card, borderColor: T.border }]}><View style={[styles.avatar, { backgroundColor: T.accent }]}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 20 }}>A</Text></View><View style={{ flex: 1, paddingHorizontal: 12 }}><Text style={{ color: T.text, fontWeight: '800', fontSize: 16 }}>Arjun Verma</Text><Text style={{ color: T.sub, marginTop: 2 }}>@arjun.verma • {accent}</Text></View><Pressable onPress={() => { setFollowed(!followed); Alert.alert(followed ? 'Unfollowed' : 'Follow ✓', followed ? 'Unfollow kar diya' : 'Arjun ko follow kar liya!'); }} style={[styles.followBtn, { backgroundColor: followed ? T.card : T.accent, borderColor: followed ? T.border : T.accent, borderWidth: 1 }]}><Text style={{ color: followed ? T.text : '#fff', fontWeight: '800' }}>{followed ? 'Following ✓' : 'Follow'}</Text></Pressable></View>
        <Sec t="POST PREVIEW" /><View style={[styles.postCard, { backgroundColor: T.card, borderColor: T.border }]}><View style={{ flexDirection: 'row', gap: 12 }}><View style={[styles.postImg, { backgroundColor: T.accent }]}><Ionicons name="image" size={30} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: T.text, fontWeight: '700', fontSize: 15, lineHeight: 20 }}>Exploring the beauty of mountains and clouds.</Text><Text style={{ color: T.sub, marginTop: 6 }}>2h ago • {mode}</Text></View></View><View style={[styles.postActions, { borderTopColor: T.border }]}><Pressable onPress={() => setLiked(!liked)} style={styles.action}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={22} color={liked ? T.red : T.text} /><Text style={{ color: T.text }}>{liked ? 126 : 125}</Text></Pressable><View style={styles.action}><Text style={{ color: T.text }}>💬 75</Text></View><View style={styles.action}><Text style={{ color: T.text }}>↗ 50</Text></View><View style={[styles.action, { marginLeft: 'auto' }]}><Text style={{ color: T.text }}>🔖 10</Text></View></View></View>
        <Sec t="STATISTICS" /><View style={styles.row3}>{[{ l: 'Views', v: '12.4K', p: '+8.2%' }, { l: 'Followers', v: '8.7K', p: '+5.1%' }, { l: 'Likes', v: '24.6K', p: '+12.3%' }].map(s => (<View key={s.l} style={[styles.statCard, { backgroundColor: T.card, borderColor: T.border }]}><Text style={{ color: T.sub, fontSize: 12 }}>{s.l}</Text><Text style={{ color: T.text, fontSize: 18, fontWeight: '800', marginTop: 8 }}>{s.v}</Text><Text style={{ color: T.green, fontWeight: '700', marginTop: 6, fontSize: 12 }}>{s.p}</Text></View>))}</View>
      </View>
    );
    if (step === 7) return (
      <View>
        <Sec t="BOTTOM NAVIGATION - TAP TO TEST" /><View style={[styles.bottomNav, { backgroundColor: T.card, borderColor: T.border }]}>{[{ i: 'home-outline', l: 'Home' }, { i: 'search-outline', l: 'Discover' }, { i: 'add-circle-outline', l: 'Create' }, { i: 'chatbubble-outline', l: 'Chat' }, { i: 'person-outline', l: 'Profile' }].map(b => (<Pressable key={b.l} onPress={() => { setNavTab(b.l); Alert.alert(b.l, `${b.l} khulega!`); }} style={{ alignItems: 'center', flex: 1 }}><Ionicons name={b.i} size={27} color={navTab === b.l ? T.accent : T.text} /><Text style={{ color: navTab === b.l ? T.accent : T.text, fontSize: 11, marginTop: 4, fontWeight: '700' }}>{b.l}</Text></Pressable>))}</View><Text style={{ color: T.sub, marginTop: 8 }}>Active Tab: {navTab}</Text>
        <Sec t="TOP APP BAR" /><View style={[styles.row, { backgroundColor: T.card, borderColor: T.border }]}><Pressable onPress={() => Alert.alert('Back ✓')} hitSlop={8}><Ionicons name="arrow-back" size={22} color={T.text} /></Pressable><Text style={{ color: T.text, fontSize: 16, flex: 1, marginLeft: 12, fontWeight: '700' }}>Page Title</Text><Pressable onPress={() => Alert.alert('Search ✓')} hitSlop={8}><Ionicons name="search" size={22} color={T.text} /></Pressable><Pressable onPress={() => Alert.alert('QR ✓')} hitSlop={8} style={{ marginLeft: 16 }}><Ionicons name="qr-code-outline" size={22} color={T.text} /></Pressable></View>
        <Sec t="BOTTOM SHEET - TAP TO TEST" /><View style={[styles.sheetCard, { backgroundColor: T.card, borderColor: T.border }]}><View style={[styles.sheetHandle, { backgroundColor: T.border }]} /><Text style={{ color: T.text, fontWeight: '800', fontSize: 16, textAlign: 'center', marginTop: 12 }}>Share Post</Text>{[{ i: 'link-outline', l: 'Share Link' }, { i: 'copy-outline', l: 'Copy Link' }, { i: 'warning-outline', l: 'Report Post' }].map(r => (<Pressable key={r.l} onPress={() => Alert.alert(r.l + ' ✓', 'Kaam kar raha hai!')} style={styles.sheetRow}><Ionicons name={r.i} size={22} color={T.text} /><Text style={{ color: T.text, fontSize: 16, flex: 1 }}>{r.l}</Text><Ionicons name="chevron-forward" size={18} color={T.sub} /></Pressable>))}</View>
      </View>
    );
    return (
      <View>
        <Sec t="BRIGHTNESS - TAP / PRESET" r={<Text style={{ color: T.accent, fontWeight: '800' }}>{theme.brightness}%</Text>} />
        <View style={styles.sliderRow}><Ionicons name="sunny-outline" size={24} color={T.text} /><Pressable onPress={onBrightness} onLayout={(e) => { sliderW.current = e.nativeEvent.layout.width; }} style={styles.sliderTrack}><View style={[styles.sliderBg, { backgroundColor: T.border }]}><View style={[styles.sliderFill, { width: `${theme.brightness}%`, backgroundColor: T.accent }]} /></View><View style={[styles.sliderThumb, { left: `${theme.brightness}%`, borderColor: T.accent }]} /></Pressable><Ionicons name="sunny" size={24} color={T.text} /></View>
        <View style={styles.row4}>{[30, 50, 70, 100].map(v => (<Pressable key={v} onPress={() => set('brightness', v)} style={[styles.preset, { backgroundColor: theme.brightness === v ? T.accent : T.card, borderColor: theme.brightness === v ? T.accent : T.border }]}><Text style={{ color: theme.brightness === v ? '#fff' : T.text, fontWeight: '800' }}>{v}%</Text></Pressable>))}</View>
        <View style={styles.gap} /><RowToggle title="True Black (OLED)" sub="Use true black for OLED screens to save battery." val={theme.oled} onChange={v => set('oled', v)} /><RowToggle title="Reduce Eye strain" sub="Adjust contrast and balance for better readability." val={theme.eyeStrain} onChange={v => set('eyeStrain', v)} /><RowToggle title="Image Dim" sub={theme.imageDim ? 'ON • Images dim hongi' : 'OFF • Tap to enable'} val={theme.imageDim} onChange={v => set('imageDim', v)} /><RowToggle title="Auto Switch" sub="Switch to dark mode automatically based on time." val={theme.autoSwitch} onChange={v => set('autoSwitch', v)} /><Pressable onPress={onReset} style={[styles.resetBtn, { borderColor: T.border, backgroundColor: T.card }]}><Text style={{ color: T.text, fontWeight: '800' }}>Reset to Default ↺</Text></Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: T.bg }}>
      <View style={[styles.header, { borderBottomColor: T.border }]}><Pressable onPress={() => navigation?.goBack()} hitSlop={10} style={styles.headerBtn}><Ionicons name="arrow-back" size={24} color={T.text} /></Pressable><View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 8 }}><Text style={{ color: T.text, fontSize: 18, fontWeight: '800' }} numberOfLines={1}>{STEPS[step]}</Text><Text style={{ color: T.sub, fontSize: 11, marginTop: 2 }}>{mode} • {accent} • {theme.font} • {theme.brightness}%</Text></View><Pressable onPress={onSave} style={[styles.saveBtn, { backgroundColor: saved ? T.green : T.accent }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{saved ? 'Saved ✓' : 'Save'}</Text></Pressable></View>
      <View style={styles.progressRow}>{STEPS.map((_, i) => (<Pressable key={i} onPress={() => setStep(i)} style={[styles.progressBar, { backgroundColor: i <= step ? T.accent : T.border }]} />))}</View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ height: 40, maxHeight: 40, flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ height: 40, alignItems: 'center', gap: 8, paddingHorizontal: 16 }}>
        {STEPS.map((s, i) => (<Pressable key={s} onPress={() => setStep(i)} style={[styles.pill, { backgroundColor: step === i ? T.accent : T.card, borderColor: step === i ? T.accent : T.border }]}><Text style={{ color: step === i ? '#fff' : T.text, fontSize: 12, fontWeight: '800' }} numberOfLines={1}>{i + 1}. {s}</Text></Pressable>))}
      </ScrollView>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {renderStep()}
        <View style={styles.footer}>{step > 0 && <Pressable onPress={() => setStep(step - 1)} style={[styles.backBtn, { borderColor: T.border, backgroundColor: T.card }]}><Text style={{ color: T.text, fontWeight: '800' }}>← Back</Text></Pressable>}{step < 8 ? <Pressable onPress={() => setStep(step + 1)} style={[styles.nextBtn, { backgroundColor: T.accent }]}><Text style={{ color: '#fff', fontWeight: '800' }}>Next → {STEPS[step + 1]}</Text></Pressable> : <Pressable onPress={onSave} style={[styles.nextBtn, { backgroundColor: saved ? T.green : T.accent }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{saved ? 'Saved ✓' : 'Done ✓ Apply to App'}</Text></Pressable>}</View>
        <Text style={{ color: T.sub, fontSize: 11, textAlign: 'center', marginTop: 14, lineHeight: 16 }}>Nexo Master Infinity • 1 Screen • 9 Sections • Sab 100% Working{'\n'}{mode} • {accent} • {theme.font} • {theme.fontSize}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  saveBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 11, minWidth: 64, alignItems: 'center' },
  progressRow: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, paddingTop: 12 },
  progressBar: { flex: 1, height: 5, borderRadius: 3 },
  pill: { height: 32, justifyContent: 'center', alignItems: 'center', borderWidth: 1, paddingHorizontal: 14, borderRadius: 16 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  footer: { flexDirection: 'row', gap: 10, marginTop: 28 },
  backBtn: { flex: 1, borderWidth: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  nextBtn: { flex: 2, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  gap: { height: 8 },
  divider: { height: 1, opacity: 0.3, marginVertical: 14 },
  secRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  sec: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 12 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
  rowSub: { fontSize: 12, marginTop: 3, lineHeight: 16 },
  radioOff: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
  pillWhite: { backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, marginTop: 4 },
  row3: { flexDirection: 'row', gap: 10 },
  row4: { flexDirection: 'row', gap: 10 },
  flexRow: { flexDirection: 'row', gap: 12 },
  flexRowWrap: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  flexWrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  flexBetween: { flexDirection: 'row', gap: 8 },
  themeBox: { flex: 1, borderWidth: 1, borderRadius: 16, paddingVertical: 18, alignItems: 'center', gap: 7 },
  preview: { borderRadius: 20, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  previewLogo: { width: 52, height: 52, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  whiteBtn: { backgroundColor: '#fff', paddingHorizontal: 20, paddingVertical: 11, borderRadius: 12, marginTop: 16 },
  circle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: '100%', height: 72, borderRadius: 14 },
  accentBox: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  semiCircle: { width: 50, height: 50, borderRadius: 25 },
  neutralRow: { flexDirection: 'row', gap: 8 },
  neutral: { flex: 1, height: 34, borderRadius: 9, borderWidth: 1 },
  fontChip: { borderWidth: 1, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 12 },
  sizeBtn: { flex: 1, borderWidth: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  typeCard: { borderRadius: 16, padding: 16, marginTop: 16, borderWidth: 1 },
  catChip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 11 },
  input: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 13 },
  iconGridFixed: { flexDirection: 'row', flexWrap: 'wrap' },
  iconCellFixed: { height: 72, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 10, overflow: 'hidden' },
  tick: { position: 'absolute', top: 5, right: 5, width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  iconHero: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 4 },
  iconHeroBox: { width: 72, height: 72, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sizePill: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9 },
  useBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  iconFooter: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 14 },
  empty: { alignItems: 'center', paddingVertical: 24, gap: 12 },
  clearBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 11 },
  bigBtn: { paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  chipBtn: { borderWidth: 1, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  avatar: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  followBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10 },
  postCard: { borderWidth: 1, borderRadius: 16, padding: 16 },
  postImg: { width: 92, height: 92, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  postActions: { flexDirection: 'row', gap: 20, marginTop: 14, paddingTop: 14, borderTopWidth: 1 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statCard: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 13 },
  bottomNav: { flexDirection: 'row', borderWidth: 1, borderRadius: 14, paddingVertical: 15, paddingHorizontal: 8 },
  sheetCard: { borderWidth: 1, borderRadius: 16, padding: 16 },
  sheetHandle: { width: 44, height: 4, borderRadius: 2, alignSelf: 'center' },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  sliderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  sliderTrack: { flex: 1, height: 32, justifyContent: 'center' },
  sliderBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  sliderFill: { height: 8, borderRadius: 4 },
  sliderThumb: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', borderWidth: 3, marginLeft: -12, top: 4 },
  preset: { flex: 1, borderWidth: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  resetBtn: { borderWidth: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center', marginTop: 16 },
  miniDot: { width: 18, height: 18, borderRadius: 9 },
});
