import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import VerificationFailedModal from './VerificationFailedModal';
import { useNavigation } from "@react-navigation/native";

export default function VerificationSuccessScreen() {
  const navigation = useNavigation();
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="chevron-back" size={24} color="#fff" />
        <Text style={styles.headerTitle}>Two-Factor Authentication</Text>
      </View>
      <View style={styles.center}>
        <View style={styles.iconBg}>
          <View style={styles.shieldIcon}>
            <Ionicons name="shield-checkmark-outline" size={60} color="#7C3AED" />
          </View>
        </View>
        <Text style={styles.title}>You're all set!</Text>
        <Text style={styles.subTitle}>Your identity has been verified{'\n'}successfully.</Text>
      </View>
      <View style={styles.bottom}>
        <TouchableOpacity style={styles.continueBtn} onPress={() =>navigation.replace('Home')}>
          <Text style={styles.btnText}>Continue</Text>
        </TouchableOpacity>
       </View>

      <VerificationFailedModal
        visible={showFailed}
        onCancel={() => setShowFailed(false)}
        onRetry={() => setShowFailed(false)}
      />

</SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 15 },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: '600' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginBottom: 100 },
  iconBg: { width: 140, height: 140, borderRadius: 70, backgroundColor: '#1A1625', justifyContent: 'center', alignItems: 'center', marginBottom: 25 },
  shieldIcon: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#1E1A2E', justifyContent: 'center', alignItems: 'center' },
  title: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 10 },
  subTitle: { color: '#9CA3AF', fontSize: 14, textAlign: 'center', lineHeight: 20 },
  bottom: { marginBottom: 50 },
  continueBtn: { backgroundColor: '#6D28D9', borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
