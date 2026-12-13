import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  black: '#000000',
  darkInput: '#121214',
  purple: '#6D28D9',
  gray: '#A1A1AA',
  lightGray: '#E4E4E7',
};

export default function SignupWithEmailScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [email, setEmail] = useState('rohanmahta@email.com');

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <View style={[styles.container, isDesktop && styles.containerDesktop]}>
          
          {/* Header Back */}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>

          {/* Title */}
          <View style={styles.titleBox}>
            <Text style={styles.title}>Sign up with Email</Text>
            <Text style={styles.subTitle}>Enter your email address to get started.</Text>
          </View>

          {/* Input */}
          <View style={styles.inputBox}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              placeholderTextColor="#52525B"
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Spacer */}
          <View style={{ flex: 1 }} />

          {/* Continue Button */}
          <TouchableOpacity style={styles.btn} activeOpacity={0.8} onPress={() => navigation.navigate('EmailVerified')}>
            <Text style={styles.btnText}>Continue</Text>
          </TouchableOpacity>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.footerLink}>Log in</Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.black },
  wrapper: { flex: 1, backgroundColor: COLORS.black },
  wrapperDesktop: { alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, backgroundColor: COLORS.black, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 20 },
  containerDesktop: { width: 390, height: 780, borderWidth: 1, borderColor: '#1F1F23', borderRadius: 32 },
  backBtn: { width: 32, height: 32, justifyContent: 'center', marginBottom: 10 },
  titleBox: { alignItems: 'center', marginTop: 30, marginBottom: 50 },
  title: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  subTitle: { color: COLORS.gray, fontSize: 14, marginTop: 8, textAlign: 'center' },
  inputBox: { width: '100%' },
  label: { color: COLORS.lightGray, fontSize: 15, marginBottom: 8, fontWeight: '500' },
  input: { backgroundColor: COLORS.darkInput, color: 'white', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 16, fontSize: 15, borderWidth: 1, borderColor: '#1F1F23' },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%', marginTop: 20 },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 28 },
  footerText: { color: COLORS.gray, fontSize: 13 },
  footerLink: { color: COLORS.purple, fontSize: 13, fontWeight: 'bold' },
});
