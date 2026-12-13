import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  black: '#000000',
  purple: '#6D28D9',
  gray: '#A1A1AA',
  inputBg: '#121214',
  green: '#00FF66',
};

export default function GetToKnowYouScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [fullName, setFullName] = useState('Rohan Mehta');
  const [username, setUsername] = useState('rohanmehta');

  // Simple check - username available
  const isAvailable = username.length >= 3;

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
            <Text style={styles.title}>Let's get to know you</Text>
            <Text style={styles.subTitle}>Enter your name and create a{'\n'}unique username.</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputBox}>
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter full name"
                placeholderTextColor={COLORS.gray}
              />
            </View>

            <Text style={[styles.label, { marginTop: 20 }]}>Username</Text>
            <View style={styles.inputBox}>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                placeholder="Enter username"
                placeholderTextColor={COLORS.gray}
              />
              {isAvailable && (
                <View style={styles.greenCheck}>
                  <Ionicons name="checkmark" size={16} color="black" />
                </View>
              )}
            </View>

            {isAvailable ? (
              <Text style={styles.availableText}>Username available</Text>
            ) : (
              <Text style={styles.unavailableText}>Enter at least 3 characters</Text>
            )}
          </View>

          <View style={{ flex: 1 }} />

          {/* Button */}
          <TouchableOpacity 
            style={[styles.btn, !isAvailable && styles.btnDisabled]} 
            activeOpacity={0.8}
            disabled={!isAvailable || !fullName}
            onPress={() => navigation.navigate('DateOfBirth')}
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
  subTitle: { color: COLORS.gray, fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  form: { marginTop: 50 },
  label: { color: COLORS.gray, fontSize: 14, marginBottom: 8 },
  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.inputBg, borderRadius: 12, paddingHorizontal: 16, height: 52 },
  input: { flex: 1, color: 'white', fontSize: 16, fontWeight: '600' },
  greenCheck: { width: 22, height: 22, borderRadius: 11, backgroundColor: COLORS.green, justifyContent: 'center', alignItems: 'center' },
  availableText: { color: COLORS.green, fontSize: 13, marginTop: 10 },
  unavailableText: { color: '#ff4444', fontSize: 13, marginTop: 10 },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
