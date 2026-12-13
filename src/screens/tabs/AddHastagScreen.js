import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';

// ✅ FIX - SDK 54-58 - gap nahi use karenge, margin use karenge

const BASE_WORDS = ['viral','trending','fyp','foryou','explore','love','funny','reels','music','dance','comedy','fitness','food','travel','photography','instagood','motivation','fashion','art','nature','bollywood','cricket','gaming','vlog','shorts','meme','aesthetic','vibes','daily','new','india','delhi','mumbai','indore','raipur','chhattisgarh','punjabi','hindi','tamil','telugu','song','beat','rap','lofi','gym','yoga','cooking','makeup','style','street','college','school','friends','family','life','happy','sad','romantic','breakup','attitude','swag','desi','jugaad'];
const SUFFIX = ['', '2026', 'reels', 'official', 'india', 'viral', 'trending', 'love', 'daily', 'x', '01', '07'];

// ✅ FIX - Unlimited Hashtag Generate - Sound wale jaisa hi - Page wise
const genHashtags = (page = 0, customCounts = {}) => {
  const list = [];
  for (let i = 0; i < 30; i++) {
    const idx = page * 30 + i;
    const word = BASE_WORDS[idx % BASE_WORDS.length];
    const suf = SUFFIX[Math.floor(idx / BASE_WORDS.length) % SUFFIX.length];
    const name = `#${word}${suf}`;
    const baseCount = 50000 + ((idx * 13789) % 2500000);
    const extra = customCounts[name] || 0;
    list.push({
      id: `hash_${idx}_${name}`,
      name,
      posts: formatCount(baseCount + extra * 1000),
      rawCount: baseCount + extra * 1000,
      trending: idx % 7 === 0,
      isCustom: false,
    });
  }
  return list;
};

const formatCount = (n) => {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M posts';
  if (n >= 1000) return (n / 1000).toFixed(0) + 'K posts';
  return n + ' posts';
};

const STORAGE_KEY = '@hashtag_counts';
const CUSTOM_KEY = '@custom_hashtags';

