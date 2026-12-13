import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext'; // ✅ FIX - ThemeStore hata diya
import { LANGUAGES, useLanguage } from '../../LanguageStore';

export default function LanguageSettings({ navigation }) {
  // ✅ FIX - Theme ab Home / Appearance se sync hoga
  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const PURPLE = theme.accent || theme.C?.purple || '#7C3AED';
  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111', // ✅ Dark me Safed, Light me Black
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
  };
  const styles = makeStyles(isDark, PURPLE);

  const { lang, t, setLanguage, translateOn, setTranslateMessages } = useLanguage();
  const [search, setSearch] = useState('');

  const current = LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];
  const filtered = LANGUAGES.filter(l =>
    l.name.toLowerCase().includes(search.toLowerCase()) ||
    l.native.toLowerCase().includes(search.toLowerCase())
  );

  const onSelect = (code) => {
    setLanguage(code); // ✅ Bas ye, pura App auto change hoga - wapas jaane ki zarurat nahi
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>{t('language')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={[styles.topCard, { backgroundColor: C.card }]}>
        <View style={styles.topRow}>
          <Text style={[styles.topLabel, { color: C.text }]}>{t('appLanguage')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ color: C.sub, fontSize: 15 }}>{current.native}</Text>
            <Ionicons name="chevron-forward" size={18} color={C.sub} />
          </View>
        </View>
        <View style={[styles.divider, { backgroundColor: C.border }]} />
        <View style={styles.topRow}>
          <Text style={[styles.topLabel, { color: C.text }]}>{t('translateMsg')}</Text>
          <Switch value={translateOn} onValueChange={setTranslateMessages} trackColor={{ false: '#767577', true: PURPLE }} thumbColor="#fff" />
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: C.text }]}>{t('preferred')} • {LANGUAGES.length} Languages</Text>

      <View style={[styles.searchBox, { backgroundColor: C.card }]}>
        <Ionicons name="search" size={18} color={C.sub} />
        <TextInput value={search} onChangeText={setSearch} placeholder={t('search')} placeholderTextColor={C.sub} style={[styles.searchInput, { color: C.text }]} />
        {search.length > 0 && <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={C.sub} /></TouchableOpacity>}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}>
        <View style={[styles.listCard, { backgroundColor: C.card }]}>
          {filtered.map((item, idx) => {
            const isActive = lang === item.code;
            return (
              <View key={item.code}>
                <TouchableOpacity onPress={() => onSelect(item.code)} style={styles.langRow}>
                  <Text style={{ fontSize: 22 }}>{item.flag}</Text>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.langName, { color: C.text }]}>{item.name}</Text>
                    <Text style={[styles.langNative, { color: C.sub }]}>{item.native}</Text>
                  </View>
                  {isActive ? <View style={[styles.check, { backgroundColor: PURPLE }]}><Ionicons name="checkmark" size={16} color="#fff" /></View> : <Ionicons name="chevron-forward" size={18} color={C.sub} />}
                </TouchableOpacity>
                {idx !== filtered.length - 1 && <View style={[styles.divider, { backgroundColor: C.border, marginLeft: 46 }]} />}
              </View>
            );
          })}
          {filtered.length === 0 && <Text style={{ color: C.sub, textAlign: 'center', padding: 16 }}>No language found</Text>}
        </View>
        <View style={[styles.infoBox, { backgroundColor: isDark ? '#1E1B2E' : '#F5F0FF', borderColor: PURPLE }]}>
          <Ionicons name="shield-checkmark-outline" size={22} color={PURPLE} />
          <Text style={[styles.infoText, { color: isDark ? '#D8CEFF' : PURPLE }]}>{t('choose')}</Text>
        </View>
        <Text style={{ color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 10 }}>Current: {current.name} ({current.code}) • App restart ke baad bhi yahi rahegi</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE) => {
  const DS = { bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#F2F2F7', border: isDark ? '#23232E' : '#E5E5EA', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E' };
  return StyleSheet.create({
    safe: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
    headerTitle: { fontSize: 20, fontWeight: '800', color: DS.text },
    topCard: { marginHorizontal: 16, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
    topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
    topLabel: { fontSize: 15, fontWeight: '600', color: DS.text },
    divider: { height: 0.5 },
    sectionTitle: { fontSize: 15, fontWeight: '700', paddingHorizontal: 16, paddingTop: 18, paddingBottom: 10, color: DS.text },
    searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 12, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
    searchInput: { flex: 1, fontSize: 14, color: DS.text },
    listCard: { borderRadius: 16, overflow: 'hidden', paddingHorizontal: 14 },
    langRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
    langName: { fontSize: 15, fontWeight: '600', color: DS.text },
    langNative: { fontSize: 12, marginTop: 1, color: DS.sub },
    check: { width: 24, height: 24, borderRadius: 12, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center' },
    infoBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, borderWidth: 1, borderRadius: 12, padding: 14 },
    infoText: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  });
};
