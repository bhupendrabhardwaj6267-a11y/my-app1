import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Alert, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getProfile, updateProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
// ✅ FIX - Ab naya wala function use hoga - purana updateProfileBackend nahi
// saveInterests = Backend me pakka save, getInterests = Backend se pakka load
import { saveInterests, getInterests } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';

// ✅ FIX - DEFAULT_SETS wala bug hataya - Pehle agar user sach me ye 4 select karta tha to ye usko default samajh ke khaali kar deta tha
// Ab user jo select karega wahi rahega, kuch auto-delete nahi hoga
const cleanInterests = (arr) => {
  if (!arr || !Array.isArray(arr)) return [];
  // Sirf khaali / duplicate hatayenge, sahi wali selection nahi hatayenge
  return [...new Set(arr.map(s => String(s).trim()).filter(Boolean))];
};

const ALL = [
  { name: 'Photography', icon: 'camera-outline' },
  { name: 'Travel', icon: 'walk-outline' },
  { name: 'Gaming', icon: 'game-controller-outline' },
  { name: 'Music', icon: 'musical-notes-outline' },
  { name: 'Fitness', icon: 'barbell-outline' },
  { name: 'Fashion', icon: 'shirt-outline' },
  { name: 'Technology', icon: 'hardware-chip-outline' },
  { name: 'Art', icon: 'color-palette-outline' },
  { name: 'Movies', icon: 'film-outline' },
  { name: 'Reading', icon: 'book-outline' },
  { name: 'Food', icon: 'fast-food-outline' },
  { name: 'Nature', icon: 'leaf-outline' },
  { name: 'Business', icon: 'briefcase-outline' },
  { name: 'Education', icon: 'school-outline' },
  { name: 'Sports', icon: 'football-outline' },
  { name: 'Dance', icon: 'musical-note-outline' },
  { name: 'Coding', icon: 'code-slash-outline' },
  { name: 'Design', icon: 'brush-outline' },
  { name: 'Science', icon: 'flask-outline' },
  { name: 'Pets', icon: 'paw-outline' },
];

