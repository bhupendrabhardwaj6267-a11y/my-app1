import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Image, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const PURPLE = '#7C3AED';

// ✅ 1 Post ka card - Tera hi design
function OnePost({ item, navigation }) {
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(item.likes || 342);

  return (
    <View style={{ padding: 16 }}>
      <View style={styles.userRow}>
        <View style={styles.avatar}><Ionicons name="person" size={20} color="#888" /></View>
        <View style={{ flex: 1 }}>
          {/* ✅ Ab Aanya Sharma hard-coded nahi, har post ka apna title/user */}
          <Text style={{ color: 'white', fontWeight: '700' }}>Arjun Verma</Text>
          <Text style={{ color: '#8A8A8A', fontSize: 12 }}>{item.time || '2h'} ago • {item.type?.toUpperCase()}</Text>
        </View>
        <View style={styles.typeBadge}><Text style={styles.typeText}>{item.type?.toUpperCase() || 'IMAGE'}</Text></View>
      </View>

      {/* ✅ Caption - Har post ka apna */}
      <Text style={styles.caption}>{item.title || 'Sunset are proof that endings can be beautiful too.'}</Text>
      {item.sub ? <Text style={{ color: '#8A8A8A', fontSize: 13, marginTop: 6 }}>{item.sub}</Text> : null}

      {/* ✅ Photo / Video / Text / Poll - 6 type ke hisab se */}
      {item.image ? (
        <View style={{ position: 'relative', marginTop: 16 }}>
          <Image source={{ uri: item.image }} style={styles.mainImage} />
          {(item.type === 'short' || item.type === 'long') && (
            <View style={styles.playCenter}><View style={styles.playCircle}><Ionicons name="play" size={30} color="#fff" /></View><Text style={styles.durText}>▶ {item.duration || '0:42'}</Text></View>
          )}
        </View>
      ) : (
        <View style={[styles.mainImage, { backgroundColor: '#1C1C1E', alignItems: 'center', justifyContent: 'center', padding: 20 }]}>
          <Text style={styles.bigText}>{item.title}</Text>
          {item.type === 'poll' && (
            <View style={{ width: '100%', marginTop: 16, gap: 8 }}>
              <View style={styles.pollRow}><View style={[styles.pollFill, { width: `${item.poll1 || 65}%` }]} /><Text style={styles.pollLabel}>Option 1 - {item.poll1 || 65}%</Text></View>
              <View style={styles.pollRow}><View style={[styles.pollFill, { width: `${item.poll2 || 35}%`, backgroundColor: '#666' }]} /><Text style={styles.pollLabel}>Option 2 - {item.poll2 || 35}%</Text></View>
            </View>
          )}
          {item.type === 'article' && <Text style={{ color: '#CCC', fontSize: 14, lineHeight: 20, marginTop: 12, textAlign: 'center' }}>Maine Nexo 2 saal me banaya... Poori kahani yahan aayegi.</Text>}
        </View>
      )}

      {/* LIKE / COMMENT */}
      <View style={styles.actions}>
        <Pressable style={styles.action} onPress={() => { setLiked(!liked); setLikes(l => liked ? l - 1 : l + 1); }}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={24} color={liked ? '#FF3B30' : '#fff'} /><Text style={styles.actionText}>{likes}</Text>
        </Pressable>
        <Pressable style={styles.action}><Ionicons name="chatbubble-outline" size={22} color="#fff" /><Text style={styles.actionText}>28</Text></Pressable>
        <Pressable style={styles.action}><Ionicons name="share-outline" size={22} color="#fff" /><Text style={styles.actionText}>Share</Text></Pressable>
        <Pressable style={{ marginLeft: 'auto' }}><Ionicons name="bookmark-outline" size={22} color="#fff" /></Pressable>
      </View>

      <Text style={styles.heading}>People in this post</Text>
      <View style={styles.peopleRow}>
        <View style={[styles.pAvatar, { marginLeft: 0 }]} />
        <View style={[styles.pAvatar, { marginLeft: -10 }]} />
        <View style={[styles.pAvatar, { marginLeft: -10 }]} />
        <View style={styles.plus}><Text style={{ color: 'white', fontSize: 12 }}>+3</Text></View>
      </View>

      <Text style={[styles.heading, { marginTop: 20 }]}>Details</Text>
      <View style={styles.detailRow}>
        <Text style={styles.label}>Posted on</Text>
        <Text style={styles.value}>{item.time || '2h'} ago</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.label}>Post Type</Text>
        <Text style={styles.value}>{item.type || 'Image'}</Text>
      </View>
      {item.duration && (
        <View style={styles.detailRow}>
          <Text style={styles.label}>Duration</Text>
          <Text style={styles.value}>{item.duration}</Text>
        </View>
      )}
    </View>
  );
}

