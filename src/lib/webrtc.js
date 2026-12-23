import { Platform } from 'react-native';

let RTCPeerConnection;
let RTCIceCandidate;
let RTCSessionDescription;
let RTCView;
let mediaDevices;

if (Platform.OS === 'web') {
  // Laptop / Web ke liye - browser wala WebRTC
  RTCPeerConnection = window.RTCPeerConnection;
  RTCIceCandidate = window.RTCIceCandidate;
  RTCSessionDescription = window.RTCSessionDescription;
  mediaDevices = navigator.mediaDevices;
  RTCView = 'video';
} else {
  // Mobile ke liye - native wala WebRTC
  const WebRTC = require('react-native-webrtc');
  RTCPeerConnection = WebRTC.RTCPeerConnection;
  RTCIceCandidate = WebRTC.RTCIceCandidate;
  RTCSessionDescription = WebRTC.RTCSessionDescription;
  RTCView = WebRTC.RTCView;
  mediaDevices = WebRTC.mediaDevices;
}

export {
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  RTCView,
  mediaDevices,
};