export default function AddHashtagScreen({ navigation, route }) {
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
    red: themeC?.red ?? '#FF3B30',
  };

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(route.params?.alreadySelected || []);
  const [allTags, setAllTags] = useState(() => genHashtags(0));
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [counts, setCounts] = useState({});
  const [customTags, setCustomTags] = useState([]);

  // ✅ FIX - Count AsyncStorage se load hogi - App band karne pe bhi rahegi
  useEffect(() => {
    (async () => {
      try {
        const c = await AsyncStorage.getItem(STORAGE_KEY);
        const cu = await AsyncStorage.getItem(CUSTOM_KEY);
        if (c) setCounts(JSON.parse(c));
        if (cu) setCustomTags(JSON.parse(cu));
      } catch {}
    })();
  }, []);

  // ✅ FIX - Count badhane wala function - Hashtag use hone pe count badhegi
  const increaseCount = async (tagName) => {
    const newCounts = { ...counts, [tagName]: (counts[tagName] || 0) + 1 };
    setCounts(newCounts);
    try { await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newCounts)); } catch {}
  };

  const toggleSelect = async (item) => {
    if (selected.find(s => s.id === item.id || s.name === item.name)) {
      setSelected(selected.filter(s => s.name !== item.name));
    } else {
      if (selected.length < 30) {
        setSelected([...selected, item]);
        // ✅ FIX - Select karte hi uski count badhegi
        await increaseCount(item.name);
        // ✅ FIX - Agar custom hashtag hai to usko save kar lo, taaki dobara search pe mile
        if (item.isCustom) {
          const exists = customTags.find(t => t.name === item.name);
          if (!exists) {
            const updated = [item, ...customTags];
            setCustomTags(updated);
            try { await AsyncStorage.setItem(CUSTOM_KEY, JSON.stringify(updated)); } catch {}
          }
        }
      }
    }
  };

  // ✅ FIX - Naya hashtag create karna - Search me jo likha wo hi ban jayega
  const createNewHashtag = () => {
    const clean = search.trim().replace(/^#/, '').replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
    if (!clean) return null;
    return {
      id: `custom_${clean}_${Date.now()}`,
      name: `#${clean}`,
      posts: '1 posts • New!',
      rawCount: 1,
      trending: true,
      isCustom: true,
    };
  };

  // ✅ FIX - Filter + Custom + Unlimited - Sound jaisa
  const getFiltered = () => {
    const q = search.trim().toLowerCase().replace(/^#/, '');
    let base = [...customTags, ...allTags];
    // Duplicate hatado
    const seen = new Set();
    base = base.filter(t => {
      if (seen.has(t.name)) return false;
      seen.add(t.name);
      return true;
    });
    // Count ke hisab se update karo
    base = base.map(t => {
      const extra = counts[t.name] || 0;
      if (extra > 0 && !t.isCustom) return { ...t, posts: formatCount(t.rawCount + extra * 1000) };
      if (extra > 0 && t.isCustom) return { ...t, posts: `${extra} posts • New!` };
      return t;
    });
    if (!q) return base;
    const filtered = base.filter(h => h.name.toLowerCase().includes(q));
    const exactExists = filtered.some(h => h.name.toLowerCase() === `#${q}`);
    // ✅ FIX - Agar nahi mila to CREATE wala option sabse upar dikhao
    if (!exactExists && q.length >= 2) {
      const newTag = createNewHashtag();
      if (newTag) return [newTag, ...filtered];
    }
    return filtered;
  };

  const filtered = getFiltered();

  const loadMore = () => {
    if (loading || search) return;
    setLoading(true);
    setTimeout(() => {
      const more = genHashtags(page, counts);
      setAllTags(prev => [...prev, ...more]);
      setPage(p => p + 1);
      setLoading(false);
    }, 300);
  };

  const onDone = async () => {
    // ✅ FIX - Done pe sab selected ki count ek baar aur badhao - Viral hone ka feel
    for (let s of selected) await increaseCount(s.name);
    if (route.params?.onSelectHashtags) {
      route.params.onSelectHashtags(selected);
    }
    navigation.goBack();
  };

  const renderItem = ({ item }) => {
    const isSelected = selected.find(s => s.name === item.name);
    const isCreate = item.isCustom && search && item.name.toLowerCase() === `#${search.trim().toLowerCase().replace(/^#/, '')}` && !customTags.find(t => t.name === item.name);
    return (
      <Pressable style={[styles.hashRow, { borderBottomColor: DS.border }, isSelected && { backgroundColor: DS.purpleSoft }]} onPress={() => toggleSelect(item)}>
        <View style={[styles.hashIconBox, { backgroundColor: DS.card2, borderColor: DS.border }]}><Text style={[styles.hashIcon, { color: DS.text }]}>#</Text></View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[styles.hashName, { color: DS.text }]}>{item.name}</Text>
            {isCreate && <View style={[styles.trendingBadge, { backgroundColor: DS.purple, marginLeft: 6 }]}><Text style={styles.trendingText}>+ CREATE</Text></View>}
            {!isCreate && item.trending && <View style={[styles.trendingBadge, { backgroundColor: DS.red, marginLeft: 6 }]}><Text style={styles.trendingText}>🔥 Trending</Text></View>}
            {item.isCustom && !isCreate && <View style={[styles.trendingBadge, { backgroundColor: DS.purple, marginLeft: 6 }]}><Text style={styles.trendingText}>NEW</Text></View>}
          </View>
          <Text style={[styles.hashSub, { color: DS.sub }]}>{item.posts}</Text>
        </View>
        <View style={[styles.checkBox, { borderColor: DS.sub }, isSelected && { backgroundColor: DS.purple, borderColor: DS.purple }]}>
          {isSelected && <Ionicons name="checkmark" size={16} color="white" />}
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <View style={[styles.header, { borderBottomColor: DS.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: DS.card2, borderColor: DS.border }]}><Ionicons name="arrow-back" size={20} color={DS.text} /></Pressable>
        <Text style={[styles.headerTitle, { color: DS.text }]}>Add Hashtags</Text>
        <Pressable onPress={onDone}><Text style={[styles.done, { color: DS.purple }]}>Done ({selected.length})</Text></Pressable>
      </View>

      {selected.length > 0 && (
        <View style={[styles.selectedContainer, { borderBottomColor: DS.border }]}>
          <FlatList
            horizontal
            data={selected}
            keyExtractor={item => item.id + item.name}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
            renderItem={({ item, index }) => (
              <View style={[styles.selectedChip, { backgroundColor: DS.purple, marginRight: index === selected.length - 1 ? 0 : 8 }]}>
                <Text style={styles.selectedChipText}>{item.name}</Text>
                <Pressable onPress={() => toggleSelect(item)}><Ionicons name="close-circle" size={16} color="white" /></Pressable>
              </View>
            )}
          />
        </View>
      )}

      <View style={[styles.searchBox, { backgroundColor: DS.card2 }]}>
        <Ionicons name="search-outline" size={18} color={DS.sub} />
        <TextInput
          placeholder="Search hashtag e.g. viral"
          placeholderTextColor={DS.sub}
          value={search}
          onChangeText={setSearch}
          style={[styles.searchInput, { color: DS.text }]}
          autoFocus
        />
      </View>

      <Text style={[styles.section, { color: DS.sub }]}>{search ? `Results for "${search}" - Tap to Create New!` : 'Popular Hashtags - Scroll for Unlimited!'}</Text>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id + item.name}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={() => loading ? <ActivityIndicator color={DS.purple} style={{ margin: 20 }} /> : null}
        ListEmptyComponent={() => (
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <Text style={{ color: DS.text, fontSize: 16, fontWeight: '600' }}>No hashtag found!</Text>
            <Text style={{ color: DS.sub, marginTop: 6 }}>Upar jo likha hai, wahi naya hashtag ban jayega!</Text>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 20 }}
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
  selectedContainer: { paddingVertical: 12, borderBottomWidth: 0.5 },
  selectedChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  selectedChipText: { color: 'white', fontSize: 13, fontWeight: '600', marginRight: 6 },
  searchBox: { flexDirection: 'row', alignItems: 'center', margin: 16, borderRadius: 10, paddingHorizontal: 12, height: 44 },
  searchInput: { flex: 1, fontSize: 14, marginLeft: 8 },
  section: { fontSize: 13, marginHorizontal: 16, marginTop: 4, marginBottom: 8, fontWeight: '500' },
  hashRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 0.5 },
  hashIconBox: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 12, borderWidth: 1 },
  hashIcon: { fontSize: 18, fontWeight: '800' },
  hashName: { fontSize: 15, fontWeight: '600' },
  hashSub: { fontSize: 12, marginTop: 2 },
  trendingBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  trendingText: { color: 'white', fontSize: 10, fontWeight: '700' },
  checkBox: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
