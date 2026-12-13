import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  black: '#000000',
  purple: '#6D28D9',
  gray: '#A1A1AA',
  inputBg: '#121214',
  green: '#22C55E',
};

export default function CreatePasswordScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [password, setPassword] = useState('Kanha@123');
  const [showPass, setShowPass] = useState(false);

  // Validation checks
  const has8Chars = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  const allValid = has8Chars && hasUpper && hasNumber && hasSpecial;

  const CheckItem = ({ valid, text }) => (
    <View style={styles.checkRow}>
      <View style={[styles.checkCircle, valid ? styles.checkValid : styles.checkInvalid]}>
        <Ionicons name="checkmark" size={14} color="black" />
      </View>
      <Text style={[styles.checkText, valid && styles.checkTextValid]}>{text}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <View style={[styles.container, isDesktop && styles.containerDesktop]}>
          
          {/* Back */}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Create Password</Text>
            <Text style={styles.subTitle}>Create a strong password to secure{'\n'}your account.</Text>
          </View>

          {/* Input */}
          <View style={styles.inputSection}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputBox}>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                placeholder="Enter password"
                placeholderTextColor={COLORS.gray}
              />
              <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                <Ionicons name={showPass ? "eye-outline" : "eye-off-outline"} size={20} color={COLORS.gray} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Checks */}
          <View style={styles.checksBox}>
            <CheckItem valid={has8Chars} text="At least 8 characters" />
            <CheckItem valid={hasUpper} text="One uppercase letter" />
            <CheckItem valid={hasNumber} text="One number" />
            <CheckItem valid={hasSpecial} text="One special character" />
          </View>

          <View style={{ flex: 1 }} />

          {/* Button */}
          <TouchableOpacity 
            style={[styles.btn, !allValid && styles.btnDisabled]} 
            activeOpacity={0.8} 
            disabled={!allValid}
            onPress={() => navigation.navigate('PasswordStrength')}
          >
            <Text style={styles.btnText}>Continue</Text>
          </TouchableOpacity>

        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.black },
  wrapper: { flex: 1, backgroundColor: COLORS.black },
  wrapperDesktop: { alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, backgroundColor: COLORS.black, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 30 },
  containerDesktop: { width: 390, height: 780, borderWidth: 1, borderColor: '#1F1F23', borderRadius: 32 },
  backBtn: { width: 32, height: 32, justifyContent: 'center' },
  header: { alignItems: 'center', marginTop: 20 },
  title: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  subTitle: { color: COLORS.gray, fontSize: 14, textAlign: 'center', marginTop: 10, lineHeight: 20 },
  inputSection: { marginTop: 50 },
  label: { color: 'white', fontSize: 14, marginBottom: 8 },
  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.inputBg, borderRadius: 12, paddingHorizontal: 16, height: 52 },
  input: { flex: 1, color: 'white', fontSize: 16 },
  checksBox: { marginTop: 24, gap: 14 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkCircle: { width: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  checkValid: { backgroundColor: COLORS.green },
  checkInvalid: { backgroundColor: '#2A2A2E' },
  checkText: { color: COLORS.gray, fontSize: 14 },
  checkTextValid: { color: 'white' },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
