// src/screens/call/VideoCall.js - FINAL FIXED - Mobile + Web
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Dimensions, PanResponder, Alert, Vibration, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RTCPeerConnection, RTCSessionDescription, RTCIceCandidate, RTCView, MediaStream, mediaDevices } from '../../lib/webrtc';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { startCall, getCallStatus, acceptCall, endCallApi, sendSignal, getSignals } from '../../api';
import { getProfile } from '../../ProfileStore';

const { width: W, height: H } = Dimensions.get('window');

// ✅ FIX 1: TURN add kiya - alag net pe bhi camera chalega
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
  ]
};

function WebVideo({ stream, style, mirror }) {
  const videoRef = useRef(null);
  useEffect(() => {
    if (Platform.OS === 'web' && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(()=>{});
    }
  }, [stream]);

  if (Platform.OS === 'web') {
    return <video ref={videoRef} autoPlay playsInline muted={mirror ? true : false} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: mirror ? 'scaleX(-1)' : 'none' }} />;
  }
  return <RTCView streamURL={stream.toURL()} style={style} objectFit="cover" mirror={mirror} />;
}

export default function VideoCall({ navigation, route }) {
  const name = route?.params?.name || 'NEXO User';
  const toUsername = String(route?.params?.username || route?.params?.toUsername || route?.params?.handle || route?.params?.name || '').replace(/@/g, '').toLowerCase();
  const fromUsername = String(route?.params?.from || route?.params?.fromUsername || route?.params?.caller || '').replace(/@/g, '').toLowerCase();
  const incomingCallId = route?.params?.callId || null;
  const isIncomingCall = !!incomingCallId || route?.params?.incoming === true;
  const initial = name?.charAt(0)?.toUpperCase() || 'N';

  const myProfile = (() => { try { return getProfile(); } catch { return {}; } })();
  const myUsername = String(myProfile?.username || myProfile?.handle || 'me').replace(/@/g, '').toLowerCase();

  const [phase, setPhase] = useState(isIncomingCall ? 'incoming' : 'calling');
  const [sec, setSec] = useState(0);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [facing, setFacing] = useState('front');
  const [callId, setCallId] = useState(incomingCallId);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const pollRef = useRef(null);
  const signalSeenRef = useRef(new Set());
  const ringStartedRef = useRef(false);
  const endedRef = useRef(false);
  const callIdRef = useRef(incomingCallId);
  callIdRef.current = callId;

  const getLocalStream = async () => {
    if (localStreamRef.current) return localStreamRef.current;
    const stream = await mediaDevices.getUserMedia({ audio: true, video: Platform.OS === 'web' ? true : { facingMode: 'user', width: 720, height: 1280 } });
    localStreamRef.current = stream;
    setLocalStream(stream);
    return stream;
  };

  const createPC = async (id) => {
    if (pcRef.current) return pcRef.current;
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    const stream = await getLocalStream();
    stream.getTracks().forEach(t => {
      try { pc.addTrack(t, stream); } catch {}
    });

    pc.onicecandidate = (e) => {
      if (e.candidate && id) sendSignal(id, 'ice', e.candidate, myUsername).catch(() => {});
    };

    // ✅ FIX 2: Remote track ka sahi tareeka - streams[0] pe bharosa nahi
    pc.ontrack = (e) => {
      try {
        let rs = remoteStreamRef.current;
        if (!rs) {
          rs = new MediaStream();
          remoteStreamRef.current = rs;
          setRemoteStream(rs);
        }
        if (e.track) {
          const exists = rs.getTracks().find(t => t.id === e.track.id);
          if (!exists) rs.addTrack(e.track);
          // state ko refresh karne ke liye naya reference do
          setRemoteStream(rs);
        } else if (e.streams && e.streams[0]) {
          remoteStreamRef.current = e.streams[0];
          setRemoteStream(e.streams[0]);
        }
      } catch {}
    };
    return pc;
  };

  const closePC = () => {
    try { pcRef.current?.close(); } catch {}
    pcRef.current = null;
    remoteStreamRef.current = null;
    try { localStreamRef.current?.getTracks().forEach(t => t.stop()); } catch {}
    localStreamRef.current = null;
  };

  const saveCallLog = async (status, duration) => {
    try {
      const raw = await AsyncStorage.getItem('@call_logs');
      const logs = raw ? JSON.parse(raw) : [];
      logs.unshift({ id: Date.now().toString(), name, username: toUsername || fromUsername, avatar: '', type: 'video', status, duration, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
      await AsyncStorage.setItem('@call_logs', JSON.stringify(logs.slice(0, 50)));
    } catch {}
  };

  const startRing = async () => {
    if (ringStartedRef.current) return;
    ringStartedRef.current = true;
    try { if (Platform.OS !== 'web') Vibration.vibrate([0, 1000, 400, 1000, 400, 1000], true); } catch {}
  };
  const stopRing = async () => { ringStartedRef.current = false; try { Vibration.cancel(); } catch {} };

  const safeGoBack = () => {
    if (endedRef.current) return;
    endedRef.current = true;
    if (pollRef.current) clearInterval(pollRef.current);
    stopRing(); closePC();
    navigation?.goBack?.();
  };

  const startSignalPolling = (id, isCaller) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      if (endedRef.current) return;
      try {
        const s = await getCallStatus(id);
        const st = s?.call?.status;
        if (st === 'rejected' || st === 'ended') {
          await stopRing(); clearInterval(pollRef.current);
          await saveCallLog('missed', '0:00');
          Alert.alert('Call', st === 'rejected' ? 'Call reject ho gaya' : 'Dusre ne call kaat diya');
          setTimeout(() => safeGoBack(), 800);
          return;
        }
        if (st === 'connected') { await stopRing(); setPhase('connected'); }

        const res = await getSignals(id, myUsername);
        const signals = res?.signals || [];
        for (const sig of signals) {
          const key = sig._id || sig.id || JSON.stringify(sig);
          if (signalSeenRef.current.has(key)) continue;
          if (sig.from === myUsername) { signalSeenRef.current.add(key); continue; }
          const pc = pcRef.current;
          if (!pc) continue;
          signalSeenRef.current.add(key);

          if (sig.type === 'offer' && !isCaller) {
            await pc.setRemoteDescription(new RTCSessionDescription(sig.data));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendSignal(id, 'answer', answer, myUsername);
            await stopRing(); setPhase('connected');
          }
          if (sig.type === 'answer' && isCaller) {
            if (!pc.currentRemoteDescription) {
              await pc.setRemoteDescription(new RTCSessionDescription(sig.data));
            }
            await stopRing(); setPhase('connected');
          }
          if (sig.type === 'ice' && sig.data) {
            try { await pc.addIceCandidate(new RTCIceCandidate(sig.data)); } catch {}
          }
        }
      } catch {}
    }, 1200);
  };

  useEffect(() => {
    let alive = true;
    let timeoutTimer = null;
    const init = async () => {
      if (isIncomingCall) {
        startRing();
        // ✅ FIX 3: Incoming me pehle se PC bana ke rakho, taaki offer miss na ho
        if (incomingCallId) {
          await createPC(incomingCallId);
          startSignalPolling(incomingCallId, false);
        }
        timeoutTimer = setTimeout(async () => {
          if (!alive || endedRef.current) return;
          if (phase !== 'connected') { await stopRing(); if (incomingCallId) await endCallApi(incomingCallId, 'ended'); safeGoBack(); }
        }, 30000);
        return;
      }
      if (!toUsername) { Alert.alert('Call', 'Username nahi mila'); return; }
      startRing();
      const res = await startCall(myUsername, toUsername, 'video');
      const id = res?.call?.id;
      if (!id || !alive) return;
      setCallId(id);

      const pc = await createPC(id);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendSignal(id, 'offer', offer, myUsername);
      startSignalPolling(id, true);

      timeoutTimer = setTimeout(async () => {
        if (!alive || endedRef.current) return;
        if (phase !== 'connected') { await stopRing(); if (id) await endCallApi(id, 'ended'); Alert.alert('No Answer', `${name} ne call nahi uthaya`); safeGoBack(); }
      }, 30000);
    };
    init();
    return () => { alive = false; if (pollRef.current) clearInterval(pollRef.current); if (timeoutTimer) clearTimeout(timeoutTimer); stopRing(); closePC(); };
  }, []);

  useEffect(() => {
    if (phase !== 'connected') return;
    const t = setInterval(() => setSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const mm = Math.floor(sec / 60).toString().padStart(2, '0');
  const ss = (sec % 60).toString().padStart(2, '0');

  const [pip, setPip] = useState({ x: W - 140, y: H * 0.58 });
  const pipRef = useRef(pip);
  pipRef.current = pip;
  const panResponder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, g) => { setPip({ x: Math.max(12, Math.min(W - 132, pipRef.current.x + g.dx)), y: Math.max(110, Math.min(H - 300, pipRef.current.y + g.dy)) }); },
    onPanResponderRelease: () => {},
  })).current;

  const toggleMic = () => {
    const on = !micOn; setMicOn(on);
    localStreamRef.current?.getAudioTracks().forEach(t => t.enabled = on);
  };
  const toggleCam = () => {
    const on = !camOn; setCamOn(on);
    localStreamRef.current?.getVideoTracks().forEach(t => t.enabled = on);
  };
  const switchCamera = async () => {
    try {
      if (Platform.OS !== 'web') {
        localStreamRef.current?.getVideoTracks().forEach(t => t._switchCamera?.());
        setFacing(facing === 'front' ? 'back' : 'front');
      }
    } catch {}
  };

  const endCall = async () => { await stopRing(); if (callId) await endCallApi(callId, 'ended'); await saveCallLog('outgoing', `${mm}:${ss}`); safeGoBack(); };
  const acceptCallBtn = async () => {
    if (!callId) return;
    await acceptCall(callId);
    await stopRing();
    await createPC(callId);
    setPhase('connected');
    startSignalPolling(callId, false);
  };
  const declineCall = async () => { await stopRing(); if (callId) await endCallApi(callId, 'rejected'); await saveCallLog('missed', '0:00'); safeGoBack(); };

  if (phase === 'incoming') {
    return (
      <View style={styles.incomingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0B0B0F" />
        <View style={styles.bgGlow} /><View style={styles.bgGlow2} />
        <View style={styles.incomingTop}><Ionicons name="videocam" size={20} color="#fff" /><Text style={styles.incomingVideoText}>NEXO VIDEO CALL</Text></View>
        <View style={styles.incomingAvatarBox}><Text style={styles.incomingAvatarText}>{initial}</Text></View>
        <Text style={styles.incomingName}>{name}</Text>
        <Text style={styles.incomingUsername}>{fromUsername ? '@' + fromUsername : toUsername ? '@' + toUsername : 'NEXO Call'}</Text>
        <View style={styles.ringRow}><View style={styles.liveDot} /><Text style={styles.incomingRinging}>Incoming Video Call...</Text></View>
        <Text style={styles.incomingSub}>HD Video • End-to-end encrypted</Text>
        <View style={styles.incomingBtnRow}>
          <View style={{ alignItems: 'center', gap: 10 }}>
            <TouchableOpacity onPress={declineCall} style={[styles.incomingBtn, { backgroundColor: '#FF3B30' }]}><Ionicons name="call" size={30} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} /></TouchableOpacity>
            <Text style={styles.incomingLabel}>Decline</Text>
          </View>
          <View style={{ alignItems: 'center', gap: 10 }}>
            <TouchableOpacity onPress={acceptCallBtn} style={[styles.incomingBtn, { backgroundColor: '#34C759' }]}><Ionicons name="videocam" size={30} color="#fff" /></TouchableOpacity>
            <Text style={styles.incomingLabel}>Accept</Text>
          </View>
        </View>
      </View>
    );
  }

  if (phase === 'calling') {
    return (
      <View style={styles.incomingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0B0B0F" />
        <View style={styles.bgGlow} /><View style={styles.bgGlow2} />
        <View style={styles.incomingTop}><Ionicons name="videocam" size={20} color="#fff" /><Text style={styles.incomingVideoText}>NEXO VIDEO CALL</Text></View>
        <View style={styles.incomingAvatarBox}><Text style={styles.incomingAvatarText}>{initial}</Text></View>
        <Text style={styles.incomingName}>{name}</Text>
        <Text style={styles.incomingUsername}>{toUsername ? '@' + toUsername : ''}</Text>
        <View style={styles.ringRow}><View style={[styles.liveDot, { backgroundColor: '#FFD60A' }]} /><Text style={styles.incomingRinging}>Ringing...</Text></View>
        <Text style={styles.incomingSub}>Saamne wale ke paas Incoming ja raha hai</Text>
        <View style={styles.incomingBtnRow}>
          <View style={{ alignItems: 'center', gap: 10 }}>
            <TouchableOpacity onPress={endCall} style={[styles.incomingBtn, { backgroundColor: '#FF3B30' }]}><Ionicons name="call" size={30} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} /></TouchableOpacity>
            <Text style={styles.incomingLabel}>Cancel</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <View style={StyleSheet.absoluteFill}>
        {remoteStream ? (
          <WebVideo stream={remoteStream} style={styles.remoteVideo} mirror={false} />
        ) : (
          <View style={styles.remotePlaceholder}>
            <View style={styles.remoteAvatar}><Text style={styles.remoteAvatarText}>{initial}</Text></View>
            <Text style={styles.remoteName}>{name}</Text>
            <Text style={styles.remoteNote}>Connecting video...</Text>
          </View>
        )}
        <View style={styles.topGradient} />
        <View style={styles.bottomGradient} />
      </View>
      <View style={styles.topBar}>
        <View style={styles.topCenter}>
          <Text style={styles.name}>{name}</Text>
          <View style={styles.timerRow}><View style={styles.liveDot} /><Text style={styles.timer}>{`${mm}:${ss}`}</Text><Text style={styles.encrypted}>  Encrypted</Text></View>
        </View>
        <TouchableOpacity onPress={switchCamera} style={styles.switchBtn}><Ionicons name="camera-reverse" size={24} color="#fff" /></TouchableOpacity>
      </View>
      <View style={[styles.pip, { left: pip.x, top: pip.y }]} {...panResponder.panHandlers}>
        {localStream && camOn ? (
          <WebVideo stream={localStream} style={styles.pipCam} mirror={true} />
        ) : (
          <View style={styles.pipOff}><Ionicons name="videocam-off" size={30} color="#fff" /><Text style={styles.pipOffText}>Camera Off</Text></View>
        )}
        <View style={styles.pipLabel}><Text style={styles.pipLabelText}>You  {camOn ? 'LIVE' : 'OFF'}</Text></View>
      </View>
      <View style={styles.bottom}>
        <View style={styles.qualityPill}><Ionicons name="wifi" size={12} color="#34C759" /><Text style={styles.qualityText}>HD  • {remoteStream ? 'Connected' : 'Connecting...'}</Text></View>
        <View style={styles.controlsRow}>
          <View style={styles.ctrlItem}><TouchableOpacity onPress={toggleMic} style={[styles.ctrlBtn, !micOn && styles.ctrlBtnOff]}><Ionicons name={micOn ? 'mic' : 'mic-off'} size={24} color={micOn ? '#fff' : '#000'} /></TouchableOpacity><Text style={styles.ctrlLabel}>{micOn ? 'Mute' : 'Unmute'}</Text></View>
          <View style={styles.ctrlItem}><TouchableOpacity onPress={toggleCam} style={[styles.ctrlBtn, !camOn && styles.ctrlBtnOff]}><Ionicons name={camOn ? 'videocam' : 'videocam-off'} size={24} color={camOn ? '#fff' : '#000'} /></TouchableOpacity><Text style={styles.ctrlLabel}>{camOn ? 'Stop Video' : 'Start Video'}</Text></View>
          <View style={styles.ctrlItem}><TouchableOpacity onPress={endCall} style={styles.endBtn}><Ionicons name="call" size={28} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} /></TouchableOpacity><Text style={[styles.ctrlLabel, { color: '#FF453A' }]}>End</Text></View>
          <View style={styles.ctrlItem}><TouchableOpacity onPress={() => setSpeakerOn(!speakerOn)} style={[styles.ctrlBtn, !speakerOn && styles.ctrlBtnOff]}><Ionicons name={speakerOn ? 'volume-high' : 'volume-mute'} size={24} color={speakerOn ? '#fff' : '#000'} /></TouchableOpacity><Text style={styles.ctrlLabel}>Speaker</Text></View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  remoteVideo: { flex: 1, backgroundColor: '#000' },
  remotePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0A0A0A' },
  remoteAvatar: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#B026A0', alignItems: 'center', justifyContent: 'center' },
  remoteAvatarText: { color: '#fff', fontSize: 48, fontWeight: '800' },
  remoteName: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 14 },
  remoteNote: { color: '#666', fontSize: 11, marginTop: 10 },
  topGradient: { position: 'absolute', top: 0, left: 0, right: 0, height: 140, backgroundColor: 'rgba(0,0,0,0.45)' },
  bottomGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 220, backgroundColor: 'rgba(0,0,0,0.55)' },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 18, paddingTop: 52 },
  topCenter: { flex: 1, alignItems: 'center' },
  name: { color: '#fff', fontSize: 20, fontWeight: '800' },
  timerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#34C759', marginRight: 6 },
  timer: { color: '#fff', fontSize: 14, fontWeight: '700' },
  encrypted: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
  switchBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.25)' },
  pip: { position: 'absolute', width: 118, height: 168, borderRadius: 16, overflow: 'hidden', backgroundColor: '#1C1C1E', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', elevation: 8 },
  pipCam: { flex: 1 },
  pipOff: { flex: 1, backgroundColor: '#1C1C1E', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10 },
  pipOffText: { color: '#fff', fontSize: 10, fontWeight: '600', textAlign: 'center' },
  pipLabel: { position: 'absolute', bottom: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  pipLabelText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 12, paddingBottom: 34, alignItems: 'center' },
  qualityPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, marginBottom: 16 },
  qualityText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  controlsRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', width: '100%', paddingHorizontal: 6 },
  ctrlItem: { width: 78, alignItems: 'center', gap: 8 },
  ctrlBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(30,30,30,0.85)', alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.25)' },
  ctrlBtnOff: { backgroundColor: '#fff' },
  endBtn: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center', marginTop: -5 },
  ctrlLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600', textAlign: 'center', width: 78 },
  incomingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0F' },
  bgGlow: { position: 'absolute', width: 340, height: 340, borderRadius: 170, backgroundColor: 'rgba(176,38,160,0.20)', top: 70, alignSelf: 'center' },
  bgGlow2: { position: 'absolute', width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(176,38,160,0.12)', top: 125, alignSelf: 'center' },
  incomingTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 },
  incomingVideoText: { color: '#fff', letterSpacing: 3, fontSize: 12, fontWeight: '700' },
  incomingAvatarBox: { width: 132, height: 132, borderRadius: 66, backgroundColor: '#B026A0', alignItems: 'center', justifyContent: 'center', elevation: 8 },
  incomingAvatarText: { color: '#fff', fontSize: 56, fontWeight: '800' },
  incomingName: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 20, textAlign: 'center' },
  incomingUsername: { color: '#999', fontSize: 14, marginTop: 4 },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  incomingRinging: { color: '#fff', fontSize: 14, fontWeight: '600' },
  incomingSub: { color: '#888', fontSize: 12, marginTop: 8, textAlign: 'center', paddingHorizontal: 30 },
  incomingBtnRow: { position: 'absolute', bottom: 38, flexDirection: 'row', gap: 90 },
  incomingBtn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', elevation: 6 },
  incomingLabel: { color: '#fff', fontWeight: '600', fontSize: 12 },
});