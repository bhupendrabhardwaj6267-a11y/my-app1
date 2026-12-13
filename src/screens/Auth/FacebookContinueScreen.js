import React from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const COLORS = {
  bg: '#121212',
  card: '#232326',
  blue: '#1877F2',
};

export default function FacebookContinueScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        {/* YAHI FIX HAI - style={styles.scroll} add kiya */}
        <ScrollView 
          style={styles.scroll}
          contentContainerStyle={[styles.container, isDesktop && styles.containerDesktop]} 
          showsVerticalScrollIndicator={false}
        >
          
          <View style={styles.logoCircle}><Text style={styles.logoText}>f</Text></View>
          <Text style={styles.heading}>Continue to Facebook</Text>

          <View style={styles.card}>
            <Image source={{ uri: 'https://i.pravatar.cc/100?img=15' }} style={styles.avatar} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.cardTitle}>Continue as Rahul</Text>
              <Text style={styles.cardEmail}>rahul.k@gmail.com</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.continueBtn} onPress={() => navigation.replace('FacebookPermission')}>
            <Text style={styles.continueText}>Continue</Text>
          </TouchableOpacity>

          <Text style={styles.switchText}>Not Rahul? <Text style={styles.switchLink}>Switch Account</Text></Text>

          <TouchableOpacity style={styles.anotherBtn}>
            <View style={styles.plusBox}><Text style={styles.plus}>+</Text></View>
            <Text style={styles.anotherText}>Continue with Another Account</Text>
          </TouchableOpacity>

          <Text style={styles.sectionLabel}>OTHER SAVED ACCOUNTS</Text>

          <View style={styles.cardSmall}>
            <Image source={{ uri: 'https://i.pravatar.cc/100?img=12' }} style={styles.avatarSmall} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.nameSmall}>Aarav Sharma</Text>
              <Text style={styles.emailSmall}>aarav.sharma@gmail.com</Text>
            </View>
            <Text style={styles.dots}>•••</Text>
          </View>

          <View style={styles.cardSmall}>
            <Image source={{ uri: 'https://i.pravatar.cc/100?img=16' }} style={styles.avatarSmall} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.nameSmall}>Priya Patel</Text>
              <Text style={styles.emailSmall}>priya.patel@gmail.com</Text>
            </View>
            <Text style={styles.dots}>•••</Text>
          </View>

        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'black' },
  wrapper: { flex: 1, backgroundColor: COLORS.bg },
  wrapperDesktop: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'black' },
  scroll: { flex: 1, width: '100%' }, // Laptop scroll fix
  container: { padding: 24, alignItems: 'center', flexGrow: 1, paddingBottom: 100 },
  containerDesktop: { width: 400, alignSelf: 'center', backgroundColor: COLORS.bg, borderRadius: 40, borderWidth: 1, borderColor: '#2A2A2E' },
  logoCircle: { width: 64, height: 64, backgroundColor: COLORS.blue, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginTop: 40, marginBottom: 20 },
  logoText: { color: 'white', fontSize: 48, fontWeight: 'bold' },
  heading: { color: 'white', fontSize: 26, fontWeight: 'bold', marginBottom: 24 },
  card: { width: '100%', backgroundColor: COLORS.card, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#444' },
  cardTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  cardEmail: { color: '#A8A8A8', fontSize: 13, marginTop: 4 },
  continueBtn: { width: '100%', backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 16 },
  continueText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  switchText: { color: '#9A9A9A', fontSize: 14, marginTop: 16 },
  switchLink: { fontWeight: 'bold', textDecorationLine: 'underline' },
  anotherBtn: { width: '100%', borderWidth: 1, borderColor: '#555', borderRadius: 12, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  plusBox: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: '#777', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  plus: { color: 'white', fontSize: 18 },
  anotherText: { color: 'white', fontSize: 14, fontWeight: '600' },
  sectionLabel: { color: '#6E6E6E', fontSize: 12, letterSpacing: 2, alignSelf: 'flex-start', marginTop: 32, marginBottom: 12, fontWeight: '600' },
  cardSmall: { width: '100%', backgroundColor: COLORS.card, borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatarSmall: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#444' },
  nameSmall: { color: 'white', fontWeight: 'bold', fontSize: 15 },
  emailSmall: { color: '#A8A8A8', fontSize: 12, marginTop: 2 },
  dots: { color: '#777', fontSize: 18, fontWeight: 'bold' },
});
