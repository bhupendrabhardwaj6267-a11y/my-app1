import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getProfile, subscribeProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';

const FALLBACK_PURPLE = '#7C3AED';

export default function EditProfileScreen({ navigation, route }) {
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : false);
  const PURPLE = theme?.accent ?? themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const C = { bg: isDark ? '#000000' : '#FFFFFF', card: isDark ? '#2C2C2E' : '#F2F2F7', card2: isDark ? '#1C1C1E' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#A1A1AA' : '#5A5A5E', border: isDark ? '#3A3A3E' : '#E5E5EA', purple: PURPLE };
  const iconColor = isDark ? '#fff' : '#111111';
  const styles = makeStyles(isDark, PURPLE, C);

  const [profile, setProfile] = useState(() => ({ ...getProfile() }));

  useFocusEffect(
    useCallback(() => {
      // ✅ FIX - Hamesha NAYA object banao, warna React re-render nahi karega aur percent nahi badhega
      const fresh = getProfile();
      setProfile({ ...fresh });
      const unsub = subscribeProfile((p) => {
        if (p) setProfile({ ...p }); // ✅ {...p} zaroori hai
      });
      if (route?.params?.updatedProfile) {
        setProfile({ ...route.params.updatedProfile });
      }
      return () => unsub();
    }, [route?.params?.updatedProfile])
  );

  const { name, username, bio, link, location, avatar, cover, interests, instagram, youtube, twitter, facebook, twitch, linkedin } = profile;

  const socialCount = [instagram, youtube, twitter, facebook, twitch, linkedin, link].filter(Boolean).length;

  const interestsText = () => {
    if (!interests || interests.length === 0) return 'Add interests';
    if (interests.length <= 3) return interests.join(', ');
    return `${interests.slice(0, 3).join(', ')} +${interests.length - 3} more`;
  };

  // ✅ FIX - Percent ka hisab - Pehle interests?.length aur socialCount ko seedha daal raha tha, ab 1 / 0 me badla
  const filled = [
    name ? 1 : 0,
    username ? 1 : 0,
    bio ? 1 : 0,
    location ? 1 : 0,
    link ? 1 : 0,
    avatar ? 1 : 0,
    cover ? 1 : 0,
    interests && interests.length > 0 ? 1 : 0,
    socialCount > 0 ? 1 : 0,
  ];
  const totalFields = filled.reduce((a, b) => a + b, 0);
  const percent = Math.round((totalFields / 9) * 100);
  const reviewSub = percent === 100 ? 'All done ✓ - Preview dekho' : `${percent}% complete - ${totalFields}/9 bhara hai - Save karne se pehle dekho`;

  const MENU = [
    { id: 'photo', icon: 'camera-outline', title: 'Change Profile Photo', sub: avatar ? 'Photo selected ✓' : 'Tap to change', go: 'ChangePhoto' },
    { id: 'basic', icon: 'pencil-outline', title: 'Edit basic Info', sub: `${name || ''} • ${username || ''}`, go: 'EditBasicInfo' },
    { id: 'cover', icon: 'image-outline', title: 'Change Cover Photo', sub: cover ? 'Cover selected ✓' : 'Add a cover', go: 'ChangeCover' },
    { id: 'social', icon: 'link-outline', title: 'Social Links', sub: socialCount > 0 ? `${socialCount} links added` : 'Add social links', go: 'SocialLinks' },
    { id: 'interests', icon: 'hand-left-outline', title: 'Interests', sub: interestsText(), go: 'Interests' },
    { id: 'review', icon: 'checkmark-circle-outline', title: 'Review Changes', sub: reviewSub, go: 'ReviewChanges', isReview: true },
  ];

  const goTo = (screen) => {
    navigation.navigate(screen, { profile: { ...profile }, currentProfile: { ...profile } });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="arrow-back" size={26} color={C.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <View style={{ alignItems: 'center', marginTop: 10, marginBottom: 18, paddingHorizontal: 16 }}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              {avatar ? <Image source={{ uri: avatar }} style={styles.avatarImg} /> : <Ionicons name="person" size={42} color={C.sub} />}
            </View>
            <TouchableOpacity style={styles.camBtn} onPress={() => goTo('ChangePhoto')}>
              <Ionicons name="camera" size={18} color="#fff" />
            </TouchableOpacity>
          </View>

          <Text style={styles.name}>{name || 'Your Name'}</Text>
          <Text style={styles.username}>{username || '@username'} • {location || 'Add location'}</Text>

          {/* ✅ Percent yaha bhi dikha diya, taaki badhne pe turant dikhe */}
          <Text style={{ color: PURPLE, fontSize: 12, fontWeight: '800', marginTop: 6 }}>{percent}% Complete • {totalFields}/9</Text>

          <TouchableOpacity onPress={() => goTo('ChangeCover')} style={styles.miniCover} activeOpacity={0.8}>
            {cover ? <Image source={{ uri: cover }} style={styles.miniCoverImg} /> : null}
            <Text style={styles.miniCoverText}>{cover ? 'Cover Photo ✓' : '+ Add Cover Photo'}</Text>
            <Text style={styles.miniCoverEdit}>Edit Cover →</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          {MENU.map((m, i) => (
            <TouchableOpacity
              key={m.id}
              activeOpacity={0.7}
              style={[styles.row, i !== MENU.length - 1 && styles.rowBorder, m.isReview && styles.reviewRow]}
              onPress={() => goTo(m.go)}
            >
              <View style={[styles.iconBox, m.isReview && { backgroundColor: PURPLE }]}>
                <Ionicons name={m.icon} size={20} color={m.isReview ? '#fff' : iconColor} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.rowTitle}>{m.title}</Text>
                <Text style={styles.rowSub} numberOfLines={1}>{m.sub}</Text>
              </View>
              {m.isReview && (
                <View style={styles.percentBadge}>
                  <Text style={styles.percentText}>{percent}%</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={20} color={C.sub} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.exitBtn} activeOpacity={0.8} onPress={() => navigation.goBack()}>
          <Text style={styles.exitText}>Exit</Text>
        </TouchableOpacity>

        <Text style={styles.note}>Kisi bhi option pe tap karo, uska alag page khulega.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  headerTitle: { color: C.text, fontSize: 22, fontWeight: '800', flex: 1, textAlign: 'center', marginRight: 26 },
  avatarWrap: { alignItems: 'center', position: 'relative' },
  avatar: { width: 92, height: 92, borderRadius: 46, overflow: 'hidden', backgroundColor: isDark ? '#D9D9D9' : '#E5E5EA', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.bg },
  avatarImg: { width: '100%', height: '100%' },
  camBtn: { position: 'absolute', bottom: 2, right: -2, width: 30, height: 30, borderRadius: 15, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg },
  name: { color: C.text, fontSize: 19, fontWeight: '800', marginTop: 10 },
  username: { color: C.sub, fontSize: 13, marginTop: 2 },
  miniCover: { width: '100%', height: 55, borderRadius: 12, overflow: 'hidden', backgroundColor: C.card2, marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderWidth: 1, borderColor: C.border },
  miniCoverImg: { position: 'absolute', width: '100%', height: '100%', opacity: 0.45 },
  miniCoverText: { color: C.text, fontWeight: '700', fontSize: 13 },
  miniCoverEdit: { color: '#fff', fontWeight: '700', fontSize: 12, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, overflow: 'hidden' },
  card: { backgroundColor: C.card, marginHorizontal: 16, borderRadius: 18, paddingHorizontal: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.border },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
  rowBorder: { borderBottomWidth: 0.5, borderBottomColor: C.border },
  reviewRow: { backgroundColor: isDark ? 'rgba(124,58,237,0.12)' : '#F3EFFF' },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: isDark ? '#3A3A3E' : '#E5E5EA', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: C.text, fontSize: 15, fontWeight: '600' },
  rowSub: { color: C.sub, fontSize: 12, marginTop: 1 },
  percentBadge: { backgroundColor: PURPLE, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, marginRight: 6 },
  percentText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  exitBtn: { backgroundColor: isDark ? '#4A1A1A' : '#FFE9E9', marginHorizontal: 16, marginTop: 18, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: isDark ? '#4A1A1A' : '#FFD1D1' },
  exitText: { color: '#FF3B30', fontSize: 18, fontWeight: '700' },
  note: { color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 10 },
});
