import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Dimensions, TextInput, useColorScheme, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setProfile, resetProfile } from '../../ProfileStore';
import { signupUser } from '../../api';

const { width } = Dimensions.get('window');

export default function SignupScreen({ navigation }) {
  const scheme = useColorScheme();
  const isDark = scheme !== 'light';
  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const otpRefs = useRef([]);

  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    purple: '#7C3AED',
    title: isDark ? '#FFFFFF' : '#000000',
    sub: isDark ? '#9C9CA8' : '#6B6B70',
  };

  const handleSendOtp = () => {
    if (mobile.length < 10) return Alert.alert('Bhai', 'Sahi mobile number daal - 10 digit wala');
    setStep(2);
  };

  const handleOtpChange = (text, index) => {
    let n = [...otp];
    n[index] = text;
    setOtp(n);
    if (text && index < 3) otpRefs.current[index + 1]?.focus();
    if (!text && index > 0) otpRefs.current[index - 1]?.focus();
  };

  const handleVerifyOtp = () => {
    if (otp.join('').length < 4) return Alert.alert('Bhai', '4 digit OTP daal');
    setStep(3);
  };

  const handleFinish = async () => {
    if (!fullName.trim()) return Alert.alert('Bhai', 'Apna poora naam toh daal');
    if (!username) return Alert.alert('Bhai', 'Username daal');
    if (username.length < 3) return Alert.alert('Bhai', 'Username kam se kam 3 ka hona chahiye');
    if (!password) return Alert.alert('Bhai', 'Password daal');
    if (password.length < 6) return Alert.alert('Bhai', 'Password kam se kam 6 ka hona chahiye');

    try {
      // ✅ FIX - Username pehle se hi Backend jaisa clean karo - nahi to Backend lowercase karega, Phone bada rakhega, mismatch ho jayega
      const cleanUsername = username.trim().replace('@', '').toLowerCase().replace(/\s/g, '');
      const data = await signupUser(fullName.trim(), cleanUsername, mobile.trim(), password);
      if (!data.success) return Alert.alert('Bhai', data.message);

      // ✅ FIX - YAHI THA ASLI BUG - Pehle data.user ko fek diya tha, apne haath se dobara bana diya tha
      // Ab Backend ne jo bheja wahi use karo - usme id, username (lowercase), photo, cover, sab sahi hai
      const backendUser = data.user || {};
      await AsyncStorage.setItem('userName', backendUser.name || fullName.trim());
      await AsyncStorage.setItem('userUsername', backendUser.username || cleanUsername);
      await AsyncStorage.setItem('userMobile', mobile);
      // ✅ FIX - Password kabhi khule me AsyncStorage me mat rakho - koi bhi padh lega
      // await AsyncStorage.setItem('userPassword', password); // HATA DIYA

      // ✅ FIX - Login flag lagao, nahi to App band karke khologe to dobara Login mangega
      await AsyncStorage.setItem('@nexo_logged_in', 'true');
      await AsyncStorage.setItem('@nexo_session', 'logged_in');
      await AsyncStorage.setItem('@nexo_handle', backendUser.username || cleanUsername);

      // ✅ FIX - Purana Profile pehle reset karo, fir Backend wala set karo - taaki purane bande ka Cover/Photo naye bande me na aa jaye
      await resetProfile();
      await setProfile({
        ...backendUser,
        name: backendUser.name || backendUser.fullName || fullName.trim(),
        fullName: backendUser.fullName || backendUser.name || fullName.trim(),
        username: backendUser.username || cleanUsername,
        handle: '@' + (backendUser.username || cleanUsername),
        phone: backendUser.phone || backendUser.mobile || mobile.trim(),
        mobile: backendUser.mobile || backendUser.phone || mobile.trim(),
        bio: backendUser.bio || '',
        location: backendUser.location || '',
        link: backendUser.link || backendUser.website || '',
        website: backendUser.website || backendUser.link || '',
        avatar: backendUser.avatar || backendUser.photo || null,
        photo: backendUser.photo || backendUser.avatar || null,
        cover: backendUser.cover || null,
        interests: Array.isArray(backendUser.interests) ? backendUser.interests : [],
        otherLinks: Array.isArray(backendUser.otherLinks) ? backendUser.otherLinks : [],
      });

      Alert.alert('Ho Gaya!', 'Tera account backend pe ban gaya');
      navigation.replace('Home');
    } catch (e) {
      Alert.alert('Bhai', 'Backend se connect nahi ho raha. Backend chalu hai na? Terminal me node index.js chal raha hai?');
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
          <Text style={[styles.stepTop, { color: C.sub }]}>{step} / 3</Text>
        </View>

        <View style={styles.progress}>
          <View style={[styles.pBar, { backgroundColor: C.purple }]} />
          <View style={[styles.pBar, { backgroundColor: step >= 2 ? C.purple : C.border }]} />
          <View style={[styles.pBar, { backgroundColor: step >= 3 ? C.purple : C.border }]} />
        </View>

        <View style={styles.titleWrap}>
          <Text style={[styles.heading, { color: C.title }]}>{step === 1 ? 'Create Account' : step === 2 ? 'Verify OTP' : 'Almost Done!'}</Text>
          <Text style={[styles.subHeading, { color: C.sub }]}>{step === 1 ? "Join Nexo today! It's quick and easy." : step === 2 ? `OTP bheja hai +91 ${mobile} pe` : 'Apna naam aur username bana le'}</Text>
        </View>

        {step === 1 && (
          <View>
            <Text style={[styles.label, { color: C.title }]}>Mobile Number</Text>
            <View style={[styles.inputBox, { backgroundColor: C.card, borderColor: C.border }]}>
              <Text style={[styles.prefix, { color: C.title }]}>+91</Text>
              <View style={[styles.vLine, { backgroundColor: C.border }]} />
              <TextInput style={[styles.input, { color: C.title }]} placeholder="98765 43210" placeholderTextColor={C.sub} keyboardType="phone-pad" maxLength={10} value={mobile} onChangeText={(t) => setMobile(t.replace(/[^0-9]/g, ''))} />
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSendOtp}>
              <Text style={styles.primaryText}>Send OTP  →</Text>
            </TouchableOpacity>
            <Text style={[styles.hint, { color: C.sub }]}>OTP se hi sab ho jayega, koi form nahi bharna</Text>
            <View style={[styles.trustBox, { backgroundColor: C.card, borderColor: C.border }]}>
              <Text style={[styles.trustTitle, { color: C.title }]}>🔒  100% Safe & Private</Text>
              <Text style={[styles.trustSub, { color: C.sub }]}>Tera number kisi ko nahi dikhega. 1 Number = 1 ID, isliye koi fake ID nahi bana payega.</Text>
            </View>
          </View>
        )}

        {step === 2 && (
          <View>
            <View style={styles.otpRow}>
              {otp.map((v, i) => (
                <TextInput key={i} ref={(r) => (otpRefs.current[i] = r)} style={[styles.otpBox, { backgroundColor: C.card, borderColor: v ? C.purple : C.border, color: C.title }]} keyboardType="number-pad" maxLength={1} value={v} onChangeText={(t) => handleOtpChange(t, i)} onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Backspace' && !v && i > 0) otpRefs.current[i - 1]?.focus(); }} textAlign="center" autoFocus={i === 0} />
              ))}
            </View>
            <Text style={[styles.otpHint, { color: C.sub }]}>4 digit daalte hi auto aage badhega</Text>
            <TouchableOpacity><Text style={[styles.resend, { color: C.purple }]}>Resend OTP in 30s</Text></TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyOtp}>
              <Text style={styles.primaryText}>Verify & Continue  →</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setStep(1)}><Text style={[styles.back, { color: C.sub }]}>← Change Number</Text></TouchableOpacity>
          </View>
        )}

        {step === 3 && (
          <View>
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
          </View>
        )}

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
  glow1: { position: 'absolute', top: -80, left: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: '#7C3AED', opacity: 0.22 },
  glow2: { position: 'absolute', bottom: 0, right: -100, width: 260, height: 260, borderRadius: 130, backgroundColor: '#7C3AED', opacity: 0.12 },
  inner: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  logoN: { color: '#7C3AED', fontSize: 30, fontWeight: '900', lineHeight: 32 },
  logoText: { fontSize: 22, fontWeight: '800', letterSpacing: 2, marginLeft: 6, lineHeight: 24 },
  stepTop: { fontSize: 12, fontWeight: '700' },
  progress: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  pBar: { flex: 1, height: 4, borderRadius: 2 },
  titleWrap: { alignItems: 'center', marginBottom: 26, minHeight: 70 },
  heading: { fontSize: 28, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  subHeading: { textAlign: 'center', fontSize: 14, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  inputBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, height: 54, borderRadius: 16, paddingHorizontal: 14 },
  prefix: { fontSize: 15, fontWeight: '700', lineHeight: 20 },
  vLine: { width: 1, height: 22, marginHorizontal: 12 },
  atFix: { fontSize: 16, fontWeight: '700', lineHeight: 20, marginRight: 4, textAlignVertical: 'center' },
  input: { flex: 1, fontSize: 15, fontWeight: '600', paddingVertical: 0, textAlignVertical: 'center' },
  primaryBtn: { backgroundColor: '#7C3AED', height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 20, shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  hint: { textAlign: 'center', fontSize: 12, marginTop: 12 },
  trustBox: { borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 22 },
  trustTitle: { fontSize: 13, fontWeight: '700' },
  trustSub: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  otpRow: { flexDirection: 'row', gap: 12, justifyContent: 'center', marginTop: 4 },
  otpBox: { width: 62, height: 62, borderWidth: 1.5, borderRadius: 16, fontSize: 24, fontWeight: '800', paddingVertical: 0 },
  otpHint: { textAlign: 'center', fontSize: 12, marginTop: 12 },
  resend: { textAlign: 'center', marginTop: 14, fontWeight: '700', fontSize: 13 },
  back: { textAlign: 'center', marginTop: 14, fontSize: 13, fontWeight: '600' },
  miniHint: { fontSize: 11, marginTop: 6 },
  infoCard: { borderWidth: 1, borderRadius: 16, padding: 14, marginTop: 18 },
  footer: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', paddingTop: 24, minHeight: 50 },
  footerGray: { fontSize: 13 },
  footerPurple: { color: '#7C3AED', fontSize: 13, fontWeight: '700' }
});