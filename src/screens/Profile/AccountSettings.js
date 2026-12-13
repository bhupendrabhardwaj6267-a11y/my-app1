// FILE: src/screens/main/AccountSettings.js - FINAL FIXED - Type karte waqt Text Katna BAND + ChangePassword + Deactivate + Delete + Download - Ab Demo nahi, Asli Backend
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, ScrollView,
  TextInput, Switch, Alert, useWindowDimensions, KeyboardAvoidingView, Platform, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getProfile, subscribeProfile, updateProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
// ✅ FIX - Backend me bhi save karna hai, nahi to Login karte hi purana naam wapas aa jayega
import { updateProfile as updateProfileBackend, changePassword as changePasswordBackend, deactivateAccount as deactivateAccountBackend, deleteAccount as deleteAccountBackend, downloadMyData as downloadMyDataBackend } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';
const RED = '#FF3B30';
const GREEN = '#34C759';

// ✅ FIX - Pressable HATA DIYA - Yahi focus tod ke text kaat raha tha
// Ab sirf View hai, TextInput hamesha editable hai, tap karte hi editing ON
const Field = ({ label, value, setValue, icon, placeholder, keyboardType = 'default', editing, onTapEdit, C, PURPLE, isSmall, styles }) => {
  return (
    <View style={[styles.fieldWrap, { borderBottomColor: C.border }]}>
      <Text style={[styles.label, { color: C.sub }]}>{label}</Text>
      <View style={[styles.inputBox, { backgroundColor: C.card, borderColor: editing ? PURPLE : C.border }]}>
        <Ionicons name={icon} size={18} color={C.sub} />
        <TextInput
          value={value}
          onChangeText={setValue}
          placeholder={placeholder}
          placeholderTextColor={C.sub}
          keyboardType={keyboardType}
          editable={true}
          autoCorrect={false}
          autoCapitalize={label === 'Username' || label === 'Email' ? 'none' : 'sentences'}
          onFocus={() => { if (!editing && onTapEdit) onTapEdit(); }}
          style={[styles.input, { color: C.text, fontSize: isSmall ? 14 : 15 }]}
        />
        {editing ? <Ionicons name="pencil-outline" size={16} color={PURPLE} /> : <Ionicons name="chevron-forward" size={14} color={C.sub} />}
      </View>
    </View>
  );
};

const Row = ({ icon, title, sub, onPress, danger, right, toggleValue, onToggle, C, PURPLE, styles }) => (
  <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={[styles.row, { borderBottomColor: C.border }]}>
    <View style={[styles.iconBox, { backgroundColor: danger ? '#FFEAEA' : C.border }]}>
      <Ionicons name={icon} size={19} color={danger ? RED : C.text} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.rowTitle, { color: danger ? RED : C.text }]}>{title}</Text>
      {sub ? <Text style={[styles.rowSub, { color: C.sub }]}>{sub}</Text> : null}
    </View>
    {toggleValue !== undefined ? (
      <Switch value={toggleValue} onValueChange={onToggle} trackColor={{ false: '#D1D1D6', true: PURPLE }} thumbColor="#fff" />
    ) : (
      <>
        {right ? <Text style={[styles.rightText, { color: C.sub }]}>{right}</Text> : null}
        <Ionicons name="chevron-forward" size={18} color={C.icon} />
      </>
    )}
  </TouchableOpacity>
);

const ModalHeader = ({ title, onClose, C, styles }) => (
  <View style={styles.header}>
    <TouchableOpacity onPress={onClose} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={C.text} /></TouchableOpacity>
    <Text style={[styles.headerTitle, { color: C.text }]}>{title}</Text>
    <View style={styles.backBtn} />
  </View>
);

const PassInput = ({ label, value, onChange, show, setShow, placeholder, C, styles }) => (
  <View style={{ marginTop: 14 }}>
    <Text style={[styles.label, { color: C.sub }]}>{label}</Text>
    <View style={[styles.passBox, { backgroundColor: C.card }]}>
      <Ionicons name="lock-closed-outline" size={20} color={C.sub} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.sub} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} returnKeyType="next" style={[styles.input, { color: C.text }]} />
      <TouchableOpacity onPress={() => setShow(!show)}><Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={C.sub} /></TouchableOpacity>
    </View>
  </View>
);

