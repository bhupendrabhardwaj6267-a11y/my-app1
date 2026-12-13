// PrivacyStore - FINAL FIXED - Ab ye nakli Store nahi hai - Backend wala Privacy hi chalega
// ✅ FIX - Pehle isme Rahul / Fake Account / Aman / hate-spam-fake hardcoded the - Sabko wahi dikhta tha
// ✅ FIX - Pehle isPrivate: true tha - Sabka account Private dikhta tha
// Ab shuru me sab khaali / default hoga, asli data Backend se aayega
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPrivacy as getPrivacyBackend, savePrivacy as savePrivacyBackend } from './api';

const KEY = 'nexo_privacy_cache';
// ✅ FIX - Hardcoded sab HATA DIYA - Ab koi bhi fake Block / Mute / Hidden Word nahi dikhega
let state = {
  isPrivate: false,
  showActivity: true,
  whoCanTag: 'Everyone', // Everyone | Followers | Nobody
  commentSetting: 'Everyone', // Everyone | Followers | Nobody
  messagePermission: 'Everyone',
  whoCanMessage: 'Everyone',
  whoCanAddGroup: 'My Contacts',
  sensitiveContent: true,
  spamProtection: true,
  blocked: [],
  muted: [],
  hiddenWords: [],
};

let listeners = [];
export const getPrivacy = () => state;

// ✅ FIX - Pehle updatePrivacy sirf memory me badalta tha - Ab chaaho to Backend me bhi save hoga
// Privacy.js wala updatePrivacy(patch) purana tarika bhi chalega - Usme Backend wala alag se save hota hai, isliye yahan dobara save nahi karenge
export const updatePrivacy = (patch) => {
  if (!patch || typeof patch !== 'object') return;
  // ✅ FIX - Blocked ko yahan se save mat karo - Block ka alag Backend hai, wahi chalega
  // Agar koi purani screen updatePrivacy({ blocked: [...] }) bhej de to usko bhi le lo, par Backend me mat bhejo
  const cleanPatch = { ...patch };
  if (Array.isArray(cleanPatch.hiddenWords)) {
    cleanPatch.hiddenWords = [...new Set(cleanPatch.hiddenWords.map(w => String(w || '').trim().toLowerCase()).filter(Boolean))];
  }
  if (cleanPatch.whoCanMessage !== undefined) cleanPatch.messagePermission = String(cleanPatch.whoCanMessage);
  state = { ...state, ...cleanPatch };
  listeners.forEach(cb => cb(state));
  // Phone me cache karo taaki App band karke kholo to khaali na dikhe
  AsyncStorage.setItem(KEY, JSON.stringify({ ...state, blocked: [] })).catch(() => {});
};

export const setPrivacy = (patch) => updatePrivacy(patch);

export const subscribePrivacy = (cb) => {
  listeners.push(cb);
  // ✅ FIX - Pehle subscribe karte hi purana hardcoded data bhej deta tha - Ab jo asli state hai wahi jayega
  cb(state);
  return () => { listeners = listeners.filter(l => l !== cb); };
};

// ✅ FIX - NAYA - Backend se Privacy lao - Privacy.js khulte hi isko call karo
export const loadPrivacy = async (handle) => {
  const me = String(handle || '').replace(/@/g, '').trim().toLowerCase();
  if (!me) return state;
  try {
    const res = await getPrivacyBackend(me);
    if (res && res.success !== false) {
      const d = res.privacy || res || {};
      const patch = {};
      if (d.isPrivate !== undefined) patch.isPrivate = !!d.isPrivate;
      if (d.showActivity !== undefined) patch.showActivity = !!d.showActivity;
      if (d.whoCanTag) patch.whoCanTag = d.whoCanTag;
      if (d.commentSetting) patch.commentSetting = d.commentSetting;
      if (d.messagePermission) patch.messagePermission = d.messagePermission;
      if (d.whoCanMessage) { patch.whoCanMessage = d.whoCanMessage; patch.messagePermission = d.whoCanMessage; }
      if (d.whoCanAddGroup) patch.whoCanAddGroup = d.whoCanAddGroup;
      if (d.sensitiveContent !== undefined) patch.sensitiveContent = !!d.sensitiveContent;
      if (d.spamProtection !== undefined) patch.spamProtection = !!d.spamProtection;
      if (Array.isArray(d.muted)) patch.muted = d.muted;
      if (Array.isArray(d.hiddenWords)) patch.hiddenWords = [...new Set(d.hiddenWords.map(w => String(w || '').trim().toLowerCase()).filter(Boolean))];
      // ✅ FIX - Blocked yahan se mat lo - Block ka alag Backend hai, BlockedStore se aayega
      state = { ...state, ...patch };
      listeners.forEach(cb => cb(state));
      await AsyncStorage.setItem(KEY, JSON.stringify({ ...state, blocked: [] }));
    }
  } catch {
    // Backend nahi chala to Phone wala cache dikhao
    try {
      const saved = await AsyncStorage.getItem(KEY);
      if (saved) { state = { ...state, ...JSON.parse(saved), blocked: [] }; listeners.forEach(cb => cb(state)); }
    } catch {}
  }
  return state;
};

// ✅ FIX - NAYA - Backend me Privacy save karo - Privacy.js me savePrivacy() isi ko call karega
export const savePrivacyToBackend = async (handle, patch) => {
  const me = String(handle || '').replace(/@/g, '').trim().toLowerCase();
  if (!me) return { success: false };
  updatePrivacy(patch || {});
  try {
    const { blocked, ...rest } = patch || {};
    const res = await savePrivacyBackend(me, rest);
    return res;
  } catch { return { success: false }; }
};

// ✅ FIX - NAYA - Logout pe sab saaf karo, nahi to dusre bande ko pehle wale ka Privacy dikhega
export const clearPrivacy = async () => {
  state = {
    isPrivate: false, showActivity: true, whoCanTag: 'Everyone',
    commentSetting: 'Everyone', messagePermission: 'Everyone',
    whoCanMessage: 'Everyone', whoCanAddGroup: 'My Contacts',
    sensitiveContent: true, spamProtection: true,
    blocked: [], muted: [], hiddenWords: [],
  };
  listeners.forEach(cb => cb(state));
  await AsyncStorage.removeItem(KEY).catch(() => {});
};

export default { getPrivacy, updatePrivacy, setPrivacy, subscribePrivacy, loadPrivacy, savePrivacyToBackend, clearPrivacy };