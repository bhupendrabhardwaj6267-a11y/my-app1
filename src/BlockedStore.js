// FILE: src/BlockedStore.js - FINAL FIXED - Ab ye nakli Store nahi hai - Backend wala Block hi chalega
// ✅ FIX - Pehle isme Rahul / Sneha hardcoded the - Sabko Blocked dikhte the, chahe Block kiya hi na ho
// ✅ FIX - Pehle ye sirf Phone me tha - Dusre phone pe Block gayab ho jata tha
// Ab ye sirf Backend ka cache hai - Asli Block hamesha Backend me rahega
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getBlocked as getBlockedBackend, unblockUser as unblockUserBackend, blockUser as blockUserBackend } from './api';
import { getProfile } from './ProfileStore';

const KEY = 'nexo_blocked_users';
// ✅ FIX - Hardcoded Rahul / Sneha HATA DIYE - Ab shuru me khaali hoga, Backend se aayega
let blocked = [];
let listeners = [];
let myHandle = '';

const clean = (v) => String(v || '').replace(/@/g, '').trim().toLowerCase();

const notify = () => listeners.forEach(fn => fn([...blocked]));

const normalizeBlocked = (list) => {
  const seen = new Set(); const out = [];
  for (const b of (Array.isArray(list) ? list : [])) {
    const h = clean(b.target || b.username || b.handle || '');
    if (!h) continue;
    if (seen.has(h)) continue;
    seen.add(h);
    out.push({
      id: String(b.id || `blocked_${h}`),
      name: b.name || b.fullName || h || 'User',
      handle: '@' + h,
      username: h,
      target: h,
      photo: b.photo || b.avatar || null,
    });
  }
  return out;
};

const getMyHandle = () => {
  const h = clean(getProfile()?.username || '');
  if (h) myHandle = h;
  return myHandle || h;
};

export const getBlocked = () => [...blocked];

export const subscribeBlocked = (fn) => {
  listeners.push(fn);
  fn([...blocked]);
  return () => { listeners = listeners.filter(l => l !== fn); };
};

// ✅ FIX - Pehle loadBlocked sirf Phone se laata tha - Ab pehle Backend se laayega, fir Phone me cache karega
export const loadBlocked = async (handle) => {
  const me = clean(handle || getMyHandle());
  if (!me) return [...blocked];
  try {
    const res = await getBlockedBackend(me);
    const list = Array.isArray(res) ? res : (res?.blocked || []);
    blocked = normalizeBlocked(list);
    await AsyncStorage.setItem(KEY, JSON.stringify(blocked));
    notify();
  } catch {
    // Backend nahi chala to Phone wala cache dikhao - Khaali mat dikhao
    try {
      const saved = await AsyncStorage.getItem(KEY);
      if (saved) { blocked = normalizeBlocked(JSON.parse(saved)); notify(); }
    } catch {}
  }
  return [...blocked];
};

// ✅ FIX - Pehle blockUser sirf Phone me daalta tha - Ab pehle Backend me Block karega, fir list refresh karega
// Purani wali signature bhi chalegi - blockUser(userObject) ya blockUser('username', from)
export const blockUser = async (user, from) => {
  const target = clean(typeof user === 'string' ? user : (user?.username || user?.handle || user?.target || ''));
  const me = clean(from || getMyHandle());
  if (!target || !me) return { success: false };
  try { await blockUserBackend(target, me); } catch {}
  await loadBlocked(me);
  return { success: true };
};

// ✅ FIX - Pehle unblockUser sirf id se Phone se hatata tha - Ab Backend se Unblock karega, nahi to wapas aa jata tha
// Purani wali signature bhi chalegi - unblockUser('id') ya unblockUser('username')
export const unblockUser = async (idOrUsername, from) => {
  const me = clean(from || getMyHandle());
  // Pehle list me se username dhoondo - id aaya ho to uska username nikaalo
  const found = blocked.find(b => String(b.id) === String(idOrUsername) || clean(b.username) === clean(idOrUsername) || clean(b.handle) === clean(idOrUsername));
  const target = clean(found?.username || idOrUsername);
  if (!target) return { success: false };
  // Turant list se hatao taaki UI fast lage
  blocked = blocked.filter(b => clean(b.username) !== target);
  await AsyncStorage.setItem(KEY, JSON.stringify(blocked));
  notify();
  if (!me) return { success: true };
  try { await unblockUserBackend(target, me); } catch {}
  await loadBlocked(me);
  return { success: true };
};

// ✅ FIX - Naya - Kabhi-kabhi kisi screen ko turant clear karna ho to
export const clearBlockedCache = async () => {
  blocked = [];
  await AsyncStorage.removeItem(KEY);
  notify();
};
export default { getBlocked, subscribeBlocked, loadBlocked, blockUser, unblockUser, clearBlockedCache };