import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const COLORS = {
  bg: '#000000',
  card: '#1C1C1E',
  blue: '#1877F2',
};

export default function FacebookPermissionScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <View style={[styles.phoneFrame, isDesktop && styles.phoneFrameDesktop]}>
          
          {/* Card */}
          <View style={styles.card}>
            {/* Top Row */}
            <View style={styles.topRow}>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <View style={styles.fbCircle}>
                <Text style={styles.fbText}>f</Text>
              </View>
            </View>

            {/* Avatar */}
            <View style={styles.avatarOuter}>
              <View style={styles.avatarInner}>
                <View style={styles.head} />
                <View style={styles.body} />
              </View>
            </View>

            <Text style={styles.title}>Continue as Rahul</Text>
            <Text style={styles.email}>rahul.kumar@email.com</Text>

            <TouchableOpacity style={styles.continueBtn} onPress={() => navigation.replace('Home')}>
              <Text style={styles.continueBtnText}>Continue</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerText}>
            This allows Facebook to access your name and email.
          </Text>

        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  wrapper: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' },
  wrapperDesktop: { backgroundColor: '#000' },
  phoneFrame: { width: '100%', maxWidth: 380, paddingHorizontal: 24, alignItems: 'center' },
  phoneFrameDesktop: { borderWidth: 1, borderColor: '#222', borderRadius: 40, paddingVertical: 60 },
  card: { width: '100%', backgroundColor: COLORS.card, borderRadius: 24, padding: 20 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  cancelText: { color: COLORS.blue, fontSize: 17, fontWeight: '400' },
  fbCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.blue, alignItems: 'center', justifyContent: 'center' },
  fbText: { color: 'white', fontSize: 26, fontWeight: 'bold', marginTop: -2 },
  avatarOuter: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#8E8E93', alignSelf: 'center', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 20 },
  avatarInner: { width: 100, height: 100, alignItems: 'center', justifyContent: 'flex-end' },
  head: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#C7C7CC', marginBottom: 6, marginTop: 20 },
  body: { width: 70, height: 35, borderTopLeftRadius: 35, borderTopRightRadius: 35, backgroundColor: '#C7C7CC' },
  title: { color: 'white', fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  email: { color: '#8E8E93', fontSize: 14, textAlign: 'center', marginTop: 6 },
  continueBtn: { backgroundColor: COLORS.blue, borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 32 },
  continueBtnText: { color: 'white', fontSize: 17, fontWeight: '600' },
  footerText: { color: '#8E8E93', fontSize: 13, textAlign: 'center', marginTop: 18, lineHeight: 18, paddingHorizontal: 10 },
});
