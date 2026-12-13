// src/api.js - NEXO API - FINAL FIXED 100% - CALL DUPLICATE FIX + getIncomingCall + VIEW + LIKE SYNC
import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = 'http://10.159.251.43:5000';
// TODO BHAI: Isko public kar - https://nexo-backend.onrender.com - Local IP pe dusra phone connect nahi hoga

// ✅ FIX - Ek hi BASE - /api / bina /api ka kaand khatam
const API_BASE = String(API_URL || '').replace(/\/$/, '');
const apiUrl = (path) => {
  const p = String(path || '');
  if (p.startsWith('/api/')) return API_BASE + p;
  if (p.startsWith('/')) return API_BASE + '/api' + p;
  return API_BASE + '/api/' + p;
};

const safe = async (fn, fallback) => {
  try { return await fn(); } catch { return fallback; }
};

export const getDeviceId = async () => {
  try {
    let id = await AsyncStorage.getItem('nexo_device_id');
    if (!id) {
      id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10) + '_' + Math.random().toString(36).slice(2, 6);
      await AsyncStorage.setItem('nexo_device_id', id);
    }
    return id;
  } catch { return 'dev_unknown'; }
};

const postFormDataXHR = (url, form) => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || '{}');
        resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, json });
      } catch {
        resolve({ ok: false, status: xhr.status, json: {} });
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed - Network'));
    xhr.send(form);
  });
};

