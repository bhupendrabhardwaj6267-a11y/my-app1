// FILE: src/SendStore.js - SEND STORE - FINAL FIXED - Shorts + Post + VideoDetail sab ek hi
// Rule: Count tabhi badhega jab SendScreen / SendShorts me sach me Send dabayega
// Shorts / VideoDetail Icon dabane pe Count NAHI badhega
import AsyncStorage from '@react-native-async-storage/async-storage';

// ✅ Key - Har Post ka alag hoga - Shorts ka id '1' ho ya Post ka id, sabke liye same rule
const normalizePostId = (postId) => {
  // Agar poora video object aa gaya to uska id nikaal lo
  if (postId && typeof postId === 'object') return String(postId.id || postId.postId || 'default');
  return String(postId || 'default');
};
const getSentKey = (postId) => `@nexo_sent_${normalizePostId(postId).replace(/[^a-zA-Z0-9]/g, '_')}`;
const getShareKey = (postId) => `@nexo_share_count_${normalizePostId(postId).replace(/[^a-zA-Z0-9]/g, '_')}`;
const getSendKey = (postId) => getShareKey(postId); // ✅ Send = Share, ek hi Key hai
const getTotalSentKey = () => `@nexo_total_sent_all`;

// ✅ Listeners - Kahi bhi Count badle, sab jagah update hoga
const listeners = new Set();
const notify = () => listeners.forEach(fn => { try { fn(); } catch {} });
export const subscribeSend = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const subscribeShare = subscribeSend; // ✅ Purana naam bhi chalega

// ✅ In-Memory Cache - Bar bar Phone se padhna nahi padega, Fast hoga
const cacheSent = new Map(); // postId -> [userIds]
const cacheShare = new Map(); // postId -> number

// ✅ ID saaf karo - '@rahul.s' / 'Rahul' / '1' sab ek jaisa ban jayega, Duplicate nahi hoga
const cleanUserId = (u) => String(u || '').replace('@', '').toLowerCase().trim();

// ✅ SENT IDS LAO - Is Post ko kin logo ko bheja hai
export const getSentIds = async (postId) => {
  const pid = normalizePostId(postId);
  if (cacheSent.has(pid)) return cacheSent.get(pid);
  try {
    const raw = await AsyncStorage.getItem(getSentKey(pid));
    const ids = raw ? JSON.parse(raw) : [];
    cacheSent.set(pid, ids);
    return ids;
  } catch { return []; }
};

// ✅ SYNC WALA - Bina await ke turant dikhane ke liye
export const getSentIdsSync = (postId) => {
  return cacheSent.get(normalizePostId(postId)) || [];
};

// ✅ EK USER KO SENT KARO - Dobara nahi hoga - YAHI EK JAGAH COUNT BADHEGA
// Shorts / Post / VideoDetail - Sab yahi se Count badhayenge, aur kahi se nahi
export const markAsSent = async (postId, userIds) => {
  const pid = normalizePostId(postId);
  const old = await getSentIds(pid);
  const ids = Array.isArray(userIds) ? userIds : [userIds];
  // ✅ Pehle se Sent wale ko filter karo - Duplicate nahi jayega
  // Username ho ya id, clean karke compare karo
  const oldClean = old.map(cleanUserId);
  const fresh = ids.map(id => String(id)).filter(id => id && !oldClean.includes(cleanUserId(id)));
  if (fresh.length === 0) return old; // Sab pehle se Sent hai - Count nahi badhega
  const next = [...old, ...fresh];
  cacheSent.set(pid, next);
  try {
    await AsyncStorage.setItem(getSentKey(pid), JSON.stringify(next));
    // ✅ Send Count = Sent Count - Kyuki Send = Share hi hai, alag se +1 mat karo
    // Pehle bug tha: incrementShareCount() alag se +1 karta tha, double ho jata tha
    const newShare = next.length;
    cacheShare.set(pid, newShare);
    await AsyncStorage.setItem(getShareKey(pid), String(newShare));
    // ✅ Total Sent bhi update karo
    const oldTotalRaw = await AsyncStorage.getItem(getTotalSentKey());
    const oldTotal = oldTotalRaw ? parseInt(oldTotalRaw, 10) : 0;
    await AsyncStorage.setItem(getTotalSentKey(), String(oldTotal + fresh.length));
  } catch {}
  notify();
  return next;
};
// ✅ Send naam se bhi same function - Shorts me markAsSent ya markAsSend kuch bhi bolo, chalega
export const markAsSend = markAsSent;
export const markAsShared = markAsSent;

