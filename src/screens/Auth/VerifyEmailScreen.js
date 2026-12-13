import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  black: '#000000',
  purple: '#6D28D9',
  gray: '#A1A1AA',
  lightGray: '#E4E4E7',
  iconBg: '#121214',
  border: '#2A2A2E',
};

export default function VerifyEmailScreen({ navigation, route }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  
  // Email pichle screen se aayega, nahi aaya to ye default
  const email = route?.params?.email || 'rohanmehta@gmail.com';

  const handleOpenEmail = async () => {
    // Gmail open karne ki koshish karega
    const url = 'mailto:';
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      Linking.openURL(url);
    } else {
      Alert.alert('Email app nahi mila');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <View style={[styles.container, isDesktop && styles.containerDesktop]}>
          
          {/* Back Button */}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>

          {/* Icon */}
          <View style={styles.iconSection}>
            <View style={styles.iconCircle}>
              <Ionicons name="mail-outline" size={64} color="#C4B5FD" />
            </View>
          </View>

          {/* Text */}
          <View style={styles.textBox}>
            <Text style={styles.title}>Verify Your Email</Text>
            <Text style={styles.subTitle}>
              We've sent a verification link to{'\n'}
              <Text style={styles.emailBold}>{email}</Text>
              {'\n'}Please check your inbox
            </Text>
          </View>

          {/* Spacer */}
          <View style={{ flex: 1 }} />

          {/* Buttons */}
          <View style={styles.btnGroup}>
            <TouchableOpacity style={styles.btnPrimary} activeOpacity={0.8} onPress={handleOpenEmail}>
              <Text style={styles.btnPrimaryText}>Open Email App</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnOutline} activeOpacity={0.8} onPress={() => Alert.alert('Email Resend', `${email} pe dobara bhej diya`)}>
              <Text style={styles.btnOutlineText}>Resend Email</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnOutline} activeOpacity={0.8} onPress={() => navigation.goBack()}>
              <Text style={styles.btnOutlineText}>Change Email</Text>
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
  container: { flex: 1, backgroundColor: COLORS.black, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 30 },
  containerDesktop: { width: 390, height: 780, borderWidth: 1, borderColor: '#1F1F23', borderRadius: 32 },
  backBtn: { width: 32, height: 32, justifyContent: 'center' },
  iconSection: { alignItems: 'center', marginTop: 40 },
  iconCircle: { width: 110, height: 110, borderRadius: 55, backgroundColor: COLORS.iconBg, justifyContent: 'center', alignItems: 'center' },
  textBox: { alignItems: 'center', marginTop: 24 },
  title: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  subTitle: { color: COLORS.gray, fontSize: 14, textAlign: 'center', marginTop: 14, lineHeight: 20 },
  emailBold: { color: COLORS.lightGray, fontWeight: '600' },
  btnGroup: { gap: 14, width: '100%' },
  btnPrimary: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  btnPrimaryText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  btnOutline: { backgroundColor: 'transparent', borderRadius: 12, paddingVertical: 15, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  btnOutlineText: { color: 'white', fontSize: 15, fontWeight: '600' },
});
