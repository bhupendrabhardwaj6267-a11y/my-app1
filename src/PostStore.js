// File: PostStore.js
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'nexo_posts_v1';
let myPosts = [];
let listeners = [];
let loaded = false;

function notify() {
  listeners.forEach(cb => { try { cb([...myPosts]); } catch (e) {} });
  try {
    const { setPostsCount } = require('./ProfileStore');
    if (typeof setPostsCount === 'function') setPostsCount(myPosts.length);
  } catch (e) {}
}

async function save() {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(myPosts.slice(0, 50))); } catch (e) {}
}

export async function loadMyPosts() {
  if (loaded) return [...myPosts];
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) myPosts = JSON.parse(raw) || [];
  } catch (e) {}
  loaded = true;
  return [...myPosts];
}
loadMyPosts().catch(() => {});

export const getMyPosts = () => [...myPosts];

export const addPost = async (post) => {
  if (!post) return;
  if (myPosts.some(p => p.id === post.id)) return;
  const fixed = {
    ...post,
    id: post.id || String(Date.now()),
    title: post.title || post.caption || 'New Post',
    desc: post.desc || post.caption || post.title || 'My new post',
    sub: post.sub || 'Photo • 1 pic',
    h: post.h || 170,
    likes: 0,
    liked: false,
    time: 'Now',
  };
  myPosts = [fixed, ...myPosts];
  await save();
  notify();
};

export const subscribePosts = (cb) => {
  listeners.push(cb);
  try { cb([...myPosts]); } catch (e) {}
  return () => { listeners = listeners.filter(l => l !== cb); };
};

export const clearMyPosts = async () => {
  myPosts = [];
  await save();
  notify();
};
