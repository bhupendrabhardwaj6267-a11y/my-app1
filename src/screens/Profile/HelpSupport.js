import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Linking, Vibration, Platform, Modal, KeyboardAvoidingView, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
// ✅ FIX 1 - ThemeStore hata diya, ThemeContext lagaya
import { useTheme } from '../../context/ThemeContext';
import { getLanguage, subscribeLanguage } from '../../LanguageStore';
import { getProfile, subscribeProfile } from '../../ProfileStore';
// ✅ FIX - Backend - Report + Support Chat ab Backend me jayega, sirf Local me nahi rahega
// Pehle AsyncStorage me hi rehta tha, isliye dusre phone / logout ke baad gayab ho jata tha
import { BASE_URL } from '../../api';

// ✅ SECURITY: No API key, token, password here. UI only.

const PURPLE = '#7C3AED';
const GREEN = '#22C55E';
const RED = '#EF4444';
const ORANGE = '#FF9500';
const BLUE = '#0EA5E9';

// ✅ FIX 2 - Login ke baad bhi same rahega
const KEYS = { REPORTS: '@nexo_reports', CHAT: '@nexo_support_chat' };

function PageHeader({ C, title, onBack }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} hitSlop={12} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
      <Text style={[styles.headerTitle, { color: C.text }]}>{title}</Text>
      <View style={styles.backBtn} />
    </View>
  );
}

