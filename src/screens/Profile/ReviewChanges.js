import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getProfile, subscribeProfile, updateProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
// ✅ FIX - Save ke liye backend nahi chahiye, Load ke liye chahiye - warna purana data dikhega
import { getUser } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';
const GREEN = '#22C55E';

export default function ReviewChanges({ navigation }) {
  // ✅ FIX - Theme Dark / Light + Theme Colour
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : true);
  const PURPLE = theme?.accent ?? themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const C = { bg: isDark ? '#000000' : '#FFFFFF', card: isDark ? '#2C2C2E' : '#F2F2F7', card2: isDark ? '#1C1C1E' : '#FFFFFF', preview: isDark ? '#111111' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#A1A1AA' : '#5A5A5E', bio: isDark ? '#DDDDDD' : '#333333', border: isDark ? '#222222' : '#E5E5EA', border2: isDark ? '#555555' : '#E5E5EA' };
  const styles = useMemo(() => makeStyles(isDark, PURPLE, C), [isDark, PURPLE]);

  const [profile, setProfile] = useState(getProfile());
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setProfile(getProfile());
      const unsub = subscribeProfile((p) => { if (alive) setProfile(p); });
      // ✅ FIX - Khulte hi Backend se fresh profile lao - warna login ke baad purana Cover / Interests dikhega
      const loadFresh = async () => {
        try {
          const me = getProfile() || {};
          const handle = String(me.username || me.handle || '').replace(/@/g, '').trim().toLowerCase();
          if (!handle) return;
          setRefreshing(true);
          const fresh = await getUser(handle);
          if (fresh && alive) {
            // ✅ FIX - Backend wala data Local me bhi sync kar do
            await updateProfile({ ...fresh });
            setProfile(getProfile());
          }
        } catch {}
        if (alive) setRefreshing(false);
      };
      loadFresh();
      return () => { alive = false; unsub(); };
    }, [])
  );

  // ✅ FIX - avatar nahi to photo dikhao - pehle sirf avatar dekhta tha, photo hote hue bhi "No photo" dikhata tha
  const { name, username, bio, link, website, location, avatar, photo, cover, interests, instagram, youtube, twitter, facebook, linkedin, twitch, otherLinks } = profile;
  const finalAvatar = avatar || photo || null;
  const finalLink = link || website || '';

  const fields = [name, username, bio, location, finalLink, finalAvatar, cover, interests?.length, instagram, youtube];
  const filled = fields.filter(Boolean).length;
  const percent = Math.round((filled / fields.length) * 100);

  const socials = [
    { label: 'Instagram', value: instagram, icon: 'logo-instagram', color: '#E1306C' },
    { label: 'YouTube', value: youtube, icon: 'logo-youtube', color: '#FF0000' },
    { label: 'Twitter / X', value: twitter, icon: 'logo-twitter', color: '#1DA1F2' },
    { label: 'Facebook', value: facebook, icon: 'logo-facebook', color: '#1877F2' },
    { label: 'LinkedIn', value: linkedin, icon: 'logo-linkedin', color: '#0A66C2' },
    { label: 'Twitch', value: twitch, icon: 'logo-twitch', color: '#9146FF' },
  ].filter(s => s.value);
  // ✅ FIX - Other Links bhi Social me gino - pehle ye ginata hi nahi tha
  const totalSocials = socials.length + (Array.isArray(otherLinks) ? otherLinks.length : 0);

  const ROWS = [
    { id: 'photo', icon: 'camera-outline', title: 'Profile Photo', sub: finalAvatar ? 'Photo added ✓' : 'No photo yet', done: !!finalAvatar, go: 'ChangePhoto' },
    { id: 'basic', icon: 'person-outline', title: 'Basic Info', sub: `${name || ''} • ${username || ''}`, done: !!(name && username), go: 'EditBasicInfo' },
    { id: 'bio', icon: 'text-outline', title: 'Bio & Links', sub: bio ? bio.slice(0, 40) : 'Bio, Location, Website missing', done: !!bio, go: 'EditBioLinks' },
    { id: 'cover', icon: 'image-outline', title: 'Cover Photo', sub: cover ? 'Cover added ✓' : 'No cover yet', done: !!cover, go: 'ChangeCover' },
    { id: 'social', icon: 'link-outline', title: 'Social Links', sub: totalSocials > 0 ? `${totalSocials} links added` : 'No links yet', done: totalSocials > 0, go: 'SocialLinks' },
    { id: 'interests', icon: 'heart-outline', title: 'Interests', sub: interests?.length ? interests.join(', ') : 'No interests yet', done: (interests || []).length > 0, go: 'Interests' },
  ];

  const handleSaveAll = () => {
    // ✅ FIX - Yahan Backend Save ki zaroorat nahi - sab kuch pehle hi apni-apni screen me Backend me save ho chuka hai
    // Ye sirf confirm karta hai ki sab live hai
    Alert.alert('Saved ✓', 'Sab changes Profile me live ho gaye', [{ text: 'Profile Dekho', onPress: () => navigation.navigate('Profile') }, { text: 'OK', style: 'cancel' }]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="arrow-back" size={26} color={C.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Review Changes</Text>
        <TouchableOpacity onPress={handleSaveAll} hitSlop={10}>
          <Ionicons name="checkmark" size={30} color={PURPLE} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>

        <View style={styles.previewCard}>
          <View style={styles.previewCover}>
            {cover ? <Image source={{ uri: cover }} style={styles.coverImg} /> : <Text style={styles.noCover}>No Cover</Text>}
          </View>
          <View style={styles.previewTop}>
            <View style={styles.previewAvatar}>
              {finalAvatar ? <Image source={{ uri: finalAvatar }} style={styles.avatarImg} /> : <Ionicons name="person" size={30} color={C.sub} />}
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.previewName}>{name || 'Your Name'}</Text>
              <Text style={styles.previewUser}>{username || '@username'} • {location || 'Add location'}</Text>
            </View>
          </View>
          <Text style={styles.previewBio} numberOfLines={2}>{bio || 'Bio abhi khali hai. Edit Bio me jaake likho.'}</Text>

          <View style={styles.chipsWrap}>
            {(interests || []).slice(0, 5).map(it => (
              <View key={it} style={styles.chip}><Text style={styles.chipText}>{it}</Text></View>
            ))}
            {(!interests || interests.length === 0) && <Text style={styles.emptyText}>No interests yet</Text>}
          </View>

          <View style={styles.progressWrap}>
            <Text style={styles.progressText}>Profile Complete - {percent}% {refreshing ? '• Updating...' : ''}</Text>
            <View style={styles.barBg}><View style={[styles.barFill, { width: `${percent}%` }]} /></View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Checklist - Kya Kya Bhara Hai?</Text>
        <View style={styles.card}>
          {ROWS.map((r, i) => (
            <TouchableOpacity key={r.id} style={[styles.row, i !== ROWS.length - 1 && styles.rowBorder]} onPress={() => navigation.navigate(r.go)}>
              <View style={[styles.iconBox, r.done && { backgroundColor: PURPLE }]}>
                <Ionicons name={r.icon} size={20} color="#fff" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.rowTitle}>{r.title}</Text>
                <Text style={styles.rowSub} numberOfLines={1}>{r.sub}</Text>
              </View>
              <View style={[styles.status, r.done ? styles.statusDone : styles.statusPending]}>
                <Text style={[styles.statusText, { color: r.done ? GREEN : '#FF9500' }]}>{r.done ? '✓ Done' : 'Pending'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.sub} style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          ))}
        </View>

        {socials.length > 0 && (
          <View style={styles.card}>
            <Text style={[styles.sectionTitle, { marginTop: 0, marginBottom: 10, marginHorizontal: 0 }]}>Social Links Preview</Text>
            {socials.map(s => (
              <View key={s.label} style={styles.socialRow}>
                <Ionicons name={s.icon} size={18} color={s.color} />
                <Text style={styles.socialLabel}>{s.label}</Text>
                <Text style={styles.socialValue} numberOfLines={1}>{s.value}</Text>
              </View>
            ))}
            {Array.isArray(otherLinks) && otherLinks.map((l, idx) => (
              <View key={`other-${idx}`} style={styles.socialRow}>
                <Ionicons name="link-outline" size={18} color={PURPLE} />
                <Text style={styles.socialLabel}>{l?.label || l?.title || 'Other'}</Text>
                <Text style={styles.socialValue} numberOfLines={1}>{l?.url || l?.link || l?.value || ''}</Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveAll}>
          <Text style={styles.saveText}>Save All & Go To Profile →</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.navigate('EditProfile')}>
          <Text style={styles.backText}>Back To Edit</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  title: { color: C.text, fontSize: 22, fontWeight: '800', flex: 1, textAlign: 'center' },
  previewCard: { backgroundColor: C.preview, marginHorizontal: 16, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: C.border },
  previewCover: { width: '100%', height: 90, borderRadius: 14, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  coverImg: { width: '100%', height: '100%' },
  noCover: { color: C.sub, fontWeight: '700' },
  previewTop: { flexDirection: 'row', alignItems: 'center', marginTop: -20 },
  previewAvatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#D9D9D9', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: C.preview },
  avatarImg: { width: '100%', height: '100%' },
  previewName: { color: C.text, fontSize: 18, fontWeight: '800' },
  previewUser: { color: C.sub, fontSize: 12, marginTop: 2 },
  previewBio: { color: C.bio, fontSize: 13, lineHeight: 18, marginTop: 10 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 10 },
  chip: { backgroundColor: PURPLE, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 20 },
  chipText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyText: { color: C.sub, fontSize: 12 },
  progressWrap: { marginTop: 14 },
  progressText: { color: C.text, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  barBg: { height: 7, backgroundColor: C.card, borderRadius: 10, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: GREEN },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: '800', marginHorizontal: 16, marginTop: 18, marginBottom: 10 },
  card: { backgroundColor: C.card, marginHorizontal: 16, borderRadius: 18, padding: 14, marginTop: 6, borderWidth: 1, borderColor: C.border },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  rowBorder: { borderBottomWidth: 0.5, borderBottomColor: C.border2 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: isDark ? '#3A3A3E' : '#E5E5EA', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: C.text, fontSize: 15, fontWeight: '600' },
  rowSub: { color: C.sub, fontSize: 12, marginTop: 1 },
  status: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  statusDone: { backgroundColor: 'rgba(34,197,94,0.2)' },
  statusPending: { backgroundColor: 'rgba(255,165,0,0.2)' },
  statusText: { color: C.text, fontSize: 11, fontWeight: '700' },
  socialRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7 },
  socialLabel: { color: C.text, fontSize: 13, fontWeight: '600', width: 90 },
  socialValue: { color: C.sub, fontSize: 12, flex: 1 },
  saveBtn: { backgroundColor: PURPLE, marginHorizontal: 16, marginTop: 18, paddingVertical: 15, borderRadius: 16, alignItems: 'center' },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  backBtn: { backgroundColor: C.card2, marginHorizontal: 16, marginTop: 10, paddingVertical: 13, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  backText: { color: C.text, fontWeight: '700' },
});