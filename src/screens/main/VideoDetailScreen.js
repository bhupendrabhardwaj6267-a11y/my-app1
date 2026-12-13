// VideoDetailScreen.js - FINAL - Views + Like + Comment + Send + Date FIX - Dusre user ko bhi 6 dikhega
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Image, Modal, Animated, Switch, Platform, StatusBar, useWindowDimensions, BackHandler, ActivityIndicator, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as NavigationBar from 'expo-navigation-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NexoApi, API_URL, getDeviceId } from '../../api';
import { getCommentCount, subscribeComments, setCommentCount } from '../../CommentsStore';
import { useAds, isVoxoCompany } from '../../context/AdsContext';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { getSentCount, getShareCount, subscribeSend } from '../../SendStore';
import { toggleFollowUser, isFollowingUser, subscribeFollowing, loadFollowingFromPhone, getFollowingCount } from '../../FollowingStore';
import { getProfile } from '../../ProfileStore';

const clean = (h) => String(h || '').trim().toLowerCase().replace(/^@/, '');
// ✅ FIX 1 - BASE_URL - API_URL me pehle se /api hai, dobara /api mat jodo
const BASE_URL = String(API_URL || '').replace(/\/api\/?$/, '');
const API = BASE_URL + '/api';
const fmt = (n) => {
  const v = Number(n || 0);
  if (isNaN(v) || v < 0) return '0';
  if (v < 1000) return String(v);
  if (v < 10000) return (v / 1000).toFixed(1).replace('.0', '') + 'K';
  if (v < 1000000) return Math.floor(v / 1000) + 'K';
  if (v < 1000000000) return (v / 1000000).toFixed(1).replace('.0', '') + 'M';
  return (v / 1000000000).toFixed(1).replace('.0', '') + 'B';
};
const fmtDur = (v) => { const n = Number(v); if (!n || isNaN(n) || n <= 0) return '0:00'; return `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`; };
const fixUrl = (u) => { if (!u || typeof u !== 'string') return null; if (u.startsWith('http') || u.startsWith('file') || u.startsWith('content') || u.startsWith('blob')) return u; if (u.includes('/uploads/')) return BASE_URL + u.slice(u.indexOf('/uploads/')); if (u.startsWith('/')) return BASE_URL + u; if (u.startsWith('uploads/')) return BASE_URL + '/' + u; return u; };
const viewsNum = (o) => { const v = Number(o?.views ?? o?.viewCount ?? o?.viewsCount ?? o?.totalViews ?? o?.plays ?? o?.playCount ?? o?.watchCount ?? o?.seen ?? 0); return (!isNaN(v) && v >= 0) ? v : 0; };
const getListViews = (item, viewsMap) => { const id = String(item?.id || item?._id || ''); const backend = viewsNum(item); const cached = Number(viewsMap?.[id] || 0); return Math.max(backend, cached); };
const isShort = (v) => { if (!v) return false; const t = String(v.type || '').toLowerCase(), p = String(v.postTo || '').toLowerCase(); if (t === 'long' || p === 'long') return false; const d = Number(v.duration ?? v.durationSec ?? 0); if (d > 61) return false; if (['short', 'shorts', 'reel', 'reels'].includes(t) || v.isShort || v.isShortVideo || ['shorts', 'feed & shorts', 'feed and shorts'].includes(p)) return true; if (!t && d > 0 && d <= 61) return true; return false; };
const isLong = (v) => { if (!v) return false; const t = String(v.type || '').toLowerCase(), p = String(v.postTo || '').toLowerCase(); if (t === 'long' || p === 'long') return true; if (isShort(v)) return false; return !!(v.video || v.videoUri || v.videoUrl); };
// ✅ FIX DATE - Number / String / Abhi sab handle karega
const timeAgo = (it) => {
  const raw = String(it?.time || it?.createdAtText || it?.uploadTime || '');
  if (/^\d+\s*(s|m|h|d|w|mo|y)/i.test(raw.trim())) return raw.trim();
  const cands = [it?.createdAt, it?.created_at, it?.postedAt, it?.uploadTime, it?.date, it?.timestamp];
  let d = null;
  for (const c of cands) {
    if (c === null || c === undefined || c === '') continue;
    if (typeof c === 'number') { const dd = new Date(c < 10000000000 ? c * 1000 : c); if (!isNaN(dd.getTime())) { d = dd; break; } continue; }
    if (typeof c === 'string') { const s = c.trim().toLowerCase(); if (s === 'abhi' || s === 'just now' || s === 'now') continue; const dd = new Date(c); if (!isNaN(dd.getTime())) { d = dd; break; } }
  }
  if (!d) return 'Abhi';
  const diff = Date.now() - d.getTime();
  if (diff < 0) return 'Abhi';
  const s = Math.floor(diff / 1000); if (s < 60) return 'Abhi';
  const m = Math.floor(s / 60); if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h`;
  const dy = Math.floor(h / 24); if (dy < 7) return `${dy}d`; if (dy < 30) return `${Math.floor(dy / 7)}w`;
  const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${mo[d.getMonth()]} ${d.getFullYear()}`;
};

