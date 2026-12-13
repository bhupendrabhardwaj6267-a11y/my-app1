import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar } from 'react-native';

export default function OtpScreen({ navigation, route }) {
  const phone = route?.params?.phone || '+91 98765 43210';
  const [otp, setOtp] = useState(['1','2','3','4','5','6']);
  const [timer, setTimer] = useState(30);
  const inputs = useRef([]);

  useEffect(() => {
    if (timer === 0) return;
    const interval = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (text, index) => {
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);
    if (text && index < 5) {
      inputs.current[index + 1].focus();
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' &&!otp[index] && index > 0) {
      inputs.current[index - 1].focus();
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <View style={styles.container}>

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Enter OTP</Text>
          <Text style={styles.subtitle}>We've sent a 6-digit code to{"\n"}{phone}</Text>
        </View>

        <View style={styles.otpRow}>
          {otp.map((digit, i) => (
            <TextInput
              key={i}
              ref={ref => inputs.current[i] = ref}
              value={digit}
              onChangeText={(t) => handleChange(t, i)}
              onKeyPress={(e) => handleKeyPress(e, i)}
              keyboardType="number-pad"
              maxLength={1}
              style={styles.otpBox}
            />
          ))}
        </View>

        <TouchableOpacity disabled={timer!== 0} onPress={() => setTimer(30)}>
          <Text style={styles.resendText}>
            Didn't receive code? Resend OTP {timer > 0? `[00:${timer < 10? '0' + timer : timer}]` : ''}
          </Text>
        </TouchableOpacity>

        <View style={{flex: 1}} />

        <TouchableOpacity 
  style={styles.btn} 
  activeOpacity={0.8} 
  onPress={() => {
    // OTP ka logic yahan
    const finalOtp = otp.join('');
    console.log(finalOtp);
    
    // Next page pe bhejne ke liye ye line
    navigation.navigate('PhoneVerified');
  }}
>
  <Text style={styles.btnText}>Verify OTP</Text>
</TouchableOpacity>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  container: { flex: 1, backgroundColor: '#000', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 30 },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backIcon: { color: '#fff', fontSize: 32 },
  header: { marginTop: 30, alignItems: 'center' },
  title: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  subtitle: { color: '#A1A1A1', fontSize: 15, marginTop: 12, textAlign: 'center', lineHeight: 20 },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 80, gap: 8 },
  otpBox: {
    width: 48, height: 52,
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: '#8B8B8B',
    borderRadius: 8,
    color: '#fff', fontSize: 20, fontWeight: '700',
    textAlign: 'center'
  },
  resendText: { color: '#A1A1A1', fontSize: 13, textAlign: 'center', marginTop: 25 },
  btn: { backgroundColor: '#5B21B6', borderRadius: 10, paddingVertical: 16, alignItems: 'center', marginBottom: 50 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
