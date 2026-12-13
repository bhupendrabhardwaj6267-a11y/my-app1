import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, useWindowDimensions, Image, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
// ✅ FIX - setProfile REPLACE jaisa tha, updateProfile MERGE karta hai - purana Cover/Location/Interests nahi udega
import { updateProfile, getProfile } from '../../ProfileStore';
// ✅ FIX - Backend me bhi save karna hai, nahi to Login karte hi sab udd jayega
import { updateProfile as updateProfileBackend, uploadAvatar } from '../../api';

const COLORS = { black: '#000000', purple: '#6D28D9', gray: '#A1A1AA' };

export default function SetupProfileScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const old = getProfile();
  const [image, setImage] = useState(old.avatar || old.photo || null);
  // ✅ FIX - Ye 3 field pehle the hi nahi, isliye naam kabhi save nahi hota tha
  const [name, setName] = useState(old.name || old.fullName || '');
  const [username, setUsername] = useState(old.username || '');
  const [bio, setBio] = useState(old.bio || '');
  const [saving, setSaving] = useState(false);

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permission chahiye", "Gallery ka permission de de bhai");
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permission chahiye", "Camera ka permission de de bhai");
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  // ✅ FIX - Yahi asli fix hai - Done dabane pe pehle naam save hoga, phir Welcome pe jayega
  const onDone = async () => {
    if (!name.trim()) {
      Alert.alert('Naam likho', 'Naam khaali hai, isliye Profile me Your Name dikh raha tha.');
      return;
    }
    if (!username.trim()) {
      Alert.alert('Username likho', 'Username khaali hai, isliye @username dikh raha tha.');
      return;
    }
    setSaving(true);
    try {
      // ✅ FIX - Username Backend jaisa clean karo - nahi to Backend lowercase karega, Phone bada rakhega, mismatch ho jayega
      const cleanUsername = username.trim().replace('@', '').toLowerCase().replace(/\s/g, '');
      // ✅ FIX - Purana handle - Backend ko purana chahiye, nahi to user nahi milega
      const oldHandle = String(old.username || old.handle || '').replace(/@/g, '').trim().toLowerCase();
      let finalAvatar = image;
      // ✅ FIX - YAHI THA ASLI BUG - Pehle image = file:///data/... ko hi avatar bana diya tha
      // file:// sirf isi phone me dikhta hai, Backend pe gaya hi nahi, App band karte hi udd jata tha
      // Ab agar image nayi hai (file:// / content://) to pehle Backend pe upload karo, Backend wala URL lo
      if (image && (image.startsWith('file') || image.startsWith('content'))) {
        if (!oldHandle) {
          setSaving(false);
          Alert.alert('Error', 'Pehle Signup/Login karo, fir Photo save hoga.');
          return;
        }
        const up = await uploadAvatar(oldHandle, image);
        if (up && up.success === false) {
          setSaving(false);
          Alert.alert('Photo Error', up.message || 'Photo upload nahi hua, dobara try karo');
          return;
        }
        finalAvatar = up?.user?.photo || up?.user?.avatar || up?.photo || up?.avatar || image;
      }
      // ✅ FIX - Backend me bhi naam/username/bio/photo save karo - nahi to Login karte hi purana naam wapas aa jayega
      if (oldHandle) {
        const res = await updateProfileBackend(oldHandle, {
          name: name.trim(),
          fullName: name.trim(),
          username: cleanUsername,
          bio: bio.trim(),
          photo: finalAvatar || undefined,
          avatar: finalAvatar || undefined,
        });
        if (res && res.success === false) {
          setSaving(false);
          Alert.alert('Save Error', res.message || 'Ye username pehle se hai, dusra try karo');
          return;
        }
        // ✅ FIX - Agar Backend ne username badla hai to naya handle save karo, nahi to agla Login purane naam se hoga
        await AsyncStorage.setItem('@nexo_handle', cleanUsername);
        await AsyncStorage.setItem('userUsername', cleanUsername);
        await AsyncStorage.setItem('userName', name.trim());
        await AsyncStorage.setItem('@nexo_logged_in', 'true');
        await AsyncStorage.setItem('@nexo_session', 'logged_in');
      }
      // ✅ FIX - Local me MERGE karo - location/cover/interests mat bhejo, nahi to wo '' / null ho ke udd jayenge
      await updateProfile({
        name: name.trim(),
        fullName: name.trim(),
        username: cleanUsername,
        handle: '@' + cleanUsername,
        bio: bio.trim(),
        photo: finalAvatar || undefined,
        avatar: finalAvatar || undefined,
      });
      setSaving(false);
      navigation.navigate('Welcome');
    } catch (e) {
      setSaving(false);
      Alert.alert('Error', 'Save nahi hua - ' + (e.message || 'Backend se connect nahi ho raha'));
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <ScrollView style={[styles.container, isDesktop && styles.containerDesktop]} keyboardShouldPersistTaps="handled">

          <View style={styles.topBar}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Ionicons name="chevron-back" size={24} color="white" />
            </TouchableOpacity>
            <TouchableOpacity onPress={onDone} disabled={saving}>
              <Text style={[styles.doneText, { opacity: saving ? 0.5 : 1 }]}>{saving ? 'Saving...' : 'Done'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Setup Your Profile</Text>
            <Text style={styles.subTitle}>Add a profile picture to</Text>
            <Text style={styles.subTitle}>personalise your account.</Text>
          </View>

          <View style={styles.avatarSection}>
            <View style={styles.avatarCircle}>
              {image ? <Image source={{ uri: image }} style={styles.avatarImage} /> : <Ionicons name="person-outline" size={80} color={COLORS.purple} />}
              <TouchableOpacity style={styles.cameraBadge} onPress={takePhoto}>
                <Ionicons name="camera-outline" size={20} color="white" />
              </TouchableOpacity>
            </View>
          </View>

          {/* ✅ FIX - Ye 3 input pehle the hi nahi */}
          <Text style={styles.label}>Full Name *</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Jaise: Rahul Verma" placeholderTextColor="#666" style={styles.input} />

          <Text style={styles.label}>Username *</Text>
          <TextInput value={username} onChangeText={setUsername} placeholder="Jaise: rahul.verma" placeholderTextColor="#666" autoCapitalize="none" style={styles.input} />

          <Text style={styles.label}>Bio</Text>
          <TextInput value={bio} onChangeText={setBio} placeholder="Apne baare me likho..." placeholderTextColor="#666" multiline style={[styles.input, { height: 70, textAlignVertical: 'top' }]} />

          <View style={{ height: 20 }} />

          <TouchableOpacity style={styles.btn} activeOpacity={0.8} onPress={pickFromGallery}>
            <Text style={styles.btnText}>{image ? 'Change Photo' : 'Upload Photo'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnOutline} onPress={onDone} disabled={saving}>
            <Text style={styles.btnOutlineText}>{saving ? 'Saving...' : 'Done - Save Profile'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.btnOutline, { borderColor: 'transparent' }]} onPress={() => navigation.navigate('Welcome')}>
            <Text style={[styles.btnOutlineText, { color: COLORS.gray }]}>Skip for now</Text>
          </TouchableOpacity>
        </ScrollView>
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
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 32, height: 32, justifyContent: 'center' },
  doneText: { color: COLORS.purple, fontSize: 16, fontWeight: 'bold' },
  header: { alignItems: 'center', marginTop: 20 },
  title: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  subTitle: { color: COLORS.gray, fontSize: 14, textAlign: 'center', marginTop: 2 },
  avatarSection: { alignItems: 'center', marginTop: 30 },
  avatarCircle: { width: 140, height: 140, borderRadius: 70, borderWidth: 1, borderColor: COLORS.purple, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a0a' },
  avatarImage: { width: 140, height: 140, borderRadius: 70 },
  cameraBadge: { position: 'absolute', bottom: 5, backgroundColor: '#333', width: 32, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#444' },
  label: { color: '#999', fontSize: 12, fontWeight: '800', marginTop: 18, marginBottom: 6 },
  input: { backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: '#fff', fontSize: 15 },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  btnOutline: { borderWidth: 1, borderColor: '#3A3A3C', borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%', marginTop: 12 },
  btnOutlineText: { color: 'white', fontSize: 16, fontWeight: '600' },
});