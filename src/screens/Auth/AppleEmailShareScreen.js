import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';

export default function AppleEmailShareScreen({ navigation }) {
  const [selected, setSelected] = useState('share');

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.cancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.appleLogo}></Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Title */}
        <Text style={styles.title}>Choose how to share email</Text>
        <Text style={styles.subtitle}>The app will use this email to create your account.</Text>

        {/* Card 1 */}
        <TouchableOpacity 
          onPress={() => setSelected('share')} 
          style={[styles.card, selected === 'share' && styles.cardActive]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Share My Email</Text>
            <Text style={styles.cardEmail}>john.appleseed@icloud.com</Text>
          </View>
          <View style={[styles.radio, selected === 'share' && styles.radioActive]}>
            {selected === 'share' && <Text style={styles.check}>✓</Text>}
          </View>
        </TouchableOpacity>

        {/* Card 2 */}
        <TouchableOpacity 
          onPress={() => setSelected('hide')} 
          style={[styles.card, selected === 'hide' && styles.cardActive]}
        >
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.cardTitle}>Hide My Email</Text>
            <Text style={styles.cardDesc}>Create a unique, private email address that forwards to john.appleseed@icloud.com</Text>
            <Text style={styles.cardEmailSmall}>a2f9m8x7d@privaterelay.appleid.com</Text>
          </View>
          <View style={[styles.radio, selected === 'hide' && styles.radioActive]}>
            {selected === 'hide' && <Text style={styles.check}>✓</Text>}
          </View>
        </TouchableOpacity>

        <TouchableOpacity>
          <Text style={styles.link}>Other email options...</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btn}>
          <Text style={styles.btnText}>Continue</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>You can change this later in Settings {'>'} Apple ID {'>'} Hide My Email.</Text>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { padding: 20, paddingTop: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cancel: { color: '#7c3aed', fontSize: 17 },
  appleLogo: { color: '#fff', fontSize: 34, fontWeight: '600' },
  title: { color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center', marginTop: 35 },
  subtitle: { color: '#a1a1aa', fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  card: { backgroundColor: '#121212', borderWidth: 1, borderColor: '#2a2a2a', borderRadius: 16, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  cardActive: { borderColor: '#7c3aed', backgroundColor: 'rgba(124,58,237,0.15)', borderWidth: 1.5 },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  cardEmail: { color: '#a1a1aa', fontSize: 14, marginTop: 6 },
  cardDesc: { color: '#a1a1aa', fontSize: 13, marginTop: 6, lineHeight: 18 },
  cardEmailSmall: { color: '#a1a1aa', fontSize: 12, marginTop: 10 },
  radio: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#444', justifyContent: 'center', alignItems: 'center' },
  radioActive: { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },
  check: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  link: { color: '#7c3aed', textAlign: 'center', marginTop: 22, fontSize: 15 },
  btn: { backgroundColor: '#7c3aed', height: 54, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 28 },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  footer: { color: '#71717a', fontSize: 11, textAlign: 'center', marginTop: 14, lineHeight: 14 },
});
