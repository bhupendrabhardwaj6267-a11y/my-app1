import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDisappearingSetting, saveDisappearingSetting } from '../../api';

const OPTIONS = [
  { id: 'Off', title: 'Off', desc: "Messages don't disappear", icon: 'infinite-outline' },
  { id: '24 hours', title: '24 Hours', desc: 'Messages disappear after 24 hours', icon: 'time-outline' },
  { id: '7 days', title: '7 Days', desc: 'Messages disappear after 7 days', icon: 'calendar-outline' },
  { id: '90 days', title: '90 Days', desc: 'Messages disappear after 90 days', icon: 'hourglass-outline' },
];

export default function DisappearingMessages({ navigation, route }) {
  const name = route?.params?.name || 'global';
  const chatId = route?.params?.chatId || name;
  const themeCtx = useTheme() || {};
  const isDark = themeCtx.isDark === true || themeCtx.darkMode === true || themeCtx.dark === true;
  const ACCENT = themeCtx.accent || themeCtx.C?.purple || '#B026A0';
  const C = {
    bg: isDark ? '#000000' : '#FFFFFF',
    card: isDark ? '#1C1C1E' : '#F2F2F7',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#AAAAAA' : '#6A6A6A',
    border: isDark ? '#2C2C2E' : '#E5E5EA',
    iconBg: isDark ? '#2C2C2E' : '#E9E9EB',
    radioBorder: isDark ? '#555555' : '#C7C7CC',
    color: ACCENT,
  };

  const [sel, setSel] = useState(route?.params?.current || 'Off');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pulse] = useState(new Animated.Value(1));

  useEffect(() => {
    const load = async () => {
      try {
        const key = `@disappearing_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
        const saved = await AsyncStorage.getItem(key);
        if (saved) setSel(saved);
      } catch (e) {}
      const data = await getDisappearingSetting(chatId);
      if (data.disappearing) {
        setSel(data.disappearing);
        await AsyncStorage.setItem(`@disappearing_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`, data.disappearing);
        await AsyncStorage.setItem('@disappearing_global', data.disappearing);
      }
      setLoading(false);
    };
    load();
  }, [name, chatId]);

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.15, duration: 1200, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 1200, useNativeDriver: true }),
    ])).start();
  }, []);

  const save = async () => {
    setSaving(true);
    const res = await saveDisappearingSetting(chatId, sel);
    if (!res.success) {
      Alert.alert('Error', 'Backend se connect nahi hua, fir se try karo');
      setSaving(false);
      return;
    }
    await AsyncStorage.setItem(`@disappearing_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`, sel);
    await AsyncStorage.setItem('@disappearing_global', sel);
    setSaving(false);
    Alert.alert('Saved', `Disappearing messages: ${sel}`, [
      { text: 'OK', onPress: () => navigation?.goBack?.() }
    ]);
  };

  if (loading) {
    return <SafeAreaView style={[styles.safe, { backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }]}><ActivityIndicator size="large" color={ACCENT} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Disappearing messages</Text>
      </View>

      <View style={styles.hero}>
        <Animated.View style={[styles.heroCircle, { transform: [{ scale: pulse }], borderColor: C.color + '33' }]}>
          <View style={[styles.heroInner, { backgroundColor: C.color + '1A' }]}>
            <Ionicons name="hourglass-outline" size={52} color={C.color} />
          </View>
        </Animated.View>
        <Text style={[styles.heroTitle, { color: C.text }]}>Make messages disappear</Text>
        <Text style={[styles.heroSub, { color: C.sub }]}>When turned on, new messages will disappear after the selected time.</Text>
      </View>

      <View style={[styles.card, { backgroundColor: C.card }]}>
        {OPTIONS.map((o, i) => {
          const active = sel === o.id;
          return (
            <TouchableOpacity key={o.id} onPress={() => setSel(o.id)} activeOpacity={0.7} style={[styles.opt, i !== OPTIONS.length - 1 && { borderBottomColor: C.border, borderBottomWidth: 0.5 }]}>
              <View style={[styles.iconBox, { backgroundColor: active ? C.color + '22' : C.iconBg }]}>
                <Ionicons name={o.icon} size={20} color={active ? C.color : '#888'} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.optTitle, { color: C.text }]}>{o.title}</Text>
                <Text style={[styles.optDesc, { color: C.sub }]}>{o.desc}</Text>
              </View>
              <View style={[styles.radio, { borderColor: active ? C.color : C.radioBorder }]}>
                {active && <View style={[styles.radioDot, { backgroundColor: C.color }]} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.info}>
        <Ionicons name="shield-checkmark-outline" size={18} color="#888" />
        <Text style={[styles.infoText, { color: C.sub }]}>This only affects new messages. Old messages won't change.</Text>
      </View>

      <TouchableOpacity onPress={save} disabled={saving} style={[styles.saveBtn, { backgroundColor: C.color, opacity: saving ? 0.6 : 1 }]} activeOpacity={0.85}>
        <Text style={styles.saveText}>{saving ? 'Saving...' : `Apply • ${sel}`}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 12, gap: 10 },
  backBtn: { padding: 4 },
  title: { fontSize: 20, fontWeight: '700' },
  hero: { alignItems: 'center', paddingHorizontal: 32, paddingTop: 18, paddingBottom: 24 },
  heroCircle: { width: 118, height: 118, borderRadius: 59, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  heroInner: { width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontSize: 19, fontWeight: '700', marginTop: 18, textAlign: 'center' },
  heroSub: { fontSize: 13.5, textAlign: 'center', marginTop: 8, lineHeight: 19 },
  card: { marginHorizontal: 16, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 4 },
  opt: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  optTitle: { fontSize: 16, fontWeight: '600' },
  optDesc: { fontSize: 13, marginTop: 2 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6 },
  info: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginTop: 18 },
  infoText: { fontSize: 12.5, flex: 1, lineHeight: 17 },
  saveBtn: { marginHorizontal: 16, marginTop: 22, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});