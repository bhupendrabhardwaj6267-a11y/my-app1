// src/screens/main/ReportScreen.js - NEXO REPORT / BLOCK - BACKEND CONNECTED - FINAL
import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, Alert, useWindowDimensions, Modal, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { API_URL } from '../../api'; // ✅ FIX - Backend se jodne ke liye

const REASONS = [
  { id: 'harass', title: 'Harassment or bullying', desc: 'Targeted abuse, threats or bullying', icon: 'shield-half', color: '#EF4444' },
  { id: 'spam', title: 'Spam or scams', desc: 'Fake giveaways, links or fraud', icon: 'warning', color: '#F59E0B' },
  { id: 'hate', title: 'Hate speech or symbols', desc: 'Hate based on identity or religion', icon: 'megaphone', color: '#EC4899' },
  { id: 'violence', title: 'Violence or dangerous organizations', desc: 'Violent threats or extremist content', icon: 'skull', color: '#EF4444' },
  { id: 'nudity', title: 'Nudity or sexual activity', desc: 'Explicit or sexual content', icon: 'eye-off', color: '#06B6D4' },
  { id: 'fake', title: 'Fake account', desc: 'Pretending to be someone else', icon: 'person-circle', color: '#A78BFA' },
  { id: 'underage', title: 'Underage user', desc: 'User appears to be under 13', icon: 'person', color: '#FACC15' },
  { id: 'other', title: 'Other', desc: 'Something else not listed here', icon: 'ellipsis-horizontal-circle', color: '#94A3B8' },
];

const ATTACHMENTS = [
  { id: 'photo', icon: 'image', label: 'Photo' },
  { id: 'video', icon: 'videocam', label: 'Video' },
  { id: 'file', icon: 'document-text', label: 'File' },
  { id: 'link', icon: 'link', label: 'Link' },
];