// ✅ KYA IS USER KO PEHLE SE BHEJA HAI?
export const isAlreadySent = async (postId, userId) => {
  const ids = await getSentIds(postId);
  return ids.map(cleanUserId).includes(cleanUserId(userId));
};
export const isAlreadySentSync = (postId, userId) => {
  return getSentIdsSync(postId).map(cleanUserId).includes(cleanUserId(userId));
};
export const isAlreadySend = isAlreadySent;

// ✅ SENT COUNT - Kitne logo ko bheja
export const getSentCount = async (postId) => {
  const ids = await getSentIds(postId);
  return ids.length;
};
export const getSentCountSync = (postId) => {
  return getSentIdsSync(postId).length;
};
// ✅ Send naam se bhi same - Shorts me getSendCount dhoondhega to milega
export const getSendCount = getSentCount;
export const getSendCountSync = getSentCountSync;

// ✅ SHARE COUNT - VideoDetail / Shorts me dikhega - Hamesha Sent se kam nahi hoga
export const getShareCount = async (postId, base = 0) => {
  const pid = normalizePostId(postId);
  const sent = await getSentCount(pid);
  if (cacheShare.has(pid)) return Math.max(cacheShare.get(pid), sent, base);
  try {
    const raw = await AsyncStorage.getItem(getShareKey(pid));
    const saved = raw ? parseInt(raw, 10) : 0;
    // ✅ FIX - Agar pehle galat Count SAVE ho gaya hai (Icon dabane se), to Sent se compare karke sahi karo
    const total = Math.max(saved, sent, base);
    cacheShare.set(pid, total);
    return total;
  } catch { return Math.max(sent, base); }
};
// ✅ Send Count bhi same hai
export const getSendTotal = getShareCount;

// ✅ Internal - Sirf markAsSent se hi call hoga, bahar se nahi
// Bahar se koi isko call karega to bhi Sent se kam nahi hoga
export const incrementShareCount = async (postId, by = 1) => {
  const pid = normalizePostId(postId);
  const sent = await getSentCount(pid);
  const cur = cacheShare.has(pid) ? cacheShare.get(pid) : sent;
  const next = Math.max(cur + by, sent);
  cacheShare.set(pid, next);
  try { await AsyncStorage.setItem(getShareKey(pid), String(next)); } catch {}
  notify();
  return next;
};
export const incrementSendCount = incrementShareCount;

// ✅ FIX - YEHI MAIN BUG THA
// Pehle: onShareButtonPress -> incrementShareCount(+1) -> Icon dabate hi Count badh jata tha
// Ab: onShareButtonPress / onSendButtonPress -> Sirf Count padhega, badhayega NAHI
// Count tabhi badhega jab SendScreen / SendShorts me markAsSent() call hoga
export const onShareButtonPress = async (postId) => {
  const count = await getShareCount(postId, 0);
  return count; // ✅ Count badhaya nahi, sirf wapas diya
};
export const onSendButtonPress = onShareButtonPress; // ✅ Shorts wala naam bhi chalega

// ✅ TOTAL SENT - Saare Post milake kitne bheje
export const getTotalSent = async () => {
  try {
    const raw = await AsyncStorage.getItem(getTotalSentKey());
    return raw ? parseInt(raw, 10) : 0;
  } catch { return 0; }
};
export const getTotalSend = getTotalSent;

// ✅ Ek Post ka Sent Clear karo - Testing ke liye - Purana galat Count clear karne ke liye
export const clearSentForPost = async (postId) => {
  const pid = normalizePostId(postId);
  cacheSent.delete(pid);
  cacheShare.delete(pid);
  try {
    await AsyncStorage.removeItem(getSentKey(pid));
    await AsyncStorage.removeItem(getShareKey(pid));
  } catch {}
  notify();
};
export const clearSendForPost = clearSentForPost;

// ✅ Sab Clear karo - Logout pe
export const clearAllSent = async () => {
  cacheSent.clear();
  cacheShare.clear();
  try {
    const keys = await AsyncStorage.getAllKeys();
    const toRemove = keys.filter(k => k.startsWith('@nexo_sent_') || k.startsWith('@nexo_share_count_') || k === getTotalSentKey());
    if (toRemove.length) await AsyncStorage.multiRemove(toRemove);
  } catch {}
  notify();
};
export const clearAllSend = clearAllSent;