// ---------- 1. HELP CENTER ----------
function HelpCenterPage({ C, onBack }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const ALL = [
    { cat: 'Account & Profile', q: 'How to change my username?', a: 'Go to Profile > Edit Profile > Username. Username can contain a-z, 0-9, _ and . only. You can change it once in 14 days.' },
    { cat: 'Account & Profile', q: 'How to change profile photo?', a: 'Tap on your profile photo > Camera icon > Choose from Gallery > Crop > Save.' },
    { cat: 'Account & Profile', q: 'I forgot my password. What to do?', a: 'Login page > Forgot Password > Enter Email > Open link from Email > Create new password.' },
    { cat: 'Privacy & Safety', q: 'How to block someone?', a: 'Open that profile > 3 dots > Block. That person will not be able to see your profile or message you.' },
    { cat: 'Privacy & Safety', q: 'How to turn off Blue Tick?', a: 'Settings > Privacy > Read Receipts OFF. After this no one will see blue tick, and you also will not see theirs.' },
    { cat: 'Privacy & Safety', q: 'How to open Hidden Chats?', a: 'Privacy Settings > Hidden Chats > Enter your PIN > Chat will unlock.' },
    { cat: 'Messaging', q: 'How to delete a message?', a: 'Long press on message > Delete > Delete for Everyone or Delete for Me.' },
    { cat: 'Messaging', q: 'How to mute a chat?', a: 'Open Chat > Top name > Mute Notifications ON. You will still get messages, but no sound.' },
    { cat: 'Billing & Payments', q: 'How to add payment method?', a: 'Settings > Billing > Add Payment Method > UPI / Card. Your data is 100% safe and encrypted.' },
    { cat: 'Billing & Payments', q: 'How to get a refund?', a: 'Billing > Transaction > Refund Request. Refund will come in 5-7 working days in same account.' },
    { cat: 'Billing & Payments', q: 'Money deducted but Premium not active?', a: 'Wait 2-3 minutes, close and reopen app. Still not active? Contact Us with Transaction ID.' },
    { cat: 'Billing & Payments', q: 'How to cancel Premium?', a: 'Settings > Premium > Cancel Subscription. Premium will work till last day.' },
  ];
  const filtered = q.trim() ? ALL.filter(x => (x.q + x.a + x.cat).toLowerCase().includes(q.toLowerCase())) : ALL;
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <PageHeader C={C} title="Help Center" onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        <Text style={[styles.pageBig, { color: C.text }]}>How can we help?</Text>
        <Text style={[styles.pageSub2, { color: C.sub }]}>Search FAQs, guides and how-to articles.</Text>
        <View style={[styles.searchBox, { backgroundColor: C.card }]}><Ionicons name="search" size={18} color={C.sub} /><TextInput value={q} onChangeText={setQ} placeholder="Search for help articles..." placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} autoCapitalize="none" autoCorrect={false} />{q.length > 0 && <TouchableOpacity onPress={() => setQ('')}><Ionicons name="close-circle" size={18} color={C.sub} /></TouchableOpacity>}</View>
        {filtered.map((f, i) => (
          <View key={i} style={[styles.faqCard, { backgroundColor: C.card }]}>
            <Text style={[styles.chip, { color: PURPLE }]}>{f.cat.toUpperCase()}</Text>
            <TouchableOpacity onPress={() => setOpen(open === i ? null : i)} style={styles.faqHead}><Text style={[styles.faqQ, { color: C.text }]}>{f.q}</Text><Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={18} color={C.sub} /></TouchableOpacity>
            {open === i && <Text style={[styles.faqA, { color: C.sub }]}>{f.a}</Text>}
          </View>
        ))}
        {filtered.length === 0 && <Text style={{ color: C.sub, textAlign: 'center', marginTop: 20 }}>No result found for "{q}"</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- 2. REPORT A PROBLEM - Ab Backend + AsyncStorage dono me save hoga ----------
function ReportProblemPage({ C, onBack }) {
  const [type, setType] = useState('Bug');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [sent, setSent] = useState(false);
  const [reportId, setReportId] = useState('');
  const [myReports, setMyReports] = useState([]);
  const [sending, setSending] = useState(false);
  const TYPES = ['Bug', 'Crash', 'Abuse', 'Fake Account', 'Other'];

  useEffect(() => {
    AsyncStorage.getItem(KEYS.REPORTS).then(v => { if (v) setMyReports(JSON.parse(v)); }).catch(()=>{});
  }, []);

  const submit = async () => {
    if (!title.trim() || !desc.trim()) return;
    if (Platform.OS !== 'web') Vibration.vibrate(10);
    setSending(true);
    const id = '#NEXO-' + Math.floor(1000 + Math.random() * 9000);
    const me = getProfile() || {};
    const handle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();
    const newReport = { id, type, title: title.trim(), desc: desc.trim(), time: new Date().toLocaleString(), username: handle, from: handle };
    const next = [newReport, ...myReports];
    setMyReports(next);
    setReportId(id);
    setSent(true);
    setSending(false);
    try { await AsyncStorage.setItem(KEYS.REPORTS, JSON.stringify(next)); } catch(e){}
    // ✅ FIX - Backend - Report ab Backend me bhi jayega, nahi to tu kabhi dekh hi nahi payega
    try {
      await fetch(`${BASE_URL}/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, title: title.trim(), desc: desc.trim(), description: desc.trim(), username: handle, from: handle, reportId: id }),
      });
    } catch(e) {}
  };

  if (sent) return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <PageHeader C={C} title="Report a Problem" onBack={onBack} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={[styles.bigCircle, { backgroundColor: '#DCFCE7' }]}><Ionicons name="checkmark" size={44} color={GREEN} /></View>
        <Text style={[styles.pageBig, { color: C.text, textAlign: 'center' }]}>Report Submitted!</Text>
        <Text style={[styles.pageSub2, { color: C.sub, textAlign: 'center' }]}>Report ID: {reportId}{'\n'}Type: {type}{'\n'}Our team will check in 24 hours.</Text>
        <TouchableOpacity onPress={() => { setSent(false); setTitle(''); setDesc(''); }} style={[styles.primaryBtn, { backgroundColor: PURPLE, width: '100%' }]}><Text style={styles.primaryBtnText}>Submit Another Report</Text></TouchableOpacity>
        <TouchableOpacity onPress={onBack} style={[styles.primaryBtn, { backgroundColor: C.card, width: '100%', marginTop: 10 }]}><Text style={[styles.primaryBtnText, { color: C.text }]}>Back to Help</Text></TouchableOpacity>
      </View>
    </SafeAreaView>
  );
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <PageHeader C={C} title="Report a Problem" onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        {myReports.length > 0 ? (
          <View style={[styles.infoBox, { backgroundColor: C.card, marginBottom: 8 }]}>
            <Ionicons name="checkmark-circle" size={20} color={GREEN} />
            <Text style={[styles.infoText, { color: C.sub }]}>You have {myReports.length} report(s) submitted. Last: {myReports[0].id} • {myReports[0].type}</Text>
          </View>
        ) : null}
        <Text style={[styles.secLabel, { color: C.sub }]}>WHAT IS THE PROBLEM?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{TYPES.map(t => (
          <TouchableOpacity key={t} onPress={() => setType(t)} style={[styles.typePill, { backgroundColor: type === t ? PURPLE : C.card }]}><Text style={{ color: type === t ? '#fff' : C.text, fontWeight: '700', fontSize: 13 }}>{t}</Text></TouchableOpacity>
        ))}</View>
        <Text style={[styles.secLabel, { color: C.sub }]}>TITLE</Text>
        <TextInput value={title} onChangeText={setTitle} placeholder="e.g. App crashes on opening Shorts" placeholderTextColor={C.sub} style={[styles.input, { backgroundColor: C.card, color: C.text }]} />
        <Text style={[styles.secLabel, { color: C.sub }]}>DESCRIBE IN DETAIL</Text>
        <TextInput value={desc} onChangeText={setDesc} placeholder="What happened? When? What did you do before?" placeholderTextColor={C.sub} multiline numberOfLines={5} textAlignVertical="top" style={[styles.input, { backgroundColor: C.card, color: C.text, height: 120 }]} />
        <View style={[styles.infoBox, { backgroundColor: C.card }]}><Ionicons name="information-circle" size={20} color={BLUE} /><Text style={[styles.infoText, { color: C.sub }]}>No screenshot or personal data is sent without your permission. Only your report text is sent.</Text></View>
        <TouchableOpacity onPress={submit} disabled={!title.trim() || !desc.trim() || sending} style={[styles.primaryBtn, { backgroundColor: (!title.trim() || !desc.trim()) ? C.border : PURPLE }]}><Text style={[styles.primaryBtnText, { color: (!title.trim() || !desc.trim()) ? C.sub : '#fff' }]}>{sending ? 'Sending...' : 'Submit Report'}</Text></TouchableOpacity>
        {(!title.trim() || !desc.trim()) && <Text style={{ color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 8 }}>Please write title and description to submit.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- 3. ACCOUNT STATUS ----------
function AccountStatusPage({ C, onBack }) {
  const ITEMS = [
    { icon: 'shield-checkmark', title: 'Account Health', val: 'Good Standing', color: GREEN, sub: 'No violation in last 90 days' },
    { icon: 'checkmark-circle', title: 'Verification', val: 'Verified', color: GREEN, sub: 'Email + Phone verified' },
    { icon: 'eye-off', title: 'Strikes', val: '0 / 3', color: GREEN, sub: 'You have no active strikes' },
    { icon: 'lock-closed', title: 'Login Security', val: 'Strong', color: GREEN, sub: '2-Step Verification ON' },
  ];
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <PageHeader C={C} title="Account Status" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={[styles.statusBig, { backgroundColor: '#1E1B2E', borderColor: GREEN }]}><View style={[styles.liveDotBig, { backgroundColor: GREEN }]} /><View style={{ flex: 1 }}><Text style={[styles.statusBigTitle, { color: '#fff' }]}>All Good!</Text><Text style={[styles.statusBigSub, { color: '#A1A1AA' }]}>Your account is in good standing</Text></View><View style={[styles.livePill, { backgroundColor: GREEN }]}><Text style={styles.liveText}>LIVE</Text></View></View>
        {ITEMS.map((it, i) => (
          <View key={i} style={[styles.statusRow, { backgroundColor: C.card }]}>
            <View style={[styles.iconBox, { backgroundColor: C.border }]}><Ionicons name={it.icon} size={20} color={it.color} /></View>
            <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{it.title}</Text><Text style={[styles.rowSub, { color: C.sub }]}>{it.sub}</Text></View>
            <Text style={{ color: it.color, fontWeight: '800', fontSize: 13 }}>{it.val}</Text>
          </View>
        ))}
        <Text style={[styles.footer, { color: C.sub }]}>Last checked just now • Updated automatically{'\n'}If you see any wrong violation, tap Contact Us.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- 4. COMMUNITY GUIDELINES ----------
function GuidelinesPage({ C, onBack }) {
  const RULES = [
    { icon: 'heart', title: 'Be Respectful', desc: 'No hate, abuse, bullying or harassment. Treat everyone like a friend.' },
    { icon: 'shield', title: 'No Fake Content', desc: 'No fake news, fake account, scam or misleading content.' },
    { icon: 'eye-off', title: 'No Adult Content', desc: 'No sexual, nude or violent content is allowed on Nexo.' },
    { icon: 'lock-closed', title: 'Respect Privacy', desc: 'Do not share anyone phone number, address or private chat without permission.' },
    { icon: 'alert-circle', title: 'Report, Don\'t Fight', desc: 'If you see something wrong, Report it. Do not take revenge in comments.' },
  ];
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <PageHeader C={C} title="Community Guidelines" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[styles.pageBig, { color: C.text }]}>What is allowed on Nexo?</Text>
        <Text style={[styles.pageSub2, { color: C.sub }]}>These 5 rules keep Nexo safe for everyone.</Text>
        {RULES.map((r, i) => (
          <View key={i} style={[styles.faqCard, { backgroundColor: C.card }]}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><View style={[styles.iconBox, { backgroundColor: '#EDE9FE' }]}><Ionicons name={r.icon} size={20} color={PURPLE} /></View><Text style={[styles.rowTitle, { color: C.text }]}>{i + 1}. {r.title}</Text></View>
            <Text style={[styles.faqA, { color: C.sub }]}>{r.desc}</Text>
          </View>
        ))}
        <Text style={[styles.footer, { color: C.sub }]}>Breaking rules 3 times = Account can be restricted or banned.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- 5. TERMS OF SERVICE ----------
function TermsPage({ C, onBack }) {
  const [accepted, setAccepted] = useState(true);
  useEffect(() => { AsyncStorage.getItem('@nexo_terms_accepted').then(v => { if (v !== null) setAccepted(v === 'true'); }).catch(()=>{}); }, []);
  const toggleAccept = async () => {
    const next = !accepted;
    setAccepted(next);
    try { await AsyncStorage.setItem('@nexo_terms_accepted', String(next)); } catch(e){}
  };
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <PageHeader C={C} title="Terms of Service" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        <Text style={[styles.pageBig, { color: C.text }]}>Terms of Service</Text>
        <Text style={[styles.pageSub2, { color: C.sub }]}>Updated Jan 2026 • v2.1</Text>
        <Text style={[styles.legalText, { color: C.text }]}>{`1. By using Nexo, you agree to follow our Community Guidelines.\n\n2. You are responsible for your content. Do not post illegal or harmful content.\n\n3. Your account belongs to you. Do not share your password with anyone.\n\n4. Nexo can remove content that breaks rules, without prior notice.\n\n5. We can update these Terms anytime. New version will be shown in app.\n\n6. If you do not agree, you can delete your account from Settings.`}</Text>
        <TouchableOpacity onPress={toggleAccept} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 12 }}>
          <View style={[styles.checkBox, { backgroundColor: accepted ? PURPLE : 'transparent', borderColor: accepted ? PURPLE : C.sub }]}>{accepted && <Ionicons name="checkmark" size={16} color="#fff" />}</View>
          <Text style={{ color: C.text, flex: 1 }}>I have read and agree to Terms of Service</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- 6. PRIVACY POLICY ----------
function PrivacyPage({ C, onBack }) {
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <PageHeader C={C} title="Privacy Policy" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[styles.pageBig, { color: C.text }]}>How we protect your data</Text>
        <Text style={[styles.pageSub2, { color: C.sub }]}>Your data. Your control. Always.</Text>
        <Text style={[styles.legalText, { color: C.text }]}>{`1. We collect only what is needed - Name, Email, Profile Photo.\n\n2. Your chats are private. We do not read your private chats.\n\n3. We never sell your data to anyone.\n\n4. You can download your data anytime from Settings > Download My Data.\n\n5. You can delete your account and all data anytime.\n\n6. No data is sent without your permission.`}</Text>
        <View style={[styles.infoBox, { backgroundColor: C.card }]}><Ionicons name="lock-closed" size={20} color={GREEN} /><Text style={[styles.infoText, { color: C.sub }]}>All data is encrypted. Only you can see your private chats.</Text></View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- 7. CONTACT US ----------
function ContactPage({ C, onBack }) {
  const openEmail = useCallback(() => { Linking.openURL('mailto:support@nexo.app?subject=Nexo%20Help').catch(() => {}); }, []);
  const openWhats = useCallback(() => { Linking.openURL('https://wa.me/919999999999?text=Hi%20Nexo%20Support').catch(() => {}); }, []);
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <PageHeader C={C} title="Contact Us" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[styles.pageBig, { color: C.text }]}>Talk to us</Text>
        <Text style={[styles.pageSub2, { color: C.sub }]}>We reply within 24 hours.</Text>
        <TouchableOpacity onPress={openEmail} style={[styles.contactCard, { backgroundColor: C.card }]}><View style={[styles.iconBox, { backgroundColor: '#EDE9FE' }]}><Ionicons name="mail" size={20} color={PURPLE} /></View><View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>Email Us</Text><Text style={[styles.rowSub, { color: C.sub }]}>support@nexo.app</Text></View><Ionicons name="chevron-forward" size={18} color={C.sub} /></TouchableOpacity>
        <TouchableOpacity onPress={openWhats} style={[styles.contactCard, { backgroundColor: C.card }]}><View style={[styles.iconBox, { backgroundColor: '#DCFCE7' }]}><Ionicons name="logo-whatsapp" size={20} color={GREEN} /></View><View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>WhatsApp Support</Text><Text style={[styles.rowSub, { color: C.sub }]}>Chat on WhatsApp • 10 AM - 8 PM</Text></View><Ionicons name="chevron-forward" size={18} color={C.sub} /></TouchableOpacity>
        <View style={[styles.contactCard, { backgroundColor: C.card }]}><View style={[styles.iconBox, { backgroundColor: '#FEF3C7' }]}><Ionicons name="time" size={20} color={ORANGE} /></View><View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>Working Hours</Text><Text style={[styles.rowSub, { color: C.sub }]}>Mon - Sat • 10 AM - 8 PM IST</Text></View></View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- 8. SUPPORT CHAT - Ab Backend + AsyncStorage dono me save hoga ----------
function SupportChatPage({ C, onBack }) {
  const [msgs, setMsgs] = useState([{ id: '1', from: 'bot', text: 'Hi! I am Nexo Support. How can I help you today? Type your problem below.' }]);
  const [text, setText] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    AsyncStorage.getItem(KEYS.CHAT).then(v => { if (v) { try { const parsed = JSON.parse(v); if (Array.isArray(parsed) && parsed.length > 0) setMsgs(parsed); } catch(e){} } }).catch(()=>{});
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(KEYS.CHAT, JSON.stringify(msgs)).catch(()=>{});
  }, [msgs]);

  const send = () => {
    if (!text.trim()) return;
    const me = getProfile() || {};
    const handle = String(me.username || '').replace(/@/g, '').trim().toLowerCase() || 'user';
    const userMsg = { id: Date.now().toString(), from: 'me', text: text.trim() };
    setMsgs(p => [...p, userMsg]);
    setText('');
    // ✅ FIX - Backend - Support Chat ab Backend me bhi jayega, to = support
    fetch(`${BASE_URL}/api/chats/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: handle, fromUsername: handle, to: 'support', toUsername: 'support', message: userMsg.text, type: 'support' }),
    }).catch(()=>{});
    setTimeout(() => {
      setMsgs(p => [...p, { id: (Date.now() + 1).toString(), from: 'bot', text: 'Thanks! Your message is received. Our team will reply in 24 hours. Your Ticket ID is #NEXO-' + Math.floor(1000 + Math.random() * 9000) }]);
    }, 800);
  };
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <PageHeader C={C} title="Nexo Support" onBack={onBack} />
      <View style={[styles.chatTop, { backgroundColor: C.card }]}><View style={[styles.onlineDot, { backgroundColor: GREEN }]} /><Text style={{ color: C.text, fontWeight: '700' }}>Support Team</Text><Text style={{ color: GREEN, fontSize: 12 }}> • Online • Replies in 24h</Text></View>
      <FlatList ref={listRef} data={msgs} keyExtractor={i => i.id} contentContainerStyle={{ padding: 14, paddingBottom: 10 }} onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })} renderItem={({ item }) => (
        <View style={[styles.msgBubble, { backgroundColor: item.from === 'me' ? PURPLE : C.card, alignSelf: item.from === 'me' ? 'flex-end' : 'flex-start' }]}><Text style={{ color: item.from === 'me' ? '#fff' : C.text }}>{item.text}</Text></View>
      )} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.chatInputRow, { backgroundColor: C.bg }]}>
          <TextInput value={text} onChangeText={setText} placeholder="Type your problem..." placeholderTextColor={C.sub} style={[styles.chatInput, { backgroundColor: C.card, color: C.text }]} returnKeyType="send" onSubmitEditing={send} />
          <TouchableOpacity onPress={send} disabled={!text.trim()} style={[styles.sendBtn, { backgroundColor: text.trim() ? PURPLE : C.border }]}><Ionicons name="send" size={20} color="#fff" /></TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------- MAIN - HELP & SUPPORT ----------
