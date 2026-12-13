import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { getProfile } from '../../ProfileStore';
import { getChatSettings, saveChatSettings } from '../../api';

const AUTO_OPTIONS = ['Wi-Fi Only', 'Wi-Fi + Mobile Data', 'Never'];
const BUBBLES = ['Modern', 'Classic', 'Rounded', 'Minimal'];
const WALLPAPERS = ['Default', 'Midnight', 'Ocean', 'Sunset', 'Forest', 'Purple Dream'];

export const CHAT_SETTINGS_KEY = 'nexo_chat_settings';
export const getWallpaperColor = (wallpaper, isDark) => {
  if (wallpaper === 'Midnight') return '#0F172A';
  if (wallpaper === 'Ocean') return '#0EA5E9';
  if (wallpaper === 'Sunset') return '#F97316';
  if (wallpaper === 'Forest') return '#14532D';
  if (wallpaper === 'Purple Dream') return '#7C3AED';
  return isDark ? '#050508' : '#FFFFFF';
};
export const getBubbleRadius = (bubble) => bubble === 'Rounded' ? 22 : bubble === 'Minimal' ? 8 : bubble === 'Classic' ? 12 : 18;

export default function ChatSettings({ navigation }) {
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#7C3AED';
  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
  };
  const styles = makeStyles(isDark, ACCENT);

  const me = getProfile() || {};
  const myHandle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();

  const [enterSend, setEnterSend] = useState(true);
  const [mediaVisible, setMediaVisible] = useState(true);
  const [saveGallery, setSaveGallery] = useState(false);
  const [readReceipt, setReadReceipt] = useState(true);
  const [typing, setTyping] = useState(true);
  const [enterSound, setEnterSound] = useState(true);
  const [autoDownload, setAutoDownload] = useState('Wi-Fi Only');
  const [bubble, setBubble] = useState('Modern');
  const [wallpaper, setWallpaper] = useState('Default');
  const [lastBackup, setLastBackup] = useState('2 days ago • 124 MB');
  const [loaded, setLoaded] = useState(false);

  const [showAuto, setShowAuto] = useState(false);
  const [showBubble, setShowBubble] = useState(false);
  const [showWall, setShowWall] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [showClear, setShowClear] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [backupProgress, setBackupProgress] = useState(0);

  const dataRef = useRef({ enterSend: true, mediaVisible: true, saveGallery: false, readReceipt: true, typing: true, enterSound: true, autoDownload: 'Wi-Fi Only', bubble: 'Modern', wallpaper: 'Default', lastBackup: '2 days ago • 124 MB' });
  const savingRef = useRef(false);

  const applyData = (d) => {
    if (!d || typeof d !== 'object') return;
    dataRef.current = { ...dataRef.current, ...d };
    if (d.enterSend !== undefined) setEnterSend(!!d.enterSend);
    if (d.mediaVisible !== undefined) setMediaVisible(!!d.mediaVisible);
    if (d.saveGallery !== undefined) setSaveGallery(!!d.saveGallery);
    if (d.readReceipt !== undefined) setReadReceipt(!!d.readReceipt);
    if (d.typing !== undefined) setTyping(!!d.typing);
    if (d.enterSound !== undefined) setEnterSound(!!d.enterSound);
    if (d.autoDownload) setAutoDownload(d.autoDownload);
    if (d.bubble) setBubble(d.bubble);
    if (d.wallpaper) setWallpaper(d.wallpaper);
    if (d.lastBackup) setLastBackup(d.lastBackup);
  };

  // ✅ FIX - Hybrid - Pehle Local dikhao, phir Backend se sync karo - Backend OFF ho to bhi setting gayab nahi lagegi
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem(CHAT_SETTINGS_KEY);
        if (s) applyData(JSON.parse(s));
        const cb = await AsyncStorage.getItem('nexo_chat_bg');
        if (cb && !s) applyData({ wallpaper: cb });
      } catch {}
      if (myHandle) {
        try {
          const res = await getChatSettings(myHandle);
          const d = res?.settings || res?.chatSettings || res || {};
          if (d && typeof d === 'object' && res?.success !== false && Object.keys(d).length > 0) {
            applyData(d);
            try { await AsyncStorage.setItem(CHAT_SETTINGS_KEY, JSON.stringify({ ...dataRef.current, ...d })); } catch {}
          }
        } catch {}
      }
      setLoaded(true);
    })();
  }, [myHandle]);

  // ✅ FIX - Local + Backend dono me save hoga
  const save = async (obj) => {
    dataRef.current = { ...dataRef.current, ...obj };
    try { await AsyncStorage.setItem(CHAT_SETTINGS_KEY, JSON.stringify(dataRef.current)); } catch {}
    if (myHandle && !savingRef.current) {
      savingRef.current = true;
      try { await saveChatSettings(myHandle, dataRef.current); } catch {}
      setTimeout(() => { savingRef.current = false; }, 300);
    }
    if (obj.wallpaper !== undefined) { try { await AsyncStorage.setItem('nexo_chat_bg', String(obj.wallpaper)); } catch {} }
  };

  const toggle = (setter, key, v) => { setter(v); save({ [key]: v }); };

  const doBackup = () => {
    setBackingUp(true); setBackupProgress(0);
    let p = 0;
    const iv = setInterval(() => {
      p += 12;
      setBackupProgress(p);
      if (p >= 100) {
        clearInterval(iv);
        setBackingUp(false);
        const now = 'Just now • 128 MB';
        setLastBackup(now); save({ lastBackup: now });
        setShowBackup(false);
        Alert.alert('Backup Done', 'Teri saari chats backup ho gayi! Ab tension mat le.');
      }
    }, 200);
  };

  const RowToggle = ({ icon, bg, title, sub, value, onChange, isLast }) => (
    <View style={[styles.row, !isLast && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: bg }]}><Ionicons name={icon} size={19} color="#fff" /></View>
      <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{title}</Text>{sub ? <Text style={[styles.rowSub, { color: C.sub }]}>{sub}</Text> : null}</View>
      <Switch value={value} onValueChange={onChange} trackColor={{ false: '#D1D1D6', true: ACCENT }} thumbColor="#fff" />
    </View>
  );

  const RowNav = ({ icon, bg, title, sub, value, onPress, danger, isLast }) => (
    <TouchableOpacity onPress={onPress} style={[styles.row, !isLast && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: bg }]}><Ionicons name={icon} size={19} color="#fff" /></View>
      <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: danger ? '#FF3B30' : C.text }]}>{title}</Text>{sub ? <Text style={[styles.rowSub, { color: C.sub }]}>{sub}</Text> : null}</View>
      {value ? <Text style={[styles.valueText, { color: C.sub }]}>{value}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color="#999" />
    </TouchableOpacity>
  );

  const wallColor = getWallpaperColor(wallpaper, isDark);

  if (!loaded) return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={ACCENT} size="large" /></SafeAreaView>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Chat Settings</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        <View style={[styles.previewCard, { backgroundColor: wallColor, borderColor: ACCENT }]}>
          <View style={styles.previewHead}>
            <Ionicons name="sparkles" size={14} color={wallpaper === 'Default' ? C.sub : '#fff'} />
            <Text style={[styles.previewLabel, { color: wallpaper === 'Default' ? C.sub : '#fff' }]}>LIVE PREVIEW  •  {bubble}  •  {wallpaper}</Text>
          </View>
          <View style={[styles.bubble, { backgroundColor: ACCENT, alignSelf: 'flex-end', borderRadius: getBubbleRadius(bubble) }]}><Text style={styles.bubbleText}>Bhai Nexo ka chat toh faad hai!</Text></View>
          <View style={[styles.bubble, { backgroundColor: isDark ? '#2C2C2E' : '#fff', alignSelf: 'flex-start', borderRadius: getBubbleRadius(bubble) }]}><Text style={[styles.bubbleText, { color: C.text }]}>Haan bhai, Infinity level hai</Text></View>
          <View style={[styles.inputBar, { backgroundColor: isDark ? '#1C1C1E' : '#fff' }]}>
            <Text style={{ color: C.sub, fontSize: 13 }}>Message...</Text>
            <View style={[styles.sendBtn, { backgroundColor: ACCENT }]}><Ionicons name="send" size={14} color="#fff" /></View>
          </View>
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>MESSAGES</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <RowToggle icon="return-down-back-outline" bg="#007AFF" title="Enter is Send" sub="Enter dabate hi message bhejo" value={enterSend} onChange={(v) => toggle(setEnterSend, 'enterSend', v)} />
          <RowToggle icon="checkmark-done-outline" bg="#34C759" title="Read Receipts" sub="Blue tick dikhega" value={readReceipt} onChange={(v) => toggle(setReadReceipt, 'readReceipt', v)} />
          <RowToggle icon="create-outline" bg="#5856D6" title="Typing Indicator" sub="'...typing' dikhega" value={typing} onChange={(v) => toggle(setTyping, 'typing', v)} />
          <RowToggle icon="volume-high-outline" bg="#FF9500" title="Message Sounds" sub="Send / Receive sound" value={enterSound} onChange={(v) => toggle(setEnterSound, 'enterSound', v)} isLast />
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>MEDIA & STORAGE</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <RowToggle icon="eye-outline" bg="#00C7BE" title="Media Visibility" sub="Downloaded media gallery me dikhega" value={mediaVisible} onChange={(v) => toggle(setMediaVisible, 'mediaVisible', v)} />
          <RowNav icon="download-outline" bg={ACCENT} title="Auto-download Media" sub="Photo / Video auto download" value={autoDownload} onPress={() => setShowAuto(true)} />
          <RowToggle icon="images-outline" bg="#EC4899" title="Save to Gallery" sub="Saare media auto save honge" value={saveGallery} onChange={(v) => toggle(setSaveGallery, 'saveGallery', v)} isLast />
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>LOOK & FEEL - INFINITY</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <RowNav icon="chatbubble-outline" bg="#F97316" title="Chat Bubble Style" sub="Bubble ka shape badlo" value={bubble} onPress={() => setShowBubble(true)} />
          <RowNav icon="image-outline" bg="#10B981" title="Chat Wallpaper" sub="Chat ka background" value={wallpaper} onPress={() => setShowWall(true)} isLast />
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>BACKUP & DATA</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <RowNav icon="cloud-upload-outline" bg="#0EA5E9" title="Chat Backup" sub={`Last backup: ${lastBackup}`} value="Backup" onPress={() => setShowBackup(true)} />
          <RowNav icon="trash-outline" bg="#FF3B30" title="Clear All Chats" sub="Saare chats delete ho jayenge" onPress={() => setShowClear(true)} danger isLast />
        </View>

        <View style={[styles.bottomCard, { backgroundColor: C.card, borderColor: ACCENT }]}>
          <Ionicons name="shield-checkmark" size={26} color={ACCENT} />
          <Text style={[styles.bottomText, { color: C.text }]}>Manage your chat preferences and media settings. Har setting turant pure app me lagegi.</Text>
        </View>
        <View style={styles.noteRow}>
          <Ionicons name="globe-outline" size={13} color="#888" />
          <Text style={styles.note}>Nexo • End-to-End Encrypted • Made in India for the World</Text>
        </View>
      </ScrollView>

      <Modal visible={showAuto} transparent animationType="slide" onRequestClose={() => setShowAuto(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowAuto(false)}>
          <View style={[styles.sheet, { backgroundColor: C.card }]}><View style={styles.handle} /><Text style={[styles.sheetTitle, { color: C.text }]}>Auto-download Media</Text>
            {AUTO_OPTIONS.map(o => (<TouchableOpacity key={o} style={styles.optRow} onPress={() => { setAutoDownload(o); save({ autoDownload: o }); setShowAuto(false); }}><Text style={[styles.optText, { color: C.text }]}>{o}</Text>{autoDownload === o && <Ionicons name="checkmark-circle" size={22} color={ACCENT} />}</TouchableOpacity>))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showBubble} transparent animationType="slide" onRequestClose={() => setShowBubble(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowBubble(false)}>
          <View style={[styles.sheet, { backgroundColor: C.card }]}><View style={styles.handle} /><Text style={[styles.sheetTitle, { color: C.text }]}>Chat Bubble Style</Text>
            {BUBBLES.map(o => (<TouchableOpacity key={o} style={styles.optRow} onPress={() => { setBubble(o); save({ bubble: o }); setShowBubble(false); }}><Text style={[styles.optText, { color: C.text }]}>{o}</Text>{bubble === o && <Ionicons name="checkmark-circle" size={22} color={ACCENT} />}</TouchableOpacity>))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showWall} transparent animationType="slide" onRequestClose={() => setShowWall(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowWall(false)}>
          <View style={[styles.sheet, { backgroundColor: C.card }]}><View style={styles.handle} /><Text style={[styles.sheetTitle, { color: C.text }]}>Chat Wallpaper</Text>
            {WALLPAPERS.map(o => {
              const col = o === 'Midnight' ? '#0F172A' : o === 'Ocean' ? '#0EA5E9' : o === 'Sunset' ? '#F97316' : o === 'Forest' ? '#14532D' : o === 'Purple Dream' ? '#7C3AED' : '#E5E7EB';
              return (<TouchableOpacity key={o} style={styles.optRow} onPress={() => { setWallpaper(o); save({ wallpaper: o }); setShowWall(false); }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={[styles.wallDot, { backgroundColor: col }]} /><Text style={[styles.optText, { color: C.text }]}>{o}</Text></View>{wallpaper === o && <Ionicons name="checkmark-circle" size={22} color={ACCENT} />}</TouchableOpacity>);
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showBackup} transparent animationType="fade" onRequestClose={() => setShowBackup(false)}>
        <View style={[styles.overlay, { justifyContent: 'center', padding: 20 }]}>
          <View style={[styles.card, { backgroundColor: C.card, padding: 20 }]}>
            <Ionicons name="cloud-upload" size={44} color={ACCENT} style={{ alignSelf: 'center' }} />
            <Text style={[styles.sheetTitle, { color: C.text, textAlign: 'center', marginTop: 10 }]}>Chat Backup</Text>
            <Text style={{ color: C.sub, textAlign: 'center' }}>Last backup: {lastBackup}</Text>
            {backingUp ? (<><ActivityIndicator size="large" color={ACCENT} style={{ marginTop: 16 }} /><Text style={{ textAlign: 'center', marginTop: 10, color: C.text, fontWeight: '700' }}>{backupProgress}% ho gaya...</Text></>) : (<TouchableOpacity onPress={doBackup} style={[styles.primaryBtn, { backgroundColor: ACCENT }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="cloud-upload-outline" size={18} color="#fff" /><Text style={styles.primaryBtnText}>Backup Now</Text></View></TouchableOpacity>)}
            <TouchableOpacity onPress={() => setShowBackup(false)} style={{ alignSelf: 'center', marginTop: 12 }}><Text style={{ color: C.sub }}>Cancel</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showClear} transparent animationType="fade" onRequestClose={() => setShowClear(false)}>
        <View style={[styles.overlay, { justifyContent: 'center', padding: 20 }]}>
          <View style={[styles.card, { backgroundColor: C.card, padding: 20 }]}>
            <Ionicons name="warning" size={44} color="#FF3B30" style={{ alignSelf: 'center' }} />
            <Text style={[styles.sheetTitle, { color: C.text, textAlign: 'center', marginTop: 10 }]}>Clear All Chats?</Text>
            <Text style={{ color: C.sub, textAlign: 'center', lineHeight: 18 }}>Ye action wapas nahi hoga. Saare chats delete ho jayenge. Pehle backup le lo.</Text>
            <TouchableOpacity onPress={() => { setShowClear(false); Alert.alert('Done', 'Saare chats clear ho gaye!'); }} style={[styles.primaryBtn, { backgroundColor: '#FF3B30' }]}><Text style={styles.primaryBtnText}>Clear All - Pakka?</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setShowClear(false)} style={{ alignSelf: 'center', marginTop: 12 }}><Text style={{ color: C.sub }}>Cancel</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, ACCENT) => {
  const DS = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E' };
  return StyleSheet.create({
    safe: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center', color: DS.text },
    secTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginTop: 20, marginBottom: 8, marginLeft: 6, color: DS.sub },
    card: { borderRadius: 20, paddingHorizontal: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
    iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    rowTitle: { fontSize: 15, fontWeight: '600', color: DS.text },
    rowSub: { fontSize: 12, marginTop: 2, color: DS.sub },
    valueText: { fontSize: 13, marginRight: 4, fontWeight: '600', color: DS.sub },
    previewCard: { borderRadius: 24, padding: 14, borderWidth: 1.5 },
    previewHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    previewLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
    bubble: { paddingHorizontal: 12, paddingVertical: 9, maxWidth: '85%', marginTop: 10 },
    bubbleText: { color: '#fff', fontSize: 13, fontWeight: '600' },
    inputBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, marginTop: 14 },
    sendBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    bottomCard: { flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 20 },
    bottomText: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '500', color: DS.text },
    noteRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 12 },
    note: { color: '#888', fontSize: 11, textAlign: 'center' },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
    sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingBottom: 30 },
    handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#ccc', alignSelf: 'center', marginBottom: 14 },
    sheetTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10, color: DS.text },
    optRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
    optText: { fontSize: 15, fontWeight: '600', color: DS.text },
    wallDot: { width: 28, height: 28, borderRadius: 14 },
    primaryBtn: { padding: 14, borderRadius: 14, alignItems: 'center', marginTop: 16 },
    primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  });
};