let _lastAd = 0, _first = true, _pausedAt = 0;
const adDecide = (kind) => { const now = Date.now(); if (kind === 'start' && _first) { _first = false; _lastAd = now; return { show: true, duration: 30, skippable: true, type: 'pre' }; } if (kind === 'resume' && _pausedAt) { const p = (now - _pausedAt) / 1000; _pausedAt = 0; if (p >= 50) { _lastAd = now; return { show: true, duration: 15, skippable: false, type: 'pause' }; } return { show: false }; } if (now - _lastAd < 10 * 60 * 1000) return { show: false }; _lastAd = now; return { show: true, duration: 15, skippable: false, type: kind === 'mid' ? 'mid' : 'pre' }; };
function AdPlayer({ uri, active }) { const p = useVideoPlayer(uri ? { uri } : null, x => { x.loop = true; }); useEffect(() => { try { active ? p.play() : p.pause(); } catch {} }, [active, p]); return <VideoView player={p} style={{ width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} />; }

export default function VideoDetailScreen({ route, navigation }) {
  const { width: W, height: H } = useWindowDimensions();
  const { isDark, setIsDark, C: themeC } = useTheme();
  const C = { bg: themeC?.bg ?? (isDark ? '#050508' : '#FFF'), card: themeC?.card ?? (isDark ? '#121212' : '#F5F5F7'), border: themeC?.border ?? (isDark ? '#1F1F23' : '#E5E7EB'), text: themeC?.title ?? themeC?.text ?? (isDark ? '#FFF' : '#000'), sub: themeC?.sub ?? (isDark ? '#A1A1AA' : '#6B7280'), box: themeC?.cardUp ?? (isDark ? '#2A2A2A' : '#F0F0F0'), modal: themeC?.card ?? (isDark ? '#1E1E1E' : '#FFF'), modalBox: themeC?.cardUp ?? (isDark ? '#2A2A2A' : '#F5F5F7'), purple: themeC?.purple ?? '#A855F7', lightPurple: themeC?.lightPurple ?? (isDark ? '#2A1A3A' : '#F3E8FF') };
  const S = getStyles(C, isDark, W, H);
  const { feedAds, chargeForViews } = useAds();
  const [focused, setFocused] = useState(true);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  const post = route?.params?.post || route?.params || {};
  const postId = String(route?.params?.postId || post?.id || route?.params?.id || '2');
  const [backendPost, setBackendPost] = useState(null);
  const [upNext, setUpNext] = useState([]); const [shortsList, setShortsList] = useState([]); const [loading, setLoading] = useState(true);
  const [me, setMe] = useState({ name: 'User', handle: '@user' }); const meRef = useRef(me); meRef.current = me;
  const [viewsMap, setViewsMap] = useState({});
  const deviceIdRef = useRef('dev_unknown');

  useEffect(() => { (async () => {
    try { deviceIdRef.current = await getDeviceId(); } catch {}
    try { const p = getProfile?.(); if (p?.username || p?.name) { setMe({ name: p.name || p.fullName || 'User', handle: '@' + String(p.username || '').replace('@', '') }); return; } } catch {}
    try { for (const k of ['nexo_user', 'user', 'currentUser', 'nexo_profile']) { const v = await AsyncStorage.getItem(k); if (!v) continue; const u = JSON.parse(v); const uu = u?.user && typeof u.user === 'object' ? u.user : u; if (uu?.username || uu?.name) { setMe({ name: uu.fullName || uu.name || uu.username || 'User', handle: '@' + String(uu.username || uu.handle || '').replace('@', '') }); break; } } } catch {}
  })(); }, []);

  // ✅ FIX - ViewsMap - Backend se lega, ek-ek karke nahi, ek hi baar /api/posts se
  const refreshViewsMap = useCallback(async () => {
    try {
      const r = await fetch(`${API}/posts`).catch(() => null);
      if (!r?.ok) return;
      const j = await r.json().catch(() => ({}));
      const arr = j.posts || j.videos || j.data || (Array.isArray(j) ? j : []);
      const newMap = {};
      for (const it of arr) { const id = String(it.id || it._id || ''); const v = viewsNum(it); if (id && v > 0) { newMap[id] = v; try { await AsyncStorage.setItem(`nexo_views_cache_${id}`, String(v)); } catch {} } }
      if (Object.keys(newMap).length) setViewsMap(prev => {
        let changed = false; const next = { ...prev };
        for (const k in newMap) { if ((next[k] || 0) < newMap[k]) { next[k] = newMap[k]; changed = true; } }
        return changed ? next : prev;
      });
    } catch {}
  }, []);
  useFocusEffect(useCallback(() => { refreshViewsMap(); }, [refreshViewsMap]));

  useEffect(() => { (async () => {
    try {
      setLoading(true);
      let vRes = null;
      try { vRes = await fetch(`${API}/posts/${postId}`).catch(() => null); } catch {}
      let allRes = null;
      try { allRes = await fetch(`${API}/posts`).catch(() => null); } catch {}
      if (vRes?.ok) {
        const j = await vRes.json(); const raw = j.video || j.post || j.data || j;
        if (typeof raw === 'string') setBackendPost({ video: fixUrl(raw), id: postId, views: viewsNum(post) });
        else if (raw && typeof raw === 'object') {
          const d = Number(raw.duration ?? raw.durationSec ?? post?.duration ?? route?.params?.duration ?? 0) || 0;
          const thumb = fixUrl(raw.thumbnailUrl || raw.thumbnail || raw.selectedCover || raw.cover || raw.image || post?.thumbnail || null);
          const vid = fixUrl(raw.video || raw.videoUrl || raw.videoUri || post?.video || null);
          setBackendPost({ ...post, ...raw, video: vid, videoUri: vid, videoUrl: vid, duration: d, durationSec: d, thumbnail: thumb, thumbnailUrl: thumb, cover: thumb, views: Math.max(viewsNum(raw), viewsNum(post)), viewCount: Math.max(viewsNum(raw), viewsNum(post)) });
        }
      }
      if (allRes?.ok) {
        const j = await allRes.json(); const arr = j.posts || j.videos || j.data || (Array.isArray(j) ? j : []);
        const nextList = arr.filter(v => String(v.id || v._id) !== postId && isLong(v));
        const shortList = arr.filter(v => String(v.id || v._id) !== postId && isShort(v)).slice(0, 10);
        setUpNext(nextList); setShortsList(shortList);
        const newMap = {};
        for (const v of [...nextList, ...shortList]) { const id = String(v.id || v._id); const vv = viewsNum(v); if (vv > 0) newMap[id] = vv; }
        if (Object.keys(newMap).length) setViewsMap(prev => ({ ...prev, ...newMap }));
      }
    } catch {} finally { setLoading(false); }
  })(); }, [postId]);

  const finalPost = backendPost || post;
  const postUser = finalPost?.name || finalPost?.username || finalPost?.user || me.name;
  const postHandle = finalPost?.handle || (String(postUser).startsWith('@') ? String(postUser) : `@${String(postUser).toLowerCase().replace(/\s+/g, '.')}`);
  const isOwn = clean(postHandle) !== '' && clean(postHandle) === clean(me.handle);
  const videoUri = fixUrl(finalPost?.videoUri || finalPost?.video || finalPost?.videoUrl || route?.params?.videoUrl || null);
  const cover = fixUrl(finalPost?.thumbnailUrl || finalPost?.selectedCover || finalPost?.cover || finalPost?.thumbnail || finalPost?.image || route?.params?.thumbnail || null);
  const title = finalPost?.title || finalPost?.caption || route?.params?.postTitle || 'Exploring the city lights';
  const desc = finalPost?.desc || finalPost?.description || 'City lights at night are magical.';
  const tags = finalPost?.tags || finalPost?.hashtags || '#city #nightlife #travel #nexo';
  const link = route?.params?.postLink || finalPost?.postLink || `https://nexo.app/post/${postId}`;
  const isNew = typeof finalPost?.id === 'string' && finalPost.id.startsWith('post_');
  const avatar = fixUrl(finalPost?.avatar || finalPost?.photo || finalPost?.profilePic || finalPost?.user?.avatar || finalPost?.user?.photo || null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [liked, setLiked] = useState(!!finalPost?.isLiked); const [likes, setLikes] = useState(isNew ? 0 : (typeof finalPost?.likes === 'number' ? finalPost.likes : 0));
  const [saved, setSaved] = useState(false); const [saveCount, setSaveCount] = useState(isNew ? 0 : (finalPost?.saves || 0));
  const [shareCount, setShareCount] = useState(isNew ? 0 : (finalPost?.shares || 0)); const [sentCount, setSentCount] = useState(0);
  const [views, setViews] = useState(() => viewsNum(finalPost)); const viewsRef = useRef(views); viewsRef.current = views;
  const countedRef = useRef(null); const maxWatchRef = useRef(0);
  const [commentCount, setCommentCountState] = useState(() => getCommentCount(postId));
  const likedKey = `nexo_liked_${postId}_${clean(me.handle)}`;
  const savedKey = `nexo_saved_${postId}_${clean(me.handle)}`;

  useEffect(() => { (async () => { try { const l = await AsyncStorage.getItem(likedKey); if (l === '1') setLiked(true); if (l === '0') setLiked(false); const s = await AsyncStorage.getItem(savedKey); if (s === '1') setSaved(true); if (s === '0') setSaved(false); const lc = await AsyncStorage.getItem(`nexo_likes_${postId}`); if (lc && Number(lc) > likes) setLikes(Number(lc)); } catch {} })(); }, [postId]);

  // ✅ FIX COMMENT - Backend se lega, local sirf backup
  const refreshComments = useCallback(async () => {
    try {
      let best = getCommentCount(postId);
      try { const c = await AsyncStorage.getItem(`nexo_comment_count_${postId}`); best = Math.max(best, Number(c) || 0); } catch {}
      try {
        const r = await fetch(`${API}/posts/${encodeURIComponent(postId)}/comments`).catch(() => null);
        if (r?.ok) {
          const j = await r.json().catch(() => ({}));
          const list = j.comments || (Array.isArray(j) ? j : []);
          if (Array.isArray(list)) best = Math.max(best, list.length);
          if (typeof j.count === 'number') best = Math.max(best, j.count);
        }
      } catch {}
      if (best > getCommentCount(postId) && setCommentCount) await setCommentCount(postId, best).catch(() => {});
      setCommentCountState(best);
      try { await AsyncStorage.setItem(`nexo_comment_count_${postId}`, String(best)); } catch {}
    } catch {}
  }, [postId]);
  useEffect(() => subscribeComments(() => setCommentCountState(getCommentCount(postId))), [postId]);
  useFocusEffect(useCallback(() => { refreshComments(); }, [refreshComments]));
  useEffect(() => { if (backendPost) { const bv = viewsNum(backendPost); if (bv > viewsRef.current) setViews(bv); } }, [backendPost]);

  // ✅ FIX VIEWS - Backend se lo, cache backup
  useEffect(() => { (async () => {
    try {
      const r = await fetch(`${API}/posts/${postId}`).catch(() => null);
      if (r?.ok) {
        const jj = await r.json().catch(() => ({})); const raw = jj.video || jj.post || jj.data || jj;
        const bv = viewsNum(raw);
        if (bv > 0) { setViews(v => Math.max(v, bv)); try { await AsyncStorage.setItem(`nexo_views_cache_${postId}`, String(bv)); } catch {} }
      }
    } catch {}
    try { const c = await AsyncStorage.getItem(`nexo_views_cache_${postId}`); if (c) setViews(v => Math.max(v, Number(c) || 0)); } catch {}
  })(); }, [postId]);

  useEffect(() => { if (views > 0) AsyncStorage.setItem(`nexo_views_cache_${postId}`, String(views)).catch(() => {}); }, [views, postId]);
  useEffect(() => { if (views > 0) setViewsMap(prev => { if ((prev[postId] || 0) >= views) return prev; return { ...prev, [postId]: views }; }); }, [views, postId]);

  // ✅ FIX - FINAL View Logic - Owner bhi ginega, @ hatake + deviceId bhejega
  // Tune dekha 1, dusre ne dekha 2, teesre ne dekha 3 - Sabko 3 hi dikhega
  const checkHalf = useCallback(async (ct, du) => {
    if (!du || countedRef.current === postId) return; // isOwn hata diya - Owner bhi ginega
    maxWatchRef.current = Math.max(maxWatchRef.current, ct);
    if (maxWatchRef.current < Math.min(du * 0.5, 30)) return;
    countedRef.current = postId;
    const myHandle = clean(meRef.current.handle);
    const myDeviceId = deviceIdRef.current || await getDeviceId().catch(() => 'dev_unknown');
    try { await AsyncStorage.setItem(`nexo_viewed_${postId}_${myHandle}`, '1'); } catch {}
    try {
      const res = await fetch(`${API}/posts/${postId}/view`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: myHandle, user: myHandle, from: myHandle, deviceId: myDeviceId, device_id: myDeviceId }),
      });
      const j = await res.json().catch(() => null);
      const nv = viewsNum(j?.post || j?.video || j?.data || j);
      if (nv > 0) {
        setViews(nv);
        try { await AsyncStorage.setItem(`nexo_views_cache_${postId}`, String(nv)); } catch {}
      } else {
        setViews(v => v + 1);
      }
    } catch { setViews(v => v + 1); }
  }, [postId]);

  const [isPlaying, setIsPlaying] = useState(true); const [cur, setCur] = useState(0); const [dur, setDur] = useState(0);
  const [showControls, setShowControls] = useState(false);
  const [flash, setFlash] = useState(null); const [isEnded, setIsEnded] = useState(false);
  const endedRef = useRef(false); endedRef.current = isEnded;
  const showRef = useRef(false);
  const isPlayingRef = useRef(true); isPlayingRef.current = isPlaying;
  const hideTimer = useRef(null); const flashTimer = useRef(null);
  const [isFs, setIsFs] = useState(false); const [isLocked, setIsLocked] = useState(false); const [showSettings, setShowSettings] = useState(false);
  const [captionOn, setCaptionOn] = useState(true); const [speed, setSpeed] = useState(1); const [autoPlay, setAutoPlay] = useState(true); const [aiOn, setAiOn] = useState(false);
  const [curAd, setCurAd] = useState(null); const [adType, setAdType] = useState(null); const [adLeft, setAdLeft] = useState(15); const [adElapsed, setAdElapsed] = useState(0); const [adTotal, setAdTotal] = useState(30); const [adSkip, setAdSkip] = useState(true); const [midShown, setMidShown] = useState(false);
  const adTimer = useRef(null); const charged = useRef(false); const adRef = useRef(null); adRef.current = curAd;
  const prog = useRef(new Animated.Value(0)).current; const fsRef = useRef(false); fsRef.current = isFs;
  useEffect(() => { if (isOwn) { setIsFollowing(false); return; } let alive = true; (async () => { try { await loadFollowingFromPhone(); } catch {} if (alive) setIsFollowing(isFollowingUser(postHandle)); })(); const u = subscribeFollowing(() => { if (alive) setIsFollowing(isFollowingUser(postHandle)); }); return () => { alive = false; u(); }; }, [postHandle, isOwn]);
  useEffect(() => { if (backendPost) { setLiked(!!backendPost.isLiked); setLikes(typeof backendPost.likes === 'number' ? backendPost.likes : 0); setSaveCount(backendPost.saves || 0); setShareCount(backendPost.shares || 0); } }, [backendPost]);
  // ✅ FIX SHARE / SEND - Backend se lega, local sirf backup
  const loadSend = useCallback(async () => {
    try {
      const localSent = await getSentCount(postId);
      let backendShares = Number(finalPost?.shares || 0);
      try {
        const r = await fetch(`${API}/videos/${postId}/shares`).catch(() => null);
        if (r?.ok) { const j = await r.json().catch(() => ({})); const list = j.shares || j.sent || []; if (Array.isArray(list)) backendShares = Math.max(backendShares, list.length); }
      } catch {}
      setSentCount(localSent);
      setShareCount(Math.max(await getShareCount(postId, backendShares), localSent, backendShares));
    } catch {}
  }, [postId, finalPost?.shares]);
  useEffect(() => { loadSend(); }, [loadSend]); useFocusEffect(useCallback(() => { loadSend(); return subscribeSend(() => loadSend()); }, [loadSend]));
  const player = useVideoPlayer(videoUri ? { uri: videoUri } : null, p => { p.loop = false; });
  const lastUri = useRef(null);
  useEffect(() => { setCur(0); setIsEnded(false); setIsPlaying(true); isPlayingRef.current = true; showRef.current = false; setShowControls(false); setMidShown(false); setCurAd(null); maxWatchRef.current = 0; countedRef.current = null; lastUri.current = null; prog.setValue(0); setCommentCountState(getCommentCount(postId)); refreshComments(); }, [postId, prog, refreshComments]);
  useEffect(() => { if (!player || !videoUri || lastUri.current === videoUri) return; lastUri.current = videoUri; try { player.replace?.({ uri: videoUri }); setTimeout(() => { try { if (focused) player.play(); } catch {} }, 300); } catch {} }, [player, videoUri, focused]);
  const backendDur = Number(finalPost?.duration ?? finalPost?.durationSec ?? route?.params?.duration ?? 0) || 0;
  useEffect(() => { if (backendDur > 0) setDur(backendDur); }, [backendDur]);
  const shouldPlay = focused && isPlaying && !curAd && !!videoUri && !isEnded;
  useEffect(() => { try { if (!player || !videoUri) return; shouldPlay ? player.play() : (!curAd && player.pause()); } catch {} }, [shouldPlay, player, videoUri, curAd]);
  const finishAd = useCallback(() => { if (adTimer.current) clearInterval(adTimer.current); if (adRef.current && !charged.current) { charged.current = true; try { chargeForViews(adRef.current, 1); } catch {} } setCurAd(null); setAdType(null); setAdElapsed(0); if (focused) try { player.play(); } catch {} setIsPlaying(true); }, [player, chargeForViews, focused]);
  const startAd = useCallback((ad, info) => { setCurAd(ad); setAdType(info.type); setAdTotal(info.duration); setAdLeft(info.duration); setAdElapsed(0); setAdSkip(info.skippable); charged.current = false; try { player.pause(); } catch {} }, [player]);
  useEffect(() => { if (isOwn || !feedAds?.length || !videoUri) return; const t = setTimeout(() => { if (adRef.current) return; const d = adDecide('start'); if (d.show) startAd(feedAds[0], d); }, 500); return () => clearTimeout(t); }, [postId, videoUri, feedAds, isOwn, startAd]);
  useEffect(() => { if (!curAd) return; adTimer.current = setInterval(() => setAdElapsed(p => { const n = p + 1; setAdLeft(Math.max(0, adTotal - n)); return n; }), 1000); return () => clearInterval(adTimer.current); }, [curAd, adTotal]);
  useEffect(() => { if (curAd && adElapsed >= adTotal) finishAd(); }, [adElapsed, curAd, adTotal, finishAd]);
  useEffect(() => { const it = setInterval(() => { if (!player) return; try { const ct = player.currentTime || 0, du = player.duration; const vd = (typeof du === 'number' && du > 0) ? du : (backendDur > 0 ? backendDur : dur); if (showRef.current) setCur(ct); else if (ct < 1) setCur(ct); if (vd > 0 && vd !== dur) setDur(vd); prog.setValue(vd > 0 ? ct / vd : 0); if (vd > 2 && ct >= vd - 0.4 && !endedRef.current && !adRef.current) { setIsEnded(true); setIsPlaying(false); isPlayingRef.current = false; showRef.current = true; setShowControls(true); try { player.pause(); } catch {} } else if (endedRef.current && ct < vd - 1) setIsEnded(false); checkHalf(ct, vd); if (!adRef.current && !isOwn && !midShown && feedAds?.length && ct > 10) { const d = adDecide('mid'); if (d.show) { setMidShown(true); startAd(feedAds[0], d); } } } catch {} }, 500); return () => clearInterval(it); }, [player, dur, backendDur, midShown, feedAds, startAd, isOwn, checkHalf, prog]);
  const hideControlsNow = useCallback(() => { if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null; } showRef.current = false; setShowControls(false); }, []);
  const showFast = useCallback(() => { if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null; } showRef.current = true; setShowControls(true); hideTimer.current = setTimeout(() => { showRef.current = false; setShowControls(false); hideTimer.current = null; }, 3000); }, []);
  useEffect(() => () => { if (hideTimer.current) clearTimeout(hideTimer.current); }, []);
  const flashIcon = useCallback((t) => { setFlash(t); if (flashTimer.current) clearTimeout(flashTimer.current); flashTimer.current = setTimeout(() => setFlash(null), 350); }, []);
  const openFs = useCallback(async () => { setIsFs(true); showFast(); try { await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE); await NavigationBar.setVisibilityAsync('hidden'); } catch {} }, [showFast]);
  const closeFs = useCallback(async () => { setIsFs(false); setIsLocked(false); showFast(); setShowSettings(false); try { await ScreenOrientation.unlockAsync(); await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT); await NavigationBar.setVisibilityAsync('visible'); } catch {} }, [showFast]);
  useEffect(() => () => { (async () => { try { await ScreenOrientation.unlockAsync(); await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT); } catch {} })(); }, []);
  useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', () => { if (fsRef.current) { closeFs(); return true; } return false; }); return () => s.remove(); }, [closeFs]);
  const goBack = async () => { if (isFs) { await closeFs(); return; } try { player.pause(); } catch {} try { await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT); } catch {} navigation.goBack(); };
  const replay = useCallback(() => { try { player.currentTime = 0; player.seekBy?.(-9999); } catch {} setCur(0); prog.setValue(0); setIsEnded(false); setIsPlaying(true); isPlayingRef.current = true; flashIcon('play'); try { player.play(); } catch {} showFast(); }, [player, prog, flashIcon, showFast]);
  const togglePlay = useCallback(() => { if (!player || curAd) return; if (isEnded) { replay(); return; } if (isPlayingRef.current) { flashIcon('pause'); setIsPlaying(false); isPlayingRef.current = false; try { player.pause(); } catch {} _pausedAt = Date.now(); } else { const d = adDecide('resume'); if (d.show && !isOwn && feedAds.length) { startAd(feedAds[0], d); return; } flashIcon('play'); setIsPlaying(true); isPlayingRef.current = true; try { player.play(); } catch {} } showFast(); }, [player, curAd, isEnded, replay, flashIcon, showFast, isOwn, feedAds, startAd]);
  const seekBy = (s) => { if (!player || curAd) return; if (isEnded) setIsEnded(false); try { player.seekBy ? player.seekBy(s) : (player.currentTime = Math.max(0, Math.min(dur, cur + s))); } catch {} showFast(); };
  const onVideoTap = useCallback(() => { if (isLocked) { showFast(); return; } if (curAd) { showFast(); return; } if (isEnded) { replay(); return; } togglePlay(); }, [isLocked, curAd, isEnded, replay, togglePlay, showFast]);
  // ✅ FIX LIKE - @ hatake + deviceId bhejega, backend wala count hi dikhega
  const onLike = async () => {
    const w = !liked; setLiked(w);
    const newCount = w ? likes + 1 : Math.max(0, likes - 1); setLikes(newCount);
    try { await AsyncStorage.setItem(likedKey, w ? '1' : '0'); await AsyncStorage.setItem(`nexo_likes_${postId}`, String(newCount)); } catch {}
    try {
      const dev = deviceIdRef.current || await getDeviceId();
      const cleanHandle = clean(meRef.current.handle);
      const res = await NexoApi.likeVideo(postId, cleanHandle, clean(postHandle), title, w, dev);
      const nl = Number(res?.likes ?? res?.likeCount);
      if (!isNaN(nl)) { setLikes(nl); try { await AsyncStorage.setItem(`nexo_likes_${postId}`, String(nl)); } catch {} }
      if (res?.liked !== undefined) { setLiked(!!res.liked); try { await AsyncStorage.setItem(likedKey, res.liked ? '1' : '0'); } catch {} }
    } catch {}
    if (w && !isOwn) { try { const { notifyLiked } = require('../../NotificationStore'); await notifyLiked({ fromName: meRef.current.name, fromUsername: meRef.current.handle, toUsername: postHandle, postId, postTitle: title, postType: 'video', postVideo: videoUri, postImage: cover, from: 'VideoDetail' }); } catch {} }
  };
  const onFollow = async () => { if (isOwn) { Alert.alert('Ye tumhara video hai', 'Khud ko Follow nahi kar sakte'); return; } const will = !isFollowing; setIsFollowing(will); try { const realId = finalPost?.userId || finalPost?.ownerId || finalPost?.authorId || postHandle; const r = await toggleFollowUser({ id: realId, name: postUser, username: postHandle, handle: postHandle, avatar: avatar || null, bio: finalPost?.bio || '' }, will); setIsFollowing(typeof r === 'boolean' ? r : will); try { getFollowingCount(); } catch {} } catch { setIsFollowing(!will); Alert.alert('Follow nahi hua', 'Dobara try karo'); } };
  // ✅ FIX SAVE - Backend ko bhi batayega + username bina @ ke
  const onSave = async () => {
    const w = !saved; setSaved(w);
    const nc = w ? saveCount + 1 : Math.max(0, saveCount - 1); setSaveCount(nc);
    try { await AsyncStorage.setItem(savedKey, w ? '1' : '0'); await AsyncStorage.setItem(`nexo_saved_count_${postId}`, String(nc)); } catch {}
    try { await fetch(`${API}/videos/${postId}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: clean(meRef.current.handle), user: clean(meRef.current.handle), willSave: w, deviceId: deviceIdRef.current }) }); } catch {}
  };
  const onShare = () => { try { player.pause(); } catch {} const sv = { kind: 'long', id: postId, postId, title, caption: title, video: videoUri || '', videoUrl: videoUri || '', cover: cover || '', image: cover || '', thumbnail: cover || '', views, duration: dur || finalPost?.duration || '', username: postHandle, ownerName: postUser, avatar: avatar || '' }; navigation.navigate('Send', { postId, postLink: link, postTitle: title, post: { ...finalPost, id: postId, postLink: link, title }, postType: 'long', postVideo: videoUri, postCover: cover, postOwner: postHandle, from: 'VideoDetail', sharedVideo: sv, sharedPost: sv, sendVideo: sv }); };
  const openShort = (s) => {
    try { player.pause(); } catch {}
    const shortVideo = fixUrl(s.video || s.videoUrl || s.videoUri || s.media || s.url || s.file || null);
    const shortId = String(s.id || s._id || '');
    if (!shortVideo) { Alert.alert('Shorts nahi mila', 'Is Short ka video nahi mila'); return; }
    navigation.navigate('Shorts', { shortId, short: { ...s, video: shortVideo, videoUrl: shortVideo, videoUri: shortVideo, type: 'short' }, videoUrl: shortVideo, videoUri: shortVideo, title: s.title || 'Shorts', postId: shortId, from: 'VideoDetail', isDark, isShort: true, shortsList: shortsList.map(x => { const vv = fixUrl(x.video || x.videoUrl || x.videoUri || x.media || x.url); return { ...x, video: vv, videoUrl: vv, videoUri: vv, type: 'short' }; }), initialIndex: Math.max(0, shortsList.findIndex(x => String(x.id || x._id) === shortId)) });
  };
  const openComments = () => { try { player.pause(); } catch {} navigation.navigate('PostComments', { postId, postTitle: title, postType: 'video', post: { ...finalPost, id: postId, title }, from: 'VideoDetail', postOwnerName: postUser, postOwnerUsername: postHandle, ownerName: postUser, ownerUsername: postHandle, currentUser: meRef.current, currentName: meRef.current.name, currentHandle: meRef.current.handle, currentPhoto: meRef.current.photo || avatar || null }); };
  useEffect(() => { if (!player) return; try { player.playbackRate = speed; } catch {} }, [speed, player]);
  const renderAd = () => { if (!curAd) return null; const voxo = isVoxoCompany(curAd.company); const canSkip = adSkip && adElapsed >= 5; return (<View style={S.adFull}>{curAd.video ? <AdPlayer uri={curAd.video} active={!!curAd && focused} /> : <Image source={{ uri: curAd.img || curAd.image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />}<View style={S.adTop}><View style={S.adTag}><Ionicons name="megaphone" size={11} color={C.purple} /><Text style={S.adTagTxt}>Ad • {voxo ? 'VOXO' : ''}</Text></View><View style={S.adTime}><Text style={S.adTimeTxt}>{adLeft}s</Text></View></View><View style={S.adBottom}><View style={S.adRow}><View style={S.adLogo}><Text style={S.adLogoTxt}>{(curAd.company || 'N').charAt(0)}</Text></View><View style={{ flex: 1 }}><Text style={S.adCo}>{curAd.company}</Text><Text style={S.adTi}>{curAd.title}</Text></View>{canSkip ? <TouchableOpacity onPress={finishAd} style={S.skipBtn}><Text style={S.skipTxt}>Skip Ad</Text></TouchableOpacity> : <View style={S.noSkip}><Text style={S.noSkipTxt}>{adSkip ? `Skip in ${5 - adElapsed}s` : `Ad ${adLeft}s`}</Text></View>}</View><View style={S.adBar}><View style={[S.adFill, { width: `${(adElapsed / adTotal) * 100}%` }]} /></View></View></View>); };
  const renderPlayer = () => (
    <Pressable onPressIn={onVideoTap} style={isFs ? S.videoFs : S.videoBox}>
      <StatusBar hidden={isFs} barStyle="light-content" backgroundColor="#000" />
      {videoUri ? <VideoView player={player} style={S.video} contentFit={isFs ? 'cover' : 'contain'} nativeControls={false} /> : cover ? <Image source={{ uri: cover }} style={S.video} resizeMode={isFs ? 'cover' : 'contain'} /> : <VideoView player={player} style={S.video} contentFit="cover" nativeControls={false} />}
      {isOwn && !isFs && !showControls && <View style={S.ownBadge}><Text style={S.ownTxt}>YOUR VIDEO</Text></View>}
      {renderAd()}
      {flash && !curAd && !isEnded && <View style={S.flashWrap}><View style={S.flashCircle}><Ionicons name={flash === 'play' ? 'play' : 'pause'} size={38} color="#fff" style={{ marginLeft: flash === 'play' ? 4 : 0 }} /></View></View>}
      {isEnded && !curAd && <View style={S.replayWrap}><Pressable style={S.replayBtn} onPressIn={replay}><Ionicons name="refresh" size={26} color="#fff" /></Pressable><Text style={S.replayTxt}>Replay</Text></View>}
      {showControls && !curAd && <View style={S.topBar}><Pressable style={S.topBtn} onPress={goBack}><Ionicons name={isFs ? 'chevron-back' : 'chevron-down'} size={22} color="#fff" /></Pressable><View style={{ flex: 1 }}><Text style={S.topTitle} numberOfLines={1}>{title}</Text><Text style={S.topSub}>{postHandle} • {fmt(views)} views • {speed}x</Text></View><Pressable style={S.topBtn} onPress={() => setCaptionOn(!captionOn)}><Ionicons name="chatbubble-ellipses-outline" size={19} color={captionOn ? C.purple : '#fff'} /></Pressable><Pressable style={S.topBtn} onPress={() => setShowSettings(true)}><Ionicons name="settings-outline" size={20} color="#fff" /></Pressable><Pressable style={[S.topBtn, { backgroundColor: C.purple }]} onPressIn={isFs ? closeFs : openFs}><Ionicons name={isFs ? 'contract' : 'expand'} size={20} color="#fff" /></Pressable>{isFs && <Pressable style={[S.topBtn, isLocked && { backgroundColor: C.purple }]} onPress={() => setIsLocked(!isLocked)}><Ionicons name={isLocked ? 'lock-closed' : 'lock-open-outline'} size={18} color="#fff" /></Pressable>}</View>}
      {showControls && !curAd && !isLocked && !isEnded && <View style={S.center}><Pressable style={S.sideBtn} onPressIn={() => seekBy(-10)}><Ionicons name="play-back" size={20} color="#fff" /><Text style={S.sideTxt}>10</Text></Pressable><Pressable style={S.playBtn} onPressIn={togglePlay}><Ionicons name={isPlaying ? 'pause' : 'play'} size={32} color="#fff" style={{ marginLeft: isPlaying ? 0 : 3 }} /></Pressable><Pressable style={S.sideBtn} onPressIn={() => seekBy(10)}><Text style={S.sideTxt}>10</Text><Ionicons name="play-forward" size={20} color="#fff" /></Pressable></View>}
      {isLocked && isFs && showControls && <View style={S.lockCenter}><Pressable style={S.playBtn} onPress={() => setIsLocked(false)}><Ionicons name="lock-closed" size={28} color="#fff" /></Pressable><Text style={S.lockTxt}>Tap to Unlock</Text></View>}
      <View style={[S.bottom, isFs && S.bottomFs]}>{showControls && !curAd && <View style={S.timeRow}><Text style={S.timeTxt}>{isEnded ? 'Ended • Tap Replay' : `${fmtDur(cur)} / ${fmtDur(dur)}`}</Text><View style={{ flexDirection: 'row', gap: 14 }}><Pressable onPress={() => setCaptionOn(!captionOn)}><Ionicons name="chatbubble-outline" size={18} color={captionOn ? C.purple : '#fff'} /></Pressable><Pressable onPressIn={isFs ? closeFs : openFs}><Ionicons name={isFs ? 'contract' : 'expand'} size={18} color="#fff" /></Pressable></View></View>}<View style={[S.progBg, showControls && { height: 4 }]}><Animated.View style={[S.progFill, { width: prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />{showControls && <Animated.View style={[S.dot, { left: prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />}</View>{showControls && captionOn && !curAd && !isEnded && <View style={S.capBox}><Text style={S.capTxt}>{title} • Nexo Auto Caption</Text></View>}</View>
    </Pressable>
  );
  const renderSettings = () => (
    <Modal visible={showSettings} transparent animationType="slide"><View style={S.modalWrap}><View style={S.modal}><View style={S.modalHead}><Text style={S.modalTitle}>Video Settings</Text><TouchableOpacity onPress={() => setShowSettings(false)}><Ionicons name="close" size={22} color="#888" /></TouchableOpacity></View><ScrollView showsVerticalScrollIndicator={false} style={S.modalScroll}>
      <Text style={S.secTitle}>Playback Speed</Text><View style={S.chipRow}>{[0.5, 0.75, 1, 1.25, 1.5, 2].map(s => <TouchableOpacity key={s} style={[S.qBtn, speed === s && { backgroundColor: C.purple }]} onPress={() => setSpeed(s)}><Text style={[S.qTxt, speed === s && { color: '#fff' }]}>{s}x</Text></TouchableOpacity>)}</View>
      <View style={S.setRow}><View><Text style={S.setTitle}>Captions</Text><Text style={S.setSub}>Hindi + English auto</Text></View><Switch value={captionOn} onValueChange={setCaptionOn} trackColor={{ false: '#333', true: C.purple }} thumbColor="#fff" /></View>
      <View style={S.setRow}><View><Text style={S.setTitle}>AI Summary</Text><Text style={S.setSub}>10 sec me summary</Text></View><Switch value={aiOn} onValueChange={setAiOn} trackColor={{ false: '#333', true: C.purple }} thumbColor="#fff" /></View>
      {aiOn && <View style={S.aiBox}><Text style={S.aiTxt}>{title} - Ye video {postUser} ne banaya hai. Full video dekhne ke liye play karo.</Text></View>}
      <View style={S.setRow}><View><Text style={S.setTitle}>AutoPlay Next</Text><Text style={S.setSub}>Khatam hote hi agla</Text></View><Switch value={autoPlay} onValueChange={setAutoPlay} trackColor={{ false: '#333', true: C.purple }} thumbColor="#fff" /></View>
      <View style={[S.setRow, { borderBottomWidth: 0 }]}><View><Text style={S.setTitle}>Night Mode</Text><Text style={S.setSub}>{isDark ? 'Dark' : 'Light'} Mode</Text></View><Switch value={isDark} onValueChange={setIsDark} trackColor={{ false: '#333', true: C.purple }} thumbColor="#fff" /></View>
    </ScrollView><View style={S.modalFoot}><TouchableOpacity style={S.doneBtn} onPress={() => setShowSettings(false)}><Text style={S.doneTxt}>Done • {speed}x • Caption {captionOn ? 'ON' : 'OFF'}</Text></TouchableOpacity></View></View></View></Modal>
  );
  if (isFs) return <View style={S.fsFull}>{renderPlayer()}{renderSettings()}</View>;
  return (
    <SafeAreaView style={S.safe}><ScrollView showsVerticalScrollIndicator={false}>{renderPlayer()}
      {curAd && <View style={S.adBanner}><Ionicons name="megaphone" size={16} color={C.purple} /><View style={{ flex: 1 }}><Text style={S.adBannerT}>AD Chal Raha Hai • {adLeft}s bacha</Text><Text style={S.adBannerS}>{curAd.company} • {curAd.title}</Text></View></View>}
      <View style={S.infoCard}><View style={S.userRow}>{avatar ? <Image source={{ uri: avatar }} style={S.avatarImg} /> : <View style={S.avatar}><Ionicons name="person" size={20} color={C.purple} /></View>}
        <View style={{ flex: 1 }}><Text style={S.userName}>{postUser}</Text><Text style={S.userHandle}>{postHandle} · {timeAgo(finalPost)} · {fmt(views)} views</Text></View>
        {!isOwn ? <TouchableOpacity style={[S.followBtn, { backgroundColor: isFollowing ? '#333' : C.purple }]} onPress={onFollow}><Text style={S.followTxt}>{isFollowing ? 'Following' : 'Follow'}</Text></TouchableOpacity> : <View style={[S.followBtn, { backgroundColor: '#222' }]}><Text style={[S.followTxt, { color: C.purple }]}>You</Text></View>}
      </View>
        <Text style={S.title}>{title}</Text><Text style={S.desc}>{desc}</Text><Text style={S.tags}>{tags}</Text>
        {sentCount > 0 && <Text style={S.sentTxt}>Sent to {sentCount} people ✓</Text>}
        <View style={S.actionRow}>{[[liked ? 'heart' : 'heart-outline', fmt(likes), onLike, liked], ['chatbubble-outline', fmt(commentCount), openComments, false], ['paper-plane-outline', fmt(shareCount), onShare, false], [saved ? 'bookmark' : 'bookmark-outline', saved ? fmt(saveCount) : 'Save', onSave, saved]].map(([ic, cnt, fn, act], i) => (<View key={i} style={{ alignItems: 'center' }}><TouchableOpacity style={[S.actionBox, act && { borderColor: C.purple, backgroundColor: C.lightPurple }]} onPress={fn}><Ionicons name={ic} size={20} color={act ? C.purple : C.text} /></TouchableOpacity><Text style={[S.count, act && { color: C.purple }]}>{cnt}</Text></View>))}</View>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' }}><View style={S.chip}><Text style={S.chipTxt}>Caption {captionOn ? 'ON' : 'OFF'}</Text></View><View style={S.chip}><Text style={S.chipTxt}>{speed}x</Text></View>{aiOn && <View style={[S.chip, { backgroundColor: C.purple }]}><Text style={[S.chipTxt, { color: '#fff' }]}>AI Summary ON</Text></View>}</View>
      </View>
      <View style={{ marginTop: 16 }}><View style={S.secHead}><Ionicons name="flame" size={18} color={C.purple} /><Text style={S.secHeadTxt}>Shorts {shortsList.length ? `• ${shortsList.length}` : ''}</Text></View>{shortsList.length === 0 ? <Text style={S.noShort}>Abhi koi Shorts nahi hai</Text> : <FlatList data={shortsList} horizontal showsHorizontalScrollIndicator={false} keyExtractor={i => String(i.id)} contentContainerStyle={{ paddingHorizontal: 12, gap: 10 }} renderItem={({ item }) => { const img = fixUrl(item.thumbnailUrl || item.image || item.cover || item.thumbnail); return <TouchableOpacity style={S.shortCard} onPress={() => openShort(item)}>{img ? <Image source={{ uri: img }} style={S.shortImg} /> : <View style={[S.shortImg, { backgroundColor: '#222' }]} />}<View style={S.viewBadge}><Ionicons name="eye" size={10} color="#fff" /><Text style={S.viewTxt}>{fmt(getListViews(item, viewsMap))}</Text></View><View style={S.shortBottom}><Text style={S.shortTitle} numberOfLines={2}>{item.title || 'Shorts'}</Text><Text style={S.shortHandle} numberOfLines={1}>{item.handle || item.username || ''}</Text></View></TouchableOpacity>; }} />}</View>
      <View style={{ marginTop: 20, paddingBottom: 20 }}><Text style={S.upNextTxt}>Up Next - {(videoUri ? 1 : 0) + upNext.length} Videos</Text>{loading && <ActivityIndicator color={C.purple} style={{ marginTop: 10 }} />}{[videoUri ? { id: `new_${postId}`, title, views, duration: dur, isNew: true, cover, createdAt: finalPost?.createdAt || Date.now() } : null, ...upNext].filter(Boolean).map(item => (<TouchableOpacity key={item.id} style={S.relatedCard} onPress={() => { if (item.isNew) return; try { player.pause(); } catch {} navigation.push('VideoDetail', { post: { ...item, videoUri: item.videoUri || item.video || videoUri, title: item.title } }); }}><View style={S.thumb}><Image source={{ uri: fixUrl(item.thumbnailUrl || item.cover || item.image || item.thumbnail) }} style={{ width: '100%', height: '100%', borderRadius: 8 }} /><View style={S.durBadge}><Text style={S.durTxt}>{fmtDur(item.duration ?? item.durationSec ?? 0)}</Text></View>{item.isNew && <View style={S.newBadge}><Text style={S.newTxt}>NEW</Text></View>}</View><View style={{ flex: 1 }}><Text style={S.relatedTitle} numberOfLines={2}>{item.title} {item.isNew ? '• Your Upload' : ''}</Text><Text style={S.relatedMeta}>{fmt(item.isNew ? views : getListViews(item, viewsMap))} views · {timeAgo(item)}</Text></View></TouchableOpacity>))}</View>
    </ScrollView>{renderSettings()}</SafeAreaView>
  );
}
function getStyles(C, isDark, W, H) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: C.bg }, videoBox: { width: '100%', height: 230, backgroundColor: '#000', justifyContent: 'center', overflow: 'hidden' }, videoFs: { width: W, height: H, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, fsFull: { flex: 1, backgroundColor: '#000', width: W, height: H }, video: { width: '100%', height: '100%', backgroundColor: '#000' },
    flashWrap: { position: 'absolute', alignSelf: 'center', top: '36%', zIndex: 25 }, flashCircle: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#A855F7', alignItems: 'center', justifyContent: 'center' },
    replayWrap: { position: 'absolute', alignSelf: 'center', top: '32%', alignItems: 'center', zIndex: 26 }, replayBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#A855F7', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)', shadowColor: '#A855F7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 8 }, replayTxt: { color: '#fff', fontSize: 11, fontWeight: '800', marginTop: 6, backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
    topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 26, backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 20 }, topBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }, topTitle: { color: '#fff', fontWeight: '800', fontSize: 14 }, topSub: { color: '#BBB', fontSize: 11, marginTop: 1 },
    center: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 38, width: '100%', top: '36%', zIndex: 20 }, sideBtn: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 2 }, sideTxt: { color: '#fff', fontSize: 11, fontWeight: '800' }, playBtn: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#A855F7', alignItems: 'center', justifyContent: 'center' },
    bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 12, paddingBottom: 8, zIndex: 20 }, bottomFs: { paddingHorizontal: 18, paddingBottom: 16 }, timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }, timeTxt: { color: '#fff', fontSize: 12, fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' }, progBg: { width: '100%', height: 3, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 2 }, progFill: { height: '100%', backgroundColor: '#A855F7', borderRadius: 2 }, dot: { width: 11, height: 11, borderRadius: 5.5, backgroundColor: '#A855F7', position: 'absolute', top: -4, marginLeft: -5 },
    lockCenter: { position: 'absolute', alignSelf: 'center', top: '42%', alignItems: 'center', zIndex: 21 }, lockTxt: { color: '#fff', fontSize: 12, marginTop: 8, fontWeight: '600' }, capBox: { backgroundColor: 'rgba(0,0,0,0.7)', alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginTop: 6 }, capTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
    ownBadge: { position: 'absolute', top: 12, left: 12, backgroundColor: C.purple, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, zIndex: 10 }, ownTxt: { color: '#fff', fontSize: 9, fontWeight: '800' },
    adFull: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', zIndex: 30, justifyContent: 'center', alignItems: 'center' }, adTop: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between' }, adTag: { backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, flexDirection: 'row', gap: 5, alignItems: 'center' }, adTagTxt: { color: '#fff', fontSize: 10, fontWeight: '800' }, adTime: { backgroundColor: C.purple, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }, adTimeTxt: { color: '#fff', fontSize: 10, fontWeight: '800' }, adBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 10, backgroundColor: 'rgba(0,0,0,0.75)' }, adRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, adLogo: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center' }, adLogoTxt: { color: '#fff', fontWeight: '900', fontSize: 13 }, adCo: { color: '#fff', fontWeight: '800', fontSize: 12 }, adTi: { color: '#CCC', fontSize: 11 }, skipBtn: { backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 }, skipTxt: { color: '#000', fontWeight: '800', fontSize: 11 }, noSkip: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }, noSkipTxt: { color: '#fff', fontSize: 11, fontWeight: '700' }, adBar: { height: 2, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 2, marginTop: 6 }, adFill: { height: 2, backgroundColor: C.purple, borderRadius: 2 },
    adBanner: { backgroundColor: C.lightPurple, margin: 8, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: C.purple, flexDirection: 'row', gap: 8, alignItems: 'center' }, adBannerT: { color: '#fff', fontWeight: '800', fontSize: 12 }, adBannerS: { color: '#AAA', fontSize: 11 },
    infoCard: { backgroundColor: C.card, margin: 8, borderRadius: 12, padding: 12, borderWidth: isDark ? 0 : 1, borderColor: C.border }, userRow: { flexDirection: 'row', alignItems: 'center', gap: 10 }, avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: isDark ? '#2A2A2A' : '#E5E5E5', alignItems: 'center', justifyContent: 'center' }, avatarImg: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#222' }, userName: { color: C.text, fontWeight: 'bold', fontSize: 14 }, userHandle: { color: C.sub, fontSize: 12 }, followBtn: { paddingHorizontal: 18, paddingVertical: 7, borderRadius: 20 }, followTxt: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
    title: { color: C.text, fontSize: 14, fontWeight: '600', marginTop: 12 }, desc: { color: C.sub, fontSize: 12, marginTop: 6, lineHeight: 16 }, tags: { color: C.purple, fontSize: 12, marginTop: 6 }, sentTxt: { color: C.purple, fontSize: 11, fontWeight: '700', marginTop: 8 }, actionRow: { flexDirection: 'row', gap: 12, marginTop: 16 }, actionBox: { width: 50, height: 50, borderRadius: 12, backgroundColor: C.box, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border }, count: { color: C.text, fontSize: 11, marginTop: 4 },
    chip: { flexDirection: 'row', gap: 5, backgroundColor: C.box, borderWidth: 1, borderColor: C.border, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 }, chipTxt: { color: C.sub, fontSize: 11, fontWeight: '600' },
    secHead: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, marginBottom: 10, alignItems: 'center' }, secHeadTxt: { color: C.text, fontWeight: 'bold', fontSize: 15 }, noShort: { color: C.sub, fontSize: 12, paddingHorizontal: 12 }, shortCard: { width: 132, height: 210, backgroundColor: C.box, borderRadius: 14, overflow: 'hidden', position: 'relative', borderWidth: 1, borderColor: C.border }, shortImg: { width: '100%', height: '100%', position: 'absolute', borderRadius: 14 }, viewBadge: { flexDirection: 'row', gap: 4, backgroundColor: 'rgba(0,0,0,0.65)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, position: 'absolute', top: 8, left: 8, zIndex: 2, alignItems: 'center' }, viewTxt: { color: '#fff', fontSize: 10, fontWeight: '700' }, shortBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 8, backgroundColor: 'rgba(0,0,0,0.55)' }, shortTitle: { color: '#fff', fontSize: 11, fontWeight: '700' }, shortHandle: { color: '#DDD', fontSize: 10, marginTop: 2 },
    upNextTxt: { color: C.text, fontWeight: 'bold', paddingHorizontal: 12, marginBottom: 10, fontSize: 15 }, relatedCard: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingVertical: 8 }, thumb: { width: 150, height: 85, backgroundColor: '#222', borderRadius: 8, overflow: 'hidden', position: 'relative' }, durBadge: { backgroundColor: '#000', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, position: 'absolute', bottom: 4, right: 4 }, durTxt: { color: '#fff', fontSize: 10, fontWeight: 'bold' }, newBadge: { position: 'absolute', top: 4, left: 4, backgroundColor: C.purple, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }, newTxt: { color: '#fff', fontSize: 8, fontWeight: '800' }, relatedTitle: { color: C.text, fontSize: 13, fontWeight: '600' }, relatedMeta: { color: C.sub, fontSize: 11, marginTop: 2 },
    modalWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }, modal: { backgroundColor: C.modal, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', paddingTop: 16 }, modalHead: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 8, alignItems: 'center' }, modalTitle: { color: C.text, fontWeight: '800', fontSize: 18 }, modalScroll: { paddingHorizontal: 20, maxHeight: 460 }, secTitle: { color: C.text, fontWeight: '800', fontSize: 15, marginTop: 16, marginBottom: 8 }, chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, qBtn: { backgroundColor: C.modalBox, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16 }, qTxt: { color: C.sub, fontSize: 12, fontWeight: '700' }, setRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.border }, setTitle: { color: C.text, fontWeight: '700', fontSize: 14 }, setSub: { color: '#888', fontSize: 12 }, aiBox: { backgroundColor: C.lightPurple, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: C.purple }, aiTxt: { color: '#CCC', fontSize: 12 }, modalFoot: { padding: 20, borderTopWidth: 1, borderColor: C.border }, doneBtn: { backgroundColor: C.purple, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, doneTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  });
}