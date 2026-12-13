import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';

const ALL_LOCATIONS = [
  { id: '1', name: 'Mumbai, India', sub: 'Mumbai, Maharashtra' },
  { id: '2', name: 'Delhi, India', sub: 'New Delhi, Delhi' },
  { id: '3', name: 'Indore, India', sub: 'Indore, Madhya Pradesh' },
  { id: '4', name: 'Raipur, India', sub: 'Raipur, Chhattisgarh' },
  { id: '5', name: 'Bangalore, India', sub: 'Bengaluru, Karnataka' },
  { id: '6', name: 'Pune, India', sub: 'Pune, Maharashtra' },
  { id: '7', name: 'Jaipur, India', sub: 'Jaipur, Rajasthan' },
  { id: '8', name: 'Goa, India', sub: 'Goa, India' },
  { id: '9', name: 'Kolkata, India', sub: 'West Bengal, India' },
  { id: '10', name: 'Chennai, India', sub: 'Tamil Nadu, India' },
  { id: '11', name: 'Udaipur, India', sub: 'Udaipur, Rajasthan' },
  { id: '12', name: 'Manali, India', sub: 'Manali, Himachal Pradesh' },
  { id: '13', name: 'New York, USA', sub: 'New York, United States' },
  { id: '14', name: 'London, UK', sub: 'London, England' },
  { id: '15', name: 'Dubai, UAE', sub: 'Dubai, United Arab Emirates' },
  { id: '16', name: 'Paris, France', sub: 'Paris, France' },
  { id: '17', name: 'Tokyo, Japan', sub: 'Tokyo, Japan' },
  { id: '18', name: 'Sydney, Australia', sub: 'Sydney, Australia' },
  { id: '19', name: 'Toronto, Canada', sub: 'Toronto, Ontario' },
  { id: '20', name: 'Berlin, Germany', sub: 'Berlin, Germany' },
  { id: '21', name: 'Singapore', sub: 'Singapore' },
  { id: '22', name: 'Bangkok, Thailand', sub: 'Bangkok, Thailand' },
  { id: '23', name: 'Kathmandu, Nepal', sub: 'Kathmandu, Nepal' },
  { id: '24', name: 'Los Angeles, USA', sub: 'California, USA' },
  { id: '25', name: 'Rome, Italy', sub: 'Rome, Italy' },
  { id: '26', name: 'Burj Khalifa', sub: 'Dubai, UAE' },
  { id: '27', name: 'Times Square', sub: 'New York, USA' },
  { id: '28', name: 'Taj Mahal', sub: 'Agra, India' },
  { id: '29', name: 'Marine Drive', sub: 'Mumbai, India' },
  { id: '30', name: 'India Gate', sub: 'New Delhi, India' },
];

const RECENT_KEY = '@recent_locations';
const CUSTOM_KEY = '@custom_locations';

// ✅ FIX - Location hamesha saaf {id, name, sub} string wala banega, kabhi bhi object ya string gadbad nahi hogi
const toStr = (v) => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  return String(v.name || v.title || v.id || '');
};
const cleanLoc = (loc) => {
  if (!loc) return null;
  if (typeof loc === 'string') return { id: `str_${loc}`, name: loc, sub: loc };
  return {
    id: toStr(loc.id || loc.name || Date.now()),
    name: toStr(loc.name || loc.title || ''),
    sub: toStr(loc.sub || loc.name || ''),
    lat: loc.lat, lon: loc.lon, isLive: loc.isLive, isCustom: loc.isCustom,
  };
};

