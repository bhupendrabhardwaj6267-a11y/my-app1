import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function AddMessageScreen({ navigation, route }) {
  const selectedUsers = route?.params?.selected || ['Rohan Mehta'];
  const [message, setMessage] = useState('Check this out!');

  const maxLen = 500;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        
        {/* Header - 10 niche */}
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </Pressable>
          <Text style={styles.headerTitle}>Add Messages</Text>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>

          {/* Post Card */}
          <View style={styles.postCard}>
            <View style={styles.postHeader}>
              <View style={styles.avatar} />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.userName}>Rohan Mehta</Text>
                <Text style={styles.time}>2hr · ago</Text>
              </View>
            </View>

            {/* White Box - Yaha Video/Post ayega */}
            <View style={styles.whiteBox} />

            <Text style={styles.caption}>Sunsets are proof that endings can be beautiful too.</Text>
          </View>

          {/* Write Message Box */}
          <View style={styles.messageCard}>
            <TextInput
              placeholder="Write a message..."
              placeholderTextColor="#A1A1AA"
              style={styles.inputLabel}
              editable={false}
            />
            <TextInput
              value={message}
              onChangeText={setMessage}
              maxLength={maxLen}
              style={styles.messageInput}
              multiline
              autoFocus
            />
            <Text style={styles.counter}>{message.length}/{maxLen}</Text>
          </View>

        </ScrollView>

        {/* Send Button */}
        <Pressable style={styles.sendBtn} onPress={() => Alert.alert('Sent', `${selectedUsers.length} logon ko bhej diya`)}>
          <Text style={styles.sendText}>Send</Text>
        </Pressable>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  container: { flex: 1, backgroundColor: '#000', paddingHorizontal: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 6,
    marginBottom: 18,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: 'white', fontSize: 19, fontWeight: '700', marginLeft: 50 },

  postCard: {
    backgroundColor: '#121212',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1F1F23',
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#D9D9D9' },
  userName: { color: 'white', fontSize: 15, fontWeight: '600' },
  time: { color: '#A1A1AA', fontSize: 12, marginTop: 2 },

  whiteBox: {
    width: '100%',
    height: 180,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
  },
  caption: { color: '#D4D4D8', fontSize: 13, marginTop: 10, lineHeight: 18 },

  messageCard: {
    backgroundColor: '#121212',
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#1F1F23',
    minHeight: 160,
  },
  inputLabel: { color: '#A1A1AA', fontSize: 13, marginBottom: 12 },
  messageInput: {
    color: 'white',
    fontSize: 18,
    fontWeight: '500',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  counter: { color: '#A1A1AA', fontSize: 12, textAlign: 'right', marginTop: 10 },

  sendBtn: {
    backgroundColor: '#7D2E9E',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  sendText: { color: 'white', fontSize: 16, fontWeight: '800' },
});