export default function Interests({ navigation }) {
  // ✅ FIX 1 - Theme Dark / Light
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : true);
  const PURPLE = theme?.accent ?? themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const PURPLE_LIGHT = PURPLE;
  const C = { bg: isDark ? '#000000' : '#FFFFFF', card: isDark ? '#2C2C2E' : '#F2F2F7', card2: isDark ? '#1C1C1E' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#A0A0A0' : '#5A5A5E', border: isDark ? '#3A3A3E' : '#E5E5EA' };
  const styles = useMemo(() => makeStyles(isDark, PURPLE, C), [isDark, PURPLE]);

  const p = getProfile();
  const { width } = useWindowDimensions();
  const isSmall = width < 360;

  // ✅ FIX 2 - Koi default select nahi, khaali hoga jab tak user khud na chune
  const [selected, setSelected] = useState(cleanInterests(p.interests));
  const [search, setSearch] = useState('');
  const [custom, setCustom] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  // ✅ FIX - User ne haath lagaya ya nahi - agar haath lagaya to backend wala purana data uski nayi selection ko nahi udayega
  const hasTouched = useRef(false);

  // ✅ FIX - Handle - Backend ko chahiye
  const getHandle = () => {
    try {
      const prof = getProfile() || {};
      return String(prof.username || prof.handle || '').replace(/@/g, '').trim().toLowerCase();
    } catch { return ''; }
  };

  // ✅ FIX - Khulte hi Backend se interests leke aao - saveInterests wala naya function
  useEffect(() => {
    const loadFromBackend = async () => {
      const handle = getHandle();
      if (!handle) return;
      setLoading(true);
      try {
        const freshInterests = await getInterests(handle);
        // ✅ FIX - Agar user ne pehle se kuch select kar liya hai to usko mat udao
        if (hasTouched.current) return;
        if (Array.isArray(freshInterests)) {
          const cleaned = cleanInterests(freshInterests);
          setSelected(cleaned);
          // Local bhi sync kar do taaki Profile me turant dikhe
          if (cleaned.length > 0) await updateProfile({ interests: cleaned });
        }
      } catch {}
      setLoading(false);
    };
    loadFromBackend();
  }, []);

  const toggle = (name) => {
    hasTouched.current = true;
    if (selected.includes(name)) {
      setSelected(selected.filter(s => s !== name));
    } else {
      if (selected.length >= 8) { Alert.alert('Limit', 'Max 8 interests select kar sakte ho'); return; }
      setSelected([...selected, name]);
    }
  };

  const addCustom = () => {
    const t = custom.trim();
    if (!t) return;
    hasTouched.current = true;
    if (selected.find(s => s.toLowerCase() === t.toLowerCase())) { setCustom(''); return; }
    if (selected.length >= 8) { Alert.alert('Limit', 'Max 8 interests select kar sakte ho'); return; }
    setSelected([...selected, t]);
    setCustom('');
  };

  const filtered = ALL.filter(a => a.name.toLowerCase().includes(search.toLowerCase()));

  // ✅ FIX - BACKEND + LOCAL dono me save hoga - saveInterests wala naya function
  const saveAll = async () => {
    if (selected.length === 0) { Alert.alert('Select karo', 'Kam se kam 1 interest select karo'); return; }
    if (saving) return;
    setSaving(true);
    try {
      const handle = getHandle();
      if (!handle) {
        Alert.alert('Save Error', 'Login nahi mila, dobara login karo');
        setSaving(false); return;
      }
      // 1. Pehle Backend me save karo - saveInterests wala
      const res = await saveInterests(handle, selected);
      if (res && res.success === false) {
        Alert.alert('Save Error', res.message || 'Interests save nahi hue, dobara try karo');
        setSaving(false); return;
      }
      // 2. Fir Local me save karo taaki turant dikhe
      await updateProfile({ interests: selected });
      Alert.alert('Saved ✓', `${selected.length} interests save ho gaye`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('Save Error', 'Interests save nahi hue, dobara try karo');
    }
    setSaving(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="arrow-back" size={26} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, isSmall && { fontSize: 20 }]}>Interests</Text>
        <TouchableOpacity onPress={saveAll} hitSlop={10}>
          {saving ? <ActivityIndicator size="small" color={PURPLE_LIGHT} /> : <Ionicons name="checkmark" size={30} color={PURPLE_LIGHT} />}
        </TouchableOpacity>
      </View>

      <Text style={styles.sub}>Select your interests</Text>
      <Text style={styles.count}>{selected.length} / 8 Selected</Text>

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={PURPLE} />
          <Text style={{ color: C.sub, marginTop: 10 }}>Interests load ho rahe hai...</Text>
        </View>
      ) : (
      <>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={20} color={C.sub} />
        <TextInput style={styles.searchInput} value={search} onChangeText={setSearch} placeholder="Search interests..." placeholderTextColor={C.sub} />
        {search ? <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={20} color={C.sub} /></TouchableOpacity> : null}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 20 }}>
        {selected.length > 0 && (
          <View style={styles.selectedWrap}>
            {selected.map(s => (
              <TouchableOpacity key={s} style={styles.chip} onPress={() => toggle(s)}>
                <Text style={styles.chipText}>{s} ✕</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.grid}>
          {filtered.map(item => {
            const isOn = selected.includes(item.name);
            return (
              <TouchableOpacity
                key={item.name}
                activeOpacity={0.7}
                onPress={() => toggle(item.name)}
                style={[styles.card, isOn ? styles.cardOn : styles.cardOff, isSmall && { paddingVertical: 12 }]}
              >
                <Ionicons name={item.icon} size={22} color={isOn ? '#fff' : C.text} />
                <Text style={[styles.cardText, { color: isOn ? '#fff' : C.text }]}>{item.name}</Text>
                {isOn && <Ionicons name="checkmark-circle" size={18} color="#fff" style={{ marginLeft: 'auto' }} />}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.customBox}>
          <TextInput style={styles.customInput} value={custom} onChangeText={setCustom} placeholder="Apna interest likho - e.g. Vlogging" placeholderTextColor={C.sub} onSubmitEditing={addCustom} />
          <TouchableOpacity style={styles.customBtn} onPress={addCustom}>
            <Text style={styles.customBtnText}>+ Add</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={saveAll} disabled={saving}>
          <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
        </TouchableOpacity>
      </ScrollView>
      </>
      )}
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  title: { color: C.text, fontSize: 22, fontWeight: '800', flex: 1, textAlign: 'center' },
  sub: { color: C.sub, fontSize: 15, textAlign: 'center', marginTop: 2 },
  count: { color: PURPLE, fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 6, marginBottom: 12 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.card2, marginHorizontal: 16, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: C.border },
  searchInput: { flex: 1, color: C.text, fontSize: 15 },
  selectedWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { backgroundColor: PURPLE, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  chipText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 16, borderRadius: 12, borderWidth: 1 },
  cardOn: { backgroundColor: PURPLE, borderColor: PURPLE },
  cardOff: { backgroundColor: C.card, borderColor: C.border },
  cardText: { color: C.text, fontSize: 15, fontWeight: '600' },
  customBox: { flexDirection: 'row', gap: 8, marginTop: 16 },
  customInput: { flex: 1, backgroundColor: C.card2, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, color: C.text, borderWidth: 1, borderColor: C.border },
  customBtn: { backgroundColor: PURPLE, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  customBtnText: { color: '#fff', fontWeight: '800' },
  saveBtn: { backgroundColor: PURPLE, paddingVertical: 15, borderRadius: 16, alignItems: 'center', marginTop: 16, shadowColor: PURPLE, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});