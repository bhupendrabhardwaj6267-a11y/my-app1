// File: FollowStore.js - PROFESSIONAL - Single Source of Truth for Followers
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'nexo_followers_v2';

// ---------- Initial Data ----------
let followersList = [
  { id: 'user_1001', name: 'Aarav Sharma', username: '@aarav.sharma', bio: 'Photographer 📸', color: '#7C3AED', verified: true, isFollowingBack: false, mutual: false, isTop: true, followersCount: 3200 },
  { id: 'user_1002', name: 'Priya Verma', username: '@priya.verma', bio: 'Travel • Food ✈️', color: '#EC4899', verified: false, isFollowingBack: false, mutual: false, isTop: true, followersCount: 1800 },
  { id: 'user_1003', name: 'Aman Singh', username: '@aman.singh', bio: 'Coder 💻', color: '#0EA5E9', verified: false, isFollowingBack: true, mutual: true, isTop: true, followersCount: 2400 },
];

let listeners = new Set();
let loaded = false;

// ---------- Helpers - Professional ----------
// Username ko hamesha ek jaisa banao: "@Aarav.Sharma" -> "aarav.sharma"
const normalizeUsername = (value) => {
  if (!value || typeof value !== 'string') return '';
  return value.trim().toLowerCase().replace(/^@+/, '');
};

// Object ya string se username nikalo - ID ko kabhi username mat banao
const getUsernameOf = (user) => {
  if (!user) return '';
  if (typeof user === 'string') {
    // Sirf tabhi username mano jab @ ho ya plain naam ho, ID jaisa na ho
    if (user.includes('@')) return normalizeUsername(user);
    if (user.startsWith('user_') || user.startsWith('follow_') || /^r\d+$/i.test(user) || /^\d+$/.test(user)) return '';
    return normalizeUsername(user);
  }
  return normalizeUsername(user.username);
};

// ID ko hamesha ek jaisa banao
const getIdOf = (user) => {
  if (!user) return '';
  if (typeof user === 'string') return user.trim().toLowerCase();
  return String(user.id || '').trim().toLowerCase();
};

// Do user same hain ya nahi - Sirf 2 tarike se check hoga
const isSameUser = (a, b) => {
  const aId = getIdOf(a), bId = getIdOf(b);
  // 1. Dono ki ID same hai -> same user
  // Lekin r1 aur user_1001 alag ID hain, isliye ID se hi final mat karo
  if (aId && bId && aId === bId) return true;

  const aUn = getUsernameOf(a), bUn = getUsernameOf(b);
  // 2. Dono ka username same hai -> same user (Ye hi asli pehchan hai)
  // Aarav chahe r1 se aaye ya user_1001 se, @aarav.sharma ek hi hai
  if (aUn && bUn && aUn === bUn) return true;

  return false;
};

// User ko hamesha ek format me rakho
const normalizeUser = (user, fallbackId) => {
  const username = getUsernameOf(user) || normalizeUsername(user?.username);
  return {
    id: getIdOf(user) || fallbackId || `user_${Date.now()}`,
    name: user?.name || username || 'User',
    username: username ? `@${username}` : (user?.username || ''),
    bio: user?.bio || '',
    color: user?.color || '#7C3AED',
    verified: !!user?.verified,
    isFollowingBack: !!user?.isFollowingBack,
    mutual: !!(user?.mutual || user?.isFollowingBack),
    isTop: !!user?.isTop,
    followersCount: user?.followersCount || 0,
  };
};

// List me se duplicate hatao - username ke hisab se
const dedupeList = (list) => {
  const seen = new Set();
  const out = [];
  for (const u of list) {
    const key = getUsernameOf(u) || getIdOf(u);
    if (!key) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(u);
  }
  return out;
};

const buildFollowMap = () => {
  const map = {};
  followersList.forEach(u => { map[u.username] = u.isFollowingBack; map[u.id] = u.isFollowingBack; });
  return map;
};

const notify = () => {
  const map = buildFollowMap();
  listeners.forEach(l => { try { l(map); } catch (e) {} });
  AsyncStorage.setItem(KEY, JSON.stringify(followersList)).catch(() => {});
};

// ---------- Load ----------
export const loadFromPhone = async () => {
  if (loaded) return [...followersList];
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved !== null) {
      // Saved hai to wahi sach hai - chahe khaali [] hi kyu na ho
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        followersList = dedupeList(parsed.map(u => normalizeUser(u)));
      }
    }
    // Purani keys saaf karo
    await AsyncStorage.removeItem('nexo_followers');
    await AsyncStorage.removeItem('nexo_followers_count');
  } catch (e) {}
  loaded = true;
  return [...followersList];
};

// ---------- Getters ----------
export const getFollowersList = () => [...followersList];
export const getFollowersCount = () => followersList.length;
export const getFollowerCount = () => followersList.length;
export const getFollowers = () => [...followersList];

// ---------- Add - Duplicate kabhi nahi banega ----------
export const addFollower = (user) => {
  if (!user) return null;

  const existing = followersList.find(x => isSameUser(x, user));
  if (existing) {
    // Pehle se hai to naya mat banao, wahi purana wapas do
    // Isse FollowRequests se Confirm karne pe duplicate nahi banega
    return existing;
  }

  const newUser = normalizeUser(user);
  followersList = [newUser, ...followersList];
  notify();
  return newUser;
};

// ---------- Remove ----------
export const removeFollowerById = (idOrUser) => {
  const before = followersList.length;
  followersList = followersList.filter(x => !isSameUser(x, idOrUser));
  if (followersList.length !== before) notify();
};
export const removeFollower = removeFollowerById;

// ---------- Toggle ----------
export const toggleFollowBack = (idOrUser) => {
  let changed = false;
  followersList = followersList.map(u => {
    if (!isSameUser(u, idOrUser)) return u;
    changed = true;
    const next = !u.isFollowingBack;
    return { ...u, isFollowingBack: next, mutual: next };
  });
  if (changed) notify();
  return changed;
};

// ---------- Subscribe ----------
export const subscribeFollow = (cb) => {
  listeners.add(cb);
  try { cb(buildFollowMap()); } catch (e) {}
  return () => { listeners.delete(cb); };
};
export const subscribeFollowers = subscribeFollow;

// ---------- Ye FollowStore ke nahi hain - FollowingStore se lo ----------
export const getFollowingList = () => [];
export const getFollowingCount = () => 0;
export const getTotalFollowing = () => 0;
export const isFollowingUser = () => false;
export const toggleFollowUser = async () => false;
export const unfollowById = async () => false;
