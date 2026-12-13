import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions, Modal, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  black: '#000000',
  purple: '#6D28D9',
  gray: '#A1A1AA',
  inputBg: '#121214',
  card: '#1E1E24',
};

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function DateOfBirthScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [day, setDay] = useState(20);
  const [month, setMonth] = useState(4); // May = 4 (0 index)
  const [year, setYear] = useState(1998);
  const [showPicker, setShowPicker] = useState(false);

  const formattedDate = `${day} ${MONTHS[month].slice(0,3)} ${year}`;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <View style={[styles.container, isDesktop && styles.containerDesktop]}>
          
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>Date of Birth</Text>
            <Text style={styles.subTitle}>This won't be shown publicly.</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Date of Birth</Text>
            <TouchableOpacity style={styles.inputBox} activeOpacity={0.8} onPress={() => setShowPicker(true)}>
              <Text style={styles.inputText}>{formattedDate}</Text>
              <Ionicons name="calendar-outline" size={22} color="white" />
            </TouchableOpacity>
          </View>

          <View style={{ flex: 1 }} />

          <TouchableOpacity style={styles.btn} activeOpacity={0.8} onPress={() => navigation.navigate('Terms')}>
            <Text style={styles.btnText}>Continue</Text>
          </TouchableOpacity>

          {/* --- 100% BAWAL DATE PICKER --- */}
          <Modal visible={showPicker} transparent animationType="slide" onRequestClose={()=>setShowPicker(false)}>
            <View style={styles.modalOverlay}>
              <View style={styles.pickerBox}>
                <View style={styles.pickerHeader}>
                  <Text style={styles.pickerTitle}>Select Date of Birth</Text>
                  <TouchableOpacity onPress={()=>setShowPicker(false)}>
                    <Ionicons name="close" size={24} color="white" />
                  </TouchableOpacity>
                </View>

                <View style={styles.pickerRow}>
                  {/* Day */}
                  <View style={styles.pickerCol}>
                    <Text style={styles.colLabel}>Day</Text>
                    <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
                      {Array.from({length:31},(_,i)=>i+1).map(d=>(
                        <TouchableOpacity key={d} style={[styles.item, day===d && styles.itemActive]} onPress={()=>setDay(d)}>
                          <Text style={[styles.itemText, day===d && styles.itemTextActive]}>{d}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  {/* Month */}
                  <View style={styles.pickerCol}>
                    <Text style={styles.colLabel}>Month</Text>
                    <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
                      {MONTHS.map((m,i)=>(
                        <TouchableOpacity key={m} style={[styles.item, month===i && styles.itemActive]} onPress={()=>setMonth(i)}>
                          <Text style={[styles.itemText, month===i && styles.itemTextActive]}>{m.slice(0,3)}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  {/* Year */}
                  <View style={styles.pickerCol}>
                    <Text style={styles.colLabel}>Year</Text>
                    <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
                      {Array.from({length:60},(_,i)=>2008-i).map(y=>(
                        <TouchableOpacity key={y} style={[styles.item, year===y && styles.itemActive]} onPress={()=>setYear(y)}>
                          <Text style={[styles.itemText, year===y && styles.itemTextActive]}>{y}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                </View>

                <TouchableOpacity style={styles.doneBtn} onPress={()=>setShowPicker(false)}>
                  <Text style={styles.doneText}>Done - {formattedDate}</Text>
                </TouchableOpacity>

              </View>
            </View>
          </Modal>

        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.black },
  wrapper: { flex: 1, backgroundColor: COLORS.black },
  wrapperDesktop: { alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, backgroundColor: COLORS.black, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 30 },
  containerDesktop: { width: 390, height: 780, borderWidth: 1, borderColor: '#1F1F23', borderRadius: 32 },
  backBtn: { width: 32, height: 32, justifyContent: 'center' },
  header: { alignItems: 'center', marginTop: 60 },
  title: { color: 'white', fontSize: 24, fontWeight: 'bold' },
  subTitle: { color: COLORS.gray, fontSize: 14, marginTop: 8 },
  form: { marginTop: 90 },
  label: { color: COLORS.gray, fontSize: 14, marginBottom: 8 },
  inputBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.inputBg, borderRadius: 12, paddingHorizontal: 16, height: 52 },
  inputText: { color: 'white', fontSize: 16, fontWeight: '600' },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  
  // Picker Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  pickerBox: { backgroundColor: '#121214', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '70%' },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  pickerTitle: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  pickerRow: { flexDirection: 'row', gap: 10, height: 250 },
  pickerCol: { flex: 1, backgroundColor: COLORS.card, borderRadius: 12, padding: 8 },
  colLabel: { color: COLORS.gray, fontSize: 12, textAlign: 'center', marginBottom: 8 },
  scroll: { flex: 1 },
  item: { paddingVertical: 10, borderRadius: 8, alignItems: 'center', marginVertical: 2 },
  itemActive: { backgroundColor: COLORS.purple },
  itemText: { color: COLORS.gray, fontSize: 15 },
  itemTextActive: { color: 'white', fontWeight: 'bold' },
  doneBtn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 15 },
  doneText: { color: 'white', fontWeight: 'bold' },
});
