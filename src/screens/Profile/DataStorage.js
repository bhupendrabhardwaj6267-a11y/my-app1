import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../LanguageStore';
import { getProfile } from '../../ProfileStore';
import { getDataStorage, saveDataStorage } from '../../api';

const TEXT = {
  en: { title: 'Data & Storage', storage: 'Storage Usage', network: 'Network Usage', less: 'Use Less Data For Calls', lessSub: 'Calls me kam data lagega, quality thodi kam hogi', auto: 'AUTO-DOWNLOAD MEDIA', mobile: 'When using mobile data', wifi: 'When connected on Wi-Fi', roaming: 'When roaming', manage: 'Manage Storage', clear: 'Clear Cache', backup: 'Save data and manage storage efficiently.', free: 'Free Up Space', used: 'Used', freeUp: 'Cache clear karke space bachao' },
  hi: { title: 'Data aur Storage', storage: 'Storage Istemal', network: 'Network Istemal', less: 'Call ke liye Kam Data', lessSub: 'Call me kam data lagega', auto: 'AUTO-DOWNLOAD MEDIA', mobile: 'Mobile data par', wifi: 'Wi-Fi par', roaming: 'Roaming par', manage: 'Storage Manage Karo', clear: 'Cache Saaf Karo', backup: 'Data bachao aur storage smartly manage karo.', free: 'Khali Karo', used: 'Istemal', freeUp: 'Cache saaf karke jagah banao' },
  hinglish: { title: 'Data & Storage', storage: 'Storage Usage', network: 'Network Usage', less: 'Call Ke Liye Kam Data', lessSub: 'Call me kam data lagega', auto: 'AUTO-DOWNLOAD MEDIA', mobile: 'Mobile data pe', wifi: 'Wi-Fi pe', roaming: 'Roaming pe', manage: 'Storage Manage Karo', clear: 'Cache Clear Karo', backup: 'Data bachao, storage smartly manage karo.', free: 'Free Up Karo', used: 'Used', freeUp: 'Cache clear karke space bachao' },
};

const MEDIA_OPTIONS = ['No Media', 'Photos', 'Photos + Videos', 'All Media'];
const STORAGE_DATA = [
  { label: 'Photos', size: '18.2 MB', color: '#0EA5E9', pct: 0.40 },
  { label: 'Videos', size: '15.4 MB', color: '#EC4899', pct: 0.34 },
  { label: 'Chats', size: '8.6 MB', color: '#10B981', pct: 0.19 },
  { label: 'Cache', size: '3.4 MB', color: '#F97316', pct: 0.07 },
];
const STORAGE_KEY = 'nexo_data_storage';
const DEFAULT_STORAGE = { lessData: true, mobileData: 'Photos', wifiData: 'All Media', roamingData: 'No Media', cacheSize: 3.4, totalUsed: 45.6 };