export default function ReportScreen({ navigation, route }) {
  const { width } = useWindowDimensions();
  const user = route?.params || {};
  const { C } = useTheme();

  // ✅ FIX - Post se aaya hai to postId bhi pakdo, User se aaya hai to userId
  const target = {
    userId: user.userId || user.username?.replace('@','') || user.handle?.replace('@','') || 'ananya_01',
    name: user.name || user.userName || 'Ananya Sharma',
    username: user.username || user.handle || '@ananya.sharma',
    avatarColor: user.avatarColor || '#EC4899',
    avatarText: user.avatarText || (user.name ? user.name.charAt(0).toUpperCase() : 'A'),
    type: user.type || (user.postId ? 'post' : 'user'),
    postId: user.postId || user.post?.id || user.id || null,
  };

  const CURRENT_USER = '@arjun.verma';

  const [step, setStep] = useState(0);
  const [reason, setReason] = useState(null);
  const [details, setDetails] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [showExit, setShowExit] = useState(false);
  const [successType, setSuccessType] = useState('report');
  const [isSending, setIsSending] = useState(false);

  const goBack = () => {
    if (step === 0) { setShowExit(true); return; }
    if (step === 5) { navigation?.goBack(); return; }
    if (step === 3) { setStep(0); return; }
    if (step === 4) { setStep(3); return; }
    setStep(step - 1);
  };

  const toggleAttach = (id) => {
    setAttachments(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // ✅ FIX - BACKEND REPORT - Ab reports.json me save hoga
  const submitReport = async () => {
    if (!reason) { Alert.alert('Reason chahiye', 'Pehle ek reason select karo.'); return; }
    if (isSending) return;
    setIsSending(true);
    try {
      const res = await fetch(`${API_URL}/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: target.postId || null,
          userId: target.userId,
          targetId: target.postId || target.userId,
          type: target.postId ? 'post' : 'user',
          reason: reason.title,
          reasonId: reason.id,
          details: details,
          attachments: attachments,
          reportedBy: CURRENT_USER,
          from: CURRENT_USER,
          targetName: target.name,
          targetUsername: target.username,
        }),
      });
      const j = await res.json().catch(()=>({ success: true }));
      if (j.success === false) throw new Error('fail');

      if (alsoBlock) {
        try {
          await fetch(`${API_URL}/users/${encodeURIComponent(target.userId)}/block`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ from: CURRENT_USER, blockedBy: CURRENT_USER }),
          });
        } catch {}
        setBlocked(true);
      }
      setSuccessType(alsoBlock ? 'both' : 'report');
      setStep(5);
    } catch (e) {
      Alert.alert('Network Error', 'Backend chal raha hai na? Phir se try karo.');
    } finally {
      setIsSending(false);
    }
  };

  // ✅ FIX - BACKEND BLOCK - Ab blocks.json me save hoga
  const doBlock = async () => {
    if (isSending) return;
    setIsSending(true);
    try {
      await fetch(`${API_URL}/users/${encodeURIComponent(target.userId)}/block`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: CURRENT_USER, blockedBy: CURRENT_USER }),
      });
    } catch {}
    setBlocked(true);
    setSuccessType('block');
    setStep(5);
    setIsSending(false);
  };

  const done = () => {
    navigation?.goBack();
  };

  const headerTitle = step === 0 ? 'Report / Block' : step === 1 ? 'Report User' : step === 2 ? 'Report Details' : step === 3 ? 'Block User' : step === 4 ? 'Block Confirmation' : 'Done';

  const renderStep0 = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPad}>
      <View style={styles.centerBox}>
        <View style={[styles.avatarGlow, { borderColor: C.border, backgroundColor: C.card }]}>
          <View style={[styles.bigAvatar, { backgroundColor: target.avatarColor, width: width < 360 ? 104 : 118, height: width < 360 ? 104 : 118, borderRadius: width < 360 ? 52 : 59 }]}>
            <Text style={styles.bigAvatarText}>{target.avatarText}</Text>
          </View>
          <View style={[styles.verifiedBadge, { backgroundColor: C.purple, borderColor: C.bg }]}><Ionicons name="checkmark" size={14} color="#fff" /></View>
        </View>
        <Text style={[styles.userName, { color: C.title }]}>{target.name}</Text>
        <Text style={[styles.userNameSub, { color: C.sub }]}>{target.username}</Text>
        {target.type !== 'user' && <View style={[styles.typePill, { backgroundColor: C.lightPurple, borderColor: C.purple }]}><Ionicons name="document-text" size={12} color={C.purple} /><Text style={[styles.typePillText, { color: C.purple }]}>{target.type.toUpperCase()} REPORT</Text></View>}
        <Text style={[styles.typePillText2, { color: C.sub }]}>ID: {target.userId}  •  NEXO Safe Space</Text>
      </View>
      <View style={styles.whatBox}>
        <Text style={[styles.whatTitle, { color: C.title }]}>What would you like to do?</Text>
        <Text style={[styles.whatSub, { color: C.sub }]}>Your report is anonymous, except if you're reporting an intellectual property infringement.</Text>
      </View>
      <View style={styles.bottomBtns}>
        <Pressable onPress={() => setStep(1)} style={[styles.btnOutline, { borderColor: C.purple, backgroundColor: C.lightPurple }]}>
          <Ionicons name="flag" size={20} color={C.purple} /><Text style={[styles.btnOutlineText, { color: C.purple }]}>Report User</Text><Ionicons name="chevron-forward" size={18} color={C.purple} />
        </Pressable>
        <Pressable onPress={() => setStep(3)} style={[styles.btnRed, { backgroundColor: C.red }]}>
          <Ionicons name="ban" size={20} color="#fff" /><Text style={styles.btnRedText}>Block User</Text>
        </Pressable>
        <Text style={[styles.safeNote, { color: C.sub }]}>NEXO Team 24h me review karegi. Galat report pe action nahi hoga.</Text>
      </View>
    </ScrollView>
  );

  const renderStep1 = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPad}>
      <Text style={[styles.pageTitle, { color: C.title }]}>Why are you reporting this user?</Text>
      <Text style={[styles.pageSub, { color: C.sub }]}>Please tell us the reason. Your feedback helps us keep Nexo safe for everyone.</Text>
      <View style={[styles.reportingPill, { backgroundColor: C.card, borderColor: C.border }]}>
        <View style={[styles.smallAvatar, { backgroundColor: target.avatarColor }]}><Text style={{ color: '#fff', fontWeight: '900' }}>{target.avatarText}</Text></View>
        <View style={{ flex: 1 }}><Text style={{ color: C.title, fontWeight: '800' }}>{target.name}</Text><Text style={{ color: C.sub, fontSize: 12 }}>{target.username}</Text></View>
        <Ionicons name="shield-checkmark" size={22} color={C.purple} />
      </View>
      <View style={[styles.reasonCard, { backgroundColor: C.card, borderColor: C.border }]}>
        {REASONS.map((r, i) => {
          const sel = reason?.id === r.id;
          return (
            <Pressable key={r.id} onPress={() => setReason(r)} style={[styles.reasonRow, { borderBottomWidth: i === REASONS.length - 1 ? 0 : 0.5, borderBottomColor: C.border, backgroundColor: sel ? C.lightPurple : 'transparent' }]}>
              <View style={[styles.reasonIcon, { backgroundColor: r.color + '22' }]}><Ionicons name={r.icon} size={20} color={r.color} /></View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.reasonTitle, { color: C.title }]}>{r.title}</Text>
                <Text style={[styles.reasonDesc, { color: C.sub }]}>{r.desc}</Text>
              </View>
              {sel ? <View style={[styles.radioOn, { backgroundColor: C.purple }]}><Ionicons name="checkmark" size={14} color="#fff" /></View> : <View style={[styles.radioOff, { borderColor: C.sub }]} />}
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={() => { if (!reason) { Alert.alert('Reason Select Karo', 'Aage badhne ke liye ek reason chuno.'); return; } setStep(2); }} style={[styles.btnPurple, { backgroundColor: C.purple, opacity: reason ? 1 : 0.5 }]}>
        <Text style={styles.btnPurpleText}>Next</Text><Ionicons name="arrow-forward" size={20} color="#fff" />
      </Pressable>
    </ScrollView>
  );

  const renderStep2 = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPad}>
      <Text style={[styles.pageTitle, { color: C.title }]}>Tell us more (optional)</Text>
      <Text style={[styles.pageSub, { color: C.sub }]}>Add any additional details that will help us understand the issue.</Text>
      <View style={[styles.selectedReason, { backgroundColor: C.card, borderColor: C.border }]}>
        <Ionicons name="checkmark-circle" size={20} color={C.green} /><Text style={{ color: C.title, fontWeight: '700', flex: 1 }}>{reason?.title}</Text>
        <Pressable onPress={() => setStep(1)}><Text style={{ color: C.purple, fontWeight: '800' }}>Change</Text></Pressable>
      </View>
      <View style={[styles.textBox, { backgroundColor: C.cardUp, borderColor: C.border }]}>
        <TextInput value={details} onChangeText={(t) => { if (t.length <= 500) setDetails(t); }} placeholder="Write your details here..." placeholderTextColor={C.sub} multiline style={[styles.textInput, { color: C.title }]} />
        <Text style={[styles.counter, { color: C.sub }]}>{details.length}/500</Text>
      </View>
      <Text style={[styles.attachTitle, { color: C.title }]}>Add Attachment (optional)</Text>
      <View style={styles.attachRow}>
        {ATTACHMENTS.map(a => {
          const on = attachments.includes(a.id);
          return (
            <Pressable key={a.id} onPress={() => toggleAttach(a.id)} style={[styles.attachBtn, { borderColor: on ? C.purple : C.border, backgroundColor: on ? C.purple : C.card }]}>
              <Ionicons name={a.icon} size={26} color={on ? '#fff' : C.purple} />
              <Text style={[styles.attachLabel, { color: on ? '#fff' : C.purple }]}>{a.label}</Text>
              {on && <View style={[styles.attachTick, { backgroundColor: C.green }]}><Ionicons name="checkmark" size={10} color="#fff" /></View>}
            </Pressable>
          );
        })}
      </View>
      {attachments.length > 0 && <Text style={{ color: C.green, fontSize: 12 }}>{attachments.length} attachment selected</Text>}
      <View style={[styles.blockToggleCard, { backgroundColor: C.card, borderColor: C.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.title, fontWeight: '800', fontSize: 15 }}>Also block {target.name}?</Text>
          <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>Wo tumhe message / search nahi kar payega.</Text>
        </View>
        <Pressable onPress={() => setAlsoBlock(!alsoBlock)} style={[styles.toggle, { backgroundColor: alsoBlock ? C.purple : C.border }]}>
          <View style={[styles.toggleDot, { alignSelf: alsoBlock ? 'flex-end' : 'flex-start' }]} />
        </Pressable>
      </View>
      <Pressable onPress={submitReport} disabled={isSending} style={[styles.btnPurple, { backgroundColor: C.purple, opacity: isSending ? 0.6 : 1 }]}>
        <Text style={styles.btnPurpleText}>{isSending ? 'Sending...' : `Submit Report ${alsoBlock ? '+ Block' : ''}`}</Text><Ionicons name="paper-plane" size={18} color="#fff" />
      </Pressable>
      <Pressable onPress={() => setStep(1)} style={styles.backLink}><Text style={[styles.backLinkText, { color: C.purple }]}>Back to Reasons</Text></Pressable>
    </ScrollView>
  );

  const renderStep3 = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPad}>
      <View style={styles.centerBox}>
        <View style={[styles.shieldCircle, { backgroundColor: C.lightPurple, borderColor: C.purple }]}><Ionicons name="shield" size={62} color={C.purple} /><View style={[styles.shieldMini, { backgroundColor: C.purple }]}><Ionicons name="people" size={18} color="#fff" /></View></View>
        <Text style={[styles.blockTitle, { color: C.title }]}>Block {target.name}?</Text>
        <Text style={[styles.blockSub, { color: C.sub }]}>They will no longer be able to:</Text>
      </View>
      <View style={[styles.blockList, { backgroundColor: C.card, borderColor: C.border }]}>
        {[
          { icon: 'chatbubble', t: 'Message you' },
          { icon: 'call', t: 'Call you' },
          { icon: 'eye', t: 'See your online status or read receipts' },
          { icon: 'search', t: 'Find you in search' },
          { icon: 'at', t: 'Mention or tag you' },
        ].map((it, idx, arr) => (
          <View key={it.t} style={[styles.blockRow, { borderBottomWidth: idx === arr.length - 1 ? 0 : 0.5, borderBottomColor: C.border }]}><Ionicons name={it.icon} size={22} color={C.sub} /><Text style={[styles.blockRowText, { color: C.title }]}>{it.t}</Text><Ionicons name="checkmark-circle" size={20} color={C.green} /></View>
        ))}
      </View>
      <View style={styles.bottomBtns}>
        <Pressable onPress={() => setStep(4)} style={[styles.btnRed, { backgroundColor: C.red }]}><Ionicons name="ban" size={20} color="#fff" /><Text style={styles.btnRedText}>Block User</Text></Pressable>
        <Pressable onPress={() => setStep(0)} style={[styles.btnCancel, { borderColor: C.border, backgroundColor: C.card }]}><Text style={[styles.btnCancelText, { color: C.title }]}>Cancel</Text></Pressable>
      </View>
    </ScrollView>
  );

  const renderStep4 = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPad}>
      <View style={styles.centerBox}>
        <Ionicons name="warning" size={110} color={C.red} />
        <Text style={[styles.blockTitle, { color: C.title }]}>Are you sure?</Text>
        <Text style={[styles.blockSub, { color: C.sub }]}>You won't be able to unlock{"\n"}this user later from this action.</Text>
        <View style={[styles.confirmUser, { backgroundColor: C.card, borderColor: C.border }]}>
          <View style={[styles.smallAvatar, { backgroundColor: target.avatarColor }]}><Text style={{ color: '#fff', fontWeight: '900' }}>{target.avatarText}</Text></View>
          <Text style={{ color: C.title, fontWeight: '800' }}>{target.name} • {target.username}</Text>
        </View>
      </View>
      <View style={styles.bottomBtns}>
        <Pressable onPress={doBlock} disabled={isSending} style={[styles.btnRed, { backgroundColor: C.red, opacity: isSending ? 0.6 : 1 }]}><Text style={styles.btnRedText}>{isSending ? 'Blocking...' : 'Yes, Block'}</Text></Pressable>
        <Pressable onPress={() => setStep(3)} style={[styles.btnCancel, { borderColor: C.border, backgroundColor: C.card }]}><Text style={[styles.btnCancelText, { color: C.title }]}>Cancel</Text></Pressable>
      </View>
    </ScrollView>
  );

  const renderStep5 = () => (
    <View style={[styles.scrollPad, { flex: 1, justifyContent: 'center' }]}>
      <View style={styles.centerBox}>
        <View style={[styles.successCircle, { borderColor: C.green }]}><Ionicons name="checkmark" size={72} color={C.green} /></View>
        <Text style={[styles.successTitle, { color: C.title }]}>{successType === 'block' ? 'User Blocked' : successType === 'both' ? 'Reported + Blocked' : 'Report Submitted'}</Text>
        <Text style={[styles.successSub, { color: C.title }]}>Thank you for helping us keep{"\n"}Nexo a safe place.</Text>
        <Text style={[styles.successSub2, { color: C.sub }]}>We'll review your report and take appropriate action if needed. {successType !== 'report' ? `${target.name} ab tumhe contact nahi kar payega.` : ''}</Text>
        <View style={[styles.successCard, { backgroundColor: C.card, borderColor: C.border }]}>
          <Text style={[styles.successCardLabel, { color: C.purple }]}>REPORT SUMMARY</Text>
          <Text style={[styles.successCardText, { color: C.title }]}>User: {target.name} ({target.username})</Text>
          <Text style={[styles.successCardText, { color: C.title }]}>Reason: {reason?.title || 'Blocked directly'}</Text>
          <Text style={[styles.successCardText, { color: C.title }]}>Details: {details ? details.slice(0, 60) + (details.length > 60 ? '...' : '') : 'No extra details'}</Text>
          <Text style={[styles.successCardText, { color: C.title }]}>Attachments: {attachments.length > 0 ? attachments.join(', ') : 'None'}</Text>
        </View>
      </View>
      <View style={styles.bottomBtns}>
        <Pressable onPress={done} style={[styles.btnPurple, { backgroundColor: C.purple }]}><Text style={styles.btnPurpleText}>Done</Text></Pressable>
        <Pressable onPress={() => { setStep(0); setReason(null); setDetails(''); setAttachments([]); }} style={[styles.btnCancel, { borderColor: C.border, backgroundColor: C.card }]}><Text style={[styles.btnCancelText, { color: C.title }]}>Report Another User</Text></Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={[styles.header, { backgroundColor: C.bg }]}>
        <Pressable onPress={goBack} style={[styles.iconBtn, { backgroundColor: C.card, borderColor: C.border }]}><Ionicons name="chevron-back" size={24} color={C.title} /></Pressable>
        <Text style={[styles.headerTitle, { color: C.title }]}>{headerTitle}</Text>
        <Pressable onPress={() => setShowExit(true)} style={[styles.iconBtn, { backgroundColor: C.card, borderColor: C.border }]}><Ionicons name="close" size={22} color={C.title} /></Pressable>
      </View>
      <View style={styles.progressWrap}>
        {[0, 1, 2, 5].map((s, i) => {
          const active = (step === 0 && i === 0) || (step === 1 && i === 1) || (step === 2 && i === 2) || (step === 5 && i === 3) || (step === 3 && i === 0) || (step === 4 && i === 0);
          return <View key={i} style={[styles.progressDot, { backgroundColor: active ? C.purple : C.border, width: active ? 26 : 8 }]} />;
        })}
        <Text style={[styles.progressText, { color: C.sub }]}>{step === 5 ? 'Complete' : `Step ${step === 0 ? 1 : step === 1 ? 2 : step === 2 ? 3 : step} of 3`}</Text>
      </View>
      {step === 0 && renderStep0()}
      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}
      {step === 4 && renderStep4()}
      {step === 5 && renderStep5()}
      <Modal visible={showExit} transparent animationType="fade" onRequestClose={() => setShowExit(false)}>
        <TouchableWithoutFeedback onPress={() => setShowExit(false)}>
          <View style={styles.modalBg}>
            <View style={[styles.exitCard, { backgroundColor: C.card, borderColor: C.border }]}>
              <Ionicons name="exit-outline" size={40} color={C.purple} />
              <Text style={{ color: C.title, fontSize: 18, fontWeight: '800', marginTop: 10, textAlign: 'center' }}>Exit Report?</Text>
              <Text style={{ color: C.sub, textAlign: 'center', marginTop: 6 }}>Tumhara progress save nahi hoga. Bahar jana hai?</Text>
              <Pressable onPress={() => navigation?.goBack()} style={[styles.btnRed, { backgroundColor: C.red, marginTop: 16 }]}><Text style={styles.btnRedText}>Yes, Exit</Text></Pressable>
              <Pressable onPress={() => setShowExit(false)} style={[styles.btnCancel, { borderColor: C.border, backgroundColor: C.cardUp }]}><Text style={[styles.btnCancelText, { color: C.title }]}>Continue Reporting</Text></Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 6, zIndex: 2 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  headerTitle: { fontSize: 19, fontWeight: '800', flex: 1, textAlign: 'center' },
  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 8, zIndex: 2 },
  progressDot: { height: 8, borderRadius: 4 },
  progressText: { fontSize: 12, marginLeft: 6, fontWeight: '700' },
  scrollPad: { paddingHorizontal: 16, paddingBottom: 24, paddingTop: 6 },
  centerBox: { alignItems: 'center', marginTop: 10 },
  avatarGlow: { padding: 6, borderRadius: 70, borderWidth: 1 },
  bigAvatar: { alignItems: 'center', justifyContent: 'center' },
  bigAvatarText: { color: '#fff', fontWeight: '900', fontSize: 44 },
  verifiedBadge: { position: 'absolute', bottom: 8, right: 8, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  userName: { fontSize: 24, fontWeight: '900', marginTop: 16 },
  userNameSub: { fontSize: 15, marginTop: 2 },
  typePill: { flexDirection: 'row', gap: 6, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 10 },
  typePillText: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  typePillText2: { fontSize: 11, marginTop: 8 },
  whatBox: { alignItems: 'center', marginTop: 28, paddingHorizontal: 16 },
  whatTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  whatSub: { fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  bottomBtns: { marginTop: 24, gap: 12 },
  btnOutline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, paddingVertical: 15, borderRadius: 14 },
  btnOutlineText: { fontSize: 17, fontWeight: '800' },
  btnRed: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 14 },
  btnRedText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  btnPurple: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, borderRadius: 14, marginTop: 16 },
  btnPurpleText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  btnCancel: { borderWidth: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  btnCancelText: { fontSize: 16, fontWeight: '700' },
  safeNote: { fontSize: 11, textAlign: 'center', marginTop: 4 },
  pageTitle: { fontSize: 21, fontWeight: '800', marginTop: 6 },
  pageSub: { fontSize: 14, marginTop: 6, lineHeight: 20 },
  reportingPill: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, padding: 12, borderRadius: 14, marginTop: 16 },
  smallAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  reasonCard: { borderRadius: 16, marginTop: 16, borderWidth: 1, overflow: 'hidden' },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  reasonIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  reasonTitle: { fontSize: 16, fontWeight: '700' },
  reasonDesc: { fontSize: 12, marginTop: 2 },
  radioOn: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  radioOff: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5 },
  selectedReason: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, marginTop: 14, borderWidth: 1 },
  textBox: { borderRadius: 16, borderWidth: 1, marginTop: 14, padding: 14, minHeight: 160 },
  textInput: { fontSize: 15, minHeight: 110, textAlignVertical: 'top' },
  counter: { fontSize: 12, textAlign: 'right', marginTop: 6 },
  attachTitle: { fontSize: 16, fontWeight: '800', marginTop: 18 },
  attachRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  attachBtn: { width: 68, height: 72, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 4, position: 'relative' },
  attachLabel: { fontSize: 11, fontWeight: '700' },
  attachTick: { position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  blockToggleCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, marginTop: 16, borderWidth: 1 },
  toggle: { width: 48, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center' },
  toggleDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
  backLink: { alignItems: 'center', marginTop: 12, paddingVertical: 8 },
  backLinkText: { fontWeight: '800' },
  shieldCircle: { width: 110, height: 110, borderRadius: 55, borderWidth: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  shieldMini: { position: 'absolute', bottom: 8, right: 8, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  blockTitle: { fontSize: 22, fontWeight: '900', marginTop: 16, textAlign: 'center' },
  blockSub: { fontSize: 15, textAlign: 'center', marginTop: 6, lineHeight: 21 },
  blockList: { borderRadius: 16, marginTop: 20, borderWidth: 1, paddingHorizontal: 14 },
  blockRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  blockRowText: { fontSize: 15, flex: 1 },
  confirmUser: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, marginTop: 18, borderWidth: 1 },
  successCircle: { width: 110, height: 110, borderRadius: 55, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontSize: 24, fontWeight: '900', marginTop: 18 },
  successSub: { fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 21 },
  successSub2: { fontSize: 13, textAlign: 'center', marginTop: 10, lineHeight: 19, paddingHorizontal: 12 },
  successCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 18, width: '100%', gap: 6 },
  successCardLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  successCardText: { fontSize: 13 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  exitCard: { borderRadius: 20, padding: 20, alignItems: 'center', borderWidth: 1 },
});
