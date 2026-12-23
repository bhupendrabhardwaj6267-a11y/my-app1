// src/api.js - NEXO API - FINAL FIXED - Render + Security + Chat Upload + Sound
import io from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ✅ FIX - Local IP HATA DIYA - Ab Render wala HTTPS chalega, sab phone pe chalega
export const API_URL = 'https://nexo-backend-3pff.onrender.com';

const API_BASE = String(API_URL || '').replace(/\/$/, '');
const apiUrl = (path) => {
  const p = String(path || '');
  if (p.startsWith('http')) return p;
  if (p.startsWith('/api/')) return API_BASE + p;
  if (p.startsWith('/')) return API_BASE + '/api' + p;
  return API_BASE + '/api/' + p;
};
// ✅ FIX - Direct API_URL use mat karo, hamesha apiUrl() use karo - /api ka kaand khatam

// ✅ FIX - SECURITY - Token + Timeout + Safe Fetch
const getToken = async () => { try { return await AsyncStorage.getItem('nexo_token'); } catch { return null; } };
export const saveToken = async (t) => { try { if (t) await AsyncStorage.setItem('nexo_token', String(t)); } catch {} };
export const clearToken = async () => { try { await AsyncStorage.removeItem('nexo_token'); } catch {} };
const apiFetch = async (url, options = {}, timeoutMs = 15000) => {
  const token = await getToken();
  const ctrl = new AbortController();
  const timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, timeoutMs);
  try {
    const r = await fetch(apiUrl(url), { ...options, signal: ctrl.signal, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(options.headers || {}) } });
    return r;
  } finally { clearTimeout(timer); }
};
const safe = async (fn, fallback) => { try { return await fn(); } catch { return fallback; } };
export const getDeviceId = async () => { try { let id = await AsyncStorage.getItem('nexo_device_id'); if (!id) { id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10); await AsyncStorage.setItem('nexo_device_id', id); } return id; } catch { return 'dev_unknown'; } };
const postFormDataXHR = (url, form) => { return new Promise((resolve, reject) => { const xhr = new XMLHttpRequest(); xhr.open('POST', url); xhr.onload = () => { try { const json = JSON.parse(xhr.responseText || '{}'); resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, json }); } catch { resolve({ ok: false, status: xhr.status, json: {} }); } }; xhr.onerror = () => reject(new Error('Upload failed - Network')); xhr.send(form); }); };
const fixOldIp = (u) => { if (!u || typeof u !== 'string') return u; if (u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u; if (u.includes('/uploads/')) { const idx = u.indexOf('/uploads/'); return API_URL + u.slice(idx); } return u; };
const toRelative = (u) => { if (!u || typeof u !== 'string') return u; if (u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u; const idx = u.indexOf('/uploads/'); if (idx !== -1) return u.slice(idx); return u; };
const SCREEN_NAMES = ['home','profile','upload','shorts','explore','long','longpublish','cover','draft','fromprofile','fromhome'];
const cleanUser = (v) => { if (!v) return ''; const s = String(v).replace(/@/g, '').trim(); if (!s) return ''; if (SCREEN_NAMES.includes(s.toLowerCase())) return ''; return s; };
const cleanHandle = (v) => String(v || '').replace(/@/g, '').trim().toLowerCase();
const fixUrl = (u) => { if (!u || typeof u !== 'string') return ''; if (u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u; if (u.startsWith('/')) return API_URL + u; if (!u.startsWith('http')) return API_URL + '/' + u; return fixOldIp(u); };
const isBadName = (n) => { if (!n) return true; const s = String(n).trim().toLowerCase(); return !s || s === 'nexo user' || s === 'nexo.user' || s === 'user' || s === 'unknown' || s === 'null' || s === 'undefined'; };
const pickShortsName = (v, rawUsername) => { const cands = [v.ownerName, v.ownerFullName, v.uploaderName, v.authorName, v.fullName, v.displayName, v.name]; for (const c of cands) { const s = String(c || '').trim(); if (isBadName(s)) continue; if (s.startsWith('@')) continue; return s; } return rawUsername || 'User'; };
const normalizeVideo = (v) => {
  if (!v) return v;
  let video = v.video || v.videoUrl || v.videoUri || v.uri || v.url || v.file || v.path || '';
  const isLocalVideo = video.startsWith('file') || video.startsWith('content') || video.startsWith('blob');
  if (video && !isLocalVideo) video = fixUrl(video);
  let thumb = v.thumbnailUrl || v.thumbnail || v.coverImage || v.cover || v.coverUrl || v.image || v.poster || v.selectedCover || '';
  if (thumb && video && thumb === video && !thumb.startsWith('file')) thumb = '';
  const isThumbLocal = thumb.startsWith('file') || thumb.startsWith('content') || thumb.startsWith('blob');
  if (thumb && !isThumbLocal) thumb = fixUrl(thumb);
  let rawImages = v.images || v.photos || null; let images = null;
  if (typeof rawImages === 'string' && rawImages) images = [rawImages]; else if (Array.isArray(rawImages)) images = rawImages;
  if (Array.isArray(images)) { images = images.map((u) => { if (!u || typeof u !== 'string') return u; if (u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u; return fixUrl(u); }).filter(Boolean); if (images.length > 0 && !thumb) thumb = images[0]; }
  const dur = Number(v.duration ?? v.durationSec ?? v.totalDuration ?? v.length ?? 0) || 0;
  const rawUsername = cleanUser(v.username || v.handle || v.user || v.ownerUsername || '');
  const realName = pickShortsName(v, rawUsername);
  const realHandle = v.handle ? cleanUser(v.handle) : rawUsername;
  const likesCount = Number(v.likes ?? v.likeCount ?? v.likesCount ?? 0) || 0;
  const likedBy = v.likedBy || v.likedUsers || [];
  const viewsVal = Number(v.views ?? v.viewCount ?? v.viewsCount ?? v.totalViews ?? v.view_count ?? v.plays ?? v.playCount ?? 0) || 0;
  return { ...v, video, videoUri: video, videoUrl: video, uri: video, url: video, thumbnail: thumb, cover: thumb, image: thumb, coverUri: thumb, thumbnailUrl: thumb, coverImage: thumb, poster: thumb, images: images || (thumb ? [thumb] : undefined), duration: dur, durationSec: dur, totalDuration: dur, title: v.title || v.caption || v.text || '', desc: v.desc || v.caption || v.title || '', type: v.type || v.postType || 'media', postTo: v.postTo || v.type || 'Media', name: realName, fullName: realName, displayName: realName, authorName: realName, ownerName: realName, username: rawUsername, handle: realHandle ? '@' + realHandle : '@user', photo: fixUrl(v.photo || v.avatar || v.avatarUrl || v.userPhoto || '') || v.photo || null, avatar: fixUrl(v.avatar || v.photo || v.avatarUrl || '') || v.avatar || null, likes: likesCount, likeCount: likesCount, likesCount: likesCount, liked: v.liked ?? v.isLiked ?? false, likedBy, commentsCount: Number(v.commentsCount ?? v.commentCount ?? v.comments ?? 0) || 0, comments: Number(v.comments ?? v.commentsCount ?? v.commentCount ?? 0) || 0, views: viewsVal, viewCount: viewsVal, viewsCount: viewsVal, totalViews: viewsVal, shares: Number(v.shares ?? v.shareCount ?? v.sends ?? 0) || 0, saves: Number(v.saves ?? v.saveCount ?? 0) || 0, crop: v.crop || v.cropRatio || v.ratio || v.aspectRatio || '1:1', cropRatio: v.crop || v.cropRatio || v.ratio || '1:1', filter: v.filter || v.filterName || 'Normal', location: v.location || v.locationName || '', locationName: v.locationName || v.location || '', audience: v.audience || v.visibility || 'Everyone', caption: v.caption || v.title || v.text || '', hashtags: v.hashtags || v.tags || '', h: v.h || 220, time: v.time || 'Abhi', isArchived: v.isArchived ?? v.archived ?? false, isSaved: v.isSaved ?? v.saved ?? false, selectedSound: v.selectedSound || v.addedSound || null, addedSound: v.addedSound || v.selectedSound || null, addedSoundUrl: v.addedSoundUrl || v.soundUrl || (v.selectedSound && v.selectedSound.url) || '' };
};
const normalizeUser = (u) => {
  if (typeof u === 'string') { const cleanUsername = cleanHandle(u); if (!cleanUsername) return null; return { id: 'follow_' + cleanUsername, name: cleanUsername, fullName: cleanUsername, displayName: cleanUsername, username: cleanUsername, handle: '@' + cleanUsername, photo: null, avatar: null, avatarUrl: null, bio: '', followers: 0, followersCount: 0, following: [], followingCount: 0, isFollowing: false, verified: false, category: 'Creator' }; }
  if (!u) return null;
  const raw = u.user && typeof u.user === 'object' ? u.user : u;
  const cleanUsername = cleanHandle(raw.username || raw.handle || '');
  let realName = String(raw.name || raw.fullName || raw.displayName || '').trim(); if (isBadName(realName)) realName = cleanUsername || 'User';
  const followers = Array.isArray(raw.followers) ? raw.followers.length : (Number(raw.followers ?? raw.followersCount ?? 0) || 0);
  const followingArr = Array.isArray(raw.following) ? raw.following : [];
  const photoUrl = raw.photo || raw.avatar || raw.avatarUrl || null; const coverRaw = raw.cover || raw.coverImage || null;
  const cleanPhoto = photoUrl && String(photoUrl).trim() ? fixUrl(photoUrl) : null; const cleanCover = coverRaw && String(coverRaw).trim() ? fixUrl(coverRaw) : null;
  return { ...raw, id: raw.id || 'follow_' + (cleanUsername || 'user'), name: realName, fullName: realName, displayName: realName, username: cleanUsername, handle: '@' + (cleanUsername || 'user'), photo: cleanPhoto, avatarUrl: cleanPhoto, avatar: cleanPhoto, bio: raw.bio || '', location: raw.location || '', link: raw.link || '', cover: cleanCover, interests: Array.isArray(raw.interests) ? raw.interests : [], followers, followersCount: followers, following: followingArr, followingCount: followingArr.length || Number(raw.followingCount || 0) || 0, isFollowing: raw.isFollowing ?? raw.followingMe ?? false, followingMe: raw.followingMe ?? raw.isFollowing ?? false, verified: !!raw.verified, category: raw.category || 'Creator' };
};
const normalizeFollowList = (j, key) => { let list = []; if (Array.isArray(j)) list = j; else if (Array.isArray(j?.[key])) list = j[key]; else if (Array.isArray(j?.users)) list = j.users; else if (Array.isArray(j?.data)) list = j.data; const seen = new Set(); const out = []; for (const item of list) { const norm = normalizeUser(item); if (!norm || !norm.username) continue; const k = String(norm.username).toLowerCase(); if (seen.has(k)) continue; seen.add(k); out.push(norm); } return out; };

let socket = null;
export const getCallSocket = (username) => {
  if (socket?.connected) return socket;
  socket = io(API_URL.replace(/\/api\/?$/, ''), { transports: ['websocket'] });
  socket.on('connect', () => {
    socket.emit('join', String(username || '').toLowerCase());
  });
  return socket;
};

// ✅ CALLS - Ek hi copy
export async function startCall(from, to, type = 'audio') { return safe(async () => { const r = await apiFetch('/api/calls/start', { method: 'POST', body: JSON.stringify({ from: cleanHandle(from), to: cleanHandle(to), type }) }); const j = await r.json().catch(() => ({})); if (j?.call) return j; return { call: { id: 'local_' + Date.now(), status: 'ringing' } }; }, { call: { id: 'local_' + Date.now(), status: 'ringing' } }); }
export async function getCallStatus(callId) { if (!callId || String(callId).startsWith('local_')) return { call: { status: 'ringing' } }; return safe(async () => { const r = await apiFetch('/api/calls/' + encodeURIComponent(callId) + '/status'); const j = await r.json().catch(() => ({})); return j?.call ? j : { call: { status: 'ringing' } }; }, { call: { status: 'ringing' } }); }
export const sendSignal = async (callId, type, data, from) => {
  return apiFetch('/api/calls/signal', {
    method: 'POST',
    body: JSON.stringify({ callId, type, data, from }),
  });
};
export const getSignals = async (callId, from) => {
  return apiFetch(`/api/calls/signal/${callId}?from=${from || ''}`);
};
export async function acceptCall(callId) { if (!callId || String(callId).startsWith('local_')) return { success: true }; return safe(async () => { const r = await apiFetch('/api/calls/' + encodeURIComponent(callId) + '/accept', { method: 'POST', body: JSON.stringify({}) }); return await r.json().catch(() => ({ success: true })); }, { success: true }); }
export async function endCallApi(callId, status = 'ended') { if (!callId || String(callId).startsWith('local_')) return { success: true }; return safe(async () => { const r = await apiFetch('/api/calls/' + encodeURIComponent(callId) + '/end', { method: 'POST', body: JSON.stringify({ status }) }); return await r.json().catch(() => ({ success: true })); }, { success: true }); }
export async function getIncomingCall(to) { const clean = cleanHandle(to); if (!clean) return { success: true, call: null }; return safe(async () => { const r = await apiFetch('/api/calls/incoming?to=' + encodeURIComponent(clean)); const j = await r.json().catch(() => ({})); return { success: true, call: j?.call || null }; }, { success: true, call: null }); }

// ✅ AUTH - Token save karo, warna hacker bina login ke data nikal lega
export async function loginUser(username, password) { return safe(async () => { const res = await apiFetch('/api/login', { method: 'POST', body: JSON.stringify({ username, password }) }); const j = await res.json(); if (j?.token) await saveToken(j.token); if (j?.user) j.user = normalizeUser(j.user); return j; }, { success: false, message: 'Backend nahi chal raha' }); }
export async function signupUser(fullName, username, mobile, password) {
  try {
    const res = await apiFetch('/api/signup', { method: 'POST', body: JSON.stringify({ fullName, username, mobile, password }) });
    const text = await res.text();
    console.log('SIGNUP RAW:', res.status, text.slice(0, 300));
    const j = JSON.parse(text);
    if (j?.token) await saveToken(j.token);
    if (j?.user) j.user = normalizeUser(j.user);
    return j;
  } catch (e) {
    console.log('SIGNUP ERROR:', e.message);
    return { success: false, message: 'ASLI ERROR: ' + e.message };
  }
}
export async function getPosts(username) { try { const clean = username ? cleanUser(username) : ''; const url = clean ? '/api/posts?username=' + encodeURIComponent(clean) : '/api/posts'; const res = await apiFetch(url); const data = await res.json(); let list = []; if (Array.isArray(data)) list = data; else if (Array.isArray(data.posts)) list = data.posts; else if (Array.isArray(data.videos)) list = data.videos; return list.map(normalizeVideo); } catch { return []; } }
export async function getUserPosts(handle) { try { const clean = cleanHandle(handle); if (!clean) return []; const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/posts'); const j = await r.json().catch(() => ({})); if (Array.isArray(j.posts)) return j.posts.map(normalizeVideo); if (Array.isArray(j)) return j.map(normalizeVideo); return getPosts(clean); } catch { return getPosts(handle); } }
export async function createPost(post) { return safe(async () => { const cleanName = String(post?.name || post?.fullName || '').trim(); const cleanUsername = cleanUser(post?.username || post?.handle || ''); const payload = { ...post, name: cleanName || cleanUsername || 'User', fullName: cleanName || cleanUsername || 'User', username: cleanUsername, handle: '@' + (cleanUsername || 'user'), title: post?.title || post?.caption || '', caption: post?.caption || post?.title || '', desc: post?.desc || post?.caption || '' }; const res = await apiFetch('/api/posts', { method: 'POST', body: JSON.stringify(payload) }); const j = await res.json().catch(() => ({})); const rawPost = j?.post || j?.data || j; return { ...j, success: j.success ?? true, post: normalizeVideo(rawPost && rawPost.id ? rawPost : payload) }; }, { success: false, post: null }); }
export async function createMediaPost({ images, caption, hashtags, location, audience, filter, crop, tagged, music, hideLike, commentOff, username, userId, name, fullName, photo }) { const form = new FormData(); form.append('caption', caption || ''); form.append('hashtags', hashtags || ''); form.append('location', location || ''); form.append('audience', audience || 'Everyone'); form.append('filter', filter || 'Normal'); form.append('crop', crop || '1:1'); form.append('tagged', JSON.stringify(tagged || [])); form.append('music', music || 'No Music'); form.append('hideLike', hideLike ? '1' : '0'); form.append('commentOff', commentOff ? '1' : '0'); form.append('username', cleanUser(username) || ''); form.append('userId', userId || ''); form.append('name', name || fullName || username || ''); if (photo) form.append('photo', photo); form.append('type', 'media'); (images || []).forEach((uri, i) => { const name2 = uri.split('/').pop() || ('photo_' + i + '.jpg'); const ext = (name2.split('.').pop() || 'jpg').toLowerCase(); const type = ext === 'png' ? 'image/png' : 'image/jpeg'; form.append('images', { uri, name: name2, type }); }); const { ok, json } = await postFormDataXHR(apiUrl('/posts/media'), form); if (!ok || json?.success === false) throw new Error(json?.message || 'Media upload failed'); return normalizeVideo(json?.post || json?.data || json); }
export async function likePost(postId, username, willLike, deviceId) { try { let dev = deviceId; if (!dev) dev = await getDeviceId(); const clean = cleanHandle(username); const res = await apiFetch('/api/posts/' + encodeURIComponent(postId) + '/like', { method: 'POST', body: JSON.stringify({ username: clean, from: clean, willLike: willLike !== undefined ? !!willLike : true, deviceId: dev || '' }) }); const j = await res.json().catch(() => ({})); const likes = Number(j?.likes ?? j?.likeCount ?? 0); return { ...j, success: j?.success ?? true, likes: isNaN(likes) ? undefined : likes, liked: j?.liked ?? willLike ?? true }; } catch { return { success: false, liked: !!willLike }; } }
export async function viewPost(postId, username, deviceId) { try { if (!postId) return { success: false, views: 0 }; let dev = deviceId; if (!dev) dev = await getDeviceId(); const clean = cleanHandle(username); const res = await apiFetch('/api/posts/' + encodeURIComponent(postId) + '/view', { method: 'POST', body: JSON.stringify({ username: clean, user: clean, from: clean, deviceId: dev || '' }) }); const j = await res.json().catch(() => ({})); const raw = j?.post || j?.video || j; const views = Number(raw?.views ?? j?.views ?? 0); return { ...j, success: true, views: isNaN(views) ? 0 : views, viewCount: isNaN(views) ? 0 : views }; } catch { return { success: false, views: 0 }; } }
export async function viewVideo(videoId, username, deviceId) { return viewPost(videoId, username, deviceId); }
export async function getPostById(postId) { try { if (!postId) return null; const r = await apiFetch('/api/posts/' + encodeURIComponent(postId)); const j = await r.json().catch(() => ({})); const raw = j?.post || j?.video || j; if (!raw || typeof raw !== 'object') return null; return normalizeVideo(raw); } catch { return null; } }
export async function getAllUsers() { try { const res = await apiFetch('/api/users'); const data = await res.json(); if (Array.isArray(data)) return data.map(normalizeUser).filter(Boolean); if (Array.isArray(data.users)) return data.users.map(normalizeUser).filter(Boolean); return []; } catch { return []; } }
export async function getUser(handle, from) { try { const clean = cleanHandle(handle); if (!clean) return null; const fromClean = from ? cleanHandle(from) : ''; const url = fromClean ? '/api/users/' + encodeURIComponent(clean) + '?from=' + encodeURIComponent(fromClean) : '/api/users/' + encodeURIComponent(clean); const r = await apiFetch(url); const j = await r.json().catch(() => ({})); const raw = j.user || j.data || j; if (!raw || typeof raw !== 'object' || raw.success === false) return null; const norm = normalizeUser(raw); return norm && norm.username ? norm : null; } catch { return null; } }
export async function updateProfile(handle, data) { try { const clean = cleanHandle(handle); if (!clean) return { success: false }; const payload = { ...(data || {}) }; if (payload.cover) payload.cover = toRelative(payload.cover); if (payload.photo) payload.photo = toRelative(payload.photo); if (payload.avatar) payload.avatar = toRelative(payload.avatar); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/update', { method: 'POST', body: JSON.stringify(payload) }); const j = await r.json().catch(() => ({})); if (j.user) j.user = normalizeUser(j.user); return j; } catch { return { success: false }; } }
export async function updateUser(handle, data) { return updateProfile(handle, data); }
export async function saveInterests(handle, interests) { try { const clean = cleanHandle(handle); if (!clean) return { success: false }; const list = Array.isArray(interests) ? interests : []; if (list.length === 0) return { success: false, message: 'Kam se kam 1 interest select karo' }; const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/update', { method: 'POST', body: JSON.stringify({ interests: list }) }); const j = await r.json().catch(() => ({})); if (j.user) j.user = normalizeUser(j.user); return j; } catch { return { success: false }; } }
export async function getInterests(handle) { try { const user = await getUser(handle); return Array.isArray(user?.interests) ? user.interests : []; } catch { return []; } }
export async function changePassword(handle, currentPassword, newPassword) { try { const clean = cleanHandle(handle); if (!clean) return { success: false }; if (String(newPassword || '').length < 6) return { success: false, message: 'Naya password 6 letter ka hona chahiye' }; const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function deactivateAccount(handle, reason, duration) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/deactivate', { method: 'POST', body: JSON.stringify({ reason: reason || '', duration: duration || '30 din ke liye' }) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function reactivateAccount(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/reactivate', { method: 'POST', body: JSON.stringify({}) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function deleteAccount(handle, reason) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/delete', { method: 'POST', body: JSON.stringify({ reason: reason || '' }) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function downloadMyData(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/export'); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getPrivacy(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/privacy'); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function savePrivacy(handle, privacy) { try { const clean = cleanHandle(handle); const payload = { ...(privacy || {}) }; if (payload.whoCanMessage !== undefined) payload.messagePermission = String(payload.whoCanMessage); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/privacy', { method: 'POST', body: JSON.stringify(payload) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getSecurity(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/security'); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function saveSecurity(handle, data) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/security', { method: 'POST', body: JSON.stringify(data || {}) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getSessions(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/sessions'); const j = await r.json().catch(() => ({})); return j.sessions || (Array.isArray(j) ? j : []); } catch { return []; } }
export async function logoutSession(handle, sessionId) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/sessions/' + encodeURIComponent(sessionId), { method: 'DELETE' }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function logoutAllSessions(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/sessions/logout-all', { method: 'POST', body: JSON.stringify({}) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getNotificationSettings(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/notification-settings'); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function saveNotificationSettings(handle, data) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/notification-settings', { method: 'POST', body: JSON.stringify(data || {}) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getChatSettings(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/chat-settings'); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function saveChatSettings(handle, data) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/chat-settings', { method: 'POST', body: JSON.stringify(data || {}) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getAppearanceSettings(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/appearance'); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function saveAppearanceSettings(handle, data) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/appearance', { method: 'POST', body: JSON.stringify(data || {}) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getContentPrefs(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/content-prefs'); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function saveContentPrefs(handle, data) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/content-prefs', { method: 'POST', body: JSON.stringify(data || {}) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getDataStorage(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/data-storage'); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function saveDataStorage(handle, data) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/data-storage', { method: 'POST', body: JSON.stringify(data || {}) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getSavedPosts(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/saved'); const j = await r.json().catch(() => ({})); if (Array.isArray(j)) return j.map(normalizeVideo); if (Array.isArray(j.saved)) return j.saved.map(normalizeVideo); if (Array.isArray(j.posts)) return j.posts.map(normalizeVideo); return []; } catch { return []; } }
export async function toggleSavePost(postId, handle, willSave) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/saved', { method: 'POST', body: JSON.stringify({ postId: String(postId), willSave: willSave !== undefined ? !!willSave : true }) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getArchivedPosts(handle) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/archived'); const j = await r.json().catch(() => ({})); if (Array.isArray(j)) return j.map(normalizeVideo); if (Array.isArray(j.archived)) return j.archived.map(normalizeVideo); return []; } catch { return []; } }
export async function toggleArchivePost(postId, handle, willArchive) { try { const clean = cleanHandle(handle); const r = await apiFetch('/api/users/' + encodeURIComponent(clean) + '/archived', { method: 'POST', body: JSON.stringify({ postId: String(postId), willArchive: willArchive !== undefined ? !!willArchive : true }) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function deletePost(postId, handle) { try { const r = await apiFetch('/api/posts/' + encodeURIComponent(postId), { method: 'DELETE', body: JSON.stringify({ username: cleanHandle(handle) }) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function uploadCover(handle, coverUri) { try { const clean = cleanHandle(handle); if (!coverUri) return { success: false }; if (String(coverUri).startsWith('http')) return updateProfile(clean, { cover: coverUri }); const form = new FormData(); const name = String(coverUri).split('/').pop() || 'cover.jpg'; form.append('cover', { uri: coverUri, name, type: 'image/jpeg' }); const { ok, json } = await postFormDataXHR(apiUrl('/users/' + encodeURIComponent(clean) + '/cover'), form); if (!ok) throw new Error('Cover upload failed'); if (json.user) json.user = normalizeUser(json.user); return json; } catch { return { success: false }; } }
export async function uploadAvatar(handle, avatarUri) { try { const clean = cleanHandle(handle); if (!avatarUri) return { success: false }; if (String(avatarUri).startsWith('http')) return updateProfile(clean, { photo: avatarUri }); const form = new FormData(); const name = String(avatarUri).split('/').pop() || 'avatar.jpg'; form.append('avatar', { uri: avatarUri, name, type: 'image/jpeg' }); const { ok, json } = await postFormDataXHR(apiUrl('/users/' + encodeURIComponent(clean) + '/avatar'), form); if (!ok) throw new Error('Avatar upload failed'); if (json.user) json.user = normalizeUser(json.user); return json; } catch { return { success: false }; } }
export async function searchUsers(q) { try { const res = await apiFetch('/api/search?q=' + encodeURIComponent(q)); const data = await res.json(); if (Array.isArray(data)) return data.map(normalizeUser).filter(Boolean); return []; } catch { return []; } }
export async function getNotifications(username) { try { const r = await apiFetch('/api/notifications/' + encodeURIComponent(cleanHandle(username))); const j = await r.json(); return Array.isArray(j) ? j : (j?.notifications || []); } catch { return []; } }
export async function sendNotification(data) { try { const r = await apiFetch('/api/notifications', { method: 'POST', body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; } }
export async function markNotificationsRead(username) { try { await apiFetch('/api/notifications/read', { method: 'POST', body: JSON.stringify({ username: cleanHandle(username) }) }); } catch {} }
export async function getFollowing(handle, from) { try { const clean = cleanHandle(handle); if (!clean) return []; const url = from ? '/api/users/' + encodeURIComponent(clean) + '/following?from=' + encodeURIComponent(cleanHandle(from)) : '/api/users/' + encodeURIComponent(clean) + '/following'; const r = await apiFetch(url); const j = await r.json().catch(() => ({})); return normalizeFollowList(j, 'following'); } catch { return []; } }
export async function getFollowers(handle, from) { try { const clean = cleanHandle(handle); if (!clean) return []; const url = from ? '/api/users/' + encodeURIComponent(clean) + '/followers?from=' + encodeURIComponent(cleanHandle(from)) : '/api/users/' + encodeURIComponent(clean) + '/followers'; const r = await apiFetch(url); const j = await r.json().catch(() => ({})); return normalizeFollowList(j, 'followers'); } catch { return []; } }
export async function checkFollow(toHandle, from) { try { const to = cleanHandle(toHandle); const fromClean = cleanHandle(from); const r = await apiFetch('/api/users/' + encodeURIComponent(to) + '/is-following?from=' + encodeURIComponent(fromClean)); const j = await r.json().catch(() => ({})); return { ...j, isFollowing: j?.isFollowing ?? j?.following ?? false }; } catch { return { success: false, isFollowing: false }; } }
export async function followUser(toHandle, from, willFollow) { try { const to = cleanHandle(toHandle); const fromClean = cleanHandle(from); if (!to || !fromClean) return { success: false }; if (to === fromClean) return { success: false, message: 'Khud ko follow nahi kar sakte' }; const want = willFollow !== undefined ? !!willFollow : true; const r = await apiFetch('/api/users/' + encodeURIComponent(to) + '/follow', { method: 'POST', body: JSON.stringify({ from: fromClean, to, willFollow: want }) }); const j = await r.json().catch(() => ({})); return { ...j, following: j?.following ?? want, isFollowing: j?.isFollowing ?? want }; } catch { return { success: false }; } }
export async function unfollowUser(toHandle, from) { try { const to = cleanHandle(toHandle); const fromClean = cleanHandle(from); const r = await apiFetch('/api/users/' + encodeURIComponent(to) + '/unfollow', { method: 'POST', body: JSON.stringify({ from: fromClean, to, willFollow: false }) }); const j = await r.json().catch(() => ({})); return { ...j, following: false, isFollowing: false }; } catch { return { success: false }; } }
export async function shareVideo(postId, from, to, data = {}) { try { const r = await apiFetch('/api/videos/' + encodeURIComponent(postId) + '/share', { method: 'POST', body: JSON.stringify({ from: cleanHandle(from), to: cleanHandle(to), ...data, selectedSound: data.selectedSound || data.addedSound || null, addedSound: data.addedSound || data.selectedSound || null, addedSoundUrl: data.addedSoundUrl || data.soundUrl || '' }) }); return await r.json(); } catch { return { success: false }; } }
export async function getShares(postId) { try { const r = await apiFetch('/api/videos/' + encodeURIComponent(postId) + '/shares'); const j = await r.json(); return j.shares || j.sent || (Array.isArray(j) ? j : []); } catch { return []; } }
// ✅ FIX - CHAT UPLOAD - file:// ko pehle Render pe bhejo, phir https link send karo
export async function uploadChatMedia(uri, type = 'image') { try { if (!uri) return ''; if (String(uri).startsWith('http')) return uri; const form = new FormData(); const name = String(uri).split('/').pop() || (type === 'video' ? 'video.mp4' : 'photo.jpg'); const ext = (name.split('.').pop() || 'jpg').toLowerCase(); const mime = ext === 'mp4' ? 'video/mp4' : ext === 'png' ? 'image/png' : 'image/jpeg'; form.append('file', { uri, name, type: mime }); const { ok, json } = await postFormDataXHR(apiUrl('/chats/upload'), form); if (!ok || !json?.success) return ''; return fixUrl(json.url || json.fileUrl || ''); } catch { return ''; } }
export async function sendChat(data) { try { const d = data || {}; let imageUrl = d.image || d.media || ''; let videoUrl = d.video || ''; if (imageUrl && (String(imageUrl).startsWith('file') || String(imageUrl).startsWith('content'))) imageUrl = await uploadChatMedia(imageUrl, 'image'); if (videoUrl && (String(videoUrl).startsWith('file') || String(videoUrl).startsWith('content'))) videoUrl = await uploadChatMedia(videoUrl, 'video'); const payload = { ...d, from: cleanHandle(d.from || ''), to: cleanHandle(d.to || ''), text: d.text || d.message || '', message: d.message || d.text || '', type: d.type || (videoUrl ? 'video' : (imageUrl ? 'image' : (d.sharedVideo || d.post ? 'shared-short' : 'text'))), image: imageUrl || '', video: videoUrl || '', media: imageUrl || videoUrl || '', fileUrl: d.fileUrl || imageUrl || videoUrl || '', sharedVideo: d.sharedVideo || d.post || null, post: d.post || d.sharedVideo || null, selectedSound: d.selectedSound || d.addedSound || (d.sharedVideo && d.sharedVideo.selectedSound) || null, addedSound: d.addedSound || d.selectedSound || (d.sharedVideo && d.sharedVideo.addedSound) || null, addedSoundUrl: d.addedSoundUrl || d.soundUrl || '', soundUrl: d.soundUrl || d.addedSoundUrl || '' }; const r = await apiFetch('/api/chats/send', { method: 'POST', body: JSON.stringify(payload) }); return await r.json(); } catch { return { success: false }; } }
export async function getChats(handle) { try { const r = await apiFetch('/api/chats/' + encodeURIComponent(cleanHandle(handle))); const j = await r.json(); const list = j.chats || j.list || (Array.isArray(j) ? j : []); return list.map((c) => ({ ...c, image: c.image && !String(c.image).startsWith('file') ? fixUrl(c.image) : c.image, video: c.video && !String(c.video).startsWith('file') ? fixUrl(c.video) : c.video, media: c.media && !String(c.media).startsWith('file') ? fixUrl(c.media) : c.media })); } catch { return []; } }
// ✅ FIX - Backend me /chats/media nahi hai, isliye getChats se hi media nikalo
export async function getChatMedia(from, to) { try { const all = await getChats(from); const list = all.filter(c => (cleanHandle(c.from) === cleanHandle(to) && cleanHandle(c.to) === cleanHandle(from)) || (cleanHandle(c.from) === cleanHandle(from) && cleanHandle(c.to) === cleanHandle(to))); const media = list.filter(c => c.image || c.video || c.media).map(c => ({ ...c, url: fixUrl(c.image || c.video || c.media) })); return { media, links: [], docs: [] }; } catch { return { media: [], links: [], docs: [] }; } }
export async function deleteChatMedia({ from, to, messageIds, mode = 'me' }) { try { const r = await apiFetch('/api/chats/media/delete', { method: 'POST', body: JSON.stringify({ from: cleanHandle(from), to: cleanHandle(to), messageIds: (messageIds || []).map(String), mode }) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; } }
export async function getComments(postId) { try { const r = await apiFetch('/api/posts/' + encodeURIComponent(postId) + '/comments'); const j = await r.json(); return j.comments || (Array.isArray(j) ? j : []); } catch { return []; } }
export async function getVideoComments(videoId) { try { const r = await apiFetch('/api/videos/' + encodeURIComponent(videoId) + '/comments'); const j = await r.json(); return j.comments || (Array.isArray(j) ? j : []); } catch { return []; } }
export async function addComment(postId, data) { try { const r = await apiFetch('/api/posts/' + encodeURIComponent(postId) + '/comments', { method: 'POST', body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; } }
export async function addVideoComment(videoId, data) { try { const r = await apiFetch('/api/videos/' + encodeURIComponent(videoId) + '/comments', { method: 'POST', body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; } }
export async function likeComment(commentId, username, willLike, deviceId) { try { let dev = deviceId; if (!dev) dev = await getDeviceId(); const r = await apiFetch('/api/comments/' + encodeURIComponent(commentId) + '/like', { method: 'POST', body: JSON.stringify({ username: cleanHandle(username), willLike: willLike !== undefined ? !!willLike : undefined, deviceId: dev || '' }) }); return await r.json(); } catch { return { success: false }; } }
export async function likeVideoComment(videoId, commentId, username, willLike, deviceId) { return likeComment(commentId, username, willLike, deviceId); }
export async function deleteComment(commentId) { try { const r = await apiFetch('/api/comments/' + encodeURIComponent(commentId), { method: 'DELETE' }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; } }
export async function getCommentCount(postId) { try { const list = await getComments(postId); return list.length; } catch { return 0; } }
export async function sendReport(data) { try { const r = await apiFetch('/api/reports', { method: 'POST', body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; } }
export async function reportPost(postId, data) { try { const r = await apiFetch('/api/posts/' + encodeURIComponent(postId) + '/report', { method: 'POST', body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; } }
export async function reportVideo(videoId, data) { try { const r = await apiFetch('/api/videos/' + encodeURIComponent(videoId) + '/report', { method: 'POST', body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; } }
export async function blockUser(userId, from) { try { const r = await apiFetch('/api/users/' + encodeURIComponent(cleanHandle(userId)) + '/block', { method: 'POST', body: JSON.stringify({ from: cleanHandle(from) }) }); return await r.json(); } catch { return { success: false }; } }
export async function unblockUser(userId, from) { try { const r = await apiFetch('/api/users/' + encodeURIComponent(cleanHandle(userId)) + '/unblock', { method: 'POST', body: JSON.stringify({ from: cleanHandle(from) }) }); return await r.json(); } catch { return { success: false }; } }
export async function getBlocked(handle) { try { const r = await apiFetch('/api/users/' + encodeURIComponent(cleanHandle(handle)) + '/blocked'); const j = await r.json(); return j.blocked || (Array.isArray(j) ? j : []); } catch { return []; } }
export async function getShorts() { return safe(async () => { const r = await apiFetch('/api/videos?type=short'); const j = await r.json(); const list = j.videos || j || []; return (Array.isArray(list) ? list : []).map((v) => normalizeVideo({ ...v, type: 'short' })); }, []); }
export async function getLongVideos() { return safe(async () => { const r = await apiFetch('/api/videos?type=long'); const j = await r.json(); const list = j.videos || j || []; return (Array.isArray(list) ? list : []).map(normalizeVideo); }, []); }
export async function getVideos(type) { return safe(async () => { const url = type ? '/api/videos?type=' + type : '/api/videos'; const r = await apiFetch(url); const j = await r.json(); const list = j.videos || j || []; return (Array.isArray(list) ? list : []).map(normalizeVideo); }, []); }
export async function searchTagPeople(q, page = 0, exclude = '') { try { const r = await apiFetch('/api/users/tag-search?q=' + encodeURIComponent(q || '') + '&page=' + page + '&limit=20&exclude=' + encodeURIComponent(cleanHandle(exclude))); const j = await r.json(); return j.users || (Array.isArray(j) ? j : []); } catch { return []; } }
export async function saveVideoTags(videoId, taggedPeople, from, postTitle, extra = {}) { try { const r = await apiFetch('/api/videos/' + encodeURIComponent(videoId) + '/tags', { method: 'POST', body: JSON.stringify({ taggedPeople, from: cleanHandle(from), postTitle, sharedVideo: extra.sharedVideo || extra.post || null, selectedSound: extra.selectedSound || extra.addedSound || null, addedSound: extra.addedSound || extra.selectedSound || null, addedSoundUrl: extra.addedSoundUrl || '' }) }); return await r.json(); } catch { return { success: false }; } }
export async function getVideoTags(videoId) { try { const r = await apiFetch('/api/videos/' + encodeURIComponent(videoId) + '/tags'); const j = await r.json(); return j.tags || j.taggedPeople || (Array.isArray(j) ? j : []); } catch { return []; } }
export async function sendMention(videoId, from, mentions, extra = {}) { try { const r = await apiFetch('/api/mentions', { method: 'POST', body: JSON.stringify({ videoId, from: cleanHandle(from), mentions, sharedVideo: extra.sharedVideo || extra.post || null, selectedSound: extra.selectedSound || extra.addedSound || null, addedSound: extra.addedSound || extra.selectedSound || null, addedSoundUrl: extra.addedSoundUrl || '' }) }); return await r.json(); } catch { return { success: false }; } }
export async function saveVideo(videoId, user, willSave) { return safe(async () => { const r = await apiFetch('/api/videos/' + encodeURIComponent(videoId) + '/save', { method: 'POST', body: JSON.stringify({ user: cleanHandle(user), willSave: willSave !== undefined ? !!willSave : true }) }); return r.json(); }, { success: false }); }
export async function createPostWithTags(post) { return safe(async () => { const r = await apiFetch('/api/posts', { method: 'POST', body: JSON.stringify(post) }); return r.json(); }, { success: false }); }
export async function uploadPostWithTags(post) { const res = await createPostWithTags(post); const postId = res?.post?.id || post?.id; if (postId && post?.taggedPeople?.length > 0) { try { await saveVideoTags(postId, post.taggedPeople, post.username, post.caption || post.title, post); } catch {} } return res; }
export async function uploadLongVideo({ videoUri, title, description, tags, duration, chapters, category, selectedCover, quality, visibility, audience, commentSetting, isMonetized, username, userId, name, fullName, photo }) {
  const finalDuration = Math.floor(Number(duration) || 0);
  const thumbUri = selectedCover || '';
  const isLocalThumb = thumbUri && (thumbUri.startsWith('file://') || thumbUri.startsWith('content://'));
  const form = new FormData();
  form.append('video', { uri: videoUri, name: 'video.mp4', type: 'video/mp4' });
  if (isLocalThumb) form.append('thumbnail', { uri: thumbUri, name: 'thumbnail.jpg', type: 'image/jpeg' });
  if (!isLocalThumb && thumbUri) {
    // ✅ FIX - Cloudinary wala link hai to har naam se bhejo, backend jo bhi dhoondhe mil jaye
    form.append('thumbnailUrl', thumbUri);
    form.append('thumbnail', thumbUri);
    form.append('cover', thumbUri);
    form.append('coverImage', thumbUri);
    form.append('image', thumbUri);
    form.append('selectedCover', thumbUri);
  }
  form.append('title', title || 'My Long Video');
  form.append('description', description || '');
  form.append('tags', tags || '');
  form.append('duration', String(finalDuration));
  form.append('chapters', JSON.stringify(chapters || []));
  form.append('category', category || 'Entertainment');
  form.append('quality', quality || '1080p');
  form.append('visibility', visibility || 'public');
  form.append('audience', audience || 'everyone');
  form.append('commentSetting', commentSetting || 'all');
  form.append('isMonetized', String(isMonetized ? 1 : 0));
  form.append('type', 'long');
  const finalUsername = cleanUser(username) || '';
  const finalName = String(name || fullName || '').trim() || finalUsername;
  form.append('username', finalUsername);
  form.append('userId', userId || '');
  form.append('name', finalName);
  if (photo) form.append('photo', photo);
  const { ok, json } = await postFormDataXHR(apiUrl('/posts/long'), form);
  if (!ok || json?.success === false) throw new Error(json?.message || 'Upload failed');
  return normalizeVideo(json?.post || json?.video || json);
}
export const NexoApi = { login: loginUser, signup: signupUser, loginUser, signupUser, getPosts, getUserPosts, getUser, getUserByUsername: getUser, createPost, createMediaPost, likePost, viewPost, viewVideo, getPostById, getDeviceId, getAllUsers, getUsers: getAllUsers, searchUsers, getNotifications, sendNotification, markNotificationsRead, getFollowing, getFollowers, checkFollow, followUser, unfollowUser, shareVideo, getShares, sendChat, getChats, getChatMedia, deleteChatMedia, getComments, getVideoComments, addComment, addVideoComment, likeComment, likeVideoComment, deleteComment, getCommentCount, sendReport, report: sendReport, reportPost, reportVideo, blockUser, unblockUser, getBlocked, getShorts, getLongVideos, getVideos, saveVideo, searchTagPeople, saveVideoTags, getVideoTags, sendMention, uploadLongVideo, createPostWithTags, uploadPostWithTags, updateProfile, updateUser, uploadCover, uploadAvatar, saveInterests, getInterests, changePassword, deactivateAccount, reactivateAccount, deleteAccount, downloadMyData, getPrivacy, savePrivacy, getSecurity, saveSecurity, getSessions, logoutSession, logoutAllSessions, getNotificationSettings, saveNotificationSettings, getChatSettings, saveChatSettings, getAppearanceSettings, saveAppearanceSettings, getContentPrefs, saveContentPrefs, getDataStorage, saveDataStorage, getSavedPosts, toggleSavePost, getArchivedPosts, toggleArchivePost, deletePost, submitRating, getRatings, getAppStats, getAppVersion, getAdsConfig, getReports, getChatMenuSettings, updateChatMute, updateChatFavourite, blockChatUser, clearChatMessages, getDisappearingSetting, saveDisappearingSetting, startCall, getCallStatus, acceptCall, endCallApi, getIncomingCall, uploadChatMedia, get: async (path) => safe(async () => { const r = await apiFetch(path); return r.json(); }, null), post: async (path, body) => safe(async () => { const r = await apiFetch(path, { method: 'POST', body: JSON.stringify(body || {}) }); return r.json(); }, { success: false }), getVideo: async (id) => safe(async () => { const r = await apiFetch('/api/videos/' + encodeURIComponent(id)); const j = await r.json(); return normalizeVideo(j.video || j || null); }, null) };
export const createArticlePost = async (data) => {
  const form = new FormData();
  form.append('title', data.title);
  form.append('subtitle', data.subtitle || '');
  form.append('content', data.content || '');
  form.append('category', data.category || 'Technology');
  form.append('username', cleanUser(data.username) || '');
  form.append('name', data.name || data.username || '');
  if (data.cover && typeof data.cover === 'string' && !data.cover.startsWith('http')) {
    const name = data.cover.split('/').pop() || 'cover.jpg';
    form.append('cover', { uri: data.cover, name, type: 'image/jpeg' });
  } else if (data.cover) {
    // ✅ FIX - Cloudinary wala https link hai to usko bhi 'cover' naam se bhejo, 'coverUrl' se nahi
    // Backend ko 'cover' hi chahiye, isliye teeno naam se bhej diya taaki backend jo bhi dhoondhe mil jaye
    form.append('cover', data.cover);
    form.append('coverUrl', data.cover);
    form.append('coverImage', data.cover);
    form.append('image', data.cover);
  }
  const { ok, json } = await postFormDataXHR(apiUrl('/posts/article'), form);
  if (!ok || !json.success) throw new Error(json.message || 'Article upload failed');
  return normalizeVideo(json.post || json.data);
};
export const removeFollower = async (myUsername, followerUsername) => { try { const cleanMe = cleanHandle(myUsername); const cleanFollower = cleanHandle(followerUsername); const r = await apiFetch('/api/users/' + encodeURIComponent(cleanMe) + '/remove-follower', { method: 'POST', body: JSON.stringify({ follower: cleanFollower }) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } };
export async function submitRating(rating, username) { try { const r = await apiFetch('/api/ratings', { method: 'POST', body: JSON.stringify({ rating: Number(rating) || 0, stars: Number(rating) || 0, username: cleanHandle(username) }) }); return await r.json().catch(() => ({})); } catch { return { success: false }; } }
export async function getRatings() { try { const r = await apiFetch('/api/ratings'); return await r.json().catch(() => ({})); } catch { return { success: false, ratings: [] }; } }
export async function getAppStats() { try { const r = await apiFetch('/api/app/stats'); return await r.json().catch(() => ({})); } catch { return { success: false, stats: { users: 0 } }; } }
export async function getAppVersion() { try { const r = await apiFetch('/api/app/version'); return await r.json().catch(() => ({})); } catch { return { success: false, version: '1.0.0' }; } }
export async function getAdsConfig() { try { const r = await apiFetch('/api/ads/config'); return await r.json().catch(() => ({})); } catch { return { success: true, adsEnabled: false }; } }
export async function getReports() { try { const r = await apiFetch('/api/reports'); const j = await r.json().catch(() => ({})); return j.reports || (Array.isArray(j) ? j : []); } catch { return []; } }
export async function getChatMenuSettings(chatId) { try { const r = await apiFetch('/api/chat/' + encodeURIComponent(chatId) + '/settings'); return await r.json().catch(() => ({})); } catch { return { muted: false, fav: false, disappearing: 'Off' }; } }
export async function updateChatMute(chatId, muted) { try { const r = await apiFetch('/api/chat/' + encodeURIComponent(chatId) + '/mute', { method: 'POST', body: JSON.stringify({ muted: !!muted }) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; } }
export async function updateChatFavourite(chatId, fav) { try { const r = await apiFetch('/api/chat/' + encodeURIComponent(chatId) + '/favourite', { method: 'POST', body: JSON.stringify({ fav: !!fav }) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; } }
export async function blockChatUser(chatId) { try { const r = await apiFetch('/api/chat/' + encodeURIComponent(chatId) + '/block', { method: 'POST', body: JSON.stringify({}) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; } }
export async function clearChatMessages(chatId) { try { const r = await apiFetch('/api/chat/' + encodeURIComponent(chatId) + '/clear', { method: 'POST', body: JSON.stringify({}) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; } }
export async function getDisappearingSetting(chatId) { try { const r = await apiFetch('/api/chat/' + encodeURIComponent(chatId) + '/disappearing'); return await r.json().catch(() => ({})); } catch { return { disappearing: 'Off' }; } }
export async function saveDisappearingSetting(chatId, disappearing) { try { const r = await apiFetch('/api/chat/' + encodeURIComponent(chatId) + '/disappearing', { method: 'POST', body: JSON.stringify({ disappearing }) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; } }
export default NexoApi;