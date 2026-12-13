import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Switch, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { getChatMenuSettings, updateChatMute, updateChatFavourite, blockChatUser, clearChatMessages } from '../../api';

export default function ChatMenu({ visible, onClose, name, navigation, chatId, username, userId }) {
  const [muted, setMuted] = useState(false);
  const [fav, setFav] = useState(false);
  const [mediaCount, setMediaCount] = useState(0);
  const [disappearing, setDisappearing] = useState('Off');

  const theme = useTheme() || {};
  const isDark = theme.isDark === true || theme.darkMode === true || theme.dark === true;
  const ACCENT = theme.accent || theme.C?.purple || '#B026A0';

  const C = {
    bg: isDark ? '#1C1C1E' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#8A8A8A',
    border: isDark ? '#2C2C2E' : '#E5E5EA',
    icon: isDark ? '#FFFFFF' : '#111111',
    switchOff: isDark ? '#3A3A3C' : '#D1D1D6',
  };

  // ✅ FIX - chatId hi username hai, usko hi use karo
  const finalUsername = username || chatId || '';
  const finalUserId = userId || chatId || '';
  const finalName = name || finalUsername;

  useEffect(() => {
    if (visible && chatId) {
      getChatMenuSettings(chatId).then(d => {
        setMuted(d.muted || false);
        setFav(d.fav || false);
        setMediaCount(d.mediaCount || 0);
        setDisappearing(d.disappearing || 'Off');
      }).catch(() => {});
    }
  }, [visible, chatId]);

  const toggleMute = async (val) => {
    setMuted(val);
    await updateChatMute(chatId, val);
  };

  const toggleFav = async (val) => {
    setFav(val);
    await updateChatFavourite(chatId, val);
  };

  const handleBlock = () => {
    onClose();
    setTimeout(() => Alert.alert('Block', `${finalName} ko block karein?`, [
      { text: 'Cancel' },
      { text: 'Block', style: 'destructive', onPress: async () => {
        await blockChatUser(chatId);
        Alert.alert('Blocked', `${finalName} blocked ho gaya`);
      }}
    ]), 150);
  };

  const handleClear = () => {
    onClose();
    setTimeout(() => Alert.alert('Clear Chat', 'Saare messages delete kare?', [
      { text: 'Cancel' },
      { text: 'Clear', style: 'destructive', onPress: async () => {
        await clearChatMessages(chatId);
      }}
    ]), 150);
  };

  // ✅ FIX - ViewProfile ko username + userId + name sab bhejo, warna wo user dhoondh hi nahi payega aur followers 0 dikhayega
  const goTo = (screen) => {
    onClose();
    setTimeout(() => {
      if (navigation && navigation.navigate) {
        if (screen === 'ViewProfile') {
          navigation.navigate(screen, {
            name: finalName,
            username: finalUsername,
            toUsername: finalUsername,
            userId: finalUserId,
            handle: finalUsername.startsWith('@') ? finalUsername : '@' + finalUsername,
            chatId: chatId,
          });
        } else {
          navigation.navigate(screen, { name: finalName, chatId, username: finalUsername, userId: finalUserId });
        }
      }
    }, 100);
  };

  const MenuRow = ({ icon, label, right, onPress, danger }) => (
    <TouchableOpacity style={[styles.row, { borderBottomColor: C.border }]} onPress={onPress}>
      <Ionicons name={icon} size={22} color={danger ? '#FF3B30' : C.icon} />
      <Text style={[styles.label, { color: danger ? '#FF3B30' : C.text }]}>{label}</Text>
      {right ? <Text style={[styles.right, { color: C.sub }]}>{right}</Text> : null}
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <View style={[styles.menu, { backgroundColor: C.bg }]}>
          <MenuRow icon="person-circle-outline" label="View profile" onPress={() => goTo('ViewProfile')} />
          <MenuRow icon="search-outline" label="Search in chat" onPress={() => goTo('SearchInChat')} />
          <MenuRow icon="link-outline" label="Media, links and docs" right={String(mediaCount)} onPress={() => goTo('ChatMedia')} />
          <View style={[styles.row, { borderBottomColor: C.border }]}>
            <Ionicons name="notifications-off-outline" size={22} color={C.icon} />
            <Text style={[styles.label, { color: C.text }]}>Mute notifications</Text>
            <Switch value={muted} onValueChange={toggleMute} trackColor={{ false: C.switchOff, true: ACCENT }} thumbColor="#fff" />
          </View>
          <MenuRow icon="timer-outline" label="Disappearing messages" right={disappearing} onPress={() => goTo('DisappearingMessages')} />
          <MenuRow icon="chatbubble-outline" label="Chats theme" right=">" onPress={() => goTo('ChatTheme')} />
          <View style={[styles.row, { borderBottomColor: C.border }]}>
            <Ionicons name="star-outline" size={22} color={C.icon} />
            <Text style={[styles.label, { color: C.text }]}>Add to favourites</Text>
            <Switch value={fav} onValueChange={toggleFav} trackColor={{ false: C.switchOff, true: ACCENT }} thumbColor="#fff" />
          </View>
          <MenuRow icon="trash-outline" label="Clear chat" danger onPress={handleClear} />
          <MenuRow icon="ban-outline" label="Block" danger onPress={handleBlock} />
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  menu: { width: '100%', maxWidth: 380, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, elevation: 10, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, gap: 14 },
  label: { flex: 1, fontSize: 16 },
  right: { fontSize: 15 },
});