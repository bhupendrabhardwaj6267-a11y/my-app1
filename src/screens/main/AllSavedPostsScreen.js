import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Image, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getSavedPosts, subscribeSaved, unsavePost } from '../../SavedStore';

// ✅ Activity wale real colour - Black Hole Theme
const COLORS = { bg: '#050508', purple: '#7C3AED', card: '#12121A', chip: '#1A1A26', gray: '#9C9CA8', border: '#23232E', white: '#FFFFFF' };

const COLLECTIONS_DATA = [
  { id: '1', name: 'Travel Inspiration', count: 24, images: ['https://picsum.photos/200/200?random=1','https://picsum.photos/200/200?random=2','https://picsum.photos/200/200?random=3'] },
  { id: '2', name: 'Photography', count: 18, images: ['https://picsum.photos/200/200?random=4','https://picsum.photos/200/200?random=5'] },
];

export default function AllSavedPostsScreen({ navigation, route }) {
  const [activeTab, setActiveTab] = useState('All Posts');
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [showFilter, setShowFilter] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState('Most Recent');
  const [filterBy, setFilterBy] = useState('All Posts');
  // ✅ FIX - Ab INSTANT_SAVED nahi, seedha SavedStore se
  const [mySaved, setMySaved] = useState(getSavedPosts());
  const [showSavedPopup, setShowSavedPopup] = useState(false);

  useEffect(() => {
    const unsub = subscribeSaved((list) => setMySaved(list || getSavedPosts()));
    return () => unsub();
  }, []);

  // ✅ Search ab nakli SEARCH_POSTS pe nahi, asli Saved pe chalega
  const searchFiltered = mySaved.filter(p => {
    if (!searchText) return true;
    const t = searchText.toLowerCase();
    return (p.title || '').toLowerCase().includes(t) || (p.name || p.author || '').toLowerCase().includes(t);
  });

  // ✅ Filter + Sort - Ab sirf dikhawa nahi, sach me kaam karega
  const filteredSaved = searchFiltered.filter(p => {
    if (filterBy === 'Photos') return p.type === 'post' || p.type === 'media' || p.type === 'image';
    if (filterBy === 'Videos') return p.type === 'video' || p.type === 'video_post' || p.type === 'long' || p.type === 'short';
    return true;
  }).sort((a, b) => {
    if (sortBy === 'Oldest') return (a.savedAt || 0) - (b.savedAt || 0);
    return (b.savedAt || 0) - (a.savedAt || 0); // Most Recent default
  });

  const openPost = (item) => {
    // ✅ PostDetail delete kar diya, ab seedha VideoDetail pe
    if (item.type === 'short') {
      navigation.navigate('Shorts', { posts: [item], index: 0 });
    } else {
      navigation.navigate('VideoDetail', { post: item });
    }
  };

  const Card = ({ item }) => (
    <View style={styles.gridCard}>
      <Image source={{ uri: item.image || item.cover || 'https://picsum.photos/200/200' }} style={StyleSheet.absoluteFillObject} />
      <View style={styles.bookmarkDot}><Ionicons name="bookmark" size={14} color="white" /></View>
    </View>
  );

  const Section = ({ title, count, showManage = false, isFirst = false }) => {
    const postsToShow = filteredSaved.slice(0, count);
    if (postsToShow.length === 0) return null;
    return (
      <>
        <View style={[styles.sectionRow, !isFirst && { marginTop: 28 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={styles.sectionTitle}>{title}</Text>
            <View style={styles.countBadge}><Text style={styles.countText}>{postsToShow.length}</Text></View>
          </View>
          {showManage && <Pressable onPress={() => setShowFilter(true)}><Text style={styles.manageText}>Manage</Text></Pressable>}
        </View>
        <View style={styles.grid}>
          {postsToShow.map((item, i) => (
            <Pressable key={`${title}-${item.id}-${i}`} onPress={() => openPost(item)}>
              <Card item={item} />
            </Pressable>
          ))}
        </View>
      </>
    );
  };

  if (showSearch) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color="#9C9CA8" />
            <TextInput value={searchText} onChangeText={setSearchText} placeholder="Search saved posts.." placeholderTextColor="#9C9CA8" style={styles.searchInput} autoFocus />
          </View>
          <Pressable onPress={() => { setShowSearch(false); setSearchText('') }}><Text style={{ color: COLORS.purple, fontWeight: '700' }}>Cancel</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Text style={styles.searchHead}>Results {searchText ? `for "${searchText}"` : `(${searchFiltered.length})`}</Text>
          {searchFiltered.map((item) => (
            <Pressable key={item.id} style={styles.resultCard} onPress={() => { setShowSearch(false); openPost(item); }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#1A1A26' }} />
                  <View><Text style={{ color: 'white', fontWeight: '700' }}>{item.name || item.author}</Text><Text style={{ color: '#9C9CA8', fontSize: 12 }}>{item.time || '2h ago'}</Text></View>
                </View>
                <Ionicons name="ellipsis-horizontal" size={18} color="#9C9CA8" />
              </View>
              {item.image ? <Image source={{ uri: item.image }} style={{ width: '100%', height: 200, borderRadius: 12, marginTop: 12 }} /> : null}
              <Text style={{ color: 'white', marginTop: 8 }}>{item.title || item.text}</Text>
            </Pressable>
          ))}
          {searchFiltered.length === 0 && <Text style={{ color: '#9C9CA8', marginTop: 20, textAlign: 'center' }}>No saved posts found</Text>}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (selectedCollection) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable onPress={() => setSelectedCollection(null)} hitSlop={12}><Ionicons name="arrow-back" size={24} color="white" /></Pressable>
          <Text style={styles.headerTitle}>Collection Detail</Text>
          <Pressable onPress={() => setShowFilter(true)}><Ionicons name="ellipsis-vertical" size={20} color="white" /></Pressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <View style={styles.collectionInfoCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={styles.infoThumbGrid}>
                <Image source={{ uri: selectedCollection.images[0] }} style={styles.infoThumb} />
                <Image source={{ uri: selectedCollection.images[1] }} style={styles.infoThumb} />
                <Image source={{ uri: selectedCollection.images[2] }} style={styles.infoThumb} />
                <Image source={{ uri: selectedCollection.images[0] }} style={styles.infoThumb} />
              </View>
              <View><Text style={styles.infoTitle}>{selectedCollection.name}</Text><Text style={styles.infoSub}>{mySaved.length} saved posts</Text></View>
            </View>
            <Pressable style={styles.editBtn}><Text style={styles.editBtnText}>Edit Collection</Text></Pressable>
          </View>
          <View style={styles.detailGrid}>
            {mySaved.map((p, i) => (
              <Pressable key={i} style={styles.detailCard} onPress={() => openPost(p)}>
                <Image source={{ uri: p.image || p.cover || 'https://picsum.photos/200/200' }} style={styles.detailImage} />
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}><Ionicons name="arrow-back" size={24} color="white" /></Pressable>
        <Text style={styles.headerTitle}>Saved Post</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Pressable onPress={() => setShowSearch(true)} hitSlop={10}><Ionicons name="search" size={22} color="white" /></Pressable>
          <Pressable onPress={() => setShowFilter(true)} hitSlop={10}><Ionicons name="ellipsis-vertical" size={20} color="white" /></Pressable>
        </View>
      </View>

      <View style={styles.tabsRow}>
        {['All Posts', 'Collections', 'Archived'].map(tab => {
          const active = activeTab === tab;
          return (<Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tab, active && styles.tabActive]}><Text style={[styles.tabText, active && styles.tabTextActive]}>{tab}</Text></Pressable>);
        })}
      </View>

      {activeTab === 'All Posts' && (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          {filteredSaved.length === 0 ? (
            <View style={styles.archivedEmpty}><Ionicons name="bookmark-outline" size={60} color="#23232E" /><Text style={styles.archivedTitle}>No saved posts yet</Text><Text style={{ color: '#9C9CA8', marginTop: 8 }}>Save posts to view them here</Text></View>
          ) : (
            <>
              <Section title="Recent" count={6} showManage={true} isFirst={true} />
              <Section title="This Week" count={9} />
              <Section title="This Month" count={12} />
            </>
          )}
        </ScrollView>
      )}

      {activeTab === 'Collections' && (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          {COLLECTIONS_DATA.map((item) => (
            <View key={item.id} style={styles.collectionCard}>
              <Pressable style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }} onPress={() => setSelectedCollection(item)}>
                <View style={styles.thumbRow}>
                  {item.images.length === 0 ? (<View style={styles.emptyThumb}><Ionicons name="images-outline" size={22} color="#9C9CA8" /></View>) : (item.images.slice(0, 3).map((img, idx) => (<Image key={idx} source={{ uri: img }} style={[styles.thumbImage, { marginLeft: idx === 0 ? 0 : -12, zIndex: 10 - idx }]} />)))}
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}><Text style={styles.cTitle}>{item.name}</Text><Text style={styles.cSub}>{item.count} Posts</Text></View>
              </Pressable>
              <Pressable onPress={() => setSelectedCollection(item)} hitSlop={12} style={{ padding: 8 }}><Ionicons name="ellipsis-horizontal" size={18} color={COLORS.gray} /></Pressable>
            </View>
          ))}
        </ScrollView>
      )}

      {activeTab === 'Archived' && (<View style={styles.archivedEmpty}><Ionicons name="archive-outline" size={60} color="#23232E" /><Text style={styles.archivedTitle}>No archived posts</Text></View>)}

      {showFilter && (
        <View style={styles.filterOverlay}>
          <View style={styles.filterBox}>
            <View style={styles.filterHeader}>
              <Pressable onPress={() => setShowFilter(false)}><Ionicons name="arrow-back" size={22} color="white" /></Pressable>
              <Text style={styles.filterTitle}>Filter & Sort</Text>
              <Pressable onPress={() => { setSortBy('Most Recent'); setFilterBy('All Posts') }}><Text style={{ color: COLORS.purple, fontWeight: '700' }}>Reset</Text></Pressable>
            </View>
            <Text style={styles.sortHead}>Sort By</Text>
            <View style={styles.sortCard}>{['Most Recent', 'Oldest', 'Most Liked', 'Most Commented'].map((item) => (<Pressable key={item} onPress={() => setSortBy(item)} style={styles.sortRow}><Text style={styles.sortText}>{item}</Text><View style={[styles.radio, sortBy === item && styles.radioActive]}>{sortBy === item && <Ionicons name="checkmark" size={14} color="white" />}</View></Pressable>))}</View>
            <Text style={styles.sortHead}>Filter By</Text>
            <View style={styles.sortCard}>{['All Posts', 'Photos', 'Videos', 'Links'].map((item) => (<Pressable key={item} onPress={() => setFilterBy(item)} style={styles.sortRow}><Text style={styles.sortText}>{item}</Text><View style={[styles.radio, filterBy === item && styles.radioActive]}>{filterBy === item && <Ionicons name="checkmark" size={14} color="white" />}</View></Pressable>))}</View>
            <Pressable style={styles.applyBtn} onPress={() => setShowFilter(false)}><Text style={{ color: 'white', fontWeight: '700' }}>Apply Filters</Text></Pressable>
          </View>
        </View>
      )}

      {showSavedPopup && (
        <View style={styles.savedOverlay}>
          <View style={styles.savedBox}>
            <View style={styles.iconCircle}><Ionicons name="bookmark" size={60} color={COLORS.purple} /></View>
            <Text style={{ color: 'white', fontSize: 20, fontWeight: '700' }}>Post Saved!</Text>
            <Text style={{ color: '#9C9CA8', textAlign: 'center', marginTop: 8 }}>You can find it in your{"\n"}save Posts.</Text>
            <Pressable style={styles.viewBtn} onPress={() => setShowSavedPopup(false)}><Text style={{ color: 'white', fontWeight: '700' }}>View Saved Posts</Text></Pressable>
            <Pressable onPress={() => setShowSavedPopup(false)} style={{ marginTop: 16 }}><Text style={{ color: '#9C9CA8' }}>Continue Browsing</Text></Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerTitle: { color: 'white', fontSize: 18, fontWeight: '700' },
  tabsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tab: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border },
  tabActive: { backgroundColor: COLORS.purple, borderColor: COLORS.purple },
  tabText: { color: '#9C9CA8', fontSize: 13, fontWeight: '600' },
  tabTextActive: { color: 'white' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12, marginTop: 4 },
  sectionTitle: { color: 'white', fontSize: 15, fontWeight: '700' },
  countBadge: { backgroundColor: '#1A1A26', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  countText: { color: COLORS.gray, fontSize: 11, fontWeight: '600' },
  manageText: { color: COLORS.purple, fontSize: 13, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16 },
  gridCard: { width: 100, height: 100, backgroundColor: COLORS.card, borderRadius: 14, justifyContent: 'flex-end', alignItems: 'flex-end', padding: 10, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  bookmarkDot: { position: 'absolute', bottom: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 10, padding: 4 },
  collectionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  thumbRow: { flexDirection: 'row', alignItems: 'center' },
  thumbImage: { width: 44, height: 44, borderRadius: 8, borderWidth: 2, borderColor: COLORS.card, backgroundColor: COLORS.chip },
  emptyThumb: { width: 58, height: 44, borderRadius: 8, backgroundColor: COLORS.chip, alignItems: 'center', justifyContent: 'center' },
  cTitle: { color: 'white', fontSize: 15, fontWeight: '600' },
  cSub: { color: COLORS.gray, fontSize: 12, marginTop: 2 },
  archivedEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100 },
  archivedTitle: { color: 'white', fontSize: 16, fontWeight: '700', marginTop: 12 },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  detailCard: { width: '30.8%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: COLORS.chip },
  detailImage: { width: '100%', height: '100%' },
  collectionInfoCard: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16 },
  infoThumbGrid: { width: 60, height: 60, flexDirection: 'row', flexWrap: 'wrap', gap: 2, borderRadius: 8, overflow: 'hidden' },
  infoThumb: { width: 29, height: 29, backgroundColor: '#1A1A26' },
  infoTitle: { color: 'white', fontSize: 16, fontWeight: '700' },
  infoSub: { color: '#9C9CA8', fontSize: 13, marginTop: 2 },
  editBtn: { marginTop: 16, borderWidth: 1, borderColor: COLORS.purple, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  editBtnText: { color: COLORS.purple, fontWeight: '700', fontSize: 14 },
  filterOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', padding: 16, zIndex: 100 },
  filterBox: { backgroundColor: '#050508', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  filterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  filterTitle: { color: 'white', fontSize: 17, fontWeight: '700' },
  sortHead: { color: 'white', fontSize: 14, fontWeight: '600', marginBottom: 8, marginTop: 14 },
  sortCard: { backgroundColor: COLORS.card, borderRadius: 12, overflow: 'hidden' },
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  sortText: { color: 'white', fontSize: 14 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: '#9C9CA8', alignItems: 'center', justifyContent: 'center' },
  radioActive: { backgroundColor: COLORS.purple, borderColor: COLORS.purple },
  applyBtn: { backgroundColor: COLORS.purple, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.chip, borderRadius: 12, paddingHorizontal: 12, height: 44, gap: 8 },
  searchInput: { flex: 1, color: 'white', fontSize: 15 },
  searchHead: { color: 'white', fontSize: 16, fontWeight: '700', marginTop: 8 },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 },
  recentIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.chip, alignItems: 'center', justifyContent: 'center' },
  trendChip: { backgroundColor: COLORS.chip, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  resultCard: { backgroundColor: COLORS.card, borderRadius: 16, padding: 12, marginTop: 12 },
  savedOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'black', justifyContent: 'center', alignItems: 'center', zIndex: 200, padding: 30 },
  savedBox: { width: '100%', alignItems: 'center' },
  iconCircle: { width: 140, height: 140, borderRadius: 70, backgroundColor: COLORS.chip, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  viewBtn: { backgroundColor: COLORS.purple, width: '100%', height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 40 },
});
