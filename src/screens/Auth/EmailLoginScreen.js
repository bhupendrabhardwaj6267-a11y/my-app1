import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AuthButton from '../../../components/AuthButton';

export default function EmailLoginScreen({ navigation }) {
  const [email, setEmail] = useState('rohanmahta@email.com');
  const [password, setPassword] = useState('12345678');
  const [showPass, setShowPass] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        
        {/* Back Arrow - Coding se banaya hua */}
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>{"<"}</Text>
        </TouchableOpacity>

        {/* Heading */}
        <View style={styles.header}>
          <Text style={styles.heading}>Log in with Email</Text>
          <Text style={styles.subHeading}>Enter your email and password{"\n"}to access your account.</Text>
        </View>

        {/* Inputs */}
        <View style={{width:'100%'}}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="email.com"
            placeholderTextColor="#6B7280"
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordBox}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor="#6B7280"
              secureTextEntry={!showPass}
              style={styles.passwordInput}
            />
            <TouchableOpacity onPress={()=> setShowPass(!showPass)}>
              <Text style={styles.eyeIcon}>{showPass ? "👁️" : "🚫"}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Spacer to push button down */}
        <View style={{flex:1}} />

        {/* Login Button - AuthButton reuse kiya */}
        <View style={{width:'100%', marginBottom: 30}}>
          <AuthButton 
            title="Log in" 
            variant="primary" 
            onPress={() => navigation.replace('Home')} 
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerGray}>Don't have an accont? </Text>
          <TouchableOpacity onPress={()=> navigation.navigate('Signup')}>
            <Text style={styles.footerPurple}>Sing up</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'black' },
  inner: { flexGrow: 1, backgroundColor: 'black', paddingHorizontal: 24, paddingTop: 10 },
  backBtn: { width: 32, height: 32, justifyContent: 'center', marginBottom: 20 },
  backArrow: { color: 'white', fontSize: 28, fontWeight: '300' },
  header: { alignItems: 'center', marginBottom: 36 },
  heading: { color: 'white', fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
  subHeading: { color: '#9CA3AF', textAlign: 'center', fontSize: 15, lineHeight: 22 },
  label: { color: 'white', fontSize: 15, marginBottom: 8, marginTop: 8 },
  input: { backgroundColor: '#1A1A1E', color: 'white', borderRadius: 10, height: 50, paddingHorizontal: 16, fontSize: 15, marginBottom: 16 },
  passwordBox: { backgroundColor: '#1A1A1E', borderRadius: 10, height: 50, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  passwordInput: { flex: 1, color: 'white', fontSize: 15 },
  eyeIcon: { fontSize: 16, color: '#6B7280' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingBottom: 10 },
  footerGray: { color: '#9CA3AF', fontSize: 13 },
  footerPurple: { color: '#7C3AED', fontSize: 13, fontWeight: '600' }
});
