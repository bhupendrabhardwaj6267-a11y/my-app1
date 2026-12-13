import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function TwoFactorScreen({ navigation }) {
  const [otp, setOtp] = useState(['8','5','2','3','9','0']);
  const [trusted, setTrusted] = useState(true);
  const inputs = useRef([]);

  const handleChange = (text, index) => {
    if (/[^0-9]/.test(text)) return;
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);
    if (text && index < 5) {
      inputs.current[index + 1].focus();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>{"<"}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Two-Factor Authentication</Text>
      </View>

      <View style={styles.iconCircle}>
        <Text style={styles.iconText}>2FA</Text>
      </View>

      <Text style={styles.subText}>Enter the 6-digit code from your{'\n'}authenticator app.</Text>

      <View style={styles.otpRow}>
        {otp.map((digit, i) => (
          <TextInput
            key={i}
            ref={(ref) => (inputs.current[i] = ref)}
            style={styles.otpBox}
            keyboardType="number-pad"
            maxLength={1}
            value={digit}
            onChangeText={(t) => handleChange(t, i)}
            selectTextOnFocus
          />
        ))}
      </View>

      <TouchableOpacity style={styles.trustRow} onPress={() => setTrusted(!trusted)}>
        <View style={[styles.checkBox, trusted && styles.checkBoxActive]}>
          {trusted? <Ionicons name="refresh" size={12} color="#fff" /> : null}
        </View>
        <Text style={styles.trustText}>Trust this device for 30 seconds</Text>
      </TouchableOpacity>

      <View style={{ flex: 1 }} />

      <View style={styles.bottomArea}>
        <TouchableOpacity style={styles.verifyBtn} onPress={() => navigation.replace('VerificationSuccessScreen')}>
          <Text style={styles.verifyText}>Verify</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.helpBtn}>
          <Text style={styles.helpText}>Can't access your code?</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 40 },
  back: { color: '#fff', fontSize: 24, marginRight: 15 },
  title: { color: '#fff', fontSize: 16, fontWeight: '600' },
  iconCircle: { width: 130, height: 130, borderRadius: 65, backgroundColor: '#1E1E22', alignSelf: 'center', justifyContent: 'center', alignItems: 'center', marginBottom: 30 },
  iconText: { color: '#fff', fontSize: 42, fontWeight: '800' },
  subText: { color: '#A1A1AA', textAlign: 'center', fontSize: 14, marginBottom: 30 },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between' },
  otpBox: { width: 48, height: 54, borderWidth: 1, borderColor: '#3F3F46', borderRadius: 10, textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: '700' },
  trustRow: { flexDirection: 'row', alignItems: 'center', marginTop: 30 },
  checkBox: { width: 24, height: 24, borderRadius: 6, backgroundColor: '#2A2A2E', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  checkBoxActive: { backgroundColor: '#6D28D9' },
  trustText: { color: '#fff', fontSize: 13 },
  bottomArea: { marginBottom: 50 }, // niche se 50 ka gap
  verifyBtn: { backgroundColor: '#6D28D9', borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  verifyText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  helpBtn: { borderWidth: 1, borderColor: '#3F3F46', borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 20 }, // beech me 20 ka gap
  helpText: { color: '#71717A', fontWeight: '600' }
});

