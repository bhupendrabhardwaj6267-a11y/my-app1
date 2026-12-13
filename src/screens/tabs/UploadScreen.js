import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, FlatList, Image, TextInput, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { addPost } from '../../PostStore';
import { useTheme } from '../../context/ThemeContext';

const FILTERS = [
  { id: 'normal', label: 'Normal', overlay: 'transparent' },
  { id: 'bright', label: 'Bright', overlay: 'rgba(255,255,255,0.12)' },
  { id: 'dark', label: 'Dark', overlay: 'rgba(0,0,0,0.25)' },
  { id: 'vintage', label: 'Vintage', overlay: 'rgba(255,180,100,0.18)' },
  { id: 'bw', label: 'B&W', overlay: 'rgba(0,0,0,0.35)' },
  { id: 'warm', label: 'Warm', overlay: 'rgba(255,120,80,0.15)' },
];

const MUSICS = [{ id: '1', name: 'Calm Vibes - Arjun', dur: '0:32' }, { id: '2', name: 'Sunset Love - Diya', dur: '0:28' }, { id: '3', name: 'Travel Beat - Kabir', dur: '0:45' }, { id: '4', name: 'No Music', dur: '' }];
const PEOPLE = [
  { name: 'Ananya Sharma', username: '@ananya_sharma', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80' },
  { name: 'Rohan Mehta', username: '@rohan_mehta', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80' },
  { name: 'Diya Patel', username: '@diya_patel', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80' },
  { name: 'Aarav', username: '@aarav_99', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&q=80' },
];
const LOCATIONS = ['Raipur, Chhattisgarh', 'Marine Drive, Mumbai', 'Manali, Himachal', 'Jaipur, Rajasthan', 'Goa Beach'];
const STEPS = ['Select', 'Edit', 'Caption', 'Preview'];

export default function UploadScreen({ navigation, route }) {
  const { C: themeC } = useTheme();
  const DS = {
    bg: themeC?.bg ?? '#050508',
    card: themeC?.card ?? '#12121A',
    card2: themeC?.card2 ?? themeC?.card ?? '#1A1A26',
    border: themeC?.border ?? '#23232E',
    purple: themeC?.purple ?? '#7C3AED',
    purple2: themeC?.purple2 ?? themeC?.lightPurple ?? '#A78BFA',
    purpleSoft: themeC?.lightPurple ?? themeC?.purpleSoft ?? '#1E1B2E',
    text: themeC?.text ?? '#FFFFFF',
    sub: themeC?.subText ?? themeC?.sub ?? '#9C9CA8',
    red: themeC?.red ?? '#FF3B30',
    green: themeC?.green ?? '#34C759',
  };

  const CATEGORIES = [
    { id: 'short', label: 'Short', icon: 'play-circle', desc: 'Vertical Video • Max 3 min', color: DS.purple },
    { id: 'long', label: 'Long', icon: 'videocam', desc: 'Horizontal Video • 200 min', color: DS.purple },
    { id: 'media', label: 'Media', icon: 'images', desc: 'Photo • 10 tak select', color: DS.purple },
    { id: 'article', label: 'Article', icon: 'document-text', desc: 'Lambi Kahani Likho', color: DS.purple },
    { id: 'text', label: 'Text', icon: 'text', desc: 'Sirf Likho', color: DS.purple },
    { id: 'poll', label: 'Poll', icon: 'bar-chart', desc: 'Vote Karwao', color: DS.purple },
  ];

  const [activeCat, setActiveCat] = useState(route?.params?.mode === 'highlight' ? 'media' : 'media');
  const [step, setStep] = useState('select');
  const [gallery, setGallery] = useState([]);
  const [selected, setSelected] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [crop, setCrop] = useState('1:1');
  const [brightness, setBrightness] = useState(50);
  const [filter, setFilter] = useState(FILTERS[0]);
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [textContent, setTextContent] = useState('');
  const [tagged, setTagged] = useState([]);
  const [location, setLocation] = useState('');
  const [music, setMusic] = useState(MUSICS[3]);
  const [audience, setAudience] = useState('Everyone');
  const [hideLike, setHideLike] = useState(false);
  const [commentOff, setCommentOff] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [showLocModal, setShowLocModal] = useState(false);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [progress, setProgress] = useState(0);

  const currentCat = CATEGORIES.find(c => c.id === activeCat) || CATEGORIES[2];
  const isText = activeCat === 'text' || activeCat === 'article';
  const isVideoCat = activeCat === 'short' || activeCat === 'long';
  const isLongCat = activeCat === 'long';

  const pickShortVideo = () => { navigation.navigate('ShortStartScreen'); };

  const pickLongVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission Required', 'Gallery kholne ke liye permission chahiye'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, allowsMultipleSelection: false, quality: 1 });
    if (result.canceled) return;
    const asset = result.assets[0];
    const videoUri = asset.uri;
    const durSec = asset.duration ? asset.duration / 1000 : 60;
    setGallery(result.assets); setSelected([videoUri]);
    navigation.navigate('LongAdjust', { videoUri: videoUri, duration: durSec, selectedSound: null, originalVol: 100, addedVol: 100, isOriginalMuted: false, isAddedMuted: false, fromUpload: true, postTo: 'Long' });
  };

  const goToLongAdjust = () => {
    if (!gallery[0]?.uri && !selected[0]) { Alert.alert('Select First', 'Long video select karo'); return; }
    const videoUri = selected[0] || gallery[0].uri;
    const durSec = gallery[0]?.duration ? gallery[0].duration / 1000 : 60;
    navigation.navigate('LongAdjust', { videoUri, duration: durSec, selectedSound: null, originalVol: 100, addedVol: 100, isOriginalMuted: false, isAddedMuted: false, fromUpload: true, postTo: 'Long' });
  };

  // FIX - Media ka Stack hataya, ab MediaPostFlow khulega
  const handleCategoryPress = (cat) => {
    if (cat.id === 'short') { navigation.navigate('ShortStartScreen'); return; }
    if (cat.id === 'long') { setActiveCat('long'); setSelected([]); setGallery([]); setStep('select'); setTimeout(() => pickLongVideo(), 100); return; }
    if (cat.id === 'media') { navigation.navigate('MediaPostFlow'); return; }
    if (cat.id === 'article') { try { navigation.navigate('ArticleFlow'); } catch (e) { Alert.alert('Navigation Error', 'App.js me ArticleFlow add karo'); } return; }
    if (cat.id === 'text') { try { navigation.navigate('TextFlow'); } catch (e) { Alert.alert('Navigation Error', 'App.js me TextFlow add karo'); } return; }
    if (cat.id === 'poll') { try { navigation.navigate('PollFlow'); } catch (e) { Alert.alert('Navigation Error', 'App.js me PollFlow add karo'); } return; }
    setActiveCat(cat.id); setSelected([]); setGallery([]); setStep('select');
  };

  const getStepIndex = () => { if (step === 'select') return 0; if (step === 'edit' || step === 'filter') return 1; if (step === 'caption') return 2; return 3; };

  const pickMedia = async (isVideo = false) => {
    // FIX - Media ab yaha se nahi, MediaPostFlow se hoga
    navigation.navigate('MediaPostFlow');
    return;
  };

  const toggleSelect = (uri) => { setSelected(prev => prev.includes(uri) ? prev.filter(u => u !== uri) : [...prev, uri].slice(0, 10)); };

  const handleNextFromSelect = () => {
    if (isLongCat) { goToLongAdjust(); return; }
    if (isText) { if (!textContent.trim()) { Alert.alert('Write Something', 'Khali post nahi jayega'); return; } setStep('caption'); return; }
    if (gallery.length === 0) { Alert.alert('Select First', 'Video / Photo select karo'); return; }
    setStep('edit');
  };

  const handlePublish = () => {
    const finalText = isText ? textContent : caption;
    if (!finalText.trim() && !hashtags.trim()) { Alert.alert('Caption Required', 'Khali post nahi jayega'); return; }
    setStep('uploading'); setProgress(0); let p = 0;
    const timer = setInterval(() => { p += 10; if (p >= 100) { clearInterval(timer); setProgress(100); setTimeout(() => setStep('success'), 400); } else setProgress(p); }, 150);
  };

  const goBack = () => {
    if (step === 'select') navigation.goBack();
    else if (step === 'edit') setStep('select');
    else if (step === 'filter') setStep('edit');
    else if (step === 'caption') { if (isText) setStep('select'); else setStep('filter'); }
    else if (step === 'preview') setStep('caption');
    else if (step === 'success') setStep('preview');
  };

  const goToProfile = () => {
    const finalTitle = isText ? textContent.slice(0, 60) : (caption.slice(0, 60) || 'My new post on Nexo');
    const finalDesc = isText ? textContent : (caption || 'My new post on Nexo');
    const newPost = { id: `post_${Date.now()}`, title: finalTitle, caption: isText ? textContent : caption, desc: finalDesc, hashtags: hashtags, type: activeCat, image: selected[0] || 'https://picsum.photos/400/400?random=10', images: selected, likes: 0, liked: false, time: 'Now', h: activeCat === 'media' ? 170 : activeCat === 'long' ? 220 : 170, sub: activeCat === 'media' ? `Photo • ${selected.length || 1} pics` : activeCat === 'long' ? 'Long Video' : activeCat === 'article' ? 'Article' : 'Text Post', filter: filter.label, crop: crop, tagged, location, music: music.name, audience, video: gallery[0]?.uri, duration: gallery[0]?.duration ? (gallery[0].duration / 1000).toFixed(0) + 's' : undefined };
    try { addPost(newPost); } catch (e) { console.log('PostStore error', e); }
    try { if (navigation?.navigate) navigation.navigate('Profile', { newPost }); else Alert.alert('Published', 'Post Profile me aa jayega'); }
    catch (e) { try { navigation.goBack(); setTimeout(() => navigation.navigate('Profile', { newPost }), 300); } catch (err) { Alert.alert('Published', 'Post Profile me aa jayega'); } }
  };

  const Chip = ({ label, active, onPress }) => (
    <Pressable onPress={onPress} style={[styles.chip, { backgroundColor: active ? DS.purple : DS.card2, borderColor: active ? DS.purple : DS.border, flexDirection: 'row', alignItems: 'center', gap: 6 }]}>{active ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}<Text style={{ color: active ? '#fff' : DS.text, fontWeight: '700', fontSize: 12 }}>{label}</Text></Pressable>
  );

  const ProgressBar = () => (
    <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>{STEPS.map((s, i) => (<View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= getStepIndex() ? DS.purple : DS.card2 }} />))}</View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>{STEPS.map((s, i) => (<Text key={s} style={{ color: i === getStepIndex() ? DS.text : DS.sub, fontSize: 11, fontWeight: i === getStepIndex() ? '800' : '500' }}>{i + 1}. {s}</Text>))}</View>
    </View>
  );

  const Header = ({ title, nextLabel, onNext }) => (
    <View style={styles.header}>
      <Pressable onPress={goBack} hitSlop={12} style={styles.backBtn}><Ionicons name={step === 'select' ? 'close' : 'arrow-back'} size={24} color={DS.text} /></Pressable>
      <Text style={[styles.headerTitle, { color: DS.text }]}>{title}</Text>
      {onNext ? <Pressable onPress={onNext} style={[styles.nextBtn, { backgroundColor: DS.purple, flexDirection: 'row', alignItems: 'center', gap: 6 }]}><Text style={styles.nextText}>{nextLabel || 'Next'}</Text><Ionicons name="arrow-forward" size={14} color="#fff" /></Pressable> : <View style={styles.backBtn} />}
    </View>
  );

  if (step === 'success') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg, alignItems: 'center', justifyContent: 'center', padding: 20 }]}>
        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, width: '100%', alignItems: 'center', paddingVertical: 32 }]}>
          <View style={[styles.bigIconCircle, { backgroundColor: DS.purpleSoft }]}><Ionicons name="checkmark-circle" size={56} color={DS.green} /></View>
          <Text style={[styles.bigTitle, { color: DS.text }]}>Post Published</Text>
          <Text style={[styles.bigSub, { color: DS.sub }]}>Tera {currentCat.label} post ab sabko dikhega.{'\n'}Profile me check kar.</Text>
          {selected[0] ? <Image source={{ uri: selected[0] }} style={{ width: 120, height: 120, borderRadius: 16, marginTop: 16 }} /> : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            <View style={[styles.miniPill, { backgroundColor: DS.purpleSoft }]}><Text style={{ color: DS.text, fontSize: 12, fontWeight: '700' }}>{currentCat.label} • {filter.label}</Text></View>
            <View style={[styles.miniPill, { backgroundColor: DS.purpleSoft }]}><Text style={{ color: DS.text, fontSize: 12, fontWeight: '700' }}>{audience}</Text></View>
          </View>
        </View>
        <Pressable onPress={goToProfile} style={[styles.bigBtn, { backgroundColor: DS.purple, width: '100%', marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>View in Profile</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
        <Pressable onPress={() => { setStep('select'); setGallery([]); setSelected([]); setCaption(''); setTextContent(''); }} style={[styles.bigBtn, { backgroundColor: DS.card2, width: '100%', marginTop: 10, flexDirection: 'row', gap: 8 }]}><Ionicons name="add-circle-outline" size={18} color={DS.text} /><Text style={[styles.bigBtnText, { color: DS.text }]}>Create Another Post</Text></Pressable>
      </SafeAreaView>
    );
  }

  if (step === 'uploading') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg, alignItems: 'center', justifyContent: 'center', padding: 20 }]}>
        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, width: '100%', alignItems: 'center', paddingVertical: 32 }]}>
          {selected[0] ? <Image source={{ uri: selected[0] }} style={{ width: 120, height: 120, borderRadius: 16 }} /> : <View style={[styles.bigIconCircle, { backgroundColor: DS.purpleSoft }]}><Ionicons name={currentCat.icon} size={48} color={DS.purple} /></View>}
          <Text style={[styles.bigTitle, { color: DS.text }]}>Uploading... {progress}%</Text>
          <View style={{ width: '100%', height: 8, backgroundColor: DS.card2, borderRadius: 4, marginTop: 16, overflow: 'hidden' }}><View style={{ width: `${progress}%`, height: '100%', backgroundColor: DS.purple }} /></View>
          <Text style={{ color: DS.sub, fontSize: 13, marginTop: 10 }}>Tera {currentCat.label} post upload ho raha hai...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (step === 'preview') {
    const previewText = isText ? textContent : caption;
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Preview" nextLabel="Publish" onNext={handlePublish} />
        <ProgressBar />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 8 }}><Ionicons name="eye-outline" size={14} color={DS.sub} /><Text style={{ color: DS.sub, fontSize: 12 }}>Aise dikhega Profile + Home me</Text></View>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.avatar, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontWeight: '800' }}>A</Text></View>
              <View style={{ flex: 1 }}><Text style={{ color: DS.text, fontWeight: '800' }}>Arjun Verma</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{location || 'Raipur, Chhattisgarh'} • {audience}</Text></View>
              <View style={[styles.typeBadge, { backgroundColor: currentCat.color, flexDirection: 'row', alignItems: 'center', gap: 4 }]}><Ionicons name={currentCat.icon} size={12} color="#fff" /><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{currentCat.label.toUpperCase()}</Text></View>
            </View>
            <Text style={{ color: DS.text, fontSize: 15, marginTop: 12, lineHeight: 22 }}>{previewText || 'Sunset are proof that endings can be beautiful too.'}</Text>
            {hashtags ? <Text style={{ color: DS.purple, fontSize: 14, marginTop: 6 }}>{hashtags}</Text> : null}
            {selected[0] ? <View style={{ position: 'relative', marginTop: 12 }}><Image source={{ uri: selected[0] }} style={{ width: '100%', height: 340, borderRadius: 16, backgroundColor: DS.card2 }} resizeMode="cover" /><View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: filter.overlay, borderRadius: 16 }} /><View style={{ position: 'absolute', bottom: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="musical-notes" size={13} color="#fff" /><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{music.name} • {filter.label} • {crop}</Text></View></View> : null}
            <View style={{ flexDirection: 'row', gap: 18, marginTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="heart-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>{hideLike ? 'Likes Hidden' : '0'}</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="chatbubble-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>{commentOff ? 'Off' : '0'}</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="share-outline" size={18} color={DS.text} /><Text style={{ color: DS.text }}>Share</Text></View>
              <Ionicons name="bookmark-outline" size={18} color={DS.text} style={{ marginLeft: 'auto' }} />
            </View>
            {tagged.length > 0 ? <Text style={{ color: DS.sub, fontSize: 12, marginTop: 10 }}>Tagged: {tagged.join(', ')}</Text> : null}
          </View>
          <Pressable onPress={handlePublish} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>Publish Now</Text><Ionicons name="rocket-outline" size={18} color="#fff" /></Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (step === 'caption') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Caption" nextLabel="Preview" onNext={() => setStep('preview')} />
        <ProgressBar />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {selected[0] ? <Image source={{ uri: selected[0] }} style={{ width: 56, height: 56, borderRadius: 10 }} /> : <View style={[styles.iconBox, { backgroundColor: currentCat.color }]}><Ionicons name={currentCat.icon} size={22} color="#fff" /></View>}
              <View style={{ flex: 1 }}>
                {isText ? <Text style={{ color: DS.text, fontWeight: '700' }}>{textContent.slice(0, 60)}</Text> : <TextInput placeholder="Write a caption... Sunset are proof..." placeholderTextColor={DS.sub} style={[styles.captionInput, { color: DS.text }]} multiline value={caption} onChangeText={setCaption} />}
                <Text style={{ color: DS.sub, fontSize: 12, marginTop: 4 }}>{currentCat.label} • {selected.length > 0 ? `${selected.length} photo` : '1 post'}</Text>
              </View>
            </View>
            {!isText ? <TextInput placeholder="#hashtag - #travel #sunset" placeholderTextColor={DS.sub} style={[styles.input, { backgroundColor: DS.card2, borderColor: DS.border, color: DS.text, marginTop: 12 }]} value={hashtags} onChangeText={setHashtags} /> : null}
          </View>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
            <Pressable onPress={() => setShowTagModal(true)} style={styles.rowBtn}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Ionicons name="person-add-outline" size={20} color={DS.purple} /><Text style={{ color: DS.text, fontWeight: '600' }}>Tag People</Text></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: DS.sub }}>{tagged.length > 0 ? `${tagged.length} tagged` : 'Add'}</Text><Ionicons name="chevron-forward" size={16} color={DS.sub} /></View></Pressable>
            <View style={[styles.divider, { backgroundColor: DS.border }]} />
            <Pressable onPress={() => setShowLocModal(true)} style={styles.rowBtn}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Ionicons name="location-outline" size={20} color={DS.purple} /><Text style={{ color: DS.text, fontWeight: '600' }}>Add Location</Text></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: DS.sub }}>{location || 'Add'}</Text><Ionicons name="chevron-forward" size={16} color={DS.sub} /></View></Pressable>
            <View style={[styles.divider, { backgroundColor: DS.border }]} />
            <Pressable onPress={() => setShowMusicModal(true)} style={styles.rowBtn}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Ionicons name="musical-notes-outline" size={20} color={DS.purple} /><Text style={{ color: DS.text, fontWeight: '600' }}>Add Music</Text></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: DS.sub }}>{music.name}</Text><Ionicons name="chevron-forward" size={16} color={DS.sub} /></View></Pressable>
          </View>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}><Ionicons name="eye-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { color: DS.text, marginBottom: 0 }]}>Who Can See?</Text></View>
            <View style={{ flexDirection: 'row', gap: 8 }}>{['Everyone', 'Followers', 'Only Me'].map(a => <Chip key={a} label={a} active={audience === a} onPress={() => setAudience(a)} />)}</View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Chip label="Hide Likes" active={hideLike} onPress={() => setHideLike(!hideLike)} />
              <Chip label="Comments Off" active={commentOff} onPress={() => setCommentOff(!commentOff)} />
            </View>
          </View>
        </ScrollView>
        <Modal visible={showTagModal} transparent animationType="slide"><View style={styles.modalBg}><View style={[styles.modalCard, { backgroundColor: DS.card }]}><Text style={[styles.sectionTitle, { color: DS.text }]}>Tag People</Text>{PEOPLE.map(p => { const isT = tagged.includes(p.username); return <Pressable key={p.username} onPress={() => setTagged(prev => isT ? prev.filter(x => x !== p.username) : [...prev, p.username])} style={styles.peopleRow}><Image source={{ uri: p.avatar }} style={{ width: 40, height: 40, borderRadius: 20 }} /><View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: DS.text, fontWeight: '700' }}>{p.name}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{p.username}</Text></View>{isT ? <Ionicons name="checkmark-circle" size={24} color={DS.purple} /> : <Ionicons name="ellipse-outline" size={24} color={DS.sub} />}</Pressable>; })}<Pressable onPress={() => setShowTagModal(false)} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 12 }]}><Text style={styles.bigBtnText}>Done ({tagged.length})</Text></Pressable></View></View></Modal>
        <Modal visible={showLocModal} transparent animationType="slide"><View style={styles.modalBg}><View style={[styles.modalCard, { backgroundColor: DS.card }]}><Text style={[styles.sectionTitle, { color: DS.text }]}>Add Location</Text>{LOCATIONS.map(l => <Pressable key={l} onPress={() => { setLocation(l); setShowLocModal(false); }} style={styles.peopleRow}><Ionicons name="location" size={20} color={DS.purple} /><Text style={{ color: DS.text, fontWeight: '600', marginLeft: 10 }}>{l}</Text></Pressable>)}<Pressable onPress={() => setShowLocModal(false)} style={[styles.bigBtn, { backgroundColor: DS.card2, marginTop: 12 }]}><Text style={[styles.bigBtnText, { color: DS.text }]}>Cancel</Text></Pressable></View></View></Modal>
        <Modal visible={showMusicModal} transparent animationType="slide"><View style={styles.modalBg}><View style={[styles.modalCard, { backgroundColor: DS.card }]}><Text style={[styles.sectionTitle, { color: DS.text }]}>Add Music</Text>{MUSICS.map(m => <Pressable key={m.id} onPress={() => { setMusic(m); setShowMusicModal(false); }} style={styles.peopleRow}><Ionicons name="musical-notes" size={20} color={DS.purple} /><View style={{ flex: 1, marginLeft: 10 }}><Text style={{ color: DS.text, fontWeight: '600' }}>{m.name}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{m.dur}</Text></View>{music.id === m.id ? <Ionicons name="checkmark-circle" size={24} color={DS.purple} /> : null}</Pressable>)}</View></View></Modal>
      </SafeAreaView>
    );
  }

  if (step === 'edit' || step === 'filter') {
    const curImg = selected[currentIdx];
    const aspect = crop === '1:1' ? 1 : crop === '4:5' ? 0.8 : 16 / 9;
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title={step === 'edit' ? 'Adjust Photo' : 'Choose Filter'} nextLabel={step === 'edit' ? 'Filter' : 'Caption'} onNext={() => setStep(step === 'edit' ? 'filter' : 'caption')} />
        <ProgressBar />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, alignItems: 'center' }]}>
            <View style={{ position: 'relative', width: '100%' }}>
              <Image source={{ uri: curImg }} style={{ width: '100%', aspectRatio: step === 'filter' ? undefined : aspect, height: step === 'filter' ? 340 : undefined, borderRadius: 12, backgroundColor: DS.card2, opacity: 0.5 + brightness / 100 }} resizeMode="cover" />
              <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: filter.overlay, borderRadius: 12 }} />
              <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{filter.label} • {crop}</Text></View>
            </View>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8 }}>{currentIdx + 1} / {selected.length} • Brightness {brightness}%</Text>
          </View>
          {step === 'edit' ? (
            <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}><Ionicons name="crop-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { color: DS.text, marginBottom: 0 }]}>Crop Ratio</Text></View>
              <View style={{ flexDirection: 'row', gap: 8 }}>{['1:1', '4:5', '16:9'].map(c => <Chip key={c} label={c} active={crop === c} onPress={() => setCrop(c)} />)}</View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, marginBottom: 10 }}><Ionicons name="sunny-outline" size={18} color={DS.purple} /><Text style={[styles.sectionTitle, { color: DS.text, marginBottom: 0 }]}>Brightness</Text></View>
              <View style={{ flexDirection: 'row', gap: 8 }}>{[20, 50, 80].map(b => <Chip key={b} label={`${b}%`} active={brightness === b} onPress={() => setBrightness(b)} />)}</View>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginTop: 12 }}>
              {FILTERS.map(f => (
                <Pressable key={f.id} onPress={() => setFilter(f)} style={{ alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 72, height: 72, borderRadius: 36, overflow: 'hidden', borderWidth: filter.id === f.id ? 3 : 1, borderColor: filter.id === f.id ? DS.purple : DS.border }}>
                    <Image source={{ uri: selected[0] }} style={{ width: '100%', height: '100%' }} /><View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: f.overlay }} />
                  </View>
                  <Text style={{ color: filter.id === f.id ? DS.text : DS.sub, fontSize: 12, fontWeight: '700' }}>{f.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          {selected.length > 1 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 12 }}>{selected.map((u, i) => <Pressable key={u} onPress={() => setCurrentIdx(i)} style={{ borderWidth: currentIdx === i ? 2 : 0, borderColor: DS.purple, borderRadius: 10, overflow: 'hidden' }}><Image source={{ uri: u }} style={{ width: 60, height: 60 }} /></Pressable>)}</ScrollView> : null}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <Header title="New Post" nextLabel={selected.length > 0 || isText ? 'Next' : null} onNext={selected.length > 0 || isText ? handleNextFromSelect : null} />
      <ProgressBar />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 12 }}>
        {CATEGORIES.map(cat => { const active = activeCat === cat.id; return (<Pressable key={cat.id} onPress={() => handleCategoryPress(cat)} style={[styles.catChip, { backgroundColor: active ? cat.color : DS.card, borderColor: active ? cat.color : DS.border, shadowColor: active ? cat.color : 'transparent', shadowOpacity: active ? 0.5 : 0, shadowRadius: 8, elevation: active ? 6 : 0 }]}><Ionicons name={cat.icon} size={16} color={active ? '#fff' : DS.sub} /><Text style={[styles.catText, { color: active ? '#fff' : DS.sub }]}>{cat.label}</Text></Pressable>); })}
      </ScrollView>
      <View style={[styles.infoCard, { backgroundColor: DS.card, borderColor: DS.border }]}>
        <View style={[styles.iconBox, { backgroundColor: currentCat.color }]}><Ionicons name={currentCat.icon} size={22} color="#fff" /></View>
        <View style={{ flex: 1, marginLeft: 12 }}><Text style={{ color: DS.text, fontWeight: '800', fontSize: 16 }}>{currentCat.label} Post</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{currentCat.desc}</Text></View>
        <View style={[styles.stepBadge, { backgroundColor: DS.purpleSoft }]}><Text style={{ color: DS.purple2, fontSize: 11, fontWeight: '800' }}>STEP 1</Text></View>
      </View>
      {isText ? (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}><Ionicons name={activeCat === 'article' ? 'document-text-outline' : 'chatbox-ellipses-outline'} size={20} color={DS.purple} /><Text style={[styles.sectionTitle, { color: DS.text, marginBottom: 0 }]}>{activeCat === 'article' ? 'Write Article' : 'Kya Soch Rahe Ho?'}</Text></View>
            <TextInput placeholder={activeCat === 'article' ? 'Apni kahani likho...' : 'Kya soch rahe ho?...'} placeholderTextColor={DS.sub} style={[styles.input, { backgroundColor: DS.card2, borderColor: DS.border, color: DS.text, height: 160, textAlignVertical: 'top' }]} multiline value={textContent} onChangeText={setTextContent} />
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8, textAlign: 'right' }}>{textContent.length} characters</Text>
          </View>
          <Pressable onPress={handleNextFromSelect} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>Next - Continue</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
        </ScrollView>
      ) : isVideoCat ? (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, alignItems: 'center', paddingVertical: 28 }]}>
            <View style={[styles.bigIconCircle, { backgroundColor: DS.purpleSoft }]}><Ionicons name={activeCat === 'short' ? 'phone-portrait-outline' : 'videocam-outline'} size={40} color={DS.purple} /></View>
            <Text style={[styles.bigTitle, { color: DS.text }]}>{activeCat === 'short' ? 'Select Short Video' : 'Select Long Video'}</Text>
            <Text style={[styles.bigSub, { color: DS.sub }]}>{activeCat === 'short' ? 'Vertical - Max 3 min trim' : 'Horizontal - Up to 200 min'}</Text>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 10, textAlign: 'center' }}>{activeCat === 'short' ? 'Short Camera khulega - Camera + Filter + Gallery' : 'Gallery se video select karo - Phir Trim / Speed / Volume wala page khulega'}</Text>
            <Pressable onPress={() => { if (activeCat === 'short') { pickShortVideo(); } else { pickLongVideo(); } }} style={[styles.bigBtn, { backgroundColor: DS.purple, width: '100%', marginTop: 20 }]}><Text style={styles.bigBtnText}>{activeCat === 'short' ? 'Open Short Camera 🔥' : 'Select Long Video → Adjust 🎬'}</Text></Pressable>
          </View>
          {gallery.length > 0 && isLongCat ? (
            <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
              <Text style={{ color: DS.text, fontWeight: '700' }}>Selected: {gallery[0].duration ? (gallery[0].duration / 1000).toFixed(1) + 's ka video' : 'Video selected'}</Text>
              <Pressable onPress={goToLongAdjust} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 12, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>Next - Adjust Video →</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
            </View>
          ) : null}
          {gallery.length > 0 && !isLongCat ? <Pressable onPress={handleNextFromSelect} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16, flexDirection: 'row', gap: 8 }]}><Text style={styles.bigBtnText}>Next - Edit Video</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable> : null}
        </ScrollView>
      ) : (
        // FIX - Media ka purana Gallery yaha se hata diya, ab MediaPostFlow khulega
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, alignItems: 'center', paddingVertical: 28 }]}>
            <View style={[styles.bigIconCircle, { backgroundColor: DS.purpleSoft }]}><Ionicons name="images-outline" size={40} color={DS.purple} /></View>
            <Text style={[styles.bigTitle, { color: DS.text }]}>Media Post</Text>
            <Text style={[styles.bigSub, { color: DS.sub }]}>Photo • 10 tak select • Backend pe jayega • Login wala naam aayega</Text>
            <Pressable onPress={() => navigation.navigate('MediaPostFlow')} style={[styles.bigBtn, { backgroundColor: DS.purple, width: '100%', marginTop: 20 }]}><Text style={styles.bigBtnText}>Open Media Post Flow →</Text></Pressable>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1, textAlign: 'center' },
  nextBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  nextText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1 },
  catText: { fontSize: 12, fontWeight: '700' },
  infoCard: { marginHorizontal: 16, borderRadius: 16, padding: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 12 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  captionInput: { fontSize: 15, minHeight: 50, textAlignVertical: 'top' },
  bigBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  bigIconCircle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 18, fontWeight: '800', marginTop: 14, textAlign: 'center' },
  bigSub: { fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 18, paddingHorizontal: 12 },
  container: { flex: 1, marginHorizontal: 16, marginBottom: 16, borderRadius: 16, overflow: 'hidden', borderWidth: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  recents: { fontSize: 14, fontWeight: '700' },
  tab: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20 },
  tabText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  gridBox: { flex: 1, aspectRatio: 1, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  gridImg: { width: '100%', height: '100%' },
  selectedBadge: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  selectedNum: { color: '#fff', fontSize: 11, fontWeight: '800' },
  unselectedDot: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#fff', backgroundColor: 'rgba(0,0,0,0.4)' },
  footer: { paddingVertical: 12, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerText: { fontSize: 11 },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 4 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  rowBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  divider: { height: 0.5 },
  peopleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 30, maxHeight: '70%' },
  miniPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  pollPreview: { padding: 12, borderRadius: 12 },
  audioPreview: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginTop: 12 },
});