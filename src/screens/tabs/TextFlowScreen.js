// File Name: TextFlow.js
// Path: src/screens/tabs/TextFlow.js
// Kaam: Text Post - Motivation / Link / Soch - Bina Photo ke!

import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { addPost } from '../../PostStore';
import { useTheme } from '../../context/ThemeContext';

// Background Styles - Premium Wale - YE POST KA COLOUR HAI, THEME KA NAHI
// Isko Theme se mat jodna, ye hamesha yahi rahega
const BACKGROUNDS = [
  { id: 'dark', label: 'Black Hole', bg: '#050508', text: '#FFFFFF', sub: '#9C9CA8' },
  { id: 'purple', label: 'Purple Dream', bg: '#7C3AED', text: '#FFFFFF', sub: '#E9D5FF' },
  { id: 'sunset', label: 'Sunset', bg: '#FF6B35', text: '#FFFFFF', sub: '#FFE8D6' },
  { id: 'ocean', label: 'Ocean', bg: '#007AFF', text: '#FFFFFF', sub: '#D1E9FF' },
  { id: 'forest', label: 'Forest', bg: '#0F5132', text: '#FFFFFF', sub: '#D1F4D9' },
  { id: 'gold', label: 'Gold', bg: '#FFC107', text: '#000000', sub: '#5A4A00' },
  { id: 'white', label: 'Clean White', bg: '#FFFFFF', text: '#000000', sub: '#666666' },
  { id: 'pink', label: 'Pink Love', bg: '#FF2D9E', text: '#FFFFFF', sub: '#FFD6EC' },
];

const FONTS = [
  { id: 'bold', label: 'Bold', weight: '800', size: 24 },
  { id: 'normal', label: 'Normal', weight: '600', size: 20 },
  { id: 'big', label: 'Big', weight: '900', size: 30 },
  { id: 'small', label: 'Small', weight: '500', size: 16 },
];

const TEMPLATES = [
  { id: 'motivation', label: 'Motivation', text: 'Haar mat maan bhai, ek din sab hoga.\nLog haste the, aaj wahi log dekhte hai.\nMehnat chup chap kar, result shor machayega.' },
  { id: 'love', label: 'Love', text: 'Teri yaad aati hai, par ab aadat ho gayi hai.\nDil todna aasan hai, jodna mushkil.\nPar jo dil se chahe, wo kabhi door nahi hota.' },
  { id: 'life', label: 'Life', text: 'Zindagi me 2 cheeze kabhi mat bhoolna.\n1. Apne maa-baap ka saath.\n2. Apne sapne ka peecha.\nBaaki sab aata jata rahega.' },
  { id: 'success', label: 'Success', text: 'Maine 2 saal me akele Nexo banaya.\nKoi team nahi, koi paisa nahi.\nSirf ek sapna tha - Aur aaj wo sapna sab dekh rahe hai.' },
  { id: 'app', label: 'App Link', text: 'Mera naya App aa gaya hai - Nexo!\nDownload karo aur apni kahani likho.\nLink bio me hai, jaake check karo.' },
];

const STEPS = ['Style', 'Write', 'Preview', 'Done'];

