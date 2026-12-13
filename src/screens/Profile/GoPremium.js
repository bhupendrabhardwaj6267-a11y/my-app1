import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, Alert, Switch, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
// ✅ FIX 1 - ThemeStore hata diya, ThemeContext lagaya - Ab Home jaisa hi theme hoga
import { useTheme } from '../../context/ThemeContext';
import { getLanguage, subscribeLanguage } from '../../LanguageStore';
import { getProfile, subscribeProfile } from '../../ProfileStore';

const TEXT = {
  en: {
    title: 'Nexo Premium', subtitle: 'Unlock The Full Power of Nexo',
    heroBadge: 'PREMIUM', heroTitle: 'Go Beyond Infinity', heroSub: 'No Ads. Blue Tick. Full HD. Priority Everything.',
    currentPlan: 'You are on Free Plan',
    benefitsTitle: 'Why Premium?', benefitsSub: '6 reasons to upgrade today',
    compareTitle: 'Free vs Premium', compareSub: 'See what you are missing',
    planTitle: 'Choose Your Plan', planSub: 'Cancel anytime. No hidden charges.',
    monthly: 'Monthly', yearly: 'Yearly', bestValue: 'BEST VALUE', save: 'Save 16%',
    perMonth: '/ month', perYear: '/ year',
    payBtn: 'Continue With Premium', secure: 'Secure Payment • Cancel Anytime • Instant Activation',
    faqTitle: 'Frequently Asked Questions',
    already: 'Already Premium? Restore Purchase',
    footer: 'By continuing, you agree to Nexo Premium Terms.',
  },
  hi: { title: 'Nexo Premium', subtitle: 'Unlock The Full Power of Nexo', heroBadge: 'PREMIUM', heroTitle: 'Go Beyond Infinity', heroSub: 'No Ads. Blue Tick. Full HD. Priority Everything.', currentPlan: 'You are on Free Plan', benefitsTitle: 'Why Premium?', benefitsSub: '6 reasons to upgrade today', compareTitle: 'Free vs Premium', compareSub: 'See what you are missing', planTitle: 'Choose Your Plan', planSub: 'Cancel anytime. No hidden charges.', monthly: 'Monthly', yearly: 'Yearly', bestValue: 'BEST VALUE', save: 'Save 16%', perMonth: '/ month', perYear: '/ year', payBtn: 'Continue With Premium', secure: 'Secure Payment • Cancel Anytime • Instant Activation', faqTitle: 'Frequently Asked Questions', already: 'Already Premium? Restore Purchase', footer: 'By continuing, you agree to Nexo Premium Terms.' },
  hinglish: { title: 'Nexo Premium', subtitle: 'Unlock The Full Power of Nexo', heroBadge: 'PREMIUM', heroTitle: 'Go Beyond Infinity', heroSub: 'No Ads. Blue Tick. Full HD. Priority Everything.', currentPlan: 'You are on Free Plan', benefitsTitle: 'Why Premium?', benefitsSub: '6 reasons to upgrade today', compareTitle: 'Free vs Premium', compareSub: 'See what you are missing', planTitle: 'Choose Your Plan', planSub: 'Cancel anytime. No hidden charges.', monthly: 'Monthly', yearly: 'Yearly', bestValue: 'BEST VALUE', save: 'Save 16%', perMonth: '/ month', perYear: '/ year', payBtn: 'Continue With Premium', secure: 'Secure Payment • Cancel Anytime • Instant Activation', faqTitle: 'Frequently Asked Questions', already: 'Already Premium? Restore Purchase', footer: 'By continuing, you agree to Nexo Premium Terms.' },
};

