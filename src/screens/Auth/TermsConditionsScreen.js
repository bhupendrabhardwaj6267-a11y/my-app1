import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  black: '#000000',
  purple: '#6D28D9',
  gray: '#A1A1AA',
  inputBg: '#121214',
  lightGray: '#CFCFD1',
};

export default function TermsConditionsScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [agreed, setAgreed] = useState(true);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
        <View style={[styles.container, isDesktop && styles.containerDesktop]}>
          
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>Terms & Conditions</Text>
            <Text style={styles.subTitle}>Please read and agree to our</Text>
            <Text style={styles.subTitle}>Terms & Conditions and Privacy Policy.</Text>
          </View>

          <View style={styles.list}>
            <TouchableOpacity style={styles.row} activeOpacity={0.8} onPress={()=>{}}>
              <Text style={styles.rowText}>Terms of Service</Text>
              <Ionicons name="chevron-forward" size={20} color="white" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.row} activeOpacity={0.8} onPress={()=>{}}>
              <Text style={styles.rowText}>Privacy Policy</Text>
              <Ionicons name="chevron-forward" size={20} color="white" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.agreeRow} activeOpacity={0.8} onPress={()=> setAgreed(!agreed)}>
            <View style={[styles.checkBox, agreed && styles.checkBoxActive]}>
              {agreed && <Ionicons name="checkmark" size={16} color="white" />}
            </View>
            <Text style={styles.agreeText}>
              I agree to the <Text style={styles.link}>Terms of Service</Text> {'\n'}and <Text style={styles.link}>Privacy Policy</Text>
            </Text>
          </TouchableOpacity>

          <View style={{ flex: 1 }} />

          <TouchableOpacity 
            style={[styles.btn, !agreed && styles.btnDisabled]} 
            activeOpacity={0.8}
            disabled={!agreed}
            onPress={() => navigation.navigate('SetupProfile')}
          >
            <Text style={styles.btnText}>Agree & Continue</Text>
          </TouchableOpacity>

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
  title: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  subTitle: { color: COLORS.lightGray, fontSize: 14, textAlign: 'center', marginTop: 4, lineHeight: 20 },
  list: { marginTop: 80, gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.inputBg, borderRadius: 10, paddingHorizontal: 16, height: 52 },
  rowText: { color: 'white', fontSize: 15, fontWeight: '500' },
  agreeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 70, gap: 12 },
  checkBox: { width: 22, height: 22, borderRadius: 4, borderWidth: 1, borderColor: COLORS.gray, backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center' },
  checkBoxActive: { backgroundColor: COLORS.purple, borderColor: COLORS.purple },
  agreeText: { color: COLORS.gray, fontSize: 14, lineHeight: 20, flex: 1 },
  link: { color: COLORS.purple, fontWeight: '600' },
  btn: { backgroundColor: COLORS.purple, borderRadius: 12, paddingVertical: 16, alignItems: 'center', width: '100%' },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
