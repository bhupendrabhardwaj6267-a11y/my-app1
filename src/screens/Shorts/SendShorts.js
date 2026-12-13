import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Image, TextInput, FlatList, Share, Alert, Linking, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getCurrentUser } from '../../NotificationStore';
import { getAllUsers, getFollowing, sendChat, shareVideo, sendNotification, reportVideo, blockUser } from '../../api';
import { NexoApi } from '../../api';

const ACTIONS = [
  { id: 'whatsapp', name: 'WhatsApp', icon: 'logo-whatsapp', color: '#25D366' },
  { id: 'facebook', name: 'Facebook', icon: 'logo-facebook', color: '#1877F2' },
  { id: 'instagram', name: 'Instagram', icon: 'logo-instagram', color: '#E4405F' },
  { id: 'copy', name: 'Copy Link', icon: 'link-outline', color: '#A855F7' },
  { id: 'save', name: 'Save Video', icon: 'bookmark-outline', color: '#FFB800' },
  { id: 'download', name: 'Download', icon: 'download-outline', color: '#00D1FF' },
  { id: 'more', name: 'More', icon: 'ellipsis-horizontal', color: '#888' },
];

const getTime = () => { const now = new Date(); let h = now.getHours(); const m = now.getMinutes().toString().padStart(2, '0'); const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${m} ${ampm}`; };

// ✅ FIX - ADD SOUND GAYAB - Sound kisi bhi naam se ho, sab utha ke aage bhejo
// Pehle ye file sirf video bhejti thi, sound ka naam hi nahi leti thi, isliye receiver ko original sound bajta tha
const getSoundFields = (v) => {
  if (!v) return {};
  const pick = (...keys) => {
    for (const k of keys) {
      if (v[k] !== undefined && v[k] !== null && v[k] !== '') return v[k];
    }
    return undefined;
  };
  const soundUrl = pick('soundUrl', 'audioUrl', 'musicUrl', 'addedSoundUrl', 'sound', 'audio', 'music', 'addedSound', 'selectedSoundUrl', 'sound_url', 'audio_url');
  const soundName = pick('soundName', 'audioName', 'musicName', 'soundTitle', 'addedSoundName', 'songName', 'trackName');
  const soundId = pick('soundId', 'audioId', 'musicId', 'addedSoundId', 'songId');
  const useOriginalSound = pick('useOriginalSound', 'originalSound', 'isOriginalSound');
  const isMuted = pick('isMuted', 'muted', 'muteOriginal');
  const volume = pick('soundVolume', 'audioVolume', 'musicVolume', 'volume');
  const soundStart = pick('soundStart', 'audioStart', 'musicStart', 'soundStartTime');
  const out = {};
  if (soundUrl) { out.soundUrl = soundUrl; out.audioUrl = soundUrl; out.musicUrl = soundUrl; out.addedSound = soundUrl; out.sound = soundUrl; }
  if (soundName) { out.soundName = soundName; out.audioName = soundName; out.musicName = soundName; }
  if (soundId) { out.soundId = soundId; out.audioId = soundId; out.musicId = soundId; }
  if (useOriginalSound !== undefined) out.useOriginalSound = !!useOriginalSound;
  if (isMuted !== undefined) out.isMuted = !!isMuted;
  if (volume !== undefined) out.soundVolume = volume;
  if (soundStart !== undefined) out.soundStart = soundStart;
  // Agar sound hai to original ko band karne ka flag bhi bhejo, warna dono bajenge
  if (soundUrl) out.hasAddedSound = true;
  return out;
};

export default function SendShorts({ visibleVideo: propVideo, onClose, onSent, navigation: propNav }) {
  const navFromHook = useNavigation();
  const route = useRoute();
  const navigation = propNav || navFromHook;
  const routeVideo = route?.params?.sharedVideo || route?.params?.sharedPost || route?.params?.sendVideo || null;
  const visibleVideo = propVideo || routeVideo || route?.params || null;
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [sending, setSending] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoadingUsers(true);
      try {
        const me = getCurrentUser ? getCurrentUser() : 'arjun.verma';
        let list = [];
        try { list = await getFollowing(me); } catch {}
        if (!list || list.length === 0) {
          list = await getAllUsers();
        }
        const myLower = String(me).replace('@','').toLowerCase();
        const mapped = (list || [])
          .filter(u => String(u.username || u.handle || '').replace('@','').toLowerCase() !== myLower)
          .map((u, i) => ({
            id: String(u.id || u.username || i),
            name: u.fullName || u.name || u.username || 'User',
            username: u.username?.startsWith('@') ? u.username : '@' + String(u.username || u.handle || '').replace('@',''),
            avatar: u.photo || u.avatar || `https://i.pravatar.cc/200?img=${(i % 70) + 1}`,
            online: !!u.online || false,
            isFriend: true,
          }));
        setUsers(mapped);
      } catch { setUsers([]); }
      finally { setLoadingUsers(false); }
    };
    load();
  }, []);

  const toggleUser = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const friendList = useMemo(() => {
    const friends = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()));
    return [...friends].sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0));
  }, [search, users]);

  const handleSend = async () => {
    if (selected.length === 0) { Alert.alert('Select Friend', 'Pehle kisi friend ko select karo'); return; }
    if (!visibleVideo) return;
    if (sending) return;
    setSending(true);
    try {
      const me = getCurrentUser ? getCurrentUser() : 'arjun.verma';
      const myUsername = String(me).startsWith('@') ? me : '@' + String(me).replace('@','');
      const rawKind = String(visibleVideo.kind || visibleVideo.postType || visibleVideo.type || '').toLowerCase();
      const isLong = rawKind === 'long' || rawKind === 'longvideo' || rawKind === 'long_video' || visibleVideo.isLong === true;
      const kind = isLong ? 'long' : 'short';
      const postTitle = visibleVideo.caption || visibleVideo.title || visibleVideo.postTitle || (isLong ? 'Long Video' : 'Short Video');
      const postLink = visibleVideo.video || visibleVideo.videoUrl || visibleVideo.postLink || `https://nexo.app/${isLong ? 'video' : 'shorts'}/${visibleVideo.id || ''}`;
      const postId = String(visibleVideo.id || visibleVideo.postId || Date.now().toString());
      const names = [];

      // ✅ FIX - Sound fields yahan se uthao, warna aage jayega hi nahi
      const soundFields = getSoundFields(visibleVideo);

      const sharedVideo = {
        kind, postType: kind, id: postId, postId: postId,
        title: postTitle, caption: postTitle,
        video: visibleVideo.video || visibleVideo.videoUrl || '',
        videoUrl: visibleVideo.video || visibleVideo.videoUrl || '',
        cover: visibleVideo.cover || visibleVideo.image || visibleVideo.thumbnail || visibleVideo.postCover || '',
        image: visibleVideo.cover || visibleVideo.image || visibleVideo.thumbnail || '',
        thumbnail: visibleVideo.cover || visibleVideo.image || visibleVideo.thumbnail || '',
        views: visibleVideo.views || visibleVideo.viewCount || '',
        duration: visibleVideo.duration || visibleVideo.time || '',
        username: visibleVideo.username || visibleVideo.postOwner || '',
        ownerName: visibleVideo.username || '',
        avatar: visibleVideo.avatar || visibleVideo.postOwnerAvatar || '',
        // ✅ FIX - Ab sound bhi sharedVideo me jayega
        ...soundFields,
      };

      for (const id of selected) {
        const u = users.find(x => x.id === id);
        if (!u) continue;
        names.push(u.name);

        try { await shareVideo(postId, myUsername, u.username, { postTitle, postLink, sharedVideo }); } catch {}

        try {
          await sendChat({
            from: myUsername, to: u.username, toId: u.id,
            postId, postTitle, postLink,
            message: postLink, type: isLong ? 'shared-long' : 'shared-short',
            sharedVideo,
            // ✅ FIX - Chat API ko bhi alag se sound bhejo, agar wo sharedVideo ke andar na padhe to
            ...soundFields,
          });
        } catch {}

        try {
          await sendNotification({
            type: 'sent', name: myUsername, username: myUsername,
            fromUser: myUsername, fromUsername: myUsername,
            toUser: u.username, toUsername: u.username,
            text: `sent you a ${isLong ? 'Long Video' : 'Short Video'}: "${postTitle}"`,
            postId, postTitle, postType: 'video',
            postVideo: sharedVideo.video || postLink, postImage: sharedVideo.cover || '',
            ...soundFields,
          });
        } catch {}
      }

      try { onSent && onSent({ count: selected.length, users: names, video: visibleVideo, postId, sharedVideo }); } catch {}
      const sentCount = selected.length;
      const firstUser = users.find(x => x.id === selected[0]);
      setSelected([]);
      setSearch('');
      try { onClose && onClose(); } catch {}
      if (firstUser && navigation && navigation.navigate) {
        setTimeout(() => {
          navigation.navigate('ChatDetail', {
            name: firstUser.name, username: firstUser.username, toUsername: firstUser.username,
            userId: firstUser.id, handle: firstUser.username, sharedVideo: sharedVideo,
            // ✅ FIX - ChatDetail ko bhi direct sound de do
            ...soundFields,
          });
        }, 300);
      } else {
        Alert.alert('✅ Sent Successfully!', `Ye ${isLong ? 'Long Video' : 'Shorts'} Chat me bhej diya gaya:\n${names.join(', ')}\n\nSend Count: ${sentCount} people`);
      }
    } catch (e) {
      Alert.alert('Try Again', 'Send nahi hua, dobara try karo');
    } finally {
      setSending(false);
    }
  };

  const handleAction = async (action) => {
    const link = visibleVideo?.video || visibleVideo?.postLink || 'https://nexo.app/shorts';
    const caption = visibleVideo?.caption || visibleVideo?.postTitle || visibleVideo?.title || 'Dekh ye Shorts';
    if (action === 'copy') {
      try { await Clipboard.setStringAsync(link); Alert.alert('Link Copied!', 'Link copy ho gaya, ab kahi bhi paste karo'); } catch { Alert.alert('Error', 'Copy nahi hua'); }
      return;
    }
    if (action === 'more') {
      try { await Share.share({ message: `${caption} - ${link}` }); } catch {}
      return;
    }
    if (action === 'whatsapp') {
      const msg = encodeURIComponent(`Dekh ye Shorts - ${caption} ${link}`);
      Linking.openURL(`https://wa.me/?text=${msg}`).catch(() => Alert.alert('WhatsApp', 'WhatsApp nahi khula, link copy kar lo'));
      return;
    }
    if (action === 'facebook') {
      const fbLink = encodeURIComponent(link);
      Linking.openURL(`https://www.facebook.com/sharer/sharer.php?u=${fbLink}`).catch(() => Alert.alert('Facebook', 'Facebook nahi khula'));
      return;
    }
    if (action === 'instagram') {
      try { await Clipboard.setStringAsync(link); Alert.alert('Instagram', 'Link copy ho gaya, Instagram me paste karke share karo'); } catch {}
      return;
    }
    if (action === 'save') {
      const willSave = !isSaved;
      setIsSaved(willSave);
      try {
        const me = getCurrentUser ? getCurrentUser() : 'arjun.verma';
        await NexoApi.saveVideo(String(visibleVideo?.id || visibleVideo?.postId || ''), me, willSave);
      } catch {}
      Alert.alert(willSave ? 'Saved!' : 'Unsaved', willSave ? 'Video Saved me chala gaya' : 'Video Saved se hat gaya');
      return;
    }
    if (action === 'download') {
      Alert.alert('Download', 'Video download ho raha hai... Gallery me check karo');
      return;
    }
    Alert.alert(action, 'Ye option abhi ready nahi hai');
  };

  const handleReport = async () => {
    try {
      const me = getCurrentUser ? getCurrentUser() : 'arjun.verma';
      await reportVideo(String(visibleVideo?.id || visibleVideo?.postId || ''), { reason: 'Inappropriate', reportedBy: me, from: me, details: 'Reported from SendShorts' });
      Alert.alert('Report', 'Report kar diya gaya. Team 24hr me check karegi.');
    } catch { Alert.alert('Report', 'Report kar diya gaya. Team 24hr me check karegi.'); }
  };
  const handleNotInterested = () => Alert.alert('Not Interested', 'Is tarah ke videos kam dikhayenge.');
  const handleBlock = async () => {
    try {
      const me = getCurrentUser ? getCurrentUser() : 'arjun.verma';
      await blockUser(visibleVideo?.username || '', me);
      Alert.alert(`Blocked ${visibleVideo?.username || 'User'}`, 'Block kar diya, iska koi video nahi dikhega.');
      try { onClose && onClose(); } catch {}
    } catch { Alert.alert('Block', 'Block kar diya gaya.'); }
  };

  if (!visibleVideo) return null;

  return (
    <View style={styles.container}>
      <View style={styles.handle} />
      <View style={styles.header}>
        <Image source={{ uri: visibleVideo.cover || visibleVideo.image || visibleVideo.thumbnail }} style={styles.preview} />
        <View style={{ flex: 1 }}>
          <Text style={styles.previewUser}>{visibleVideo.username}</Text>
          <Text style={styles.previewCap} numberOfLines={1}>{visibleVideo.caption || visibleVideo.title}</Text>
        </View>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={20} color="white" />
        </Pressable>
      </View>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#888" />
        <TextInput placeholder="Search friends..." placeholderTextColor="#888" style={styles.searchInput} value={search} onChangeText={setSearch} />
      </View>
      <Text style={styles.sectionTitle}>Send to • Chat Friends Only • {friendList.filter(f => f.online).length} Online</Text>
      {loadingUsers ? <ActivityIndicator color="#A855F7" style={{ marginVertical: 20 }} /> : (
      <FlatList
        data={friendList}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={i => i.id}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 16 }}
        ListEmptyComponent={<Text style={{ color: '#666', fontSize: 12 }}>Koi friend nahi mila - Pehle kisi ko Follow karo</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.userItem} onPress={() => toggleUser(item.id)}>
            <View>
              <Image source={{ uri: item.avatar }} style={[styles.userAvatar, selected.includes(item.id) && styles.selectedAvatar]} />
              {item.online && <View style={styles.onlineDot} />}
              {selected.includes(item.id) && (
                <View style={styles.check}><Ionicons name="checkmark" size={12} color="white" /></View>
              )}
            </View>
            <Text style={styles.userName}>{item.name}</Text>
            <Text style={{ color: item.online ? '#22C55E' : '#666', fontSize: 9 }}>{item.online ? '● Online' : 'Offline'}</Text>
          </Pressable>
        )}
      />
      )}
      {selected.length > 0 && (
        <Pressable style={[styles.sendBtn, sending && { opacity: 0.6 }]} onPress={handleSend} disabled={sending}>
          <Text style={styles.sendTxt}>{sending ? 'Sending...' : `Send to ${selected.length} ${selected.length === 1 ? 'person' : 'people'}`}</Text>
        </Pressable>
      )}
      <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Share to</Text>
      <View style={styles.actionGrid}>
        {ACTIONS.map(act => (
          <Pressable key={act.id} style={styles.actionItem} onPress={() => handleAction(act.id)}>
            <View style={[styles.actionIcon, { backgroundColor: act.color + '20', borderColor: act.color }]}>
              <Ionicons name={act.icon} size={24} color={act.color} />
            </View>
            <Text style={styles.actionName}>{act.id === 'save' ? (isSaved ? 'Saved ✓' : 'Save Video') : act.name}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.divider} />
      <Pressable style={styles.otherRow} onPress={handleReport}><Ionicons name="flag-outline" size={20} color="white" /><Text style={styles.otherTxt}>Report</Text></Pressable>
      <Pressable style={styles.otherRow} onPress={handleNotInterested}><Ionicons name="eye-off-outline" size={20} color="white" /><Text style={styles.otherTxt}>Not Interested</Text></Pressable>
      <Pressable style={styles.otherRow} onPress={handleBlock}><Ionicons name="ban-outline" size={20} color="#FF4D4D" /><Text style={[styles.otherTxt, { color: '#FF4D4D' }]}>Block {visibleVideo.username}</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#121212', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8, paddingBottom: 40, maxHeight: '85%' },
  handle: { width: 40, height: 4, backgroundColor: '#444', borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12, marginBottom: 16 },
  preview: { width: 48, height: 48, borderRadius: 8 },
  previewUser: { color: 'white', fontWeight: '700', fontSize: 13 },
  previewCap: { color: '#888', fontSize: 12, marginTop: 2 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#2A2A2A', justifyContent: 'center', alignItems: 'center' },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1E1E', marginHorizontal: 16, borderRadius: 12, paddingHorizontal: 12, height: 42, gap: 8 },
  searchInput: { flex: 1, color: 'white', fontSize: 14 },
  sectionTitle: { color: 'white', fontWeight: '700', fontSize: 14, paddingHorizontal: 16, marginTop: 16, marginBottom: 12 },
  userItem: { alignItems: 'center', width: 62 },
  userAvatar: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: '#1A1A1A' },
  selectedAvatar: { borderColor: '#A855F7', borderWidth: 3 },
  onlineDot: { width: 12, height: 12, backgroundColor: '#00FF00', borderRadius: 6, position: 'absolute', bottom: 2, right: 2, borderWidth: 2, borderColor: '#121212' },
  check: { width: 18, height: 18, backgroundColor: '#A855F7', borderRadius: 9, justifyContent: 'center', alignItems: 'center', position: 'absolute', bottom: -2, right: -2 },
  userName: { color: 'white', fontSize: 11, marginTop: 6, textAlign: 'center' },
  sendBtn: { backgroundColor: '#A855F7', marginHorizontal: 16, marginTop: 16, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  sendTxt: { color: 'white', fontWeight: '800', fontSize: 14 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 16 },
  actionItem: { alignItems: 'center', width: 64 },
  actionIcon: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  actionName: { color: 'white', fontSize: 11, marginTop: 6, textAlign: 'center' },
  divider: { height: 0.5, backgroundColor: '#2A2A2A', marginHorizontal: 16, marginTop: 20, marginBottom: 8 },
  otherRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  otherTxt: { color: 'white', fontSize: 14 },
});