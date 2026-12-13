// src/screens/chat/DeleteChat.js - REAL DELETE - BACKEND SE BHI DELETE HOGA
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTheme, subscribe } from './ThemeStore';
import { confirmDelete, clearPendingDelete, getPendingDelete } from './ChatStore';
import { getProfile } from '../../ProfileStore';

const API_BASE = 'https://nexobackend-1.onrender.com';

export default function DeleteChat({ navigation, route }) {
  const [theme, setThemeState] = useState(() => { try { return getTheme(); } catch(e){ return { bg:'#000', card:'#1C1C1E', text:'#fff', color:'#B026A0' }; } });
  useEffect(() => { try { return subscribe(setThemeState); } catch(e){ return ()=>{}; } }, []);
  const [scale] = useState(new Animated.Value(0.8));
  const [deleting, setDeleting] = useState(false);
  const name = route?.params?.name || 'Aananya sharma';
  const count = route?.params?.count || 0;
  const isMulti = count > 0;
  const pending = getPendingDelete();

  const me = (() => { try { return getProfile(); } catch(e){ return {}; } })();
  const myUsername = String(me?.username || me?.handle || '').replace(/@/g, '').toLowerCase();
  const toUsername = String(route?.params?.toUsername || route?.params?.username || route?.params?.handle || name).replace(/@/g, '').toLowerCase();
  const messageIds = route?.params?.messageIds || pending?.messageIds || pending?.ids || [];
  const chatKey = `@chat_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

  // ✅ FIX - Yahi main bug tha. Pehle isAll pending se decide ho raha tha, jo hamesha null hota tha.
  // Ab route.params se decide hoga - messageIds hai to selected delete, nahi hai to poori chat delete
  const isAll = messageIds.length === 0 && count === 0;

  useEffect(() => { Animated.spring(scale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start(); }, []);

  // ✅ BACKEND DELETE - Yahi asli fix hai, iske bina message wapas aa jayega
  const deleteFromBackend = async (type) => {
    try {
      const mode = type === 'everyone' ? 'everyone' : 'me';
      if (isAll) {
        // Poori chat delete
        const res = await fetch(`${API_BASE}/api/chats/delete-chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: myUsername, to: toUsername, mode }),
        });
        console.log('delete-chat backend:', await res.text());
      } else if (messageIds.length > 0) {
        const res = await fetch(`${API_BASE}/api/chats/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: myUsername, to: toUsername, messageIds: messageIds.map(String), mode }),
        });
        console.log('delete backend:', await res.text());
      }
    } catch (e) { console.log('delete backend error', e); }
  };

  // ✅ LOCAL DELETE - Taaki wapas aane pe polling se wapas na aaye, deleted ids ko yaad rakho
  const deleteFromLocal = async (type) => {
    try {
      if (isAll) {
        await AsyncStorage.removeItem(chatKey);
        await AsyncStorage.setItem(chatKey, JSON.stringify([]));
        const rawList = await AsyncStorage.getItem('@myapp_chats_v1');
        if (rawList) {
          const list = JSON.parse(rawList).filter(c => String(c.name || '').toLowerCase() !== name.toLowerCase());
          await AsyncStorage.setItem('@myapp_chats_v1', JSON.stringify(list));
        }
        const rawDel = await AsyncStorage.getItem('@deleted_chats_v1');
        const del = rawDel ? JSON.parse(rawDel) : [];
        if (!del.includes(name.toLowerCase())) del.push(name.toLowerCase());
        await AsyncStorage.setItem('@deleted_chats_v1', JSON.stringify(del));
      } else if (messageIds.length > 0) {
        const raw = await AsyncStorage.getItem(chatKey);
        if (raw) {
          const msgs = JSON.parse(raw).filter(m => !messageIds.map(String).includes(String(m.id)));
          await AsyncStorage.setItem(chatKey, JSON.stringify(msgs));
        }
        // ✅ Ye sabse important hai - Deleted ids ko save karo, ChatDetail isko dekhke wapas nahi layega
        const rawDelIds = await AsyncStorage.getItem('@deleted_msg_ids_v1');
        const delIds = rawDelIds ? JSON.parse(rawDelIds) : [];
        for (const id of messageIds) {
          if (!delIds.includes(String(id))) delIds.push(String(id));
        }
        await AsyncStorage.setItem('@deleted_msg_ids_v1', JSON.stringify(delIds));
      }
      if (type === 'everyone') {
        await AsyncStorage.setItem(`@deleted_everyone_${chatKey}`, '1');
      }
    } catch (e) {}
  };

  const doDelete = (type) => {
    if (deleting) return;
    Alert.alert(
      type === 'everyone' ? 'Delete for everyone?' : 'Delete for me?',
      isAll ? 'Poori chat delete ho jayegi' : `${count || messageIds.length} messages ${type === 'everyone' ? 'sab ke liye' : 'sirf tumhare liye'} delete ho jayenge`,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => { clearPendingDelete(); } },
        { text: 'Delete', style: 'destructive', onPress: async () => {
          setDeleting(true);
          await deleteFromBackend(type);
          await deleteFromLocal(type);
          try {
            if (isAll) { confirmDelete(); }
            else {
              const p = getPendingDelete();
              if (p) { p.type = type === 'everyone' ? 'everyone' : 'me'; }
              confirmDelete();
            }
          } catch (e) {}
          clearPendingDelete();
          setDeleting(false);
          navigation?.goBack?.();
        }},
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { clearPendingDelete(); navigation?.goBack?.(); }} hitSlop={10}><Ionicons name="arrow-back" size={24} color={theme.text} /></TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>{isAll ? 'Delete chat' : `Delete ${count || messageIds.length} messages`}</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={styles.center}>
        <Animated.View style={[styles.iconWrap, { transform: [{ scale }], backgroundColor: theme.color + '22', borderColor: theme.color + '55' }]}>
          <View style={[styles.iconInner, { backgroundColor: theme.color }]}><Ionicons name="trash" size={42} color="#fff" /></View>
        </Animated.View>
        <Text style={[styles.h2, { color: theme.text }]}>{isAll ? 'Delete this chat?' : `Delete ${count || messageIds.length} messages?`}</Text>
        <Text style={styles.sub}>{isAll ? `All messages with ${name} will be removed.` : `You selected ${count || messageIds.length} messages.\nThis action cannot be undone.`}</Text>
        <View style={[styles.pill, { backgroundColor: '#FF3B30' + '1A', borderColor: '#FF3B30' + '44' }]}><Ionicons name="warning-outline" size={16} color="#FF3B30" /><Text style={styles.pillText}>This is permanent - Backend se bhi delete hoga</Text></View>
      </View>
      <View style={styles.bottom}>
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <TouchableOpacity disabled={deleting} onPress={() => doDelete('everyone')} activeOpacity={0.7} style={styles.btnRow}><Ionicons name="people-outline" size={20} color="#FF3B30" /><Text style={styles.redText}>{deleting ? 'Deleting...' : 'Delete for everyone'}</Text><Ionicons name="chevron-forward" size={18} color="#888" /></TouchableOpacity>
          <View style={styles.line} />
          <TouchableOpacity disabled={deleting} onPress={() => doDelete('me')} activeOpacity={0.7} style={styles.btnRow}><Ionicons name="person-outline" size={20} color="#FF3B30" /><Text style={styles.redText}>{deleting ? 'Deleting...' : 'Delete for me'}</Text><Ionicons name="chevron-forward" size={18} color="#888" /></TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => { clearPendingDelete(); navigation?.goBack?.(); }} style={[styles.cancelBtn, { backgroundColor: theme.color }]} activeOpacity={0.85}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 20, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  iconWrap: { width: 132, height: 132, borderRadius: 66, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  iconInner: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  h2: { fontSize: 23, fontWeight: '800', marginTop: 26, textAlign: 'center' },
  sub: { color: '#888', fontSize: 14.5, textAlign: 'center', marginTop: 10, lineHeight: 21 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 18 },
  pillText: { color: '#FF3B30', fontSize: 12.5, fontWeight: '700' },
  bottom: { paddingHorizontal: 16, paddingBottom: 20 },
  card: { borderRadius: 20, paddingHorizontal: 16, overflow: 'hidden' },
  btnRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 17, gap: 12 },
  redText: { flex: 1, color: '#FF3B30', fontSize: 16.5, fontWeight: '700' },
  line: { height: 0.5, backgroundColor: '#2C2C2E' },
  cancelBtn: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  cancelText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});