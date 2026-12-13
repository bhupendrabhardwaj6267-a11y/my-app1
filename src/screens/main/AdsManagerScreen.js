// src/screens/main/AdsManagerScreen.js - NEXO ADS - FREE + UPI CONNECT + VOXO FREE + ThemeContext + AdsContext
import React, { useState, useMemo, useRef } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, Modal, Image, ActivityIndicator, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../context/ThemeContext';
import { useAds, isVoxoCompany } from '../../context/AdsContext';

const GREEN = '#22C55E';
const RED = '#EF4444';

const SAMPLE_MEDIA = [
  { id: 's1', kind: 'photo', title: 'Sample - Product Photo', img: 'https://picsum.photos/seed/nexo-ads/800/400', video: null },
  { id: 's2', kind: 'video', title: 'Sample - Promo Video', img: 'https://picsum.photos/seed/chai/800/400', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4' },
  { id: 's3', kind: 'video', title: 'Sample - Shorts Vertical Video', img: 'https://picsum.photos/seed/shorts1/400/700', video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
];

const CITIES = ['All India', 'Raipur', 'Mumbai', 'Delhi', 'Indore', 'Bhopal', 'Pune'];
const AGES = ['18-24', '25-34', '35-44', 'All Ages'];
const GOALS = [{ id: 'sales', label: 'Sales', desc: 'Log kharide', icon: 'cart' }, { id: 'traffic', label: 'Website Traffic', desc: 'Site pe bhejo', icon: 'globe' }, { id: 'views', label: 'Views', desc: 'Jyada log dekhe', icon: 'eye' }, { id: 'follow', label: 'Followers', desc: 'Follow badhao', icon: 'person-add' }];
const fmt = (n) => n >= 100000 ? (n / 100000).toFixed(1) + 'L' : n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(n);

export default function AdsManagerScreen({ navigation }) {
  const { C } = useTheme();
  const PURPLE = C.purple;
  // ✅ AdsContext - Ab Ad Home / Shorts me bhi jayega
  const { ads, setAds, addAd, deleteAd, wallet, setWallet, txns, setTxns, upiId, setUpiId, isUpiConnected, setIsUpiConnected, chargeForViews } = useAds();

  const [view, setView] = useState('dashboard');
  const [selectedAd, setSelectedAd] = useState(null);
  const [filter, setFilter] = useState('All');
  const [placeFilter, setPlaceFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ title: '', company: '', desc: '', goal: 'sales', type: 'Banner', placement: 'Feed', city: 'All India', age: '18-24', budget: '5000', days: '7', cta: 'Shop Now' });
  const [playing, setPlaying] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [toast, setToast] = useState(null);
  const [picking, setPicking] = useState(false);
  const [galleryMedia, setGalleryMedia] = useState(null);
  const [sampleId, setSampleId] = useState(null);
  const [shortLiked, setShortLiked] = useState(false);
  const [shortLikes, setShortLikes] = useState(12400);
  const [shortSaved, setShortSaved] = useState(false);
  const [shortFollow, setShortFollow] = useState(false);
  // ✅ UPI CONNECT MODAL
  const [showUpi, setShowUpi] = useState(false);
  const [tempUpi, setTempUpi] = useState('');
  const [upiVerifying, setUpiVerifying] = useState(false);
  const videoRef = useRef(null);

  const showToast = (title, msg) => { setToast({ title, msg }); setTimeout(() => setToast(null), 3000); };
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const isCurrentVoxo = isVoxoCompany(form.company);

  const finalMedia = galleryMedia ? { img: galleryMedia.uri, video: galleryMedia.type === 'video' ? galleryMedia.uri : null, kind: galleryMedia.type === 'video' ? 'video' : 'photo' } : sampleId ? (() => { const s = SAMPLE_MEDIA.find(x => x.id === sampleId); return { img: s.img, video: s.video, kind: s.kind }; })() : null;
  const hasMedia = !!finalMedia;
  const isShorts = form.placement === 'Shorts';
  const mediaKind = finalMedia?.kind || 'photo';

  const totalSpent = ads.reduce((s, a) => s + a.spent, 0);
  const totalViews = ads.reduce((s, a) => s + a.views, 0);
  const totalClicks = ads.reduce((s, a) => s + a.clicks, 0);
  const avgCTR = totalViews ? ((totalClicks / totalViews) * 100).toFixed(1) + '%' : '0%';
  const estViews = Math.round((Number(form.budget) || 0) * (isShorts ? 22 : 12));
  const estClicks = Math.round(estViews * (isShorts ? 0.08 : 0.05));
  const costPerView = isCurrentVoxo ? '0.00 - FREE' : '0.08';

  const filteredAds = useMemo(() => ads.filter(a => {
    if (filter !== 'All' && a.status !== filter) return false;
    if (placeFilter !== 'All' && a.placement !== placeFilter) return false;
    if (search && !(a.title + a.company).toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [ads, filter, placeFilter, search]);

  // ✅ UPI CONNECT - Real me yaha Razorpay / PhonePe Intent khulega. Abhi Demo Verify
  const connectUpi = () => {
    if (!tempUpi.includes('@')) { showToast('Sahi UPI ID dalo', 'Jaise - name@okhdfc, name@okicici'); return; }
    setUpiVerifying(true);
    setTimeout(() => {
      setUpiVerifying(false);
      setUpiId(tempUpi);
      setIsUpiConnected(true);
      setShowUpi(false);
      showToast('UPI Connected ✓', `${tempUpi} jud gaya. Ab Ad chalega, view pe paisa katega.`);
    }, 1200);
  };
  const disconnectUpi = () => { setIsUpiConnected(false); setUpiId(''); setTempUpi(''); showToast('UPI Removed', 'UPI hata diya. Ad Pause ho jayenge.'); };

  const pickFromGallery = async (wanted) => {
    try {
      setPicking(true);
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { showToast('Permission Chahiye', 'Gallery kholne ke liye permission do.'); setPicking(false); return; }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: wanted === 'video' ? ImagePicker.MediaTypeOptions.Videos : wanted === 'photo' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.All,
        allowsEditing: true, aspect: isShorts ? [9, 16] : [16, 9], quality: 0.85, videoMaxDuration: 60,
      });
      setPicking(false);
      if (result.canceled) return;
      const asset = result.assets[0];
      const isVideo = asset.type === 'video' || (asset.uri && asset.uri.toLowerCase().endsWith('.mp4'));
      if (isShorts && !isVideo) { showToast('Shorts Ke Liye Video Chahiye!', 'Shorts Ad me sirf Vertical Video chalega.'); return; }
      setGalleryMedia({ uri: asset.uri, type: isVideo ? 'video' : 'image', name: asset.fileName || (isVideo ? 'Video.mp4' : 'Photo.jpg'), size: asset.fileSize || 0, duration: asset.duration || 0 });
      setSampleId(null); set('type', isVideo ? 'Video' : 'Photo'); setPlaying(false);
      showToast(isVideo ? 'Video Select Ho Gaya!' : 'Photo Select Ho Gaya!', isShorts ? 'Yehi Shorts me Full Screen chalega.' : 'Yehi Home Feed me chalega.');
    } catch (e) { setPicking(false); showToast('Gallery Nahi Khuli', 'Dobara try karo.'); }
  };
  const removeMedia = () => { setGalleryMedia(null); setSampleId(null); setPlaying(false); showToast('Media Hataya', 'Naya media select karo.'); };

  const simulateViews = (ad) => {
    // ✅ VOXO = FREE, kabhi charge nahi, kabhi UPI nahi
    if (isVoxoCompany(ad.company)) {
      setAds(prev => prev.map(a => a.id === ad.id ? { ...a, views: a.views + 1000, clicks: a.clicks + 60 } : a));
      showToast('+1000 Views • 0 Rs', 'VOXO Company - FREE, Koi Charge Nahi.');
      return;
    }
    // ✅ Dusri Company - UPI nahi toh roko
    if (!isUpiConnected) { showToast('UPI Connect Karo!', 'View pe paisa katne ke liye pehle UPI jodo.'); setShowUpi(true); return; }
    const res = chargeForViews(ad, 1000);
    if (res.needRecharge) { showToast('Wallet Khatam!', 'Recharge karo, warna Ad Pause ho jayega.'); setView('billing'); return; }
    setAds(prev => prev.map(a => {
      if (a.id !== ad.id) return a;
      const newSpent = a.spent + res.charged;
      const newStatus = newSpent >= a.budget ? 'Paused' : a.status;
      if (newStatus === 'Paused' && a.status === 'Active') showToast('Budget Khatam!', `${a.title} ka budget khatam, Ad Pause.`);
      return { ...a, spent: newSpent, views: a.views + 1000, clicks: a.clicks + 60, status: newStatus };
    }));
    showToast(`+1000 Views • -Rs ${res.charged}`, 'Paisa sirf view aane pe kata.');
  };

  const toggleStatus = (id) => { setAds(prev => prev.map(a => a.id === id ? { ...a, status: a.status === 'Active' ? 'Paused' : a.status === 'Paused' ? 'Active' : a.status } : a)); showToast('Status Changed', 'Ad ka status badal gaya'); };
  const askDelete = (ad) => { setPendingDelete(ad); setShowDelete(true); };
  const confirmDelete = () => { const id = pendingDelete?.id; setShowDelete(false); setPendingDelete(null); if (!id) return; deleteAd(id); if (selectedAd?.id === id) { setSelectedAd(null); setView('dashboard'); } showToast('Ad Deleted', 'Ad delete kar diya gaya'); };
  const duplicateAd = (ad) => { const copy = { ...ad, id: 'ad' + Date.now(), title: ad.title + ' (Copy)', status: 'Paused', spent: 0, views: 0, clicks: 0 }; addAd(copy); showToast('Duplicated', 'Ad copy ho gaya.'); };
  const canGoNext1 = form.title.trim() && form.company.trim() && form.desc.trim() && hasMedia && (!isShorts || (isShorts && finalMedia?.kind === 'video'));

  const createAd = () => {
    if (!hasMedia) { showToast('Media Select Karo!', 'Bina Video / Photo ke Ad nahi banega.'); setStep(1); return; }
    if (isShorts && finalMedia?.kind !== 'video') { showToast('Shorts Ke Liye Video Chahiye!', 'Shorts Ad me sirf Video chalega.'); setStep(1); return; }
    if (Number(form.budget) < 100) { showToast('Budget Kam Hai', 'Minimum budget Rs 100 hai (Limit ke liye).'); return; }
    const voxo = isVoxoCompany(form.company);
    // ✅ VOXO - Direct Active, UPI kabhi mat mango
    // ✅ Dusri Company - UPI nahi hai toh Ad banega par Paused rahega, jab tak UPI na jode
    const status = voxo ? 'Active' : (isUpiConnected ? 'Active' : 'Paused');
    const newAd = { id: 'ad' + Date.now(), title: form.title, company: form.company, status, spent: 0, budget: Number(form.budget), views: 0, clicks: 0, ctr: '0%', type: mediaKind === 'video' ? 'Video' : 'Photo', placement: form.placement, city: form.city, age: form.age, img: finalMedia.img, video: finalMedia.video, desc: form.desc, cta: form.cta, isVoxo: voxo, upiConnectedAtPublish: isUpiConnected };
    addAd(newAd);
    setStep(1); setForm({ title: '', company: '', desc: '', goal: 'sales', type: 'Banner', placement: 'Feed', city: 'All India', age: '18-24', budget: '5000', days: '7', cta: 'Shop Now' });
    setGalleryMedia(null); setSampleId(null); setView('dashboard'); setPlaying(false);
    if (voxo) showToast('VOXO Ad LIVE! 🎉 FREE', 'Voxo ko kabhi charge nahi lagega, UPI bhi nahi chahiye.');
    else if (!isUpiConnected) { showToast('Ad Ban Gaya - Paused Hai', 'Live karne ke liye UPI Connect karo.'); setShowUpi(true); }
    else showToast('Ad FREE Me Live Ho Gaya! 🎉', 'Paise sirf view aane pe katenge. Abhi 0 Rs kata.');
  };

  const Galaxy = () => (<View pointerEvents="none" style={StyleSheet.absoluteFill}><View style={[styles.nebula1, { backgroundColor: PURPLE + '44' }]} /><View style={[styles.nebula2, { backgroundColor: PURPLE + '33' }]} /></View>);
  const Header = ({ title, onBack, right }) => (<View style={styles.header}><Pressable onPress={onBack} style={[styles.iconBtn, { backgroundColor: C.card, borderColor: C.border }]}><Ionicons name="chevron-back" size={24} color={C.title} /></Pressable><Text style={[styles.headerTitle, { color: C.title }]} numberOfLines={1}>{title}</Text>{right || <View style={{ width: 40 }} />}</View>);
  const StatusPill = ({ status }) => (<View style={[styles.statusPill, { backgroundColor: status === 'Active' ? '#0F2A1A' : status === 'Paused' ? '#2A2A0A' : C.card }]}><View style={[styles.dot, { backgroundColor: status === 'Active' ? GREEN : status === 'Paused' ? '#F59E0B' : C.sub }]} /><Text style={{ color: status === 'Active' ? GREEN : status === 'Paused' ? '#F59E0B' : C.sub, fontSize: 11, fontWeight: '800' }}>{status.toUpperCase()}</Text></View>);

  // ✅ UPI MODAL - Yahi se UPI jodega
  const UpiModal = () => (
    <Modal visible={showUpi} transparent animationType="slide" onRequestClose={() => setShowUpi(false)}>
      <View style={styles.modalBg}><View style={[styles.darkCard, { backgroundColor: C.card, borderColor: C.border }]}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="card" size={26} color="#fff" /></View>
        <Text style={{ color: C.title, fontSize: 19, fontWeight: '900', marginTop: 12, textAlign: 'center' }}>UPI Connect Karo</Text>
        <Text style={{ color: C.sub, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>View aane pe paisa isi UPI se Wallet se katega. Ad banane pe 0 Rs katenge.</Text>
        {isUpiConnected ? (
          <View style={{ width: '100%', marginTop: 16, backgroundColor: '#0F2A1A', borderRadius: 12, padding: 13 }}>
            <Text style={{ color: GREEN, fontWeight: '800' }}>✓ Connected: {upiId}</Text>
            <Text style={{ color: C.sub, fontSize: 12, marginTop: 4 }}>Wallet Balance: Rs {wallet.toLocaleString('en-IN')}</Text>
          </View>
        ) : (
          <>
            <TextInput value={tempUpi} onChangeText={setTempUpi} placeholder="Tumhara UPI ID - jaise name@okhdfc" placeholderTextColor={C.sub} autoCapitalize="none" style={[styles.input, { backgroundColor: C.cardUp, borderColor: C.border, color: C.title, width: '100%', marginTop: 16 }]} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              {['GPay', 'PhonePe', 'Paytm'].map(a => (<View key={a} style={[styles.chip, { backgroundColor: C.cardUp, borderColor: C.border }]}><Text style={{ color: C.title, fontSize: 12, fontWeight: '700' }}>{a}</Text></View>))}
            </View>
          </>
        )}
        {isUpiConnected ? (
          <>
            <Pressable onPress={() => setShowUpi(false)} style={[styles.nextBtn, { backgroundColor: PURPLE, marginTop: 16, width: '100%' }]}><Text style={{ color: '#fff', fontWeight: '800' }}>Done - Ad Chalu Karo</Text></Pressable>
            <Pressable onPress={disconnectUpi} style={{ paddingVertical: 12 }}><Text style={{ color: RED, fontWeight: '700', textAlign: 'center' }}>UPI Remove Karo</Text></Pressable>
          </>
        ) : (
          <>
            <Pressable onPress={connectUpi} disabled={upiVerifying} style={[styles.nextBtn, { backgroundColor: upiVerifying ? C.border : PURPLE, marginTop: 16, width: '100%' }]}>{upiVerifying ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800' }}>Verify & Connect UPI</Text>}</Pressable>
            <Pressable onPress={() => setShowUpi(false)} style={{ paddingVertical: 12 }}><Text style={{ color: C.sub, fontWeight: '700', textAlign: 'center' }}>Baad Me Karunga - Ad Paused Rahega</Text></Pressable>
          </>
        )}
      </View></View>
    </Modal>
  );

  const FeedMediaView = ({ ad, height = 160 }) => {
    if (ad.video) return (<View style={{ width: '100%', height, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000', position: 'relative' }}><Video ref={videoRef} source={{ uri: ad.video }} style={{ width: '100%', height: '100%' }} resizeMode="cover" shouldPlay={playing} isLooping /><Pressable onPress={() => setPlaying(p => !p)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>{!playing && <View style={styles.playBtn}><Ionicons name="play" size={28} color="#fff" /></View>}</Pressable><View style={{ position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>VIDEO AD • TAP TO PLAY</Text></View></View>);
    return <Image source={{ uri: ad.img }} style={{ width: '100%', height, borderRadius: 12 }} resizeMode="cover" />;
  };

  const ShortsMediaView = ({ ad, title, company, desc, cta, height = 520 }) => {
    return (
      <View style={{ width: '100%', height, borderRadius: 18, overflow: 'hidden', backgroundColor: '#000', position: 'relative' }}>
        {ad.video ? <Video source={{ uri: ad.video }} style={{ width: '100%', height: '100%' }} resizeMode="cover" shouldPlay={playing} isLooping /> : <Image source={{ uri: ad.img }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />}
        <Pressable onPress={() => setPlaying(p => !p)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
          {!playing && <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><View style={styles.playBtnBig}><Ionicons name="play" size={36} color="#fff" /></View></View>}
        </Pressable>
        <View style={{ position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, flexDirection: 'row', gap: 6, alignItems: 'center' }}><Ionicons name="megaphone" size={12} color="#A78BFA" /><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>SPONSORED • SHORTS AD</Text></View>
          <View style={{ backgroundColor: PURPLE, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>NEXO • INFINITY</Text></View>
        </View>
        <View style={{ position: 'absolute', right: 12, bottom: 110, gap: 16, alignItems: 'center' }}>
          <Pressable onPress={() => { setShortLiked(v => !v); setShortLikes(n => shortLiked ? n - 1 : n + 1); }} style={{ alignItems: 'center' }}><View style={[styles.shortAction, { backgroundColor: shortLiked ? RED : 'rgba(0,0,0,0.55)' }]}><Ionicons name={shortLiked ? 'heart' : 'heart-outline'} size={24} color="#fff" /></View><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 4 }}>{fmt(shortLikes)}</Text></Pressable>
          <Pressable onPress={() => showToast('Comments', 'Shorts Ad pe 1.2K comments hai')} style={{ alignItems: 'center' }}><View style={styles.shortAction}><Ionicons name="chatbubble-outline" size={22} color="#fff" /></View><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 4 }}>1.2K</Text></Pressable>
          <Pressable onPress={() => showToast('Shared', 'Shorts Ad share ho gaya')} style={{ alignItems: 'center' }}><View style={styles.shortAction}><Ionicons name="share-social-outline" size={22} color="#fff" /></View><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 4 }}>Share</Text></Pressable>
        </View>
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 14, backgroundColor: 'rgba(0,0,0,0.45)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[styles.shortAvatar, { backgroundColor: PURPLE }]}><Text style={{ color: '#fff', fontWeight: '900' }}>{(company || 'N').charAt(0)}</Text></View>
            <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }} numberOfLines={1}>{company || 'Company'}</Text><Text style={{ color: '#DDD', fontSize: 11 }}>Sponsored • {form?.city || 'All India'}</Text></View>
            <Pressable onPress={() => { setShortFollow(v => !v); showToast(shortFollow ? 'Unfollowed' : 'Followed', shortFollow ? 'Unfollow kar diya' : 'Company ko follow kar liya'); }} style={[styles.followBtn, { backgroundColor: shortFollow ? '#333' : PURPLE }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{shortFollow ? 'Following' : 'Follow'}</Text></Pressable>
          </View>
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13, marginTop: 10, lineHeight: 18 }} numberOfLines={2}>{title || 'Tumhara Shorts Ad Title'}</Text>
          <Text style={{ color: '#DDD', fontSize: 12, marginTop: 4, lineHeight: 17 }} numberOfLines={1}>{desc || 'Tumhara description yaha aayega'}</Text>
          <Pressable onPress={() => showToast('Shop Now', 'Company ki site / shop khulegi')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: PURPLE, paddingVertical: 12, borderRadius: 12, marginTop: 12 }}><Text style={{ color: '#fff', fontWeight: '800' }}>{cta || 'Shop Now'}</Text><Ionicons name="arrow-forward" size={16} color="#fff" /></Pressable>
        </View>
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.25)' }}><View style={{ width: playing ? '62%' : '18%', height: 3, backgroundColor: PURPLE }} /></View>
      </View>
    );
  };

  const AdRow = ({ a }) => {
    const voxo = isVoxoCompany(a.company);
    return (
    <View style={[styles.adCard, { backgroundColor: C.card, borderColor: C.border }]}>
      <Pressable onPress={() => { setSelectedAd(a); setView('detail'); setPlaying(false); }}>
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <View style={{ width: 72, flexShrink: 0 }}><Image source={{ uri: a.img }} style={[styles.adThumb, a.placement === 'Shorts' && { height: 110 }]} />
            <View style={{ flexDirection: 'row', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>
              <View style={[styles.miniBadge, { backgroundColor: a.placement === 'Shorts' ? PURPLE : C.cardUp }]}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>{a.placement.toUpperCase()}</Text></View>
              {voxo && <View style={[styles.miniBadge, { backgroundColor: GREEN }]}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>VOXO FREE</Text></View>}
            </View>
          </View>
          <View style={{ flex: 1, flexShrink: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}><Text style={[styles.adTitle, { color: C.title }]} numberOfLines={2}>{a.title}</Text><StatusPill status={a.status} /></View>
            <Text style={{ color: C.sub, fontSize: 12, marginTop: 4 }} numberOfLines={1}>{a.company} • {a.type} • {a.city} {voxo ? '• FREE - No Charge' : ''}</Text>
            <Text style={{ color: C.title, fontSize: 12, marginTop: 6 }}>{voxo ? 'Spent Rs 0 (VOXO FREE)' : `Spent Rs ${a.spent.toLocaleString('en-IN')} / Limit Rs ${a.budget.toLocaleString('en-IN')}`}</Text>
            <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{fmt(a.views)} views • {fmt(a.clicks)} clicks</Text>
            {!voxo && <View style={{ height: 6, backgroundColor: C.border, borderRadius: 3, marginTop: 10 }}><View style={{ width: `${Math.min((a.spent / a.budget) * 100, 100)}%`, height: 6, backgroundColor: a.status === 'Active' ? PURPLE : C.sub, borderRadius: 3 }} /></View>}
          </View>
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <Pressable onPress={() => toggleStatus(a.id)} style={[styles.smallBtn, { flex: 1, backgroundColor: a.status === 'Active' ? '#2A2A0A' : '#0F2A1A' }]}><Text style={{ color: '#fff', fontWeight: '700', textAlign: 'center', fontSize: 13 }}>{a.status === 'Active' ? 'Pause' : 'Resume'}</Text></Pressable>
        <Pressable onPress={() => simulateViews(a)} style={[styles.smallBtn, { flex: 1, backgroundColor: voxo ? GREEN : PURPLE }]}><Text style={{ color: '#fff', fontWeight: '700', textAlign: 'center', fontSize: 13 }}>{voxo ? '+1000 Views FREE' : '+1000 Views'}</Text></Pressable>
        <Pressable onPress={() => askDelete(a)} style={[styles.smallBtn, { flex: 1, backgroundColor: '#2A1111' }]}><Text style={{ color: '#FF6B6B', fontWeight: '700', textAlign: 'center', fontSize: 13 }}>Delete</Text></Pressable>
      </View>
    </View>
  ); };

  const ToastView = () => toast ? (<View style={[styles.toast, { backgroundColor: C.card, borderColor: PURPLE }]}><View style={styles.toastIcon}><Ionicons name="checkmark" size={18} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800', fontSize: 14 }}>{toast.title}</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{toast.msg}</Text></View></View>) : null;
  const DeleteModal = () => (<Modal visible={showDelete} transparent animationType="fade" onRequestClose={() => setShowDelete(false)}><View style={styles.modalBg}><View style={[styles.darkCard, { backgroundColor: C.card, borderColor: C.border }]}><View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#2A1111', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="trash" size={26} color="#FF6B6B" /></View><Text style={{ color: C.title, fontSize: 18, fontWeight: '800', marginTop: 14, textAlign: 'center' }}>Delete Ad?</Text><Text style={{ color: C.sub, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>{pendingDelete?.title} hamesha ke liye delete ho jayega.</Text><View style={{ flexDirection: 'row', gap: 10, marginTop: 18, width: '100%' }}><Pressable onPress={() => setShowDelete(false)} style={[styles.nextBtn, { flex: 1, backgroundColor: C.cardUp }]}><Text style={{ color: C.title, fontWeight: '800' }}>Cancel</Text></Pressable><Pressable onPress={confirmDelete} style={[styles.nextBtn, { flex: 1, backgroundColor: RED }]}><Text style={{ color: '#fff', fontWeight: '800' }}>Delete</Text></Pressable></View></View></View></Modal>);

  const GalleryPicker = () => (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22 }}>
        <Text style={[styles.label, { color: C.title }]}>{isShorts ? 'Shorts Video Select Karo *' : 'Video / Banner Select Karo *'}</Text>
        <View style={[styles.requiredPill, { backgroundColor: hasMedia ? '#0F2A1A' : '#2A1111' }]}><Text style={{ color: hasMedia ? GREEN : '#FF6B6B', fontSize: 11, fontWeight: '800' }}>{hasMedia ? '✓ SELECTED' : 'REQUIRED'}</Text></View>
      </View>
      <Text style={{ color: C.sub, fontSize: 12, marginBottom: 12, lineHeight: 17 }}>{isShorts ? 'Shorts Ad me sirf Vertical (9:16) Video chalega.' : 'Bina Media ke Ad nahi banega.'}</Text>
      <View style={{ gap: 12 }}>
        <Pressable onPress={() => pickFromGallery('video')} style={[styles.galleryBtn, { borderColor: PURPLE, backgroundColor: C.card }]}>
          <View style={[styles.galleryIcon, { backgroundColor: PURPLE }]}><Ionicons name="videocam" size={22} color="#fff" /></View>
          <View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800', fontSize: 15 }}>{isShorts ? 'Gallery Se Shorts Video Chuno (9:16)' : 'Gallery Se Video Chuno'}</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{isShorts ? 'Vertical Video • Max 60 sec' : 'MP4 • Max 60 sec'}</Text></View>
          {picking ? <ActivityIndicator color={PURPLE} /> : <Ionicons name="chevron-forward" size={18} color={C.sub} />}
        </Pressable>
        {!isShorts && (
          <Pressable onPress={() => pickFromGallery('photo')} style={[styles.galleryBtn, { borderColor: '#EC4899', backgroundColor: C.card }]}>
            <View style={[styles.galleryIcon, { backgroundColor: '#EC4899' }]}><Ionicons name="image" size={22} color="#fff" /></View>
            <View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800', fontSize: 15 }}>Gallery Se Photo / Banner Chuno</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>JPG / PNG • Banner / Poster</Text></View>
            <Ionicons name="chevron-forward" size={18} color={C.sub} />
          </Pressable>
        )}
      </View>
      {galleryMedia && (
        <View style={styles.selectedBox}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: GREEN, fontSize: 12, fontWeight: '800' }}>✓ GALLERY SE SELECTED - {galleryMedia.type === 'video' ? 'VIDEO' : 'PHOTO'}</Text>
            <Pressable onPress={removeMedia} style={styles.removeBtn}><Ionicons name="trash-outline" size={16} color="#FF6B6B" /><Text style={{ color: '#FF6B6B', fontWeight: '800', fontSize: 12 }}>Remove</Text></Pressable>
          </View>
          <View style={{ marginTop: 12 }}>{isShorts ? <ShortsMediaView ad={{ img: galleryMedia.uri, video: galleryMedia.type === 'video' ? galleryMedia.uri : null }} title={form.title} company={form.company} desc={form.desc} cta={form.cta} height={420} /> : <FeedMediaView ad={{ img: galleryMedia.uri, video: galleryMedia.type === 'video' ? galleryMedia.uri : null }} height={170} />}</View>
        </View>
      )}
      {!galleryMedia && (
        <View>
          <Text style={{ color: C.sub, fontSize: 12, marginTop: 16, marginBottom: 10 }}>Ya Test ke liye Sample try karo:</Text>
          {SAMPLE_MEDIA.filter(m => !isShorts || m.kind === 'video').map(m => (
            <Pressable key={m.id} onPress={() => { setSampleId(m.id); set('type', m.kind === 'video' ? 'Video' : 'Photo'); showToast('Sample Selected', 'Test ke liye sample lag gaya.'); }} style={[styles.mediaRow, { backgroundColor: C.card, borderColor: C.border }, sampleId === m.id && { borderColor: PURPLE }]}>
              <Image source={{ uri: m.img }} style={styles.mediaThumb} />
              <View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800' }} numberOfLines={1}>{m.title}</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{m.kind === 'video' ? 'Sample Video' : 'Sample Photo'}</Text></View>
              {sampleId === m.id && <Ionicons name="checkmark-circle" size={24} color={GREEN} />}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );

  if (view === 'create') return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}><Galaxy />
      <Header title="Create Ad - FREE" onBack={() => setView('dashboard')} />
      <View style={styles.stepBar}>{[1, 2, 3].map(s => (<View key={s} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}><View style={[styles.stepDot, { backgroundColor: step >= s ? PURPLE : C.border }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{s}</Text></View>{s < 3 && <View style={{ flex: 1, height: 2, backgroundColor: step > s ? PURPLE : C.border }} />}</View>))}</View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        {step === 1 && (<View>
          <Text style={[styles.label, { color: C.title }]}>Ad Kahan Chalega? *</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable onPress={() => { set('placement', 'Feed'); setGalleryMedia(null); setSampleId(null); }} style={[styles.placeCard, { backgroundColor: C.card, borderColor: C.border }, form.placement === 'Feed' && { borderColor: PURPLE }]}>
              <View style={[styles.placeIcon, { backgroundColor: form.placement === 'Feed' ? PURPLE : C.border }]}><Ionicons name="home" size={22} color="#fff" /></View>
              <Text style={{ color: C.title, fontWeight: '800', marginTop: 8 }}>Feed Ad</Text><Text style={{ color: C.sub, fontSize: 11, marginTop: 3, lineHeight: 15 }}>Home Feed me{'\n'}Photo / Video</Text>
            </Pressable>
            <Pressable onPress={() => { set('placement', 'Shorts'); setGalleryMedia(null); setSampleId(null); set('type', 'Video'); }} style={[styles.placeCard, { backgroundColor: C.card, borderColor: C.border }, form.placement === 'Shorts' && { borderColor: '#EC4899' }]}>
              <View style={[styles.placeIcon, { backgroundColor: form.placement === 'Shorts' ? '#EC4899' : C.border }]}><Ionicons name="play-circle" size={22} color="#fff" /></View>
              <Text style={{ color: C.title, fontWeight: '800', marginTop: 8 }}>Shorts Ad 🔥</Text><Text style={{ color: C.sub, fontSize: 11, marginTop: 3, lineHeight: 15 }}>Shorts me Full Screen{'\n'}Vertical Video</Text>
            </Pressable>
          </View>
          {/* ✅ VOXO BANNER - Company Voxo likhte hi dikhega */}
          <View style={[styles.tipBox, { backgroundColor: isCurrentVoxo ? '#0F2A1A' : C.lightPurple, borderColor: isCurrentVoxo ? GREEN : PURPLE }]}>
            <Ionicons name={isCurrentVoxo ? 'checkmark-circle' : 'information-circle'} size={20} color={isCurrentVoxo ? GREEN : PURPLE} />
            <Text style={{ color: C.title, fontSize: 13, lineHeight: 19, flex: 1 }}>{isCurrentVoxo ? 'VOXO Detected! 🎉 Ye Ad Hamesha FREE rahega. UPI kabhi nahi mangega, koi charge nahi lagega.' : 'Feed Ad Home me dikhega. FREE Publish, Paise sirf View pe katenge. UPI Connect karna hoga.'}</Text>
          </View>

          <Text style={[styles.label, { color: C.title }]}>Ad Title *</Text><TextInput value={form.title} onChangeText={v => set('title', v)} placeholder="Ex: Nexo Premium - 50% OFF" placeholderTextColor={C.sub} style={[styles.input, { backgroundColor: C.card, borderColor: C.border, color: C.title }]} />
          <Text style={[styles.label, { color: C.title }]}>Company Name * {isCurrentVoxo && <Text style={{ color: GREEN }}>(VOXO FREE ✓)</Text>}</Text><TextInput value={form.company} onChangeText={v => set('company', v)} placeholder="Ex: Voxo / Raipur Chai Wala" placeholderTextColor={C.sub} style={[styles.input, { backgroundColor: C.card, borderColor: isCurrentVoxo ? GREEN : C.border, color: C.title }]} />
          <Text style={{ color: C.sub, fontSize: 12, marginTop: 6 }}>Tip: Company me `Voxo` likho toh FREE ho jayega, UPI bhi nahi mangega.</Text>
          <Text style={[styles.label, { color: C.title }]}>Ad Description *</Text><TextInput value={form.desc} onChangeText={v => set('desc', v)} placeholder="Log ko kyu click karna chahiye?" placeholderTextColor={C.sub} style={[styles.input, { backgroundColor: C.card, borderColor: C.border, color: C.title, height: 84, textAlignVertical: 'top', paddingTop: 12 }]} multiline />
          <Text style={[styles.label, { color: C.title }]}>Button Text (CTA)</Text><View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>{['Shop Now', 'Learn More', 'Download', 'Book Now', 'Follow'].map(c => (<Pressable key={c} onPress={() => set('cta', c)} style={[styles.chip, { backgroundColor: C.card, borderColor: C.border }, form.cta === c && { backgroundColor: PURPLE, borderColor: PURPLE }]}><Text style={{ color: C.title, fontWeight: '700' }}>{c}</Text></Pressable>))}</View>
          <GalleryPicker />
        </View>)}
        {step === 2 && (<View>
          <Text style={[styles.label, { color: C.title }]}>Goal - Tumhe Kya Chahiye?</Text>
          {GOALS.map(g => (<Pressable key={g.id} onPress={() => set('goal', g.id)} style={[styles.goalCard, { backgroundColor: C.card, borderColor: C.border }, form.goal === g.id && { borderColor: PURPLE }]}><View style={[styles.goalIcon, { backgroundColor: form.goal === g.id ? PURPLE : C.border }]}><Ionicons name={g.icon} size={20} color="#fff" /></View><View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800' }}>{g.label}</Text><Text style={{ color: C.sub, fontSize: 12 }}>{g.desc}</Text></View>{form.goal === g.id && <Ionicons name="checkmark-circle" size={22} color={GREEN} />}</Pressable>))}
          <Text style={[styles.label, { color: C.title }]}>Target City</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{CITIES.map(c => (<Pressable key={c} onPress={() => set('city', c)} style={[styles.chip, { backgroundColor: C.card, borderColor: C.border }, form.city === c && { backgroundColor: PURPLE, borderColor: PURPLE }]}><Text style={{ color: C.title }}>{c}</Text></Pressable>))}</View>
          <Text style={[styles.label, { color: C.title }]}>Target Age</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{AGES.map(a => (<Pressable key={a} onPress={() => set('age', a)} style={[styles.chip, { backgroundColor: C.card, borderColor: C.border }, form.age === a && { backgroundColor: PURPLE, borderColor: PURPLE }]}><Text style={{ color: C.title }}>{a}</Text></Pressable>))}</View>
          {/* ✅ UPI STATUS - Step 2 me hi dikha do */}
          {!isCurrentVoxo && (
            <Pressable onPress={() => setShowUpi(true)} style={[styles.tipBox, { backgroundColor: isUpiConnected ? '#0F2A1A' : '#2A220A', borderColor: isUpiConnected ? GREEN : '#F59E0B' }]}>
              <Ionicons name={isUpiConnected ? 'checkmark-circle' : 'card'} size={20} color={isUpiConnected ? GREEN : '#F59E0B'} />
              <Text style={{ color: C.title, fontSize: 13, lineHeight: 19, flex: 1 }}>{isUpiConnected ? `UPI Connected ✓ ${upiId} - Ad Live hoga, view pe paisa katega.` : 'UPI Abhi Connected Nahi Hai. Tap karke Connect karo, warna Ad Paused rahega.'}</Text>
            </Pressable>
          )}
          <View style={styles.selectedBox}><Text style={{ color: C.title, fontWeight: '800' }}>Selected Media - {form.placement} Ad:</Text><View style={{ marginTop: 10 }}>{isShorts ? <ShortsMediaView ad={{ img: finalMedia?.img, video: finalMedia?.video }} title={form.title} company={form.company} desc={form.desc} cta={form.cta} height={420} /> : <FeedMediaView ad={{ img: finalMedia?.img, video: finalMedia?.video }} height={170} />}</View></View>
        </View>)}
        {step === 3 && (<View>
          <View style={[styles.tipBox, { backgroundColor: isCurrentVoxo ? '#0F2A1A' : '#0F2A1A', borderColor: GREEN }]}><Ionicons name="checkmark-circle" size={20} color={GREEN} /><Text style={{ color: C.title, fontSize: 13, lineHeight: 19, flex: 1 }}>{isCurrentVoxo ? 'VOXO FREE: Abhi 0 Rs, Baad me bhi 0 Rs. Budget sirf dikhane ke liye hai, katega nahi.' : 'FREE PUBLISH: Abhi 0 Rs katenge. Budget sirf LIMIT hai. Paise sirf tab katenge jab log Ad dekhenge. UPI Connected hona chahiye.'}</Text></View>
          <Text style={[styles.label, { color: C.title }]}>Max Budget Limit (Rs) - Min 100 {isCurrentVoxo && '(Voxo ke liye ignore hoga)'}</Text><TextInput value={form.budget} onChangeText={v => set('budget', v.replace(/[^0-9]/g, ''))} keyboardType="numeric" style={[styles.input, { backgroundColor: C.card, borderColor: C.border, color: C.title }]} />
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>{['1000', '5000', '10000', '20000'].map(b => (<Pressable key={b} onPress={() => set('budget', b)} style={[styles.chip, { backgroundColor: C.card, borderColor: C.border }, form.budget === b && { backgroundColor: PURPLE, borderColor: PURPLE }]}><Text style={{ color: C.title, fontWeight: '700' }}>Rs {b}</Text></Pressable>))}</View>
          <Text style={[styles.label, { color: C.title }]}>Kitne Din Chalega?</Text><View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>{['3', '7', '14', '30'].map(d => (<Pressable key={d} onPress={() => set('days', d)} style={[styles.chip, { backgroundColor: C.card, borderColor: C.border }, form.days === d && { backgroundColor: PURPLE, borderColor: PURPLE }]}><Text style={{ color: C.title, fontWeight: '700' }}>{d} Days</Text></Pressable>))}</View>
          <View style={[styles.estimateCard, { backgroundColor: C.lightPurple, borderColor: PURPLE }]}><Text style={{ color: PURPLE, fontWeight: '800', fontSize: 13 }}>ESTIMATE - {form.placement.toUpperCase()} AD {isShorts ? '🔥 2x MORE VIEWS' : ''}</Text><View style={{ flexDirection: 'row', gap: 14, marginTop: 10 }}><View style={{ flex: 1 }}><Text style={{ color: C.title, fontSize: 17, fontWeight: '900' }}>{fmt(estViews)}</Text><Text style={{ color: C.sub, fontSize: 11 }}>Views Milega</Text></View><View style={{ flex: 1 }}><Text style={{ color: C.title, fontSize: 17, fontWeight: '900' }}>{fmt(estClicks)}</Text><Text style={{ color: C.sub, fontSize: 11 }}>Clicks</Text></View><View style={{ flex: 1 }}><Text style={{ color: C.title, fontSize: 17, fontWeight: '900' }}>Rs {costPerView}</Text><Text style={{ color: C.sub, fontSize: 11 }}>/ View</Text></View></View><Text style={{ color: C.sub, fontSize: 12, marginTop: 10 }}>{isCurrentVoxo ? 'Voxo hai toh Wallet se 0 Rs katega. UPI bhi nahi chahiye.' : `Wallet se sirf Rs ${costPerView} per view katega. View nahi toh paisa nahi. UPI: ${isUpiConnected ? upiId : 'Not Connected'}`}</Text></View>
          <Text style={[styles.label, { color: C.title }]}>Final Preview</Text>
          {isShorts ? <ShortsMediaView ad={{ img: finalMedia?.img, video: finalMedia?.video }} title={form.title} company={form.company} desc={form.desc} cta={form.cta} height={520} />
            : <View style={[styles.previewCard, { backgroundColor: C.card, borderColor: C.border }]}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: PURPLE, fontSize: 10, fontWeight: '800' }}>SPONSORED • AD</Text><Text style={{ color: C.sub, fontSize: 10 }}>{form.city} • {form.age}</Text></View><View style={{ marginTop: 10 }}>{finalMedia ? <FeedMediaView ad={{ img: finalMedia.img, video: finalMedia.video }} height={170} /> : <View style={{ height: 170, backgroundColor: C.cardUp, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.sub }}>No Media</Text></View>}</View><Text style={{ color: C.title, fontWeight: '800', fontSize: 15, marginTop: 12 }}>{form.title || 'Tumhara Ad Title'}</Text><Text style={{ color: C.sub, fontSize: 13, marginTop: 4, lineHeight: 18 }}>{form.desc || 'Description'}</Text><View style={{ backgroundColor: PURPLE, paddingVertical: 11, borderRadius: 10, alignItems: 'center', marginTop: 12 }}><Text style={{ color: '#fff', fontWeight: '800' }}>{form.cta}</Text></View></View>}
        </View>)}
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 22 }}>
          {step > 1 && <Pressable onPress={() => setStep(step - 1)} style={[styles.nextBtn, { backgroundColor: C.cardUp, flex: 1 }]}><Text style={{ color: C.title, fontWeight: '800' }}>Back</Text></Pressable>}
          {step < 3 ? <Pressable onPress={() => { if (step === 1) { if (!form.title.trim() || !form.company.trim() || !form.desc.trim()) { showToast('Details Bharo', 'Title, Company aur Description chahiye.'); return; } if (!hasMedia) { showToast('Media Select Karo!', 'Gallery se Video / Photo chuno.'); return; } if (isShorts && finalMedia?.kind !== 'video') { showToast('Shorts Ke Liye Video Chahiye!', 'Shorts me Photo nahi chalega, Video chuno.'); return; } } setStep(step + 1); }} style={[styles.nextBtn, { flex: 2, backgroundColor: step === 1 && !canGoNext1 ? C.border : PURPLE }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{step === 1 && !canGoNext1 ? 'Pehle Media Chuno ↑' : 'Next'}</Text><Ionicons name="arrow-forward" size={18} color="#fff" /></Pressable>
            : <Pressable onPress={createAd} style={[styles.nextBtn, { flex: 2, backgroundColor: isCurrentVoxo ? GREEN : GREEN }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{isCurrentVoxo ? '🚀 Publish VOXO Ad - FREE Forever' : '🚀 FREE Publish Ad - 0 Rs Abhi'}</Text></Pressable>}
        </View>
        {!isCurrentVoxo && !isUpiConnected && step === 3 && <Pressable onPress={() => setShowUpi(true)} style={{ alignItems: 'center', marginTop: 12 }}><Text style={{ color: '#F59E0B', fontWeight: '800' }}>⚠️ UPI Connect Karo - Nahi toh Ad Paused Rahega → Tap Karo</Text></Pressable>}
      </ScrollView>
      <ToastView /><DeleteModal /><UpiModal />
    </SafeAreaView>
  );

  if (view === 'detail' && selectedAd) return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}><Galaxy />
      <Header title="Ad Details" onBack={() => { setView('dashboard'); setPlaying(false); }} right={<Pressable onPress={() => askDelete(selectedAd)} style={[styles.iconBtn, { backgroundColor: C.card, borderColor: C.border }]}><Ionicons name="trash-outline" size={18} color="#FF6B6B" /></Pressable>} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}><View style={[styles.miniBadgeBig, { backgroundColor: selectedAd.placement === 'Shorts' ? '#EC4899' : PURPLE }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{selectedAd.placement === 'Shorts' ? 'SHORTS AD 🔥' : 'FEED AD'}</Text></View><View style={[styles.miniBadgeBig, { backgroundColor: C.card }]}><Text style={{ color: C.title, fontWeight: '700', fontSize: 12 }}>{selectedAd.type}</Text></View>{isVoxoCompany(selectedAd.company) && <View style={[styles.miniBadgeBig, { backgroundColor: GREEN }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>VOXO FREE</Text></View>}</View>
        <View style={{ marginTop: 2 }}>{selectedAd.placement === 'Shorts' ? <ShortsMediaView ad={selectedAd} title={selectedAd.title} company={selectedAd.company} desc={selectedAd.desc} cta="Shop Now" height={520} /> : <FeedMediaView ad={selectedAd} height={210} />}</View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 16 }}><Text style={{ color: C.title, fontSize: 19, fontWeight: '900', flex: 1, lineHeight: 24 }}>{selectedAd.title}</Text><StatusPill status={selectedAd.status} /></View>
        <Text style={{ color: C.sub, marginTop: 6 }}>{selectedAd.company} • {selectedAd.type} • {selectedAd.placement} • {selectedAd.city} • {selectedAd.age}</Text>
        <Text style={{ color: C.title, lineHeight: 20, marginTop: 10 }}>{selectedAd.desc}</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          <View style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border, flex: 1 }]}><Text style={[styles.statNum, { color: C.title }]}>{isVoxoCompany(selectedAd.company) ? 'Rs 0' : `Rs ${selectedAd.spent.toLocaleString('en-IN')}`}</Text><Text style={[styles.statLabel, { color: C.sub }]}>{isVoxoCompany(selectedAd.company) ? 'VOXO FREE - No Charge' : `Spent / Rs ${selectedAd.budget.toLocaleString('en-IN')} Limit`}</Text></View>
          <View style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border, flex: 1 }]}><Text style={[styles.statNum, { color: C.title }]}>{fmt(selectedAd.views)}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Views</Text></View>
          <View style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border, flex: 1 }]}><Text style={[styles.statNum, { color: C.title }]}>{fmt(selectedAd.clicks)}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Clicks • {selectedAd.ctr}</Text></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 18 }}>
          <Pressable onPress={() => { toggleStatus(selectedAd.id); setSelectedAd(p => ({ ...p, status: p.status === 'Active' ? 'Paused' : p.status === 'Paused' ? 'Active' : p.status })); }} style={[styles.nextBtn, { flex: 1, backgroundColor: selectedAd.status === 'Active' ? '#2A2A0A' : GREEN }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{selectedAd.status === 'Active' ? 'Pause Ad' : 'Resume Ad'}</Text></Pressable>
          <Pressable onPress={() => setView('insights')} style={[styles.nextBtn, { flex: 1, backgroundColor: C.cardUp }]}><Text style={{ color: C.title, fontWeight: '800' }}>Insights</Text></Pressable>
        </View>
        <Pressable onPress={() => simulateViews(selectedAd)} style={[styles.nextBtn, { backgroundColor: isVoxoCompany(selectedAd.company) ? GREEN : PURPLE, marginTop: 12 }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{isVoxoCompany(selectedAd.company) ? 'Test: +1000 Views FREE' : 'Test: +1000 Views Dekho (Rs 80 katega)'}</Text></Pressable>
      </ScrollView>
      <ToastView /><DeleteModal /><UpiModal />
    </SafeAreaView>
  );

  if (view === 'insights') return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}><Galaxy />
      <Header title="Insights" onBack={() => setView('dashboard')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        <Text style={{ color: C.title, fontSize: 19, fontWeight: '900', marginTop: 4 }}>Last 7 Days Performance</Text>
        <Text style={{ color: C.sub, marginTop: 4 }}>Feed vs Shorts - Kaun jyada chala?</Text>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
          <View style={[styles.statCard, { backgroundColor: C.card, borderColor: PURPLE, flex: 1 }]}><Text style={{ color: PURPLE, fontWeight: '800', fontSize: 12 }}>FEED ADS</Text><Text style={[styles.statNum, { color: C.title }]}>1.9L Views</Text><Text style={[styles.statLabel, { color: C.sub }]}>5.1% CTR</Text></View>
          <View style={[styles.statCard, { backgroundColor: C.card, borderColor: '#EC4899', flex: 1 }]}><Text style={{ color: '#EC4899', fontWeight: '800', fontSize: 12 }}>SHORTS ADS 🔥</Text><Text style={[styles.statNum, { color: C.title }]}>3.4L Views</Text><Text style={[styles.statLabel, { color: C.sub }]}>7.8% CTR • 2x Better!</Text></View>
        </View>
        <View style={[styles.graphCard, { backgroundColor: C.card, borderColor: C.border }]}>{[40, 65, 50, 85, 70, 95, 60].map((h, i) => (<View key={i} style={{ alignItems: 'center', gap: 6, flex: 1 }}><View style={{ height: 110, justifyContent: 'flex-end' }}><View style={{ width: 22, height: h, backgroundColor: i === 5 ? GREEN : PURPLE, borderRadius: 6 }} /></View><Text style={{ color: C.sub, fontSize: 10 }}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</Text></View>))}</View>
      </ScrollView>
      <ToastView />
    </SafeAreaView>
  );

  if (view === 'billing') return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}><Galaxy />
      <Header title="Billing & Wallet" onBack={() => setView('dashboard')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        {/* ✅ UPI CARD - Sabse upar */}
        <Pressable onPress={() => setShowUpi(true)} style={[styles.walletCard, { backgroundColor: isUpiConnected ? '#0F2A1A' : C.card, borderColor: isUpiConnected ? GREEN : C.border }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View><Text style={{ color: isUpiConnected ? GREEN : C.title, fontSize: 12, fontWeight: '800' }}>{isUpiConnected ? 'UPI CONNECTED ✓' : 'UPI NOT CONNECTED'}</Text><Text style={{ color: C.title, fontSize: 16, fontWeight: '900', marginTop: 4 }}>{isUpiConnected ? upiId : 'UPI Jodo - Tabhi Ad Chalega'}</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{isUpiConnected ? 'View pe paisa isi se katega' : 'Voxo ke liye UPI ki jarurat nahi hai'}</Text></View>
            <Ionicons name={isUpiConnected ? 'checkmark-circle' : 'card'} size={32} color={isUpiConnected ? GREEN : PURPLE} />
          </View>
        </Pressable>
        <View style={[styles.walletCard, { backgroundColor: C.card, borderColor: PURPLE, marginTop: 14 }]}><Text style={{ color: PURPLE, fontSize: 12, fontWeight: '800' }}>WALLET BALANCE</Text><Text style={{ color: C.title, fontSize: 32, fontWeight: '900', marginTop: 8 }}>Rs {wallet.toLocaleString('en-IN')}</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 4 }}>Ad banane pe 0 Rs. View pe Rs 0.08 / view. Voxo = 0 Rs hamesha.</Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 18 }}>
            <Pressable onPress={() => { if (!isUpiConnected) { showToast('Pehle UPI Jodo', 'Recharge ke liye UPI Connect karo.'); setShowUpi(true); return; } setWallet(w => w + 5000); setTxns(p => [{ id: 't' + Date.now(), label: 'Wallet Recharge - UPI ' + upiId, amount: 5000, type: 'credit', date: 'Today' }, ...p]); showToast('Recharge Done', `Rs 5000 wallet me add - ${upiId}`); }} style={[styles.nextBtn, { flex: 1, backgroundColor: PURPLE }]}><Text style={{ color: '#fff', fontWeight: '800' }}>+ Add Rs 5000 - UPI</Text></Pressable>
            <Pressable onPress={() => showToast('Invoice', 'GST Invoice email pe bhej diya gaya')} style={[styles.nextBtn, { flex: 1, backgroundColor: C.cardUp }]}><Text style={{ color: C.title, fontWeight: '800' }}>Invoice</Text></Pressable>
          </View>
        </View>
        <Text style={[styles.section, { color: C.title }]}>Transaction History</Text>
        {txns.map(t => (<View key={t.id} style={[styles.txnRow, { backgroundColor: C.card, borderColor: C.border }]}><View style={[styles.txnIcon, { backgroundColor: t.type === 'credit' ? '#0F2A1A' : '#2A1111' }]}><Ionicons name={t.type === 'credit' ? 'arrow-down' : 'arrow-up'} size={18} color={t.type === 'credit' ? GREEN : '#FF6B6B'} /></View><View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '700' }} numberOfLines={1}>{t.label}</Text><Text style={{ color: C.sub, fontSize: 12 }}>{t.date}</Text></View><Text style={{ color: t.type === 'credit' ? GREEN : '#FF6B6B', fontWeight: '800' }}>{t.type === 'credit' ? '+' : '-'} Rs {t.amount.toLocaleString('en-IN')}</Text></View>))}
      </ScrollView>
      <ToastView /><UpiModal />
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}><Galaxy />
      <Header title="Ads Manager" onBack={() => navigation.goBack()} right={<Pressable onPress={() => setView('billing')} style={[styles.iconBtn, { backgroundColor: C.card, borderColor: C.border }]}><Ionicons name="wallet-outline" size={20} color={C.title} /></Pressable>} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        {/* ✅ UPI BANNER - Upar hi dikhega */}
        {!isUpiConnected ? (
          <Pressable onPress={() => setShowUpi(true)} style={[styles.tipBox, { backgroundColor: '#2A220A', borderColor: '#F59E0B', marginTop: 4 }]}>
            <Ionicons name="card" size={22} color="#F59E0B" />
            <View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800', fontSize: 14 }}>UPI Connect Karo - Ad Live Karne Ke Liye</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>Voxo ke liye jarurat nahi hai. Baki sab ke liye UPI chahiye, warna Ad Paused rahega. Tap karo →</Text></View>
          </Pressable>
        ) : (
          <View style={[styles.tipBox, { backgroundColor: '#0F2A1A', borderColor: GREEN, marginTop: 4 }]}>
            <Ionicons name="checkmark-circle" size={22} color={GREEN} />
            <View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800', fontSize: 14 }}>UPI Connected ✓ {upiId}</Text><Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>Wallet: Rs {wallet.toLocaleString('en-IN')} • View pe Rs 0.08 katega</Text></View>
            <Pressable onPress={() => setShowUpi(true)}><Text style={{ color: PURPLE, fontWeight: '800' }}>Change</Text></Pressable>
          </View>
        )}

        <View style={[styles.topCard, { backgroundColor: C.card, borderColor: C.border, marginTop: 14 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: PURPLE, fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>NEXO ADS • FOR BUSINESS • FREE START</Text><Text style={{ color: C.title, fontSize: 22, fontWeight: '900', marginTop: 8 }}>Grow Your Business</Text><Text style={{ color: C.sub, fontSize: 13, marginTop: 6, lineHeight: 18 }}>Feed + Shorts - Dono jagah Ad chalao. FREE Publish, Paise sirf View pe. Voxo FREE.</Text></View>
            <View style={{ backgroundColor: C.cardUp, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, flexShrink: 0 }}><Text style={{ color: C.title, fontSize: 11, fontWeight: '800' }}>Wallet: Rs {wallet.toLocaleString('en-IN')}</Text></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
            <Pressable onPress={() => { setStep(1); setView('create'); }} style={[styles.nextBtn, { flex: 1, backgroundColor: PURPLE }]}><Ionicons name="add" size={20} color="#fff" /><Text style={{ color: '#fff', fontWeight: '800' }}>Create Ad - FREE</Text></Pressable>
            <Pressable onPress={() => setView('insights')} style={[styles.nextBtn, { flex: 1, backgroundColor: C.cardUp }]}><Ionicons name="analytics-outline" size={18} color={C.title} /><Text style={{ color: C.title, fontWeight: '800' }}>Insights</Text></Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Pressable onPress={() => { set('placement', 'Shorts'); setStep(1); setView('create'); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#EC4899', paddingVertical: 11, borderRadius: 11 }}><Ionicons name="play-circle" size={18} color="#fff" /><Text style={{ color: '#fff', fontWeight: '800' }}>Create Shorts Ad 🔥</Text></Pressable>
            <Pressable onPress={() => { set('placement', 'Feed'); setStep(1); setView('create'); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.cardUp, paddingVertical: 11, borderRadius: 11, borderWidth: 1, borderColor: C.border }}><Ionicons name="home" size={18} color={C.title} /><Text style={{ color: C.title, fontWeight: '800' }}>Create Feed Ad</Text></Pressable>
          </View>
        </View>
        <Text style={[styles.section, { color: C.title }]}>Overview - Total</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border, flex: 1 }]}><Ionicons name="wallet" size={20} color={PURPLE} /><Text style={[styles.statNum, { color: C.title }]}>Rs {totalSpent.toLocaleString('en-IN')}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Total Spent (Voxo 0)</Text></View>
          <View style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border, flex: 1 }]}><Ionicons name="eye" size={20} color={GREEN} /><Text style={[styles.statNum, { color: C.title }]}>{fmt(totalViews)}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Views</Text></View>
          <View style={[styles.statCard, { backgroundColor: C.card, borderColor: C.border, flex: 1 }]}><Ionicons name="mouse" size={20} color="#F59E0B" /><Text style={[styles.statNum, { color: C.title }]}>{fmt(totalClicks)}</Text><Text style={[styles.statLabel, { color: C.sub }]}>Clicks • {avgCTR} CTR</Text></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 20, alignItems: 'center' }}>
          <View style={[styles.searchBox, { backgroundColor: C.card, borderColor: C.border }]}><Ionicons name="search" size={18} color={C.sub} /><TextInput value={search} onChangeText={setSearch} placeholder="Search ads..." placeholderTextColor={C.sub} style={{ flex: 1, color: C.title, fontSize: 14 }} /></View>
          <Pressable onPress={() => setView('billing')} style={[styles.iconBtn, { backgroundColor: C.card, borderColor: C.border }]}><Ionicons name="receipt-outline" size={18} color={C.title} /></Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginTop: 14, paddingBottom: 2 }}>
          {['All', 'Active', 'Paused', 'Completed'].map(f => (<Pressable key={f} onPress={() => setFilter(f)} style={[styles.chip, { backgroundColor: C.card, borderColor: C.border }, filter === f && { backgroundColor: PURPLE, borderColor: PURPLE }]}><Text style={{ color: C.title, fontWeight: '700', fontSize: 13 }}>{f}</Text></Pressable>))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginTop: 10 }}>
          {['All', 'Feed', 'Shorts'].map(f => (<Pressable key={f} onPress={() => setPlaceFilter(f)} style={[styles.chip, { backgroundColor: C.card, borderColor: C.border }, placeFilter === f && { backgroundColor: f === 'Shorts' ? '#EC4899' : PURPLE, borderColor: f === 'Shorts' ? '#EC4899' : PURPLE }]}><Text style={{ color: C.title, fontWeight: '700', fontSize: 13 }}>{f === 'All' ? 'All Placements' : f === 'Shorts' ? 'Shorts Ads 🔥' : 'Feed Ads'}</Text></Pressable>))}
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 }}>
          <Text style={[styles.section, { color: C.title, marginTop: 0 }]}>My Campaigns ({filteredAds.length})</Text>
          <Pressable onPress={() => { setStep(1); setView('create'); }}><Text style={{ color: PURPLE, fontWeight: '800' }}>+ New Ad - FREE</Text></Pressable>
        </View>
        {filteredAds.length === 0 && <View style={{ alignItems: 'center', padding: 20 }}><Text style={{ color: C.sub }}>Koi Ad nahi mila. Naya Ad banao - FREE hai.</Text></View>}
        {filteredAds.map(a => <AdRow key={a.id} a={a} />)}
        <View style={[styles.infoBox, { backgroundColor: C.lightPurple, borderColor: PURPLE }]}><Ionicons name="information-circle" size={20} color={PURPLE} /><Text style={{ color: C.title, fontSize: 12, lineHeight: 18, flex: 1 }}>Feed Ad Home me dikhega. Shorts Ad Shorts page me Full Screen chalega. Voxo = FREE Forever. Baki = UPI + Rs 0.08 / view.</Text></View>
      </ScrollView>
      <ToastView /><DeleteModal /><UpiModal />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  nebula1: { position: 'absolute', top: -80, left: -80, width: 280, height: 280, borderRadius: 140 },
  nebula2: { position: 'absolute', top: 320, right: -100, width: 300, height: 300, borderRadius: 150 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, zIndex: 2 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitle: { fontSize: 19, fontWeight: '800', flex: 1, textAlign: 'center' },
  topCard: { borderWidth: 1, borderRadius: 18, padding: 16, marginTop: 4 },
  section: { fontSize: 17, fontWeight: '800', marginTop: 20, marginBottom: 12 },
  statCard: { borderWidth: 1, borderRadius: 14, padding: 13, gap: 5 },
  statNum: { fontSize: 16, fontWeight: '900' },
  statLabel: { fontSize: 11 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 46 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 18 },
  adCard: { borderWidth: 1, borderRadius: 18, padding: 15, marginBottom: 14 },
  adThumb: { width: 72, height: 72, borderRadius: 12 },
  adTitle: { fontSize: 15, fontWeight: '800', flex: 1, flexShrink: 1, lineHeight: 20 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, flexShrink: 0 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  smallBtn: { paddingVertical: 11, borderRadius: 10 },
  infoBox: { flexDirection: 'row', gap: 10, borderWidth: 1, borderRadius: 12, padding: 13, marginTop: 10 },
  label: { fontSize: 15, fontWeight: '700', marginTop: 20, marginBottom: 10 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 50, fontSize: 15 },
  stepBar: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12 },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tipBox: { flexDirection: 'row', gap: 10, borderWidth: 1, borderRadius: 12, padding: 13, marginTop: 18 },
  goalCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 13, marginBottom: 12 },
  goalIcon: { width: 42, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  estimateCard: { borderWidth: 1, borderRadius: 14, padding: 15, marginTop: 18 },
  previewCard: { borderWidth: 1, borderRadius: 14, padding: 13 },
  nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  darkCard: { borderRadius: 20, padding: 20, alignItems: 'center', borderWidth: 1 },
  graphCard: { flexDirection: 'row', gap: 8, borderWidth: 1, borderRadius: 16, padding: 15, marginTop: 14 },
  walletCard: { borderWidth: 1, borderRadius: 18, padding: 17, marginTop: 4 },
  txnRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, padding: 13, marginBottom: 12 },
  txnIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  mediaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 12 },
  mediaThumb: { width: 64, height: 64, borderRadius: 10, flexShrink: 0 },
  playBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  playBtnBig: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  toast: { position: 'absolute', bottom: 20, left: 16, right: 16, borderWidth: 1, borderRadius: 14, padding: 14, flexDirection: 'row', gap: 12, alignItems: 'center', zIndex: 100 },
  toastIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  requiredPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  galleryBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 14, padding: 14 },
  galleryIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  selectedBox: { backgroundColor: '#0F2A1A', borderWidth: 1, borderColor: GREEN, borderRadius: 14, padding: 13, marginTop: 14 },
  removeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#FF6B6B', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  warnBox: { flexDirection: 'row', gap: 10, backgroundColor: '#2A220A', borderWidth: 1, borderColor: '#F59E0B', borderRadius: 12, padding: 12, marginTop: 14 },
  placeCard: { flex: 1, borderWidth: 1.5, borderRadius: 16, padding: 14 },
  placeIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  miniBadge: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  miniBadgeBig: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  shortAction: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  shortAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  followBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
});
