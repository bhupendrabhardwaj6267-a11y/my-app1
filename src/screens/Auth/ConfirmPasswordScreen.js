import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  black: '#000000',
  purple: '#6D28D9',
  gray: '#A1A1AA',
  inputBg: '#121214',
};

export default function ConfirmPasswordScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [password, setPassword] = useState('Kanha@123');
  const [confirmPass, setConfirmPass] = useState('Kanha@123');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const isMatch = password.length > 0 && password === confirmPass;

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
            <Text style={styles.title}>Confirm Password</Text>
            <Text style={styles.subTitle}>Re-enter your password to continue.</Text>
          </View>

          {/* Inputs */}
          <View style={styles.form}>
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

            <Text style={[styles.label, { marginTop: 20 }]}>Confirm Password</Text>
            <View style={[styles.inputBox, !isMatch && confirmPass.length > 0 && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={confirmPass}
                onChangeText={setConfirmPass}
                secureTextEntry={!showConfirm}
                placeholder="Confirm password"
                placeholderTextColor={COLORS.gray}
              />
              <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
                <Ionicons name={showConfirm ? "eye-outline" : "eye-off-outline"} size={20} color={COLORS.gray} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ flex: 1 }} />

          {/* Button */}
          <TouchableOpacity 
            style={[styles.btn, !isMatch && styles.btnDisabled]} 
            activeOpacity={0.8} 
            disabled={!isMatch}
            onPress={() => navigation.navigate('GetToKnowYou')}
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
  subTitle: { color: COLORS.gray, fontSize: 14, textAlign: 'center', marginTop: 8 },
  form: { marginTop: 60 },
  label: { color: 'white', fontSize: 14, marginBottom: 8 },
  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.inputBg, borderRadius: 12, paddingHorizontal: 16, height: 52, borderWidth: 1, borderColor: 'transparent' },
  inputError: { borderColor: '#ff4444' },
  input: { flex: 1, color: 'white', fontSize: 16 },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
