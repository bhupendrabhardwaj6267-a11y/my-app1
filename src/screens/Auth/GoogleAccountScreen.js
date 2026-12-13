import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';

export default function GoogleAccountScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Text style={styles.title}>Choose an account</Text>
      <Text style={styles.subtitle}>to continue to NEXO</Text>

      {/* Account 1 - Emma */}
      <TouchableOpacity style={styles.card} onPress={() => navigation.replace('Home')}>
        <Image source={{ uri: 'https://i.pravatar.cc/100?img=32' }} style={styles.avatarImage} />
        <View style={{flex:1}}>
          <Text style={styles.name}>Emma Rodriguez</Text>
          <Text style={styles.email}>emma.rodriguez@gmail.com</Text>
        </View>
      </TouchableOpacity>

      {/* Account 2 - James */}
      <TouchableOpacity style={styles.card} onPress={() => navigation.replace('Home')}>
        <Image source={{ uri: 'https://i.pravatar.cc/100?img=8' }} style={styles.avatarImage} />
        <View style={{flex:1}}>
          <Text style={styles.name}>James Chen</Text>
          <Text style={styles.email}>james.chen@gmail.com</Text>
        </View>
      </TouchableOpacity>

      {/* Account 3 - Sofia */}
      <TouchableOpacity style={styles.card} onPress={() => navigation.replace('Home')}>
        <Image source={{ uri: 'https://i.pravatar.cc/100?img=5' }} style={styles.avatarImage} />
        <View style={{flex:1}}>
          <Text style={styles.name}>Sofia Martinez</Text>
          <Text style={styles.email}>sofia.martinez@gmail.com</Text>
        </View>
      </TouchableOpacity>

      {/* Use another account */}
      <TouchableOpacity style={styles.anotherCard} onPress={() => navigation.navigate('AnotherAccount')}>
        <View style={styles.avatar}><Text style={styles.avatarText}>+</Text></View>
        <Text style={styles.anotherText}>Use another account</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>To continue, Google will share your name, email address and profile picture with NEXO.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F12', paddingHorizontal: 24, paddingTop: 80 },
  title: { fontSize: 26, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#9A9AA0', textAlign: 'center', marginTop: 6, marginBottom: 40 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1C1C22', borderWidth: 1, borderColor: '#2E2E36', borderRadius: 16, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 12 },
  avatarImage: { width: 44, height: 44, borderRadius: 22, marginRight: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#2A2A32', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: '#FFFFFF', fontSize: 22, fontWeight: '500' },
  name: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  email: { color: '#9A9AA0', fontSize: 12, marginTop: 2 },
  anotherCard: { flexDirection: 'row', alignItems: 'center', marginTop: 8, paddingVertical: 14, paddingHorizontal: 14 },
  anotherText: { color: '#FFFFFF', fontSize: 15, fontWeight: '500' },
  footer: { marginTop: 40, paddingHorizontal: 10 },
  footerText: { color: '#6B6B73', fontSize: 11, lineHeight: 16, textAlign: 'center' },
});

