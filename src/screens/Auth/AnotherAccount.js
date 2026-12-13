import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, useWindowDimensions, ScrollView } from 'react-native';


export default function AnotherAccount({ navigation }) {
  const [email, setEmail] = useState('');
  const { width } = useWindowDimensions();
  const isTablet = width > 600;
  const isDesktop = width > 900;

    const onNext = () => {
    if (!email) return alert('Email daal bhai');
    navigation.navigate('PasswordScreen', { email: email });
  };

  const onCreate = () => {
    navigation.navigate('CreateAccountScreen');
  };
  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.scroll, isDesktop && { paddingVertical: 40 }]} keyboardShouldPersistTaps="handled">
        <View style={[styles.frame, isTablet && styles.frameTablet, isDesktop && { maxWidth: 430 }]}>
          <View style={styles.header}>
            <Text style={styles.nexo}>NEXO</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>Use another{"\n"}account</Text>
            <Text style={styles.sub}>Enter your email to continue to NEXO</Text>
            <View style={styles.inputBox}>
              <TextInput placeholder="Email or phone" placeholderTextColor="#8A8A90" value={email} onChangeText={setEmail} style={styles.input} autoCapitalize="none" />
            </View>
            <TouchableOpacity><Text style={styles.link}>Forgot email?</Text></TouchableOpacity>
            <Text style={styles.info}>Not your device? Use Guest mode to sign in privately.</Text>
            <TouchableOpacity><Text style={[styles.link, { marginTop: 10 }]}>Learn more</Text></TouchableOpacity>
          </View>

          <View style={styles.row}>
            <TouchableOpacity style={[styles.btn, { backgroundColor: '#7B2CBF' }]} onPress={onCreate}><Text style={styles.btnTxt}>Create account</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.btn, { backgroundColor: '#7A3AED' }]} onPress={onNext}><Text style={styles.btnTxt}>Next</Text></TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footTxt}>English (United States) ▼</Text>
            <View style={{ flexDirection: 'row', gap: 14 }}><Text style={styles.footTxt}>Help</Text><Text style={styles.footTxt}>Privacy</Text><Text style={styles.footTxt}>Terms</Text></View>
          </View>
          <View style={styles.line} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:{flex:1, backgroundColor:'#000000'},
  scroll:{flexGrow:1, alignItems:'center', justifyContent:'center', padding:16},
  frame:{width:'100%', maxWidth:400, backgroundColor:'#000000', borderRadius:32, padding:20},
  frameTablet:{borderWidth:1, borderColor:'#2A2A2E', padding:12},
  header:{flexDirection:'row', alignItems:'center', justifyContent:'center', gap:10, marginVertical:26},
  nWrap:{width:62, height:58, position:'relative'},
  nBar:{position:'absolute', width:22, height:56, borderRadius:11, top:2, backgroundColor:'#7B2CBF'},
  dot:{position:'absolute', backgroundColor:'#7B2CBF', borderRadius:10},
  nexo:{color:'rgb(251, 249, 252)', fontSize:36, fontWeight:'900', letterSpacing:3},
  card:{backgroundColor:'#1E1E22', borderWidth:1, borderColor:'#2A2A2E', borderRadius:22, padding:22},
  title:{color:'#FFFFFF', fontSize:30, fontWeight:'800', lineHeight:34},
  sub:{color:'#9CA3AF', fontSize:14, marginTop:12},
  inputBox:{backgroundColor:'#252529', borderWidth:1, borderColor:'#2A2A2E', borderRadius:12, marginTop:26, height:54, justifyContent:'center', paddingHorizontal:16},
  input:{color:'#FFFFFF', fontSize:16},
  link:{color:'#7A3AED', fontWeight:'700', marginTop:18, fontSize:14},
  info:{color:'#9CA3AF', fontSize:13, marginTop:22, lineHeight:18},
  row:{flexDirection:'row', gap:12, marginTop:20},
  btn:{flex:1, height:50, borderRadius:12, alignItems:'center', justifyContent:'center'},
  btnTxt:{color:'#FFFFFF', fontWeight:'700', fontSize:15},
  footer:{flexDirection:'row', justifyContent:'space-between', marginTop:28, flexWrap:'wrap'},
  footTxt:{color:'#8A8A90', fontSize:12},
  line:{width:110, height:4, backgroundColor:'#FFFFFF', borderRadius:10, alignSelf:'center', marginTop:18},
});