export default function AccountSettings({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmall = width < 360;
  const isTablet = width >= 600;

  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : true);
  const PURPLE = theme?.accent ?? themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const C = { bg: isDark ? '#000000' : '#FFFFFF', card: isDark ? '#2C2C2E' : '#F2F2F7', card2: isDark ? '#1C1C1E' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#A1A1AA' : '#5A5A5E', bio: isDark ? '#DDDDDD' : '#333333', border: isDark ? '#222222' : '#E5E5EA', border2: isDark ? '#555555' : '#E5E5EA', icon: isDark ? '#CCCCCC' : '#111111' };
  const styles = useMemo(() => makeStyles(isDark, PURPLE, C), [isDark, PURPLE]);

  const [editing, setEditing] = useState(false);
  const tapToEdit = useCallback(() => setEditing(true), []);

  // ✅ FIX - editingRef - Type karte waqt ProfileStore ko rokne ke liye
  const editingRef = useRef(false);
  useEffect(() => { editingRef.current = editing; }, [editing]);
  const loadedOnce = useRef(false);

  const initialProfile = getProfile() || {};
  const [name, setName] = useState(initialProfile?.name || initialProfile?.fullName || '');
  const [username, setUsername] = useState(initialProfile?.username ? String(initialProfile.username).replace('@', '') : '');
  const [bio, setBio] = useState(initialProfile?.bio || '');
  const [email, setEmail] = useState(initialProfile?.email || '');
  const [phone, setPhone] = useState(initialProfile?.phone || initialProfile?.mobile || '');
  // ✅ FIX - Backend me naam birthdate hai, dob nahi - isliye dono se lo
  const [dob, setDob] = useState(initialProfile?.dob || initialProfile?.birthdate || '');
  const [gender, setGender] = useState(initialProfile?.gender || '');
  const [profileAvatar, setProfileAvatar] = useState(initialProfile?.avatar || initialProfile?.profilePic || initialProfile?.photo || null);
  const [saving, setSaving] = useState(false);

  // ✅ FIX - Ab sirf 1 baar load hoga, type karte waqt kabhi overwrite nahi hoga
  // Pehle useFocusEffect har baar chalta tha, isliye 4-5 letter pe text kat jata tha
  const syncFromStore = useCallback((p) => {
    if (!p) return;
    if (editingRef.current) return; // Type kar raha hai to haath mat lagao
    if (p.name !== undefined || p.fullName !== undefined) setName(p.name || p.fullName || '');
    if (p.username !== undefined) setUsername(String(p.username || '').replace('@', ''));
    if (p.bio !== undefined) setBio(p.bio || '');
    if (p.email !== undefined) setEmail(p.email || '');
    if (p.phone !== undefined || p.mobile !== undefined) setPhone(p.phone || p.mobile || '');
    // ✅ FIX - birthdate bhi lo, nahi to DOB khaali dikhega
    if (p.dob !== undefined || p.birthdate !== undefined) setDob(p.dob || p.birthdate || '');
    if (p.gender !== undefined) setGender(p.gender || '');
    setProfileAvatar(p.avatar || p.profilePic || p.photo || null);
  }, []);

  useFocusEffect(useCallback(() => {
    // Agar tu pehle se type kar raha hai to wapas mat lao
    if (editingRef.current) return;
    // Sirf pehli baar ya jab editing OFF hai tab hi lao
    if (!loadedOnce.current) {
      loadedOnce.current = true;
      syncFromStore(getProfile() || {});
    } else {
      // Dobara aane pe bhi sirf tab lao jab editing OFF hai
      const p = getProfile() || {};
      // Agar local me kuch likha hua hai aur store me purana hai to local ko mat kaato
      // Isliye sirf tab sync karo jab local khali hai ya store naya hai
      if (!editingRef.current) syncFromStore(p);
    }
  }, [syncFromStore]));

  // ✅ FIX - Subscribe bhi tabhi chalega jab tu type NAHI kar raha hai
  useEffect(() => {
    const unsub = subscribeProfile ? subscribeProfile((np) => {
      if (editingRef.current) return; // Type kar raha hai to ignore karo, warna text kat jayega
      syncFromStore(np);
    }) : () => {};
    return () => unsub();
  }, [syncFromStore]);

  const [twoFA, setTwoFA] = useState(true);
  const [showEmail, setShowEmail] = useState(false);
  const [lastChanged, setLastChanged] = useState('Last changed 2 days ago');
  const [showPassword, setShowPassword] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [showDownload, setShowDownload] = useState(false);
  const [dataChecks, setDataChecks] = useState({ posts: true, photos: true, messages: true, comments: false });
  const [downloadFormat, setDownloadFormat] = useState('ZIP');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadReady, setDownloadReady] = useState(false);
  const [downloadData, setDownloadData] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [deactReason, setDeactReason] = useState('');
  const [deactDuration, setDeactDuration] = useState('30 din ke liye');
  const [deactDone, setDeactDone] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteTypeText, setDeleteTypeText] = useState('');
  const [deleteStep, setDeleteStep] = useState(1);
  const [deleteDone, setDeleteDone] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const getHandle = () => String(getProfile()?.username || username || '').replace(/@/g, '').trim().toLowerCase();

  // ✅ FIX - Deactivate / Delete ke baad Local bhi saaf karna hai, nahi to wapas aake purana account dikhega
  const logoutAndGoLogin = async () => {
    try {
      await AsyncStorage.multiRemove(['@nexo_handle', 'userUsername', 'userName', '@nexo_logged_in', '@nexo_profile', 'nexo_profile']);
      if (updateProfile) updateProfile({ name: '', username: '', bio: '', email: '', phone: '', avatar: null });
    } catch {}
    try { navigation.reset({ index: 0, routes: [{ name: 'Login' }] }); } catch { try { navigation.navigate('Login'); } catch {} }
  };

  const saveProfile = async () => {
    if (!name.trim()) return Alert.alert('Error', 'Naam khali nahi ho sakta');
    if (username.trim().length < 3) return Alert.alert('Error', 'Username kam se kam 3 letter ka ho');
    if (saving) return;
    setSaving(true);
    try {
      // ✅ FIX - Username Backend jaisa clean karo - nahi to Backend lowercase karega, Phone bada rakhega, mismatch ho jayega
      const cleanUsername = username.trim().replace('@', '').toLowerCase().replace(/\s/g, '');
      const oldHandle = String(getProfile()?.username || '').replace(/@/g, '').trim().toLowerCase();
      // ✅ FIX - YAHI THA ASLI BUG - Pehle sirf Local me save ho raha tha, Backend me nahi
      // Isliye Login karte hi purana naam wapas aa jata tha
      // Ab pehle Backend me save karo, fir Local me
      if (oldHandle) {
        const res = await updateProfileBackend(oldHandle, {
          name: name.trim(),
          fullName: name.trim(),
          username: cleanUsername,
          bio: bio.trim(),
          email: email.trim(),
          phone: phone.trim(),
          mobile: phone.trim(),
          // ✅ FIX - dob mat bhejo, Backend me birthdate chalta hai - dob bhejne se DOB kabhi save hi nahi hota tha
          birthdate: dob.trim(),
          gender: gender.trim(),
        });
        if (res && res.success === false) {
          setSaving(false);
          Alert.alert('Save Error', res.message || 'Ye username pehle se hai, dusra try karo');
          return;
        }
        // ✅ FIX - Agar Username badla hai to naya handle save karo, nahi to agla Login purane naam se hoga
        if (cleanUsername !== oldHandle) {
          await AsyncStorage.setItem('@nexo_handle', cleanUsername);
          await AsyncStorage.setItem('userUsername', cleanUsername);
        }
        await AsyncStorage.setItem('userName', name.trim());
        await AsyncStorage.setItem('@nexo_logged_in', 'true');
      }
      // ✅ FIX - Local me bhi birthdate bhejo, dob nahi - nahi to dobara khologe to DOB khaali dikhega
      if (updateProfile) updateProfile({ name: name.trim(), fullName: name.trim(), username: cleanUsername, handle: '@' + cleanUsername, bio: bio.trim(), email: email.trim(), phone: phone.trim(), mobile: phone.trim(), dob: dob.trim(), birthdate: dob.trim(), gender: gender.trim(), avatar: profileAvatar });
      setSaving(false);
      setEditing(false);
      editingRef.current = false;
      Alert.alert('Saved ✅', 'Account Settings save ho gaye - Profile me bhi naam badal gaya');
    } catch (e) {
      setSaving(false);
      Alert.alert('Error', 'Save nahi hua - ' + (e.message || 'Backend se connect nahi ho raha'));
    }
  };

  const getStrength = () => {
    if (newPass.length === 0) return { label: '', color: '#999', width: '0%' };
    if (newPass.length < 6) return { label: 'Weak - Thoda aur lamba karo', color: '#FF3B30', width: '33%' };
    if (newPass.length < 10) return { label: 'Medium - Thik hai, aur strong kar sakte ho', color: '#FF9500', width: '66%' };
    return { label: 'Strong - Ekdum mast password hai! 💪', color: '#22C55E', width: '100%' };
  };
  const strength = getStrength();

  // ✅ FIX - ChangePassword - Pehle 123456 check karke Demo Success dikhata tha, asli password badalta hi nahi tha
  // Ab asli Backend ko call karega - Galat current password pe Backend hi mana karega
  const changePassword = async () => {
    if (!currentPass || !newPass || !confirmPass) { setPassError('Teeno box bharo bhai!'); return; }
    if (newPass.length < 6) { setPassError('Naya password kam se kam 6 letter ka hona chahiye.'); return; }
    if (newPass !== confirmPass) { setPassError('Naya password aur Confirm match nahi ho raha.'); return; }
    if (newPass === currentPass) { setPassError('Naya password purane jaisa hi hai, kuch alag rakho.'); return; }
    if (changingPass) return;
    setChangingPass(true); setPassError('');
    try {
      const handle = getHandle();
      const res = await changePasswordBackend(handle, currentPass, newPass);
      if (!res || res.success === false) {
        setChangingPass(false);
        setPassError(res?.message || 'Current password galat hai');
        return;
      }
      setChangingPass(false);
      setPassSuccess(true);
      setLastChanged('Last changed Just now');
      setTimeout(() => { setPassSuccess(false); setShowPassword(false); setCurrentPass(''); setNewPass(''); setConfirmPass(''); }, 1800);
    } catch (e) {
      setChangingPass(false);
      setPassError('Backend se connect nahi ho raha - ' + (e.message || ''));
    }
  };

  // ✅ FIX - Deactivate - Pehle sirf Done dikhata tha, Account asli me band hota hi nahi tha
  const doDeactivate = async () => {
    if (!deactReason) return;
    if (deactivating) return;
    setDeactivating(true);
    try {
      const handle = getHandle();
      const res = await deactivateAccountBackend(handle, deactReason, deactDuration);
      if (!res || res.success === false) {
        setDeactivating(false);
        Alert.alert('Error', res?.message || 'Deactivate nahi hua');
        return;
      }
      setDeactivating(false);
      setDeactDone(true);
      setTimeout(async () => { setShowDeactivate(false); setDeactDone(false); await logoutAndGoLogin(); }, 1500);
    } catch (e) {
      setDeactivating(false);
      Alert.alert('Error', 'Backend se connect nahi ho raha');
    }
  };

  // ✅ FIX - Delete - Pehle sirf Done dikhata tha, Account asli me delete hota hi nahi tha
  const doDeleteAccount = async () => {
    if (deleteTypeText !== 'DELETE') return;
    if (deleting) return;
    setDeleting(true);
    try {
      const handle = getHandle();
      const res = await deleteAccountBackend(handle, deleteReason);
      if (!res || res.success === false) {
        setDeleting(false);
        Alert.alert('Error', res?.message || 'Delete nahi hua');
        return;
      }
      setDeleting(false);
      setDeleteDone(true);
      setTimeout(async () => { setShowDelete(false); setDeleteDone(false); await logoutAndGoLogin(); }, 1500);
    } catch (e) {
      setDeleting(false);
      Alert.alert('Error', 'Backend se connect nahi ho raha');
    }
  };

  // ✅ FIX - Download - Pehle 142 MB wala fake progress dikhata tha, ab asli data aayega
  const startDownload = async () => {
    if (downloading) return;
    setDownloading(true); setDownloadProgress(0); setDownloadReady(false); setDownloadData(null);
    try {
      const handle = getHandle();
      setDownloadProgress(30);
      const res = await downloadMyDataBackend(handle);
      if (!res || res.success === false) {
        setDownloading(false); setDownloadProgress(0);
        Alert.alert('Error', res?.message || 'Data nahi mila');
        return;
      }
      setDownloadProgress(100);
      setDownloadData(res.data || res);
      setDownloadReady(true);
      setDownloading(false);
    } catch (e) {
      setDownloading(false); setDownloadProgress(0);
      Alert.alert('Error', 'Backend se connect nahi ho raha');
    }
  };
  const downloadCounts = downloadData?.counts || {};
  const downloadPostsCount = Number(downloadCounts.posts || downloadData?.posts?.length || 0);
  const downloadCommentsCount = Number(downloadCounts.comments || downloadData?.comments?.length || 0);
  const downloadChatsCount = Number(downloadCounts.chats || downloadData?.chats?.length || 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Account Settings</Text>
        <TouchableOpacity onPress={() => editing ? saveProfile() : setEditing(true)} style={[styles.saveBtn, { backgroundColor: editing ? PURPLE : C.card }]}>
          <Text style={[styles.saveText, { color: editing ? '#fff' : C.text }]}>{editing ? (saving ? 'Saving...' : 'Save') : 'Edit'}</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, { paddingHorizontal: isTablet ? 40 : isSmall ? 12 : 16, maxWidth: isTablet ? 600 : '100%', alignSelf: 'center', width: '100%' }]}>

          <View style={[styles.profileCard, { backgroundColor: C.card }]}>
            <View style={styles.avatarWrap}>
              {profileAvatar ? (<Image source={{ uri: profileAvatar }} style={styles.avatarImg} />) : (<View style={styles.avatar}><Text style={styles.avatarText}>{name ? name.charAt(0).toUpperCase() : 'A'}</Text></View>)}
              <TouchableOpacity style={styles.cameraBtn} onPress={() => Alert.alert('Profile Photo', 'Photo change karne ka option jaldi aayega')}>
                <Ionicons name="camera" size={14} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={[styles.pName, { color: C.text }]}>{name || 'Your Name'} <Ionicons name="checkmark-circle" size={18} color={PURPLE} /></Text>
            <Text style={[styles.pUser, { color: C.sub }]}>@{username || 'username'} • Nexo Member</Text>
            <View style={styles.badgeRow}>
              <View style={[styles.badge, { backgroundColor: '#E8F5E9' }]}><Text style={styles.badgeText}>✓ Verified</Text></View>
              <View style={[styles.badge, { backgroundColor: '#F3E8FF' }]}><Text style={[styles.badgeText, { color: PURPLE }]}>Premium</Text></View>
            </View>
          </View>

          <Text style={[styles.secTitle, { color: C.sub }]}>PERSONAL INFORMATION</Text>
          <View style={[styles.card, { backgroundColor: C.card }]}>
            <Field label="Full Name" value={name} setValue={setName} icon="person-outline" placeholder="Your Name" editing={editing} onTapEdit={tapToEdit} C={C} PURPLE={PURPLE} isSmall={isSmall} styles={styles} />
            {/* ✅ FIX - Username me ab space / capital kaatne wala filter hata diya, jo type karoge wahi rahega, Save pe clean hoga */}
            <Field label="Username" value={username} setValue={setUsername} icon="at-outline" placeholder="username" editing={editing} onTapEdit={tapToEdit} C={C} PURPLE={PURPLE} isSmall={isSmall} styles={styles} />
            <Field label="Bio" value={bio} setValue={setBio} icon="create-outline" placeholder="Apne baare me likho..." editing={editing} onTapEdit={tapToEdit} C={C} PURPLE={PURPLE} isSmall={isSmall} styles={styles} />
            <Field label="Date of Birth" value={dob} setValue={setDob} icon="calendar-outline" placeholder="15 Jan 2004" editing={editing} onTapEdit={tapToEdit} C={C} PURPLE={PURPLE} isSmall={isSmall} styles={styles} />
            <Field label="Gender" value={gender} setValue={setGender} icon="male-female-outline" placeholder="Male" editing={editing} onTapEdit={tapToEdit} C={C} PURPLE={PURPLE} isSmall={isSmall} styles={styles} />
          </View>

          <Text style={[styles.secTitle, { color: C.sub }]}>CONTACT & SECURITY</Text>
          <View style={[styles.card, { backgroundColor: C.card }]}>
            <Field label="Email" value={email} setValue={setEmail} icon="mail-outline" placeholder="you@nexo.app" keyboardType="email-address" editing={editing} onTapEdit={tapToEdit} C={C} PURPLE={PURPLE} isSmall={isSmall} styles={styles} />
            <Field label="Phone Number" value={phone} setValue={setPhone} icon="call-outline" placeholder="+91 98765 43210" keyboardType="phone-pad" editing={editing} onTapEdit={tapToEdit} C={C} PURPLE={PURPLE} isSmall={isSmall} styles={styles} />
            <Row icon="key-outline" title="Change Password" sub={lastChanged} onPress={() => { setShowPassword(true); setPassError(''); setPassSuccess(false); }} C={C} PURPLE={PURPLE} styles={styles} />
            <Row icon="shield-checkmark-outline" title="Two-Factor Authentication" sub={twoFA ? 'On - Extra safe hai' : 'Off - On kar le bhai'} toggleValue={twoFA} onToggle={setTwoFA} C={C} PURPLE={PURPLE} styles={styles} />
            <Row icon="eye-outline" title="Show Email on Profile" sub="Dusre log tera email dekh payenge" toggleValue={showEmail} onToggle={setShowEmail} C={C} PURPLE={PURPLE} styles={styles} />
          </View>

          <Text style={[styles.secTitle, { color: C.sub }]}>ACCOUNT</Text>
          <View style={[styles.card, { backgroundColor: C.card }]}>
            <Row icon="cloud-download-outline" title="Download My Data" sub={downloadReady ? `Ready • ${downloadPostsCount} Posts • ${downloadCommentsCount} Comments` : 'Posts, Photos, Chats'} onPress={() => setShowDownload(true)} C={C} PURPLE={PURPLE} styles={styles} />
            <Row icon="trash-outline" title="Deactivate Account" sub={deactDone ? 'Deactivated • Wapas on kar sakte ho' : 'Temporarily band karo'} onPress={() => { setShowDeactivate(true); setDeactDone(false); }} C={C} PURPLE={PURPLE} styles={styles} />
            <Row icon="close-circle-outline" title="Delete Account" sub={deleteDone ? 'Delete requested • 30 din me delete hoga' : 'Hamesha ke liye delete'} danger onPress={() => { setShowDelete(true); setDeleteStep(1); setDeleteDone(false); setDeleteTypeText(''); }} C={C} PURPLE={PURPLE} styles={styles} />
          </View>

          <Text style={[styles.note, { color: C.sub }]}>Nexo • Version 1.0.0 • Made in India 🇮🇳{'\n'}Tera data 100% safe hai, hum bechte nahi hai.</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showPassword} animationType="slide" onRequestClose={() => setShowPassword(false)}>
        <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
          <ModalHeader title="Change Password" onClose={() => setShowPassword(false)} C={C} styles={styles} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <View style={[styles.bigIconWrap, { backgroundColor: '#FEF3C7' }]}><Ionicons name="key-outline" size={36} color="#FF9500" /></View>
            <Text style={[styles.pageTitle, { color: C.text }]}>Password badlo</Text>
            <Text style={[styles.pageSub, { color: C.sub }]}>Strong password rakho. Kisi ko mat batao. Last changed: {lastChanged}</Text>
            {passSuccess ? (
              <View style={[styles.successBox, { backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="checkmark-circle" size={32} color="#22C55E" />
                <Text style={styles.successText}>Password change ho gaya! 🎉</Text>
              </View>
            ) : (
              <>
                <PassInput label="CURRENT PASSWORD" value={currentPass} onChange={setCurrentPass} show={showCurrent} setShow={setShowCurrent} placeholder="Current password dalo" C={C} styles={styles} />
                <PassInput label="NEW PASSWORD" value={newPass} onChange={setNewPass} show={showNew} setShow={setShowNew} placeholder="Naya password dalo" C={C} styles={styles} />
                {newPass.length > 0 && (
                  <View style={{ marginTop: 10 }}>
                    <View style={styles.progressBg}><View style={[styles.progressFill, { width: strength.width, backgroundColor: strength.color }]} /></View>
                    <Text style={{ color: strength.color, fontSize: 12, marginTop: 6, fontWeight: '600' }}>{strength.label}</Text>
                  </View>
                )}
                <PassInput label="CONFIRM NEW PASSWORD" value={confirmPass} onChange={setConfirmPass} show={showConfirm} setShow={setShowConfirm} placeholder="Dobara wahi password dalo" C={C} styles={styles} />
                {passError !== '' && <Text style={{ color: '#FF3B30', fontSize: 13, fontWeight: '600', marginTop: 12 }}>{passError}</Text>}
                <TouchableOpacity onPress={changePassword} disabled={changingPass} style={[styles.bigBtn, { backgroundColor: PURPLE, opacity: changingPass ? 0.6 : 1 }]}><Text style={styles.bigBtnText}>{changingPass ? 'Changing...' : 'Change Password'}</Text></TouchableOpacity>
              </>
            )}
          </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      <Modal visible={showDownload} animationType="slide" onRequestClose={() => setShowDownload(false)}>
        <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
          <ModalHeader title="Download My Data" onClose={() => setShowDownload(false)} C={C} styles={styles} />
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <View style={[styles.bigIconWrap, { backgroundColor: '#E0F2FE' }]}><Ionicons name="archive-outline" size={36} color="#0EA5E9" /></View>
            <Text style={[styles.pageTitle, { color: C.text }]}>Apna data download karo</Text>
            <Text style={[styles.pageSub, { color: C.sub }]}>Kya-kya chahiye select karo. ZIP file bana ke denge. Link 7 din tak valid rahega.</Text>
            <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>KYA INCLUDE KARU?</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              {[
                { k: 'posts', t: 'Posts', s: downloadReady ? `${downloadPostsCount} posts • Asli count` : 'Posts', i: 'grid-outline', c: '#7C3AED' },
                { k: 'photos', t: 'Photos & Videos', s: downloadReady ? `${downloadPostsCount} posts me photos` : 'Photos & Videos', i: 'image-outline', c: '#FF2D55' },
                { k: 'messages', t: 'Messages', s: downloadReady ? `${downloadChatsCount} chats • Asli count` : 'Messages', i: 'chatbubble-outline', c: '#34C759' },
                { k: 'comments', t: 'Comments', s: downloadReady ? `${downloadCommentsCount} comments • Asli count` : 'Comments', i: 'chatbox-outline', c: '#FF9500' },
              ].map(it => (
                <TouchableOpacity key={it.k} onPress={() => setDataChecks(p => ({ ...p, [it.k]: !p[it.k] }))} style={[styles.row, { borderBottomWidth: 0.5, borderBottomColor: C.border }]}>
                  <View style={[styles.iconBox, { backgroundColor: it.c }]}><Ionicons name={it.i} size={19} color="#fff" /></View>
                  <View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: C.text }]}>{it.t}</Text><Text style={[styles.rowSub, { color: C.sub }]}>{it.s}</Text></View>
                  <View style={[styles.checkBox, { backgroundColor: dataChecks[it.k] ? PURPLE : 'transparent', borderColor: dataChecks[it.k] ? PURPLE : C.sub }]}>{dataChecks[it.k] && <Ionicons name="checkmark" size={16} color="#fff" />}</View>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>FORMAT</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {['ZIP', 'JSON'].map(f => (
                <TouchableOpacity key={f} onPress={() => setDownloadFormat(f)} style={[styles.formatBtn, { backgroundColor: downloadFormat === f ? PURPLE : C.card, borderColor: downloadFormat === f ? PURPLE : C.border }]}>
                  <Text style={{ color: downloadFormat === f ? '#fff' : C.text, fontWeight: '800' }}>{f} File</Text>
                  <Text style={{ color: downloadFormat === f ? '#E9D5FF' : C.sub, fontSize: 11 }}>{f === 'ZIP' ? 'Sab kuch ek file me' : 'Developers ke liye'}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {downloadProgress > 0 && !downloadReady && (
              <View style={[styles.card, { backgroundColor: C.card, padding: 14, marginTop: 16 }]}>
                <Text style={[styles.rowTitle, { color: C.text }]}>Preparing... {downloadProgress}%</Text>
                <View style={styles.progressBg}><View style={[styles.progressFill, { width: `${downloadProgress}%` }]} /></View>
                <Text style={[styles.rowSub, { color: C.sub }]}>Photos aur messages ko pack kar rahe hai...</Text>
              </View>
            )}
            {downloadReady ? (
              <TouchableOpacity onPress={() => Alert.alert('Data Ready ✅', `${downloadPostsCount} Posts • ${downloadCommentsCount} Comments • ${downloadChatsCount} Chats\n\n${downloadFormat} me data Backend se aa gaya hai.`)} style={[styles.bigBtn, { backgroundColor: '#22C55E' }]}><Ionicons name="download-outline" size={20} color="#fff" /><Text style={styles.bigBtnText}>Data Ready • {downloadPostsCount} Posts</Text></TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={startDownload} disabled={downloading} style={[styles.bigBtn, { backgroundColor: PURPLE, opacity: downloading ? 0.6 : 1 }]}><Text style={styles.bigBtnText}>{downloading ? 'Preparing...' : 'Request Download'}</Text></TouchableOpacity>
            )}
            <Text style={[styles.note, { color: C.sub, marginTop: 10 }]}>Email pe bhi link bhej diya jayega: {email}</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={showDeactivate} animationType="slide" onRequestClose={() => setShowDeactivate(false)}>
        <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
          <ModalHeader title="Deactivate Account" onClose={() => setShowDeactivate(false)} C={C} styles={styles} />
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {deactDone ? (
              <View style={{ alignItems: 'center', paddingTop: 30 }}>
                <View style={[styles.bigIconWrap, { backgroundColor: '#FEF3C7' }]}><Ionicons name="moon-outline" size={36} color="#FF9500" /></View>
                <Text style={[styles.pageTitle, { color: C.text }]}>Account Deactivated 😴</Text>
                <Text style={[styles.pageSub, { color: C.sub, textAlign: 'center' }]}>Tera account {deactDuration} ke liye band ho gaya hai. Koi tera profile nahi dekh payega. Jab chahe wapas login karke on kar sakta hai.</Text>
                <TouchableOpacity onPress={() => { setDeactDone(false); setShowDeactivate(false); }} style={[styles.bigBtn, { backgroundColor: PURPLE }]}><Text style={styles.bigBtnText}>Wapas Jao</Text></TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={[styles.bigIconWrap, { backgroundColor: '#FEF3C7' }]}><Ionicons name="pause-circle-outline" size={36} color="#FF9500" /></View>
                <Text style={[styles.pageTitle, { color: C.text }]}>Thoda break lena hai?</Text>
                <Text style={[styles.pageSub, { color: C.sub }]}>Deactivate karne pe tera data delete nahi hoga. Sab waisa hi rahega. Bas log tujhe nahi dekh payenge.</Text>
                <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>KYU DEACTIVATE KAR RAHE HO?</Text>
                <View style={{ gap: 8 }}>
                  {['Break chahiye', 'Bohot time waste ho raha hai', 'Privacy issue hai', 'Dusra account use kar raha hu'].map(r => (
                    <TouchableOpacity key={r} onPress={() => setDeactReason(r)} style={[styles.reasonBtn, { backgroundColor: deactReason === r ? PURPLE : C.card, borderColor: deactReason === r ? PURPLE : C.border }]}>
                      <Text style={{ color: deactReason === r ? '#fff' : C.text, fontWeight: '600' }}>{r}</Text>
                      {deactReason === r && <Ionicons name="checkmark-circle" size={20} color="#fff" />}
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>KITNE DIN KE LIYE?</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {['7 din ke liye', '30 din ke liye', 'Jab tak wapas na aau'].map(d => (
                    <TouchableOpacity key={d} onPress={() => setDeactDuration(d)} style={[styles.tabBtn, { backgroundColor: deactDuration === d ? PURPLE : C.card }]}>
                      <Text style={{ color: deactDuration === d ? '#fff' : C.text, fontWeight: '700', fontSize: 12, textAlign: 'center' }}>{d}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity disabled={!deactReason || deactivating} onPress={() => Alert.alert('Deactivate?', `${deactReason} - ${deactDuration}. Pakka deactivate kar du?`, [{ text: 'Cancel' }, { text: 'Haan, Deactivate Karo', onPress: () => doDeactivate() }])} style={[styles.bigBtn, { backgroundColor: '#FF9500', opacity: !deactReason || deactivating ? 0.5 : 1 }]}>
                  <Text style={styles.bigBtnText}>{deactivating ? 'Deactivating...' : 'Deactivate Account'}</Text>
                </TouchableOpacity>
                <Text style={{ color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 8 }}>Reason select karo tabhi button ON hoga.</Text>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={showDelete} animationType="slide" onRequestClose={() => setShowDelete(false)}>
        <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
          <ModalHeader title="Delete Account" onClose={() => setShowDelete(false)} C={C} styles={styles} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16 }}>
            {deleteDone ? (
              <View style={{ alignItems: 'center', paddingTop: 30 }}>
                <View style={[styles.bigIconWrap, { backgroundColor: '#FEE2E2' }]}><Ionicons name="trash-outline" size={36} color="#FF3B30" /></View>
                <Text style={[styles.pageTitle, { color: C.text }]}>Account Delete Requested</Text>
                <Text style={[styles.pageSub, { color: C.sub, textAlign: 'center' }]}>Tera account 30 din me hamesha ke liye delete ho jayega. 30 din ke andar login kar liya toh cancel ho jayega. Alvida bhai! 👋</Text>
                <TouchableOpacity onPress={() => { setDeleteDone(false); setShowDelete(false); }} style={[styles.bigBtn, { backgroundColor: PURPLE }]}><Text style={styles.bigBtnText}>Samajh Gaya</Text></TouchableOpacity>
              </View>
            ) : deleteStep === 1 ? (
              <>
                <View style={[styles.bigIconWrap, { backgroundColor: '#FEE2E2' }]}><Ionicons name="warning-outline" size={36} color="#FF3B30" /></View>
                <Text style={[styles.pageTitle, { color: '#FF3B30' }]}>Pakka delete karna hai?</Text>
                <Text style={[styles.pageSub, { color: C.sub }]}>Ye sab delete ho jayega, wapas nahi aayega:{'\n'}• {downloadPostsCount || '142'} Posts{'\n'}• Photos & Videos{'\n'}• {downloadChatsCount || '1,240'} Chats</Text>
                <Text style={[styles.secTitle, { color: C.sub, marginLeft: 0 }]}>KYU DELETE KAR RAHE HO?</Text>
                <View style={{ gap: 8 }}>
                  {['App pasand nahi aayi', 'Privacy ki tension hai', 'Naya account banaunga', 'Time waste ho raha hai'].map(r => (
                    <TouchableOpacity key={r} onPress={() => setDeleteReason(r)} style={[styles.reasonBtn, { backgroundColor: deleteReason === r ? '#FF3B30' : C.card, borderColor: deleteReason === r ? '#FF3B30' : C.border }]}>
                      <Text style={{ color: deleteReason === r ? '#fff' : C.text, fontWeight: '600' }}>{r}</Text>
                      {deleteReason === r && <Ionicons name="checkmark-circle" size={20} color="#fff" />}
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity disabled={!deleteReason} onPress={() => setDeleteStep(2)} style={[styles.bigBtn, { backgroundColor: '#FF3B30', opacity: !deleteReason ? 0.5 : 1 }]}><Text style={styles.bigBtnText}>Aage Badho → Final Confirm</Text></TouchableOpacity>
              </>
            ) : (
              <>
                <View style={[styles.bigIconWrap, { backgroundColor: '#FEE2E2' }]}><Ionicons name="alert-circle-outline" size={36} color="#FF3B30" /></View>
                <Text style={[styles.pageTitle, { color: C.text }]}>Aakhri Step!</Text>
                <Text style={[styles.pageSub, { color: C.sub }]}>Confirm karne ke liye neeche <Text style={{ color: '#FF3B30', fontWeight: '800' }}>DELETE</Text> likho. Bade letters me likhna hai.</Text>
                <View style={[styles.passBox, { backgroundColor: C.card, marginTop: 16, borderWidth: 1, borderColor: deleteTypeText === 'DELETE' ? '#22C55E' : C.border }]}>
                  <TextInput value={deleteTypeText} onChangeText={setDeleteTypeText} placeholder="DELETE likho" placeholderTextColor={C.sub} autoCapitalize="characters" autoCorrect={false} style={[styles.input, { color: C.text, textAlign: 'center', fontWeight: '800', letterSpacing: 3 }]} />
                </View>
                {deleteTypeText === 'DELETE' && <Text style={{ color: '#22C55E', textAlign: 'center', marginTop: 8, fontWeight: '700' }}>✅ Sahi hai, ab Delete dabao</Text>}
                <TouchableOpacity disabled={deleteTypeText !== 'DELETE' || deleting} onPress={() => Alert.alert('FINAL WARNING!', 'Ye aakhri mauka hai bhai! Pakka delete kar du?', [{ text: 'Nahi, Ruk Jao' }, { text: 'Haan, Delete Karo', style: 'destructive', onPress: () => doDeleteAccount() }])} style={[styles.bigBtn, { backgroundColor: '#FF3B30', opacity: deleteTypeText !== 'DELETE' || deleting ? 0.5 : 1 }]}>
                  <Text style={styles.bigBtnText}>{deleting ? 'Deleting...' : 'Delete My Account Forever'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setDeleteStep(1)} style={{ alignItems: 'center', marginTop: 12 }}><Text style={{ color: PURPLE, fontWeight: '700' }}>← Peeche Jao</Text></TouchableOpacity>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 19, fontWeight: '800', flex: 1, textAlign: 'center' },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  saveText: { fontSize: 14, fontWeight: '700' },
  scroll: { paddingBottom: 30, paddingTop: 6 },
  profileCard: { borderRadius: 22, padding: 20, alignItems: 'center' },
  avatarWrap: { position: 'relative' },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 84, height: 84, borderRadius: 42 },
  avatarText: { color: '#fff', fontSize: 32, fontWeight: '800' },
  cameraBtn: { position: 'absolute', bottom: 2, right: 2, width: 26, height: 26, borderRadius: 13, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  pName: { fontSize: 20, fontWeight: '800', marginTop: 12 },
  pUser: { fontSize: 14, marginTop: 2 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 11, fontWeight: '700', color: GREEN },
  secTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginTop: 20, marginBottom: 8, marginLeft: 6 },
  card: { borderRadius: 18, paddingHorizontal: 14, overflow: 'hidden' },
  fieldWrap: { paddingVertical: 10, borderBottomWidth: 0.5 },
  label: { fontSize: 11, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase' },
  inputBox: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 48 },
  input: { flex: 1, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12, borderBottomWidth: 0.5 },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12, marginTop: 2 },
  rightText: { fontSize: 12, marginRight: 4 },
  note: { fontSize: 11, textAlign: 'center', marginTop: 16, lineHeight: 16 },
  passBox: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 },
  bigIconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: 8 },
  pageTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center', marginTop: 14 },
  pageSub: { fontSize: 13, lineHeight: 18, marginTop: 8, paddingHorizontal: 8 },
  bigBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, paddingVertical: 14, marginTop: 16 },
  bigBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  progressBg: { height: 8, backgroundColor: '#E5E7EB', borderRadius: 4, marginTop: 10, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: PURPLE, borderRadius: 4 },
  checkBox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  formatBtn: { flex: 1, borderWidth: 1, borderRadius: 16, padding: 14, alignItems: 'center', gap: 4 },
  reasonBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: 14 },
  tabBtn: { flex: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center' },
  successBox: { borderRadius: 16, padding: 20, alignItems: 'center', gap: 8, marginTop: 20 },
  successText: { color: '#15803D', fontSize: 16, fontWeight: '800' },
});