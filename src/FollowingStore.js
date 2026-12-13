// File: FollowingStore.js - FULL FINAL FIXED - MERGE, NOT REPLACE
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addNotification, getCurrentUser } from './NotificationStore';
import { API_URL, followUser as apiFollowUser } from './api';

let followingList = [];
let listeners = new Set();
let loaded = false;
let loadedForUser = '';
let loadingPromise = null;
let busyUsers = new Set();
let followersDelta = {};
let followersListeners = new Set();
const KEY = 'nexo_following_v2';
const KEY_FOLLOWERS_DELTA = 'nexo_followers_delta_v1';

const cleanUsername = (v) => {
  if (!v) return '';
  if (typeof v === 'object') v = v.username || v.handle || v.name || v.id || '';
  let s = String(v).toLowerCase().trim();
  if (s.startsWith('@')) s = s.slice(1);
  return s;
};
const cleanId = (v) => {
  if (!v) return '';
  if (typeof v === 'object') return String(v.id || '').toLowerCase().trim();
  return String(v).toLowerCase().trim();
};
const isSameUser = (a, b) => {
  const aUn = cleanUsername(a), bUn = cleanUsername(b);
  if (aUn && bUn && aUn === bUn) return true;
  const aId = cleanId(a), bId = cleanId(b);
  if (aId && bId && aId === bId) return true;
  return false;
};
const getKeyOf = (u) => {
  const un = cleanUsername(u);
  if (un) return 'u:' + un;
  const id = cleanId(u);
  if (id) return 'id:' + id;
  return '';
};
// ✅ FIX - Ek hi jagah save hoga, per-user + global dono, taaki restart pe gayab na ho
const persist = async (me) => {
  try {
    const snap = JSON.stringify(followingList);
    await AsyncStorage.setItem(KEY, snap);
    if (me) await AsyncStorage.setItem(KEY + '_' + String(me).replace('@', ''), snap);
  } catch {}
};
const notify = (me) => {
  const snap = [...followingList];
  listeners.forEach(l => { try { l(snap); } catch {} });
  persist(me || loadedForUser).catch(() => {});
};
const notifyFollowers = () => {
  const snap = { ...followersDelta };
  followersListeners.forEach(l => { try { l(snap); } catch {} });
  AsyncStorage.setItem(KEY_FOLLOWERS_DELTA, JSON.stringify(snap)).catch(() => {});
};

