import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getSavedPosts, unsavePost, subscribeSaved } from '../../SavedStore';
import { getCommentCount, subscribeComments } from '../../CommentsStore';

// ✅ Activity wale real colour - Black Hole Theme
const COLORS = { bg: '#050508', purple: '#7C3AED', gray: '#9C9CA8', card: '#12121A', border: '#23232E', white: '#FFFFFF', chip: '#1A1A26' };

export default function SavedPostsScreen({ navigation, route }) {
  const [saved, setSaved] = useState(getSavedPosts());
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub1 = subscribeSaved(() => setSaved(getSavedPosts()));
    const unsub2 = subscribeComments(() => setTick(t => t + 1));
    return () => { unsub1(); unsub2(); };
  }, []);

  // ✅ Demo hata diya - Ab sirf asli save dikhega, khali hai toh khali dikhega
  const displayList = saved;

  const handleUnsave = (id) => {
    unsavePost(id);
  };

  const openPost = (item) => {
    if (item.type === 'video_post' || item.type === 'long') {
      navigation.navigate('VideoDetail', { post: item });
    } else if (item.type === 'short') {
      navigation.navigate('Shorts', { posts: [item], index: 0 });
    } else {
      // ✅ Pehle Profile pe bhej raha tha, ab PostDetail pe nahi, seedha VideoDetail / Home wale post pe
      navigation.navigate('VideoDetail', { post: item });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={()=>navigation.goBack()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </Pressable>
        <Text style={styles.headerTitle}>Saved Posts</Text>
        <Ionicons name="bookmark" size={22} color={COLORS.purple} />
      </View>

      <FlatList
        data={displayList}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={{padding: 12, paddingBottom: 20}}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="bookmark-outline" size={60} color="#23232E" />
            <Text style={styles.emptyText}>No saved posts yet</Text>
            <Text style={styles.emptySub}>Save posts to view them here</Text>
          </View>
        }
        renderItem={({item})=>(
          <Pressable style={styles.card} onPress={() => openPost(item)}>
            <View style={styles.cardHead}>
              <View style={styles.avatar}><Ionicons name="person-outline" size={18} color={COLORS.purple} /></View>
              <View style={{flex:1}}>
                <Text style={styles.name}>{item.name || item.title || 'Arjun Verma'}</Text>
                <Text style={styles.handle}>{item.handle || '@arjun.verma'} · {item.time || '2h ago'}</Text>
              </View>
              <Pressable onPress={()=>handleUnsave(item.id)} hitSlop={8}>
                <Ionicons name="bookmark" size={20} color={COLORS.purple} />
              </Pressable>
            </View>

            <Text style={styles.postText}>{item.text || item.desc || item.title}</Text>

            <View style={styles.mediaBox}>
              {(item.type === 'video_post' || item.type === 'long') && <View style={styles.playBtn}><Ionicons name="play" size={24} color="white" /></View>}
              {item.type === 'normal_post' && <Text style={{color:'#9C9CA8', fontSize:12}}>Saved Photo</Text>}
            </View>

            <View style={styles.actions}>
              <View style={styles.actionItem}><Ionicons name="heart-outline" size={22} color="white" /><Text style={styles.actionText}>{item.likes || '1.2K'}</Text></View>
              <View style={styles.actionItem}><Ionicons name="chatbubble-outline" size={20} color="white" /><Text style={styles.actionText}>{getCommentCount(item.id)}</Text></View>
              <View style={styles.actionItem}><Ionicons name="paper-plane-outline" size={20} color="white" /><Text style={styles.actionText}>96</Text></View>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1, backgroundColor: COLORS.bg},
  header:{flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:16, paddingVertical:14, borderBottomWidth:1, borderBottomColor: COLORS.border},
  headerTitle:{color:'white', fontSize:18, fontWeight:'700', flex:1, marginLeft:14},
  card:{backgroundColor: COLORS.card, borderRadius:12, padding:12, marginBottom:14, borderWidth:1, borderColor: COLORS.border},
  cardHead:{flexDirection:'row', alignItems:'center', gap:10},
  avatar:{width:32, height:32, borderRadius:16, backgroundColor:'#1A1A26', alignItems:'center', justifyContent:'center'},
  name:{color:'white', fontWeight:'bold', fontSize:13},
  handle:{color:COLORS.gray, fontSize:11},
  postText:{color:'white', fontSize:13, marginTop:8, lineHeight:18},
  mediaBox:{width:'100%', height:180, backgroundColor:'#1A1A26', borderRadius:10, marginTop:12, justifyContent:'center', alignItems:'center'},
  playBtn:{width:44, height:44, borderRadius:22, backgroundColor:'rgba(0,0,0,0.65)', alignItems:'center', justifyContent:'center'},
  actions:{flexDirection:'row', gap:24, marginTop:14},
  actionItem:{flexDirection:'row', alignItems:'center', gap:6},
  actionText:{color:'white', fontSize:13},
  empty:{alignItems:'center', marginTop:120},
  emptyText:{color:'white', fontSize:16, fontWeight:'700', marginTop:12},
  emptySub:{color:COLORS.gray, fontSize:13, marginTop:4},
});
