import React from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function VerificationFailedModal({ visible, onCancel, onRetry }) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.box}>
          <View style={styles.iconBox}>
            <Ionicons name="close" size={40} color="#ff3b30" />
          </View>

          <Text style={styles.title}>Verification Failed</Text>
          <Text style={styles.desc}>We couldn't verify your identity. Please try again.</Text>

          <TouchableOpacity style={styles.retryBtn} onPress={onRetry}>
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  box: { width: '85%', backgroundColor: '#1a1a1a', borderRadius: 20, padding: 24, alignItems: 'center' },
  iconBox: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#2a1a1a', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 8 },
  desc: { color: '#aaa', textAlign: 'center', marginBottom: 24 },
  retryBtn: { backgroundColor: '#7c3aed', width: '100%', padding: 14, borderRadius: 10, alignItems: 'center', marginBottom: 10 },
  retryText: { color: '#fff', fontWeight: 'bold' },
  cancelBtn: { padding: 10 },
  cancelText: { color: '#aaa' }
});

