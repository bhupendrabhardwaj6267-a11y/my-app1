import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

export default function AppleAccountScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <TouchableOpacity onPress={() => navigation?.goBack()}>
          <Text style={styles.cancel}>Cancel</Text>
        </TouchableOpacity>

        <Text style={styles.logo}></Text>
        <Text style={styles.title}>Sign in with Apple ID</Text>
        <Text style={styles.subtitle}>Use Face ID to continue securely</Text>

        {/* Simple Circle - No dotted border */}
        <View style={styles.faceWrap}>
          <View style={styles.circleOuter}>
            <View style={styles.circleInner} />
          </View>
        </View>

        <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('AppleEmail')}>
          <Text style={styles.btnText}>Continue</Text>
        </TouchableOpacity>

        <Text style={styles.info}>Apple will share your name and email with the app.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 380, backgroundColor: '#121212', borderRadius: 32, padding: 24 },
  cancel: { color: '#7c3aed', fontSize: 15 },
  logo: { color: '#FFFFFF', fontSize: 60, textAlign: 'center', marginTop: 20 },
  title: { color: '#FFFFFF', fontSize: 26, fontWeight: 'bold', textAlign: 'center', marginTop: 16 },
  subtitle: { color: 'rgba(255,255,255,0.6)', fontSize: 14, textAlign: 'center', marginTop: 6 },
  faceWrap: { alignItems: 'center', marginVertical: 40 },
  circleOuter: { width: 112, height: 112, borderRadius: 56, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  circleInner: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: '#FFFFFF' },
  btn: { width: '100%', backgroundColor: '#7C3AED', height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  info: { color: 'rgba(255,255,255,0.7)', fontSize: 12, textAlign: 'center', marginTop: 24 },
});

