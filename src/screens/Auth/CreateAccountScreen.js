import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export default function CreateAccountScreen({ navigation, onBack, onLogin }) {
  const [fullName, setFullName] = useState('Rohan Mehta');
  const [email, setEmail] = useState('rohanmehta@gmail.com');
  const [password, setPassword] = useState('1234567890');
  const [showPassword, setShowPassword] = useState(false);
  const [agree, setAgree] = useState(true);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>Create Your Account</Text>
            <Text style={styles.subtitle}>Join Nexo today! It's quick{'\n'}and easy.</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Full Name"
              placeholderTextColor="#666"
            />

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor="#666"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor="#666"
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color="#888" />
              </TouchableOpacity>
            </View>

            <View style={styles.checkboxRow}>
              <TouchableOpacity 
                style={[styles.checkbox, agree && styles.checkboxActive]} 
                onPress={() => setAgree(!agree)}
              >
                {agree && <Ionicons name="checkmark" size={14} color="#fff" />}
              </TouchableOpacity>
              <Text style={styles.checkText}>I agree to the </Text>
              <TouchableOpacity>
                <Text style={styles.link}>Terms & Privacy Policy</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.bottom}>
            <TouchableOpacity 
              style={[styles.signUpBtn, !agree && { opacity: 0.5 }]} 
              onPress={() => navigation.navigate('TwoFactor')}
              disabled={!agree}
            >
              <Text style={styles.signUpText}>Sign Up</Text>
            </TouchableOpacity>

            <View style={styles.loginRow}>
              <Text style={styles.alreadyText}>Already have an account? </Text>
              <TouchableOpacity onPress={onLogin}>
                <Text style={styles.loginText}>Log in</Text>
              </TouchableOpacity>
            </View>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  scroll: { flexGrow: 1, padding: 24, paddingTop: 10 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', marginTop: 10 },
  header: { alignItems: 'center', marginTop: 20, marginBottom: 30 },
  title: { color: '#fff', fontSize: 22, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: '#9CA3AF', fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  form: { width: '100%' },
  label: { color: '#D1D5DB', fontSize: 14, marginBottom: 8, marginTop: 16 },
  input: {
    backgroundColor: '#1A1A1E',
    color: '#fff',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    fontWeight: '600',
  },
  passwordContainer: {
    backgroundColor: '#1A1A1E',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  passwordInput: { flex: 1, color: '#fff', paddingVertical: 14, fontSize: 15, fontWeight: '600' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginTop: 24, flexWrap: 'wrap' },
  checkbox: { width: 20, height: 20, borderRadius: 5, backgroundColor: '#2A2A2E', borderWidth: 1, borderColor: '#3A3A3E', alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { backgroundColor: '#6D28D9', borderColor: '#6D28D9' },
  checkText: { color: '#D1D5DB', fontSize: 13, marginLeft: 8 },
  link: { color: '#6D28D9', fontSize: 13, fontWeight: '600' },
  bottom: { flex: 1, justifyContent: 'flex-end', marginTop: 40 },
  signUpBtn: { backgroundColor: '#6D28D9', borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  signUpText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20, marginBottom: 10 },
  alreadyText: { color: '#D1D5DB', fontSize: 13 },
  loginText: { color: '#6D28D9', fontSize: 13, fontWeight: '600' },
});
