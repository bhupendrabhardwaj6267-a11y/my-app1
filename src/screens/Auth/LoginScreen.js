import { View, Text, TouchableOpacity, StyleSheet, StatusBar, TextInput, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setProfile, resetProfile } from '../../ProfileStore';
import { loginUser } from '../../api';

export default function LoginScreen({ navigation }) {
  const [isDark, setIsDark] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    purple: '#7C3AED',
    title: isDark ? '#FFFFFF' : '#000000',
    sub: isDark ? '#9C9CA8' : '#6B6B70',
  };

  const handleLogin = async () => {
    if (!username.trim()) return Alert.alert('Bhai', 'Username daal');
    if (username.trim().length < 3) return Alert.alert('Bhai', 'Username kam se kam 3 ka hona chahiye');
    if (!password) return Alert.alert('Bhai', 'Password daal');
    if (password.length < 6) return Alert.alert('Bhai', 'Password kam se kam 6 ka hona chahiye');

    try {
      const cleanUsername = username.trim().replace('@', '').toLowerCase().replace(/\s/g, '');
      const data = await loginUser(cleanUsername, password);
      if (!data.success) return Alert.alert('Bhai', data.message);

      const u = data.user || {};
      // ✅ FIX - YAHI THA ASLI BUG - Pehle location: '', cover: null, interests: [] apne haath se bhej diya tha
      // Isliye Login karte hi Backend se aaya hua sahi Location/Cover/Interests udd jata tha
      // Ab Backend ne jo bheja wahi use karo, khaali wala mat bhejo
      const fullUser = {
        ...u,
        name: u.name || u.fullName || '',
        fullName: u.fullName || u.name || '',
        username: String(u.username || cleanUsername).replace(/@/g, '').toLowerCase(),
        handle: '@' + String(u.username || cleanUsername).replace(/@/g, '').toLowerCase(),
        phone: u.phone || u.mobile || '',
        mobile: u.mobile || u.phone || '',
        email: u.email || '',
        bio: u.bio || '',
        location: u.location || '',
        link: u.link || u.website || '',
        website: u.website || u.link || '',
        gender: u.gender || '',
        birthdate: u.birthdate || '',
        avatar: u.avatar || u.photo || null,
        photo: u.photo || u.avatar || null,
        cover: u.cover || null,
        interests: Array.isArray(u.interests) ? u.interests : [],
        otherLinks: Array.isArray(u.otherLinks) ? u.otherLinks : [],
        instagram: u.instagram || '',
        youtube: u.youtube || '',
        twitter: u.twitter || '',
        facebook: u.facebook || '',
        linkedin: u.linkedin || '',
        twitch: u.twitch || '',
      };
      await AsyncStorage.setItem('userName', fullUser.name);
      await AsyncStorage.setItem('userUsername', fullUser.username);
      await AsyncStorage.setItem('userMobile', fullUser.mobile || '');
      // ✅ FIX - Password kabhi khule me mat rakho
      // await AsyncStorage.setItem('userPassword', password); // HATA DIYA

      // ✅ FIX - Login flag lagao, nahi to App band karke khologe to dobara Login mangega
      await AsyncStorage.setItem('@nexo_logged_in', 'true');
      await AsyncStorage.setItem('@nexo_session', 'logged_in');
      await AsyncStorage.setItem('@nexo_handle', fullUser.username);
      await AsyncStorage.setItem('nexo_user', JSON.stringify(fullUser));
      await AsyncStorage.setItem('user', JSON.stringify(fullUser));
      await AsyncStorage.setItem('currentUser', JSON.stringify(fullUser));
      await AsyncStorage.setItem('nexo_profile', JSON.stringify(fullUser));

      // ✅ FIX - Purana Profile reset karo, fir Backend wala set karo - taaki purane bande ka data naye me na aa jaye
      await resetProfile();
      await setProfile(fullUser);

      Alert.alert('Welcome Back!', `Aa gaya ${fullUser.name || fullUser.username}`);
      navigation.replace('Home');
    } catch (e) {
      Alert.alert('Bhai', 'Backend se connect nahi ho raha. Backend chalu hai na? node index.js');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: C.bg }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={C.bg} />
      <View style={styles.glow1} />
      <View style={styles.glow2} />

      <KeyboardAvoidingView style={{ flex: 1, zIndex: 10 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.logoN}>N</Text>
          <Text style={[styles.logoText, { color: C.title }]}>NEXO</Text>
          <View style={{ flex: 1 }} />
          <TouchableOpacity onPress={() => setIsDark(!isDark)} style={[styles.themeBtn, { backgroundColor: C.card, borderColor: C.border }]}>
            <Text style={{ fontSize: 14 }}>{isDark ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.titleWrap}>
          <Text style={[styles.heading, { color: C.title }]}>Welcome Back!</Text>
          <Text style={[styles.subHeading, { color: C.sub }]}>Username aur Password daal, andar aa ja.</Text>
        </View>

        <Text style={[styles.label, { color: C.title }]}>Username</Text>
        <View style={[styles.inputBox, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[styles.atFix, { color: C.sub }]}>@</Text>
          <TextInput style={[styles.input, { color: C.title }]} placeholder="apna_username" placeholderTextColor={C.sub} autoCapitalize="none" autoCorrect={false} value={username} onChangeText={(t) => setUsername(t.replace(/[^a-zA-Z0-9_.]/g, ''))} />
          {username.length > 0 && <Text style={{ color: '#22C55E', fontWeight: '800' }}>✓</Text>}
        </View>
        <Text style={[styles.miniHint, { color: C.sub }]}>Jo Signup me banaya tha wahi username</Text>

        <Text style={[styles.label, { color: C.title, marginTop: 18 }]}>Password</Text>
        <View style={[styles.inputBox, { backgroundColor: C.card, borderColor: C.border }]}>
          <TextInput style={[styles.input, { color: C.title }]} placeholder="Apna password daal" placeholderTextColor={C.sub} secureTextEntry={!showPass} value={password} onChangeText={setPassword} />
          <TouchableOpacity onPress={() => setShowPass(!showPass)}><Text style={{ color: C.purple, fontWeight: '700', fontSize: 13 }}>{showPass ? 'Hide' : 'Show'}</Text></TouchableOpacity>
        </View>

        <TouchableOpacity><Text style={[styles.forgot, { color: C.purple }]}>Forgot Password?</Text></TouchableOpacity>

        <View style={[styles.infoCard, { backgroundColor: isDark ? '#1E1B2E' : '#F3EFFC', borderColor: C.border }]}>
          <Text style={{ color: C.title, fontSize: 13, fontWeight: '700' }}>✦  Kisi bhi phone me khulega!</Text>
          <Text style={{ color: C.sub, fontSize: 12, marginTop: 4, lineHeight: 17 }}>SIM ki zaroorat nahi. Username + Password hai toh ID kabhi band nahi hogi.</Text>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin}>
          <Text style={styles.primaryText}>Login & Go Home  →</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={[styles.footerGray, { color: C.sub }]}>New to Nexo? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}><Text style={styles.footerPurple}>Create Account</Text></TouchableOpacity>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  glow1: { position: 'absolute', top: -80, left: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: '#7C3AED', opacity: 0.22 },
  glow2: { position: 'absolute', bottom: 0, right: -100, width: 260, height: 260, borderRadius: 130, backgroundColor: '#7C3AED', opacity: 0.12 },
  inner: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  logoN: { color: '#7C3AED', fontSize: 30, fontWeight: '900', lineHeight: 32 },
  logoText: { fontSize: 22, fontWeight: '800', letterSpacing: 2, marginLeft: 6, lineHeight: 24 },
  themeBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  titleWrap: { alignItems: 'center', marginBottom: 26, minHeight: 70 },
  heading: { fontSize: 28, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  subHeading: { textAlign: 'center', fontSize: 14, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  inputBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, height: 54, borderRadius: 16, paddingHorizontal: 14 },
  atFix: { fontSize: 16, fontWeight: '700', lineHeight: 20, marginRight: 4, textAlignVertical: 'center' },
  input: { flex: 1, fontSize: 15, fontWeight: '600', paddingVertical: 0, textAlignVertical: 'center' },
  miniHint: { fontSize: 11, marginTop: 6 },
  forgot: { textAlign: 'right', marginTop: 10, fontWeight: '700', fontSize: 13 },
  infoCard: { borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 18 },
  primaryBtn: { backgroundColor: '#7C3AED', height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 20, shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  footer: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', paddingTop: 24, minHeight: 50 },
  footerGray: { fontSize: 13 },
  footerPurple: { color: '#7C3AED', fontSize: 13, fontWeight: '700' }
});