export default function TextFlow({ navigation, route }) {
  // ✅ THEME - Page ka theme, Post ka background NAHI
  // Page = Theme se, Post ka andar wala box = User ne jo colour chuna usse
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#7C3AED';
  const ACCENT2 = theme.accent2 || '#A78BFA';
  const DS = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    card2: isDark ? '#1A1A26' : '#E9E9EB',
    border: isDark ? '#23232E' : '#E5E5EA',
    purple: ACCENT,
    purple2: ACCENT2,
    purpleSoft: isDark ? '#1E1B2E' : ACCENT + '1A',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#8A8A8A',
    green: '#34C759',
    red: '#FF3B30',
  };

  const [step, setStep] = useState(0);
  const [bg, setBg] = useState(BACKGROUNDS[0]);
  const [font, setFont] = useState(FONTS[0]);
  const [text, setText] = useState('');
  const [link, setLink] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [hasLink, setHasLink] = useState(false);
  const [progress, setProgress] = useState(0);
  const [align, setAlign] = useState('center');

  const handleNext = () => {
    if (step === 0) { setStep(1); return; }
    if (step === 1) {
      if (!text.trim()) { Alert.alert('Kuch Likho', 'Khali text post nahi jayega bhai'); return; }
      if (text.length < 10) { Alert.alert('Thoda Lamba Likho', 'Kam se kam 10 characters likho'); return; }
      if (hasLink && !link.trim()) { Alert.alert('Link Daalo', 'Link on kiya hai toh link toh daalo'); return; }
      if (hasLink && link.trim() && !link.includes('.')) { Alert.alert('Sahi Link Daalo', 'Link me .com / .app jaisa kuch toh hona chahiye'); return; }
      setStep(2); return;
    }
  };

  const useTemplate = (t) => {
    setText(t.text);
    if (t.id === 'app') { setHasLink(true); setLinkTitle('Download Nexo App'); setLink('https://nexo.app/download'); }
  };

  const handlePublish = () => {
    setProgress(0);
    let p = 0;
    const timer = setInterval(() => {
      p += 20;
      if (p >= 100) { clearInterval(timer); setProgress(100); publishNow(); }
      else setProgress(p);
    }, 150);
  };

  const publishNow = () => {
    const newPost = {
      id: `text_${Date.now()}`,
      type: 'text',
      title: text.slice(0, 60),
      caption: text,
      desc: text,
      sub: hasLink ? 'Text Post • Link Attached' : 'Text Post • Motivation',
      h: 170,
      image: null,
      images: [],
      likes: 0, liked: false, time: 'Now',
      // ✅ YEHI ASLI FIX HAI - Post ka apna background save ho raha hai
      // Home / Profile me isi ko use karna hai, Theme ko nahi
      bgColor: bg.bg,
      bgText: bg.text,
      bgSub: bg.sub,
      bgLabel: bg.label,
      bgId: bg.id,
      fontWeight: font.weight,
      fontSize: font.size,
      fontLabel: font.label,
      textAlign: align,
      link: hasLink ? link : null,
      linkTitle: hasLink ? linkTitle : null,
      votedOption: null,
    };
    try { addPost(newPost); } catch (e) { console.log('PostStore error', e); }
    setStep(3);
  };

  const goToProfile = () => {
    try { navigation.navigate('Profile'); } catch (e) { navigation.goBack(); }
  };

  const ProgressBar = () => (
    <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {STEPS.map((s, i) => (<View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? DS.purple : DS.card2 }} />))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        {STEPS.map((s, i) => (<Text key={s} style={{ color: i === step ? DS.text : DS.sub, fontSize: 11, fontWeight: i === step ? '800' : '500' }}>{i + 1}. {s}</Text>))}
      </View>
    </View>
  );

  const Header = ({ title, onBack, onNext, nextLabel }) => (
    <View style={styles.header}>
      <Pressable onPress={onBack} style={styles.backBtn}><Ionicons name={step === 0 ? 'close' : 'arrow-back'} size={24} color={DS.text} /></Pressable>
      <Text style={[styles.headerTitle, { color: DS.text }]}>{title}</Text>
      {onNext ? <Pressable onPress={onNext} style={[styles.nextBtn, { backgroundColor: DS.purple }]}><Text style={styles.nextText}>{nextLabel || 'Next'}</Text></Pressable> : <View style={styles.backBtn} />}
    </View>
  );

  if (step === 3) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg, alignItems: 'center', justifyContent: 'center', padding: 20 }]}>
        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, width: '100%', alignItems: 'center', paddingVertical: 30 }]}>
          <View style={[styles.bigIcon, { backgroundColor: isDark ? '#0F2A1A' : '#E6F7EA' }]}><Ionicons name="checkmark-circle" size={56} color={DS.green} /></View>
          <Text style={[styles.bigTitle, { color: DS.text }]}>Text Post Published</Text>
          <Text style={[styles.bigSub, { color: DS.sub }]}>Tere words ab sabko dikhenge.{'\n'}Profile me check kar.</Text>
          <View style={{ width: '100%', backgroundColor: bg.bg, borderRadius: 14, padding: 16, marginTop: 16, alignItems: 'center' }}>
            <Text style={{ color: bg.text, fontSize: 16, fontWeight: font.weight, textAlign: align, lineHeight: 22 }} numberOfLines={4}>{text}</Text>
            {hasLink ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, backgroundColor: 'rgba(0,0,0,0.2)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 }}><Ionicons name="link-outline" size={14} color={bg.text} /><Text style={{ color: bg.text, fontSize: 12, fontWeight: '700' }}>{linkTitle || link}</Text></View> : null}
          </View>
          <Text style={{ color: DS.sub, fontSize: 11, marginTop: 10 }}>Background: {bg.label} • Yehi colour Home + Profile me dikhega</Text>
        </View>
        <Pressable onPress={goToProfile} style={[styles.bigBtn, { backgroundColor: DS.purple, width: '100%', marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>View in Profile</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
        <Pressable onPress={() => { setStep(0); setText(''); setLink(''); setLinkTitle(''); setHasLink(false); }} style={[styles.bigBtn, { backgroundColor: DS.card2, width: '100%', marginTop: 10, flexDirection: 'row', gap: 8 }]}><Ionicons name="create-outline" size={18} color="#fff" /><Text style={styles.bigBtnText}>Write Another Text</Text></Pressable>
      </SafeAreaView>
    );
  }

  if (step === 2) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Preview" onBack={() => setStep(1)} onNext={handlePublish} nextLabel="Publish" />
        <ProgressBar />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 10 }}>
            <Ionicons name="eye-outline" size={14} color={DS.sub} />
            <Text style={{ color: DS.sub, fontSize: 12 }}>Aise dikhega Profile + Home me • Background: {bg.label}</Text>
          </View>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.avatar, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontWeight: '800' }}>A</Text></View>
              <View style={{ flex: 1 }}><Text style={{ color: DS.text, fontWeight: '800' }}>Arjun Verma</Text><Text style={{ color: DS.sub, fontSize: 12 }}>Text Post • {bg.label} • {font.label}</Text></View>
              <View style={[styles.typeBadge, { backgroundColor: DS.purple, flexDirection: 'row', alignItems: 'center', gap: 4 }]}><Ionicons name="text" size={12} color="#fff" /><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>TEXT</Text></View>
            </View>
            <View style={{ backgroundColor: bg.bg, borderRadius: 14, padding: 20, marginTop: 12, minHeight: 180, justifyContent: 'center' }}>
              <Text style={{ color: bg.text, fontSize: font.size, fontWeight: font.weight, textAlign: align, lineHeight: font.size + 8 }}>{text}</Text>
              {hasLink ? (
                <Pressable onPress={() => { if (link) Linking.openURL(link.startsWith('http') ? link : `https://${link}`); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, backgroundColor: 'rgba(0,0,0,0.25)', padding: 12, borderRadius: 12 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="link-outline" size={18} color={bg.text} /></View>
                  <View style={{ flex: 1 }}><Text style={{ color: bg.text, fontWeight: '800', fontSize: 14 }}>{linkTitle || 'Open Link'}</Text><Text style={{ color: bg.sub, fontSize: 12 }} numberOfLines={1}>{link}</Text></View>
                  <Ionicons name="open-outline" size={18} color={bg.text} />
                </Pressable>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', gap: 18, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: DS.border }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="heart-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>0</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="chatbubble-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>0</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="share-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>Share</Text></View>
              <Ionicons name="bookmark-outline" size={18} color={DS.text} style={{ marginLeft: 'auto' }} />
            </View>
          </View>
          {progress > 0 ? <View style={{ marginTop: 16 }}><Text style={{ color: DS.text, textAlign: 'center', fontWeight: '700' }}>Publishing... {progress}%</Text><View style={{ height: 8, backgroundColor: DS.card2, borderRadius: 4, marginTop: 8, overflow: 'hidden' }}><View style={{ width: `${progress}%`, height: '100%', backgroundColor: DS.purple }} /></View></View> : null}
          <Pressable onPress={handlePublish} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>Publish Text Post</Text><Ionicons name="rocket-outline" size={18} color="#fff" /></Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (step === 1) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Write Text" onBack={() => setStep(0)} onNext={handleNext} nextLabel="Preview" />
        <ProgressBar />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}><Ionicons name="bulb-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Ready Templates - Ek Click Me</Text></View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {TEMPLATES.map(t => (
                <Pressable key={t.id} onPress={() => useTemplate(t)} style={[styles.chip, { backgroundColor: DS.card2, borderColor: DS.border, flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                  <Ionicons name="sparkles-outline" size={13} color={DS.purple2} />
                  <Text style={{ color: DS.text, fontWeight: '700', fontSize: 12 }}>{t.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, marginBottom: 12 }}><Ionicons name="create-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Apne Words Likho</Text></View>
            <View style={{ backgroundColor: bg.bg, borderRadius: 14, padding: 16, minHeight: 180 }}>
              <TextInput placeholder={"Yaha likho...\n\nHaar mat maan, ek din sab hoga...\nMehnat chup chap kar, result shor machayega..."} placeholderTextColor={bg.sub} style={{ color: bg.text, fontSize: font.size, fontWeight: font.weight, textAlign: align, lineHeight: font.size + 8, minHeight: 160, textAlignVertical: 'top' }} multiline value={text} onChangeText={setText} maxLength={500} />
            </View>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8, textAlign: 'right' }}>{text.length}/500 • {text.split(' ').filter(w => w).length} words</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 10 }}><Ionicons name="text-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Text Align</Text></View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => setAlign('center')} style={[styles.chip, { backgroundColor: align === 'center' ? DS.purple : DS.card2, borderColor: align === 'center' ? DS.purple : DS.border }]}><Text style={{ color: align === 'center' ? '#fff' : DS.text, fontWeight: '700', fontSize: 12 }}>Center</Text></Pressable>
              <Pressable onPress={() => setAlign('left')} style={[styles.chip, { backgroundColor: align === 'left' ? DS.purple : DS.card2, borderColor: align === 'left' ? DS.purple : DS.border }]}><Text style={{ color: align === 'left' ? '#fff' : DS.text, fontWeight: '700', fontSize: 12 }}>Left</Text></Pressable>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={[styles.iconBox, { backgroundColor: hasLink ? DS.purple : DS.card2 }]}><Ionicons name="link-outline" size={20} color={hasLink ? '#fff' : DS.sub} /></View><View><Text style={{ color: DS.text, fontWeight: '800' }}>Add App / Website Link</Text><Text style={{ color: DS.sub, fontSize: 12 }}>Kisi bhi App ka link rakh sakte ho</Text></View></View>
              <Pressable onPress={() => setHasLink(!hasLink)} style={[styles.toggle, { backgroundColor: hasLink ? DS.purple : DS.card2 }]}><View style={[styles.toggleDot, { backgroundColor: '#fff', alignSelf: hasLink ? 'flex-end' : 'flex-start' }]} /></Pressable>
            </View>
            {hasLink ? (
              <View style={{ marginTop: 14, gap: 10 }}>
                <TextInput placeholder="Link Title - Jaise: Download Nexo App" placeholderTextColor={DS.sub} style={[styles.input, { backgroundColor: DS.card2, borderColor: DS.border, color: DS.text }]} value={linkTitle} onChangeText={setLinkTitle} />
                <TextInput placeholder="Link - https://nexo.app/download ya youtube.com/..." placeholderTextColor={DS.sub} style={[styles.input, { backgroundColor: DS.card2, borderColor: DS.border, color: DS.text }]} value={link} onChangeText={setLink} autoCapitalize="none" />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="information-circle-outline" size={14} color={DS.sub} /><Text style={{ color: DS.sub, fontSize: 12 }}>Log link pe click karke seedha App / Website pe jayenge</Text></View>
              </View>
            ) : null}
          </View>

          <Pressable onPress={handleNext} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>Next - Preview</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <Header title="New Text Post" onBack={() => navigation.goBack()} onNext={handleNext} nextLabel="Write" />
      <ProgressBar />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}><Ionicons name="color-palette-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Background Color</Text></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {BACKGROUNDS.map(b => (
              <Pressable key={b.id} onPress={() => setBg(b)} style={[styles.bgCircle, { backgroundColor: b.bg, borderColor: bg.id === b.id ? DS.purple : DS.border, borderWidth: bg.id === b.id ? 3 : 1 }]}>
                {bg.id === b.id ? <Ionicons name="checkmark" size={18} color={b.id === 'white' || b.id === 'gold' ? '#000' : '#fff'} /> : null}
              </Pressable>
            ))}
          </View>
          <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8 }}>Selected: {bg.label} • Yehi colour Home + Profile me dikhega</Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, marginBottom: 12 }}><Ionicons name="text-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Font Style</Text></View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {FONTS.map(f => (
              <Pressable key={f.id} onPress={() => setFont(f)} style={[styles.chip, { backgroundColor: font.id === f.id ? DS.purple : DS.card2, borderColor: font.id === f.id ? DS.purple : DS.border }]}>
                <Text style={{ color: font.id === f.id ? '#fff' : DS.text, fontWeight: '700', fontSize: 12 }}>{f.label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={{ backgroundColor: bg.bg, borderRadius: 14, padding: 20, marginTop: 16, minHeight: 140, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ color: bg.text, fontSize: font.size, fontWeight: font.weight, textAlign: 'center', lineHeight: font.size + 8 }}>Tere words yaha aise dikhenge...</Text>
            <Text style={{ color: bg.sub, fontSize: 12, marginTop: 10 }}>{bg.label} • {font.label} Font</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}><Ionicons name="bulb-outline" size={20} color={DS.purple} /><Text style={[styles.sectionTitle, { marginBottom: 0, color: DS.text }]}>Text Post Me Kya Daal Sakte Ho?</Text></View>
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}><View style={[styles.numBadge, { backgroundColor: DS.purple }]}><Text style={styles.numText}>1</Text></View><Text style={{ color: DS.sub, fontSize: 13, lineHeight: 20, flex: 1 }}>Motivation - Logo ko motivate karne wale words.</Text></View>
            <View style={{ flexDirection: 'row', gap: 10 }}><View style={[styles.numBadge, { backgroundColor: DS.purple }]}><Text style={styles.numText}>2</Text></View><Text style={{ color: DS.sub, fontSize: 13, lineHeight: 20, flex: 1 }}>App / Youtube / Website ka link - Log click karke khol payenge.</Text></View>
            <View style={{ flexDirection: 'row', gap: 10 }}><View style={[styles.numBadge, { backgroundColor: DS.purple }]}><Text style={styles.numText}>3</Text></View><Text style={{ color: DS.sub, fontSize: 13, lineHeight: 20, flex: 1 }}>Apni Soch - Bina photo ke, sirf words se dil jeeto.</Text></View>
          </View>
        </View>

        <Pressable onPress={handleNext} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>Next - Write Text</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center' },
  nextBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  nextText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 12 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  bigBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  bigIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 18, fontWeight: '800', marginTop: 14, textAlign: 'center' },
  bigSub: { fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 18, paddingHorizontal: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  miniPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  bgCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 52, height: 28, borderRadius: 14, justifyContent: 'center', paddingHorizontal: 3 },
  toggleDot: { width: 22, height: 22, borderRadius: 11 },
  numBadge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontSize: 12, fontWeight: '800' },
});
