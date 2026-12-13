import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, Modal, FlatList, Pressable } from 'react-native';

const COUNTRIES = [
  { code: 'IN', dial: '+91', flag: '🇮🇳', name: 'India' },
  { code: 'NP', dial: '+977', flag: '🇳🇵', name: 'Nepal' },
  { code: 'BT', dial: '+975', flag: '🇧🇹', name: 'Bhutan' },
  { code: 'BD', dial: '+880', flag: '🇧🇩', name: 'Bangladesh' },
  { code: 'PK', dial: '+92', flag: '🇵🇰', name: 'Pakistan' },
  { code: 'LK', dial: '+94', flag: '🇱🇰', name: 'Sri Lanka' },
  { code: 'AE', dial: '+971', flag: '🇦🇪', name: 'UAE' },
  { code: 'US', dial: '+1', flag: '🇺🇸', name: 'USA' },
];

export default function PhoneSignupScreen({ navigation }) {
  const [phone, setPhone] = useState('98765 43210');
  const [selected, setSelected] = useState(COUNTRIES[0]);
  const [showModal, setShowModal] = useState(false);

  const selectCountry = (item) => {
    setSelected(item);
    setShowModal(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <View style={styles.container}>

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Sign up with Phone</Text>
          <Text style={styles.subtitle}>Enter your phone number to{"\n"}continue.</Text>
        </View>

        <View style={styles.inputRow}>
          {/* YE CLICKABLE HAI AB */}
          <TouchableOpacity style={styles.countryBox} onPress={() => setShowModal(true)} activeOpacity={0.7}>
            <Text style={{fontSize: 18}}>{selected.flag}</Text>
            <Text style={styles.countryText}>{selected.code} • {selected.dial}</Text>
          </TouchableOpacity>

          <View style={styles.phoneBox}>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="number-pad"
              style={styles.input}
            />
          </View>
        </View>

        <View style={{flex: 1}} />

        <TouchableOpacity style={styles.btn} activeOpacity={0.8} onPress={() => navigation.navigate('Otp', { phone: `${selected.dial} ${phone}` })}>
          <Text style={styles.btnText}>Send OTP</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity>
            <Text style={styles.link}>Log up</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* COUNTRY PICKER MODAL */}
      <Modal visible={showModal} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowModal(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Select Country</Text>
            <FlatList
              data={COUNTRIES}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.countryRow} onPress={() => selectCountry(item)}>
                  <Text style={styles.flagBig}>{item.flag}</Text>
                  <Text style={styles.countryName}>{item.name}</Text>
                  <Text style={styles.dialText}>{item.dial}</Text>
                  {selected.code === item.code && <Text style={styles.check}>✓</Text>}
                </TouchableOpacity>
              )}
            />
          </View>
        </Pressable>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  container: { flex: 1, backgroundColor: '#000', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 30 },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backIcon: { color: '#fff', fontSize: 32 },
  header: { marginTop: 20, alignItems: 'center' },
  title: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  subtitle: { color: '#9CA3AF', fontSize: 16, marginTop: 10, textAlign: 'center', lineHeight: 22 },
  inputRow: { flexDirection: 'row', marginTop: 60, gap: 12 },
  countryBox: { flexDirection: 'row', backgroundColor: '#2A2A2A', borderWidth: 1, borderColor: '#3A3A3A', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 14, alignItems: 'center', gap: 8 },
  countryText: { color: '#fff', fontSize: 14, fontWeight: '500' },
  phoneBox: { flex: 1, backgroundColor: '#2A2A2A', borderWidth: 1, borderColor: '#3A3A3A', borderRadius: 10, justifyContent: 'center', paddingHorizontal: 15 },
  input: { color: '#fff', fontSize: 16 },
  btn: { backgroundColor: '#5B21B6', borderRadius: 10, paddingVertical: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 80 },
  footerText: { color: '#9CA3AF', fontSize: 14 },
  link: { color: '#6D28D9', fontSize: 14, fontWeight: 'bold' },
  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1A1A1A', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '60%' },
  modalHandle: { width: 40, height: 4, backgroundColor: '#444', borderRadius: 2, alignSelf: 'center', marginBottom: 15 },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 15 },
  countryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#2A2A2A', gap: 12 },
  flagBig: { fontSize: 22 },
  countryName: { color: '#fff', fontSize: 15, flex: 1 },
  dialText: { color: '#9CA3AF', fontSize: 14 },
  check: { color: '#6D28D9', fontSize: 18, fontWeight: 'bold', marginLeft: 10 },
});