const fixOldIp = (u) => {
  if (!u || typeof u !== 'string') return u;
  if (u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u;
  if (u.includes('/uploads/')) {
    const idx = u.indexOf('/uploads/');
    return API_URL + u.slice(idx);
  }
  return u;
};

const toRelative = (u) => {
  if (!u || typeof u !== 'string') return u;
  if (u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u;
  const idx = u.indexOf('/uploads/');
  if (idx !== -1) return u.slice(idx);
  return u;
};

const SCREEN_NAMES = ['home','profile','upload','shorts','explore','long','longpublish','cover','draft','fromprofile','fromhome'];
const cleanUser = (v) => {
  if (!v) return '';
  const s = String(v).replace(/@/g, '').trim();
  if (!s) return '';
  if (SCREEN_NAMES.includes(s.toLowerCase())) return '';
  return s;
};
const cleanHandle = (v) => String(v || '').replace(/@/g, '').trim().toLowerCase();

const fixUrl = (u) => {
  if (!u || typeof u !== 'string') return '';
  if (u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u;
  if (u.startsWith('/')) return API_URL + u;
  if (!u.startsWith('http')) return API_URL + '/' + u;
  return fixOldIp(u);
};

const isBadName = (n) => {
  if (!n) return true;
  const s = String(n).trim().toLowerCase();
  return !s || s === 'nexo user' || s === 'nexo.user' || s === 'user' || s === 'unknown' || s === 'null' || s === 'undefined';
};
const pickShortsName = (v, rawUsername) => {
  const cands = [v.ownerName, v.ownerFullName, v.uploaderName, v.authorName, v.fullName, v.displayName, v.name];
  for (const c of cands) {
    const s = String(c || '').trim();
    if (isBadName(s)) continue;
    if (s.startsWith('@')) continue;
    return s;
  }
  return rawUsername || 'User';
};

const normalizeVideo = (v) => {
  if (!v) return v;
  let video = v.video || v.videoUrl || v.videoUri || v.uri || v.url || v.file || v.path || '';
  const isLocalVideo = video.startsWith('file') || video.startsWith('content') || video.startsWith('blob');
  if (video && !isLocalVideo) video = fixUrl(video);
  let thumb = v.thumbnailUrl || v.thumbnail || v.coverImage || v.cover || v.coverUrl || v.image || v.poster || v.selectedCover || '';
  if (thumb && video && thumb === video && !thumb.startsWith('file')) thumb = '';
  const isThumbLocal = thumb.startsWith('file') || thumb.startsWith('content') || thumb.startsWith('blob');
  if (thumb && !isThumbLocal) thumb = fixUrl(thumb);
  let rawImages = v.images || v.photos || null;
  let images = null;
  if (typeof rawImages === 'string' && rawImages) images = [rawImages];
  else if (Array.isArray(rawImages)) images = rawImages;
  if (Array.isArray(images)) {
    images = images.map((u) => {
      if (!u || typeof u !== 'string') return u;
      if (u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u;
      return fixUrl(u);
    }).filter(Boolean);
    if (images.length > 0 && !thumb) thumb = images[0];
  }
  const dur = Number(v.duration ?? v.durationSec ?? v.totalDuration ?? v.length ?? 0) || 0;
  const rawUsername = cleanUser(v.username || v.handle || v.user || v.ownerUsername || '');
  const realName = pickShortsName(v, rawUsername);
  const realHandle = v.handle ? cleanUser(v.handle) : rawUsername;
  const likesCount = Number(v.likes ?? v.likeCount ?? v.likesCount ?? 0) || 0;
  const likedBy = v.likedBy || v.likedUsers || [];
  // ✅ FIX - Views ke saare naam - Backend jo bhi bheje, pakad lega
  const viewsVal = Number(v.views ?? v.viewCount ?? v.viewsCount ?? v.totalViews ?? v.view_count ?? v.plays ?? v.playCount ?? 0) || 0;
  return {
    ...v,
    video, videoUri: video, videoUrl: video, uri: video, url: video,
    thumbnail: thumb, cover: thumb, image: thumb, coverUri: thumb, thumbnailUrl: thumb, coverImage: thumb, poster: thumb,
    images: images || (thumb ? [thumb] : undefined),
    duration: dur, durationSec: dur, totalDuration: dur,
    title: v.title || v.caption || v.text || '',
    desc: v.desc || v.caption || v.title || '',
    type: v.type || v.postType || 'media',
    postTo: v.postTo || v.type || 'Media',
    name: realName, fullName: realName, displayName: realName, authorName: realName, ownerName: realName,
    username: rawUsername,
    handle: realHandle ? '@' + realHandle : '@user',
    photo: fixUrl(v.photo || v.avatar || v.avatarUrl || v.userPhoto || '') || v.photo || null,
    avatar: fixUrl(v.avatar || v.photo || v.avatarUrl || '') || v.avatar || null,
    likes: likesCount, likeCount: likesCount, likesCount: likesCount,
    liked: v.liked ?? v.isLiked ?? false,
    likedBy,
    commentsCount: Number(v.commentsCount ?? v.commentCount ?? v.comments ?? 0) || 0,
    comments: Number(v.comments ?? v.commentsCount ?? v.commentCount ?? 0) || 0,
    views: viewsVal, viewCount: viewsVal, viewsCount: viewsVal, totalViews: viewsVal,
    shares: Number(v.shares ?? v.shareCount ?? v.sends ?? 0) || 0,
    saves: Number(v.saves ?? v.saveCount ?? 0) || 0,
    crop: v.crop || v.cropRatio || v.ratio || v.aspectRatio || '1:1',
    cropRatio: v.crop || v.cropRatio || v.ratio || '1:1',
    filter: v.filter || v.filterName || 'Normal',
    location: v.location || v.locationName || '',
    locationName: v.locationName || v.location || '',
    audience: v.audience || v.visibility || 'Everyone',
    caption: v.caption || v.title || v.text || '',
    hashtags: v.hashtags || v.tags || '',
    h: v.h || 220,
    time: v.time || 'Abhi',
    isArchived: v.isArchived ?? v.archived ?? false,
    isSaved: v.isSaved ?? v.saved ?? false,
  };
};

const normalizeUser = (u) => {
  if (typeof u === 'string') {
    const cleanUsername = cleanHandle(u);
    if (!cleanUsername) return null;
    return { id: `follow_${cleanUsername}`, name: cleanUsername, fullName: cleanUsername, displayName: cleanUsername, username: cleanUsername, handle: '@' + cleanUsername, photo: null, avatar: null, avatarUrl: null, bio: '', location: '', link: '', cover: null, interests: [], instagram: '', youtube: '', twitter: '', facebook: '', linkedin: '', twitch: '', followers: 0, followersCount: 0, following: [], followingCount: 0, isFollowing: false, followingMe: false, verified: false, category: 'Creator', email: '', phone: '', mobile: '', gender: '', birthdate: '', website: '', otherLinks: [], isPrivate: false, muted: [], hiddenWords: [], commentSetting: 'Everyone', messagePermission: 'Everyone', whoCanTag: 'Everyone', showActivity: true, whoCanMessage: 'Everyone', whoCanAddGroup: 'My Contacts', sensitiveContent: true, spamProtection: true, profileVisibility: 'Everyone', lastSeen: 'My Contacts', profilePhoto: 'Everyone', about: 'My Contacts', status: 'My Contacts', stories: 'My Contacts', readReceipts: true, onlineStatus: true, typingIndicator: true, profileViews: false, searchByPhone: false, showActive: true, searchHistory: true, twoFA: false, lastPassChanged: '', notiSettings: { push: true, likes: true, comments: true, followers: true, mentions: true, messages: true, reposts: true, profileViews: true, liveEvents: true, email: false, emailLikes: false, emailDigest: true, quietHours: false }, chatSettings: { enterSend: true, mediaVisible: true, saveGallery: false, readReceipt: true, typing: true, enterSound: true, autoDownload: 'Wi-Fi Only', bubble: 'Modern', wallpaper: 'Default', lastBackup: '2 days ago • 124 MB' }, appearance: { mode: 'Light', accent: '#7C3AED', font: 'Medium', chatBg: 'Default' }, contentPrefs: { selectedTopics: ['cricket', 'movies', 'music', 'comedy'], sensitive: 'less', feedMode: 'all', contentLang: 'all', autoplay: true, dataSaver: false, hideLikes: false, showPolitical: false, showSuggested: true }, dataStorage: { lessData: true, mobileData: 'Photos', wifiData: 'All Media', roamingData: 'No Media', cacheSize: 3.4, totalUsed: 45.6 } };
  }
  if (!u) return null;
  const raw = u.user && typeof u.user === 'object' ? u.user : u;
  const cleanUsername = cleanHandle(raw.username || raw.handle || '');
  let realName = String(raw.name || raw.fullName || raw.displayName || '').trim();
  if (isBadName(realName)) realName = cleanUsername || 'User';
  const followers = Array.isArray(raw.followers) ? raw.followers.length : (Number(raw.followers ?? raw.followersCount ?? 0) || 0);
  const followingArr = Array.isArray(raw.following) ? raw.following : [];
  const photoUrl = raw.photo || raw.avatar || raw.avatarUrl || raw.userPhoto || null;
  const coverRaw = raw.cover || raw.coverImage || raw.coverUrl || null;
  const cleanPhoto = photoUrl && String(photoUrl).trim() ? fixUrl(photoUrl) : null;
  const cleanCover = coverRaw && String(coverRaw).trim() ? fixUrl(coverRaw) : null;
  const priv = raw.privacy && typeof raw.privacy === 'object' ? raw.privacy : raw;
  const sec = raw.security && typeof raw.security === 'object' ? raw.security : raw;
  const noti = raw.notiSettings && typeof raw.notiSettings === 'object' ? raw.notiSettings : raw;
  const chat = raw.chatSettings && typeof raw.chatSettings === 'object' ? raw.chatSettings : raw;
  const app = raw.appearance && typeof raw.appearance === 'object' ? raw.appearance : raw;
  const cp = raw.contentPrefs && typeof raw.contentPrefs === 'object' ? raw.contentPrefs : raw;
  const ds = raw.dataStorage && typeof raw.dataStorage === 'object' ? raw.dataStorage : raw;
  return {
    ...raw,
    id: raw.id || raw.userId || raw._id || `follow_${cleanUsername || 'user'}`,
    name: realName, fullName: realName, displayName: realName,
    username: cleanUsername,
    handle: '@' + (cleanUsername || 'user'),
    photo: cleanPhoto, avatarUrl: cleanPhoto, avatar: cleanPhoto,
    bio: raw.bio || '', location: raw.location || '', link: raw.link || '', cover: cleanCover,
    interests: Array.isArray(raw.interests) ? raw.interests : [],
    instagram: raw.instagram || '', youtube: raw.youtube || '', twitter: raw.twitter || '',
    facebook: raw.facebook || '', linkedin: raw.linkedin || '', twitch: raw.twitch || '',
    email: raw.email || '', phone: raw.phone || raw.mobile || '', mobile: raw.mobile || raw.phone || '',
    gender: raw.gender || '', birthdate: raw.birthdate || '', website: raw.website || raw.link || '',
    otherLinks: Array.isArray(raw.otherLinks) ? raw.otherLinks : [],
    followers, followersCount: followers, following: followingArr,
    followingCount: followingArr.length || Number(raw.followingCount || 0) || 0,
    isFollowing: raw.isFollowing ?? raw.followingMe ?? raw.is_followed ?? false,
    followingMe: raw.followingMe ?? raw.isFollowing ?? false,
    verified: !!raw.verified, category: raw.category || 'Creator',
    isPrivate: priv.isPrivate !== undefined ? !!priv.isPrivate : !!raw.isPrivate,
    muted: Array.isArray(priv.muted) ? priv.muted : (Array.isArray(raw.muted) ? raw.muted : []),
    hiddenWords: Array.isArray(priv.hiddenWords) ? priv.hiddenWords : (Array.isArray(raw.hiddenWords) ? raw.hiddenWords : []),
    commentSetting: priv.commentSetting || raw.commentSetting || 'Everyone',
    messagePermission: priv.messagePermission || raw.messagePermission || 'Everyone',
    whoCanTag: priv.whoCanTag || raw.whoCanTag || 'Everyone',
    showActivity: priv.showActivity !== undefined ? !!priv.showActivity : (raw.showActivity !== undefined ? !!raw.showActivity : true),
    whoCanMessage: priv.whoCanMessage || priv.messagePermission || raw.whoCanMessage || raw.messagePermission || 'Everyone',
    whoCanAddGroup: priv.whoCanAddGroup || raw.whoCanAddGroup || 'My Contacts',
    sensitiveContent: priv.sensitiveContent !== undefined ? !!priv.sensitiveContent : (raw.sensitiveContent !== undefined ? !!raw.sensitiveContent : true),
    spamProtection: priv.spamProtection !== undefined ? !!priv.spamProtection : (raw.spamProtection !== undefined ? !!raw.spamProtection : true),
    profileVisibility: priv.profileVisibility || raw.profileVisibility || 'Everyone',
    lastSeen: priv.lastSeen || raw.lastSeen || 'My Contacts',
    profilePhoto: priv.profilePhoto || raw.profilePhoto || 'Everyone',
    about: priv.about || raw.about || 'My Contacts',
    status: priv.status || raw.status || 'My Contacts',
    stories: priv.stories || raw.stories || 'My Contacts',
    readReceipts: priv.readReceipts !== undefined ? !!priv.readReceipts : (raw.readReceipts !== undefined ? !!raw.readReceipts : true),
    onlineStatus: priv.onlineStatus !== undefined ? !!priv.onlineStatus : (raw.onlineStatus !== undefined ? !!raw.onlineStatus : true),
    typingIndicator: priv.typingIndicator !== undefined ? !!priv.typingIndicator : (raw.typingIndicator !== undefined ? !!raw.typingIndicator : true),
    profileViews: priv.profileViews !== undefined ? !!priv.profileViews : !!raw.profileViews,
    searchByPhone: priv.searchByPhone !== undefined ? !!priv.searchByPhone : !!raw.searchByPhone,
    showActive: priv.showActive !== undefined ? !!priv.showActive : (raw.showActive !== undefined ? !!raw.showActive : true),
    searchHistory: priv.searchHistory !== undefined ? !!priv.searchHistory : (raw.searchHistory !== undefined ? !!raw.searchHistory : true),
    twoFA: sec.twoFA !== undefined ? !!sec.twoFA : !!raw.twoFA,
    lastPassChanged: sec.lastPassChanged || raw.lastPassChanged || '',
    notiSettings: { push: noti.push !== undefined ? !!noti.push : (raw.notiPush !== undefined ? !!raw.notiPush : true), likes: noti.likes !== undefined ? !!noti.likes : (raw.notiLikes !== undefined ? !!raw.notiLikes : true), comments: noti.comments !== undefined ? !!noti.comments : (raw.notiComments !== undefined ? !!raw.notiComments : true), followers: noti.followers !== undefined ? !!noti.followers : (raw.notiFollowers !== undefined ? !!raw.notiFollowers : true), mentions: noti.mentions !== undefined ? !!noti.mentions : (raw.notiMentions !== undefined ? !!raw.notiMentions : true), messages: noti.messages !== undefined ? !!noti.messages : (raw.notiMessages !== undefined ? !!raw.notiMessages : true), reposts: noti.reposts !== undefined ? !!noti.reposts : (raw.notiReposts !== undefined ? !!raw.notiReposts : true), profileViews: noti.profileViews !== undefined ? !!noti.profileViews : (raw.notiProfileViews !== undefined ? !!raw.notiProfileViews : true), liveEvents: noti.liveEvents !== undefined ? !!noti.liveEvents : (raw.notiLiveEvents !== undefined ? !!raw.notiLiveEvents : true), email: noti.email !== undefined ? !!noti.email : (raw.notiEmail !== undefined ? !!raw.notiEmail : false), emailLikes: noti.emailLikes !== undefined ? !!noti.emailLikes : (raw.notiEmailLikes !== undefined ? !!raw.notiEmailLikes : false), emailDigest: noti.emailDigest !== undefined ? !!noti.emailDigest : (raw.notiEmailDigest !== undefined ? !!raw.notiEmailDigest : true), quietHours: noti.quietHours !== undefined ? !!noti.quietHours : (raw.notiQuietHours !== undefined ? !!raw.notiQuietHours : false) },
    chatSettings: { enterSend: chat.enterSend !== undefined ? !!chat.enterSend : (raw.chatEnterSend !== undefined ? !!raw.chatEnterSend : true), mediaVisible: chat.mediaVisible !== undefined ? !!chat.mediaVisible : (raw.chatMediaVisible !== undefined ? !!raw.chatMediaVisible : true), saveGallery: chat.saveGallery !== undefined ? !!chat.saveGallery : (raw.chatSaveGallery !== undefined ? !!raw.chatSaveGallery : false), readReceipt: chat.readReceipt !== undefined ? !!chat.readReceipt : (raw.chatReadReceipt !== undefined ? !!raw.chatReadReceipt : true), typing: chat.typing !== undefined ? !!chat.typing : (raw.chatTyping !== undefined ? !!raw.chatTyping : true), enterSound: chat.enterSound !== undefined ? !!chat.enterSound : (raw.chatEnterSound !== undefined ? !!raw.chatEnterSound : true), autoDownload: chat.autoDownload || raw.chatAutoDownload || 'Wi-Fi Only', bubble: chat.bubble || raw.chatBubble || 'Modern', wallpaper: chat.wallpaper || raw.chatWallpaper || 'Default', lastBackup: chat.lastBackup || raw.chatLastBackup || '2 days ago • 124 MB' },
    appearance: { mode: app.mode || raw.appearanceMode || 'Light', accent: app.accent || raw.appearanceAccent || '#7C3AED', font: app.font || raw.appearanceFont || 'Medium', chatBg: app.chatBg || raw.appearanceChatBg || 'Default' },
    contentPrefs: { selectedTopics: Array.isArray(cp.selectedTopics) ? cp.selectedTopics : (Array.isArray(raw.contentTopics) ? raw.contentTopics : ['cricket', 'movies', 'music', 'comedy']), sensitive: cp.sensitive || raw.contentSensitive || 'less', feedMode: cp.feedMode || raw.contentFeedMode || 'all', contentLang: cp.contentLang || raw.contentLang || 'all', autoplay: cp.autoplay !== undefined ? !!cp.autoplay : (raw.contentAutoplay !== undefined ? !!raw.contentAutoplay : true), dataSaver: cp.dataSaver !== undefined ? !!cp.dataSaver : !!raw.contentDataSaver, hideLikes: cp.hideLikes !== undefined ? !!cp.hideLikes : !!raw.contentHideLikes, showPolitical: cp.showPolitical !== undefined ? !!cp.showPolitical : !!raw.contentShowPolitical, showSuggested: cp.showSuggested !== undefined ? !!cp.showSuggested : (raw.contentShowSuggested !== undefined ? !!raw.contentShowSuggested : true) },
    dataStorage: { lessData: ds.lessData !== undefined ? !!ds.lessData : (raw.storageLessData !== undefined ? !!raw.storageLessData : true), mobileData: ds.mobileData || raw.storageMobileData || 'Photos', wifiData: ds.wifiData || raw.storageWifiData || 'All Media', roamingData: ds.roamingData || raw.storageRoamingData || 'No Media', cacheSize: ds.cacheSize !== undefined ? Number(ds.cacheSize) || 0 : (raw.storageCacheSize !== undefined ? Number(raw.storageCacheSize) || 0 : 3.4), totalUsed: ds.totalUsed !== undefined ? Number(ds.totalUsed) || 0 : (raw.storageTotalUsed !== undefined ? Number(raw.storageTotalUsed) || 0 : 45.6) },
    privacy: { isPrivate: priv.isPrivate !== undefined ? !!priv.isPrivate : !!raw.isPrivate, muted: Array.isArray(priv.muted) ? priv.muted : (Array.isArray(raw.muted) ? raw.muted : []), hiddenWords: Array.isArray(priv.hiddenWords) ? priv.hiddenWords : (Array.isArray(raw.hiddenWords) ? raw.hiddenWords : []), commentSetting: priv.commentSetting || raw.commentSetting || 'Everyone', messagePermission: priv.messagePermission || raw.messagePermission || 'Everyone', whoCanTag: priv.whoCanTag || raw.whoCanTag || 'Everyone', showActivity: priv.showActivity !== undefined ? !!priv.showActivity : (raw.showActivity !== undefined ? !!raw.showActivity : true), whoCanMessage: priv.whoCanMessage || priv.messagePermission || raw.whoCanMessage || raw.messagePermission || 'Everyone', whoCanAddGroup: priv.whoCanAddGroup || raw.whoCanAddGroup || 'My Contacts', sensitiveContent: priv.sensitiveContent !== undefined ? !!priv.sensitiveContent : (raw.sensitiveContent !== undefined ? !!raw.sensitiveContent : true), spamProtection: priv.spamProtection !== undefined ? !!priv.spamProtection : (raw.spamProtection !== undefined ? !!raw.spamProtection : true), profileVisibility: priv.profileVisibility || raw.profileVisibility || 'Everyone', lastSeen: priv.lastSeen || raw.lastSeen || 'My Contacts', profilePhoto: priv.profilePhoto || raw.profilePhoto || 'Everyone', about: priv.about || raw.about || 'My Contacts', status: priv.status || raw.status || 'My Contacts', stories: priv.stories || raw.stories || 'My Contacts', readReceipts: priv.readReceipts !== undefined ? !!priv.readReceipts : (raw.readReceipts !== undefined ? !!raw.readReceipts : true), onlineStatus: priv.onlineStatus !== undefined ? !!priv.onlineStatus : (raw.onlineStatus !== undefined ? !!raw.onlineStatus : true), typingIndicator: priv.typingIndicator !== undefined ? !!priv.typingIndicator : (raw.typingIndicator !== undefined ? !!raw.typingIndicator : true), profileViews: priv.profileViews !== undefined ? !!priv.profileViews : !!raw.profileViews, searchByPhone: priv.searchByPhone !== undefined ? !!priv.searchByPhone : !!raw.searchByPhone, showActive: priv.showActive !== undefined ? !!priv.showActive : (raw.showActive !== undefined ? !!raw.showActive : true), searchHistory: priv.searchHistory !== undefined ? !!priv.searchHistory : (raw.searchHistory !== undefined ? !!raw.searchHistory : true) },
    security: { twoFA: sec.twoFA !== undefined ? !!sec.twoFA : !!raw.twoFA, lastPassChanged: sec.lastPassChanged || raw.lastPassChanged || '' },
  };
};

const normalizeFollowList = (j, key) => {
  let list = [];
  if (Array.isArray(j)) list = j;
  else if (Array.isArray(j?.[key])) list = j[key];
  else if (Array.isArray(j?.users)) list = j.users;
  else if (Array.isArray(j?.data)) list = j.data;
  else if (Array.isArray(j?.following)) list = j.following;
  else if (Array.isArray(j?.followers)) list = j.followers;
  const seen = new Set(); const out = [];
  for (const item of list) {
    const norm = normalizeUser(item);
    if (!norm || !norm.username) continue;
    const k = String(norm.username).toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k); out.push(norm);
  }
  return out;
};

// ✅ ============ AUDIO / VIDEO CALL - EK HI COPY ============
export async function startCall(from, to, type = 'audio') {
  return safe(async () => {
    const r = await fetch(apiUrl('/calls/start'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: cleanHandle(from), to: cleanHandle(to), type }) });
    const j = await r.json().catch(() => ({}));
    if (j?.call) return j;
    if (j?.id) return { call: { id: j.id, status: j.status || 'ringing', ...j } };
    return { call: { id: 'local_' + Date.now(), status: 'ringing' } };
  }, { call: { id: 'local_' + Date.now(), status: 'ringing' } });
}
export async function getCallStatus(callId) {
  if (!callId) return { call: { status: 'ringing' } };
  if (String(callId).startsWith('local_')) return { call: { status: 'ringing' } };
  return safe(async () => {
    const r = await fetch(apiUrl(`/calls/${encodeURIComponent(callId)}/status`));
    const j = await r.json().catch(() => ({}));
    if (j?.call) return j;
    return { call: { status: j?.status || 'ringing' } };
  }, { call: { status: 'ringing' } });
}
export async function acceptCall(callId) {
  if (!callId || String(callId).startsWith('local_')) return { success: true };
  return safe(async () => {
    const r = await fetch(apiUrl(`/calls/${encodeURIComponent(callId)}/accept`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
    return await r.json().catch(() => ({ success: true }));
  }, { success: true });
}
export async function endCallApi(callId, status = 'ended') {
  if (!callId || String(callId).startsWith('local_')) return { success: true };
  return safe(async () => {
    const r = await fetch(apiUrl(`/calls/${encodeURIComponent(callId)}/end`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    return await r.json().catch(() => ({ success: true }));
  }, { success: true });
}
export async function getIncomingCall(to) {
  const clean = cleanHandle(to);
  if (!clean) return { success: true, call: null };
  return safe(async () => {
    const r = await fetch(apiUrl(`/calls/incoming?to=${encodeURIComponent(clean)}`));
    const j = await r.json().catch(() => ({}));
    return { success: true, call: j?.call || null };
  }, { success: true, call: null });
}
// ✅ ============ CALL FIX KHATAM ============

export async function loginUser(username, password) {
  return safe(async () => {
    const res = await fetch(`${API_URL}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const j = await res.json();
    if (j?.user) j.user = normalizeUser(j.user);
    return j;
  }, { success: false, message: 'Backend nahi chal raha' });
}
export async function signupUser(fullName, username, mobile, password) {
  return safe(async () => {
    const res = await fetch(`${API_URL}/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fullName, username, mobile, password }) });
    const j = await res.json();
    if (j?.user) j.user = normalizeUser(j.user);
    return j;
  }, { success: false, message: 'Backend nahi chal raha' });
}
export async function getPosts(username) {
  try {
    const clean = username ? cleanUser(username) : '';
    // ✅ FIX - Home ke liye username mat bhejo, warna feed khali ho jayega. Sirf profile ke liye bhejo.
    const url = clean ? `${API_URL}/posts?username=${encodeURIComponent(clean)}` : `${API_URL}/posts`;
    const res = await fetch(url);
    const data = await res.json();
    let list = [];
    if (Array.isArray(data)) list = data;
    else if (Array.isArray(data.posts)) list = data.posts;
    else if (Array.isArray(data.videos)) list = data.videos;
    return list.map(normalizeVideo);
  } catch { return []; }
}
export async function getUserPosts(handle) {
  try {
    const clean = cleanHandle(handle);
    if (!clean) return [];
    const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/posts`);
    const j = await r.json().catch(() => ({}));
    if (j && j.success === false) return getPosts(clean);
    if (Array.isArray(j.posts)) return j.posts.map(normalizeVideo);
    if (Array.isArray(j)) return j.map(normalizeVideo);
    return getPosts(clean);
  } catch { return getPosts(handle); }
}
export async function createPost(post) {
  return safe(async () => {
    const cleanName = String(post?.name || post?.fullName || post?.displayName || post?.ownerName || '').trim();
    const cleanUsername = cleanUser(post?.username || post?.handle || '');
    const payload = { ...post, name: cleanName || cleanUsername || 'User', fullName: cleanName || cleanUsername || 'User', displayName: cleanName || cleanUsername || 'User', ownerName: cleanName || cleanUsername || 'User', authorName: cleanName || cleanUsername || 'User', username: cleanUsername, handle: '@' + (cleanUsername || 'user'), userId: String(post?.userId || cleanUsername || ''), avatar: post?.avatar || post?.photo || null, photo: post?.photo || post?.avatar || null, title: post?.title || post?.caption || '', caption: post?.caption || post?.title || '', desc: post?.desc || post?.caption || post?.title || '' };
    const res = await fetch(`${API_URL}/posts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const j = await res.json().catch(() => ({}));
    const rawPost = j?.post || j?.data || j;
    if (j?.post || j?.success) return { ...j, success: j.success ?? true, post: rawPost ? normalizeVideo(rawPost) : normalizeVideo(payload) };
    return { success: true, post: normalizeVideo(rawPost && rawPost.id ? rawPost : payload) };
  }, { success: false, post: null });
}
export async function createMediaPost({ images, caption, hashtags, location, audience, filter, crop, tagged, music, hideLike, commentOff, username, userId, name, fullName, photo }) {
  const form = new FormData();
  form.append('caption', caption || ''); form.append('hashtags', hashtags || ''); form.append('location', location || ''); form.append('audience', audience || 'Everyone'); form.append('filter', filter || 'Normal'); form.append('crop', crop || '1:1'); form.append('tagged', JSON.stringify(tagged || [])); form.append('music', music || 'No Music'); form.append('hideLike', hideLike ? '1' : '0'); form.append('commentOff', commentOff ? '1' : '0'); form.append('username', cleanUser(username) || ''); form.append('userId', userId || ''); form.append('name', name || fullName || username || ''); form.append('fullName', fullName || name || ''); form.append('displayName', fullName || name || ''); form.append('ownerName', name || fullName || username || '');
  if (photo) form.append('photo', photo);
  form.append('type', 'media'); form.append('postTo', 'Media');
  (images || []).forEach((uri, i) => { const name2 = uri.split('/').pop() || `photo_${i}.jpg`; const ext = name2.split('.').pop()?.toLowerCase() || 'jpg'; const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'; form.append('images', { uri, name: name2, type }); });
  const { ok, json } = await postFormDataXHR(apiUrl('/posts/media'), form);
  if (!ok || json?.success === false) throw new Error(json?.message || 'Media upload failed');
  const raw = json?.post || json?.data || json;
  const withCrop = { ...raw, crop: raw?.crop || crop || '1:1', filter: raw?.filter || filter || 'Normal' };
  return normalizeVideo(withCrop);
}
// ✅ FIX - Like ek hi route - Home aur VideoDetail dono ka count same hoga
export async function likePost(postId, username, willLike, deviceId) {
  try {
    let dev = deviceId; if (!dev) dev = await getDeviceId();
    const clean = cleanHandle(username);
    const res = await fetch(apiUrl(`/posts/${encodeURIComponent(postId)}/like`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: clean, from: clean, user: clean, willLike: willLike !== undefined ? !!willLike : true, deviceId: dev || '', device_id: dev || '' }) });
    const j = await res.json().catch(() => ({}));
    if (j?.success === false) return { ...j, success: false, likes: undefined, liked: !!willLike };
    const likes = Number(j?.likes ?? j?.likeCount ?? j?.post?.likes ?? j?.post?.likeCount ?? j?.count);
    return { ...j, success: j?.success ?? true, likes: isNaN(likes) ? undefined : likes, likeCount: isNaN(likes) ? undefined : likes, likesCount: isNaN(likes) ? undefined : likes, liked: j?.liked ?? j?.isLiked ?? willLike ?? true };
  } catch { return { success: false, likes: undefined, liked: !!willLike }; }
}
// ✅ NAYA - View ka ek hi function - Home / VideoDetail / Shorts teeno yahi use karengi
export async function viewPost(postId, username, deviceId) {
  try {
    if (!postId) return { success: false, views: 0 };
    let dev = deviceId; if (!dev) dev = await getDeviceId();
    const clean = cleanHandle(username);
    const res = await fetch(apiUrl(`/posts/${encodeURIComponent(postId)}/view`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: clean, user: clean, from: clean, deviceId: dev || '', device_id: dev || '' }) });
    const j = await res.json().catch(() => ({}));
    const raw = j?.post || j?.video || j?.data || j;
    const views = Number(raw?.views ?? raw?.viewCount ?? raw?.viewsCount ?? raw?.totalViews ?? j?.views ?? 0);
    return { ...j, success: j?.success ?? true, views: isNaN(views) ? 0 : views, viewCount: isNaN(views) ? 0 : views };
  } catch { return { success: false, views: 0 }; }
}
export async function viewVideo(videoId, username, deviceId) { return viewPost(videoId, username, deviceId); }
export async function getPostById(postId) {
  try {
    if (!postId) return null;
    const r = await fetch(apiUrl(`/posts/${encodeURIComponent(postId)}`));
    const j = await r.json().catch(() => ({}));
    const raw = j?.post || j?.video || j?.data || j;
    if (!raw || typeof raw !== 'object') return null;
    return normalizeVideo(raw);
  } catch { return null; }
}
export async function getAllUsers() {
  try { const res = await fetch(`${API_URL}/users`); const data = await res.json(); if (Array.isArray(data)) return data.map(normalizeUser).filter(Boolean); if (Array.isArray(data.users)) return data.users.map(normalizeUser).filter(Boolean); return []; } catch { return []; }
}
export async function getUser(handle, from) {
  try {
    const clean = cleanHandle(handle); if (!clean) return null;
    const fromClean = from ? cleanHandle(from) : '';
    const url = fromClean ? `${API_URL}/users/${encodeURIComponent(clean)}?from=${encodeURIComponent(fromClean)}` : `${API_URL}/users/${encodeURIComponent(clean)}`;
    const r = await fetch(url); const j = await r.json().catch(() => ({})); const raw = j.user || j.data || j || null;
    if (!raw || typeof raw !== 'object' || raw.success === false) return null;
    const norm = normalizeUser(raw); if (norm && norm.username) return norm; return null;
  } catch { return null; }
}
export async function updateProfile(handle, data) {
  try {
    const clean = cleanHandle(handle); if (!clean) return { success: false };
    const payload = { ...(data || {}) };
    if (payload.cover) payload.cover = toRelative(payload.cover);
    if (payload.coverUrl) payload.coverUrl = toRelative(payload.coverUrl);
    if (payload.coverImage) payload.coverImage = toRelative(payload.coverImage);
    if (payload.photo) payload.photo = toRelative(payload.photo);
    if (payload.avatar) payload.avatar = toRelative(payload.avatar);
    if (payload.avatarUrl) payload.avatarUrl = toRelative(payload.avatarUrl);
    const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/update`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const j = await r.json().catch(() => ({})); if (j.user) j.user = normalizeUser(j.user); return j;
  } catch { return { success: false }; }
}
export async function updateUser(handle, data) { return updateProfile(handle, data); }
export async function saveInterests(handle, interests) {
  try {
    const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' };
    const list = Array.isArray(interests) ? interests : [];
    if (list.length === 0) return { success: false, message: 'Kam se kam 1 interest select karo' };
    if (list.length > 8) return { success: false, message: 'Max 8 interests' };
    const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/update`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ interests: list }) });
    const j = await r.json().catch(() => ({})); if (j.user) j.user = normalizeUser(j.user); return j;
  } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getInterests(handle) {
  try { const user = await getUser(handle); if (!user) return []; return Array.isArray(user.interests) ? user.interests : []; } catch { return []; }
}
export async function changePassword(handle, currentPassword, newPassword) {
  try {
    const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' };
    if (!currentPassword || !newPassword) return { success: false, message: 'Teeno box bharo bhai!' };
    if (String(newPassword).length < 6) return { success: false, message: 'Naya password kam se kam 6 letter ka hona chahiye.' };
    const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/change-password`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword, newPassword }) });
    const j = await r.json().catch(() => ({})); return j;
  } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function deactivateAccount(handle, reason, duration) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/deactivate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: reason || '', duration: duration || '30 din ke liye' }) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function reactivateAccount(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/reactivate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function deleteAccount(handle, reason) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/delete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: reason || '' }) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function downloadMyData(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/export`); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getPrivacy(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/privacy`); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function savePrivacy(handle, privacy) {
  try {
    const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' };
    const payload = { ...(privacy || {}) };
    if (payload.hiddenWords !== undefined && Array.isArray(payload.hiddenWords)) payload.hiddenWords = [...new Set(payload.hiddenWords.map(w => String(w || '').trim().toLowerCase()).filter(Boolean))];
    if (payload.whoCanMessage !== undefined) payload.messagePermission = String(payload.whoCanMessage);
    const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/privacy`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); const j = await r.json().catch(() => ({})); return j;
  } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getSecurity(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/security`); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function saveSecurity(handle, data) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/security`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getSessions(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return []; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/sessions`); const j = await r.json().catch(() => ({})); return j.sessions || (Array.isArray(j) ? j : []); } catch { return []; }
}
export async function logoutSession(handle, sessionId) {
  try { const clean = cleanHandle(handle); if (!clean || !sessionId) return { success: false, message: 'Session chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function logoutAllSessions(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/sessions/logout-all`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getNotificationSettings(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/notification-settings`); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function saveNotificationSettings(handle, data) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/notification-settings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getChatSettings(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/chat-settings`); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function saveChatSettings(handle, data) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/chat-settings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getAppearanceSettings(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/appearance`); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function saveAppearanceSettings(handle, data) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/appearance`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getContentPrefs(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/content-prefs`); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function saveContentPrefs(handle, data) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/content-prefs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getDataStorage(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/data-storage`); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function saveDataStorage(handle, data) {
  try { const clean = cleanHandle(handle); if (!clean) return { success: false, message: 'Username chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/data-storage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getSavedPosts(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return []; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/saved`); const j = await r.json().catch(() => ({})); if (Array.isArray(j)) return j.map(normalizeVideo); if (Array.isArray(j.saved)) return j.saved.map(normalizeVideo); if (Array.isArray(j.posts)) return j.posts.map(normalizeVideo); return []; } catch { return []; }
}
export async function toggleSavePost(postId, handle, willSave) {
  try { const clean = cleanHandle(handle); if (!clean || !postId) return { success: false, message: 'postId chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/saved`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId: String(postId), willSave: willSave !== undefined ? !!willSave : true }) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getArchivedPosts(handle) {
  try { const clean = cleanHandle(handle); if (!clean) return []; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/archived`); const j = await r.json().catch(() => ({})); if (Array.isArray(j)) return j.map(normalizeVideo); if (Array.isArray(j.archived)) return j.archived.map(normalizeVideo); if (Array.isArray(j.posts)) return j.posts.map(normalizeVideo); return []; } catch { return []; }
}
export async function toggleArchivePost(postId, handle, willArchive) {
  try { const clean = cleanHandle(handle); if (!clean || !postId) return { success: false, message: 'postId chahiye' }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(clean)}/archived`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId: String(postId), willArchive: willArchive !== undefined ? !!willArchive : true }) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function deletePost(postId, handle) {
  try { if (!postId) return { success: false, message: 'postId chahiye' }; const r = await fetch(`${API_URL}/posts/${encodeURIComponent(postId)}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: cleanHandle(handle) }) }); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function uploadCover(handle, coverUri) {
  try {
    const clean = cleanHandle(handle); if (!clean || !coverUri) return { success: false };
    if (String(coverUri).startsWith('http')) return updateProfile(clean, { cover: coverUri });
    const form = new FormData(); const name = String(coverUri).split('/').pop() || 'cover.jpg'; const ext = (name.split('.').pop() || 'jpg').toLowerCase(); const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'; form.append('cover', { uri: coverUri, name, type });
    const { ok, json } = await postFormDataXHR(`${API_URL}/users/${encodeURIComponent(clean)}/cover`, form);
    if (!ok || json?.success === false) throw new Error(json?.message || 'Cover upload failed');
    if (json.user) json.user = normalizeUser(json.user); if (json.cover) json.cover = fixUrl(json.cover); return json;
  } catch { return { success: false }; }
}
export async function uploadAvatar(handle, avatarUri) {
  try {
    const clean = cleanHandle(handle); if (!clean || !avatarUri) return { success: false };
    if (String(avatarUri).startsWith('http')) return updateProfile(clean, { photo: avatarUri, avatar: avatarUri });
    const form = new FormData(); const name = String(avatarUri).split('/').pop() || 'avatar.jpg'; const ext = (name.split('.').pop() || 'jpg').toLowerCase(); const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'; form.append('avatar', { uri: avatarUri, name, type });
    const { ok, json } = await postFormDataXHR(`${API_URL}/users/${encodeURIComponent(clean)}/avatar`, form);
    if (!ok || json?.success === false) throw new Error(json?.message || 'Avatar upload failed');
    if (json.user) json.user = normalizeUser(json.user); if (json.photo) json.photo = fixUrl(json.photo); if (json.avatar) json.avatar = fixUrl(json.avatar); return json;
  } catch { return { success: false }; }
}
export async function searchUsers(q) {
  try { const res = await fetch(`${API_URL}/search?q=${encodeURIComponent(q)}`); const data = await res.json(); if (Array.isArray(data)) return data.map(normalizeUser).filter(Boolean); if (Array.isArray(data.users)) return data.users.map(normalizeUser).filter(Boolean); return []; } catch { return []; }
}
export async function getNotifications(username) {
  try { const r = await fetch(`${API_URL}/notifications/${encodeURIComponent(cleanHandle(username))}`); const j = await r.json(); return Array.isArray(j) ? j : (j?.notifications || []); } catch { return []; }
}
export async function sendNotification(data) {
  try { const r = await fetch(`${API_URL}/notifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; }
}
export async function markNotificationsRead(username) {
  try { await fetch(`${API_URL}/notifications/read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: cleanHandle(username) }) }); } catch {}
}
export async function getFollowing(handle, from) {
  try { const clean = cleanHandle(handle); if (!clean) return []; const fromClean = from ? cleanHandle(from) : ''; const url = fromClean ? `${API_URL}/users/${encodeURIComponent(clean)}/following?from=${encodeURIComponent(fromClean)}` : `${API_URL}/users/${encodeURIComponent(clean)}/following`; const r = await fetch(url); const j = await r.json().catch(() => ({})); if (j?.success === false) return []; return normalizeFollowList(j, 'following'); } catch { return []; }
}
export async function getFollowers(handle, from) {
  try { const clean = cleanHandle(handle); if (!clean) return []; const fromClean = from ? cleanHandle(from) : ''; const url = fromClean ? `${API_URL}/users/${encodeURIComponent(clean)}/followers?from=${encodeURIComponent(fromClean)}` : `${API_URL}/users/${encodeURIComponent(clean)}/followers`; const r = await fetch(url); const j = await r.json().catch(() => ({})); if (j?.success === false) return []; return normalizeFollowList(j, 'followers'); } catch { return []; }
}
export async function checkFollow(toHandle, from) {
  try { const to = cleanHandle(toHandle); const fromClean = cleanHandle(from); if (!to || !fromClean) return { success: false, isFollowing: false }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(to)}/is-following?from=${encodeURIComponent(fromClean)}`); const j = await r.json().catch(() => ({})); return { ...j, isFollowing: j?.isFollowing ?? j?.following ?? false }; } catch { return { success: false, isFollowing: false }; }
}
export async function followUser(toHandle, from, willFollow) {
  try {
    const to = cleanHandle(toHandle); const fromClean = cleanHandle(from);
    if (!to || !fromClean) return { success: false, following: false, isFollowing: false, message: 'Username chahiye' };
    if (to === fromClean) return { success: false, following: false, isFollowing: false, message: 'Khud ko follow nahi kar sakte' };
    const want = willFollow !== undefined ? !!willFollow : true;
    const r = await fetch(`${API_URL}/users/${encodeURIComponent(to)}/follow`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: fromClean, to, willFollow: want }) });
    const j = await r.json().catch(() => ({}));
    if (j?.success === false) return { ...j, success: false, following: !want, isFollowing: !want, followers: undefined, followersCount: undefined, followingCount: undefined };
    const followers = Array.isArray(j.followers) ? j.followers.length : (j?.followers !== undefined && j?.followers !== null ? Number(j.followers) : (j?.followersCount !== undefined && j?.followersCount !== null ? Number(j.followersCount) : undefined));
    return { ...j, success: j?.success ?? true, following: j?.following ?? j?.isFollowing ?? want, isFollowing: j?.following ?? j?.isFollowing ?? want, followers, followersCount: followers, followingCount: j?.followingCount !== undefined && j?.followingCount !== null ? Number(j.followingCount) : undefined };
  } catch { return { success: false, following: !(willFollow !== undefined ? !!willFollow : true), isFollowing: !(willFollow !== undefined ? !!willFollow : true), followers: undefined, followersCount: undefined, followingCount: undefined, message: 'Backend nahi chal raha' }; }
}
export async function unfollowUser(toHandle, from) {
  try { const to = cleanHandle(toHandle); const fromClean = cleanHandle(from); if (!to || !fromClean) return { success: false, following: false, isFollowing: false }; const r = await fetch(`${API_URL}/users/${encodeURIComponent(cleanHandle(to))}/unfollow`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: fromClean, to, willFollow: false, action: 'unfollow' }) }); const j = await r.json().catch(() => ({})); if (j?.success === false) return { ...j, success: false, following: false, isFollowing: false }; const followers = Array.isArray(j.followers) ? j.followers.length : (j?.followers !== undefined && j?.followers !== null ? Number(j.followers) : (j?.followersCount !== undefined && j?.followersCount !== null ? Number(j.followersCount) : undefined)); return { ...j, success: true, following: false, isFollowing: false, followers, followersCount: followers, followingCount: j?.followingCount !== undefined ? Number(j.followingCount) : undefined }; } catch { return { success: false, following: false, isFollowing: false }; }
}
export async function shareVideo(postId, from, to, data = {}) {
  try { const r = await fetch(apiUrl(`/videos/${encodeURIComponent(postId)}/share`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: cleanHandle(from), to: cleanHandle(to), ...data }) }); return await r.json(); } catch { return { success: false }; }
}
export async function getShares(postId) {
  try { const r = await fetch(apiUrl(`/videos/${encodeURIComponent(postId)}/shares`)); const j = await r.json(); return j.shares || j.sent || (Array.isArray(j) ? j : []); } catch { return []; }
}
export async function sendChat(data) {
  try {
    const d = data || {};
    const payload = { ...d, from: cleanHandle(d.from || d.fromUsername || ''), fromUsername: cleanHandle(d.from || d.fromUsername || ''), to: cleanHandle(d.to || d.toUsername || ''), toUsername: cleanHandle(d.to || d.toUsername || ''), text: d.text || d.message || '', message: d.message || d.text || '', type: d.type || 'text', image: d.image || d.media || d.video || '', video: d.video || '', media: d.media || d.image || d.video || '', sharedVideo: d.sharedVideo || null, fileName: d.fileName || d.name || '', fileUrl: d.fileUrl || '', fileSize: d.fileSize || d.size || '', duration: d.duration || '', createdAt: d.createdAt || Date.now(), encrypted: d.encrypted || false };
    const r = await fetch(apiUrl('/chats/send'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    return await r.json();
  } catch { return { success: false }; }
}
export async function getChats(handle) {
  try { const r = await fetch(apiUrl(`/chats/${encodeURIComponent(cleanHandle(handle))}`)); const j = await r.json(); return j.chats || (Array.isArray(j) ? j : []); } catch { return []; }
}
export async function getChatMedia(from, to) {
  try {
    const f = cleanHandle(from); const t = cleanHandle(to);
    if (!f || !t) return { media: [], links: [], docs: [] };
    const r = await fetch(apiUrl(`/chats/media?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}`));
    const j = await r.json().catch(() => ({}));
    return { media: j.media || [], links: j.links || [], docs: j.docs || [] };
  } catch { return { media: [], links: [], docs: [] }; }
}
export async function deleteChatMedia({ from, to, messageIds, mode = 'me' }) {
  try {
    const r = await fetch(apiUrl('/chats/media/delete'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: cleanHandle(from), to: cleanHandle(to), messageIds: (messageIds || []).map(String), mode }) });
    return await r.json().catch(() => ({ success: true }));
  } catch { return { success: false }; }
}
export async function getComments(postId) {
  try { const r = await fetch(`${API_URL}/posts/${encodeURIComponent(postId)}/comments`); const j = await r.json(); const list = j.comments || (Array.isArray(j) ? j : []); if (list && list.length > 0) return list; try { const r2 = await fetch(`${API_URL}/videos/${encodeURIComponent(postId)}/comments`); const j2 = await r2.json(); return j2.comments || (Array.isArray(j2) ? j2 : list); } catch { return list; } } catch { try { const r2 = await fetch(`${API_URL}/videos/${encodeURIComponent(postId)}/comments`); const j2 = await r2.json(); return j2.comments || (Array.isArray(j2) ? j2 : []); } catch { return []; } }
}
export async function getVideoComments(videoId) {
  try { const r = await fetch(`${API_URL}/videos/${encodeURIComponent(videoId)}/comments`); const j = await r.json(); return j.comments || (Array.isArray(j) ? j : []); } catch { return []; }
}
export async function addComment(postId, data) {
  try { const r = await fetch(`${API_URL}/posts/${encodeURIComponent(postId)}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); const j = await r.json(); if (j && j.success !== false) return j; const r2 = await fetch(`${API_URL}/videos/${encodeURIComponent(postId)}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); return await r2.json(); } catch { try { const r2 = await fetch(`${API_URL}/videos/${encodeURIComponent(postId)}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); return await r2.json(); } catch { return { success: false }; } }
}
export async function addVideoComment(videoId, data) {
  try { const r = await fetch(`${API_URL}/videos/${encodeURIComponent(videoId)}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; }
}
export async function likeComment(commentId, username, willLike, deviceId) {
  try { let dev = deviceId; if (!dev) dev = await getDeviceId(); const r = await fetch(`${API_URL}/comments/${encodeURIComponent(commentId)}/like`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: cleanHandle(username), willLike: willLike !== undefined ? !!willLike : undefined, deviceId: dev || '' }) }); return await r.json(); } catch { return { success: false }; }
}
export async function likeVideoComment(videoId, commentId, username, willLike, deviceId) {
  try { let dev = deviceId; if (!dev) dev = await getDeviceId(); const r = await fetch(`${API_URL}/videos/${encodeURIComponent(videoId)}/comments/${encodeURIComponent(commentId)}/like`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: cleanHandle(username), willLike: willLike !== undefined ? !!willLike : true, deviceId: dev || '' }) }); return await r.json(); } catch { return { success: false }; }
}
export async function deleteComment(commentId) {
  try { const r = await fetch(`${API_URL}/comments/${encodeURIComponent(commentId)}`, { method: 'DELETE' }); return await r.json(); } catch { return { success: false }; }
}
export async function getCommentCount(postId) {
  try { const r = await fetch(`${API_URL}/posts/${encodeURIComponent(postId)}/comment-count`); const j = await r.json(); if (j.count) return j.count; const r2 = await fetch(`${API_URL}/videos/${encodeURIComponent(postId)}/comments`); const j2 = await r2.json(); const list = j2.comments || (Array.isArray(j2) ? j2 : []); return list.length; } catch { return 0; }
}
export async function sendReport(data) {
  try { const r = await fetch(`${API_URL}/reports`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; }
}
export async function reportPost(postId, data) {
  try { const r = await fetch(`${API_URL}/posts/${encodeURIComponent(postId)}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; }
}
export async function reportVideo(videoId, data) {
  try { const r = await fetch(`${API_URL}/videos/${encodeURIComponent(videoId)}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); return await r.json(); } catch { return { success: false }; }
}
export async function blockUser(userId, from) {
  try { const r = await fetch(`${API_URL}/users/${encodeURIComponent(cleanHandle(userId))}/block`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: cleanHandle(from), blockedBy: cleanHandle(from) }) }); return await r.json(); } catch { return { success: false }; }
}
export async function unblockUser(userId, from) {
  try { const r = await fetch(`${API_URL}/users/${encodeURIComponent(cleanHandle(userId))}/unblock`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: cleanHandle(from) }) }); return await r.json(); } catch { return { success: false }; }
}
export async function getBlocked(handle) {
  try { const r = await fetch(`${API_URL}/users/${encodeURIComponent(cleanHandle(handle))}/blocked`); const j = await r.json(); return j.blocked || (Array.isArray(j) ? j : []); } catch { return []; }
}
export async function getShorts() {
  return safe(async () => { const r = await fetch(`${API_URL}/videos?type=short`); const j = await r.json(); const list = j.videos || j || []; return (Array.isArray(list) ? list : []).map((v) => normalizeVideo({ ...v, type: 'short', postTo: 'Shorts' })); }, []);
}
export async function getLongVideos() {
  return safe(async () => { const r = await fetch(`${API_URL}/videos?type=long`); const j = await r.json(); const list = j.videos || j || []; return (Array.isArray(list) ? list : []).map(normalizeVideo); }, []);
}
export async function getVideos(type) {
  return safe(async () => { const url = type ? `${API_URL}/videos?type=${type}` : `${API_URL}/videos`; const r = await fetch(url); const j = await r.json(); const list = j.videos || j || []; return (Array.isArray(list) ? list : []).map(normalizeVideo); }, []);
}
export async function searchTagPeople(q, page = 0, exclude = '') {
  try { const r = await fetch(apiUrl(`/users/tag-search?q=${encodeURIComponent(q || '')}&page=${page}&limit=20&exclude=${encodeURIComponent(cleanHandle(exclude))}`)); const j = await r.json(); return j.users || (Array.isArray(j) ? j : []); } catch { return []; }
}
export async function saveVideoTags(videoId, taggedPeople, from, postTitle) {
  try { const r = await fetch(apiUrl(`/videos/${encodeURIComponent(videoId)}/tags`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ taggedPeople, from: cleanHandle(from), postTitle }) }); return await r.json(); } catch { return { success: false }; }
}
export async function getVideoTags(videoId) {
  try { const r = await fetch(apiUrl(`/videos/${encodeURIComponent(videoId)}/tags`)); const j = await r.json(); return j.tags || j.taggedPeople || (Array.isArray(j) ? j : []); } catch { return []; }
}
export async function sendMention(videoId, from, mentions) {
  try { const r = await fetch(apiUrl('/mentions'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ videoId, from: cleanHandle(from), mentions }) }); return await r.json(); } catch { return { success: false }; }
}
export async function saveVideo(videoId, user, willSave) {
  return safe(async () => { const r = await fetch(`${API_URL}/videos/${encodeURIComponent(videoId)}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: cleanHandle(user), willSave: willSave !== undefined ? !!willSave : true }) }); return r.json(); }, { success: false });
}
export async function createPostWithTags(post) {
  return safe(async () => { const r = await fetch(`${API_URL}/posts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(post) }); return r.json(); }, { success: false });
}
export async function uploadPostWithTags(post) {
  const res = await createPostWithTags(post); const postId = res?.post?.id || post?.id; if (postId && post?.taggedPeople?.length > 0) { try { await saveVideoTags(postId, post.taggedPeople, post.username || post.handle, post.caption || post.title); } catch {} } return res;
}
export async function uploadLongVideo({ videoUri, title, description, tags, duration, chapters, category, selectedCover, quality, visibility, audience, commentSetting, isMonetized, username, userId, name, fullName, photo }) {
  const finalDuration = Math.floor(Number(duration) || 0); const thumbUri = selectedCover || ''; const isLocalThumb = thumbUri && (thumbUri.startsWith('file://') || thumbUri.startsWith('content://') || thumbUri.startsWith('/')); const form = new FormData();
  form.append('video', { uri: videoUri, name: 'video.mp4', type: 'video/mp4' });
  if (isLocalThumb) form.append('thumbnail', { uri: thumbUri, name: 'thumbnail.jpg', type: 'image/jpeg' });
  if (!isLocalThumb && thumbUri) form.append('thumbnailUrl', thumbUri);
  form.append('title', title || 'My Long Video'); form.append('description', description || ''); form.append('tags', tags || ''); form.append('duration', String(finalDuration)); form.append('durationSec', String(finalDuration)); form.append('totalDuration', String(finalDuration)); form.append('chapters', JSON.stringify(chapters || [])); form.append('category', category || 'Entertainment'); form.append('quality', quality || '1080p'); form.append('visibility', visibility || 'public'); form.append('audience', audience || 'everyone'); form.append('commentSetting', commentSetting || 'all'); form.append('isMonetized', String(isMonetized ? 1 : 0)); form.append('type', 'long'); form.append('postTo', 'Long');
  const finalUsername = cleanUser(username) || ''; const finalName = String(name || fullName || '').trim() || finalUsername || '';
  form.append('username', finalUsername); form.append('userId', userId || ''); form.append('name', finalName); form.append('fullName', fullName || finalName); form.append('displayName', finalName); form.append('authorName', finalName); form.append('ownerName', finalName);
  if (photo) form.append('photo', photo); if (photo) form.append('avatar', photo);
  const { ok, json } = await postFormDataXHR(apiUrl('/posts/long'), form);
  if (!ok || json?.success === false) throw new Error(json?.message || 'Upload failed');
  const raw = json?.post || json?.video || json?.data || json;
  const merged = { ...raw, username: cleanUser(raw?.username) || finalUsername, name: String(raw?.name || raw?.fullName || '').trim() || finalName, fullName: String(raw?.fullName || raw?.name || '').trim() || finalName, thumbnail: raw?.thumbnail || raw?.thumbnailUrl || raw?.cover || thumbUri, thumbnailUrl: raw?.thumbnailUrl || raw?.thumbnail || raw?.cover || thumbUri };
  const normalized = normalizeVideo({ ...merged, duration: finalDuration, durationSec: finalDuration, totalDuration: finalDuration });
  return normalized;
}
export const NexoApi = {
  login: loginUser, signup: signupUser, loginUser, signupUser, getPosts, getUserPosts, getUser, getUserByUsername: getUser, createPost, createMediaPost, likePost, viewPost, viewVideo, getPostById, getDeviceId,
  getAllUsers, getUsers: getAllUsers, searchUsers, getNotifications, sendNotification, markNotificationsRead,
  getFollowing, getFollowers, checkFollow, followUser, unfollowUser, shareVideo, getShares, sendChat, getChats, getChatMedia, deleteChatMedia, getComments, getVideoComments,
  addComment, addVideoComment, likeComment, likeVideoComment, deleteComment, getCommentCount, sendReport,
  report: sendReport, reportPost, reportVideo, blockUser, unblockUser, getBlocked, getShorts, getLongVideos, getVideos,
  saveVideo, searchTagPeople, saveVideoTags, getVideoTags, sendMention, uploadLongVideo, createPostWithTags, uploadPostWithTags,
  updateProfile, updateUser, uploadCover, uploadAvatar, saveInterests, getInterests,
  changePassword, deactivateAccount, reactivateAccount, deleteAccount, downloadMyData,
  getPrivacy, savePrivacy,
  getSecurity, saveSecurity, getSessions, logoutSession, logoutAllSessions,
  getNotificationSettings, saveNotificationSettings,
  getChatSettings, saveChatSettings,
  getAppearanceSettings, saveAppearanceSettings,
  getContentPrefs, saveContentPrefs,
  getDataStorage, saveDataStorage,
  getSavedPosts, toggleSavePost,
  getArchivedPosts, toggleArchivePost, deletePost,
  submitRating, getRatings, getAppStats, getAppVersion, getAdsConfig, getReports,
  getChatMenuSettings, updateChatMute, updateChatFavourite, blockChatUser, clearChatMessages, getDisappearingSetting, saveDisappearingSetting,
  startCall, getCallStatus, acceptCall, endCallApi, getIncomingCall,
  get: async (path) => safe(async () => { const r = await fetch(API_URL + path); return r.json(); }, null),
  post: async (path, body) => safe(async () => { const r = await fetch(API_URL + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }); return r.json(); }, { success: false }),
  getVideo: async (id) => safe(async () => { const r = await fetch(`${API_URL}/videos/${encodeURIComponent(id)}`); const j = await r.json(); return normalizeVideo(j.video || j || null); }, null),
  likeVideo: async (id, from, to, postTitle, willLike, deviceId) => safe(async () => { let dev = deviceId; if (!dev) dev = await getDeviceId(); const r = await fetch(apiUrl(`/posts/${encodeURIComponent(id)}/like`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: cleanHandle(from), to: cleanHandle(to), postTitle, willLike: willLike !== undefined ? !!willLike : true, deviceId: dev || '', username: cleanHandle(from) }) }); const j = await r.json(); const likes = Number(j?.likes ?? j?.likeCount ?? j?.post?.likes ?? 0); return { ...j, likes, likeCount: likes }; }, { success: false }),
};
export const createArticlePost = async (data) => {
  const form = new FormData();
  form.append('title', data.title); form.append('subtitle', data.subtitle || ''); form.append('content', data.content || ''); form.append('category', data.category || 'Technology'); form.append('username', cleanUser(data.username) || ''); form.append('name', data.name || data.username || ''); form.append('displayName', data.name || ''); form.append('ownerName', data.name || data.username || ''); form.append('sizeMB', String(data.sizeMB || 0));
  if (data.cover && typeof data.cover === 'string' && !data.cover.startsWith('http')) { const name = data.cover.split('/').pop() || 'cover.jpg'; const ext = (name.split('.').pop() || 'jpg').toLowerCase(); const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'; form.append('cover', { uri: data.cover, name, type }); } else if (data.cover) { form.append('coverUrl', data.cover); }
  const { ok, json } = await postFormDataXHR(apiUrl('/posts/article'), form);
  if (!ok || !json.success) throw new Error(json.message || 'Article upload failed');
  const raw = json.post || json.data; return normalizeVideo(raw);
};
export const removeFollower = async (myUsername, followerUsername) => {
  try {
    const cleanMe = cleanHandle(myUsername); const cleanFollower = cleanHandle(followerUsername);
    if (!cleanMe || !cleanFollower) return { success: false, message: 'Username chahiye' };
    const r = await fetch(`${API_URL}/users/${encodeURIComponent(cleanMe)}/remove-follower`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ follower: cleanFollower, username: cleanFollower }) });
    const j = await r.json().catch(() => ({})); return j;
  } catch { return { success: false, message: 'Backend nahi chal raha' }; }
};
export async function submitRating(rating, username) {
  try {
    const r = await fetch(apiUrl('/ratings'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rating: Number(rating) || 0, stars: Number(rating) || 0, username: cleanHandle(username), from: cleanHandle(username) }) });
    const j = await r.json().catch(() => ({})); return j;
  } catch { return { success: false, message: 'Backend nahi chal raha' }; }
}
export async function getRatings() {
  try { const r = await fetch(apiUrl('/ratings')); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, ratings: [], count: 0, avg: 'New' }; }
}
export async function getAppStats() {
  try { const r = await fetch(apiUrl('/app/stats')); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, stats: { users: 0, rating: null, countries: 1 } }; }
}
export async function getAppVersion() {
  try { const r = await fetch(apiUrl('/app/version')); const j = await r.json().catch(() => ({})); return j; } catch { return { success: false, version: '1.0.0' }; }
}
export async function getAdsConfig() {
  try { const r = await fetch(apiUrl('/ads/config')); const j = await r.json().catch(() => ({})); return j; } catch { return { success: true, adsEnabled: false, showAds: false }; }
}
export async function getReports() {
  try { const r = await fetch(apiUrl('/reports')); const j = await r.json().catch(() => ({})); return j.reports || (Array.isArray(j) ? j : []); } catch { return []; }
}
export async function getChatMenuSettings(chatId) {
  try { if (!chatId) return { muted: false, fav: false, disappearing: 'Off', mediaCount: 0 }; const r = await fetch(apiUrl(`/chat/${encodeURIComponent(chatId)}/settings`)); return await r.json().catch(() => ({})); } catch { return { muted: false, fav: false, disappearing: 'Off', mediaCount: 0 }; }
}
export async function updateChatMute(chatId, muted) {
  try { const r = await fetch(apiUrl(`/chat/${encodeURIComponent(chatId)}/mute`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ muted: !!muted }) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; }
}
export async function updateChatFavourite(chatId, fav) {
  try { const r = await fetch(apiUrl(`/chat/${encodeURIComponent(chatId)}/favourite`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fav: !!fav }) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; }
}
export async function blockChatUser(chatId) {
  try { const r = await fetch(apiUrl(`/chat/${encodeURIComponent(chatId)}/block`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; }
}
export async function clearChatMessages(chatId) {
  try { const r = await fetch(apiUrl(`/chat/${encodeURIComponent(chatId)}/clear`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; }
}
export async function getDisappearingSetting(chatId) {
  try { const r = await fetch(apiUrl(`/chat/${encodeURIComponent(chatId)}/disappearing`)); return await r.json().catch(() => ({})); } catch { return { disappearing: 'Off' }; }
}
export async function saveDisappearingSetting(chatId, disappearing) {
  try { const r = await fetch(apiUrl(`/chat/${encodeURIComponent(chatId)}/disappearing`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ disappearing }) }); return await r.json().catch(() => ({ success: true })); } catch { return { success: false }; }
}

export default NexoApi;