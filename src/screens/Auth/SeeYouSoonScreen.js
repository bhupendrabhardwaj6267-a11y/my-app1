import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = { black: '#000000', purple: '#6D28D9', gray: '#A1A1AA', purpleLight: '#A78BFA' };

export default function SeeYouSoonScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <View style={[styles.container, isDesktop && styles.containerDesktop]}>
          
          <View style={styles.centerContent}>
            {/* Tere darwaze ki jagah ye premium icon */}
            <View style={styles.iconWrapper}>
              <View style={styles.glowCircle1} />
              <View style={styles.glowCircle2} />
              <View style={styles.mainIconCircle}>
                <View style={styles.connectedIcons}>
                  <Ionicons name="people" size={36} color="white" />
                </View>
              </View>
              {/* Small floating elements for grow feel */}
              <View style={styles.miniBadge1}>
                <Ionicons name="trending-up" size={12} color="white" />
              </View>
              <View style={styles.miniBadge2}>
                <Ionicons name="heart" size={12} color="white" />
              </View>
              <Ionicons name="sparkles" size={14} color={COLORS.purpleLight} style={{ position: 'absolute', top: 5, right: 20 }} />
            </View>

            <Text style={styles.title}>See you soon!</Text>
            <Text style={styles.subTitle}>You've successfully signed up.</Text>
            <Text style={styles.subTitle}>Let's connect and grow together.</Text>
          </View>

          <View style={styles.bottomBtns}>
            <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Login')}>
              <Text style={styles.btnText}>Log In Now</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnOutline} onPress={() => navigation.navigate('Home')}>
              <Text style={styles.btnOutlineText}>Back To Home</Text>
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
  mainIconCircle: { width: 85, height: 85, borderRadius: 42, backgroundColor: COLORS.purple, alignItems: 'center', justifyContent: 'center', elevation: 10 },
  connectedIcons: { alignItems: 'center', justifyContent: 'center' },
  miniBadge1: { position: 'absolute', bottom: 30, right: 15, width: 28, height: 28, borderRadius: 14, backgroundColor: '#22C55E', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.black },
  miniBadge2: { position: 'absolute', bottom: 50, left: 15, width: 24, height: 24, borderRadius: 12, backgroundColor: '#EC4899', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.black },
  title: { color: 'white', fontSize: 24, fontWeight: 'bold', marginTop: 10 },
  subTitle: { color: COLORS.gray, fontSize: 14, textAlign: 'center', marginTop: 4 },
  bottomBtns: { width: '100%' },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  btnOutline: { borderWidth: 1, borderColor: '#3A3A3C', borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%', marginTop: 12 },
  btnOutlineText: { color: 'white', fontSize: 16, fontWeight: '600' },
});
