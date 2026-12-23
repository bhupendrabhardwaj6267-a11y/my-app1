import { View, Text, TouchableOpacity, StyleSheet, StatusBar, TextInput, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setProfile, resetProfile } from '../../ProfileStore';
import { signupUser } from '../../api';

export default function SignupScreen({ navigation }) {
  // START ME HAMESHA DARK - user chahe to hi Light karega
  const [isDark, setIsDark] = useState(true);
  const [fullName, setFullName] = useState('');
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

  const handleFinish = async () => {
    if (!fullName.trim()) return Alert.alert('Bhai', 'Apna poora naam daal');
    if (!username) return Alert.alert('Bhai', 'Username daal');
    if (username.length < 3) return Alert.alert('Bhai', 'Username 3 ka hona chahiye');
    if (!password) return Alert.alert('Bhai', 'Password daal');
    if (password.length < 6) return Alert.alert('Bhai', 'Password 6 ka hona chahiye');
    try {
      const cleanUsername = username.trim().replace('@', '').toLowerCase().replace(/\s/g, '');
      const data = await signupUser(fullName.trim(), cleanUsername, password);
      if (!data.success) return Alert.alert('Bhai', data.message);
      const u = data.user || {};
      await AsyncStorage.setItem('userName', u.name || fullName.trim());
      await AsyncStorage.setItem('userUsername', u.username || cleanUsername);
      await AsyncStorage.setItem('@nexo_logged_in', 'true');
      await AsyncStorage.setItem('@nexo_session', 'logged_in');
      await AsyncStorage.setItem('@nexo_handle', u.username || cleanUsername);
      await resetProfile();
      await setProfile({ ...u, name: u.name || fullName.trim(), fullName: u.fullName || fullName.trim(), username: u.username || cleanUsername, handle: '@' + (u.username || cleanUsername) });
      Alert.alert('Ho Gaya!', 'Tera account ban gaya');
      navigation.replace('Home');
    } catch (e) { Alert.alert('Bhai', 'Backend se connect nahi ho raha'); }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: C.bg }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={C.bg} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.logoN}>N</Text>
          <Text style={[styles.logoText, { color: C.title }]}>NEXO</Text>
          <View style={{ flex: 1 }} />
          {/* DARK / LIGHT TOGGLE - user chahe to hi badle */}
          <TouchableOpacity onPress={() => setIsDark(!isDark)} style={[styles.toggle, { backgroundColor: C.card, borderColor: C.border }]}>
            <Text style={{ fontSize: 16 }}>{isDark ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.titleWrap}>
          <Text style={[styles.heading, { color: C.title }]}>Create Account</Text>
          <Text style={[styles.subHeading, { color: C.sub }]}>Join Nexo today! It's quick and easy.</Text>
        </View>

        <Text style={[styles.label, { color: C.title }]}>Full Name</Text>
        <View style={[styles.inputBox, { backgroundColor: C.card, borderColor: C.border }]}>
          <TextInput style={[styles.input, { color: C.title }]} placeholder="Apna poora naam - Arjun Verma" placeholderTextColor={C.sub} value={fullName} onChangeText={setFullName} />
        </View>

        <Text style={[styles.label, { color: C.title, marginTop: 18 }]}>Username</Text>
        <View style={[styles.inputBox, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[styles.atFix, { color: C.sub }]}>@</Text>
          <TextInput style={[styles.input, { color: C.title }]} placeholder="apna_username" placeholderTextColor={C.sub} autoCapitalize="none" autoCorrect={false} value={username} onChangeText={(t) => setUsername(t.replace(/[^a-zA-Z0-9_.]/g, ''))} />
          {username.length > 0 && <Text style={{ color: '#22C55E', fontWeight: '800' }}>✓</Text>}
        </View>
        <Text style={[styles.miniHint, { color: C.sub }]}>Yehi naam sabko dikhega - nexo.com/@{username || 'username'}</Text>

        <Text style={[styles.label, { color: C.title, marginTop: 18 }]}>Password</Text>
        <View style={[styles.inputBox, { backgroundColor: C.card, borderColor: C.border }]}>
          <TextInput style={[styles.input, { color: C.title }]} placeholder="Kam se kam 6 digit" placeholderTextColor={C.sub} secureTextEntry={!showPass} value={password} onChangeText={setPassword} />
          <TouchableOpacity onPress={() => setShowPass(!showPass)}><Text style={{ color: C.purple, fontWeight: '700', fontSize: 13 }}>{showPass ? 'Hide' : 'Show'}</Text></TouchableOpacity>
        </View>

        <View style={[styles.infoCard, { backgroundColor: isDark ? '#1E1B2E' : '#F3EFFC', borderColor: C.border }]}>
          <Text style={{ color: C.title, fontSize: 13, fontWeight: '700' }}>✦  Welcome to Nexo, {fullName || 'Hero'}!</Text>
          <Text style={{ color: C.sub, fontSize: 12, marginTop: 4, lineHeight: 17 }}>Teri ID ban gayi - @{username || 'username'}, ab bas ek click dur hai Home se.</Text>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleFinish}>
          <Text style={styles.primaryText}>Create Account & Go Home  →</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={[styles.footerGray, { color: C.sub }]}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}><Text style={styles.footerPurple}>Log in</Text></TouchableOpacity>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  logoN: { color: '#7C3AED', fontSize: 30, fontWeight: '900', lineHeight: 32 },
  logoText: { fontSize: 22, fontWeight: '800', letterSpacing: 2, marginLeft: 6, lineHeight: 24 },
  toggle: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  titleWrap: { alignItems: 'center', marginBottom: 26 },
  heading: { fontSize: 28, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  subHeading: { textAlign: 'center', fontSize: 14, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  inputBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, height: 54, borderRadius: 16, paddingHorizontal: 14 },
  atFix: { fontSize: 16, fontWeight: '700', marginRight: 4 },
  input: { flex: 1, fontSize: 15, fontWeight: '600', paddingVertical: 0 },
  primaryBtn: { backgroundColor: '#7C3AED', height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 20 },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  miniHint: { fontSize: 11, marginTop: 6 },
  infoCard: { borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 18 },
  footer: { flexDirection: 'row', justifyContent: 'center', paddingTop: 24 },
  footerGray: { fontSize: 13 },
  footerPurple: { color: '#7C3AED', fontSize: 13, fontWeight: '700' }
});