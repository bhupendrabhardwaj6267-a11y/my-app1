import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, ScrollView, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
const { width } = Dimensions.get('window');

export default function PostPreviewScreen({ route, navigation }) {
  const { videoUri, caption, hashtags, location, audience, user } = route.params || {};
  const [ratio, setRatio] = useState(1); // height / width
  const isVideo = videoUri?.endsWith('.mp4') || videoUri?.includes('video') || !videoUri?.match(/\.(jpg|jpeg|png|webp)$/);

  const finalCaption = caption + (hashtags?.length ? ' ' + hashtags.map(h=>h.name).join(' ') : '');
  const displayName = user?.name || 'Nexo.user';

  const onMediaLoad = (e) => {
    const { width: w, height: h } = e.source ? e.source : e;
    if (w && h) {
      // Aspect ratio nikal lo
      const r = h / w;
      // Limit rakho - bahut lambi video ko 1.7 tak hi rakho (Reels jaisa)
      setRatio(Math.min(Math.max(r, 0.8), 1.8));
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header - Screenshot jaisa */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color="white" />
        </Pressable>
        <Text style={styles.headerTitle}>Preview</Text>
        <Pressable style={styles.postBtn} onPress={() => { alert('Posted Successfully!'); navigation.popToTop(); }}>
          <Text style={styles.postBtnText}>Post</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Post Card - Screenshot wala dark card */}
        <View style={styles.card}>
          {/* User Row */}
          <View style={styles.userRow}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={22} color="#888" />
            </View>
            <Text style={styles.userName}>{displayName}</Text>
            <Ionicons name="ellipsis-horizontal" size={18} color="white" style={{ marginLeft: 'auto' }} />
          </View>

          {/* MEDIA - Auto size change yahan hota hai */}
          <View style={[styles.mediaBox, { aspectRatio: 1/ratio }]}>
            {isVideo ? (
              <Video
                source={{ uri: videoUri }}
                style={styles.media}
                resizeMode="cover"
                shouldPlay
                isLooping
                isMuted={false}
                onLoad={onMediaLoad}
              />
            ) : (
              <Image source={{ uri: videoUri }} style={styles.media} resizeMode="cover" onLoad={onMediaLoad} />
            )}
            
            {/* Location tag upar */}
            {location && (
              <View style={styles.locBadge}>
                <Ionicons name="location" size={12} color="white" />
                <Text style={styles.locText}>{location.name}</Text>
              </View>
            )}
          </View>

          {/* Action Row */}
          <View style={styles.actionRow}>
            <Ionicons name="heart-outline" size={26} color="white" />
            <Ionicons name="chatbubble-outline" size={24} color="white" />
            <Ionicons name="paper-plane-outline" size={24} color="white" />
            <View style={{ flex: 1 }} />
            <Ionicons name="bookmark-outline" size={24} color="white" />
          </View>

          {/* Caption */}
          <View style={styles.captionArea}>
            <Text style={styles.captionText}>
              <Text style={styles.userBold}>{displayName} </Text>
              {finalCaption || 'Sunset feels'}
            </Text>
            <Pressable><Text style={styles.viewComment}>View all comments</Text></Pressable>
            <Text style={styles.time}>Just now • {audience || 'Public'}</Text>
          </View>
        </View>

        <Text style={styles.hint}>This is how your post will look in feed. Size auto-adjusted for video/photo.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#000', borderBottomWidth: 0.5, borderBottomColor: '#222' },
  backBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#1E1E22', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#333' },
  headerTitle: { color: 'white', fontSize: 16, fontWeight: '600' },
  postBtn: { backgroundColor: '#A855F7', paddingHorizontal: 18, paddingVertical: 6, borderRadius: 8 },
  postBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
  scroll: { padding: 12, paddingBottom: 40 },
  card: { backgroundColor: '#1A1A1A', borderRadius: 12, borderWidth: 1, borderColor: '#2A2A2E', overflow: 'hidden' },
  userRow: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#2A2A2E', alignItems: 'center', justifyContent: 'center' },
  userName: { color: 'white', fontWeight: '600', fontSize: 14 },
  mediaBox: { width: '100%', backgroundColor: '#000', position: 'relative', minHeight: 300 },
  media: { width: '100%', height: '100%' },
  locBadge: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  locText: { color: 'white', fontSize: 11, fontWeight: '600' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 12 },
  captionArea: { paddingHorizontal: 12, paddingBottom: 12, gap: 6 },
  captionText: { color: '#DDD', fontSize: 13, lineHeight: 18 },
  userBold: { color: 'white', fontWeight: '700' },
  viewComment: { color: '#888', fontSize: 13, marginTop: 2 },
  time: { color: '#666', fontSize: 11, marginTop: 2 },
  hint: { color: '#555', fontSize: 12, textAlign: 'center', marginTop: 16 },
});