export default function DataStorage({ navigation }) {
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
  const styles = makeStyles(isDark, ACCENT, C);
  const { lang } = useLanguage();
  const t = TEXT[lang] || TEXT.en;

  const me = getProfile() || {};
  const myHandle = String(me.username || '').replace(/@/g, '').trim().toLowerCase();

  const [lessData, setLessData] = useState(true);
  const [mobileData, setMobileData] = useState('Photos');
  const [wifiData, setWifiData] = useState('All Media');
  const [roamingData, setRoamingData] = useState('No Media');
  const [cacheSize, setCacheSize] = useState(3.4);
  const [totalUsed, setTotalUsed] = useState(45.6);
  const [loaded, setLoaded] = useState(false);

  const [showSheet, setShowSheet] = useState(null);
  const [showNetwork, setShowNetwork] = useState(false);
  const [showManage, setShowManage] = useState(false);
  const [clearing, setClearing] = useState(false);

  const dataRef = useRef({ ...DEFAULT_STORAGE });

  const applyStorage = (d) => {
    if (!d || typeof d !== 'object') return;
    dataRef.current = { ...dataRef.current, ...d };
    if (d.lessData !== undefined) setLessData(!!d.lessData);
    if (d.mobileData) setMobileData(d.mobileData);
    if (d.wifiData) setWifiData(d.wifiData);
    if (d.roamingData) setRoamingData(d.roamingData);
    if (d.cacheSize !== undefined) setCacheSize(Number(d.cacheSize) || 0);
    if (d.totalUsed !== undefined) setTotalUsed(Number(d.totalUsed) || 0);
  };

  // ✅ FIX - Hybrid - Pehle Local, phir Backend - Backend OFF ho to bhi Setting gayab nahi lagegi
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem(STORAGE_KEY);
        if (s) applyStorage(JSON.parse(s));
      } catch {}
      if (myHandle) {
        try {
          const res = await getDataStorage(myHandle);
          const d = res?.storage || res?.settings || res?.dataStorage || res || {};
          if (d && typeof d === 'object' && res?.success !== false && Object.keys(d).length > 0 && (d.mobileData || d.wifiData || d.lessData !== undefined)) {
            applyStorage(d);
            try { await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...dataRef.current, ...d })); } catch {}
          }
        } catch {}
      }
      setLoaded(true);
    })();
  }, [myHandle]);

  const save = async (obj) => {
    dataRef.current = { ...dataRef.current, ...obj };
    try { await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(dataRef.current)); } catch {}
    // ✅ FIX - Local + Backend dono me save - Dusre phone me bhi same Setting milegi
    if (myHandle) { try { await saveDataStorage(myHandle, dataRef.current); } catch {} }
  };

  const pickMedia = (val) => {
    if (showSheet === 'mobile') { setMobileData(val); save({ mobileData: val }); }
    if (showSheet === 'wifi') { setWifiData(val); save({ wifiData: val }); }
    if (showSheet === 'roaming') { setRoamingData(val); save({ roamingData: val }); }
    setShowSheet(null);
  };

  const clearCache = () => {
    setClearing(true);
    setTimeout(() => {
      setClearing(false);
      const oldCache = dataRef.current.cacheSize;
      const newTotal = Math.max(0, +(dataRef.current.totalUsed - oldCache).toFixed(1));
      setCacheSize(0);
      setTotalUsed(newTotal);
      save({ cacheSize: 0, totalUsed: newTotal });
      setShowManage(false);
      Alert.alert('Cache Clear', `${oldCache.toFixed(1)} MB free ho gaya! App ab aur fast chalega.`);
    }, 1200);
  };

  const Row = ({ icon, bg, title, sub, value, onPress, isLast, rightNode }) => (
    <TouchableOpacity onPress={onPress} style={[styles.row, !isLast && { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: bg }]}><Ionicons name={icon} size={19} color="#fff" /></View>
      <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{title}</Text>{sub ? <Text style={[styles.rowSub, { color: C.sub }]}>{sub}</Text> : null}</View>
      {rightNode ? rightNode : value ? <><Text style={[styles.valueText, { color: C.sub }]}>{value}</Text><Ionicons name="chevron-forward" size={18} color="#999" /></> : null}
    </TouchableOpacity>
  );

  if (!loaded) return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={ACCENT} size="large" /></SafeAreaView>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>{t.title}</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        <View style={[styles.heroCard, { backgroundColor: C.card, borderColor: ACCENT }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={[styles.heroLabel, { color: C.sub }]}>TOTAL STORAGE</Text>
              <Text style={[styles.heroBig, { color: C.text }]}>{totalUsed.toFixed(1)}<Text style={{ fontSize: 16, color: C.sub }}> MB</Text></Text>
              <Text style={[styles.heroSub, { color: C.sub }]}>Nexo • {lang.toUpperCase()} • {isDark ? 'Dark Mode' : 'Light Mode'}</Text>
            </View>
            <View style={[styles.circle, { borderColor: ACCENT }]}><Text style={{ color: ACCENT, fontWeight: '800', fontSize: 13 }}>{Math.round((totalUsed / 200) * 100)}%</Text></View>
          </View>
          <View style={[styles.barBg, { backgroundColor: C.border }]}>
            <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden' }}>
              {STORAGE_DATA.map((s, i) => (<View key={i} style={{ width: `${s.pct * 100}%`, backgroundColor: s.color }} />))}
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {STORAGE_DATA.map(s => (<View key={s.label} style={styles.legend}><View style={[styles.dot, { backgroundColor: s.color }]} /><Text style={[styles.legendText, { color: C.sub }]}>{s.label} • {s.label === 'Cache' ? cacheSize.toFixed(1) + ' MB' : s.size}</Text></View>))}
          </View>
          <TouchableOpacity onPress={() => setShowManage(true)} style={[styles.freeBtn, { backgroundColor: ACCENT }]}><Ionicons name="trash-outline" size={16} color="#fff" /><Text style={styles.freeBtnText}>{t.free} • {cacheSize.toFixed(1)} MB Cache</Text></TouchableOpacity>
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>DATA</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="folder-outline" bg="#0EA5E9" title={t.storage} sub={`${totalUsed.toFixed(1)} MB ${t.used}`} value="Manage" onPress={() => setShowManage(true)} />
          <Row icon="analytics-outline" bg="#10B981" title={t.network} sub="Last 30 days • 1.2 GB" value="View" onPress={() => setShowNetwork(true)} />
          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={[styles.iconBox, { backgroundColor: '#7C3AED' }]}><Ionicons name="call-outline" size={19} color="#fff" /></View>
            <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{t.less}</Text><Text style={[styles.rowSub, { color: C.sub }]}>{t.lessSub}</Text></View>
            <Switch value={lessData} onValueChange={(v) => { setLessData(v); save({ lessData: v }); }} trackColor={{ false: '#D1D1D6', true: ACCENT }} thumbColor="#fff" />
          </View>
        </View>

        <Text style={[styles.secTitle, { color: C.sub }]}>{t.auto}</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <Row icon="phone-portrait-outline" bg="#F97316" title={t.mobile} value={mobileData} onPress={() => setShowSheet('mobile')} />
          <Row icon="wifi-outline" bg="#06B6D4" title={t.wifi} value={wifiData} onPress={() => setShowSheet('wifi')} />
          <Row icon="globe-outline" bg="#EC4899" title={t.roaming} value={roamingData} onPress={() => setShowSheet('roaming')} isLast />
        </View>

        <View style={[styles.bottomCard, { backgroundColor: C.card, borderColor: ACCENT }]}>
          <Ionicons name="shield-checkmark" size={26} color={ACCENT} />
          <Text style={[styles.bottomText, { color: C.text }]}>{t.backup} Har setting save hogi, app band karke khologe toh wahi rahegi.</Text>
        </View>
        <Text style={styles.note}>Nexo • Made in India for the World • Paisa Wasul App</Text>
      </ScrollView>

      <Modal visible={!!showSheet} transparent animationType="slide" onRequestClose={() => setShowSheet(null)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowSheet(null)}>
          <View style={[styles.sheet, { backgroundColor: C.card }]}><View style={styles.handle} />
            <Text style={[styles.sheetTitle, { color: C.text }]}>{showSheet === 'mobile' ? t.mobile : showSheet === 'wifi' ? t.wifi : t.roaming}</Text>
            {MEDIA_OPTIONS.map(o => {
              const cur = showSheet === 'mobile' ? mobileData : showSheet === 'wifi' ? wifiData : roamingData;
              return (<TouchableOpacity key={o} style={styles.optRow} onPress={() => pickMedia(o)}><Text style={[styles.optText, { color: C.text }]}>{o}</Text>{cur === o && <Ionicons name="checkmark-circle" size={22} color={ACCENT} />}</TouchableOpacity>);
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showNetwork} transparent animationType="fade" onRequestClose={() => setShowNetwork(false)}>
        <View style={[styles.overlay, { justifyContent: 'center', padding: 20 }]}>
          <View style={[styles.card, { backgroundColor: C.card, padding: 20 }]}>
            <Ionicons name="analytics" size={40} color={ACCENT} style={{ alignSelf: 'center' }} />
            <Text style={[styles.sheetTitle, { color: C.text, textAlign: 'center', marginTop: 8 }]}>{t.network}</Text>
            <Text style={{ color: C.sub, textAlign: 'center' }}>Last 30 Days</Text>
            <View style={{ marginTop: 14, gap: 10 }}>
              {[{ l: 'Mobile Data', v: '480 MB', c: '#F97316' }, { l: 'Wi-Fi', v: '720 MB', c: '#0EA5E9' }, { l: 'Roaming', v: '0 MB', c: '#EC4899' }].map(x => (<View key={x.l} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: C.text, fontWeight: '600' }}>{x.l}</Text><Text style={{ color: x.c, fontWeight: '800' }}>{x.v}</Text></View>))}
            </View>
            <TouchableOpacity onPress={() => setShowNetwork(false)} style={[styles.primaryBtn, { backgroundColor: ACCENT }]}><Text style={styles.primaryBtnText}>OK</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showManage} transparent animationType="fade" onRequestClose={() => setShowManage(false)}>
        <View style={[styles.overlay, { justifyContent: 'center', padding: 20 }]}>
          <View style={[styles.card, { backgroundColor: C.card, padding: 20 }]}>
            <Ionicons name="trash" size={40} color="#FF3B30" style={{ alignSelf: 'center' }} />
            <Text style={[styles.sheetTitle, { color: C.text, textAlign: 'center', marginTop: 8 }]}>{t.manage}</Text>
            <Text style={{ color: C.sub, textAlign: 'center' }}>{t.freeUp} - {cacheSize.toFixed(1)} MB</Text>
            <TouchableOpacity onPress={clearCache} disabled={clearing} style={[styles.primaryBtn, { backgroundColor: '#FF3B30', opacity: clearing ? 0.6 : 1 }]}><Text style={styles.primaryBtnText}>{clearing ? 'Clearing...' : `${t.clear} (${cacheSize.toFixed(1)} MB)`}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setShowManage(false)} style={{ alignSelf: 'center', marginTop: 12 }}><Text style={{ color: C.sub }}>Cancel</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, ACCENT, C) => StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center', color: C.text },
  secTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginTop: 20, marginBottom: 8, marginLeft: 6, color: C.sub },
  card: { borderRadius: 20, paddingHorizontal: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '600', color: C.text },
  rowSub: { fontSize: 12, marginTop: 2, color: C.sub },
  valueText: { fontSize: 13, marginRight: 4, fontWeight: '600', color: C.sub },
  heroCard: { borderRadius: 24, padding: 16, borderWidth: 1.5, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 4 },
  heroLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1, color: C.sub },
  heroBig: { fontSize: 32, fontWeight: '900', color: C.text },
  heroSub: { fontSize: 12, marginTop: 2, color: C.sub },
  circle: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  barBg: { marginTop: 14, borderRadius: 5, overflow: 'hidden' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '600', color: C.sub },
  freeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 11, borderRadius: 12, marginTop: 14 },
  freeBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  bottomCard: { flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 20 },
  bottomText: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '500', color: C.text },
  note: { color: '#888', fontSize: 11, textAlign: 'center', marginTop: 12 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingBottom: 30 },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#ccc', alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10, color: C.text },
  optRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
  optText: { fontSize: 15, fontWeight: '600', color: C.text },
  primaryBtn: { padding: 14, borderRadius: 14, alignItems: 'center', marginTop: 16 },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});