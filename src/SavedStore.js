// SavedStore.js - FINAL FIXED - Ab koi dusra Store nahi chahiye
// Activity wale colour + Full Post Save + App band hone pe bhi rahega

let savedIds = {}; // { '2': fullPostObject }
let listeners = [];
let isLoaded = false;

// ✅ AsyncStorage - App band karne pe bhi Saved rahega
let AsyncStorage = null;
try {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch (e) {
  AsyncStorage = null;
}

const STORAGE_KEY = '@nexo_saved_posts_v1';

// ✅ Load - App khulte hi purana Saved wapas lao
const loadFromStorage = async () => {
  if (!AsyncStorage || isLoaded) return;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      savedIds = JSON.parse(raw) || {};
      isLoaded = true;
      notify();
    }
  } catch {}
  isLoaded = true;
};
loadFromStorage();

// ✅ Save to Storage
const saveToStorage = async () => {
  if (!AsyncStorage) return;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(savedIds));
  } catch {}
};

// ✅ Notify - Har baar nayi list bhejega
const notify = () => {
  const list = Object.values(savedIds);
  listeners.forEach(cb => {
    try { cb(list); } catch {}
  });
};

// --- READ API ---
export const isSaved = (postId) => !!savedIds[String(postId)];
export const isPostSaved = (postId) => !!savedIds[String(postId)]; // ✅ Alias - Home wala ye maangta hai
export const getSavedIds = () => Object.keys(savedIds);
export const getSavedCount = () => Object.keys(savedIds).length;
export const getSaved = () => Object.values(savedIds);
export const getSavedPosts = () => Object.values(savedIds);

// --- WRITE API ---
// ✅ FIX 1 - Poora post save karo, adha nahi. Warna VideoDetail me video nahi khulega
const normalizePost = (post) => {
  if (!post || post.id === undefined) return null;
  return {
    // ✅ Poora post copy kar lo, kuch mat udao
    ...post,
    id: String(post.id),
    type: post.type || post.postType || 'post',
    title: post.title || post.text || post.caption || post.desc || 'Saved Post',
    text: post.text || post.title || post.caption || post.desc || '',
    desc: post.desc || post.text || post.title || '',
    name: post.name || post.author || post.username || post.user || 'Unknown',
    author: post.author || post.name || post.username || 'Unknown',
    handle: post.handle || post.username || post.userHandle || '',
    likes: post.likes ?? 0,
    // ✅ Video / Image ke liye ye sab chahiye hi chahiye
    videoUri: post.videoUri || post.video || post.uri || post.videoUrl || null,
    video: post.video || post.videoUri || null,
    image: post.image || post.cover || post.thumbnail || post.coverUri || null,
    cover: post.cover || post.image || post.thumbnail || null,
    thumbnail: post.thumbnail || post.cover || post.image || null,
    time: post.time || post.ago || '2h ago',
    color: post.color || '#7C3AED',
    emoji: post.emoji || '📌',
    savedAt: Date.now(),
  };
};

export const savePost = (post) => {
  const normalized = normalizePost(post);
  if (!normalized) return false;
  savedIds[normalized.id] = normalized;
  notify();
  saveToStorage();
  return true;
};

export const toggleSave = (post) => {
  if (!post || post.id === undefined) return false;
  const id = String(post.id);
  if (savedIds[id]) {
    delete savedIds[id];
    notify();
    saveToStorage();
    return false;
  } else {
    const normalized = normalizePost(post);
    if (!normalized) return false;
    savedIds[id] = normalized;
    notify();
    saveToStorage();
    return true;
  }
};

// --- Delete - Dono naam chalenge ---
export const unsavePost = (postId) => {
  delete savedIds[String(postId)];
  notify();
  saveToStorage();
};
export const removeSaved = (postId) => {
  delete savedIds[String(postId)];
  notify();
  saveToStorage();
};

export const clearSaved = () => {
  savedIds = {};
  notify();
  saveToStorage();
};

// --- Subscribe ---
export const subscribeSaved = (cb) => {
  listeners.push(cb);
  // ✅ Turant abhi wali list bhej do, taaki page khulte hi dikhe
  try { cb(Object.values(savedIds)); } catch {}
  // ✅ Agar storage se load nahi hua toh load karke phir notify karo
  loadFromStorage();
  return () => { listeners = listeners.filter(l => l !== cb); };
};
