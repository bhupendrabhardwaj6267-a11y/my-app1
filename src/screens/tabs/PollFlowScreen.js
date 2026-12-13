import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { addPost } from '../../PostStore';
import { useTheme } from '../../context/ThemeContext';

// ✅ Helper - bg colour se hi pata chal jayega Dark hai ya Light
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

const DURATIONS = ['1 Hour', '6 Hours', '24 Hours', '7 Days', 'Infinity ♾️'];
const AUDIENCES = ['Everyone 🌍', 'Followers Only', 'Only Me'];

const makeOption = () => ({ id: `opt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, label: '', image: null });
const makeQuestion = () => ({ id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, question: '', options: [makeOption(), makeOption()], image: null });

export default function PollFlow({ navigation }) {
  // ✅ FIX - Home ka real colour yaha aayega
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
    bg: dark ? '#050508' : '#FFFFFF',
    card: dark ? '#12121A' : '#F2F2F7',
    card2: dark ? '#1A1A26' : '#FFFFFF',
    border: dark ? '#23232E' : '#E0E0E8',
    // ✅ Appearance - Home ka Green/Red/Blue yaha bhi aayega
    purple: themeC?.purple ?? '#7C3AED',
    purpleDark: themeC?.purpleDark ?? themeC?.purple ?? '#6D28D9',
    purpleLight: themeC?.purple2 ?? themeC?.lightPurple ?? themeC?.purple ?? '#A78BFA',
    purpleSoft: dark ? '#1E1B2E' : '#EDE9FE',
    // ✅ LIGHT MODE FIX - Text safed nahi, halka black hoga
    text: dark ? '#FFFFFF' : '#111111',
    sub: dark ? '#9C9CA8' : '#666666',
    sub2: dark ? '#666666' : '#999999',
    inputBg: dark ? '#1A1A26' : '#F1F1F5',
    inputBorder: dark ? '#23232E' : '#E2E2EA',
    green: '#34C759',
    red: '#FF3B30',
    // ✅ Chip / Tab ke liye - Selected pe safed text, Unselected pe halka black
    chipTextOn: '#FFFFFF',
    chipTextOff: dark ? '#FFFFFF' : '#111111',
    // ✅ SWITCH / Checkbox ke liye
    switchOff: dark ? '#3A3A3C' : '#E5E5EA',
    switchOn: themeC?.purple ?? '#7C3AED',
  };

  // ✅ OPTION_COLORS bhi ab Home ke colour se - hard-coded purple hata diya
  const OPTION_COLORS = [DS.purple, DS.purpleLight, DS.purpleDark, DS.purple];

  const [questions, setQuestions] = useState([makeQuestion()]);
  const [currentQ, setCurrentQ] = useState(0);
  const [duration, setDuration] = useState('24 Hours');
  const [audience, setAudience] = useState('Everyone 🌍');
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [step, setStep] = useState('create');

  const q = questions[currentQ];

  const updateQuestionText = (val) => {
    setQuestions(prev => prev.map((item, i) => i === currentQ ? { ...item, question: val } : item));
  };
  const updateQuestionImage = (uri) => {
    setQuestions(prev => prev.map((item, i) => i === currentQ ? { ...item, image: uri } : item));
  };
  const addQuestion = () => {
    if (questions.length >= 4) { Alert.alert('Limit', 'Max 4 Questions hi honge'); return; }
    setQuestions(prev => [...prev, makeQuestion()]);
    setCurrentQ(questions.length);
  };
  const removeQuestion = (idx) => {
    if (questions.length <= 1) { Alert.alert('Minimum', 'Kam se kam 1 Question chahiye'); return; }
    setQuestions(prev => prev.filter((_, i) => i !== idx));
    setCurrentQ(0);
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission', 'Gallery permission chahiye'); return null; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (res.canceled) return null;
    return res.assets[0].uri;
  };
  const pickQuestionImage = async () => {
    const uri = await pickImage();
    if (uri) updateQuestionImage(uri);
  };
  const updateOption = (optIdx, key, val) => {
    setQuestions(prev => prev.map((item, i) => {
      if (i !== currentQ) return item;
      return { ...item, options: item.options.map((o, j) => j === optIdx ? { ...o, [key]: val } : o) };
    }));
  };
  const addOption = () => {
    if (q.options.length >= 4) { Alert.alert('Limit', 'Har Question me Max 4 Options'); return; }
    setQuestions(prev => prev.map((item, i) => i === currentQ ? { ...item, options: [...item.options, makeOption()] } : item));
  };
  const removeOption = (optIdx) => {
    if (q.options.length <= 2) { Alert.alert('Minimum', 'Kam se kam 2 Options chahiye'); return; }
    setQuestions(prev => prev.map((item, i) => i === currentQ ? { ...item, options: item.options.filter((_, j) => j !== optIdx) } : item));
  };
  const pickOptionImage = async (optIdx) => {
    const uri = await pickImage();
    if (uri) updateOption(optIdx, 'image', uri);
  };

  const handleNext = () => {
    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].question.trim()) { Alert.alert(`Question ${i + 1}`, 'Question khali hai, bharo'); setCurrentQ(i); return; }
      const filled = questions[i].options.filter(o => o.label.trim() || o.image);
      if (filled.length < 2) { Alert.alert(`Question ${i + 1}`, 'Kam se kam 2 Options bharo - Text ya Image'); setCurrentQ(i); return; }
    }
    setStep('preview');
  };

  const handlePublish = () => {
    const finalQuestions = questions.map((item, qi) => ({
      id: `q${qi + 1}`,
      question: item.question.trim(),
      image: item.image,
      options: item.options.filter(o => o.label.trim() || o.image).map((o, oi) => ({ id: `q${qi + 1}_o${oi + 1}`, label: o.label.trim() || `Option ${oi + 1}`, image: o.image, votes: 0 })),
      votedOption: null,
    }));
    const newPost = {
      id: `post_${Date.now()}`,
      title: finalQuestions[0].question,
      caption: finalQuestions.map(f => f.question).join(' | '),
      desc: finalQuestions.map(f => f.question).join(' | '),
      type: 'poll',
      image: finalQuestions[0].image || finalQuestions[0].options[0]?.image || null,
      images: finalQuestions.flatMap(f => [f.image, ...f.options.map(o => o.image)].filter(Boolean)),
      likes: 0, liked: false, time: 'Now',
      h: 220,
      sub: `${finalQuestions.length} Questions • Vote karo`,
      pollQuestions: finalQuestions,
      pollQ: finalQuestions[0].question,
      pollOptions: finalQuestions[0].options,
      votedOption: null,
      duration, audience, allowMultiple, anonymous, isInternational: true,
    };
    try { addPost(newPost); } catch (e) { console.log('PostStore error', e); }
    setStep('success');
    setTimeout(() => { try { navigation.navigate('Profile', { newPost }); } catch (e) {} }, 800);
  };

  if (step === 'success') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg, alignItems: 'center', justifyContent: 'center', padding: 20 }]}>
        <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, alignItems: 'center', paddingVertical: 32, width: '100%' }]}>
          <View style={[styles.bigIcon, { backgroundColor: dark ? '#0F2A1A' : '#DFF5E5' }]}><Ionicons name="checkmark-circle" size={56} color={DS.green} /></View>
          <Text style={[styles.bigTitle, { color: DS.text }]}>Poll Published! 🌍🎉</Text>
          <Text style={[styles.bigSub, { color: DS.sub }]}>{questions.length} Questions • Sabko dikhega{'\n'}Profile me check kar.</Text>
        </View>
        <Pressable onPress={() => navigation.navigate('Profile')} style={[styles.bigBtn, { backgroundColor: DS.purple, width: '100%', marginTop: 16 }]}><Text style={styles.bigBtnText}>View in Profile</Text></Pressable>
      </SafeAreaView>
    );
  }

  if (step === 'preview') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
        <View style={styles.header}>
          <Pressable onPress={() => setStep('create')} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={DS.text} /></Pressable>
          <Text style={[styles.headerTitle, { color: DS.text }]} numberOfLines={1}>Poll Preview</Text>
          <View style={styles.backBtn} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          {questions.map((item, qi) => (
            <View key={item.id} style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={[styles.avatar, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontWeight: '800' }}>A</Text></View>
                <View style={{ flex: 1 }}><Text style={{ color: DS.text, fontWeight: '800' }}>Arjun Verma</Text><Text style={{ color: DS.sub, fontSize: 12 }}>Q{qi + 1}/{questions.length} • {duration} • {audience}</Text></View>
                <View style={[styles.typeBadge, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>POLL Q{qi + 1}</Text></View>
              </View>
              {item.image ? <Image source={{ uri: item.image }} style={{ width: '100%', height: 180, borderRadius: 14, marginTop: 12 }} /> : null}
              <Text style={{ color: DS.text, fontSize: 17, fontWeight: '800', marginTop: 12, lineHeight: 22 }}>{item.question}</Text>
              <View style={{ gap: 10, marginTop: 12 }}>
                {item.options.filter(o => o.label.trim() || o.image).map((opt, oi) => {
                  // ✅ LIGHT MODE FIX - Pehle yaha sab text safed tha, ab background ke hisaab se
                  const isFirst = oi === 0;
                  const optBg = isFirst ? DS.purple : DS.card2;
                  const optText = isFirst ? '#FFFFFF' : DS.text;
                  const optSub = isFirst ? '#E9D5FF' : DS.sub;
                  return (
                    <View key={opt.id} style={[styles.optPreview, { backgroundColor: optBg, borderWidth: isFirst ? 0 : 1, borderColor: DS.border }]}>
                      {opt.image ? <Image source={{ uri: opt.image }} style={{ width: 52, height: 52, borderRadius: 10 }} /> : <View style={[styles.optNumPreview, { backgroundColor: OPTION_COLORS[oi % 4] }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{oi + 1}</Text></View>}
                      <View style={{ flex: 1 }}><Text style={{ color: optText, fontWeight: '700' }}>{opt.label || `Option ${oi + 1}`}</Text><Text style={{ color: optSub, fontSize: 12 }}>{oi === 0 ? '65% • 1.2K votes' : '35% • 650 votes'}</Text></View>
                      <Ionicons name="chevron-forward" size={18} color={optText} />
                    </View>
                  );
                })}
              </View>
              <Text style={{ color: DS.sub, fontSize: 12, marginTop: 10 }}>0 votes • Ends in {duration} • {allowMultiple ? 'Multiple' : '1 vote'} • {anonymous ? 'Anonymous' : 'Public'}</Text>
            </View>
          ))}
          <Pressable onPress={handlePublish} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 4 }]}><Text style={styles.bigBtnText}>Publish Poll 🚀</Text></Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: DS.bg }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}><Ionicons name="close" size={24} color={DS.text} /></Pressable>
          <Text style={[styles.headerTitle, { color: DS.text }]} numberOfLines={1}>International Poll 🌍</Text>
          <Pressable onPress={handleNext} style={[styles.nextBtn, { backgroundColor: DS.purple }]}><Text style={styles.nextText}>Preview</Text><Ionicons name="arrow-forward" size={14} color="#fff" /></Pressable>
        </View>

        <View style={styles.qTabWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.qTabScroll}>
            {questions.map((item, i) => {
              const isActive = currentQ === i;
              // ✅ LIGHT MODE FIX - Active pe Purple bg + safed text, Inactive pe safed bg + halka black text
              return (
                <View key={item.id} style={[styles.qTab, { backgroundColor: isActive ? DS.purple : DS.card2, borderColor: isActive ? DS.purple : DS.border }]}>
                  <Pressable onPress={() => setCurrentQ(i)} style={styles.qTabTextBtn}>
                    <Text style={[styles.qTabText, { color: isActive ? '#FFFFFF' : DS.text }]} numberOfLines={1}>Q{i + 1} {item.question ? '✓' : ''}</Text>
                  </Pressable>
                  {questions.length > 1 ? (
                    <Pressable onPress={() => removeQuestion(i)} hitSlop={10} style={styles.qClose}>
                      <Ionicons name="close-circle" size={18} color={isActive ? '#FFFFFF' : DS.sub} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
            {questions.length < 4 ? (
              <Pressable onPress={addQuestion} style={[styles.qTab, styles.qAddTab, { backgroundColor: DS.purpleSoft, borderColor: DS.purple }]}>
                <Ionicons name="add" size={16} color={DS.purpleLight} />
                <Text style={[styles.qTabText, { color: DS.purpleLight }]}>Add Q</Text>
              </Pressable>
            ) : null}
          </ScrollView>
          <Text style={[styles.qCount, { color: DS.sub }]}>Question {currentQ + 1} of {questions.length} • Max 4 Questions</Text>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0 }} keyboardShouldPersistTaps="handled">
          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <View style={[styles.qIcon, { backgroundColor: DS.purple }]}><Text style={{ color: '#fff', fontWeight: '800' }}>?</Text></View>
              <Text style={[styles.sectionTitle, { color: DS.text }]}>Question {currentQ + 1} Likho</Text>
            </View>
            <TextInput
              placeholder="Best City Kaunsi Hai? Raipur ya Mumbai?"
              placeholderTextColor={DS.sub}
              style={[styles.input, { backgroundColor: DS.inputBg, borderColor: DS.inputBorder, color: DS.text, height: 60, textAlignVertical: 'top' }]}
              multiline
              value={q.question}
              onChangeText={updateQuestionText}
              maxLength={200}
            />
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 6, textAlign: 'right' }}>{q.question.length}/200</Text>

            {q.image ? (
              <View style={{ marginTop: 10, position: 'relative' }}>
                <Image source={{ uri: q.image }} style={{ width: '100%', height: 160, borderRadius: 12 }} />
                <Pressable onPress={() => updateQuestionImage(null)} style={styles.removeImg}><Ionicons name="close" size={18} color="#fff" /></Pressable>
                <View style={styles.imgLabel}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>QUESTION IMAGE ✓</Text></View>
              </View>
            ) : (
              <Pressable onPress={pickQuestionImage} style={[styles.addImgBtn, { borderColor: DS.purple }]}>
                <Ionicons name="image-outline" size={20} color={DS.purpleLight} />
                <Text style={{ color: DS.purpleLight, fontWeight: '800' }}>+ Add Question Image (Optional)</Text>
              </Pressable>
            )}

            <Text style={[styles.sectionTitle, { color: DS.text, marginTop: 18 }]}>Options • Text + Image • {q.options.length}/4</Text>
            <View style={{ gap: 12, marginTop: 8 }}>
              {q.options.map((opt, oi) => (
                <View key={opt.id} style={[styles.optCard, { backgroundColor: DS.card2, borderColor: OPTION_COLORS[oi % 4] }]}>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <View style={[styles.optNum, { backgroundColor: OPTION_COLORS[oi % 4] }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{oi + 1}</Text></View>
                    <TextInput
                      placeholder={`Option ${oi + 1} - e.g. Raipur`}
                      placeholderTextColor={DS.sub}
                      style={[styles.input, { backgroundColor: DS.inputBg, borderColor: DS.inputBorder, color: DS.text, flex: 1 }]}
                      value={opt.label}
                      onChangeText={(v) => updateOption(oi, 'label', v)}
                      maxLength={50}
                    />
                    {q.options.length > 2 ? <Pressable onPress={() => removeOption(oi)} hitSlop={8}><Ionicons name="trash-outline" size={22} color={DS.sub} /></Pressable> : null}
                  </View>
                  {opt.image ? (
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 8 }}>
                      <Image source={{ uri: opt.image }} style={{ width: 56, height: 56, borderRadius: 10 }} />
                      <Text style={{ color: DS.text, fontSize: 12, flex: 1 }}>Image added ✓</Text>
                      <Pressable onPress={() => updateOption(oi, 'image', null)}><Text style={{ color: DS.red, fontWeight: '800' }}>Remove</Text></Pressable>
                      <Pressable onPress={() => pickOptionImage(oi)}><Text style={{ color: DS.purpleLight, fontWeight: '800' }}>Change</Text></Pressable>
                    </View>
                  ) : (
                    <Pressable onPress={() => pickOptionImage(oi)} style={[styles.optImgBtn, { backgroundColor: DS.card }]}>
                      <Ionicons name="camera-outline" size={18} color={DS.sub} />
                      <Text style={{ color: DS.sub, fontWeight: '700', fontSize: 12 }}>+ Add Image for this Option</Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </View>
            {q.options.length < 4 ? (
              <Pressable onPress={addOption} style={styles.addOptBtn}>
                <Ionicons name="add-circle-outline" size={20} color={DS.purpleLight} />
                <Text style={{ color: DS.purpleLight, fontWeight: '800' }}>Add Option (Max 4)</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={[styles.card, { backgroundColor: DS.card, borderColor: DS.border, marginTop: 12 }]}>
            <Text style={[styles.sectionTitle, { color: DS.text }]}>Poll Settings</Text>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 8, marginBottom: 8 }}>Duration</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {DURATIONS.map(d => {
                const isSel = duration === d;
                return (
                  <Pressable key={d} onPress={() => setDuration(d)} style={[styles.chip, { backgroundColor: isSel ? DS.purple : DS.card2, borderColor: isSel ? DS.purple : DS.border }]}>
                    <Text style={{ color: isSel ? '#FFFFFF' : DS.text, fontWeight: '700', fontSize: 12 }}>{d}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={{ color: DS.sub, fontSize: 12, marginTop: 12, marginBottom: 8 }}>Audience</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {AUDIENCES.map(a => {
                const isSel = audience === a;
                return (
                  <Pressable key={a} onPress={() => setAudience(a)} style={[styles.chip, { backgroundColor: isSel ? DS.purple : DS.card2, borderColor: isSel ? DS.purple : DS.border }]}>
                    <Text style={{ color: isSel ? '#FFFFFF' : DS.text, fontWeight: '700', fontSize: 12 }}>{a}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable onPress={() => setAllowMultiple(!allowMultiple)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
              <Ionicons name={allowMultiple ? 'checkbox' : 'square-outline'} size={24} color={allowMultiple ? DS.purple : DS.sub} />
              <Text style={{ color: DS.text, fontWeight: '600' }}>Allow multiple votes</Text>
            </Pressable>
            <Pressable onPress={() => setAnonymous(!anonymous)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <Ionicons name={anonymous ? 'checkbox' : 'square-outline'} size={24} color={anonymous ? DS.purple : DS.sub} />
              <Text style={{ color: DS.text, fontWeight: '600', flex: 1 }}>Anonymous Voting - Kisi ko pata nahi chalega kisne vote kiya</Text>
            </Pressable>
          </View>

          <Pressable onPress={handleNext} style={[styles.bigBtn, { backgroundColor: DS.purple, marginTop: 16 }]}>
            <Text style={styles.bigBtnText}>Next - Preview Poll</Text>
          </Pressable>
          <View style={{ height: 20 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitle: { fontSize: 18, fontWeight: '800', flex: 1, textAlign: 'center' },
  nextBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
  nextText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  qTabWrap: { paddingBottom: 6 },
  qTabScroll: { gap: 8, paddingHorizontal: 16, paddingVertical: 4, alignItems: 'center' },
  qTab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 16, paddingRight: 10, paddingVertical: 10, borderRadius: 20, borderWidth: 1, minWidth: 72, justifyContent: 'center', flexShrink: 0 },
  qAddTab: { borderStyle: 'dashed', paddingHorizontal: 16 },
  qTabTextBtn: { flexShrink: 0 },
  qTabText: { fontWeight: '800', fontSize: 13 },
  qClose: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  qCount: { fontSize: 12, textAlign: 'center', marginTop: 6 },
  qIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  optCard: { borderWidth: 1.5, borderRadius: 14, padding: 10 },
  optNum: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  optNumPreview: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  addOptBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, alignSelf: 'flex-start' },
  addImgBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', justifyContent: 'center' },
  optImgBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, padding: 8, borderRadius: 10, justifyContent: 'center' },
  removeImg: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.7)', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  imgLabel: { position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  bigBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  bigIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 18, fontWeight: '800', marginTop: 14, textAlign: 'center' },
  bigSub: { fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 18, paddingHorizontal: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  optPreview: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12 },
});
