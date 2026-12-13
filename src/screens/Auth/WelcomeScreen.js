import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = { black: '#000000', purple: '#6D28D9', gray: '#A1A1AA', purpleLight: '#8B5CF6' };

export default function WelcomeScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <View style={[styles.container, isDesktop && styles.containerDesktop]}>
          
          <View style={styles.centerContent}>
            {/* Premium Icon Section - tere wale drawing ki jagah ye */}
            <View style={styles.iconWrapper}>
              <View style={styles.glowCircle1} />
              <View style={styles.glowCircle2} />
              <View style={styles.mainIconCircle}>
                <Ionicons name="checkmark-done" size={50} color="white" />
              </View>
              {/* Floating confetti dots */}
              <View style={[styles.dot, { top: 10, left: 10, backgroundColor: COLORS.purpleLight }]} />
              <View style={[styles.dot, { top: 20, right: 15, backgroundColor: '#fff' }]} />
              <View style={[styles.dot, { bottom: 15, left: 20, backgroundColor: COLORS.purple }]} />
              <View style={[styles.dot, { bottom: 25, right: 5, backgroundColor: COLORS.purpleLight, width: 6, height: 6 }]} />
              <Ionicons name="sparkles" size={16} color={COLORS.purpleLight} style={{ position: 'absolute', top: -5, right: 25 }} />
            </View>

            <Text style={styles.title}>Welcome to Nexo!</Text>
            <Text style={styles.subTitle}>Your account has been created</Text>
            <Text style={styles.subTitle}>successfully.</Text>
          </View>

          <View style={styles.bottomBtns}>
            <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('SeeYouSoon')}>
              <Text style={styles.btnText}>Explore Nexo</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnOutline} onPress={() => navigation.navigate('Home')}>
              <Text style={styles.btnOutlineText}>Go to Home</Text>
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
  container: { flex: 1, backgroundColor: COLORS.black, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 30, justifyContent: 'space-between' },
  containerDesktop: { width: 390, height: 780, borderWidth: 1, borderColor: '#1F1F23', borderRadius: 32 },
  centerContent: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 40 },
  iconWrapper: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center', marginBottom: 30 },
  glowCircle1: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(109,40,217,0.15)' },
  glowCircle2: { position: 'absolute', width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(109,40,217,0.25)' },
  mainIconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.purple, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.purple, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 20, elevation: 10 },
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
  title: { color: 'white', fontSize: 24, fontWeight: 'bold', marginTop: 10 },
  subTitle: { color: COLORS.gray, fontSize: 14, textAlign: 'center', marginTop: 4 },
  bottomBtns: { width: '100%' },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  btnOutline: { borderWidth: 1, borderColor: '#3A3A3C', borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%', marginTop: 12 },
  btnOutlineText: { color: 'white', fontSize: 16, fontWeight: '600' },
});