const BENEFITS = [
  { icon: 'checkmark-circle', title: 'Verified Blue Tick', desc: 'Get the official blue tick on your profile. Stand out in every comment and search.', color: '#0EA5E9', tag: 'MOST LOVED' },
  { icon: 'ban', title: 'Zero Ads, Forever', desc: 'No ads in Feed, Reels, or Stories. Pure, clean, distraction-free Nexo.', color: '#FF3B30', tag: 'NO ADS' },
  { icon: 'videocam', title: 'Full HD Uploads', desc: 'Upload photos and videos in Full HD quality. No compression, no blur.', color: '#7C3AED', tag: 'HD QUALITY' },
  { icon: 'eye', title: 'See Story Viewers', desc: 'Know exactly who viewed your story, profile, and reels. Full insights unlocked.', color: '#EC4899', tag: 'INSIGHTS' },
  { icon: 'flash', title: 'Priority Everything', desc: 'Your comments rank higher. Your support tickets are answered first.', color: '#F59E0B', tag: 'PRIORITY' },
  { icon: 'diamond', title: 'Premium Badge & Themes', desc: 'Exclusive gold badge, premium chat themes, and special profile frames.', color: '#EAB308', tag: 'EXCLUSIVE' },
];

const COMPARE = [
  { label: 'Ads in Feed', free: 'Yes', premium: 'No Ads', freeOk: false, premOk: true },
  { label: 'Blue Tick', free: 'No', premium: 'Yes', freeOk: false, premOk: true },
  { label: 'Upload Quality', free: '720p', premium: 'Full HD 1080p', freeOk: false, premOk: true },
  { label: 'Story Viewers List', free: 'Limited', premium: 'Full List', freeOk: false, premOk: true },
  { label: 'Profile Insights', free: 'Basic', premium: 'Advanced', freeOk: false, premOk: true },
  { label: 'Support', free: '48 hrs', premium: 'Instant Priority', freeOk: false, premOk: true },
  { label: 'Custom Themes', free: '2 Themes', premium: 'All Themes', freeOk: false, premOk: true },
];

const FAQS = [
  { q: 'How do I cancel Premium?', a: 'You can cancel anytime from Profile Settings > Premium > Manage Subscription. Your Premium will stay active till the end of your billing period.' },
  { q: 'Will I get a refund?', a: 'If you cancel within 7 days of purchase and have not used Premium features, you are eligible for a full refund. Contact Support for help.' },
  { q: 'Does Premium work on all devices?', a: 'Yes. Your Premium is linked to your Nexo account, not your device. Login anywhere, Premium follows you.' },
  { q: 'What payment methods are supported?', a: 'UPI, Credit Card, Debit Card, Net Banking, and Wallets. All payments are 100% secure and encrypted.' },
  { q: 'Is there a free trial?', a: 'Yes. New users get a 7-day free trial on Yearly plan. No card required to start the trial.' },
];

const TESTIMONIALS = [
  { name: 'Priya Sharma', handle: '@priya', text: 'Blue tick changed everything. My followers grew 3x in one month!', stars: 5 },
  { name: 'Rahul Verma', handle: '@rahulv', text: 'No ads is life changing. Feed feels so clean now. Worth every rupee.', stars: 5 },
  { name: 'Ananya Singh', handle: '@ananya', text: 'HD uploads look insane. My videos finally look professional.', stars: 5 },
];

