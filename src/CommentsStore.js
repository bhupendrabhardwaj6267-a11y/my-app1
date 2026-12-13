// commentsStore.js - FINAL FIXED - NO DUMMY - Har post ka comment alag + Backend + Cache
// 👈 File ka naam chhota 'c' se rakhna - commentsStore.js
import AsyncStorage from '@react-native-async-storage/async-storage';

let store = {}; // { postId: [comments] }
let counts = {}; // { postId: number } - Backend wala sachha count
let listeners = new Set();
let loaded = false;

function notifyAll() {
  listeners.forEach(cb => { try { cb(); } catch {} });
}

export function subscribeComments(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

// ✅ FIX - Cache se pehle load karo, taaki app khulte hi sahi count aaye
const loadFromCache = async () => {
  if (loaded) return;
  loaded = true;
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cKeys = keys.filter(k => k.startsWith('nexo_comment_count_') || k.startsWith('nexo_comments_'));
    if (cKeys.length === 0) return;
    const pairs = await AsyncStorage.multiGet(cKeys);
    pairs.forEach(([k, v]) => {
      try {
        if (k.startsWith('nexo_comment_count_')) {
          const id = k.replace('nexo_comment_count_', '');
          counts[id] = Number(v) || 0;
        }
        if (k.startsWith('nexo_comments_')) {
          const id = k.replace('nexo_comments_', '');
          const parsed = JSON.parse(v);
          if (Array.isArray(parsed)) store[id] = parsed;
        }
      } catch {}
    });
    notifyAll();
  } catch {}
};
loadFromCache();

const saveCountToCache = async (postId, n) => {
  try { await AsyncStorage.setItem(`nexo_comment_count_${String(postId)}`, String(n)); } catch {}
};
const saveCommentsToCache = async (postId, list) => {
  try { await AsyncStorage.setItem(`nexo_comments_${String(postId)}`, JSON.stringify(list || [])); } catch {}
};

// ✅ FIX - Dummy khatam - Naya post = 0 comment, 6 nahi
export const getCommentsForPost = (postId) => {
  const key = String(postId || '1');
  if (!store[key]) {
    store[key] = []; // ✅ Pehle 6 dummy aate the, ab khali aayega
  }
  return store[key];
};

export const saveCommentsForPost = (postId, comments) => {
  const key = String(postId || '1');
  const list = Array.isArray(comments) ? comments : [];
  store[key] = list;
  // ✅ Count = Top comments + unke replies, taaki VideoDetail aur CommentsScreen dono same dikhe
  const total = list.reduce((s, c) => s + 1 + (Array.isArray(c.replies) ? c.replies.length : 0), 0);
  counts[key] = total;
  saveCountToCache(key, total);
  saveCommentsToCache(key, list);
  notifyAll(); // ✅ Save hote hi sabko bata do - Count badh gaya
  return list;
};

// ✅ FIX - YE 3 FUNCTION PEHLE THE HI NAHI, ISLIYE VIDEO DETAIL ME COUNT BADHTA HI NAHI THA
export const getCommentCount = (postId) => {
  const key = String(postId || '1');
  // 1. Agar humne kabhi backend se count set kiya hai, wahi sach hai
  if (counts[key] !== undefined) return counts[key];
  // 2. Nahi to local list se gino
  if (store[key]) {
    return store[key].reduce((s, c) => s + 1 + (Array.isArray(c.replies) ? c.replies.length : 0), 0);
  }
  // 3. Naya post = 0, Dummy 6 nahi
  return 0;
};

export const setCommentCount = async (postId, count) => {
  const key = String(postId || '1');
  const n = Math.max(0, Number(count) || 0);
  counts[key] = n;
  await saveCountToCache(key, n);
  notifyAll();
  return n;
};

// PostComments se ye call hoga - Comment bhejte hi VideoDetail me 4 -> 5
export const addComment = async (postId, delta = 1) => {
  const key = String(postId || '1');
  const current = getCommentCount(key);
  const n = Math.max(0, current + delta);
  counts[key] = n;
  await saveCountToCache(key, n);
  notifyAll();
  return n;
};
export const incrementCommentCount = addComment;
export const decrementCommentCount = async (postId) => addComment(postId, -1);

// ✅ NAYA - Ek comment local list me bhi jod do, taaki wapas aane pe dikhe
export const addCommentToPost = async (postId, comment) => {
  const key = String(postId || '1');
  const list = getCommentsForPost(key);
  const next = [comment, ...list];
  store[key] = next;
  await saveCommentsToCache(key, next);
  await addComment(key, 1);
  return next;
};

// ✅ NAYA - Backend se aayi list ko Store me daal do, Dummy se replace kar do
export const syncCommentsFromBackend = async (postId, backendList) => {
  const key = String(postId || '1');
  if (!Array.isArray(backendList)) return getCommentCount(key);
  // Backend wali list hi sach hai, purani dummy / local ko hata do
  store[key] = backendList;
  const total = backendList.reduce((s, c) => s + 1 + (Array.isArray(c.replies) ? c.replies.length : 0), 0);
  counts[key] = total;
  await saveCountToCache(key, total);
  await saveCommentsToCache(key, backendList);
  notifyAll();
  return total;
};

// App start pe cache se load karne ke liye - Home / App.js se ek baar call kar de
export const loadCommentCounts = async () => {
  await loadFromCache();
  return counts;
};

// Kisi ek post ka cache saaf karna ho to
export const clearCommentsForPost = async (postId) => {
  const key = String(postId || '1');
  delete store[key];
  delete counts[key];
  try {
    await AsyncStorage.removeItem(`nexo_comment_count_${key}`);
    await AsyncStorage.removeItem(`nexo_comments_${key}`);
  } catch {}
  notifyAll();
};