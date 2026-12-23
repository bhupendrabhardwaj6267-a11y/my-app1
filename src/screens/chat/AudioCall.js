// src/screens/Call/AudioCall.js - FINAL - Mobile + Web Dono
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Dimensions, Animated, Alert, Vibration, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-audio';
import { RTCPeerConnection, RTCSessionDescription, RTCIceCandidate, mediaDevices } from '../../lib/webrtc';
import { startCall, getCallStatus, acceptCall, endCallApi, getCallSocket } from '../../api';
import { getProfile } from '../../ProfileStore';
const { width: W, height: H } = Dimensions.get('window');

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];

export default function AudioCall({ navigation, route }) {
  const name = route?.params?.name || 'NEXO User';
  const toUsername = String(route?.params?.username || route?.params?.toUsername || route?.params?.handle || route?.params?.name || '').replace(/@/g, '').toLowerCase();
  const fromUsername = String(route?.params?.from || route?.params?.fromUsername || route?.params?.caller || '').replace(/@/g, '').toLowerCase();
  const incomingCallId = route?.params?.callId || null;
  const incomingOffer = route?.params?.offer || null;
  const isIncoming = !!incomingCallId || route?.params?.isIncoming === true || route?.params?.incoming === true;
  const initial = name?.charAt(0)?.toUpperCase() || 'N';

  const myProfile = (() => { try { return getProfile(); } catch { return {}; } })();
  const myUsername = String(myProfile?.username || myProfile?.handle || 'me').replace(/@/g, '').toLowerCase();

  const [sec, setSec] = useState(0);
  const [micOn, setMicOn] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [status, setStatus] = useState(isIncoming ? 'Incoming call...' : 'Calling...');
  const [keypad, setKeypad] = useState(false);
  const [callId, setCallId] = useState(incomingCallId);
  const pollRef = useRef(null);
  const pulse = useRef(new Animated.Value(1)).current;
  const ringStartedRef = useRef(false);
  const endedRef = useRef(false);
  const statusRef = useRef(isIncoming ? 'Incoming call...' : 'Calling...');
  const setStatusBoth = (s) => { statusRef.current = s; setStatus(s); };

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const socketRef = useRef(null);
  const remoteUserRef = useRef(isIncoming ? fromUsername : toUsername);
  const remoteAudioRef = useRef(null); // Web ke liye
  const remoteStreamRef = useRef(null);

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.12, duration: 1000, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 1000, useNativeDriver: true }),
    ])).start();
  }, []);

  useEffect(() => {
    let t;
    if (status === 'Connected') t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => { if (t) clearInterval(t); };
  }, [status]);

  // Web pe remote audio lagane ke liye
  useEffect(() => {
    if (Platform.OS === 'web' && remoteAudioRef.current && remoteStreamRef.current) {
      remoteAudioRef.current.srcObject = remoteStreamRef.current;
      remoteAudioRef.current.play().catch(()=>{});
    }
  }, [status]);

  const startRing = async () => {
    if (ringStartedRef.current) return;
    ringStartedRef.current = true;
    try {
      if (Platform.OS !== 'web') {
        const { status: micStatus } = await Audio.requestPermissionsAsync();
        if (micStatus !== 'granted') Alert.alert('Mic Permission', 'Audio call ke liye mic chahiye');
      }
    } catch {}
    try {
      if (Platform.OS !== 'web') {
        await Audio.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, shouldPlayInBackground: true, shouldRouteThroughEarpiece: false });
      }
    } catch {}
    try { if (Platform.OS !== 'web') Vibration.vibrate([0, 1000, 500, 1000, 500, 1000], true); } catch {}
  };
  const stopRing = async () => {
    ringStartedRef.current = false;
    try { Vibration.cancel(); } catch {}
  };

  const createPeer = async () => {
    if (pcRef.current) return pcRef.current;
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;

    try {
      const stream = await mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
    } catch (e) { console.log('Mic fail:', e); Alert.alert('Mic Error', 'Mic allow karo - ' + e.message); }

    // ✅ FIX - Dusre ki awaz aayi to Web pe audio element me lagao, Mobile pe auto bajega
    pc.ontrack = (event) => {
      console.log('Remote audio aa gaya ✅');
      const remoteStream = event.streams?.[0];
      if (remoteStream) {
        remoteStreamRef.current = remoteStream;
        if (Platform.OS === 'web' && remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
          remoteAudioRef.current.play().catch(()=>{});
        }
      }
      if (statusRef.current !== 'Connected') setStatusBoth('Connected');
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit('call:ice', { to: remoteUserRef.current, candidate: event.candidate });
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') { stopRing(); setStatusBoth('Connected'); }
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') console.log('Call disconnect:', pc.connectionState);
    };
    return pc;
  };

  const cleanupCall = async () => {
    try { localStreamRef.current?.getTracks()?.forEach(t => t.stop()); } catch {}
    try { pcRef.current?.close(); } catch {}
    pcRef.current = null; localStreamRef.current = null;
    try { socketRef.current?.disconnect(); } catch {}
  };

  const safeGoBack = () => {
    if (endedRef.current) return;
    endedRef.current = true;
    if (pollRef.current) clearInterval(pollRef.current);
    stopRing(); cleanupCall();
    navigation?.goBack?.();
  };

  const startPolling = (id) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      if (endedRef.current) return;
      try {
        const s = await getCallStatus(id);
        const st = s?.call?.status;
        if (st === 'connected') { await stopRing(); setStatusBoth('Connected'); }
        if (st === 'rejected' || st === 'ended') {
          await stopRing(); clearInterval(pollRef.current);
          Alert.alert('Call', st === 'rejected' ? 'Call reject ho gaya' : 'Dusre ne call kaat diya', [{ text: 'OK', onPress: () => safeGoBack() }]);
          setTimeout(() => safeGoBack(), 1000);
        }
      } catch {}
    }, 2000);
  };

  useEffect(() => {
    let alive = true;
    let timeoutTimer = null;
    const init = async () => {
      const socket = getCallSocket(myUsername);
      socketRef.current = socket;

      socket.on('call:offer', async ({ from, offer, callId: cid }) => {
        if (!alive || endedRef.current) return;
        remoteUserRef.current = String(from || '').toLowerCase();
        if (cid) setCallId(cid);
        const pc = await createPeer();
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('call:answer', { to: remoteUserRef.current, answer, callId: cid });
      });

      socket.on('call:answer', async ({ answer }) => {
        try { await pcRef.current?.setRemoteDescription(new RTCSessionDescription(answer)); } catch {}
      });

      socket.on('call:ice', async ({ candidate }) => {
        try { if (candidate) await pcRef.current?.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
      });

      socket.on('call:end', () => { stopRing(); safeGoBack(); });

      if (isIncoming) {
        startRing();
        if (incomingCallId) startPolling(incomingCallId);
        if (incomingOffer) {
          const pc = await createPeer();
          await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call:answer', { to: remoteUserRef.current, answer, callId: incomingCallId });
        }
        timeoutTimer = setTimeout(async () => {
          if (!alive || endedRef.current) return;
          if (statusRef.current !== 'Connected') {
            await stopRing();
            if (incomingCallId) await endCallApi(incomingCallId, 'ended');
            Alert.alert('Missed Call', `${name} ka call miss ho gaya`);
            safeGoBack();
          }
        }, 30000);
        return;
      }
      if (!toUsername) { Alert.alert('Call', 'Username nahi mila'); return; }
      startRing();
      const res = await startCall(myUsername, toUsername, 'audio');
      const id = res?.call?.id;
      if (!id) { Alert.alert('Call', 'Call start nahi hua, backend check karo'); safeGoBack(); return; }
      if (alive) setCallId(id);
      startPolling(id);

      const pc = await createPeer();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('call:offer', { to: toUsername, offer, callId: id });

      timeoutTimer = setTimeout(async () => {
        if (!alive || endedRef.current) return;
        if (statusRef.current !== 'Connected') {
          await stopRing();
          if (id) await endCallApi(id, 'ended');
          Alert.alert('No Answer', `${name} ne call nahi uthaya`);
          safeGoBack();
        }
      }, 30000);
    };
    init();
    return () => { alive = false; if (pollRef.current) clearInterval(pollRef.current); if (timeoutTimer) clearTimeout(timeoutTimer); stopRing(); cleanupCall(); };
  }, []);

  const mm = Math.floor(sec / 60).toString().padStart(2, '0');
  const ss = (sec % 60).toString().padStart(2, '0');

  const toggleMute = () => {
    const next = !micOn;
    setMicOn(next); setIsMuted(!next);
    try { localStreamRef.current?.getAudioTracks()?.forEach(t => { t.enabled = next; }); } catch {}
  };

  const toggleSpeaker = async () => {
    const next = !speakerOn; setSpeakerOn(next);
    try { if (Platform.OS !== 'web') await Audio.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, shouldPlayInBackground: true, shouldRouteThroughEarpiece: !next }); } catch {}
  };

  const onAccept = async () => {
    if (callId) await acceptCall(callId);
    await stopRing();
    setStatusBoth('Connected');
    if (callId) startPolling(callId);
  };
  const onReject = async () => {
    if (callId) await endCallApi(callId, 'rejected');
    try { socketRef.current?.emit('call:end', { to: remoteUserRef.current, callId }); } catch {}
    await stopRing(); safeGoBack();
  };
  const endCall = async () => {
    if (callId) await endCallApi(callId, 'ended');
    try { socketRef.current?.emit('call:end', { to: remoteUserRef.current, callId }); } catch {}
    await stopRing(); safeGoBack();
  };

  const displayName = name;
  const displayHandle = isIncoming ? (fromUsername ? '@' + fromUsername : '@' + toUsername) : (toUsername ? '@' + toUsername : fromUsername ? '@' + fromUsername : '@nexo');
  const isRinging = status !== 'Connected';

  return (
    <View style={styles.container}>
      {/* Web pe awaz sunne ke liye hidden audio */}
      {Platform.OS === 'web' ? <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: 'none' }} /> : null}
      <StatusBar barStyle="light-content" backgroundColor="#0B0B0F" />
      <View style={styles.bgGlow} />
      <View style={styles.bgGlow2} />
      <View style={styles.topBar}>
        <TouchableOpacity onPress={endCall} style={styles.topBtn}><Ionicons name="chevron-down" size={24} color="#fff" /></TouchableOpacity>
        <View style={styles.encPill}><Ionicons name="lock-closed" size={11} color="#34C759" /><Text style={styles.encText}>End-to-end encrypted</Text></View>
        <View style={{ width: 40 }} />
      </View>
      <View style={styles.center}>
        <Animated.View style={[styles.avatarWrap, { transform: [{ scale: pulse }] }]}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initial}</Text></View>
          {status === 'Connected' && <View style={styles.onlineDot} />}
        </Animated.View>
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.handle}>{displayHandle}</Text>
        <View style={styles.statusPill}>
          <View style={[styles.liveDot, { backgroundColor: status === 'Connected' ? '#34C759' : '#FFD60A' }]} />
          <Text style={styles.statusText}>{status === 'Connected' ? `${mm}:${ss}` : status}</Text>
        </View>
        {isIncoming && isRinging ? <Text style={styles.callingSub}>is calling you...</Text> : null}
        {!isIncoming && isRinging ? <Text style={styles.callingSub}>HD Voice • Ringing...</Text> : null}
        {status === 'Connected' ? <Text style={styles.callingSub}>HD Voice • NEXO Call</Text> : null}
        {isMuted && status === 'Connected' && (<View style={styles.mutedBadge}><Ionicons name="mic-off" size={13} color="#FF453A" /><Text style={styles.mutedText}>Muted</Text></View>)}
      </View>
      {keypad && (<View style={styles.keypad}>{['1','2','3','4','5','6','7','8','9','*','0','#'].map((k) => (<TouchableOpacity key={k} style={styles.keyBtn}><Text style={styles.keyText}>{k}</Text></TouchableOpacity>))}</View>)}
      <View style={styles.bottom}>
        {isIncoming && isRinging ? (
          <View style={styles.incomingRow}>
            <View style={styles.incomingItem}>
              <TouchableOpacity onPress={onReject} activeOpacity={0.8} style={[styles.bigBtn, { backgroundColor: '#FF3B30' }]}>
                <Ionicons name="call" size={30} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
              </TouchableOpacity>
              <Text style={styles.btnLabel}>Decline</Text>
            </View>
            <View style={styles.incomingItem}>
              <TouchableOpacity onPress={onAccept} activeOpacity={0.8} style={[styles.bigBtn, { backgroundColor: '#34C759' }]}>
                <Ionicons name="call" size={30} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.btnLabel}>Accept</Text>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.controlsRow}>
              <View style={styles.ctrlItem}>
                <TouchableOpacity onPress={toggleMute} style={[styles.ctrlBtn, !micOn && styles.ctrlBtnOff]}><Ionicons name={micOn ? 'mic' : 'mic-off'} size={24} color={micOn ? '#fff' : '#000'} /></TouchableOpacity>
                <Text style={styles.ctrlLabel}>{micOn ? 'Mute' : 'Unmute'}</Text>
              </View>
              <View style={styles.ctrlItem}>
                <TouchableOpacity onPress={() => setKeypad(!keypad)} style={[styles.ctrlBtn, keypad && styles.ctrlBtnActive]}><Ionicons name="keypad" size={24} color="#fff" /></TouchableOpacity>
                <Text style={styles.ctrlLabel}>Keypad</Text>
              </View>
              <View style={styles.ctrlItem}>
                <TouchableOpacity onPress={toggleSpeaker} style={[styles.ctrlBtn, speakerOn && styles.ctrlBtnActive]}><Ionicons name={speakerOn ? 'volume-high' : 'volume-medium'} size={24} color="#fff" /></TouchableOpacity>
                <Text style={styles.ctrlLabel}>Speaker</Text>
              </View>
              <View style={styles.ctrlItem}>
                <TouchableOpacity onPress={() => navigation.navigate('VideoCall', { name, username: toUsername })} style={styles.ctrlBtn}><Ionicons name="videocam" size={24} color="#fff" /></TouchableOpacity>
                <Text style={styles.ctrlLabel}>Video</Text>
              </View>
            </View>
            <TouchableOpacity onPress={endCall} activeOpacity={0.8} style={[styles.bigBtn, { backgroundColor: '#FF3B30', marginTop: 24 }]}>
              <Ionicons name="call" size={32} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
            </TouchableOpacity>
            <Text style={[styles.btnLabel, { color: '#FF453A', marginTop: 8 }]}>End Call</Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0B0F' },
  bgGlow: { position: 'absolute', width: 340, height: 340, borderRadius: 170, backgroundColor: 'rgba(176,38,160,0.20)', top: 70, alignSelf: 'center' },
  bgGlow2: { position: 'absolute', width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(176,38,160,0.12)', top: 125, alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 48 },
  topBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  encPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20 },
  encText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatarWrap: { width: 132, height: 132, borderRadius: 66, backgroundColor: '#B026A0', alignItems: 'center', justifyContent: 'center', elevation: 8 },
  avatar: { width: 132, height: 132, borderRadius: 66, backgroundColor: '#B026A0', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 56, fontWeight: '800' },
  onlineDot: { position: 'absolute', bottom: 6, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: '#34C759', borderWidth: 3, borderColor: '#0B0B0F' },
  name: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 20, textAlign: 'center' },
  handle: { color: '#999', fontSize: 14, marginTop: 4 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.10)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 12 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  callingSub: { color: '#888', fontSize: 12, marginTop: 8 },
  mutedBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 12, backgroundColor: 'rgba(255,69,58,0.15)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  mutedText: { color: '#FF453A', fontSize: 12, fontWeight: '700' },
  bottom: { paddingHorizontal: 20, paddingBottom: 38, alignItems: 'center' },
  incomingRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', paddingHorizontal: 34, paddingBottom: 6 },
  incomingItem: { alignItems: 'center', gap: 10 },
  bigBtn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', elevation: 6 },
  btnLabel: { color: '#fff', fontSize: 12, fontWeight: '600' },
  controlsRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', paddingHorizontal: 10 },
  ctrlItem: { width: 70, alignItems: 'center', gap: 8 },
  ctrlBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  ctrlBtnOff: { backgroundColor: '#fff' },
  ctrlBtnActive: { backgroundColor: '#B026A0' },
  ctrlLabel: { color: '#fff', fontSize: 12, fontWeight: '600' },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, paddingHorizontal: 40, marginBottom: 10 },
  keyBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  keyText: { color: '#fff', fontSize: 22, fontWeight: '700' },
});