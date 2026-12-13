// FILE: NotificationStore.js - FINAL - Sab Share -> Send kar diya, Demo ID ki zarurat nahi
import AsyncStorage from '@react-native-async-storage/async-storage';

// ============ PART 1: SETTINGS - ON / OFF ============
let settings = {
  push: true,
  likes: true,
  comments: true,
  followers: true,
  mentions: true,
  messages: true,
  reposts: true,
  profileViews: true,
  liveEvents: true,
  shares: true,
  sends: true,
  saves: true,
  save: true,
  views: true,
  view: true,
  live: true,
  system: true,
  email: true,
  emailLikes: true,
  emailDigest: true,
  quietHours: false,
};
let settingsListeners = [];
let settingsLoaded = false;
const SETTINGS_KEY = 'nexo_noti_settings_v1';

export const getNotiSettings = () => ({ ...settings });
export const updateNoti = (patch) => {
  settings = { ...settings, ...patch };
  if (patch.sends !== undefined) settings.shares = patch.sends;
  if (patch.shares !== undefined) settings.sends = patch.shares;
  settingsListeners.forEach(cb => { try { cb({ ...settings }); } catch (e) {} });
  try { AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
};
export const loadNotiSettings = async () => {
  if (settingsLoaded) return { ...settings };
  settingsLoaded = true;
  try {
    const s = await AsyncStorage.getItem(SETTINGS_KEY);
    if (s) {
      const parsed = JSON.parse(s);
      settings = { ...settings, ...parsed };
      if (parsed.shares === undefined) settings.shares = true;
      if (parsed.sends === undefined) settings.sends = settings.shares;
      if (parsed.saves === undefined) settings.saves = true;
      if (parsed.save === undefined) settings.save = true;
      if (parsed.views === undefined) settings.views = true;
      if (parsed.view === undefined) settings.view = true;
      if (parsed.live === undefined) settings.live = true;
      if (parsed.system === undefined) settings.system = true;
    }
  } catch (e) {}
  settingsListeners.forEach(cb => { try { cb({ ...settings }); } catch (e) {} });
  return { ...settings };
};
export const resetNotiSettings = () => {
  settings = { push: true, likes: true, comments: true, followers: true, mentions: true, messages: true, reposts: true, profileViews: true, liveEvents: true, shares: true, sends: true, saves: true, save: true, views: true, view: true, live: true, system: true, email: true, emailLikes: true, emailDigest: true, quietHours: false };
  settingsListeners.forEach(cb => { try { cb({ ...settings }); } catch (e) {} });
  try { AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  return { ...settings };
};
export const subscribeNoti = (cb) => {
  settingsListeners.push(cb);
  try { cb({ ...settings }); } catch (e) {}
  if (!settingsLoaded) loadNotiSettings().catch(() => {});
  return () => { settingsListeners = settingsListeners.filter(l => l !== cb); };
};

const SETTINGS_MAP = {
  follow: 'followers',
  comment: 'comments',
  like: 'likes',
  mention: 'mentions',
  message: 'messages',
  share: 'sends',
  sent: 'sends',
  send: 'sends',
  save: 'saves',
  view: 'views',
  live: 'liveEvents',
  system: 'system',
  repost: 'reposts',
};
export const shouldShow = (type) => {
  if (!settings.push) return false;
  if (settings.quietHours) { const h = new Date().getHours(); if (h >= 22 || h < 7) return false; }
  const key = SETTINGS_MAP[type] || type;
  if (settings[key] === undefined) return true;
  return settings[key] === true;
};
export const isNotiOn = shouldShow;

// ============ PART 2: NOTIFICATION LIST ============
let notifications = [];
let notiListeners = new Set();
let notiLoaded = false;
let notiPromise = null;
const NOTI_KEY = 'nexo_notifications_v1';
let currentUser = 'arjun.verma';

export const setCurrentUser = (username) => {
  currentUser = String(username || 'arjun.verma').replace('@','').toLowerCase();
  return currentUser;
};
export const getCurrentUser = () => currentUser;

const cleanPostType = (t) => {
  const s = String(t || '').toLowerCase();
  if (s === 'video' || s === 'reel' || s === 'short' || s === 'shorts') return 'video';
  if (s === 'photo' || s === 'image' || s === 'media' || s === 'post') return 'photo';
  return s || '';
};

const notifyList = () => {
  const snap = [...notifications];
  notiListeners.forEach(l => { try { l(snap); } catch(e) {} });
  AsyncStorage.setItem(NOTI_KEY, JSON.stringify(snap)).catch(()=>{});
};

export const loadNotifications = async () => {
  if (notiLoaded) return [...notifications];
  if (notiPromise) return notiPromise;
  notiPromise = (async () => {
    try {
      const s = await AsyncStorage.getItem(NOTI_KEY);
      if (s) {
        const p = JSON.parse(s);
        if (Array.isArray(p)) {
          notifications = p.map(n => ({ ...n, postId: n.postId || null, postTitle: n.postTitle || '', postType: cleanPostType(n.postType || '') }));
        }
      }
    } catch(e) {}
    notiLoaded = true;
    notifyList();
    return [...notifications];
  })();
  return notiPromise;
};

export const subscribeNotifications = (cb) => {
  notiListeners.add(cb);
  try { cb([...notifications]); } catch(e) {}
  if (!notiLoaded) loadNotifications().catch(()=>{});
  return () => { notiListeners.delete(cb); };
};
export const getNotifications = () => [...notifications];
export const getUnreadCount = () => notifications.filter(n => !n.read).length;

export const addNotification = async (data) => {
  if (!notiLoaded) { try { await loadNotifications(); } catch(e) {} }
  if (!shouldShow(data.type)) return null;
  const to = (data.toUser || data.toUsername || '').toString().replace('@','').toLowerCase();
  const from = (data.fromUser || currentUser).toString().replace('@','').toLowerCase();
  const t = String(data.type || '').toLowerCase();
  const isSendType = t === 'sent' || t === 'send' || t === 'share';
  if (to && from && to === from && !isSendType) return null;
  const item = {
    id: 'noti_' + Date.now() + '_' + Math.floor(Math.random()*1000),
    type: data.type || 'follow',
    name: data.name || 'User',
    username: data.username || '@user',
    avatar: data.avatar || null,
    color: data.color || '#7C3AED',
    text: data.text || 'started following you',
    time: 'Just now',
    createdAt: Date.now(),
    read: false,
    postId: data.postId || null,
    postTitle: data.postTitle || '',
    postType: cleanPostType(data.postType || ''),
    postLink: data.postLink || '',
    // ✅ FIX - Ye fields pehle save hi nahi ho rahe the, isliye click pe kuch nahi khulta tha
    postVideo: data.postVideo || '',
    postImage: data.postImage || data.postCover || '',
    postCover: data.postCover || data.postImage || '',
    commentText: data.commentText || '',
    messageText: data.messageText || data.message || '',
    messageType: data.messageType || 'text',
    chatName: data.chatName || data.toName || '',
    toName: data.toName || '',
    sentTo: data.sentTo || '',
    sentToName: data.sentToName || '',
    toUser: to || '',
    fromUser: from,
    isFollowBack: data.isFollowBack !== undefined ? !!data.isFollowBack : (data.type === 'follow'),
    isFollowing: false,
  };
  notifications = [item, ...notifications].slice(0, 100);
  notifyList();
  return item;
};

export const notifySent = async ({ toName, toUsername, fromName, fromUsername, postId, postTitle, postLink, messageText }) => {
  const fromU = (fromUsername || currentUser || '').toString().replace('@','').toLowerCase();
  const toU = (toUsername || '').toString().replace('@','').toLowerCase();
  if (!toU) return null;
  return addNotification({
    type: 'send',
    name: toName || toU,
    username: '@' + toU,
    color: '#7C3AED',
    text: `You sent "${String(postTitle || 'Post').slice(0, 25)}" to ${toName || toU}`,
    toUser: '@' + fromU,
    fromUser: '@' + fromU,
    sentTo: '@' + toU,
    sentToName: toName || toU,
    postId: postId || null,
    postTitle: postTitle || '',
    postLink: postLink || '',
    messageText: messageText || '',
    isFollowBack: false,
  });
};

export const notifyMessageReceived = async ({ fromName, fromUsername, toUsername, postId, postTitle, postLink, messageText }) => {
  const fromU = (fromUsername || currentUser || '').toString().replace('@','').toLowerCase();
  const toU = (toUsername || '').toString().replace('@','').toLowerCase();
  if (!toU || fromU === toU) return null;
  return addNotification({
    type: 'message',
    name: fromName || fromU,
    username: '@' + fromU,
    color: '#34C759',
    text: `sent you a message: "${String(messageText || postLink || '').slice(0, 32)}"`,
    toUser: '@' + toU,
    fromUser: '@' + fromU,
    postId: postId || null,
    postTitle: postTitle || '',
    postLink: postLink || '',
    messageText: messageText || '',
    isFollowBack: false,
  });
};

// ✅ FIX - ChatDetail.js me humne notifyMessage likha hai, isliye ye alias chahiye tha
// Iske bina Message ka Notification kabhi banta hi nahi tha
export const notifyMessage = async ({ fromName, fromUsername, toUsername, toName, messageText, message, messageType, messageImage, chatName, isGroup, from }) => {
  const fromU = (fromUsername || currentUser || '').toString().replace('@','').toLowerCase();
  const toU = (toUsername || toName || '').toString().replace('@','').toLowerCase();
  if (!toU || fromU === toU) return null;
  const msg = messageText || message || '';
  return addNotification({
    type: 'message',
    name: fromName || fromU,
    username: '@' + fromU,
    color: '#34C759',
    text: msg ? `${fromName || fromU}: "${String(msg).slice(0, 32)}"` : 'sent you a message',
    toUser: '@' + toU,
    fromUser: '@' + fromU,
    toName: toName || chatName || toU,
    chatName: chatName || toName || toU,
    messageText: msg,
    messageType: messageType || 'text',
    postImage: messageImage || '',
    isFollowBack: false,
  });
};

export const notifyFollow = async ({ fromName, fromUsername, toUsername, toName, color }) => {
  const fromU = (fromUsername || currentUser || '').toString().replace('@','').toLowerCase();
  const toU = (toUsername || toName || '').toString().replace('@','').toLowerCase();
  if (!toU || fromU === toU) return null;
  return addNotification({
    type: 'follow',
    name: fromName || fromU,
    username: '@' + fromU,
    color: color || '#7C3AED',
    text: 'started following you',
    toUser: '@' + toU,
    fromUser: '@' + fromU,
    toName: toName || toU,
    isFollowBack: true,
  });
};

// ✅ FIX - UserProfile / Shorts me humne notifyFollowed likha hai, isliye ye alias chahiye tha
export const notifyFollowed = async (data) => {
  return notifyFollow(data);
};

export const notifyComment = async ({ fromName, fromUsername, toUsername, text, postId, postTitle, postType, commentText, postVideo, postImage }) => {
  const fromU = (fromUsername || currentUser || '').toString().replace('@','').toLowerCase();
  const toU = (toUsername || '').toString().replace('@','').toLowerCase();
  if (!toU || fromU === toU) return null;
  const cText = commentText || text || '';
  return addNotification({
    type: 'comment',
    name: fromName || fromU,
    username: '@' + fromU,
    color: '#06B6D4',
    text: cText ? `commented: "${String(cText).slice(0, 32)}"` : 'commented on your post',
    toUser: '@' + toU,
    fromUser: '@' + fromU,
    postId: postId || null,
    postTitle: postTitle || '',
    postType: postType || '',
    postVideo: postVideo || '',
    postImage: postImage || '',
    commentText: cText,
    isFollowBack: false,
  });
};

// ✅ FIX - Shorts / PostComments me humne notifyCommented likha hai, isliye ye alias chahiye tha
export const notifyCommented = async (data) => {
  return notifyComment(data);
};

export const notifyReply = async ({ fromName, fromUsername, toUsername, text, postId, postTitle, postType }) => {
  const fromU = (fromUsername || currentUser || '').toString().replace('@','').toLowerCase();
  const toU = (toUsername || '').toString().replace('@','').toLowerCase();
  if (!toU || fromU === toU) return null;
  return addNotification({
    type: 'comment',
    name: fromName || fromU,
    username: '@' + fromU,
    color: '#06B6D4',
    text: text || 'replied to your comment',
    toUser: '@' + toU,
    fromUser: '@' + fromU,
    postId: postId || null,
    postTitle: postTitle || '',
    postType: postType || '',
    isFollowBack: false,
  });
};

export const notifyLike = async ({ fromName, fromUsername, toUsername, postId, postTitle, postType, postVideo, postImage }) => {
  const fromU = (fromUsername || currentUser || '').toString().replace('@','').toLowerCase();
  const toU = (toUsername || '').toString().replace('@','').toLowerCase();
  if (!toU || fromU === toU) return null;
  const isVideo = cleanPostType(postType) === 'video';
  return addNotification({
    type: 'like',
    name: fromName || fromU,
    username: '@' + fromU,
    color: '#FF3B30',
    text: isVideo ? 'liked your video' : 'liked your post',
    toUser: '@' + toU,
    fromUser: '@' + fromU,
    postId: postId || null,
    postTitle: postTitle || '',
    postType: postType || '',
    postVideo: postVideo || '',
    postImage: postImage || '',
    isFollowBack: false,
  });
};

// ✅ FIX - Sab pages me humne notifyLiked likha hai, isliye ye alias chahiye tha
export const notifyLiked = async (data) => {
  return notifyLike(data);
};

export const markOneRead = (id) => {
  notifications = notifications.map(n => n.id === id ? { ...n, read: true } : n);
  notifyList();
};
export const markAllRead = () => {
  notifications = notifications.map(n => ({ ...n, read: true }));
  notifyList();
};
export const clearNotifications = () => {
  notifications = [];
  notifyList();
};