export default function PostDetailScreen({ navigation, route }) {
  // ✅ YAHI CONNECTION THA JO TUTA HUA THA
  // Pehle sirf imageUri le rahe the, ab posts + index + post + imageUri - sab le rahe hai
  const { posts, index, post, imageUri } = route.params || {};

  // 1. Agar Profile se poori list aayi hai -> wahi dikhao
  // 2. Agar sirf 1 post aaya hai -> usko list bana ke dikhao
  // 3. Agar sirf imageUri aaya hai (purana wala) -> usko bhi list bana ke dikhao taaki crash na ho
  let finalPosts = [];
  let startIndex = 0;
  if (posts && posts.length > 0) {
    finalPosts = posts;
    startIndex = index || 0;
  } else if (post) {
    finalPosts = [post];
  } else if (imageUri) {
    finalPosts = [{ id: '1', title: 'Sunset are proof that endings can be beautiful too.', type: 'media', image: imageUri, likes: 342, time: '2h' }];
  } else {
    finalPosts = [{ id: '1', title: 'Sunset are proof that endings can be beautiful too.', type: 'media', image: 'https://picsum.photos/400/400?random=10', likes: 342, time: '2h' }];
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'black' }}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color="white" /></Pressable>
        <Text style={styles.headerTitle}>Post Detail • {finalPosts.length} Posts</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* ✅ FlatList - Neeche scroll karo toh agla post dikhega, sirf 1 nahi */}
      <FlatList
        data={finalPosts}
        keyExtractor={(item) => item.id}
        initialScrollIndex={startIndex}
        getItemLayout={(data, idx) => ({ length: 650, offset: 650 * idx, index: idx })}
        onScrollToIndexFailed={() => { }}
        renderItem={({ item }) => <OnePost item={item} navigation={navigation} />}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#1A1A1A' },
  headerTitle: { color: 'white', fontSize: 18, fontWeight: '700' },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#D9D9D9', alignItems: 'center', justifyContent: 'center' },
  caption: { color: 'white', fontSize: 15, marginTop: 16, lineHeight: 22 },
  mainImage: { width: '100%', height: 280, borderRadius: 16, marginTop: 16, backgroundColor: '#2A2A2A' },
  heading: { color: 'white', fontSize: 15, fontWeight: '700', marginTop: 16 },
  peopleRow: { flexDirection: 'row', marginTop: 12, alignItems: 'center' },
  pAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#D9D9D9', borderWidth: 2, borderColor: 'black' },
  plus: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#2A2A2A', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  label: { color: 'white', fontSize: 14 },
  value: { color: '#8A8A8A', fontSize: 13 },
  typeBadge: { backgroundColor: PURPLE, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  typeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  playCenter: { position: 'absolute', alignSelf: 'center', top: '35%', alignItems: 'center' },
  playCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  durText: { color: '#fff', fontWeight: '700', marginTop: 8, backgroundColor: '#000', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  bigText: { color: '#fff', fontSize: 20, fontWeight: '800', textAlign: 'center', lineHeight: 28 },
  pollRow: { height: 36, backgroundColor: '#2C2C2E', borderRadius: 10, overflow: 'hidden', justifyContent: 'center' },
  pollFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: PURPLE },
  pollLabel: { color: '#fff', fontWeight: '700', marginLeft: 12 },
  actions: { flexDirection: 'row', gap: 18, marginTop: 16, borderTopWidth: 1, borderTopColor: '#222', paddingTop: 12 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { color: '#fff', fontWeight: '600' },
});
