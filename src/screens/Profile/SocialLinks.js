import React, { useState, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView, Alert, Linking, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getProfile, updateProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
// ✅ FIX - Social Links BACKEND me jayega - api.js me fix nahi chahiye
import { updateProfile as updateProfileBackend } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';

// ✅ FIX 2 - Pehle se Arjun wala default link kabhi mat dikhao. Agar Store me purana default pada hai to usko khaali samjho
const DEFAULT_LINKS = ['@arjun.varma', '@arjun.verma', 'youtube.com/@arjun', 'twitter.com/in/arjunverma', 'linkedin.com/in/arjunverma', 'facebook.com/arjun.verma', 'twitch.tv/arjun', 'youtube.com/@arjunverma'];
const cleanLink = (v) => {
  const t = (v || '').trim();
  if (!t) return '';
  if (DEFAULT_LINKS.includes(t)) return '';
  return t;
};

// ✅ Field BAHAR hai - Isliye type karne pe keyboard nahi bhagega
const SocialField = ({ styles, C, PURPLE_LIGHT, icon, iconBg, label, value, onChange, placeholder, onOpen }) => (
  <View style={styles.field}>
    <View style={styles.fieldRow}>
      <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={C.sub}
          autoCapitalize="none"
          autoCorrect={false}
          blurOnSubmit={false}
          returnKeyType="next"
        />
      </View>
      {value ? (
        <TouchableOpacity onPress={onOpen} hitSlop={8}>
          <Ionicons name="open-outline" size={20} color={PURPLE_LIGHT} />
        </TouchableOpacity>
      ) : null}
    </View>
  </View>
);

export default function SocialLinks({ navigation }) {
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

  // ✅ FIX - Mera handle - backend ko chahiye
  const handleRef = useRef(String(p.username || p.handle || '').replace(/@/g, '').trim().toLowerCase());
  const [saving, setSaving] = useState(false);

  // ✅ FIX 2 - Koi default Arjun link nahi. Khaali hoga jab tak user khud na daale
  const [instagram, setInstagram] = useState(cleanLink(p.instagram));
  const [youtube, setYoutube] = useState(cleanLink(p.youtube));
  const [twitter, setTwitter] = useState(cleanLink(p.twitter));
  const [linkedin, setLinkedin] = useState(cleanLink(p.linkedin));
  const [facebook, setFacebook] = useState(cleanLink(p.facebook));
  const [twitch, setTwitch] = useState(cleanLink(p.twitch));
  const [others, setOthers] = useState((p.otherLinks || []).filter(o => o.url && o.url.trim() !== ''));

  const openLink = (url) => {
    if (!url) return;
    let final = url.trim();
    if (!final.startsWith('http')) final = 'https://' + final.replace('@', '');
    Linking.openURL(final).catch(() => Alert.alert('Link nahi khula', 'Sahi link daal bhai'));
  };

  const addOther = () => {
    setOthers([...others, { title: '', url: '' }]);
  };

  const updateOther = (index, key, val) => {
    const copy = [...others];
    copy[index][key] = val;
    setOthers(copy);
  };

  const removeOther = (index) => {
    setOthers(others.filter((_, i) => i !== index));
  };

  // ✅ FIX - BACKEND + LOCAL dono me save hoga
  const saveAll = async () => {
    if (saving) return;
    const payload = {
      instagram: instagram.trim(),
      youtube: youtube.trim(),
      twitter: twitter.trim(),
      linkedin: linkedin.trim(),
      facebook: facebook.trim(),
      twitch: twitch.trim(),
      otherLinks: others.filter(o => o.url.trim() !== ''),
    };
    setSaving(true);
    try {
      const handle = handleRef.current;
      if (!handle) { Alert.alert('Save Error', 'Login nahi mila, dobara login karo'); setSaving(false); return; }
      // ✅ FIX 1 - Pehle BACKEND me save karo
      const res = await updateProfileBackend(handle, payload);
      if (res && res.success === false) {
        Alert.alert('Save Error', res.message || 'Save nahi hua, dobara try karo');
        setSaving(false); return;
      }
      // ✅ FIX 2 - Fir LOCAL me bhi save karo taaki Profile pe turant dikhe - pehle jaisa hi
      await updateProfile(payload);
      Alert.alert('Saved ✓', 'Social Links update ho gaya', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('Save Error', 'Save nahi hua, dobara try karo');
    }
    setSaving(false);
  };

  const connected = [instagram, youtube, twitter, linkedin, facebook, twitch, ...others.map(o => o.url)].filter(v => v && v.trim() !== '').length;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.header, isSmall && { paddingHorizontal: 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="arrow-back" size={26} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, isSmall && { fontSize: 19 }]}>Social Links</Text>
        <TouchableOpacity onPress={saveAll} hitSlop={10}>
          <Ionicons name="checkmark" size={30} color={PURPLE_LIGHT} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{connected} Links Connected</Text>
          <View style={styles.dot} />
        </View>

        <SocialField styles={styles} C={C} PURPLE_LIGHT={PURPLE_LIGHT} icon="logo-instagram" iconBg="#E1306C" label="Instagram" value={instagram} onChange={setInstagram} placeholder="@tumhara_id" onOpen={() => openLink(instagram)} />
        <SocialField styles={styles} C={C} PURPLE_LIGHT={PURPLE_LIGHT} icon="logo-youtube" iconBg="#FF0000" label="YouTube" value={youtube} onChange={setYoutube} placeholder="youtube.com/@tumhara_id" onOpen={() => openLink(youtube)} />
        <SocialField styles={styles} C={C} PURPLE_LIGHT={PURPLE_LIGHT} icon="logo-twitter" iconBg="#1DA1F2" label="Twitter" value={twitter} onChange={setTwitter} placeholder="twitter.com/in/tumhara_id" onOpen={() => openLink(twitter)} />
        <SocialField styles={styles} C={C} PURPLE_LIGHT={PURPLE_LIGHT} icon="logo-linkedin" iconBg="#0077B5" label="Linkedin" value={linkedin} onChange={setLinkedin} placeholder="linkedin.com/in/tumhara_id" onOpen={() => openLink(linkedin)} />
        <SocialField styles={styles} C={C} PURPLE_LIGHT={PURPLE_LIGHT} icon="logo-facebook" iconBg="#1877F2" label="Facebook" value={facebook} onChange={setFacebook} placeholder="facebook.com/tumhara_id" onOpen={() => openLink(facebook)} />
        <SocialField styles={styles} C={C} PURPLE_LIGHT={PURPLE_LIGHT} icon="logo-twitch" iconBg="#9146FF" label="Twitch" value={twitch} onChange={setTwitch} placeholder="twitch.tv/tumhara_id" onOpen={() => openLink(twitch)} />

        {others.map((o, i) => (
          <View key={i} style={styles.otherBox}>
            <View style={styles.otherRow}>
              <TextInput style={[styles.otherInput, { flex: 0.4 }]} value={o.title} onChangeText={(v) => updateOther(i, 'title', v)} placeholder="Title - e.g. Portfolio" placeholderTextColor={C.sub} />
              <TextInput style={[styles.otherInput, { flex: 0.6 }]} value={o.url} onChangeText={(v) => updateOther(i, 'url', v)} placeholder="Link" placeholderTextColor={C.sub} autoCapitalize="none" />
              <TouchableOpacity onPress={() => removeOther(i)}><Ionicons name="trash-outline" size={20} color="#FF5A5A" /></TouchableOpacity>
            </View>
          </View>
        ))}

        <TouchableOpacity style={styles.addBtn} onPress={addOther}>
          <Ionicons name="add-circle-outline" size={24} color={PURPLE_LIGHT} />
          <Text style={styles.addText}>Add Other Link</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveBtn} onPress={saveAll}>
          <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
        </TouchableOpacity>
        <Text style={styles.hint}>Save karte hi Profile pe sab links update ho jayenge</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  title: { color: C.text, fontSize: 21, fontWeight: '800', flex: 1, textAlign: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.card, paddingVertical: 8, borderRadius: 20, marginBottom: 16, borderWidth: 1, borderColor: C.border },
  badgeText: { color: C.text, fontSize: 13, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#34C759' },
  field: { backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 12, borderWidth: 1, borderColor: C.border, width: '100%' },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  label: { color: C.sub, fontSize: 12, marginBottom: 1 },
  input: { color: C.text, fontSize: 15, fontWeight: '700', paddingVertical: 1, width: '100%' },
  otherBox: { backgroundColor: C.card, borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: PURPLE },
  otherRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  otherInput: { color: C.text, fontSize: 14, fontWeight: '600', backgroundColor: C.card2, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8, paddingVertical: 10 },
  addText: { color: PURPLE, fontSize: 16, fontWeight: '700' },
  saveBtn: { backgroundColor: PURPLE, paddingVertical: 15, borderRadius: 16, alignItems: 'center', marginTop: 14, shadowColor: PURPLE, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  hint: { color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 10 },
});