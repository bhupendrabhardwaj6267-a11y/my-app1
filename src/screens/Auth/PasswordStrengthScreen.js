import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  black: '#000000',
  purple: '#6D28D9',
  gray: '#A1A1AA',
  inputBg: '#121214',
  green: '#00FF66',
  darkBar: '#1E1E24',
};

export default function PasswordStrengthScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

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
            <Text style={styles.title}>Password Strength</Text>
            <Text style={styles.subTitle}>Your password strength is</Text>
            <Text style={styles.strongText}>Strong</Text>

            {/* Strength Bars */}
            <View style={styles.barRow}>
              <View style={[styles.bar, styles.barActive]} />
              <View style={[styles.bar, styles.barActive]} />
              <View style={[styles.bar, styles.barActive]} />
              <View style={[styles.bar, styles.barInactive]} />
            </View>
          </View>

          {/* Shield Icon */}
          <View style={styles.iconSection}>
            <View style={styles.shield}>
              <Ionicons name="shield" size={90} color={COLORS.purple} />
              <View style={styles.lockPos}>
                <Ionicons name="lock-closed" size={32} color="white" />
              </View>
            </View>
          </View>

          {/* Tips Box */}
          <View style={styles.tipsBox}>
            <Text style={styles.tipsTitle}>Tips to keep your account safe:</Text>
            <Text style={styles.tip}>•  Use a unique password</Text>
            <Text style={styles.tip}>•  Don't share with anyone</Text>
            <Text style={styles.tip}>•  Enable 2FA after sing up</Text>
          </View>

          <View style={{ flex: 1 }} />

          {/* Button */}
          <TouchableOpacity 
            style={styles.btn} 
            activeOpacity={0.8} 
            onPress={() => navigation.navigate('ConfirmPassword')}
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
  subTitle: { color: COLORS.gray, fontSize: 14, marginTop: 8 },
  strongText: { color: COLORS.green, fontSize: 22, fontWeight: 'bold', marginTop: 12 },
  barRow: { flexDirection: 'row', gap: 8, marginTop: 18, width: '100%' },
  bar: { flex: 1, height: 10, borderRadius: 5 },
  barActive: { backgroundColor: COLORS.green },
  barInactive: { backgroundColor: COLORS.darkBar },
  iconSection: { alignItems: 'center', marginTop: 35 },
  shield: { width: 100, height: 100, justifyContent: 'center', alignItems: 'center' },
  lockPos: { position: 'absolute', top: 32 },
  tipsBox: { backgroundColor: COLORS.inputBg, borderRadius: 12, padding: 16, marginTop: 30 },
  tipsTitle: { color: 'white', fontSize: 14, marginBottom: 12 },
  tip: { color: COLORS.gray, fontSize: 14, marginTop: 8, lineHeight: 20 },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
