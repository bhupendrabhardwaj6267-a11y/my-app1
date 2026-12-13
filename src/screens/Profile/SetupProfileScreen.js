// FILE: src/screens/Auth/SetupProfileScreen.js
// Yaha se naya ID ka naam Profile me jayega
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
// ✅ FIX - setProfile REPLACE karta hai, isliye usko mat use karo - updateProfile MERGE karta hai
import { getProfile, updateProfile } from '../../ProfileStore';
// ✅ FIX - Backend me bhi save karna hai, nahi to login karte hi sab udd jayega
import { updateProfile as updateProfileBackend } from '../../api';

export default function SetupProfileScreen({ navigation, route }) {
  // Pichli screen se naam aaya ho to wahi dikhao, nahi to khaali
  const [name, setName] = useState(route?.params?.name || '');
  const [username, setUsername] = useState(route?.params?.username || '');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);

  const onFinish = async () => {
    if (!name.trim()) {
      Alert.alert('Naam likho', 'Apna naam likho, tabhi Profile me dikhega.');
      return;
    }
    if (!username.trim()) {
      Alert.alert('Username likho', 'Username likho, jaise rahul.verma');
      return;
    }
    setLoading(true);
    try {
      const cleanUsername = username.trim().replace('@', '').toLowerCase().replace(/\s/g, '');
      // ✅ FIX - Purana handle - Backend ko purana chahiye, nahi to user nahi milega
      const oldProfile = getProfile() || {};
      const oldHandle = String(oldProfile.username || oldProfile.handle || route?.params?.username || route?.params?.oldUsername || '').replace(/@/g, '').trim().toLowerCase();
      // ✅ FIX - Agar purana handle hai to Backend me bhi naam/username/location save karo
      // Nahi to sirf phone me save hoga, login karte hi udd jayega
      if (oldHandle) {
        const res = await updateProfileBackend(oldHandle, {
          name: name.trim(),
          fullName: name.trim(),
          username: cleanUsername,
          bio: bio.trim(),
          location: location.trim(),
        });
        if (res && res.success === false) {
          setLoading(false);
          Alert.alert('Save Error', res.message || 'Ye username pehle se hai, dusra try karo');
          return;
        }
      }
      // ✅ FIX - YAHI THA ASLI BUG - Pehle setProfile({name, username, bio, location}) tha
      // setProfile purana Cover/Photo/Interests/Social sab uda deta tha, kyunki wo REPLACE karta hai
      // Ab updateProfile use kar rahe hai jo MERGE karta hai - purana Cover/Photo/Interests bacha rahega
      await updateProfile({
        name: name.trim(),
        fullName: name.trim(),
        username: cleanUsername,
        handle: '@' + cleanUsername,
        bio: bio.trim(),
        location: location.trim(),
      });

      // ✅ Login flag - Taaki dobara login na manghe
      await AsyncStorage.setItem('@nexo_logged_in', 'true');
      await AsyncStorage.setItem('@nexo_session', 'logged_in');

      setLoading(false);
      // ✅ Ab Home pe jao, Profile me naam aa jayega
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    } catch (e) {
      setLoading(false);
      Alert.alert('Error', 'Naam save nahi hua, dobara try karo.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 10 }}>
          <Ionicons name="arrow-back" size={24} color="#111" />
        </TouchableOpacity>

        <Text style={styles.title}>Setup Profile</Text>
        <Text style={styles.sub}>Ye naam hi Profile me dikhega, sahi likhna.</Text>

        <Text style={styles.label}>Full Name *</Text>
        <TextInput value={name} onChangeText={setName} placeholder="Jaise: Rahul Verma" placeholderTextColor="#999" style={styles.input} />

        <Text style={styles.label}>Username *</Text>
        <TextInput value={username} onChangeText={setUsername} placeholder="Jaise: rahul.verma" placeholderTextColor="#999" style={styles.input} autoCapitalize="none" />

        <Text style={styles.label}>Bio</Text>
        <TextInput value={bio} onChangeText={setBio} placeholder="Apne baare me likho..." placeholderTextColor="#999" style={[styles.input, { height: 80 }]} multiline textAlignVertical="top" />

        <Text style={styles.label}>Location</Text>
        <TextInput value={location} onChangeText={setLocation} placeholder="Jaise: Raipur, India" placeholderTextColor="#999" style={styles.input} />

        <TouchableOpacity onPress={onFinish} disabled={loading} style={[styles.btn, { opacity: loading ? 0.6 : 1 }]}>
          <Text style={styles.btnText}>{loading ? 'Saving...' : 'Continue →'}</Text>
        </TouchableOpacity>

        <Text style={styles.note}>Continue dabate hi naam ProfileStore me save hoga.{'\n'}Phir Profile pe jake dekhna, wahi naam dikhega.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  title: { fontSize: 26, fontWeight: '800', color: '#111' },
  sub: { fontSize: 13, color: '#666', marginTop: 4, marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '800', color: '#666', marginTop: 14, marginBottom: 6 },
  input: { backgroundColor: '#F2F2F7', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: '#111' },
  btn: { backgroundColor: '#7C3AED', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 24 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  note: { color: '#999', fontSize: 11, textAlign: 'center', marginTop: 14, lineHeight: 16 },
});