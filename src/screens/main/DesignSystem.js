// screens/DesignSystem.js - FINAL - ThemeContext SYNC - Dark White / Light Black FIX - No Backend
import React, { useState, useRef, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, Alert, Dimensions, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';

const W = Dimensions.get('window').width;
const CELL = (W - 32 - 30) / 4;

export default function DesignSystem({ navigation }) {
  const { isDark, C: themeC, accent, setAccent } = useTheme();

  // ✅ FIX - Dark me Text White, Light me Text Black - C ko hi pakka kar diya, isse pura screen sahi chalega
  const C = {
    ...themeC,
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#FFFFFF',
    cardUp: isDark ? '#1A1A26' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    title: isDark ? '#FFFFFF' : '#111111',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
    lightPurple: isDark ? '#2E1A4A' : '#EDE9FE',
  };

  const [page, setPage] = useState('hub');
  const [iconSearch, setIconSearch] = useState('');
  const [selIcon, setSelIcon] = useState('home-outline');
  const [compTab, setCompTab] = useState('Button');
  const [input, setInput] = useState('');
  const [liked, setLiked] = useState(false);
  const [radius, setRadius] = useState(16);
  const [shadow, setShadow] = useState(3);
  const [saved, setSaved] = useState(false);
  const [check, setCheck] = useState({ Alignment: true, Spacing: true, Typography: true, Colours: true, Icons: true, Components: false });

  const scrollRef = useRef(null);
  const pct = Math.round((Object.values(check).filter(Boolean).length / 6) * 100);
  useEffect(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }); }, [page]);

  // Phone me save hua Design wapas lao - Backend nahi
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem('nexo_design');
        if (s) {
          const d = JSON.parse(s);
          if (d.accent) setAccent(d.accent);
          if (typeof d.radius === 'number') setRadius(d.radius);
          if (typeof d.shadow === 'number') setShadow(d.shadow);
          if (d.check) setCheck(d.check);
        }
      } catch {}
    })();
  }, []);

  const go = (p) => setPage(p);
  const onSave = async () => {
    setSaved(true);
    await AsyncStorage.setItem('nexo_design', JSON.stringify({ accent, radius, shadow, check }));
    Alert.alert('Saved ✓', `Accent: ${accent}\nRadius: ${radius}px\nShadow: E${shadow}\nPolish: ${pct}%\nMode: ${isDark ? 'Dark' : 'Light'}`);
    setTimeout(() => setSaved(false), 2000);
  };

  const Header = ({ title }) => (
    <View style={[styles.header, { borderBottomColor: C.border, backgroundColor: C.bg }]}>
      <Pressable onPress={() => page === 'hub' ? navigation?.goBack() : go('hub')} hitSlop={12} style={styles.backBtn}><Ionicons name="chevron-back" size={24} color={C.title} /></Pressable>
      <View style={{ flex: 1, alignItems: 'center' }}><Text style={[styles.headerTitle, { color: C.title }]} numberOfLines={1}>{title}</Text><Text style={{ color: C.sub, fontSize: 11, marginTop: 2 }}>{accent} • Radius {radius}px • {pct}% • {isDark ? 'Dark' : 'Light'}</Text></View>
      <Pressable onPress={onSave} style={[styles.saveBtn, { backgroundColor: saved ? '#22C55E' : accent }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{saved ? 'Saved ✓' : 'Save'}</Text></Pressable>
    </View>
  );
  const Sec = ({ t }) => (<View style={styles.secRow}><Text style={[styles.sec, { color: C.title }]}>{t}</Text></View>);
  const Nav = ({ prev, next, prevLabel, nextLabel }) => (
    <View style={styles.navRow}>
      <Pressable onPress={() => go(prev)} style={[styles.backBtn2, { borderColor: C.border, backgroundColor: C.card }]}><Text style={{ color: C.title, fontWeight: '800' }}>← {prevLabel}</Text></Pressable>
      <Pressable onPress={() => go(next)} style={[styles.nextBtn2, { backgroundColor: accent }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{nextLabel} →</Text></Pressable>
    </View>
  );
  const PageWrap = ({ title, children }) => (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}><Header title={title} /><ScrollView ref={scrollRef} contentContainerStyle={styles.pad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{children}</ScrollView></SafeAreaView>
  );

  if (page === 'hub') return (
    <PageWrap title="Design System">
      <LinearGradient colors={[accent, '#1E1B2E', '#000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={{ color: '#FFD700', fontSize: 12, letterSpacing: 3 }}>✦  MILKY WAY  ✦</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }}>
          <View style={[styles.logoN, { backgroundColor: accent }]}><Text style={{ color: '#fff', fontSize: 24, fontWeight: '900' }}>N</Text></View>
          <Text style={{ color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: 2 }}>NEXO</Text>
        </View>
        <Text style={{ color: '#fff', fontSize: 26, fontWeight: '900', marginTop: 14 }}>Design System 2.0</Text>
        <Text style={{ color: '#DDD', fontSize: 14, marginTop: 8 }}>Consistent. Scalable. Beautiful.</Text>
        <View style={styles.heroStats}>
          <View style={styles.stat}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>10</Text><Text style={{ color: '#DDD', fontSize: 11, marginTop: 2 }}>Pages</Text></View>
          <View style={styles.statLine} />
          <View style={styles.stat}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{pct}%</Text><Text style={{ color: '#DDD', fontSize: 11, marginTop: 2 }}>Polished</Text></View>
          <View style={styles.statLine} />
          <View style={styles.stat}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>∞</Text><Text style={{ color: '#DDD', fontSize: 11, marginTop: 2 }}>Infinity</Text></View>
        </View>
      </LinearGradient>
      <Text style={[styles.sec, { color: C.title, marginTop: 24, marginBottom: 12 }]}>EXPLORE SYSTEM • {isDark ? 'Dark Mode' : 'Light Mode'}</Text>
      <View style={[styles.hubCard, { backgroundColor: C.card, borderColor: C.border }]}>
        {[
          { icon: 'color-palette-outline', label: 'Colour', sub: 'Primary • Neutral • Semantic', go: 'colour', badge: accent },
          { icon: 'text-outline', label: 'Typography', sub: 'Heading 1 - Caption • 6 styles', go: 'typo', badge: '6 Styles' },
          { icon: 'resize-outline', label: 'Spacing', sub: '4px Base • Layout Guide', go: 'spacing', badge: '4px' },
          { icon: 'scan-outline', label: 'Corners', sub: `Radius ${radius}px • Live Preview`, go: 'corners', badge: `${radius}px` },
          { icon: 'layers-outline', label: 'Shadows', sub: 'Elevation 1 - 5 • Depth', go: 'shadows', badge: `E${shadow}` },
          { icon: 'apps-outline', label: 'Icons', sub: '20+ Icons • Search • Select', go: 'icons', badge: '20+' },
          { icon: 'cube-outline', label: 'Components', sub: 'Buttons • Inputs • Cards • Tags', go: 'components', badge: '4 Tabs' },
        ].map((m, i, arr) => (
          <View key={m.label}><Pressable onPress={() => go(m.go)} style={({ pressed }) => [styles.hubRow, { opacity: pressed ? 0.7 : 1 }]}>
            <View style={[styles.hubIcon, { backgroundColor: accent + '22' }]}><Ionicons name={m.icon} size={22} color={accent} /></View>
            <View style={{ flex: 1 }}><Text style={{ color: C.title, fontSize: 16, fontWeight: '700' }}>{m.label}</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 3 }}>{m.sub}</Text></View>
            <View style={[styles.hubBadge, { backgroundColor: accent }]}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{m.badge}</Text></View>
            <Ionicons name="chevron-forward" size={18} color={C.sub} />
          </Pressable>{i < arr.length - 1 && <View style={[styles.divider, { backgroundColor: C.border }]} />}</View>
        ))}
      </View>
      <Pressable onPress={() => go('polish')} style={[styles.bigBtn, { backgroundColor: accent, marginTop: 18 }]}><Text style={styles.bigBtnText}>Polish Checklist → {pct}%</Text></Pressable>
      <Pressable onPress={() => go('final')} style={styles.ghostBtn}><Text style={{ color: accent, fontWeight: '800', fontSize: 15 }}>Final Review → All Set!</Text></Pressable>
      <Text style={{ color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 16 }}>Nexo • International + Infinity + Milky Way ♾️🌌</Text>
    </PageWrap>
  );

  if (page === 'colour') return (
    <PageWrap title="Colour System">
      <Sec t="Primary - Tap to Apply Worldwide!" /><View style={styles.row3}>{['#7C3AED', '#9333EA', '#A855F7'].map(c => (<Pressable key={c} onPress={() => setAccent(c)} style={[styles.primaryBox, { backgroundColor: c, borderColor: accent === c ? '#fff' : 'transparent', borderWidth: accent === c ? 3 : 0 }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{c}</Text>{accent === c && <Text style={{ color: '#fff', fontSize: 10, marginTop: 4 }}>SELECTED ✓</Text>}</Pressable>))}</View>
      <Sec t="Neutral" /><View style={styles.row4}>{[{ c: '#1e1e1e', n: '#1e1e1e' }, { c: '#2a2a2a', n: '#2a2a2a' }, { c: '#333333', n: '#333333' }, { c: '#303030', n: '#303030' }].map(n => (<View key={n.n} style={{ flex: 1, alignItems: 'center' }}><View style={[styles.neutralBox, { backgroundColor: n.c }]} /><Text style={{ color: C.title, marginTop: 8, fontSize: 11 }}>{n.n}</Text></View>))}</View>
      <Sec t="Semantic" /><View style={styles.row4}>{[{ l: 'Success', c: '#22C55E' }, { l: 'Warning', c: '#F59E0B' }, { l: 'Error', c: '#EF4444' }, { l: 'Info', c: '#06B6D4' }].map(s => (<Pressable key={s.l} onPress={() => Alert.alert(s.l, s.c)} style={{ flex: 1, alignItems: 'center' }}><View style={[styles.semanticBox, { backgroundColor: s.c }]} /><Text style={{ color: C.title, marginTop: 8 }}>{s.l}</Text></Pressable>))}</View>
      <Sec t="Gradients" /><View style={styles.row3}>{[[accent, '#EC4899'], [accent, '#06B6D4'], ['#9333EA', '#F59E0B']].map((g, i) => (<LinearGradient key={i} colors={g} style={styles.gradBox} />))}</View>
      <Text style={{ color: C.sub, marginTop: 14, textAlign: 'center' }}>Current: {accent} • Hub + Buttons sab badal jayenge! • {isDark ? 'Dark' : 'Light'}</Text>
      <Nav prev="hub" next="typo" prevLabel="Hub" nextLabel="Typography" />
    </PageWrap>
  );

  if (page === 'typo') return (
    <PageWrap title="Typography">
      {[{ t: 'Heading 1', s: 32, w: '700', d: '32px / Semibold' }, { t: 'Heading 2', s: 24, w: '700', d: '24px / Semibold' }, { t: 'Heading 3', s: 20, w: '400', d: '20px / Regular' }, { t: 'Body Medium', s: 18, w: '600', d: '18px / Regular' }, { t: 'Body Small', s: 16, w: '400', d: '16px / Regular' }, { t: 'Caption', s: 14, w: '600', d: '14px / Medium' }].map(x => (
        <Pressable key={x.t} onPress={() => Alert.alert(x.t, x.d)} style={[styles.typoRow, { borderBottomColor: C.border }]}><View><Text style={{ color: C.title, fontSize: x.s, fontWeight: x.w }}>{x.t}</Text><Text style={{ color: C.sub, marginTop: 4 }}>{x.d}</Text></View><Ionicons name="chevron-forward" size={20} color={C.title} /></Pressable>
      ))}
      <Nav prev="colour" next="spacing" prevLabel="Colour" nextLabel="Spacing" />
    </PageWrap>
  );

  if (page === 'spacing') return (
    <PageWrap title="Spacing System">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={[styles.sec, { color: C.title }]}>Base Unit</Text><Text style={{ color: accent, backgroundColor: C.lightPurple, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, fontWeight: '800' }}>4px</Text></View>
      <View style={{ marginTop: 8 }}>{[4, 8, 12, 16, 24, 32, 48, 64, 80].map(v => (<View key={v} style={styles.spaceRow}><Text style={{ color: C.title, width: 50, fontWeight: '600' }}>{v}px</Text><Pressable onPress={() => Alert.alert(v + 'px', 'Spacing ' + v + 'px')} style={{ width: v * 2.4, height: 18, backgroundColor: accent, borderRadius: 3 }} /></View>))}</View>
      <Sec t="Layout Guide" /><View style={[styles.menuCard2, { backgroundColor: C.card, borderColor: C.border }]}><View style={styles.menuRow2}><Text style={[styles.menuLabel, { color: C.title }]}>Margin</Text><Text style={{ color: C.title, marginLeft: 'auto', fontWeight: '700' }}>16px</Text></View><View style={[styles.divider, { backgroundColor: C.border }]} /><View style={styles.menuRow2}><Text style={[styles.menuLabel, { color: C.title }]}>Padding</Text><Text style={{ color: C.title, marginLeft: 'auto', fontWeight: '700' }}>16px</Text></View></View>
      <Nav prev="typo" next="corners" prevLabel="Typography" nextLabel="Corners" />
    </PageWrap>
  );

  if (page === 'corners') return (
    <PageWrap title="Corner Radius">
      {[{ l: 'Extra Small', r: 4 }, { l: 'Small', r: 8 }, { l: 'Medium', r: 12 }, { l: 'Large', r: 16 }, { l: 'Extra Large', r: 24 }, { l: 'Full', r: 999 }].map(x => (
        <Pressable key={x.l} onPress={() => setRadius(x.r)} style={[styles.cornerRow, { backgroundColor: C.card, borderColor: radius === x.r ? accent : C.border, borderWidth: radius === x.r ? 2 : 1 }]}>
          <View style={[styles.cornerBox, { borderRadius: x.r === 999 ? 30 : x.r, backgroundColor: accent }]} /><Text style={[styles.menuLabel, { color: C.title }]}>{x.l}</Text><Text style={{ color: C.sub, marginLeft: 'auto' }}>{x.r}px {radius === x.r ? '✓' : ''}</Text>
        </Pressable>
      ))}
      <View style={[styles.previewRadius, { borderRadius: radius, backgroundColor: accent }]}><Text style={{ color: '#fff', fontWeight: '800' }}>Live Preview • {radius}px</Text></View>
      <Nav prev="spacing" next="shadows" prevLabel="Spacing" nextLabel="Shadows" />
    </PageWrap>
  );

  if (page === 'shadows') return (
    <PageWrap title="Shadows">
      {[1, 2, 3, 4, 5].map(e => { const cfg = [{ y: 1, b: 2, o: 0.1 }, { y: 4, b: 8, o: 0.12 }, { y: 8, b: 16, o: 0.16 }, { y: 16, b: 32, o: 0.2 }, { y: 24, b: 48, o: 0.24 }][e - 1]; return (
        <Pressable key={e} onPress={() => setShadow(e)} style={[styles.shadowRow, { backgroundColor: C.card, borderColor: shadow === e ? accent : C.border, borderWidth: shadow === e ? 2 : 1, shadowColor: '#000', shadowOffset: { width: 0, height: cfg.y }, shadowOpacity: cfg.o, shadowRadius: cfg.b, elevation: e * 2 }]}>
          <View style={[styles.shadowBox, { backgroundColor: C.cardUp }]} /><View><Text style={[styles.menuLabel, { color: C.title }]}>Elevation {e} {shadow === e ? '✓' : ''}</Text><Text style={{ color: C.sub, marginTop: 2 }}>0px {cfg.y}px {cfg.b}px rgba(0,0,0,{cfg.o})</Text></View>
        </Pressable>
      ); })}
      <Nav prev="corners" next="icons" prevLabel="Corners" nextLabel="Icons" />
    </PageWrap>
  );

  if (page === 'icons') return (
    <PageWrap title="Icon Library">
      <View style={[styles.input, { backgroundColor: C.card, borderColor: iconSearch ? accent : C.border }]}>
        <Ionicons name="search" size={20} color={C.sub} /><TextInput value={iconSearch} onChangeText={setIconSearch} placeholder="Search icons..." placeholderTextColor={C.sub} style={{ flex: 1, color: C.title, fontSize: 15 }} returnKeyType="search" />
        {iconSearch ? <Pressable onPress={() => setIconSearch('')} hitSlop={10}><Ionicons name="close-circle" size={20} color={C.sub} /></Pressable> : null}
      </View>
      <View style={[styles.iconHero, { backgroundColor: C.card, borderColor: accent }]}><View style={[styles.iconHeroBox, { backgroundColor: accent }]}><Ionicons name={selIcon} size={36} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800' }}>{selIcon}</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>Tap any icon to select ✓</Text></View><Pressable onPress={() => Alert.alert('Copied ✓', selIcon)} style={[styles.useBtn, { backgroundColor: accent }]}><Text style={{ color: '#fff', fontWeight: '800' }}>Use</Text></Pressable></View>
      {[{ t: 'Navigation', icons: ['home-outline', 'search-outline', 'add-circle-outline', 'chatbubble-outline', 'person-outline'] }, { t: 'Status', icons: ['close-circle-outline', 'checkmark-circle-outline', 'warning-outline', 'alert-circle-outline', 'information-circle-outline'] }, { t: 'Media', icons: ['camera-outline', 'image-outline', 'musical-notes-outline', 'play-circle-outline', 'headset-outline'] }, { t: 'Actions', icons: ['heart-outline', 'bookmark-outline', 'share-social-outline', 'create-outline', 'trash-outline'] }].map(g => { const list = g.icons.filter(i => i.toLowerCase().includes(iconSearch.toLowerCase())); if (!list.length) return null; return (
        <View key={g.t}><Sec t={`${g.t} • ${list.length}`} /><View style={styles.iconGrid}>{list.map((ic, idx) => (<Pressable key={ic} onPress={() => setSelIcon(ic)} style={[styles.iconCell, { width: CELL, marginRight: (idx + 1) % 4 === 0 ? 0 : 10, backgroundColor: selIcon === ic ? accent : C.cardUp, borderColor: selIcon === ic ? accent : C.border }]}><Ionicons name={ic} size={26} color={selIcon === ic ? '#fff' : C.title} /></Pressable>))}</View></View>
      ); })}
      <Nav prev="shadows" next="components" prevLabel="Shadows" nextLabel="Components" />
    </PageWrap>
  );

  if (page === 'components') return (
    <PageWrap title="Components">
      <View style={[styles.tabs, { borderBottomColor: C.border }]}>{['Button', 'Inputs', 'Cards', 'Tags'].map(t => (<Pressable key={t} onPress={() => setCompTab(t)} style={[styles.tab, compTab === t && { borderBottomColor: accent, borderBottomWidth: 3 }]}><Text style={{ color: compTab === t ? accent : C.sub, fontWeight: '800', fontSize: 16 }}>{t}</Text></Pressable>))}</View>
      {compTab === 'Button' && (<View><Sec t="Primary" /><Pressable onPress={() => Alert.alert('Primary ✓')} style={[styles.bigBtn, { backgroundColor: accent, marginTop: 0 }]}><Text style={styles.bigBtnText}>Primary Button</Text></Pressable><Sec t="Secondary" /><Pressable onPress={() => Alert.alert('Secondary ✓')} style={[styles.secBtn, { borderColor: C.border }]}><Text style={[styles.secBtnText, { color: C.title }]}>Secondary Button</Text></Pressable><Sec t="Tertiary" /><Pressable onPress={() => Alert.alert('Tertiary ✓')} style={{ alignItems: 'center', paddingVertical: 10 }}><Text style={{ color: accent, fontSize: 20, fontWeight: '700' }}>Tertiary Button</Text></Pressable><Sec t="Icon Button" /><View style={{ flexDirection: 'row', gap: 16 }}>{['heart-outline', 'chatbubble-outline', 'share-social-outline', 'bookmark-outline'].map(i => (<Pressable key={i} onPress={() => Alert.alert(i)} style={[styles.iconBtn, { backgroundColor: C.card }]}><Ionicons name={i} size={26} color={accent} /></Pressable>))}</View></View>)}
      {compTab === 'Inputs' && (<View><Sec t="Default Input" /><View style={[styles.input, { backgroundColor: C.card, borderColor: C.border }]}><Ionicons name="search" size={20} color={C.sub} /><TextInput value={input} onChangeText={setInput} placeholder="Type here..." placeholderTextColor={C.sub} style={{ flex: 1, color: C.title }} /></View><View style={[styles.liveCard, { backgroundColor: C.card, borderColor: C.border }]}><Text style={{ color: C.title, fontWeight: '600' }}>Live Preview:</Text><Text style={{ color: C.sub, marginTop: 6 }}>{input || 'Abhi khali hai... kuch type karo!'}</Text></View><Sec t="Switch" /><View style={[styles.menuCard2, { backgroundColor: C.card, borderColor: C.border }]}><View style={styles.menuRow2}><Text style={[styles.menuLabel, { color: C.title }]}>Enable Notifications</Text><Switch value={liked} onValueChange={setLiked} trackColor={{ false: C.border, true: accent }} thumbColor="#fff" /></View></View><Text style={{ color: C.sub, marginTop: 10 }}>Switch: {liked ? 'ON ✓' : 'OFF'}</Text></View>)}
      {compTab === 'Cards' && (<View><Sec t="Post Card" /><View style={[styles.postCard, { backgroundColor: C.card, borderRadius: radius }]}><View style={{ flexDirection: 'row', gap: 12 }}><View style={[styles.postImg, { backgroundColor: accent }]}><Ionicons name="image" size={28} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '700' }}>Exploring mountains...</Text><Text style={{ color: C.sub, marginTop: 4 }}>2h ago • Radius {radius}px live!</Text></View></View><Text style={{ color: C.title, marginTop: 12 }}>♡ 125   💬 75   ↗ 50</Text></View><Sec t="Profile Card" /><View style={[styles.menuCard2, { backgroundColor: C.card, borderColor: C.border }]}><View style={styles.menuRow2}><View style={[styles.avatar, { backgroundColor: accent }]}><Text style={{ color: '#fff', fontWeight: '900' }}>A</Text></View><View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800' }}>Arjun Verma</Text><Text style={{ color: C.sub }}>@arjun.verma</Text></View><Pressable onPress={() => Alert.alert('Follow ✓')} style={[styles.useBtn, { backgroundColor: accent }]}><Text style={{ color: '#fff', fontWeight: '800' }}>Follow</Text></Pressable></View></View></View>)}
      {compTab === 'Tags' && (<View><Sec t="Tags" /><View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{['All', 'Media', 'Shorts', 'Article', 'Music'].map((t, i) => (<Pressable key={t} onPress={() => Alert.alert(t)} style={[styles.tag, { backgroundColor: i === 0 ? accent : C.card, borderColor: i === 0 ? accent : C.border }]}><Text style={{ color: C.title, fontWeight: '700' }}>{t}</Text></Pressable>))}</View><Sec t="Badge" /><View style={{ flexDirection: 'row', gap: 10 }}><View style={[styles.badge, { backgroundColor: accent }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>NEW</Text></View><View style={[styles.badge, { backgroundColor: '#22C55E' }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>LIVE</Text></View><View style={[styles.badge, { backgroundColor: '#F59E0B' }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>HOT 🔥</Text></View></View></View>)}
      <Nav prev="icons" next="polish" prevLabel="Icons" nextLabel="Polish" />
    </PageWrap>
  );

  if (page === 'polish') return (
    <PageWrap title="Polish Checklist">
      <View style={[styles.progressCircle, { borderColor: accent }]}><Text style={{ color: C.title, fontSize: 32, fontWeight: '900' }}>{pct}%</Text></View>
      <Text style={{ color: C.title, textAlign: 'center', fontSize: 18, fontWeight: '700', marginTop: 16 }}>Well Done! Keep it consistent.</Text>
      <Text style={{ color: C.sub, textAlign: 'center', marginTop: 6 }}>Tap karke tick / untick karo - % live badhega!</Text>
      <View style={[styles.menuCard2, { backgroundColor: C.card, borderColor: C.border, marginTop: 20 }]}>
        {[{ k: 'Alignment', d: 'All elements aligned properly' }, { k: 'Spacing', d: 'Consistent spacing' }, { k: 'Typography', d: 'Text styles consistent' }, { k: 'Colours', d: 'Colour usage is consistent' }, { k: 'Icons', d: 'Icon style is consistent' }, { k: 'Components', d: 'Components are reusable' }].map(x => (
          <Pressable key={x.k} onPress={() => setCheck(p => ({ ...p, [x.k]: !p[x.k] }))} style={styles.menuRow2}><Ionicons name={check[x.k] ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={check[x.k] ? '#22C55E' : C.sub} /><View style={{ flex: 1 }}><Text style={[styles.menuLabel, { color: C.title }]}>{x.k}</Text><Text style={{ color: C.sub, fontSize: 13 }}>{x.d}</Text></View><View style={[styles.miniCheck, { backgroundColor: check[x.k] ? accent : C.border }]}><Ionicons name="checkmark" size={12} color="#fff" /></View></Pressable>
        ))}
      </View>
      <Nav prev="components" next="final" prevLabel="Components" nextLabel="Final" />
    </PageWrap>
  );

  return (
    <PageWrap title="Final Review">
      <View style={{ alignItems: 'center' }}>
        <View style={styles.finalCheckWrap}><View style={[styles.finalGlow, { backgroundColor: accent }]} /><View style={[styles.finalCheck, { backgroundColor: accent }]}><Ionicons name="checkmark" size={64} color="#fff" /></View><Text style={{ position: 'absolute', left: 10, top: 10, color: '#A78BFA' }}>✦</Text><Text style={{ position: 'absolute', right: 12, top: 16, color: '#FFD700' }}>★</Text><Text style={{ position: 'absolute', left: 6, bottom: 14, color: '#FFD700' }}>★</Text></View>
        <Text style={{ color: C.title, fontSize: 32, fontWeight: '900', marginTop: 12 }}>All Set!</Text>
        <Text style={{ color: C.sub, textAlign: 'center', marginTop: 8, lineHeight: 22 }}>Your UI is consistent, polished{'\n'}and ready to launch.</Text>
        <View style={[styles.menuCard2, { backgroundColor: C.card, borderColor: C.border, width: '100%', marginTop: 24 }]}>
          {[{ i: 'color-palette-outline', l: 'Design System' }, { i: 'checkmark-circle-outline', l: 'Consistency Check' }, { i: 'sparkles-outline', l: 'UI Polish' }, { i: 'shield-checkmark-outline', l: 'Final Review' }].map(x => (
            <View key={x.l} style={styles.menuRow2}><Ionicons name={x.i} size={22} color={C.title} /><Text style={[styles.menuLabel, { color: C.title }]}>{x.l}</Text><Text style={{ color: C.sub, marginLeft: 'auto' }}>Completed</Text><Ionicons name="checkmark-circle" size={20} color="#22C55E" /></View>
          ))}
        </View>
        <Pressable onPress={() => navigation?.reset({ index: 0, routes: [{ name: 'Home' }] })} style={[styles.bigBtn, { backgroundColor: accent, width: '100%' }]}><Text style={styles.bigBtnText}>Exit & Continue</Text></Pressable>
        <Pressable onPress={() => navigation?.navigate('Home')}><Text style={{ color: accent, fontWeight: '800', fontSize: 16, marginTop: 12 }}>Back to Dashboard</Text></Pressable>
        <Text style={{ color: C.sub, fontSize: 11, marginTop: 14 }}>Nexo • Milky Way + Infinity • {pct}% Polished ♾️🌌</Text>
      </View>
    </PageWrap>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  saveBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 11, minWidth: 64, alignItems: 'center' },
  pad: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  secRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  sec: { fontSize: 16, fontWeight: '800' },
  divider: { height: 1, marginHorizontal: 16 },
  hero: { borderRadius: 20, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: '#444' },
  logoN: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  heroStats: { flexDirection: 'row', alignItems: 'center', marginTop: 18, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, width: '100%', justifyContent: 'space-around' },
  stat: { alignItems: 'center' },
  statLine: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)' },
  hubCard: { borderRadius: 20, overflow: 'hidden', borderWidth: 1 },
  hubRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 16 },
  hubIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  hubBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginRight: 6 },
  menuCard2: { borderRadius: 16, overflow: 'hidden', borderWidth: 1 },
  menuRow2: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 16 },
  menuLabel: { fontSize: 16, fontWeight: '600' },
  bigBtn: { paddingVertical: 15, borderRadius: 12, alignItems: 'center', marginTop: 18 },
  bigBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  ghostBtn: { paddingVertical: 13, alignItems: 'center', marginTop: 8 },
  row3: { flexDirection: 'row', gap: 10 },
  row4: { flexDirection: 'row', gap: 10 },
  primaryBox: { flex: 1, paddingVertical: 16, borderRadius: 10, alignItems: 'center' },
  neutralBox: { width: '100%', height: 64, borderRadius: 10, borderWidth: 1, borderColor: '#444' },
  semanticBox: { width: '100%', height: 52, borderRadius: 10 },
  gradBox: { flex: 1, height: 52, borderRadius: 10 },
  typoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1 },
  spaceRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  cornerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 14, marginBottom: 10 },
  cornerBox: { width: 48, height: 48 },
  previewRadius: { height: 56, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  shadowRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 14, marginBottom: 12 },
  shadowBox: { width: 52, height: 52, borderRadius: 8 },
  input: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 13 },
  iconHero: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 12, marginTop: 14 },
  iconHeroBox: { width: 64, height: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  useBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  iconCell: { height: 56, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  secBtn: { borderWidth: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  secBtnText: { fontWeight: '700', fontSize: 16 },
  iconBtn: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  postCard: { padding: 14 },
  postImg: { width: 88, height: 88, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  tag: { borderWidth: 1, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  liveCard: { borderRadius: 14, padding: 16, marginTop: 14, borderWidth: 1 },
  progressCircle: { width: 120, height: 120, borderRadius: 60, borderWidth: 8, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  miniCheck: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  finalCheckWrap: { width: 170, height: 170, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  finalGlow: { position: 'absolute', width: 150, height: 150, borderRadius: 75, opacity: 0.35 },
  finalCheck: { width: 128, height: 128, borderRadius: 64, alignItems: 'center', justifyContent: 'center' },
  navRow: { flexDirection: 'row', gap: 10, marginTop: 28 },
  backBtn2: { flex: 1, borderWidth: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  nextBtn2: { flex: 2, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
});
