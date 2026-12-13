// FILE NAME: EarnRewardsFlow.js
// LOCATION: screens/EarnRewardsFlow.js
// PAGES IN 1 FILE: 1. Earn Home, 2. Watch & Earn, 3. Gift Store, 4. Redeem (UPI + Code), 5. History
// COIN RATE: 1 Coin = 1 Paisa, 1 Video = 5 Coin, 1000 Coin = Rs 10, Daily Limit 20 Video

import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert, Modal, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

// ✅ Helper - Dark / Light pata karne ke liye
const getDarkFromBg = (bg) => {
  if (!bg || typeof bg !== 'string') return false;
  const hex = bg.replace('#', '');
  if (hex.length < 6) return false;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
};

const GIFTS = [
  { id: '1', name: 'Heart', icon: 'heart', coin: 10, rs: '₹0.10' },
  { id: '2', name: 'Rose', icon: 'rose', coin: 50, rs: '₹0.50' },
  { id: '3', name: 'Fire', icon: 'flame', coin: 100, rs: '₹1' },
  { id: '4', name: 'Diamond', icon: 'diamond', coin: 1000, rs: '₹10' },
  { id: '5', name: 'Crown', icon: 'trophy', coin: 5000, rs: '₹50' },
];

const VIDEOS = [
  { id: '1', title: 'Raipur ka Best Street Food', creator: 'Arjun Verma', thumb: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=80', views: '1.2M' },
  { id: '2', title: 'Manali Trip - Full Vlog', creator: 'Diya Patel', thumb: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&q=80', views: '850K' },
  { id: '3', title: 'Sunset Love Story', creator: 'Rohan Mehta', thumb: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80', views: '2.1M' },
];

export default function EarnRewardsFlow({ navigation }) {
  // ✅ THEME FIX - Home ka real colour yaha aayega
  const theme = useTheme() || {};
  const themeC = theme?.C || {};
  const dark =
    theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ??
    (theme?.mode === 'dark' || theme?.theme === 'dark' ? true :
     theme?.mode === 'light' || theme?.theme === 'light' ? false :
     getDarkFromBg(themeC?.bg));

  const DS = {
    bg: dark ? '#050508' : '#FFFFFF',
    card: dark ? '#12121A' : '#F2F2F7',
    card2: dark ? '#1A1A26' : '#FFFFFF',
    border: dark ? '#23232E' : '#E0E0E8',
    purple: themeC?.purple ?? '#7C3AED',
    purpleLight: themeC?.purple2 ?? themeC?.lightPurple ?? themeC?.purple ?? '#A78BFA',
    purpleSoft: dark ? '#1E1B2E' : '#EDE9FE',
    text: dark ? '#FFFFFF' : '#111111',
    sub: dark ? '#9C9CA8' : '#666666',
    inputBg: dark ? '#1A1A26' : '#F1F1F5',
    inputBorder: dark ? '#23232E' : '#E2E2EA',
    green: '#34C759',
    red: '#FF3B30',
    gold: '#FFB800',
  };

  // ✅ SAB PAGE 1 HI FILE ME - page state se badlega
  const [page, setPage] = useState('home'); // home | watch | gift | redeem | history
  const [coins, setCoins] = useState(850);
  const [todayEarned, setTodayEarned] = useState(35);
  const [todayCount, setTodayCount] = useState(7);
  const [watchProgress, setWatchProgress] = useState(0);
  const [watchingVideo, setWatchingVideo] = useState(null);
  const [history, setHistory] = useState([
    { id: '1', title: 'Video Dekha - +5 Coin', coin: '+5', time: 'Aaj, 10:30 AM', type: 'earn' },
    { id: '2', title: 'Gift Bheja - Rose', coin: '-50', time: 'Kal, 8:15 PM', type: 'gift' },
    { id: '3', title: 'Video Dekha - +5 Coin', coin: '+5', time: 'Kal, 7:00 PM', type: 'earn' },
  ]);

  // Redeem states
  const [upiId, setUpiId] = useState('');
  const [redeemAmount, setRedeemAmount] = useState(1000);
  const [redeemCode, setRedeemCode] = useState('');
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [selectedGift, setSelectedGift] = useState(null);

  const DAILY_LIMIT = 20;
  const DAILY_MAX_COIN = 100;
  const MIN_REDEEM = 1000;

  const rs = (c) => (c / 100).toFixed(2);

  // ✅ VIDEO DEKH KE COIN
  const startWatch = (video) => {
    if (todayCount >= DAILY_LIMIT) {
      Alert.alert('Limit Full', 'Aaj ka 20 Video ka limit khatam. Kal phir aana!');
      return;
    }
    setWatchingVideo(video);
    setWatchProgress(0);
    setPage('watch');
    let p = 0;
    const timer = setInterval(() => {
      p += 20;
      setWatchProgress(p);
      if (p >= 100) {
        clearInterval(timer);
        setCoins(prev => prev + 5);
        setTodayEarned(prev => prev + 5);
        setTodayCount(prev => prev + 1);
        setHistory(prev => [{ id: `h_${Date.now()}`, title: `Video Dekha - ${video.title.slice(0, 20)}`, coin: '+5', time: 'Abhi', type: 'earn' }, ...prev]);
        Alert.alert('🎉 +5 Coin Mil Gaye!', `Total Coin: ${coins + 5} = ₹${rs(coins + 5)}`);
        setPage('home');
      }
    }, 1000);
  };

  // ✅ GIFT BHEJNA
  const sendGift = () => {
    if (!selectedGift) return;
    if (coins < selectedGift.coin) {
      Alert.alert('Coin Kam Hai', `Tujhe ${selectedGift.coin} Coin chahiye. Video dekh ke kama!`);
      return;
    }
    setCoins(prev => prev - selectedGift.coin);
    setHistory(prev => [{ id: `h_${Date.now()}`, title: `Gift Bheja - ${selectedGift.name}`, coin: `-${selectedGift.coin}`, time: 'Abhi', type: 'gift' }, ...prev]);
    setShowGiftModal(false);
    Alert.alert('Gift Bhej Diya! ❤️', `${selectedGift.name} Creator ko mil gaya. Creator ko 70% milega.`);
  };

  // ✅ UPI SE REDEEM
  const redeemToUPI = () => {
    if (coins < MIN_REDEEM) {
      Alert.alert('Coin Kam Hai', `Kam se kam 1000 Coin (₹10) chahiye. Tere paas ${coins} Coin hai.`);
      return;
    }
    if (coins < redeemAmount) {
      Alert.alert('Coin Kam Hai', 'Itne coin nahi hai tere paas');
      return;
    }
    if (!upiId.includes('@') || upiId.length < 5) {
      Alert.alert('Galat UPI', 'Sahi UPI ID daal - jaise name@paytm');
      return;
    }
    const code = `NEXO${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    setRedeemCode(code);
    setCoins(prev => prev - redeemAmount);
    setHistory(prev => [{ id: `h_${Date.now()}`, title: `UPI Redeem - ₹${rs(redeemAmount)} to ${upiId}`, coin: `-${redeemAmount}`, time: 'Abhi', type: 'redeem' }, ...prev]);
    setShowRedeemModal(true);
  };

  // ✅ REDEEM CODE BANANA
  const generateCode = () => {
    if (coins < 500) {
      Alert.alert('Coin Kam Hai', 'Code banane ke liye kam se kam 500 Coin chahiye');
      return;
    }
    const code = `GIFT${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    setRedeemCode(code);
    setShowRedeemModal(true);
  };

  const Header = ({ title, onBack }) => (
    <View style={styles.header}>
      <Pressable onPress={onBack} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={DS.text} /></Pressable>
      <Text style={[styles.headerTitle, { color: DS.text }]}>{title}</Text>
      <Pressable onPress={() => setPage('history')} style={styles.backBtn}><Ionicons name="time-outline" size={22} color={DS.text} /></Pressable>
    </View>
  );

  // ============ PAGE 1 - EARN HOME ============
  if (page === 'home') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Earn Rewards" onBack={() => navigation.goBack()} />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.coinCard, { backgroundColor: DS.purple }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: '#fff', fontSize: 13, opacity: 0.9 }}>Total Balance</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <Ionicons name="logo-bitcoin" size={32} color={DS.gold} />
                  <Text style={{ color: '#fff', fontSize: 32, fontWeight: '800' }}>{coins}</Text>
                  <Text style={{ color: '#fff', fontSize: 14, marginTop: 8 }}>Coin</Text>
                </View>
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700', marginTop: 2 }}>= ₹{rs(coins)}</Text>
              </View>
              <View style={[styles.goldBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Ionicons name="trophy" size={20} color={DS.gold} />
                <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>GOLD</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Pressable onPress={() => setPage('redeem')} style={[styles.whiteBtn, { flex: 1 }]}><Text style={{ color: DS.purple, fontWeight: '800' }}>Redeem ₹{rs(coins)}</Text></Pressable>
              <Pressable onPress={() => setPage('gift')} style={[styles.outlineBtn, { flex: 1 }]}><Text style={{ color: '#fff', fontWeight: '800' }}>Gift Bhejo</Text></Pressable>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[styles.sectionTitle, { color: DS.text }]}>Aaj Ka Target</Text>
              <Text style={{ color: DS.purple, fontWeight: '800' }}>{todayCount}/{DAILY_LIMIT} Video</Text>
            </View>
            <View style={{ height: 8, backgroundColor: DS.card2, borderRadius: 4, marginTop: 10, overflow: 'hidden' }}>
              <View style={{ width: `${(todayCount / DAILY_LIMIT) * 100}%`, height: '100%', backgroundColor: DS.purple }} />
            </View>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8 }}>Aaj kamaye: {todayEarned} Coin = ₹{rs(todayEarned)} • Bache: {DAILY_MAX_COIN - todayEarned} Coin</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
              <Ionicons name="information-circle" size={14} color={DS.sub} />
              <Text style={{ color: DS.sub, fontSize: 11 }}>Video Dekho, Coin Kamao • Roz 100 Coin tak</Text>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
            <Text style={[styles.sectionTitle, { color: DS.text }]}>Kaise Kamaye?</Text>
            {[
              { icon: 'play-circle', t: '1. Video Dekho', s: 'Har video pe +5 Coin milega' },
              { icon: 'gift', t: '2. Gift Bhejo', s: 'Creator ko gift bhejo, wo khush hoga' },
              { icon: 'wallet', t: '3. Redeem Karo', s: '1000 Coin = ₹10 UPI me le lo' },
            ].map((x, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 10, marginTop: 10, alignItems: 'center' }}>
                <View style={[styles.iconBox, { backgroundColor: DS.purpleSoft }]}><Ionicons name={x.icon} size={20} color={DS.purple} /></View>
                <View><Text style={{ color: DS.text, fontWeight: '700' }}>{x.t}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{x.s}</Text></View>
              </View>
            ))}
          </View>

          <Text style={[styles.sectionTitle, { color: DS.text, marginTop: 16 }]}>Video Dekho - Coin Kamao</Text>
          {VIDEOS.map(v => (
            <Pressable key={v.id} onPress={() => startWatch(v)} style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 10, flexDirection: 'row', gap: 12 }]}>
              <Image source={{ uri: v.thumb }} style={{ width: 100, height: 70, borderRadius: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: DS.text, fontWeight: '700' }} numberOfLines={2}>{v.title}</Text>
                <Text style={{ color: DS.sub, fontSize: 12, marginTop: 2 }}>{v.creator} • {v.views} views</Text>
                <View style={[styles.coinPill, { backgroundColor: DS.purpleSoft, alignSelf: 'flex-start', marginTop: 6 }]}>
                  <Ionicons name="logo-bitcoin" size={13} color={DS.gold} />
                  <Text style={{ color: DS.purple, fontSize: 11, fontWeight: '800' }}>+5 Coin</Text>
                </View>
              </View>
              <Ionicons name="play-circle" size={32} color={DS.purple} />
            </Pressable>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ============ PAGE 2 - WATCH & EARN ============
  if (page === 'watch') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg, alignItems: 'center', justifyContent: 'center', padding: 20 }]}>
        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, width: '100%', alignItems: 'center', paddingVertical: 28 }]}>
          <Image source={{ uri: watchingVideo?.thumb }} style={{ width: '100%', height: 180, borderRadius: 14 }} />
          <Text style={[styles.bigTitle, { color: DS.text }]}>{watchingVideo?.title}</Text>
          <Text style={{ color: DS.sub, marginTop: 4 }}>{watchingVideo?.creator}</Text>
          <Text style={{ color: DS.purple, fontWeight: '800', marginTop: 12 }}>Video Dekh Rahe Ho... {watchProgress}%</Text>
          <View style={{ width: '100%', height: 8, backgroundColor: DS.card2, borderRadius: 4, marginTop: 10, overflow: 'hidden' }}>
            <View style={{ width: `${watchProgress}%`, height: '100%', backgroundColor: DS.purple }} />
          </View>
          <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8 }}>Khatam hote hi +5 Coin mil jayega</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ============ PAGE 3 - GIFT STORE ============
  if (page === 'gift') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Gift Bhejo" onBack={() => setPage('home')} />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, alignItems: 'center' }]}>
            <Text style={{ color: DS.sub }}>Tera Balance</Text>
            <Text style={{ color: DS.text, fontSize: 28, fontWeight: '800', marginTop: 4 }}>{coins} Coin = ₹{rs(coins)}</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: DS.text, marginTop: 14 }]}>Gift Chuno - Creator Ko 70% Milega</Text>
          {GIFTS.map(g => (
            <Pressable key={g.id} onPress={() => { setSelectedGift(g); setShowGiftModal(true); }} style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
              <View style={[styles.iconBox, { backgroundColor: DS.purpleSoft, width: 48, height: 48, borderRadius: 24 }]}><Ionicons name={g.icon} size={24} color={DS.purple} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: DS.text, fontWeight: '800', fontSize: 16 }}>{g.name}</Text><Text style={{ color: DS.sub, fontSize: 12 }}>{g.coin} Coin • {g.rs}</Text></View>
              <Pressable onPress={() => { setSelectedGift(g); setShowGiftModal(true); }} style={[styles.smallBtn, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Bhejo</Text></Pressable>
            </Pressable>
          ))}
        </ScrollView>
        <Modal visible={showGiftModal} transparent animationType="slide">
          <View style={styles.modalBg}><View style={[styles.modalCard, { backgroundColor: DS.card }]}>
            <Text style={[styles.sectionTitle, { color: DS.text }]}>Gift Confirm Karo?</Text>
            <Text style={{ color: DS.sub, marginTop: 6 }}>{selectedGift?.name} - {selectedGift?.coin} Coin = {selectedGift?.rs}{'\n'}Creator ko 70% milega, App ko 30%</Text>
            <Pressable onPress={sendGift} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16 }]}><Text style={styles.bigBtnText}>Confirm - Gift Bhejo</Text></Pressable>
            <Pressable onPress={() => setShowGiftModal(false)} style={[styles.bigBtn, { backgroundColor: DS.card2, marginTop: 10 }]}><Text style={[styles.bigBtnText, { color: DS.text }]}>Cancel</Text></Pressable>
          </View></View>
        </Modal>
      </SafeAreaView>
    );
  }

  // ============ PAGE 4 - REDEEM (UPI + CODE) ============
  if (page === 'redeem') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="Redeem - Paisa Lo" onBack={() => setPage('home')} />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, alignItems: 'center' }]}>
            <Text style={{ color: DS.sub }}>Tera Balance</Text>
            <Text style={{ color: DS.text, fontSize: 28, fontWeight: '800' }}>{coins} Coin</Text>
            <Text style={{ color: DS.green, fontWeight: '800', marginTop: 2 }}>= ₹{rs(coins)}</Text>
            <Text style={{ color: coins >= MIN_REDEEM ? DS.green : DS.red, fontSize: 12, marginTop: 6 }}>{coins >= MIN_REDEEM ? '✅ Redeem kar sakte ho!' : `❌ Kam se kam 1000 Coin chahiye, ${MIN_REDEEM - coins} aur chahiye`}</Text>
          </View>

          <Text style={[styles.sectionTitle, { color: DS.text, marginTop: 16 }]}>Kitna Redeem Karna Hai?</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            {[1000, 5000, 10000].map(a => (
              <Pressable key={a} onPress={() => setRedeemAmount(a)} style={[styles.chip, { backgroundColor: redeemAmount === a ? DS.purple : DS.card2, borderColor: redeemAmount === a ? DS.purple : DS.border }]}>
                <Text style={{ color: redeemAmount === a ? '#fff' : DS.text, fontWeight: '800', fontSize: 12 }}>{a} Coin = ₹{rs(a)}</Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 14 }]}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Ionicons name="wallet" size={20} color={DS.purple} /><Text style={[styles.sectionTitle, { color: DS.text, marginBottom: 0 }]}>UPI Se Paisa Lo</Text></View>
            <TextInput placeholder="UPI ID - jaise arjun@paytm" placeholderTextColor={DS.sub} value={upiId} onChangeText={setUpiId} style={[styles.input, { backgroundColor: DS.inputBg, borderColor: DS.inputBorder, color: DS.text, marginTop: 12 }]} />
            <Text style={{ color: DS.sub, fontSize: 11, marginTop: 6 }}>Paisa 24 ghante me UPI me aa jayega</Text>
            <Pressable onPress={redeemToUPI} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 12 }]}><Text style={styles.bigBtnText}>Redeem ₹{rs(redeemAmount)} to UPI</Text></Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Ionicons name="ticket" size={20} color={DS.purple} /><Text style={[styles.sectionTitle, { color: DS.text, marginBottom: 0 }]}>Redeem Code Banao</Text></View>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8 }}>Code bana ke dost ko de do, wo apne app me daal ke coin le lega. 500 Coin se code banega.</Text>
            <Pressable onPress={generateCode} style={[styles.bigBtn, { backgroundColor: DS.card2, marginTop: 12 }]}><Text style={[styles.bigBtnText, { color: DS.text }]}>🎁 Code Banao - 500 Coin</Text></Pressable>
            {redeemCode ? <View style={[styles.codeBox, { backgroundColor: DS.purpleSoft, marginTop: 12 }]}><Text style={{ color: DS.purple, fontSize: 20, fontWeight: '800', textAlign: 'center', letterSpacing: 2 }}>{redeemCode}</Text><Text style={{ color: DS.sub, fontSize: 11, textAlign: 'center', marginTop: 4 }}>Ye code copy karke dost ko bhejo</Text></View> : null}
          </View>
        </ScrollView>

        <Modal visible={showRedeemModal} transparent animationType="slide">
          <View style={styles.modalBg}><View style={[styles.modalCard, { backgroundColor: DS.card, alignItems: 'center' }]}>
            <View style={[styles.bigIcon, { backgroundColor: dark ? '#0F2A1A' : '#DFF5E5' }]}><Ionicons name="checkmark-circle" size={56} color={DS.green} /></View>
            <Text style={[styles.bigTitle, { color: DS.text }]}>Redeem Ho Gaya! 🎉</Text>
            <Text style={{ color: DS.sub, textAlign: 'center', marginTop: 6 }}>₹{rs(redeemAmount)} UPI {upiId} pe bhej diya.{'\n'}Code: {redeemCode}</Text>
            <Pressable onPress={() => { setShowRedeemModal(false); setPage('home'); }} style={[styles.bigBtn, { backgroundColor: DS.purple, width: '100%', marginTop: 16 }]}><Text style={styles.bigBtnText}>Done</Text></Pressable>
          </View></View>
        </Modal>
      </SafeAreaView>
    );
  }

  // ============ PAGE 5 - HISTORY ============
  if (page === 'history') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <Header title="History" onBack={() => setPage('home')} />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {history.map(h => (
            <View key={h.id} style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              <View style={{ flex: 1 }}><Text style={{ color: DS.text, fontWeight: '700' }}>{h.title}</Text><Text style={{ color: DS.sub, fontSize: 12, marginTop: 2 }}>{h.time}</Text></View>
              <Text style={{ color: h.coin.startsWith('+') ? DS.green : DS.red, fontWeight: '800', fontSize: 16 }}>{h.coin} Coin</Text>
            </View>
          ))}
          {history.length === 0 ? <Text style={{ color: DS.sub, textAlign: 'center', marginTop: 20 }}>Abhi koi history nahi hai</Text> : null}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', flex: 1, textAlign: 'center' },
  coinCard: { borderRadius: 18, padding: 16 },
  goldBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignItems: 'center', height: 40, justifyContent: 'center' },
  whiteBtn: { backgroundColor: '#fff', paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  outlineBtn: { borderWidth: 1, borderColor: '#fff', paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  coinPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, borderWidth: 1 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  bigBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  smallBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  bigTitle: { fontSize: 18, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  bigIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  codeBox: { padding: 14, borderRadius: 12 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 30 },
});