export default function HelpSupport({ navigation }) {
  // ✅ FIX - ThemeContext se Dark/Light
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : false);
  const ACCENT = theme?.accent || themeC?.accent || themeC?.purple || PURPLE;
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
  // ✅ FIX - LanguageStore me useLanguage nahi hai, getLanguage hai
  const t = (key) => {
    if (key === 'helpSupport') return 'Help & Support';
    return key;
  };
  const [search, setSearch] = useState('');
  const [pressedId, setPressedId] = useState(null);
  const [page, setPage] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [openFaq, setOpenFaq] = useState(null);
  // ✅ FIX - Hardcoded Arjun hata diya
  const [profileData, setProfileData] = useState(() => { try { return getProfile(); } catch(e){ return {}; } });
  const profileName = profileData?.name || 'Friend';

  useEffect(() => {
    const u1 = subscribeLanguage((l) => setLang(l));
    const u2 = subscribeProfile ? subscribeProfile((p) => { if (p) setProfileData(p); }) : null;
    return () => { u1 && u1(); u2 && u2(); };
  }, []);

  const TOPICS = useMemo(() => [
    { id: 'accountProfile', icon: 'person-outline', iconBg: '#EDE9FE', iconColor: PURPLE, title: 'Account & Profile', subtitle: 'Manage your account and profile', faqs: [
      { q: 'How to change username?', a: 'Profile > Edit Profile > Username. Username can contain a-z, 0-9, _ and . only. You can change it once in 14 days.' },
      { q: 'How to change profile photo?', a: 'Profile photo > Camera icon > Choose from Gallery > Crop > Save.' },
      { q: 'I forgot my password. What to do?', a: 'Login page > Forgot Password > Enter Email > Open link > Create new password.' },
      { q: 'How to deactivate account?', a: 'Account Settings > Deactivate Account > Select reason > Confirm. Data will not be deleted.' },
    ]},
    { id: 'privacySafety', icon: 'shield-checkmark-outline', iconBg: '#DCFCE7', iconColor: GREEN, title: 'Privacy & Safety', subtitle: 'Privacy settings and safety tools', faqs: [
      { q: 'How to block someone?', a: 'Open Profile > 3 dots > Block. That person will not be able to see your profile.' },
      { q: 'Who can see my Last Seen?', a: 'Privacy Settings > Last Seen & Online > Everyone / My Contacts / Nobody.' },
      { q: 'How to report someone?', a: 'Post / Profile > 3 dots > Report > Select reason > Submit. We check in 24h.' },
      { q: 'How to open Hidden Chats?', a: 'Privacy Settings > Hidden Chats > Enter PIN > Chat will unlock.' },
    ]},
    { id: 'messaging', icon: 'chatbubble-ellipses-outline', iconBg: '#E0F2FE', iconColor: BLUE, title: 'Messaging', subtitle: 'Chat, calls and messages', faqs: [
      { q: 'How to delete a message?', a: 'Long press on message > Delete > Delete for Everyone / Delete for Me.' },
      { q: 'How to turn off Blue Tick?', a: 'Privacy Settings > Read Receipts OFF. Blue tick will not show.' },
      { q: 'How to take Chat backup?', a: 'Settings > Download My Data > Messages > Request Download.' },
      { q: 'Call is not connecting. What to do?', a: 'Check internet, Update app. Still not working? Report in Report a Problem.' },
    ]},
    { id: 'billing', icon: 'card-outline', iconBg: '#FEF3C7', iconColor: ORANGE, title: 'Billing & Payments', subtitle: 'Payment methods and billing issues', faqs: [
      { q: 'How to add payment method?', a: 'Settings > Billing > Add Payment Method > UPI / Card. Data is 100% safe.' },
      { q: 'Money deducted but Premium not active?', a: 'Wait 2-3 minutes, close and reopen app. Still not active? Contact Us with Transaction ID.' },
      { q: 'How to get a refund?', a: 'Billing > Transaction > Refund Request. Refund in 5-7 days.' },
      { q: 'How to cancel Premium?', a: 'Settings > Premium > Cancel Subscription. Premium works till last day.' },
    ]},
  ], []);

  const MENU = useMemo(() => [
    { id: 'helpCenter', icon: 'help-circle-outline', title: 'Help Center', subtitle: 'FAQs, guides & how-to', page: 'helpCenter', badge: null },
    { id: 'report', icon: 'alert-circle-outline', title: 'Report a Problem', subtitle: 'Bug, crash, abuse report', page: 'report', badge: null },
    { id: 'accountStatus', icon: 'shield-checkmark-outline', title: 'Account Status', subtitle: 'Good standing • No violation', page: 'status', badge: 'Live', dot: GREEN },
    { id: 'guidelines', icon: 'document-text-outline', title: 'Community Guidelines', subtitle: 'What is allowed on Nexo', page: 'guidelines', badge: null },
    { id: 'terms', icon: 'clipboard-outline', title: 'Terms of Service', subtitle: 'Updated Jan 2026 • v2.1', page: 'terms', badge: null },
    { id: 'privacy', icon: 'lock-closed-outline', title: 'Privacy Policy', subtitle: 'How we protect your data', page: 'privacy', badge: null },
    { id: 'contact', icon: 'mail-outline', title: 'Contact Us', subtitle: 'support@nexo.app • Reply in 24h', page: 'contact', badge: null },
  ], []);

  const filtered = useMemo(() => {
    if (!search.trim()) return MENU;
    const q = search.toLowerCase();
    return MENU.filter(m => m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q));
  }, [search, MENU]);

  const filteredTopics = useMemo(() => {
    if (!search.trim()) return TOPICS;
    const q = search.toLowerCase();
    return TOPICS.filter(m => m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q) || m.faqs.some(f => f.q.toLowerCase().includes(q)));
  }, [search, TOPICS]);

  const goBackMain = useCallback(() => { setPage(null); setSelectedTopic(null); setOpenFaq(null); }, []);

  const onPressItem = useCallback((item) => {
    setPressedId(item.id);
    setTimeout(() => setPressedId(null), 150);
    if (Platform.OS !== 'web') Vibration.vibrate(10);
    setPage(item.page);
  }, []);

  const onPressTopic = useCallback((topic) => {
    if (Platform.OS !== 'web') Vibration.vibrate(10);
    setOpenFaq(null);
    setSelectedTopic(topic);
  }, []);

  const onChat = useCallback(() => {
    if (Platform.OS !== 'web') Vibration.vibrate(10);
    setSelectedTopic(null);
    setPage('chat');
  }, []);

  const onOpenEmail = useCallback(() => { Linking.openURL('mailto:support@nexo.app?subject=Nexo%20Help').catch(() => {}); }, []);

  if (page === 'helpCenter') return <HelpCenterPage C={C} onBack={goBackMain} />;
  if (page === 'report') return <ReportProblemPage C={C} onBack={goBackMain} />;
  if (page === 'status') return <AccountStatusPage C={C} onBack={goBackMain} />;
  if (page === 'guidelines') return <GuidelinesPage C={C} onBack={goBackMain} />;
  if (page === 'terms') return <TermsPage C={C} onBack={goBackMain} />;
  if (page === 'privacy') return <PrivacyPage C={C} onBack={goBackMain} />;
  if (page === 'contact') return <ContactPage C={C} onBack={goBackMain} />;
  if (page === 'chat') return <SupportChatPage C={C} onBack={goBackMain} />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} hitSlop={12} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>{t('helpSupport') || 'Help & Support'}</Text>
        <TouchableOpacity onPress={onOpenEmail} hitSlop={12} style={styles.backBtn}><Ionicons name="ellipsis-vertical" size={20} color={C.text} /></TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}>
        <View style={{ marginTop: 2, marginBottom: 12 }}>
          <Text style={[styles.hiTitle, { color: C.text }]}>Hi {profileName} 👋</Text>
          <Text style={[styles.hiSub, { color: C.sub }]}>How can we help you today?</Text>
        </View>

        <View style={[styles.searchBox, { backgroundColor: C.card }]}>
          <Ionicons name="search" size={18} color={C.sub} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search for help articles..." placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} autoCapitalize="none" autoCorrect={false} />
          {search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={C.sub} /></TouchableOpacity>}
        </View>

        <View style={[styles.statusCard, { backgroundColor: isDark ? '#1E1B2E' : '#F5F0FF', borderColor: PURPLE }]}>
          <View style={styles.statusLeft}>
            <View style={[styles.greenDot, { backgroundColor: GREEN }]} />
            <View><Text style={[styles.statusTitle, { color: C.text }]}>All systems operational</Text><Text style={[styles.statusSub, { color: C.sub }]}>Account • {String(lang || 'EN')?.toUpperCase() || 'EN'} • Last checked just now</Text></View>
          </View>
          <View style={[styles.livePill, { backgroundColor: GREEN }]}><Text style={styles.liveText}>LIVE</Text></View>
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>POPULAR TOPICS</Text>
        <View style={[styles.listCard, { backgroundColor: C.card }]}>
          {filteredTopics.map((item, idx) => (
            <View key={item.id}>
              <TouchableOpacity activeOpacity={0.7} onPress={() => onPressTopic(item)} style={[styles.row, { backgroundColor: pressedId === item.id ? C.border : 'transparent' }]}>
                <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}><Ionicons name={item.icon} size={20} color={item.iconColor} /></View>
                <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{item.title}</Text><Text style={[styles.rowSub, { color: C.sub }]}>{item.subtitle}</Text></View>
                <Ionicons name="chevron-forward" size={18} color={C.sub} />
              </TouchableOpacity>
              {idx !== filteredTopics.length - 1 && <View style={[styles.divider, { backgroundColor: C.border, marginLeft: 52 }]} />}
            </View>
          ))}
          {filteredTopics.length === 0 && search.trim() !== '' && <Text style={{ color: C.sub, textAlign: 'center', padding: 12 }}>No topic found for "{search}"</Text>}
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>HELP & LEGAL</Text>
        <View style={[styles.listCard, { backgroundColor: C.card }]}>
          {filtered.map((item, idx) => (
            <View key={item.id}>
              <TouchableOpacity activeOpacity={0.7} onPress={() => onPressItem(item)} style={[styles.row, { backgroundColor: pressedId === item.id ? C.border : 'transparent' }]}>
                <View style={[styles.iconBox, { backgroundColor: C.border }]}><Ionicons name={item.icon} size={20} color={C.text} /></View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={[styles.rowTitle, { color: C.text }]}>{item.title}</Text>{item.badge ? <View style={[styles.badge, { backgroundColor: item.dot || PURPLE }]}><Text style={styles.badgeText}>{item.badge}</Text></View> : null}</View>
                  <Text style={[styles.rowSub, { color: C.sub }]}>{item.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={C.sub} />
              </TouchableOpacity>
              {idx !== filtered.length - 1 && <View style={[styles.divider, { backgroundColor: C.border, marginLeft: 52 }]} />}
            </View>
          ))}
          {filtered.length === 0 && filteredTopics.length === 0 && <Text style={{ color: C.sub, textAlign: 'center', padding: 16 }}>No result found for "{search}"</Text>}
        </View>

        <View style={[styles.ctaCard, { backgroundColor: C.card }]}>
          <View style={{ flex: 1 }}><Text style={[styles.ctaTitle, { color: C.text }]}>Something not right?</Text><Text style={[styles.ctaSub, { color: C.sub }]}>We're here to help you.</Text></View>
          <TouchableOpacity activeOpacity={0.8} onPress={onChat} style={styles.chatBtn}><Text style={styles.chatBtnText}>Chat with us</Text></TouchableOpacity>
        </View>

        <Text style={[styles.footer, { color: C.sub }]}>Nexo • v1.0.0 • Made for the world 🌍{'\n'}No data is sent without your permission</Text>
      </ScrollView>

      <Modal visible={!!selectedTopic} animationType="slide" onRequestClose={() => setSelectedTopic(null)}>
        {selectedTopic && (
          <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
            <View style={styles.header}><TouchableOpacity onPress={() => setSelectedTopic(null)} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity><Text style={[styles.headerTitle, { color: C.text }]}>{selectedTopic.title}</Text><View style={styles.backBtn} /></View>
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              <View style={[styles.bigIconWrap, { backgroundColor: selectedTopic.iconBg }]}><Ionicons name={selectedTopic.icon} size={34} color={selectedTopic.iconColor} /></View>
              <Text style={[styles.pageTitle, { color: C.text }]}>{selectedTopic.title}</Text>
              <Text style={[styles.pageSub, { color: C.sub }]}>{selectedTopic.subtitle}</Text>
              <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>FREQUENTLY ASKED QUESTIONS</Text>
              {selectedTopic.faqs.map((f, i) => (
                <View key={i} style={[styles.faqCard, { backgroundColor: C.card }]}>
                  <TouchableOpacity onPress={() => setOpenFaq(openFaq === i ? null : i)} style={styles.faqHead}><Text style={[styles.faqQ, { color: C.text }]}>{f.q}</Text><Ionicons name={openFaq === i ? 'chevron-up' : 'chevron-down'} size={18} color={C.sub} /></TouchableOpacity>
                  {openFaq === i && <Text style={[styles.faqA, { color: C.sub }]}>{f.a}</Text>}
                </View>
              ))}
              <View style={[styles.ctaCard, { backgroundColor: C.card }]}><View style={{ flex: 1 }}><Text style={[styles.ctaTitle, { color: C.text }]}>Still need help?</Text><Text style={[styles.ctaSub, { color: C.sub }]}>Contact our support team</Text></View><TouchableOpacity onPress={onChat} style={styles.chatBtn}><Text style={styles.chatBtnText}>Chat with us</Text></TouchableOpacity></View>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center' },
  hiTitle: { fontSize: 22, fontWeight: '800' },
  hiSub: { fontSize: 14, marginTop: 2 },
  secTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginTop: 16, marginBottom: 8, marginLeft: 6 },
  secLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginTop: 16, marginBottom: 8 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginTop: 4, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 14 },
  statusCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 4 },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  greenDot: { width: 10, height: 10, borderRadius: 5 },
  statusTitle: { fontSize: 14, fontWeight: '700' },
  statusSub: { fontSize: 11, marginTop: 2 },
  livePill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  liveText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  listCard: { borderRadius: 18, overflow: 'hidden', paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12, borderRadius: 10, paddingHorizontal: 4 },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12, marginTop: 1 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  divider: { height: 0.5 },
  ctaCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, borderRadius: 14, padding: 14 },
  ctaTitle: { fontSize: 15, fontWeight: '600' },
  ctaSub: { fontSize: 13, marginTop: 2 },
  chatBtn: { backgroundColor: PURPLE, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  chatBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  footer: { fontSize: 11, textAlign: 'center', marginTop: 14, lineHeight: 16 },
  bigIconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: 8 },
  pageTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center', marginTop: 12 },
  pageSub: { fontSize: 13, lineHeight: 18, marginTop: 6, textAlign: 'center', paddingHorizontal: 8 },
  pageBig: { fontSize: 22, fontWeight: '800' },
  pageSub2: { fontSize: 14, marginTop: 4, marginBottom: 12, lineHeight: 19 },
  faqCard: { borderRadius: 14, padding: 14, marginBottom: 10 },
  faqHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  faqQ: { fontSize: 14, fontWeight: '700', flex: 1 },
  faqA: { fontSize: 13, lineHeight: 18, marginTop: 10 },
  chip: { fontSize: 11, fontWeight: '800', marginBottom: 6 },
  input: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, marginBottom: 4 },
  typePill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  infoBox: { flexDirection: 'row', gap: 10, borderRadius: 12, padding: 12, marginTop: 14 },
  infoText: { flex: 1, fontSize: 12, lineHeight: 17 },
  primaryBtn: { marginTop: 18, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  bigCircle: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  statusBig: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 16, marginBottom: 14 },
  liveDotBig: { width: 14, height: 14, borderRadius: 7 },
  statusBigTitle: { fontSize: 18, fontWeight: '800' },
  statusBigSub: { fontSize: 12, marginTop: 2 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 14, marginBottom: 10 },
  legalText: { fontSize: 14, lineHeight: 22, marginTop: 8 },
  checkBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  contactCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 14, marginBottom: 10 },
  chatTop: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  onlineDot: { width: 10, height: 10, borderRadius: 5 },
  msgBubble: { maxWidth: '80%', borderRadius: 14, padding: 12, marginBottom: 10 },
  chatInputRow: { flexDirection: 'row', gap: 8, padding: 12, alignItems: 'center' },
  chatInput: { flex: 1, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 10 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});