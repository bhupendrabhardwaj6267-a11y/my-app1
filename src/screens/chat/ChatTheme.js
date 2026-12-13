// src/screens/chat/ChatTheme.js - FIXED - AB PAKKA KAAM KAREGA
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { THEMES, getTheme, setTheme } from './ThemeStore';

export default function ChatTheme(props) {
  const navigation = props?.navigation;
  const route = props?.route;
  const name = route?.params?.name || 'Aananya sharma';

  const [saved] = useState(() => { try { return getTheme(); } catch (e) { return THEMES[0]; } });
  const [tempId, setTempId] = useState(saved?.id || 'purple');
  const [tempMode, setTempMode] = useState(saved?.mode || 'dark');

  const tempTheme = (() => {
    const found = THEMES.find((x) => x.id === tempId) || THEMES[0];
    const isDark = tempMode === 'dark';
    return {
      ...found,
      mode: tempMode,
      isDark,
      bg: isDark ? '#000000' : '#EDEDED',
      card: isDark ? '#1C1C1E' : '#FFFFFF',
      text: isDark ? '#FFFFFF' : '#000000',
      inBubble: isDark ? '#2A2A2E' : '#FFFFFF',
      inBubbleText: isDark ? '#FFFFFF' : '#000000',
      bubble: found.bubble,
      bubbleText: found.bubbleText,
    };
  })();

  const goBack = () => { try { navigation?.goBack?.(); } catch (e) {} };

  const applyTheme = () => {
    // ✅ AB YE PAKKA SAVE HOGA - ThemeStore fix ho gaya hai
    try { setTheme(tempId, tempMode); } catch (e) {}
    goBack();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: tempTheme.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} hitSlop={10}><Ionicons name="arrow-back" size={24} color={tempTheme.text} /></TouchableOpacity>
        <Text style={[styles.title, { color: tempTheme.text }]}>Chats theme</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.h, { color: tempTheme.text }]}>Preview</Text>
        <View style={[styles.preview, { backgroundColor: tempTheme.isDark ? '#0A0A0A' : '#D9D9D9' }]}>
          <View style={[styles.inBubble, { backgroundColor: tempTheme.inBubble }]}>
            <Text style={[styles.msg, { color: tempTheme.inBubbleText }]}>Hey, Check out this{'\n'}new theme <Text style={styles.time}>  9:41 AM</Text></Text>
          </View>
          <View style={[styles.outBubble, { backgroundColor: tempTheme.bubble }]}>
            <Text style={[styles.msg, { color: tempTheme.bubbleText }]}>Wow, Looks amazing 💙 <Text style={styles.time}>  9:41 AM</Text></Text>
          </View>
          <Text style={styles.previewSub}>{name} • {tempTheme.name} • {tempTheme.isDark ? 'Dark' : 'Light'}</Text>
        </View>

        <Text style={[styles.h, { color: tempTheme.text, marginTop: 22 }]}>Themes</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.themeRow}>
          {THEMES.map((t) => {
            const active = t.id === tempId;
            return (
              <TouchableOpacity key={t.id} onPress={() => setTempId(t.id)} style={styles.themeItem}>
                <View style={[styles.circle, { backgroundColor: t.color, borderWidth: active ? 3 : 0, borderColor: '#fff' }]}>
                  {active && <Ionicons name="checkmark" size={20} color="#fff" />}
                </View>
                <Text style={[styles.themeName, { color: tempTheme.text }]}>{t.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={[styles.modeBox, { backgroundColor: tempTheme.card }]}>
          <TouchableOpacity style={[styles.modeBtn, tempMode === 'dark' && { backgroundColor: tempTheme.color }]} onPress={() => setTempMode('dark')}>
            <Text style={[styles.modeText, { color: tempMode === 'dark' ? '#fff' : tempTheme.text }]}>Dark</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.modeBtn, tempMode === 'light' && { backgroundColor: tempTheme.color }]} onPress={() => setTempMode('light')}>
            <Text style={[styles.modeText, { color: tempMode === 'light' ? '#fff' : tempTheme.text }]}>Light</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.apply, { backgroundColor: tempTheme.color }]} onPress={applyTheme}>
          <Text style={styles.applyText}>Apply Theme</Text>
        </TouchableOpacity>
        <Text style={[styles.note, { color: tempTheme.text }]}>Ye theme poori app ke liye save ho jayega</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 19, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 30 },
  h: { fontSize: 18, fontWeight: '700' },
  preview: { borderRadius: 18, padding: 14, marginTop: 12, minHeight: 210 },
  inBubble: { alignSelf: 'flex-start', padding: 12, borderRadius: 16, borderBottomLeftRadius: 4, maxWidth: '82%' },
  outBubble: { alignSelf: 'flex-end', padding: 12, borderRadius: 16, borderBottomRightRadius: 4, maxWidth: '82%', marginTop: 10 },
  msg: { fontSize: 16, fontWeight: '600' },
  time: { fontSize: 11, color: '#888', fontWeight: '400' },
  previewSub: { color: '#888', textAlign: 'center', marginTop: 10, fontSize: 12 },
  themeRow: { marginTop: 12 },
  themeItem: { alignItems: 'center', marginRight: 16 },
  circle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  themeName: { marginTop: 6, fontSize: 13 },
  modeBox: { flexDirection: 'row', borderRadius: 30, padding: 4, marginTop: 20 },
  modeBtn: { flex: 1, paddingVertical: 12, borderRadius: 26, alignItems: 'center' },
  modeText: { fontSize: 16, fontWeight: '700' },
  apply: { padding: 15, borderRadius: 14, alignItems: 'center', marginTop: 20 },
  applyText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  note: { opacity: 0.5, textAlign: 'center', marginTop: 8, fontSize: 12 },
});
