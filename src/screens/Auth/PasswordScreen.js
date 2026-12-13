import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';

export default function PasswordScreen({ route, navigation }) {
  const [pass, setPass] = useState('');
  const email = route?.params?.email || 'rajakumarbhardwaj69@gmail.com';

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>NEXO</Text>
      
      <View style={styles.card}>
        <Text style={styles.welcome}>Welcome</Text>
        <Text style={styles.email}>{email}</Text>

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#8A8A90"
          secureTextEntry
          value={pass}
          onChangeText={setPass}
        />

        <TouchableOpacity 
          style={styles.btn} 
          onPress={() => navigation.navigate('CreateAccount')}
        >
          <Text style={styles.btnText}>Next</Text>
        </TouchableOpacity>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20, justifyContent: 'center' },
  logo: { color: '#fff', fontSize: 28, fontWeight: 'bold', textAlign: 'center', letterSpacing: 4, marginBottom: 40 },
  card: { backgroundColor: '#1E1E22', borderRadius: 24, padding: 20 },
  welcome: { color: '#fff', fontSize: 26, fontWeight: '700', textAlign: 'center' },
  email: { color: '#8A8A90', textAlign: 'center', marginTop: 8, marginBottom: 25, fontSize: 13 },
  input: { backgroundColor: '#2A2A2E', color: '#fff', borderRadius: 12, padding: 16, fontSize: 15 },
  btn: { backgroundColor: '#6D28D9', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 }
});

