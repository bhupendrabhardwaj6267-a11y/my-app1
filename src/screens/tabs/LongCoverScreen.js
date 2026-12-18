import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, TextInput, Switch, Image, Modal, Dimensions, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import * as VideoThumbnails from 'expo-video-thumbnails';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

const getDarkFromBg = (bg) => {
  if (!bg || typeof bg !== 'string') return false;
  const hex = bg.replace('#', '');
  if (hex.length < 6) return false;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
};

export default function LongCoverScreen({ route, navigation }) {
  const params = route.params || {};
  const videoUri = params.videoUri || params.video || '';
  const startTime = params.startTime ?? 0;
  const durationFromParams = params.duration ?? params.durationSec ?? params.totalDuration ?? params.endTime ?? 0;
  const chapters = Array.isArray(params.chapters) ? params.chapters : [];
  const speed = params.speed || 1;

  const theme = useTheme() || {};
  const themeC = theme?.C || {};
  const dark =
    theme?.isDark ??
    theme?.darkMode ??
    theme?.dark ??
    themeC?.isDark ??
    (theme?.mode === 'dark' || theme?.theme === 'dark' ? true :
     theme?.mode === 'light' || theme?.theme === 'light' ? false :
     getDarkFromBg(themeC?.bg));

  const DS = {
    bg: dark ? '#000000' : '#FFFFFF',
    card: dark ? '#1A1A1A' : '#F2F2F7',
    card2: dark ? '#1E1E1E' : '#FFFFFF',
    border: dark ? '#2A2A2A' : '#E0E0E8',
    purple: themeC?.purple ?? '#7C3AED',
    purpleLight: themeC?.purple2 ?? themeC?.lightPurple ?? themeC?.purple ?? '#A855F7',
    purpleSoft: dark ? '#1E1B2E' : '#EDE9FE',
    text: dark ? '#FFFFFF' : '#111111',
    sub: dark ? '#888888' : '#666666',
    sub2: dark ? '#666666' : '#999999',
    inputBg: dark ? '#1A1A1A' : '#F1F1F5',
    inputBorder: dark ? '#2A2A2A' : '#E2E2EA',
    modalBg: dark ? '#1E1E1E' : '#FFFFFF',
    optionBg: dark ? '#2A2A2A' : '#F1F1F5',
    iconBg: dark ? '#1E1E1E' : '#F1F1F5',
    thumbBg: dark ? '#2A2A2A' : '#EDEDF2',
    infoBg: dark ? '#0A0A14' : '#F2F2F7',
    rowBorder: dark ? '#222222' : '#EDEDF2',
    switchOff: dark ? '#3A3A3C' : '#E5E5EA',
    switchOn: themeC?.purple ?? '#7C3AED',
    switchThumb: '#FFFFFF',
  };

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [selectedCover, setSelectedCover] = useState(0);
  const [coverThumbs, setCoverThumbs] = useState([]);
  const [customCover, setCustomCover] = useState(null);
  const [showCoverPreview, setShowCoverPreview] = useState(false);
  const [isMonetized, setIsMonetized] = useState(true);
  const [isScheduled, setIsScheduled] = useState(false);
  const [audience, setAudience] = useState('everyone');
  const [category, setCategory] = useState('Entertainment');
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showThumbnailModal, setShowThumbnailModal] = useState(false);
  const [visibility, setVisibility] = useState('public');
  const [showVisibilityModal, setShowVisibilityModal] = useState(false);
  const [commentSetting, setCommentSetting] = useState('all');
  const [showCommentsModal, setShowCommentsModal] = useState(false);

  const player = useVideoPlayer(videoUri ? { uri: videoUri } : null, (p) => {
    p.loop = false;
    p.muted = false;
  });

  const playerRef = useRef(null);
  playerRef.current = player;

  const [realDuration, setRealDuration] = useState(Number(durationFromParams) || 0);
  const duration = realDuration;
  const endTime = realDuration > 0 ? realDuration : (Number(params.endTime) || Number(durationFromParams) || 0);

  const getDurationFromPlayer = () => {
    return new Promise((resolve) => {
      const p = playerRef.current;
      if (p?.duration && p.duration > 0) return resolve(Math.floor(p.duration));
      let tries = 0;
      const t = setInterval(() => {
        tries++;
        const cur = playerRef.current;
        if (cur?.duration && cur.duration > 0) {
          clearInterval(t);
          console.log('✅ COVER - PLAYER DURATION:', Math.floor(cur.duration));
          resolve(Math.floor(cur.duration));
        } else if (tries >= 10) {
          clearInterval(t);
          resolve(0);
        }
      }, 500);
    });
  };

  useEffect(() => {
    let alive = true;
    const loadDur = async () => {
      if (Number(durationFromParams) > 0) return;
      const d = await getDurationFromPlayer();
      if (alive && d > 0) setRealDuration(d);
    };
    loadDur();
    return () => { alive = false; };
  }, [videoUri]);

  useEffect(() => {
    if (!player) return;
    try {
      const sub = player.addListener('statusChange', (s) => {
        if (s?.status === 'readyToPlay' && player.duration > 0) {
          setRealDuration((prev) => prev > 0 ? prev : Math.floor(player.duration));
        }
      });
      return () => { try { sub?.remove?.(); } catch {} };
    } catch {}
  }, [player]);

  const categories = ['Entertainment', 'Education', 'Tech', 'Gaming', 'Vlog', 'Music', 'News', 'Comedy'];
  const visibilityOptions = [
    { id: 'public', label: 'Public', sub: 'Anyone can watch', icon: 'globe-outline' },
    { id: 'unlisted', label: 'Unlisted', sub: 'Sirf link wale dekh payenge', icon: 'link-outline' },
    { id: 'private', label: 'Private', sub: 'Sirf tu dekh payega', icon: 'lock-closed-outline' },
  ];
  const commentOptions = [
    { id: 'all', label: 'Allow all comments', sub: 'Sab comment kar sakte hain', icon: 'chatbox-outline' },
    { id: 'review', label: 'Hold for review', sub: 'Pehle tu dekhega, phir dikhega', icon: 'eye-outline' },
    { id: 'off', label: 'Disable comments', sub: 'Koi comment nahi kar payega', icon: 'chatbox-ellipses-outline' },
  ];

  const getVisibilityLabel = () => {
    if (visibility === 'public') return 'Public • Anyone can watch';
    if (visibility === 'unlisted') return 'Unlisted • Link wale hi dekh payenge';
    return 'Private • Sirf tu dekh payega';
  };
  const getCommentLabel = () => {
    if (commentSetting === 'all') return 'Allow all comments';
    if (commentSetting === 'review') return 'Hold for review';
    return 'Comments off';
  };

  useEffect(() => {
    async function genCoverThumbs() {
      if (!videoUri) return;
      try {
        const effEnd = endTime > 0 ? endTime : 10;
        const times = [startTime, (startTime + effEnd) / 2, effEnd - 0.5];
        const list = [];
        for (let t of times) {
          try {
            const thumb = await VideoThumbnails.getThumbnailAsync(videoUri, { time: Math.max(0, Math.floor(t * 1000)) });
            list.push(thumb.uri);
          } catch { list.push(null); }
        }
        list.push(list[1] || list[0] || null);
        setCoverThumbs(list);
      } catch (e) { console.log('cover thumb err', e); }
    }
    genCoverThumbs();
  }, [videoUri, endTime]);

  const pickCustomThumbnail = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Permission Chahiye', 'Gallery kholne ke liye permission do'); return; }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.9,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        setCustomCover(res.assets[0].uri);
        setSelectedCover(99);
        setShowCoverPreview(true);
        try { player?.pause(); } catch {}
        Alert.alert('Thumbnail Lag Gaya ✓', 'Teri gallery wali photo ab cover ban gayi');
      }
    } catch (e) { Alert.alert('Error', 'Gallery nahi khula, dobara try karo'); }
  };

  const coverOptions = [
    { id: 0, label: 'Start Frame', time: startTime || 0 },
    { id: 1, label: 'Mid Frame', time: ((startTime||0)+(endTime||0))/2 },
    { id: 2, label: 'End Frame', time: endTime || 0 },
    { id: 3, label: 'AI Thumbnail', time: 'ai' },
    { id: 99, label: 'Custom', time: 'custom' },
  ];

  const getSelectedCoverUri = () => {
    if (selectedCover === 99) return customCover || coverThumbs[0] || videoUri || '';
    if (selectedCover === 3) return coverThumbs[3] || coverThumbs[1] || coverThumbs[0] || videoUri || '';
    return coverThumbs[selectedCover] || coverThumbs[1] || coverThumbs[0] || videoUri || '';
  };

  const handleSelectCover = (id) => {
    setSelectedCover(id);
    setShowCoverPreview(true);
    try { player?.pause(); } catch {}
  };

  const onPublish = async () => {
    if (!title.trim()) { Alert.alert('Title Required', 'Please add a title'); return; }
    let finalDuration = realDuration;
    if (!finalDuration || finalDuration === 0) {
      finalDuration = await getDurationFromPlayer();
      if (finalDuration > 0) setRealDuration(finalDuration);
    }
    if ((!finalDuration || finalDuration === 0) && player?.duration > 0) finalDuration = Math.floor(player.duration);
    if (!finalDuration || finalDuration === 0) {
      Alert.alert('Video Load Ho Raha Hai', 'Duration abhi load ho raha hai, 2 sec ruk ke phir Publish dabao');
      return;
    }
    console.log('COVER -> PUBLISH DURATION:', finalDuration);
    const finalThumb = getSelectedCoverUri();
    if (!finalThumb) { Alert.alert('Thumbnail Missing', 'Ek cover select karo - Start / Mid / Custom me se koi ek'); return; }
    navigation.navigate('LongPublishScreen', {
      ...params,
      videoUri, title, description, tags, duration: finalDuration, durationSec: finalDuration, totalDuration: finalDuration, chapters, category, isMonetized,
      selectedCover: finalThumb, coverUri: finalThumb, thumbnail: finalThumb, thumbnailUrl: finalThumb, cover: finalThumb, coverImage: finalThumb, image: finalThumb, customCover,
      speed: params.speed || 1, isBoosted: params.isBoosted || false, isCleaned: params.isCleaned || false, isSmartCut: params.isSmartCut || false,
      isCaptionOn: params.isCaptionOn || false, captionStyle: params.captionStyle || 'classic', captionText: params.captionText || '',
      selectedSound: params.selectedSound || null, originalVol: params.originalVol ?? 100, addedVol: params.addedVol ?? 60,
      isOriginalMuted: params.isOriginalMuted || false, isAddedMuted: params.isAddedMuted || false,
      startTime, endTime: finalDuration, type: 'long', postTo: 'Long',
      visibility, audience, isScheduled, commentSetting, commentsEnabled: commentSetting !== 'off',
      username: params?.username || params?.from || '',
      name: params?.name || params?.fullName || '',
      userId: params?.userId || params?.id || '',
    });
  };

  const onSaveDraft = async () => {
    let finalDuration = realDuration;
    if (!finalDuration || finalDuration === 0) finalDuration = await getDurationFromPlayer();
    if ((!finalDuration || finalDuration === 0) && player?.duration > 0) finalDuration = Math.floor(player.duration);
    const finalThumb = getSelectedCoverUri();
    navigation.navigate('LongDraftScreen', {
      ...params,
      videoUri, title: title || 'Untitled Draft', description, tags, duration: finalDuration, durationSec: finalDuration, chapters, category,
      selectedCover: finalThumb, coverUri: finalThumb, thumbnail: finalThumb, thumbnailUrl: finalThumb, cover: finalThumb, coverImage: finalThumb, image: finalThumb, customCover,
      visibility, commentSetting,
      username: params?.username || '', name: params?.name || '', userId: params?.userId || '',
    });
  };

  if (!videoUri) {
    return (
      <View style={[styles.container, { backgroundColor: DS.bg, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: DS.text, fontWeight: '700' }}>Video nahi mila</Text>
        <Text style={{ color: DS.sub, fontSize: 12, marginTop: 6 }}>Back jake dobara select karo</Text>
        <Pressable onPress={() => navigation.goBack()} style={[styles.publishBtn, { backgroundColor: DS.purple }]}><Text style={styles.publishBtnTxt}>Back</Text></Pressable>
      </View>
    );
  }

  const previewCoverUri = getSelectedCoverUri();

  return (
    // ✅ FIX - Main Scroll me neeche 40px gap - Publish / Draft Back button ke andar nahi jayenge
    <ScrollView style={[styles.container, { backgroundColor: DS.bg }]} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Pressable onPress={()=>navigation.goBack()} style={[styles.backBtn, { backgroundColor: DS.iconBg }]}><Ionicons name="arrow-back" size={22} color={DS.text} /></Pressable>
        <Text style={[styles.headerTitle, { color: DS.text }]}>Long Video • Cover</Text>
        <Pressable onPress={onPublish}><Text style={[styles.publishTxt, { color: DS.purpleLight }]}>Publish</Text></Pressable>
      </View>

      <View style={styles.videoBox}>
        {showCoverPreview && previewCoverUri ? (
          <Image source={{ uri: previewCoverUri }} style={styles.video} resizeMode="cover" />
        ) : (
          <VideoView player={player} style={styles.video} contentFit="cover" allowsFullscreen={false} />
        )}
        {showCoverPreview && previewCoverUri ? (
          <View style={styles.coverPreviewBadge}><Ionicons name="image" size={12} color="#fff" /><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}> COVER PREVIEW • FIXED ✓</Text></View>
        ) : null}
        {showCoverPreview ? (
          <Pressable style={[styles.viewVideoBtn, { backgroundColor: DS.purple }]} onPress={() => { setShowCoverPreview(false); try { player?.play(); } catch {} }}>
            <Ionicons name="play" size={14} color="#fff" /><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}> Video Dekho</Text>
          </Pressable>
        ) : null}
        <View style={styles.durationBadge}><Text style={{color:'white', fontSize:10, fontWeight:'700'}}>{Math.floor((duration||0)/60)}:{String(Math.floor((duration||0)%60)).padStart(2,'0')}</Text></View>
        <Pressable style={[styles.penBtn, { backgroundColor: '#fff' }]} onPress={pickCustomThumbnail}>
          <Ionicons name="pencil" size={18} color="#111" />
        </Pressable>
        <Pressable style={[styles.aiThumbBtn, { backgroundColor: DS.purple }]} onPress={()=>setShowThumbnailModal(true)}>
          <Ionicons name="sparkles" size={14} color="white" /><Text style={{color:'white', fontSize:11, fontWeight:'700'}}> AI Thumbnail</Text>
        </Pressable>
      </View>

      <Text style={[styles.sectionTitle, { color: DS.text }]}>Choose Cover Frame</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.coverRow}>
        {coverOptions.map((c) => {
          const isCustom = c.id === 99;
          const thumbUri = isCustom ? customCover : coverThumbs[c.id];
          return (
            <Pressable key={c.id} style={styles.coverCard} onPress={() => isCustom ? pickCustomThumbnail() : handleSelectCover(c.id)}>
              <View style={[styles.coverThumb, { backgroundColor: DS.thumbBg, borderColor: selectedCover===c.id ? DS.purpleLight : 'transparent' }]}>
                {thumbUri ? (
                  <Image source={{ uri: thumbUri }} style={styles.thumbVideo} />
                ) : (
                  <View style={[styles.thumbVideo, { backgroundColor: DS.thumbBg, justifyContent: 'center', alignItems: 'center' }]}>
                    {isCustom ? <Ionicons name="pencil" size={22} color={DS.purpleLight} /> : <Ionicons name="image-outline" size={22} color={DS.sub} />}
                  </View>
                )}
                {c.label==='AI Thumbnail' && <View style={[styles.aiBadge, { backgroundColor: DS.purple }]}><Text style={{color:'white', fontSize:8, fontWeight:'800'}}>AI</Text></View>}
                {isCustom && <View style={[styles.penBadge, { backgroundColor: '#fff' }]}><Ionicons name="pencil" size={10} color="#111" /></View>}
                {selectedCover===c.id && <View style={styles.selectedBadge}><Ionicons name="checkmark" size={12} color="white" /></View>}
              </View>
              <Text style={[styles.coverLabel, { color: DS.text }, selectedCover===c.id && {color: DS.purpleLight}]}>{c.label}</Text>
              <Text style={[styles.coverTime, { color: DS.sub }]}>{isCustom ? (customCover ? 'Gallery ✓' : 'Tap to Pick') : typeof c.time==='number'? `${c.time.toFixed(1)}s` : 'Auto'}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Pressable style={[styles.customThumbBtn, { backgroundColor: DS.card, borderColor: DS.purpleLight }]} onPress={pickCustomThumbnail}>
        <View style={[styles.penCircle, { backgroundColor: DS.purple }]}><Ionicons name="pencil" size={16} color="#fff" /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: DS.text, fontWeight: '800', fontSize: 13 }}>{customCover ? 'Custom Thumbnail Lag Gaya ✓ - Badalna hai?' : 'Custom Thumbnail Lagao'}</Text>
          <Text style={{ color: DS.sub, fontSize: 11, marginTop: 2 }}>Pen pe click karo • Gallery se apni photo chuno</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={DS.sub} />
      </Pressable>

      <Text style={[styles.sectionTitle, { color: DS.text }]}>Title <Text style={{color: DS.purpleLight}}>*</Text></Text>
      <TextInput style={[styles.input, { backgroundColor: DS.inputBg, color: DS.text, borderColor: DS.inputBorder }]} placeholder="Add a title that describes your video..." placeholderTextColor={DS.sub} value={title} onChangeText={setTitle} maxLength={100} multiline />
      <Text style={[styles.charCount, { color: DS.sub2 }]}>{title.length}/100</Text>

      <Text style={[styles.sectionTitle, { color: DS.text }]}>Description</Text>
      <TextInput style={[styles.input, { backgroundColor: DS.inputBg, color: DS.text, borderColor: DS.inputBorder, height:100, textAlignVertical:'top'}]} placeholder="Tell viewers about your video..." placeholderTextColor={DS.sub} value={description} onChangeText={setDescription} multiline maxLength={5000} />

      <Text style={[styles.sectionTitle, { color: DS.text }]}>Hashtags / Tags</Text>
      <TextInput style={[styles.input, { backgroundColor: DS.inputBg, color: DS.text, borderColor: DS.inputBorder }]} placeholder="#viral #longvideo #trending" placeholderTextColor={DS.sub} value={tags} onChangeText={setTags} />
      <View style={styles.tagRow}>
        {['#viral','#trending','#longvideo','#youtube','#india'].map(t=>(
          <Pressable key={t} style={[styles.tagChip, { backgroundColor: DS.card, borderColor: DS.purpleLight }]} onPress={()=>setTags(tags? tags+' '+t : t)}><Text style={{color: DS.purpleLight, fontSize:11, fontWeight:'600'}}>{t}</Text></Pressable>
        ))}
      </View>

      <Text style={[styles.sectionTitle, { color: DS.text }]}>Category</Text>
      <Pressable style={[styles.categoryBtn, { backgroundColor: DS.inputBg, borderColor: DS.inputBorder }]} onPress={()=>setShowCategoryModal(true)}>
        <Text style={{color: DS.text, fontWeight:'600'}}>{category}</Text>
        <Ionicons name="chevron-down" size={18} color={DS.sub} />
      </Pressable>

      {chapters && chapters.length>0 && (
        <>
          <Text style={[styles.sectionTitle, { color: DS.text }]}>Chapters ({chapters.length})</Text>
          <View style={[styles.chapterBox, { backgroundColor: DS.card, borderColor: DS.border }]}>
            {chapters.map((c,i)=><View key={i} style={[styles.chapterRow, { borderBottomColor: DS.rowBorder }]}><Text style={{color: DS.purpleLight, fontWeight:'700', fontSize:12}}>{(c.time ?? 0).toFixed(1)}s</Text><Text style={{color: DS.text, fontSize:12, marginLeft:8, flex:1}}>{c.title || `Chapter ${i+1}`}</Text></View>)}
          </View>
        </>
      )}

      <Text style={[styles.sectionTitle, { color: DS.text }]}>Advanced Settings</Text>
      <View style={[styles.settingBox, { backgroundColor: DS.card, borderColor: DS.border }]}>
        <View style={[styles.settingRow, { borderBottomColor: DS.rowBorder }]}>
          <View style={{flexDirection:'row', alignItems:'center', gap:8}}><Ionicons name="cash-outline" size={20} color={DS.purpleLight} /><View><Text style={[styles.settingTitle, { color: DS.text }]}>Monetization</Text><Text style={[styles.settingSub, { color: DS.sub }]}>Earn from this video</Text></View></View>
          <View style={{ alignItems: 'center' }}>
            <Switch value={isMonetized} onValueChange={setIsMonetized} trackColor={{ false: DS.switchOff, true: DS.switchOn }} thumbColor={DS.switchThumb} ios_backgroundColor={DS.switchOff} />
            <Text style={{ color: isMonetized ? DS.switchOn : DS.sub, fontSize: 10, fontWeight: '800', marginTop: 2 }}>{isMonetized ? 'ON' : 'OFF'}</Text>
          </View>
        </View>
        <View style={[styles.settingRow, { borderBottomColor: DS.rowBorder }]}>
          <View style={{flexDirection:'row', alignItems:'center', gap:8}}><Ionicons name="time-outline" size={20} color={DS.purpleLight} /><View><Text style={[styles.settingTitle, { color: DS.text }]}>Schedule Publish</Text><Text style={[styles.settingSub, { color: DS.sub }]}>Publish later automatically</Text></View></View>
          <View style={{ alignItems: 'center' }}>
            <Switch value={isScheduled} onValueChange={setIsScheduled} trackColor={{ false: DS.switchOff, true: DS.switchOn }} thumbColor={DS.switchThumb} ios_backgroundColor={DS.switchOff} />
            <Text style={{ color: isScheduled ? DS.switchOn : DS.sub, fontSize: 10, fontWeight: '800', marginTop: 2 }}>{isScheduled ? 'ON' : 'OFF'}</Text>
          </View>
        </View>
        <View style={[styles.settingRow, { borderBottomColor: DS.rowBorder }]}>
          <View style={{flexDirection:'row', alignItems:'center', gap:8}}><Ionicons name="people-outline" size={20} color={DS.purpleLight} /><View><Text style={[styles.settingTitle, { color: DS.text }]}>Audience</Text><Text style={[styles.settingSub, { color: DS.sub }]}>{audience==='kids'?'Made for Kids':'Not made for Kids'}</Text></View></View>
          <Pressable style={[styles.audiencePill, { backgroundColor: DS.purple }]} onPress={()=>setAudience(audience==='kids'?'everyone':'kids')}><Text style={{color:'white', fontSize:11, fontWeight:'700'}}>{audience==='kids'?'Kids':'Everyone'}</Text></Pressable>
        </View>
        <Pressable style={[styles.settingRow, { borderBottomColor: DS.rowBorder }]} onPress={() => setShowVisibilityModal(true)}>
          <View style={{flexDirection:'row', alignItems:'center', gap:8}}><Ionicons name="eye-outline" size={20} color={DS.purpleLight} /><View><Text style={[styles.settingTitle, { color: DS.text }]}>Visibility</Text><Text style={[styles.settingSub, { color: DS.sub }]}>{getVisibilityLabel()}</Text></View></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: DS.purpleLight, fontSize: 11, fontWeight: '800' }}>{visibility === 'public' ? 'PUBLIC' : visibility === 'unlisted' ? 'UNLISTED' : 'PRIVATE'}</Text>
            <Ionicons name="chevron-forward" size={18} color={DS.sub} />
          </View>
        </Pressable>
        <Pressable style={[styles.settingRow, { borderBottomWidth: 0 }]} onPress={() => setShowCommentsModal(true)}>
          <View style={{flexDirection:'row', alignItems:'center', gap:8}}><Ionicons name="shield-checkmark-outline" size={20} color={DS.purpleLight} /><View><Text style={[styles.settingTitle, { color: DS.text }]}>Comments</Text><Text style={[styles.settingSub, { color: DS.sub }]}>{getCommentLabel()}</Text></View></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: commentSetting === 'off' ? '#FF3B30' : '#22C55E', fontSize: 11, fontWeight: '800' }}>{commentSetting === 'all' ? 'ON' : commentSetting === 'review' ? 'REVIEW' : 'OFF'}</Text>
            <Ionicons name="chevron-forward" size={18} color={DS.sub} />
          </View>
        </Pressable>
      </View>

      <View style={[styles.seoBox, { backgroundColor: DS.card, borderColor: DS.border }]}>
        <View style={{flexDirection:'row', gap:8, alignItems:'center'}}><Ionicons name="sparkles" size={18} color={DS.purpleLight} /><Text style={{color: DS.text, fontWeight:'800'}}>AI SEO Score</Text><Text style={{color: DS.purpleLight, fontWeight:'800'}}>92/100</Text></View>
        <Text style={{color: DS.sub, fontSize:11, marginTop:6}}>Your title is good. Add 2 more tags to reach 100.</Text>
        <View style={[styles.progress, { backgroundColor: dark ? '#333' : '#E5E5EA' }]}><View style={[styles.progressFill, { backgroundColor: DS.purple, width:'92%'}]} /></View>
      </View>

      {/* ✅ FIX 1 - Publish Video - 20px upar + Scroll gap - Back button ke andar nahi jayega */}
      <Pressable style={[styles.publishBtn, { backgroundColor: DS.purple }]} onPress={onPublish}>
        <Text style={styles.publishBtnTxt}>Publish Video • {Math.floor((duration||0)/60)}:{String(Math.floor((duration||0)%60)).padStart(2,'0')}</Text>
      </Pressable>
      {/* ✅ FIX 2 - Save as Draft - 20px upar - Back button ke andar nahi jayega */}
      <Pressable style={[styles.draftBtn, { backgroundColor: DS.card, borderColor: DS.border }]} onPress={onSaveDraft}>
        <Text style={{color: DS.text, fontWeight:'700'}}>Save as Draft</Text>
      </Pressable>
      <View style={{height:20}} />

      {/* ✅ FIX 3 - Category Modal - Close - 20px upar */}
      <Modal visible={showCategoryModal} transparent animationType="slide"><View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}><Text style={[styles.modalTitle, { color: DS.text }]}>Select Category</Text>{categories.map(cat=><Pressable key={cat} style={[styles.modalOption, { backgroundColor: DS.optionBg }, category===cat && {backgroundColor: DS.purple}]} onPress={()=>{setCategory(cat); setShowCategoryModal(false);}}><Text style={{color: category===cat ? 'white' : DS.text}}>{cat}</Text></Pressable>)}<Pressable style={styles.closeBtn} onPress={()=>setShowCategoryModal(false)}><Text style={{color: DS.sub}}>Close</Text></Pressable><View style={styles.modalBottomSpacer} /></View></View></Modal>
      {/* ✅ FIX 4 - AI Thumbnail Modal - Close - 20px upar */}
      <Modal visible={showThumbnailModal} transparent animationType="fade"><View style={[styles.modalWrap, {justifyContent:'center', padding:20, paddingBottom: 76}]}><View style={[styles.modal, { backgroundColor: DS.modalBg, borderRadius:20}]}><Text style={[styles.modalTitle, { color: DS.text }]}>AI Thumbnail Generator</Text><Text style={{color: DS.sub, fontSize:12, marginBottom:12}}>AI will generate 3 best thumbnails for your video</Text><Pressable style={[styles.modalOption, {backgroundColor: DS.purple}]} onPress={()=>{setSelectedCover(3); setShowCoverPreview(true); setShowThumbnailModal(false); Alert.alert('AI Thumbnail', '3 thumbnails generated!');}}><Text style={{color:'white', fontWeight:'700'}}>✨ Generate Thumbnails</Text></Pressable><Pressable style={[styles.modalOption, { backgroundColor: DS.optionBg, marginTop: 8 }]} onPress={() => { setShowThumbnailModal(false); pickCustomThumbnail(); }}><Text style={{color: DS.text, fontWeight:'700'}}>✏️ Gallery se Custom Lagao</Text></Pressable><Pressable style={styles.closeBtn} onPress={()=>setShowThumbnailModal(false)}><Text style={{color: DS.sub}}>Close</Text></Pressable><View style={styles.modalBottomSpacer} /></View></View></Modal>
      {/* ✅ FIX 5 - Visibility Modal - Close - 20px upar */}
      <Modal visible={showVisibilityModal} transparent animationType="slide">
        <View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[styles.modalTitle, { color: DS.text }]}>Visibility</Text>
            <Pressable onPress={() => setShowVisibilityModal(false)}><Ionicons name="close" size={22} color={DS.sub} /></Pressable>
          </View>
          <Text style={{ color: DS.sub, fontSize: 12, marginBottom: 12 }}>Kaun dekh payega ye video?</Text>
          {visibilityOptions.map(opt => (
            <Pressable key={opt.id} style={[styles.selectCard, { backgroundColor: DS.optionBg, borderColor: DS.border }, visibility === opt.id && { backgroundColor: DS.purpleSoft, borderColor: DS.purple }]} onPress={() => { setVisibility(opt.id); setShowVisibilityModal(false); }}>
              <View style={[styles.selectIcon, { backgroundColor: dark ? '#333' : '#E5E5EA' }, visibility === opt.id && { backgroundColor: DS.purple }]}><Ionicons name={opt.icon} size={20} color={visibility === opt.id ? 'white' : DS.text} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: DS.text, fontWeight: '800', fontSize: 14 }}>{opt.label}</Text><Text style={{ color: DS.sub, fontSize: 12, marginTop: 2 }}>{opt.sub}</Text></View>
              {visibility === opt.id ? <Ionicons name="checkmark-circle" size={22} color={DS.purple} /> : <View style={[styles.radioOff, { borderColor: DS.sub }]} />}
            </Pressable>
          ))}
          <View style={{ backgroundColor: DS.infoBg, padding: 12, borderRadius: 12, marginTop: 12 }}><Text style={{ color: DS.purpleLight, fontSize: 11, fontWeight: '700' }}>Selected: {getVisibilityLabel()}</Text></View>
          <Pressable style={styles.closeBtn} onPress={() => setShowVisibilityModal(false)}><Text style={{ color: DS.sub }}>Close</Text></Pressable>
          <View style={styles.modalBottomSpacer} />
        </View></View>
      </Modal>
      {/* ✅ FIX 6 - Comments Modal - Close - 20px upar */}
      <Modal visible={showCommentsModal} transparent animationType="slide">
        <View style={styles.modalWrap}><View style={[styles.modal, { backgroundColor: DS.modalBg }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[styles.modalTitle, { color: DS.text }]}>Comments</Text>
            <Pressable onPress={() => setShowCommentsModal(false)}><Ionicons name="close" size={22} color={DS.sub} /></Pressable>
          </View>
          <Text style={{ color: DS.sub, fontSize: 12, marginBottom: 12 }}>Log comment kar payenge ya nahi?</Text>
          {commentOptions.map(opt => (
            <Pressable key={opt.id} style={[styles.selectCard, { backgroundColor: DS.optionBg, borderColor: DS.border }, commentSetting === opt.id && { backgroundColor: DS.purpleSoft, borderColor: DS.purple }]} onPress={() => { setCommentSetting(opt.id); setShowCommentsModal(false); }}>
              <View style={[styles.selectIcon, { backgroundColor: dark ? '#333' : '#E5E5EA' }, commentSetting === opt.id && { backgroundColor: DS.purple }]}><Ionicons name={opt.icon} size={20} color={commentSetting === opt.id ? 'white' : DS.text} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: DS.text, fontWeight: '800', fontSize: 14 }}>{opt.label}</Text><Text style={{ color: DS.sub, fontSize: 12, marginTop: 2 }}>{opt.sub}</Text></View>
              {commentSetting === opt.id ? <Ionicons name="checkmark-circle" size={22} color={DS.purple} /> : <View style={[styles.radioOff, { borderColor: DS.sub }]} />}
            </Pressable>
          ))}
          <View style={{ backgroundColor: DS.infoBg, padding: 12, borderRadius: 12, marginTop: 12 }}><Text style={{ color: DS.purpleLight, fontSize: 11, fontWeight: '700' }}>Selected: {getCommentLabel()} {commentSetting === 'off' ? '• Comment box band rahega' : commentSetting === 'review' ? '• Comment pehle tu approve karega' : '• Sab comment kar sakte hain'}</Text></View>
          <Pressable style={styles.closeBtn} onPress={() => setShowCommentsModal(false)}><Text style={{ color: DS.sub }}>Close</Text></Pressable>
          <View style={styles.modalBottomSpacer} />
        </View></View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:{flex:1, paddingHorizontal:16},
  header:{flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingVertical:14, paddingTop:50},
  backBtn:{width:36, height:36, borderRadius:18, justifyContent:'center', alignItems:'center'},
  headerTitle:{fontWeight:'800', fontSize:16},
  publishTxt:{fontWeight:'800', fontSize:15},
  videoBox:{width: width-32, height: (width-32)*9/16, backgroundColor:'#111', borderRadius:16, overflow:'hidden', marginTop:8, position:'relative'},
  video:{width:'100%', height:'100%'},
  durationBadge:{position:'absolute', bottom:10, right:10, backgroundColor:'rgba(0,0,0,0.8)', paddingHorizontal:8, paddingVertical:4, borderRadius:6},
  aiThumbBtn:{position:'absolute', top:10, right:10, paddingHorizontal:10, paddingVertical:6, borderRadius:16, flexDirection:'row', alignItems:'center'},
  penBtn:{position:'absolute', top:10, left:10, width:36, height:36, borderRadius:18, justifyContent:'center', alignItems:'center'},
  penBadge:{position:'absolute', bottom:4, left:4, width:18, height:18, borderRadius:9, justifyContent:'center', alignItems:'center'},
  coverPreviewBadge:{position:'absolute', top:10, alignSelf:'center', backgroundColor:'rgba(0,0,0,0.7)', paddingHorizontal:10, paddingVertical:5, borderRadius:12, flexDirection:'row', alignItems:'center'},
  viewVideoBtn:{position:'absolute', bottom:10, left:10, paddingHorizontal:10, paddingVertical:6, borderRadius:14, flexDirection:'row', alignItems:'center'},
  sectionTitle:{fontWeight:'800', fontSize:14, marginTop:18, marginBottom:8},
  coverRow:{flexDirection:'row'},
  coverCard:{width:100, marginRight:12, alignItems:'center'},
  coverThumb:{width:100, height:60, borderRadius:10, overflow:'hidden', borderWidth:2},
  thumbVideo:{width:'100%', height:'100%'},
  coverLabel:{fontSize:11, fontWeight:'600', marginTop:6},
  coverTime:{fontSize:10},
  aiBadge:{position:'absolute', top:4, left:4, paddingHorizontal:6, paddingVertical:2, borderRadius:6},
  selectedBadge:{position:'absolute', bottom:4, right:4, backgroundColor:'#22C55E', width:20, height:20, borderRadius:10, justifyContent:'center', alignItems:'center'},
  customThumbBtn:{flexDirection:'row', alignItems:'center', gap:12, padding:14, borderRadius:14, borderWidth:1, marginTop:14},
  penCircle:{width:32, height:32, borderRadius:16, justifyContent:'center', alignItems:'center'},
  input:{borderRadius:12, padding:14, borderWidth:1, fontSize:14},
  charCount:{fontSize:10, textAlign:'right', marginTop:4},
  tagRow:{flexDirection:'row', flexWrap:'wrap', gap:8, marginTop:8},
  tagChip:{borderWidth:1, paddingHorizontal:12, paddingVertical:6, borderRadius:16},
  categoryBtn:{padding:14, borderRadius:12, flexDirection:'row', justifyContent:'space-between', alignItems:'center', borderWidth:1},
  chapterBox:{padding:12, borderRadius:12, borderWidth:1},
  chapterRow:{flexDirection:'row', paddingVertical:6, borderBottomWidth:1},
  settingBox:{borderRadius:14, borderWidth:1, paddingHorizontal:14},
  settingRow:{flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingVertical:14, borderBottomWidth:1},
  settingTitle:{fontWeight:'700', fontSize:13},
  settingSub:{fontSize:11},
  audiencePill:{paddingHorizontal:12, paddingVertical:6, borderRadius:12},
  seoBox:{padding:14, borderRadius:14, marginTop:16, borderWidth:1},
  progress:{height:6, borderRadius:3, marginTop:10, overflow:'hidden'},
  progressFill:{height:6, borderRadius:3},
  publishBtn:{padding:16, borderRadius:14, alignItems:'center', marginTop:20},
  publishBtnTxt:{color:'white', fontWeight:'800', fontSize:15},
  draftBtn:{padding:14, borderRadius:14, alignItems:'center', marginTop:10, borderWidth:1},
  // ✅ FIX - Modal - Neeche 56px + 20px spacer = Close Back button se 20px upar
  modalWrap:{flex:1, backgroundColor:'rgba(0,0,0,0.7)', justifyContent:'flex-end', paddingBottom: 56},
  modal:{padding:20, paddingBottom:16, borderTopLeftRadius:20, borderTopRightRadius:20},
  modalBottomSpacer:{height:20},
  modalTitle:{fontWeight:'800', fontSize:16, marginBottom:12},
  modalOption:{padding:14, borderRadius:12, marginTop:8, alignItems:'center'},
  closeBtn:{padding:14, alignItems:'center', marginTop:10},
  selectCard:{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, marginTop: 10, borderWidth: 1 },
  selectIcon:{ width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  radioOff:{ width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
});