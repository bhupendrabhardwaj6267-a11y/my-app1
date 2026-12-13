import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColorScheme } from 'react-native';

const { width } = Dimensions.get('window');

export default function OnboardingScreen({ navigation }) {
  const scheme = useColorScheme();
  const isDark = scheme !== 'light';
  
  // Nexo Real Colour System - Black Hole Theme
  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    border: isDark ? '#23232E' : '#E5E5EA',
    purple: '#7C3AED',
    title: isDark ? '#FFFFFF' : '#000000',
    sub: isDark ? '#9C9CA8' : '#6B6B70',
    dotInactive: isDark ? '#23232E' : '#D1D1D6',
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: C.bg }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={C.bg} />
      
      {/* Background Glow - Goosebumps Wala Effect */}
      <View style={styles.glow1} />
      <View style={styles.glow2} />
      <View style={styles.glowCenter} />

      {/* Skip Button */}
      <View style={styles.skipContainer}>
        <TouchableOpacity style={[styles.skipButton, { borderColor: C.border, backgroundColor: C.card }]} onPress={() => navigation.replace('Home')}>
          <Text style={[styles.skipText, { color: C.title }]}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Center Content */}
      <View style={styles.center}>
        {/* Logo With Glow */}
        <View style={styles.logoBox}>
          <Text style={styles.logo}>NEXO</Text>
          <View style={styles.logoLine} />
          <Text style={[styles.tagline, { color: C.sub }]}>WHERE THE WORLD CONNECTS</Text>
        </View>
        
        <View style={styles.headingContainer}>
          <Text style={[styles.headingWhite, { color: C.title }]}>Connect</Text>
          <Text style={styles.headingPurple}>With People</Text>
          <Text style={[styles.headingWhite, { color: C.title }]}>Who Matter.</Text>
        </View>

        <View style={styles.subContainer}>
          <Text style={[styles.sub, { color: C.sub }]}>Find and connect with amazing</Text>
          <Text style={[styles.sub, { color: C.sub }]}>people around the world. No noise,</Text>
          <Text style={[styles.sub, { color: C.sub }]}>only real connections.</Text>
        </View>

        {/* Feature Pills */}
        <View style={styles.pills}>
          <View style={[styles.pill, { backgroundColor: C.card, borderColor: C.border }]}>
            <Text style={styles.pillText}>✦ Real People</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: C.card, borderColor: C.border }]}>
            <Text style={styles.pillText}>◉ Live Vibes</Text>
          </View>
        </View>

        <View style={styles.dots}>
          <View style={[styles.dotActive]} />
          <View style={[styles.dot, { backgroundColor: C.dotInactive }]} />
          <View style={[styles.dot, { backgroundColor: C.dotInactive }]} />
        </View>
      </View>

      {/* Next Button */}
      <View style={styles.bottom}>
        <TouchableOpacity style={styles.nextButton} onPress={() => navigation.navigate('Onboarding2')}>
          <Text style={styles.nextText}>Next  →</Text>
        </TouchableOpacity>
        <Text style={[styles.bottomHint, { color: C.sub }]}>Join 1M+ people already on Nexo</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // Glow Effects - Yehi Goosebumps Dega
  glow1: { position: 'absolute', top: -80, left: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: '#7C3AED', opacity: 0.28 },
  glow2: { position: 'absolute', bottom: 100, right: -100, width: 260, height: 260, borderRadius: 130, backgroundColor: '#7C3AED', opacity: 0.18 },
  glowCenter: { position: 'absolute', top: '38%', left: width/2 - 110, width: 220, height: 220, borderRadius: 110, backgroundColor: '#7C3AED', opacity: 0.12 },
  skipContainer: { alignItems: 'flex-end', padding: 20, zIndex: 10 },
  skipButton: { borderWidth: 1, paddingVertical: 8, paddingHorizontal: 22, borderRadius: 20 },
  skipText: { fontSize: 15, fontWeight: '600' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, zIndex: 10 },
  logoBox: { alignItems: 'center', marginBottom: 28 },
  logo: { color: '#FFFFFF', fontSize: 58, fontWeight: '900', letterSpacing: 8, textShadowColor: '#7C3AED', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 30 },
  logoLine: { width: 60, height: 3, backgroundColor: '#7C3AED', borderRadius: 2, marginTop: 8, marginBottom: 8 },
  tagline: { fontSize: 10, fontWeight: '700', letterSpacing: 3 },
  headingContainer: { alignItems: 'center', marginTop: 10 },
  headingWhite: { fontSize: 38, fontWeight: '800', lineHeight: 44, textAlign: 'center' },
  headingPurple: { color: '#7C3AED', fontSize: 38, fontWeight: '800', lineHeight: 44, textAlign: 'center' },
  subContainer: { alignItems: 'center', marginTop: 16 },
  sub: { fontSize: 15, fontWeight: '500', lineHeight: 22, textAlign: 'center' },
  pills: { flexDirection: 'row', gap: 10, marginTop: 22 },
  pill: { borderWidth: 1, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20 },
  pillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  dots: { flexDirection: 'row', marginTop: 28, alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 28, height: 8, borderRadius: 4, backgroundColor: '#7C3AED' },
  bottom: { paddingHorizontal: 25, paddingBottom: 28, zIndex: 10 },
  nextButton: { backgroundColor: '#7C3AED', height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  nextText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  bottomHint: { textAlign: 'center', marginTop: 12, fontSize: 12, fontWeight: '500' }
});
