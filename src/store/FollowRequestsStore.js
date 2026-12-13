// File: src/store/FollowRequestsStore.js - TEST WALI - 2 nayi ID
import AsyncStorage from '@react-native-async-storage/async-storage';

// ✅ TEST KE LIYE 2 NAYI ID - Ye Followers me pehle se nahi hain
const INITIAL_RECEIVED = [
  { id: 'test1', name: 'Vikash Kumar', username: '@vikash.kumar', bio: 'Fitness | Gym 💪', color: '#10B981', time: '2m', mutual: '3 mutual', verified: false },
  { id: 'test2', name: 'Sneha Patel', username: '@sneha.patel', bio: 'Dancer | Reels ❤️', color: '#F59E0B', time: '5m', mutual: '21 mutual', verified: true },
];
const INITIAL_SENT = [
  { id: 's1', name: 'Rohan Mehta', username: '@rohan.mehta', bio: 'Photographer 📸', color: '#7C3AED', time: '3d', verified: true },
];

let receivedList = [...INITIAL_RECEIVED];
let sentList = [...INITIAL_SENT];
let listeners = new Set();
let loaded = false;
// ✅ v2 -> v3, taaki purana 0 wala data na aaye, nayi 2 ID aa jaye
const KEY = 'nexo_follow_requests_v3';

const notify = () => {
  const snap = { received: [...receivedList], sent: [...sentList] };
  listeners.forEach(l => { try { l(snap); } catch(e) {} });
  AsyncStorage.setItem(KEY, JSON.stringify(snap)).catch(()=>{});
};

export const loadFollowRequests = async () => {
  if (loaded) return { received: [...receivedList], sent: [...sentList] };
  try {
    const s = await AsyncStorage.getItem(KEY);
    if (s !== null) {
      const p = JSON.parse(s);
      if (p && Array.isArray(p.received)) receivedList = p.received;
      if (p && Array.isArray(p.sent)) sentList = p.sent;
    }
    await AsyncStorage.removeItem('nexo_requests');
    await AsyncStorage.removeItem('nexo_sent');
  } catch(e) {}
  loaded = true;
  return { received: [...receivedList], sent: [...sentList] };
};

export const getFollowRequests = () => ({ received: [...receivedList], sent: [...sentList] });
export const getReceivedRequests = () => [...receivedList];
export const getSentRequests = () => [...sentList];

const _removeReceivedById = (idOrUser) => {
  const id = typeof idOrUser === 'object' ? (idOrUser.id || idOrUser.username) : idOrUser;
  const before = receivedList.length;
  receivedList = receivedList.filter(x => x.id !== id && x.username !== id);
  if (receivedList.length !== before) notify();
};
const _removeSentById = (idOrUser) => {
  const id = typeof idOrUser === 'object' ? (idOrUser.id || idOrUser.username) : idOrUser;
  const before = sentList.length;
  sentList = sentList.filter(x => x.id !== id && x.username !== id);
  if (sentList.length !== before) notify();
};

export const removeReceivedRequest = _removeReceivedById;
export const removeReceived = _removeReceivedById;
export const removeSentRequest = _removeSentById;
export const removeSent = _removeSentById;

export const clearReceivedRequests = () => { if (receivedList.length === 0) return; receivedList = []; notify(); };
export const clearSentRequests = () => { if (sentList.length === 0) return; sentList = []; notify(); };
export const confirmAllRequests = () => { const all = [...receivedList]; receivedList = []; notify(); return all; };

export const resetFollowRequests = async () => {
  await AsyncStorage.removeItem(KEY);
  loaded = false;
  receivedList = [...INITIAL_RECEIVED];
  sentList = [...INITIAL_SENT];
  notify();
  return { received: [...receivedList], sent: [...sentList] };
};

export const subscribeFollowRequests = (cb) => {
  listeners.add(cb);
  try { cb({ received: [...receivedList], sent: [...sentList] }); } catch(e) {}
  return () => { listeners.delete(cb); };
};