export default function AddLocationScreen({ navigation, route }) {
  const { C: themeC } = useTheme();
  const DS = {
    bg: themeC?.bg ?? '#050508',
    card: themeC?.card ?? '#12121A',
    card2: themeC?.card2 ?? themeC?.card ?? '#1A1A26',
    border: themeC?.border ?? '#23232E',
    purple: themeC?.purple ?? '#7C3AED',
    purpleSoft: themeC?.lightPurple ?? '#1E1B2E',
    text: themeC?.text ?? '#FFFFFF',
    sub: themeC?.subText ?? themeC?.sub ?? '#9C9CA8',
  };

  const [search, setSearch] = useState('');
  const initialLoc = cleanLoc(route.params?.selectedLocation);
  const [selectedId, setSelectedId] = useState(initialLoc?.id || null);
  const [selectedItem, setSelectedItem] = useState(initialLoc);
  const [liveLocations, setLiveLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState([]);
  const [customLocs, setCustomLocs] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const r = await AsyncStorage.getItem(RECENT_KEY);
        const c = await AsyncStorage.getItem(CUSTOM_KEY);
        if (r) setRecent(JSON.parse(r).map(cleanLoc).filter(Boolean));
        if (c) setCustomLocs(JSON.parse(c).map(cleanLoc).filter(Boolean));
      } catch {}
    })();
  }, []);

  const searchLocation = useCallback(async (text) => {
    if (text.length < 2) { setLiveLocations([]); return; }
    setLoading(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(text)}&format=json&limit=50&addressdetails=1&accept-language=en`, {
        headers: { 'User-Agent': 'MyApp/1.0 (Raipur App)', 'Accept': 'application/json' }
      });
      const data = await res.json();
      const formatted = data.map((item) => ({
        id: `osm_${item.place_id}`,
        name: String(item.display_name || '').split(',').slice(0, 2).join(', '),
        sub: String(item.display_name || ''),
        lat: item.lat,
        lon: item.lon,
        isLive: true,
      }));
      setLiveLocations(formatted);
    } catch (e) {
      console.log('Location Error:', e);
      setLiveLocations([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const delay = setTimeout(() => { if (search) searchLocation(search); else setLiveLocations([]); }, 500);
    return () => clearTimeout(delay);
  }, [search, searchLocation]);

  const getCreateItem = () => {
    const q = search.trim();
    if (q.length < 2) return null;
    const allNames = [...customLocs, ...liveLocations, ...ALL_LOCATIONS].map(l => toStr(l?.name).toLowerCase());
    if (allNames.includes(q.toLowerCase())) return null;
    return { id: `custom_${q}_${Date.now()}`, name: q, sub: `${q} - Custom Location`, isCustom: true };
  };

  const createItem = getCreateItem();

  const dedupe = (list) => {
    const seen = new Set();
    return list.filter(l => {
      if (!l) return false;
      const key = `${toStr(l.id)}__${toStr(l.name)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const getDisplayList = () => {
    if (search) {
      let list = [...liveLocations];
      const localFiltered = ALL_LOCATIONS.filter(l => toStr(l.name).toLowerCase().includes(search.toLowerCase()));
      const ids = new Set(list.map(l => toStr(l.id)));
      for (let l of localFiltered) if (!ids.has(toStr(l.id))) list.push(l);
      if (createItem) list = [createItem, ...list];
      return dedupe(list);
    }
    return dedupe([...recent, ...customLocs, ...ALL_LOCATIONS]);
  };

  const displayList = getDisplayList();
  const currentLocation = selectedItem || displayList[0] || ALL_LOCATIONS[0];

  const onSelect = (item) => {
    const clean = cleanLoc(item);
    setSelectedId(clean?.id);
    setSelectedItem(clean);
  };

  const onDone = async () => {
    const sel = cleanLoc(selectedItem || currentLocation);
    if (!sel) { navigation.goBack(); return; }
    try {
      const filtered = recent.filter(r => toStr(r?.id) !== toStr(sel.id));
      const updated = [sel, ...filtered].slice(0, 5);
      setRecent(updated);
      await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(updated));
      if (sel.isCustom) {
        const exists = customLocs.find(c => toStr(c?.name) === toStr(sel.name));
        if (!exists) {
          const cu = [sel, ...customLocs].slice(0, 20);
          await AsyncStorage.setItem(CUSTOM_KEY, JSON.stringify(cu));
        }
      }
    } catch {}
    // ✅ MAIN FIX - ...route.params mat failao! Sirf selectedLocation bhejo, merge:true se UploadDetails ka purana data khud hi bacha rahega. Isse purana object wapas nahi jayega aur {id,name,sub} wala crash nahi aayega.
    navigation.navigate({ name: 'UploadDetailsScreen', params: { selectedLocation: sel }, merge: true });
  };

  const renderItem = ({ item }) => {
    const clean = cleanLoc(item) || item;
    const isSelected = selectedId === toStr(clean?.id);
    const isCreate = clean?.isCustom && search && toStr(clean?.name) === search.trim();
    return (
      <Pressable style={[styles.locRow, isSelected && { backgroundColor: DS.purpleSoft }]} onPress={() => onSelect(clean)}>
        <View style={[styles.iconCircle, { backgroundColor: DS.purpleSoft }]}><Ionicons name={isCreate ? "add-circle-outline" : "location-outline"} size={20} color={DS.purple} /></View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[styles.locName, { color: DS.text }]} numberOfLines={1}>{toStr(clean?.name)}</Text>
            {isCreate && <View style={[styles.createBadge, { backgroundColor: DS.purple, marginLeft: 6 }]}><Text style={styles.createText}>+ CREATE</Text></View>}
            {clean?.isLive && <Text style={[styles.liveTag, { color: DS.sub }]}> • Live</Text>}
          </View>
          <Text style={[styles.locSub, { color: DS.sub }]} numberOfLines={1}>{toStr(clean?.sub)}</Text>
        </View>
        <View style={[styles.radio, { borderColor: DS.sub }, isSelected && { backgroundColor: DS.purple, borderColor: DS.purple }]}>{isSelected && <Ionicons name="checkmark" size={16} color="white" />}</View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <View style={[styles.header, { borderBottomColor: DS.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: DS.card2, borderColor: DS.border }]}><Ionicons name="arrow-back" size={20} color={DS.text} /></Pressable>
        <Text style={[styles.headerTitle, { color: DS.text }]}>Add Location</Text>
        <Pressable onPress={onDone}><Text style={[styles.done, { color: DS.purple }]}>Done</Text></Pressable>
      </View>
      <View style={[styles.searchBox, { backgroundColor: DS.card2 }]}>
        <Ionicons name="search-outline" size={18} color={DS.sub} />
        <TextInput placeholder="Search location - Gaon, City, Duniya bhar!" placeholderTextColor={DS.sub} value={search} onChangeText={setSearch} style={[styles.searchInput, { color: DS.text }]} autoFocus />
        {loading && <ActivityIndicator size="small" color={DS.purple} />}
      </View>

      {!search && recent.length > 0 && (
        <Text style={[styles.section, { color: DS.sub }]}>Recent Locations</Text>
      )}
      {search && (
        <Text style={[styles.section, { color: DS.sub }]}>Results for "{search}" - Worldwide Free!</Text>
      )}
      {!search && recent.length === 0 && (
        <Text style={[styles.section, { color: DS.sub }]}>Popular Locations</Text>
      )}

      <FlatList
        data={displayList}
        keyExtractor={(item, index) => `${toStr(item?.id)}_${toStr(item?.name)}_${index}`}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={() => (
          loading ? <ActivityIndicator color={DS.purple} style={{ marginTop: 40 }} /> :
          (<View style={{ alignItems: 'center', marginTop: 40, paddingHorizontal: 20 }}>
            <Ionicons name="location-outline" size={40} color={DS.sub} />
            <Text style={{ color: DS.text, marginTop: 10, fontWeight: '600' }}>Location nahi mila?</Text>
            <Text style={{ color: DS.sub, marginTop: 6, textAlign: 'center' }}>Upar jo likha hai, wahi naya location ban jayega! + CREATE dabao!</Text>
          </View>)
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 0.5 },
  backBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  done: { fontSize: 15, fontWeight: '700' },
  searchBox: { flexDirection: 'row', alignItems: 'center', margin: 16, borderRadius: 10, paddingHorizontal: 12, height: 44 },
  searchInput: { flex: 1, fontSize: 14, marginLeft: 8 },
  section: { fontSize: 13, marginHorizontal: 16, marginTop: 10, marginBottom: 4, fontWeight: '500' },
  locRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  iconCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  locName: { fontSize: 15, fontWeight: '500' },
  locSub: { fontSize: 12, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  createBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  createText: { color: 'white', fontSize: 10, fontWeight: '700' },
  liveTag: { fontSize: 11 },
});