export default function GoPremium({ navigation }) {
  const { width } = useWindowDimensions();
  const isSmall = width < 360;

  // ✅ FIX 2 - ThemeContext - Dark/Light ab Home jaisa hoga
  const theme = useTheme() || {};
  const themeC = theme?.colors || theme?.C || {};
  const isDark = theme?.isDark ?? theme?.darkMode ?? theme?.dark ?? themeC?.isDark ?? (theme?.mode === 'dark' ? true : false);
  const ACCENT = theme?.accent || themeC?.accent || themeC?.purple || themeC?.primary || '#7C3AED';
  // ✅ FIX 3 - C ab ThemeContext se banega, ThemeStore se nahi
  const C = {
    bg: isDark ? '#050508' : '#FFFFFF',
    card: isDark ? '#12121A' : '#F2F2F7',
    card2: isDark ? '#1A1A26' : '#FFFFFF',
    border: isDark ? '#23232E' : '#E5E5EA',
    text: isDark ? '#FFFFFF' : '#111111',
    sub: isDark ? '#9C9CA8' : '#5A5A5E',
    accent: ACCENT,
  };

  const [lang, setLang] = useState(getLanguage());
  const t = TEXT[lang] || TEXT.en;

  const [plan, setPlan] = useState('yearly');
  const [autoRenew, setAutoRenew] = useState(true);
  const [showPay, setShowPay] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [isPremium, setIsPremium] = useState(false);
  // ✅ FIX 4 - Hardcoded Arjun hata diya, ProfileStore se naam aayega
  const [profileData, setProfileData] = useState(() => { try { return getProfile(); } catch(e){ return {}; } });
  const profileName = profileData?.name || 'Your Name';
  const profileUser = profileData?.username ? '@' + String(profileData.username).replace('@','') : '@username';
  const profileInitial = String(profileName || 'N').charAt(0).toUpperCase();

  useEffect(() => {
    const u2 = subscribeLanguage((l) => setLang(l));
    const u3 = subscribeProfile ? subscribeProfile((p) => { if (p) setProfileData(p); }) : null;
    // ✅ Premium ko phone me save karo - Backend aane tak login ke baad bhi rahega
    AsyncStorage.getItem('@nexo_premium').then(v => { if (v === 'true') setIsPremium(true); }).catch(()=>{});
    return () => { u2 && u2(); u3 && u3(); };
  }, []);

  const price = plan === 'monthly' ? '₹99' : '₹999';
  const priceSub = plan === 'monthly' ? 'per month' : 'per year • 2 Months Free';

  // --- BACKEND PAYMENT HOOK - Yaha backend jodega - ISKO CHHEDA NAHI ---
  const handlePay = () => {
    setShowPay(true);
  };

  const confirmPay = () => {
    // TODO: BACKEND - Yaha Razorpay / Stripe / Play Billing call hoga
    // Example: const order = await createOrder(plan); const result = await openCheckout(order);
    setShowPay(false);
    setTimeout(() => setShowSuccess(true), 300);
  };

  const activatePremium = async () => {
    setIsPremium(true);
    setShowSuccess(false);
    // ✅ Local save - Backend aane pe isko backend se replace kar dena
    try { await AsyncStorage.setItem('@nexo_premium', 'true'); await AsyncStorage.setItem('@nexo_premium_plan', plan); } catch(e){}
    Alert.alert('Welcome to Premium! 👑', 'Your Premium is now active. Enjoy Blue Tick, No Ads & HD!');
  };

  const handleRestore = async () => {
    // TODO: BACKEND - Yaha Restore Purchase API call hoga
    try {
      const v = await AsyncStorage.getItem('@nexo_premium');
      if (v === 'true') { setIsPremium(true); Alert.alert('Restored!', 'Your Premium is already active.'); }
      else Alert.alert('Restore Purchase', 'Checking your previous purchases...');
    } catch(e){ Alert.alert('Restore Purchase', 'Checking your previous purchases...'); }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="close" size={24} color={C.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>{t.title}</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 130 }}>
        {/* HERO - BLACK + GOLD - Dono theme me Black hi rahega, Premium look ke liye */}
        <View style={[styles.hero, { backgroundColor: '#000' }]}>
          <View style={styles.heroTop}>
            <View style={[styles.heroBadge, { backgroundColor: '#FFD700' }]}><Text style={styles.heroBadgeText}>👑 {t.heroBadge}</Text></View>
          </View>
          <Text style={styles.heroTitle}>{t.heroTitle}</Text>
          <Text style={styles.heroSub}>{t.heroSub}</Text>
          <View style={[styles.heroUser, { backgroundColor: '#111', borderColor: '#222' }]}>
            <View style={[styles.heroAvatar, { backgroundColor: ACCENT }]}><Text style={styles.heroAvatarText}>{profileInitial}</Text></View>
            <View style={{ flex: 1 }}><Text style={styles.heroUserName}>{profileName} • {profileUser}</Text><Text style={[styles.heroUserPlan, { color: isPremium ? '#FFD700' : '#888' }]}>{isPremium ? '👑 PREMIUM ACTIVE' : t.currentPlan}</Text></View>
            {isPremium ? <Ionicons name="checkmark-circle" size={26} color="#FFD700" /> : null}
          </View>
          <View style={styles.heroStats}>
            {[{ n: '2.4L+', l: 'Premium Users' }, { n: '4.9', l: 'Avg Rating' }, { n: '₹99', l: 'Starting At' }].map(s => (
              <View key={s.l} style={styles.heroStat}><Text style={styles.heroStatNum}>{s.n}</Text><Text style={styles.heroStatLabel}>{s.l}</Text></View>
            ))}
          </View>
        </View>

        {/* BENEFITS */}
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t.benefitsTitle}</Text>
        <Text style={[styles.sectionSub, { color: C.sub }]}>{t.benefitsSub}</Text>
        {BENEFITS.map((b, i) => (
          <View key={b.title} style={[styles.benefitCard, { backgroundColor: C.card }]}>
            <View style={[styles.benefitIcon, { backgroundColor: b.color }]}><Ionicons name={b.icon} size={22} color="#fff" /></View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}><Text style={[styles.benefitTitle, { color: C.text }]}>{b.title}</Text><View style={[styles.tag, { backgroundColor: b.color }]}><Text style={styles.tagText}>{b.tag}</Text></View></View>
              <Text style={[styles.benefitDesc, { color: C.sub }]}>{b.desc}</Text>
            </View>
            <Text style={[styles.benefitNum, { color: isDark ? '#333' : '#ddd' }]}>0{i + 1}</Text>
          </View>
        ))}

        {/* COMPARE TABLE */}
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t.compareTitle}</Text>
        <Text style={[styles.sectionSub, { color: C.sub }]}>{t.compareSub}</Text>
        <View style={[styles.compareCard, { backgroundColor: C.card }]}>
          <View style={[styles.compareHead, { borderBottomColor: C.border }]}>
            <Text style={[styles.compareHeadText, { color: C.sub, flex: 1 }]}>Feature</Text>
            <Text style={[styles.compareHeadText, { color: C.sub, width: 60, textAlign: 'center' }]}>Free</Text>
            <Text style={[styles.compareHeadText, { color: '#FFD700', width: 90, textAlign: 'center' }]}>👑 Premium</Text>
          </View>
          {COMPARE.map((row, idx) => (
            <View key={row.label} style={[styles.compareRow, { borderBottomColor: C.border, borderBottomWidth: idx === COMPARE.length - 1 ? 0 : 0.5 }]}>
              <Text style={[styles.compareLabel, { color: C.text }]}>{row.label}</Text>
              <Text style={[styles.compareFree, { color: C.sub }]}>{row.free}</Text>
              <Text style={[styles.comparePrem, { color: '#0EA5E9' }]}>{row.premium} ✓</Text>
            </View>
          ))}
        </View>

        {/* TESTIMONIALS */}
        <Text style={[styles.sectionTitle, { color: C.text }]}>Loved By 2.4L+ Users ❤️</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
          {TESTIMONIALS.map((tm) => (
            <View key={tm.handle} style={[styles.testiCard, { backgroundColor: C.card, width: 260 }]}>
              <View style={{ flexDirection: 'row', gap: 2 }}>{[1, 2, 3, 4, 5].map(s => <Ionicons key={s} name="star" size={14} color="#FFB800" />)}</View>
              <Text style={[styles.testiText, { color: C.text }]}>"{tm.text}"</Text>
              <Text style={[styles.testiName, { color: C.sub }]}>{tm.name} • {tm.handle}</Text>
            </View>
          ))}
        </ScrollView>

        {/* PLANS */}
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t.planTitle}</Text>
        <Text style={[styles.sectionSub, { color: C.sub }]}>{t.planSub}</Text>
        <TouchableOpacity onPress={() => setPlan('monthly')} style={[styles.planCard, { backgroundColor: plan === 'monthly' ? '#000' : C.card, borderColor: plan === 'monthly' ? ACCENT : C.border }]}>
          <View style={{ flex: 1 }}><Text style={[styles.planName, { color: plan === 'monthly' ? '#fff' : C.text }]}>{t.monthly}</Text><Text style={[styles.planDesc, { color: plan === 'monthly' ? '#aaa' : C.sub }]}>Try Premium for 1 month</Text></View>
          <View style={{ alignItems: 'flex-end' }}><Text style={[styles.planPrice, { color: plan === 'monthly' ? '#fff' : C.text }]}>₹99</Text><Text style={[styles.planPer, { color: plan === 'monthly' ? '#aaa' : C.sub }]}>{t.perMonth}</Text></View>
          {plan === 'monthly' ? <View style={[styles.check, { backgroundColor: ACCENT }]}><Ionicons name="checkmark" size={16} color="#fff" /></View> : null}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setPlan('yearly')} style={[styles.planCard, { backgroundColor: plan === 'yearly' ? '#000' : C.card, borderColor: plan === 'yearly' ? '#FFD700' : C.border }]}>
          <View style={[styles.bestBadge, { backgroundColor: '#FFD700' }]}><Text style={styles.bestBadgeText}>⭐ {t.bestValue} • {t.save}</Text></View>
          <View style={{ flex: 1, marginTop: 8 }}><Text style={[styles.planName, { color: plan === 'yearly' ? '#fff' : C.text }]}>{t.yearly}</Text><Text style={[styles.planDesc, { color: plan === 'yearly' ? '#aaa' : C.sub }]}>2 Months Free • Best for creators</Text></View>
          <View style={{ alignItems: 'flex-end', marginTop: 8 }}><Text style={[styles.planPrice, { color: plan === 'yearly' ? '#FFD700' : C.text }]}>₹999</Text><Text style={[styles.planPer, { color: plan === 'yearly' ? '#aaa' : C.sub }]}>{t.perYear}</Text></View>
          {plan === 'yearly' ? <View style={[styles.check, { backgroundColor: '#FFD700' }]}><Ionicons name="checkmark" size={16} color="#000" /></View> : null}
        </TouchableOpacity>

        <View style={[styles.autoRow, { backgroundColor: C.card }]}>
          <View style={{ flex: 1 }}><Text style={[styles.autoTitle, { color: C.text }]}>Auto-Renew</Text><Text style={[styles.autoSub, { color: C.sub }]}>Never lose Premium. Cancel anytime.</Text></View>
          <Switch value={autoRenew} onValueChange={setAutoRenew} trackColor={{ false: '#D1D1D6', true: '#FFD700' }} thumbColor="#fff" />
        </View>

        {/* FAQ */}
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t.faqTitle}</Text>
        {FAQS.map((f, i) => {
          const open = openFaq === i;
          return (
            <TouchableOpacity key={f.q} onPress={() => setOpenFaq(open ? -1 : i)} style={[styles.faqCard, { backgroundColor: C.card }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><Text style={[styles.faqQ, { color: C.text }]}>{f.q}</Text><Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="#888" /></View>
              {open ? <Text style={[styles.faqA, { color: C.sub }]}>{f.a}</Text> : null}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity onPress={handleRestore}><Text style={[styles.restoreText, { color: ACCENT }]}>{t.already}</Text></TouchableOpacity>
        <Text style={[styles.footerText, { color: C.sub }]}>{t.footer}</Text>
      </ScrollView>

      {/* PAY BAR - FIXED BOTTOM */}
      <View style={[styles.payBar, { backgroundColor: C.card, borderTopColor: C.border }]}>
        <View><Text style={[styles.payPrice, { color: C.text }]}>{price} <Text style={[styles.paySub, { color: C.sub }]}>{priceSub}</Text></Text><Text style={[styles.payNote, { color: C.sub }]}>7-Day Free Trial on Yearly</Text></View>
        <TouchableOpacity onPress={handlePay} style={[styles.payBtn, { backgroundColor: '#FFD700' }]}><Text style={styles.payBtnText}>👑 {t.payBtn}</Text></TouchableOpacity>
      </View>
      <Text style={[styles.secureLine, { color: C.sub }]}>{t.secure}</Text>

      {/* PAY MODAL - BACKEND YAHAN JUDEGA - SAME HAI */}
      <Modal visible={showPay} transparent animationType="slide" onRequestClose={() => setShowPay(false)}>
        <View style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: C.card }]}>
            <View style={[styles.handle, { backgroundColor: isDark ? '#444' : '#ccc' }]} />
            <Text style={[styles.sheetTitle, { color: C.text }]}>Confirm Payment</Text>
            <View style={[styles.paySummary, { backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7' }]}>
              <View style={styles.payRow}><Text style={[styles.payRowLabel, { color: C.sub }]}>Plan</Text><Text style={[styles.payRowVal, { color: C.text }]}>{plan === 'monthly' ? 'Monthly' : 'Yearly'} Premium</Text></View>
              <View style={styles.payRow}><Text style={[styles.payRowLabel, { color: C.sub }]}>Price</Text><Text style={[styles.payRowVal, { color: C.text }]}>{price}</Text></View>
              <View style={styles.payRow}><Text style={[styles.payRowLabel, { color: C.sub }]}>GST (18%)</Text><Text style={[styles.payRowVal, { color: C.text }]}>Included</Text></View>
              <View style={[styles.payRow, { borderTopWidth: 0.5, borderTopColor: C.border, paddingTop: 8 }]}><Text style={[styles.payRowLabel, { color: C.text, fontWeight: '800' }]}>Total</Text><Text style={[styles.payRowVal, { color: C.text, fontWeight: '800' }]}>{price}</Text></View>
            </View>
            <Text style={[styles.payHint, { color: C.sub }]}>Backend will open Razorpay / UPI / Card here. This is a demo checkout for now.</Text>
            <TouchableOpacity onPress={confirmPay} style={[styles.confirmBtn, { backgroundColor: '#FFD700' }]}><Text style={styles.confirmBtnText}>Pay {price} • Secure</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setShowPay(false)}><Text style={[styles.cancelText, { color: C.sub }]}>Cancel</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* SUCCESS MODAL */}
      <Modal visible={showSuccess} transparent animationType="fade" onRequestClose={() => setShowSuccess(false)}>
        <View style={styles.overlayCenter}>
          <View style={[styles.successBox, { backgroundColor: '#000' }]}>
            <Text style={{ fontSize: 56, textAlign: 'center' }}>👑</Text>
            <Text style={styles.successTitle}>Welcome to Premium!</Text>
            <Text style={styles.successSub}>Blue Tick • No Ads • Full HD - All Unlocked!</Text>
            <View style={styles.successBadge}><Text style={styles.successBadgeText}>♾️ INFINITY UNLOCKED</Text></View>
            <TouchableOpacity onPress={activatePremium} style={[styles.confirmBtn, { backgroundColor: '#FFD700' }]}><Text style={styles.confirmBtnText}>Start Exploring Premium</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  hero: { borderRadius: 26, padding: 18, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 14, elevation: 8 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  heroBadgeText: { color: '#000', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  heroInfinity: { fontSize: 28 },
  heroTitle: { color: '#fff', fontSize: 28, fontWeight: '900', marginTop: 12, lineHeight: 32 },
  heroSub: { color: '#aaa', fontSize: 13, marginTop: 6, lineHeight: 18 },
  heroUser: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, borderWidth: 1, padding: 10, marginTop: 14 },
  heroAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  heroAvatarText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  heroUserName: { color: '#fff', fontSize: 13, fontWeight: '700' },
  heroUserPlan: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  heroStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, borderTopWidth: 0.5, borderTopColor: '#222', paddingTop: 12 },
  heroStat: { alignItems: 'center', flex: 1 },
  heroStatNum: { color: '#FFD700', fontSize: 16, fontWeight: '900' },
  heroStatLabel: { color: '#888', fontSize: 10, marginTop: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '800', marginTop: 22, marginBottom: 4 },
  sectionSub: { fontSize: 12, marginBottom: 10 },
  benefitCard: { flexDirection: 'row', gap: 12, borderRadius: 16, padding: 14, marginBottom: 10, alignItems: 'flex-start' },
  benefitIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  benefitTitle: { fontSize: 14, fontWeight: '700' },
  benefitDesc: { fontSize: 12, marginTop: 4, lineHeight: 16 },
  benefitNum: { fontSize: 14, fontWeight: '900' },
  tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  tagText: { color: '#fff', fontSize: 8, fontWeight: '900' },
  compareCard: { borderRadius: 18, padding: 14, overflow: 'hidden' },
  compareHead: { flexDirection: 'row', borderBottomWidth: 0.5, paddingBottom: 8 },
  compareHeadText: { fontSize: 11, fontWeight: '800' },
  compareRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 0.5 },
  compareLabel: { flex: 1, fontSize: 13, fontWeight: '600' },
  compareFree: { width: 60, textAlign: 'center', fontSize: 12 },
  comparePrem: { width: 90, textAlign: 'center', fontSize: 12, fontWeight: '800' },
  testiCard: { borderRadius: 16, padding: 14, marginRight: 2 },
  testiText: { fontSize: 13, lineHeight: 18, marginTop: 8 },
  testiName: { fontSize: 11, marginTop: 8, fontWeight: '600' },
  planCard: { borderRadius: 18, padding: 16, marginBottom: 10, borderWidth: 2, position: 'relative', flexDirection: 'row', alignItems: 'center' },
  bestBadge: { position: 'absolute', top: -11, left: 14, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  bestBadgeText: { color: '#000', fontSize: 10, fontWeight: '900' },
  planName: { fontSize: 16, fontWeight: '800' },
  planDesc: { fontSize: 12, marginTop: 2 },
  planPrice: { fontSize: 22, fontWeight: '900' },
  planPer: { fontSize: 11, marginTop: 1 },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  autoRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, marginTop: 2 },
  autoTitle: { fontSize: 14, fontWeight: '700' },
  autoSub: { fontSize: 11, marginTop: 2 },
  faqCard: { borderRadius: 14, padding: 14, marginBottom: 8 },
  faqQ: { fontSize: 13, fontWeight: '700', flex: 1 },
  faqA: { fontSize: 12, marginTop: 8, lineHeight: 17 },
  restoreText: { fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 14 },
  footerText: { fontSize: 11, textAlign: 'center', marginTop: 10, lineHeight: 15 },
  payBar: { position: 'absolute', bottom: 28, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 0.5 },
  payPrice: { fontSize: 20, fontWeight: '900' },
  paySub: { fontSize: 12, fontWeight: '600' },
  payNote: { fontSize: 11, marginTop: 2 },
  payBtn: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 22 },
  payBtnText: { color: '#000', fontSize: 13, fontWeight: '900' },
  secureLine: { position: 'absolute', bottom: 8, left: 0, right: 0, textAlign: 'center', fontSize: 10 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingBottom: 30 },
  handle: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
  paySummary: { borderRadius: 14, padding: 14 },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  payRowLabel: { fontSize: 13 },
  payRowVal: { fontSize: 13, fontWeight: '600' },
  payHint: { fontSize: 11, textAlign: 'center', marginTop: 12, lineHeight: 15 },
  confirmBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', marginTop: 14 },
  confirmBtnText: { color: '#000', fontSize: 15, fontWeight: '900' },
  cancelText: { textAlign: 'center', marginTop: 12, fontSize: 13, fontWeight: '600' },
  overlayCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  successBox: { width: '100%', borderRadius: 24, padding: 22, alignItems: 'center', borderWidth: 1, borderColor: '#FFD700' },
  successTitle: { color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 10, textAlign: 'center' },
  successSub: { color: '#aaa', fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 17 },
  successBadge: { backgroundColor: '#FFD700', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, marginTop: 12 },
  successBadgeText: { color: '#000', fontSize: 11, fontWeight: '900' },
});
