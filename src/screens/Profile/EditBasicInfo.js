import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView, Alert, Modal, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getProfile, updateProfile } from '../../ProfileStore';
import { useTheme } from '../../context/ThemeContext';
// ✅ FIX - Basic Info BACKEND me jayega - api.js me fix nahi chahiye, updateProfile pehle se generic hai
import { updateProfile as updateProfileBackend, getUser } from '../../api';

const FALLBACK_PURPLE = '#7C3AED';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = Array.from({ length: 87 }, (_, i) => 2026 - i);
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

// ✅ FIX - Field ko BAHAR nikal diya, andar rakhne se har 1 letter pe keyboard band hota tha
const Field = React.memo(({ styles, C, label, value, onChange, placeholder, keyboard, autoCap, multiline }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      style={[styles.input, multiline && { minHeight: 70, textAlignVertical: 'top' }]}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={C.sub}
      keyboardType={keyboard || 'default'}
      autoCapitalize={autoCap || 'sentences'}
      multiline={multiline || false}
      blurOnSubmit={false}
      returnKeyType="next"
    />
  </View>
));

export default function EditBasicInfo({ navigation }) {
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : theme?.mode === 'light' ? false : false);
  const PURPLE = theme?.accent ?? themeC?.purple ?? themeC?.primary ?? theme?.purple ?? FALLBACK_PURPLE;
  const PURPLE_LIGHT = PURPLE;
  const C = { bg: isDark ? '#000000' : '#FFFFFF', card: isDark ? '#2C2C2E' : '#F2F2F7', card2: isDark ? '#1C1C1E' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#A0A0A0' : '#5A5A5E', border: isDark ? '#3A3A3E' : '#E5E5EA', purple: PURPLE };
  const styles = useMemo(() => makeStyles(isDark, PURPLE, C), [isDark, PURPLE]);

  const p = getProfile();

  // ✅ FIX - Original handle alag se rakho - Username badalne ke baad bhi backend ko purana handle chahiye, nahi to user nahi milega
  const originalHandleRef = useRef(String(p.username || p.handle || '').replace(/@/g, '').trim().toLowerCase());
  // ✅ FIX - Backend wala asli data alag se rakho - taaki khaali Local ki wajah se Backend wala location/link na ude
  const backendRef = useRef(null);

  const [name, setName] = useState(p.name || '');
  const [username, setUsername] = useState((p.username || '').replace('@', ''));
  // ✅ FIX - Hardcoded email/phone hataya - pehle kisi aur ka bhi email khaali hota to arjunverma@gmail.com save ho jata tha
  const [email, setEmail] = useState(p.email || '');
  const [phone, setPhone] = useState(p.phone || '');
  const [location, setLocation] = useState(p.location || '');
  const [website, setWebsite] = useState(p.link || p.website || '');
  const [gender, setGender] = useState(p.gender || 'Male');
  const [bio, setBio] = useState(p.bio || '');
  const initDate = p.birthdate ? new Date(p.birthdate) : new Date(2001, 4, 12);
  const [birthdate, setBirthdate] = useState(initDate);
  const [saving, setSaving] = useState(false);
  const [loadingFresh, setLoadingFresh] = useState(false);

  const [showDate, setShowDate] = useState(false);
  const [tempDay, setTempDay] = useState(initDate.getDate());
  const [tempMonth, setTempMonth] = useState(initDate.getMonth());
  const [tempYear, setTempYear] = useState(initDate.getFullYear());

  // ✅ FIX - YAHI THA ASLI BUG - Khulte hi Backend se fresh location/link/website le aao
  // Nahi to Login pe uda hua khaali Local yahan dikhega, aur Save dabate hi Backend se bhi udd jayega
  useEffect(() => {
    const loadFresh = async () => {
      const handle = originalHandleRef.current;
      if (!handle) return;
      setLoadingFresh(true);
      try {
        const fresh = await getUser(handle);
        if (fresh) {
          backendRef.current = fresh;
          // Sirf wahi field bharo jo Local me khaali hai par Backend me hai - user ka likha hua mat udao
          if (!p.location && fresh.location) setLocation(fresh.location);
          if (!p.link && !p.website && (fresh.website || fresh.link)) setWebsite(fresh.website || fresh.link || '');
          if (!p.email && fresh.email) setEmail(fresh.email);
          if (!p.phone && fresh.phone) setPhone(fresh.phone);
          if (!p.bio && fresh.bio) setBio(fresh.bio);
          if (!p.name && fresh.name) setName(fresh.name);
          if (fresh.gender) setGender(fresh.gender);
          if (fresh.birthdate) setBirthdate(new Date(fresh.birthdate));
          // Local bhi sync kar do taaki dobara khaali na dikhe
          await updateProfile({ location: fresh.location || p.location || '', link: fresh.link || fresh.website || p.link || '', website: fresh.website || fresh.link || p.website || '', email: fresh.email || p.email || '', phone: fresh.phone || p.phone || '' });
        }
      } catch {}
      setLoadingFresh(false);
    };
    loadFresh();
  }, []);

  const daysInMonth = useMemo(() => {
    return new Date(tempYear, tempMonth + 1, 0).getDate();
  }, [tempMonth, tempYear]);
  const validDays = useMemo(() => DAYS.filter(d => d <= daysInMonth), [daysInMonth]);

  const openDatePicker = () => {
    setTempDay(birthdate.getDate());
    setTempMonth(birthdate.getMonth());
    setTempYear(birthdate.getFullYear());
    setShowDate(true);
  };

  const confirmDate = () => {
    const safeDay = Math.min(tempDay, daysInMonth);
    setBirthdate(new Date(tempYear, tempMonth, safeDay));
    setShowDate(false);
  };

  const formatDate = (d) => {
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  // ✅ FIX - BACKEND + LOCAL dono me save hoga
  const saveAll = async () => {
    if (saving) return;
    if (!name.trim()) { Alert.alert('Name Chahiye', 'Name khali nahi ho sakta'); return; }
    if (!username.trim()) { Alert.alert('Username Chahiye', 'Username khali nahi ho sakta'); return; }
    if (email && !email.includes('@')) { Alert.alert('Email Galat', 'Sahi email daal bhai'); return; }
    const cleanUsername = username.trim().toLowerCase().replace(/\s/g, '');
    const cleanWebsite = website.trim();
    // ✅ FIX - Agar location/website Screen pe khaali hai par Backend me tha, to Backend wala hi rakho - khaali mat bhejo
    // Nahi to 1 Save dabate hi Backend se location/link udd jayega
    const finalLocation = location.trim() || backendRef.current?.location || '';
    const finalWebsite = cleanWebsite || backendRef.current?.website || backendRef.current?.link || '';
    const payload = {
      name: name.trim(),
      fullName: name.trim(),
      username: cleanUsername,
      email: email.trim(),
      phone: phone.trim(),
      location: finalLocation,
      link: finalWebsite,
      website: finalWebsite,
      gender: gender,
      birthdate: birthdate.toISOString(),
      bio: bio.trim(),
    };
    setSaving(true);
    try {
      const handle = originalHandleRef.current;
      if (!handle) { Alert.alert('Save Error', 'Login nahi mila, dobara login karo'); setSaving(false); return; }
      // ✅ FIX 1 - Pehle BACKEND me save karo
      const res = await updateProfileBackend(handle, payload);
      if (res && res.success === false) {
        Alert.alert('Save Error', res.message || 'Save nahi hua, dobara try karo');
        setSaving(false); return;
      }
      // ✅ FIX 2 - Fir LOCAL me bhi save karo taaki Profile pe turant dikhe - pehle jaisa hi
      await updateProfile(payload);
      // ✅ Username badla hai to aage ke liye original handle bhi update kar do
      originalHandleRef.current = cleanUsername;
      Alert.alert('Saved ✓', 'Basic Info update ho gaya', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('Save Error', 'Save nahi hua, dobara try karo');
    }
    setSaving(false);
  };

  const renderPickerColumn = (title, data, selected, onSelect, getLabel) => (
    <View style={{ flex: 1 }}>
      <Text style={styles.pickerTitle}>{title}</Text>
      <FlatList
        data={data}
        keyExtractor={(item) => String(item)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 8 }}
        renderItem={({ item }) => {
          const isSel = item === selected;
          return (
            <TouchableOpacity onPress={() => onSelect(item)} style={[styles.pickerItem, isSel && { backgroundColor: PURPLE }]}>
              <Text style={[styles.pickerItemText, isSel && { color: '#fff' }]}>{getLabel ? getLabel(item) : item}</Text>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}><Ionicons name="arrow-back" size={26} color={C.text} /></TouchableOpacity>
        <Text style={styles.title}>Edit Basic Info</Text>
        <TouchableOpacity onPress={saveAll} hitSlop={10}><Ionicons name="checkmark" size={30} color={PURPLE_LIGHT} /></TouchableOpacity>
      </View>

      {loadingFresh ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={PURPLE} />
          <Text style={{ color: C.sub, marginTop: 10 }}>Info load ho raha hai...</Text>
        </View>
      ) : (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Field styles={styles} C={C} label="Name" value={name} onChange={setName} placeholder="Apna naam" />
        <Field styles={styles} C={C} label="Username" value={username} onChange={setUsername} placeholder="arjun.verma" autoCap="none" />
        <Field styles={styles} C={C} label="Email" value={email} onChange={setEmail} placeholder="email@gmail.com" keyboard="email-address" autoCap="none" />
        <Field styles={styles} C={C} label="Phone" value={phone} onChange={setPhone} placeholder="+91 98765 43210" keyboard="phone-pad" />
        <Field styles={styles} C={C} label="Location" value={location} onChange={setLocation} placeholder="Mumbai, India" />
        <Field styles={styles} C={C} label="Website" value={website} onChange={setWebsite} placeholder="https://nexo.app/arjun" autoCap="none" />

        <Text style={styles.sectionLabel}>Gender</Text>
        <View style={styles.genderRow}>
          {['Male', 'Female', 'Other'].map(g => (
            <TouchableOpacity key={g} onPress={() => setGender(g)} style={[styles.genderBtn, gender === g && styles.genderActive]}>
              <Text style={[styles.genderText, gender === g && styles.genderTextActive]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionLabel}>Birthdate</Text>
        <TouchableOpacity style={styles.dateBtn} onPress={openDatePicker}>
          <View>
            <Text style={styles.label}>Birthdate</Text>
            <Text style={styles.input}>{formatDate(birthdate)}</Text>
          </View>
          <Ionicons name="calendar-outline" size={22} color={C.text} />
        </TouchableOpacity>

        <View style={[styles.field, { minHeight: 110 }]}>
          <Text style={styles.label}>Bio</Text>
          <TextInput
            style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
            value={bio} onChangeText={setBio}
            placeholder="Apne baare me likh..."
            placeholderTextColor={C.sub}
            multiline numberOfLines={4}
          />
          <Text style={styles.count}>{bio.length} / 150</Text>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={saveAll}>
          <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
        </TouchableOpacity>
        <Text style={styles.hint}>Save karte hi Profile page pe sab kuch update dikhega</Text>
      </ScrollView>
      )}

      <Modal visible={showDate} transparent animationType="slide" onRequestClose={() => setShowDate(false)}>
        <TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={() => setShowDate(false)}>
          <View style={styles.sheet} onStartShouldSetResponder={() => true}>
            <View style={styles.sheetHandle} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4, marginBottom: 8 }}>
              <Text style={{ color: C.text, fontSize: 18, fontWeight: '800' }}>Birthdate Chuno</Text>
              <TouchableOpacity onPress={() => setShowDate(false)}><Ionicons name="close" size={24} color={C.text} /></TouchableOpacity>
            </View>
            <Text style={{ color: C.sub, fontSize: 13, marginBottom: 12, paddingHorizontal: 4 }}>{tempDay} {MONTHS[tempMonth]} {tempYear} • {formatDate(new Date(tempYear, tempMonth, Math.min(tempDay, daysInMonth)))}</Text>
            <View style={{ flexDirection: 'row', gap: 8, height: 260 }}>
              {renderPickerColumn('DIN', validDays, tempDay, setTempDay)}
              {renderPickerColumn('MAHINA', MONTHS.map((_, i) => i), tempMonth, setTempMonth, (i) => MONTHS[i])}
              {renderPickerColumn('SAAL', YEARS, tempYear, setTempYear)}
            </View>
            <TouchableOpacity style={styles.dateDoneBtn} onPress={confirmDate}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Done • {tempDay} {MONTHS[tempMonth]} {tempYear}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (isDark, PURPLE, C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  title: { color: C.text, fontSize: 21, fontWeight: '800', flex: 1, textAlign: 'center' },
  field: { backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  label: { color: C.sub, fontSize: 13, marginBottom: 2 },
  input: { color: C.text, fontSize: 16, fontWeight: '700', paddingVertical: 2 },
  sectionLabel: { color: C.sub, fontSize: 13, marginLeft: 4, marginBottom: 8, marginTop: 4 },
  genderRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  genderBtn: { flex: 1, backgroundColor: C.card, paddingVertical: 12, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  genderActive: { backgroundColor: PURPLE, borderColor: PURPLE, shadowColor: PURPLE, shadowOpacity: 0.5, shadowRadius: 10, elevation: 6 },
  genderText: { color: C.text, fontWeight: '700' },
  genderTextActive: { color: '#fff' },
  dateBtn: { backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: C.border },
  count: { color: C.sub, fontSize: 11, textAlign: 'right', marginTop: 4 },
  saveBtn: { backgroundColor: PURPLE, paddingVertical: 15, borderRadius: 16, alignItems: 'center', marginTop: 10, shadowColor: PURPLE, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  hint: { color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 10 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 22, maxHeight: '70%', borderWidth: 1, borderColor: C.border },
  sheetHandle: { width: 44, height: 4, borderRadius: 2, backgroundColor: C.border, alignSelf: 'center', marginBottom: 12 },
  pickerTitle: { color: C.sub, fontSize: 11, fontWeight: '800', textAlign: 'center', marginBottom: 6, letterSpacing: 1 },
  pickerItem: { paddingVertical: 11, borderRadius: 10, alignItems: 'center', marginBottom: 4, backgroundColor: C.card },
  pickerItemText: { color: C.text, fontWeight: '700', fontSize: 15 },
  dateDoneBtn: { backgroundColor: PURPLE, paddingVertical: 14, borderRadius: 14, alignItems: 'center', marginTop: 12 },
});