const getMyUsernameSync = () => {
  try {
    const raw = getCurrentUser ? getCurrentUser() : '';
    if (raw && String(raw).trim() !== '') return '@' + String(raw).replace('@', '').toLowerCase().trim();
  } catch {}
  return '';
};
const getMyUsernameAsync = async () => {
  const sync = getMyUsernameSync();
  if (sync) return sync;
  try {
    for (const k of ['nexo_user', 'user', 'currentUser', 'nexo_profile']) {
      const v = await AsyncStorage.getItem(k);
      if (!v) continue;
      const parsed = JSON.parse(v);
      const u = parsed?.user && typeof parsed.user === 'object' ? parsed.user : parsed;
      const un = u?.username || u?.handle || u?.user || '';
      if (un) return '@' + String(un).replace('@', '').toLowerCase().trim();
    }
  } catch {}
  return '';
};
const getMyName = async () => {
  const me = (await getMyUsernameAsync()).replace('@', '');
  if (!me) return 'User';
  return me.split(/[._\s]+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') || 'User';
};

// ✅ FIX 1 - MERGE, REPLACE NAHI - Backend + Local dono ko milao, local wala udao mat
export const syncFromBackend = async (forceUsername) => {
  try {
    const me = forceUsername || await getMyUsernameAsync();
    if (!me) return [...followingList];
    const cleanMe = String(me).replace('@', '');
    const r = await fetch(`${API_URL}/users/${encodeURIComponent(cleanMe)}/following`).catch(() => null);
    if (r?.ok) {
      const j = await r.json();
      const list = j.following || j.users || (Array.isArray(j) ? j : []);
      if (Array.isArray(list) && list.length >= 0) {
        const map = new Map();
        // Pehle local wale rakho - ye hi naya Follow hai
        followingList.forEach(u => { const k = cleanUsername(u); if (k) map.set(k, u); });
        // Phir backend wale milao - duplicate nahi banega
        list.forEach(u => {
          const un = cleanUsername(u.username || u.handle || u);
          if (!un) return;
          if (!map.has(un)) {
            map.set(un, {
              id: u.id || 'follow_' + un.replace(/[^a-z0-9_]/g, '_'),
              name: u.name || u.fullName || un,
              username: '@' + un, bio: u.bio || 'Following', color: '#7C3AED',
              verified: !!u.verified, followersCount: u.followersCount || u.followers || 0,
              photo: u.photo || u.avatar || null, isFollowingBack: true,
            });
          }
        });
        followingList = [...map.values()];
        notify(me);
        return [...followingList];
      }
    }
  } catch {}
  return [...followingList];
};

export const loadFollowingFromPhone = async (forceUser) => {
  const me = forceUser || await getMyUsernameAsync();
  if (loaded && loadedForUser === me) return [...followingList];
  if (loadingPromise && loadedForUser === me) return loadingPromise;
  if (loadedForUser !== me) { followingList = []; loaded = false; }
  loadingPromise = (async () => {
    try {
      const s = await AsyncStorage.getItem(KEY + '_' + String(me).replace('@', ''));
      if (s) { const p = JSON.parse(s); if (Array.isArray(p)) followingList = p; }
      else { const old = await AsyncStorage.getItem(KEY); if (old) { const p = JSON.parse(old); if (Array.isArray(p)) followingList = p; } }
      try { const d = await AsyncStorage.getItem(KEY_FOLLOWERS_DELTA); if (d) { const pd = JSON.parse(d); if (pd && typeof pd === 'object') followersDelta = pd; } } catch {}
    } catch {}
    loaded = true; loadedForUser = me;
    try { notify(me); } catch {}
    try { notifyFollowers(); } catch {}
    try { await syncFromBackend(me); } catch {}
    return [...followingList];
  })();
  return loadingPromise;
};
export const reloadFollowingFromPhone = async () => { loaded = false; loadingPromise = null; return loadFollowingFromPhone(); };
export const getFollowingList = () => [...followingList];
export const getMyFollowing = () => [...followingList];
export const getFollowing = () => [...followingList];
export const getTotalMyFollowing = () => followingList.length;
export const getFollowingCount = () => followingList.length;
export const getFollowingCountForProfile = () => followingList.length;
export const getTotalFollowing = () => followingList.length;
export const getFollowersDeltaForUser = (u) => { if (!u) return 0; return followersDelta[String(u).toLowerCase().replace('@', '')] || 0; };
export const getFollowersCountForUser = (u, base) => Math.max(0, (typeof base === 'number' ? base : 0) + getFollowersDeltaForUser(u));
export const getFollowersDeltaMap = () => ({ ...followersDelta });
export const subscribeFollowersCount = (cb) => { followersListeners.add(cb); try { cb({ ...followersDelta }); } catch {} if (!loaded) loadFollowingFromPhone().catch(() => {}); return () => { followersListeners.delete(cb); }; };
export const resetFollowersDelta = async () => { followersDelta = {}; notifyFollowers(); };
export const isFollowingUser = (u) => { if (!u) return false; return followingList.some(x => isSameUser(x, u)); };
export const amIFollowing = isFollowingUser;

export const toggleFollowUser = async (usernameOrUser, forceFollow) => {
  const key = getKeyOf(usernameOrUser);
  if (!key) return false;
  if (busyUsers.has(key)) return isFollowingUser(usernameOrUser);
  busyUsers.add(key);
  try {
    const myUsername = await getMyUsernameAsync();
    if (!myUsername) { console.log('FOLLOW FAIL - Mera username kahin nahi mila'); return isFollowingUser(usernameOrUser); }
    if (!loaded) { try { await loadFollowingFromPhone(myUsername); } catch {} }
    const already = followingList.findIndex(x => isSameUser(x, usernameOrUser)) >= 0;
    const willFollow = typeof forceFollow === 'boolean' ? forceFollow : !already;
    if (already === willFollow) return willFollow;
    const targetKey = cleanUsername(usernameOrUser);
    const targetUsername = typeof usernameOrUser === 'object' ? (usernameOrUser.username || usernameOrUser.handle || '') : String(usernameOrUser);
    const cleanTarget = String(targetUsername).replace('@', '');
    if (cleanTarget.toLowerCase() === myUsername.replace('@', '').toLowerCase()) return already;
    // 1. PEHLE LOCAL - Button turant Following
    if (!willFollow) {
      followingList = followingList.filter(x => !isSameUser(x, usernameOrUser));
      if (targetKey) { followersDelta[targetKey] = (followersDelta[targetKey] || 0) - 1; if (followersDelta[targetKey] === 0) delete followersDelta[targetKey]; notifyFollowers(); }
    } else {
      const obj = typeof usernameOrUser === 'object' ? usernameOrUser : null;
      const un = cleanUsername(obj?.username || usernameOrUser);
      const user = { id: obj?.id || (un ? 'follow_' + un.replace(/[^a-z0-9_]/g, '_') : 'follow_' + Date.now()), name: obj?.name || obj?.fullName || un || 'User', username: un ? '@' + un : (obj?.username || ''), bio: obj?.bio || 'Following', color: obj?.color || '#7C3AED', verified: !!obj?.verified, followersCount: obj?.followersCount || obj?.followers || 0, photo: obj?.photo || obj?.avatar || null, isFollowingBack: true };
      if (!followingList.some(x => isSameUser(x, user))) followingList = [...followingList, user];
      if (targetKey) { followersDelta[targetKey] = (followersDelta[targetKey] || 0) + 1; notifyFollowers(); }
    }
    notify(myUsername);
    // 2. BAAD ME BACKEND - ✅ Ab Profile wala hi apiFollowUser use hoga, alag endpoint nahi
    try {
      if (typeof apiFollowUser === 'function') {
        await apiFollowUser('@' + cleanTarget, myUsername, willFollow).catch(() => null);
      } else {
        await fetch(`${API_URL}/users/${encodeURIComponent(cleanTarget)}/${willFollow ? 'follow' : 'unfollow'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: myUsername, to: targetUsername, action: willFollow ? 'follow' : 'unfollow', willFollow }) }).catch(() => null);
      }
    } catch {}
    // 3. Backend se turant sync mat karo - warna backend purana deke local uda dega, 500ms baad karo
    // (Profile khud focus pe sync karega)
    if (willFollow) {
      try {
        const myName = await getMyName();
        const targetU = '@' + cleanTarget;
        if (myUsername.toLowerCase() !== targetU.toLowerCase()) {
          await addNotification({ type: 'follow', name: myName, username: myUsername, color: '#7C3AED', text: 'started following you', toUser: targetU, fromUser: myUsername, isFollowBack: true });
        }
      } catch {}
      try { const myName = await getMyName(); await fetch(`${API_URL}/notifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: targetUsername, from: myUsername, fromName: myName, type: 'follow', text: 'started following you' }) }).catch(() => null); } catch {}
    }
    return isFollowingUser(usernameOrUser);
  } finally { setTimeout(() => busyUsers.delete(key), 300); }
};
export const toggleMyFollowing = toggleFollowUser;
export const followUser = toggleFollowUser;
export const addFollowing = async (user, willFollow = true) => toggleFollowUser(user, willFollow);
export const setFollowing = async (user, willFollow) => toggleFollowUser(user, willFollow);
export const saveFollowing = async (user, willFollow) => toggleFollowUser(user, willFollow);
export const toggleFollow = toggleFollowUser;
export const unfollowById = async (idOrUser) => toggleFollowUser(idOrUser, false);
export const unfollowByUsername = async (username) => toggleFollowUser(username, false);
export const unfollowMyFollowing = unfollowByUsername;
export const removeMyFollowing = unfollowById;
export const removeFollowing = unfollowById;
export const unfollow = unfollowByUsername;
export const subscribeFollowing = (cb) => { listeners.add(cb); try { cb([...followingList]); } catch {} if (!loaded) loadFollowingFromPhone().catch(() => {}); return () => { listeners.delete(cb); }; };
export const subscribeMyFollowing = subscribeFollowing;
export const subscribeFollow = subscribeFollowing;