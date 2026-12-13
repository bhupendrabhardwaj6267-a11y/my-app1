// src/screens/main/HomeScreen.js - NEXO HOME - FINAL - VIEWS + LIKE + SAVE FIX - Backend ke saath 100% sync
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Pressable, Modal, useWindowDimensions, ActivityIndicator, Image, Animated, Dimensions, Share, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { toggleSave, subscribeSaved, getSavedPosts } from '../../SavedStore';
import { useTheme } from '../../context/ThemeContext';
import { notifyLiked, subscribeNotifications, getNotifications as getLocalNotis } from '../../NotificationStore';
import { API_URL, getPosts, likePost, getNotifications as getBackendNotis } from '../../api';

const W = Dimensions.get('window').width;
const AVATAR_COLORS = ['#EC4899', '#06B6D4', '#F59E0B', '#22C55E', '#9333EA', '#EF4444', '#8B5CF6'];
const getAvatarColor = (name) => { let h = 0; for (let i = 0; i < (name || 'A').length; i++) h += (name || 'A').charCodeAt(i); return AVATAR_COLORS[h % AVATAR_COLORS.length]; };

const getDeviceId = async () => {
  try {
    let id = await AsyncStorage.getItem('nexo_device_id');
    if (!id) {
      id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10) + '_' + Math.random().toString(36).slice(2, 6);
      await AsyncStorage.setItem('nexo_device_id', id);
    }
    return id;
  } catch { return 'dev_unknown'; }
};

const BASE_URL = String(API_URL || '').replace(/\/api\/?$/, '');
const fixUrl = (u) => {
  if (!u || typeof u !== 'string') return u;
  if (u.startsWith('file://') || u.startsWith('content://') || u.startsWith('blob:')) return u;
  if (u.includes('/uploads/')) {
    const idx = u.indexOf('/uploads/');
    return BASE_URL + u.slice(idx);
  }
  if (u.startsWith('http')) return u;
  if (u.startsWith('/uploads/')) return BASE_URL + u;
  if (u.startsWith('uploads/')) return BASE_URL + '/' + u;
  if (u.startsWith('/')) return BASE_URL + u;
  return u;
};

const toText = (v, fallback = '') => {
  if (v === null || v === undefined) return fallback;
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (typeof v === 'object') return String(v.name || v.title || v.label || v.id || fallback);
  return fallback;
};

const getAuthorObj = (p) => {
  if (!p) return null;
  if (p.author && typeof p.author === 'object') return p.author;
  if (p.user && typeof p.user === 'object') return p.user;
  if (p.owner && typeof p.owner === 'object') return p.owner;
  if (p.postedBy && typeof p.postedBy === 'object') return p.postedBy;
  if (p.creator && typeof p.creator === 'object') return p.creator;
  return null;
};
const getRealName = (p) => {
  const a = getAuthorObj(p);
  const n = String(p?.name || p?.fullName || p?.displayName || p?.authorName || a?.name || a?.fullName || a?.displayName || '').trim();
  if (n && n.toLowerCase() !== 'nexo user' && n.toLowerCase() !== 'user' && n.toLowerCase() !== 'nexo.user' && n.toLowerCase() !== 'nexo_user') return n;
  const u = p?.username || p?.handle || a?.username || a?.handle || '';
  if (u) return String(u).replace('@', '');
  return 'User';
};
const getRealUsername = (p) => {
  const a = getAuthorObj(p);
  const u = p?.username || p?.handle || a?.username || a?.handle || p?.userId || '';
  const clean = String(u).replace('@', '').trim();
  if (!clean || ['home','profile','upload','shorts','explore','long'].includes(clean.toLowerCase())) return 'user';
  return clean;
};
const getLocationName = (loc) => {
  if (!loc) return '';
  if (typeof loc === 'string') return loc;
  if (typeof loc === 'object') return String(loc.name || loc.sub || loc.title || '');
  return '';
};
const formatDuration = (v) => {
  const n = Number(v);
  if (!n || isNaN(n) || n <= 0) return null;
  const sec = Math.floor(n);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};
const getVideoDuration = (item) => {
  const raw = item?.duration ?? item?.durationSec ?? item?.totalDuration ?? item?.videoDuration ?? item?.length ?? 0;
  return formatDuration(raw);
};
// ✅ VIEWS - Backend ka number hi asli hai
const getViewsNum = (item) => {
  if (!item) return 0;
  const v = Number(item?.views ?? item?.viewCount ?? item?.viewsCount ?? item?.totalViews ?? item?.view_count ?? item?.stats?.views ?? 0);
  return (!isNaN(v) && v >= 0) ? v : 0;
};
const getViewsText = (item) => {
  const v = getViewsNum(item);
  if (!v || isNaN(v)) return '0 views';
  if (v >= 1000000) return `${(v / 1000000).toFixed(1).replace('.0', '')}M views`;
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace('.0', '')}K views`;
  return `${v} views`;
};
const parsePostDate = (item) => {
  if (!item) return null;
  const candidates = [item.createdAt, item.created_at, item.created, item.postedAt, item.posted_at, item.uploadTime, item.uploadedAt, item.date, item.timestamp, item.time];
  for (const c of candidates) {
    if (c === null || c === undefined || c === '') continue;
    if (typeof c === 'string') {
      const s = c.trim().toLowerCase();
      if (s === 'abhi' || s === 'just now' || s === 'now') continue;
      if (/^\d+\s*(s|m|h|d|w|mo|y)/.test(s)) continue;
    }
    const d = new Date(c);
    if (!isNaN(d.getTime())) return d;
    if (typeof c === 'number' && c > 1000000000) {
      const d2 = new Date(c < 10000000000 ? c * 1000 : c);
      if (!isNaN(d2.getTime())) return d2;
    }
  }
  return null;
};
const getTimeAgo = (item) => {
  const rawTime = toText(item?.time || item?.createdAtText || item?.uploadTime, '');
  if (rawTime && /^\d+\s*(s|m|h|d|w|mo|y)/i.test(rawTime.trim())) return rawTime.trim();
  const d = parsePostDate(item);
  if (!d) return 'Abhi';
  const diffMs = Date.now() - d.getTime();
  if (diffMs < 0) return 'Abhi';
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return 'Abhi';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d`;
  if (day < 30) return `${Math.floor(day / 7)}w`;
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};
const getUploadTimeText = (item) => { return getTimeAgo(item); };
const getFirstImage = (item) => {
  if (!item) return null;
  if (typeof item.images === 'string' && item.images) return item.images;
  if (Array.isArray(item.images) && item.images[0]) return item.images[0];
  if (typeof item.photos === 'string' && item.photos) return item.photos;
  if (Array.isArray(item.photos) && item.photos[0]) return item.photos[0];
  return null;
};
const getThumb = (item) => {
  if (!item) return null;
  const raw = item.thumbnailUrl || item.thumbnail || item.coverImage || item.cover || item.selectedCover || item.videoThumbnail || item.thumb || item.poster || item.preview || item.snapshot || item.image || getFirstImage(item) || null;
  if (!raw) return null;
  const video = item.video || item.videoUrl || item.videoUri || '';
  if (raw === video) return null;
  return fixUrl(raw);
};
const isShortPost = (p) => {
  if (!p) return false;
  const type = String(p.type || '').toLowerCase();
  const postTo = String(p.postTo || '').toLowerCase();
  if (type === 'long' || postTo === 'long') return false;
  if (type === 'short' || type === 'shorts' || type === 'reel' || type === 'reels') return true;
  if (p.isShort === true || p.isShortVideo === true) return true;
  if (postTo === 'shorts' || postTo === 'feed & shorts' || postTo === 'feed and shorts') return true;
  if (!type && p.durationSec !== undefined && p.durationSec <= 60 && (p.video || p.videoUri || p.videoUrl)) return true;
  return false;
};
function UserAvatar({ name, photo, size = 40, textSize = 16 }) {
  const photoUrl = fixUrl(photo);
  if (photoUrl) return <Image source={{ uri: photoUrl }} style={{ width: size, height: size, borderRadius: size / 2 }} resizeMode="cover" />;
  return (<View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: getAvatarColor(name), alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '900', fontSize: textSize }}>{(name || 'A').charAt(0).toUpperCase()}</Text></View>);
}
function NexoNLogo({ size = 28 }) {
  return (<View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: size * 0.55, fontWeight: '900' }}>N</Text></View>);
}
const getCropRatio = (crop) => {
  const c = String(crop || '').trim().toLowerCase();
  if (c === '4:5' || c === '4x5' || c === '4-5') return 0.8;
  if (c === '16:9' || c === '16x9' || c === '16-9') return 16 / 9;
  if (c === '9:16' || c === '9x16') return 9 / 16;
  if (c === '3:4' || c === '3x4') return 0.75;
  return 1;
};
function MediaGrid({ images, onImage, crop }) {
  if (!images || images.length === 0) return null;
  const count = images.length;
  const fixed = images.map(fixUrl);
  const ratio = getCropRatio(crop);
  if (count === 1) { return (<View style={{ marginTop: 12, borderRadius: 16, overflow: 'hidden' }}><Pressable onPress={() => onImage && onImage(0)}><Image source={{ uri: fixed[0] }} style={{ width: '100%', aspectRatio: ratio, borderRadius: 16 }} resizeMode="cover" /></Pressable></View>); }
  if (count === 2) { return (<View style={{ marginTop: 12, flexDirection: 'row', gap: 8 }}>{fixed.map((img, i) => (<Pressable key={i} onPress={() => onImage && onImage(i)} style={{ flex: 1 }}><Image source={{ uri: img }} style={{ width: '100%', aspectRatio: ratio, borderRadius: 16 }} resizeMode="cover" /></Pressable>))}</View>); }
  if (count === 3) { return (<View style={{ marginTop: 12, gap: 8 }}><Pressable onPress={() => onImage && onImage(0)}><Image source={{ uri: fixed[0] }} style={{ width: '100%', aspectRatio: ratio, borderRadius: 16 }} resizeMode="cover" /></Pressable><View style={{ flexDirection: 'row', gap: 8 }}><Pressable onPress={() => onImage && onImage(1)} style={{ flex: 1 }}><Image source={{ uri: fixed[1] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable><Pressable onPress={() => onImage && onImage(2)} style={{ flex: 1 }}><Image source={{ uri: fixed[2] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable></View></View>); }
  if (count === 4) { return (<View style={{ marginTop: 12, gap: 8 }}><View style={{ flexDirection: 'row', gap: 8 }}><Pressable onPress={() => onImage && onImage(0)} style={{ flex: 1 }}><Image source={{ uri: fixed[0] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable><Pressable onPress={() => onImage && onImage(1)} style={{ flex: 1 }}><Image source={{ uri: fixed[1] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable></View><View style={{ flexDirection: 'row', gap: 8 }}><Pressable onPress={() => onImage && onImage(2)} style={{ flex: 1 }}><Image source={{ uri: fixed[2] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable><Pressable onPress={() => onImage && onImage(3)} style={{ flex: 1 }}><Image source={{ uri: fixed[3] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable></View></View>); }
  const show = fixed.slice(0, 4); const extra = count - 4;
  return (<View style={{ marginTop: 12, gap: 8 }}><View style={{ flexDirection: 'row', gap: 8 }}><Pressable onPress={() => onImage && onImage(0)} style={{ flex: 1 }}><Image source={{ uri: show[0] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable><Pressable onPress={() => onImage && onImage(1)} style={{ flex: 1 }}><Image source={{ uri: show[1] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable></View><View style={{ flexDirection: 'row', gap: 8 }}><Pressable onPress={() => onImage && onImage(2)} style={{ flex: 1 }}><Image source={{ uri: show[2] }} style={{ width: '100%', aspectRatio: 1, borderRadius: 16 }} resizeMode="cover" /></Pressable><Pressable onPress={() => onImage && onImage(3)} style={{ flex: 1, aspectRatio: 1, borderRadius: 16, overflow: 'hidden' }}><Image source={{ uri: show[3] }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /><View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' }}><Text style={{ color: 'white', fontSize: 22, fontWeight: '800' }}>+{extra}</Text><Text style={{ color: 'white', fontSize: 11, fontWeight: '600' }}>More Photos</Text></View></Pressable></View></View>);
}

function UnifiedPostCard({ item, onLike, onComment, onMore, onSave, onImage, expanded, onToggleExpand, isSaved, C, onOpenLongVideo, onOpenProfile, onOpenShorts, likingId }) {
  const safeName = getRealName(item);
  const safeHandle = toText(item.handle, '@' + getRealUsername(item));
  const safeTitle = toText(item.title, '');
  const safeDesc = toText(item.desc || item.content, '');
  const safeSubtitle = toText(item.subtitle || '', '');
  const safeLocation = getLocationName(item.location || item.locationName);
  const safeType = toText(item.type, 'POST');
  const isArticle = safeType.toLowerCase() === 'article';
  const isMedia = safeType.toLowerCase() === 'media';
  const PREVIEW_LIMIT = 180;
  const isLongText = safeDesc.length > PREVIEW_LIMIT;
  const showText = expanded ? safeDesc : isLongText ? safeDesc.slice(0, PREVIEW_LIMIT) + '...' : safeDesc;
  const remainingChars = safeDesc.length - PREVIEW_LIMIT;
  const rawImgs = typeof item.images === 'string' ? [item.images] : (Array.isArray(item.images) ? item.images : []);
  const realImages = rawImgs.filter(Boolean).map(fixUrl);
  const videoThumb = getThumb(item);
  const hasVideo = !!(item.video || item.videoUri || item.videoUrl);
  const isShort = isShortPost(item);
  const isLongVideo = hasVideo && !isShort;
  const durationText = getVideoDuration(item);
  const likeCount = Number(item.likes || 0);
  const commentCount = Number(item.commentCount || item.commentsCount || item.comments || 0);
  const handleVideoPress = () => { if (isShort) { if (onOpenShorts) onOpenShorts(item); } else if (hasVideo) { if (onOpenLongVideo) onOpenLongVideo(item); else if (onOpenShorts) onOpenShorts(item); } };
  if (isArticle) {
    return (<View style={[styles.inlineCard, { backgroundColor: C.card, borderColor: C.border }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Pressable onPress={() => onOpenProfile && onOpenProfile(item)}><UserAvatar name={safeName} photo={item.photo} size={40} textSize={16} /></Pressable><Pressable onPress={() => onOpenProfile && onOpenProfile(item)} style={{ flex: 1 }}><Text style={[styles.name, { color: C.title }]}>{safeName}</Text><Text style={[styles.username, { color: C.sub }]}>{safeHandle} • {getTimeAgo(item)}</Text></Pressable><View style={[styles.badge, { backgroundColor: '#34C759', borderColor: '#34C759' }]}><Text style={[styles.badgeText, { color: '#fff' }]}>ARTICLE</Text></View><Pressable onPress={() => onMore(item)} hitSlop={10}><Ionicons name="ellipsis-horizontal" size={18} color={C.sub} /></Pressable></View>{videoThumb ? (<View style={{ marginTop: 12, borderRadius: 16, overflow: 'hidden' }}><Image source={{ uri: videoThumb }} style={{ width: '100%', height: 200, borderRadius: 16 }} resizeMode="cover" /></View>) : null}{safeTitle ? <Text style={{ color: C.title, fontSize: 19, fontWeight: '800', marginTop: 12, lineHeight: 25 }}>{safeTitle}</Text> : null}{safeSubtitle ? <Text style={{ color: C.purple, fontSize: 14, fontWeight: '600', marginTop: 6, lineHeight: 20 }}>{safeSubtitle}</Text> : null}{safeDesc ? <View><Text style={{ color: C.sub, fontSize: 15, lineHeight: 22, marginTop: 6 }}>{showText}</Text>{isLongText && <TouchableOpacity onPress={onToggleExpand}><Text style={{ color: C.purple, fontWeight: '800', marginTop: 4, fontSize: 14 }}>{expanded ? 'See Less ▲' : `See More... (${remainingChars} chars)`}</Text></TouchableOpacity>}</View> : null}<View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border }}><Pressable onPress={() => onLike(item.id)} disabled={likingId === String(item.id)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: likingId === String(item.id) ? 0.5 : 1 }}><Ionicons name={item.liked ? 'heart' : 'heart-outline'} size={22} color={item.liked ? '#FF3B30' : C.title} /><Text style={{ color: C.title, fontWeight: '700' }}>{likeCount}</Text></Pressable><Pressable onPress={() => onComment(item)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="chatbubble-outline" size={22} color={C.title} /><Text style={{ color: C.title, fontWeight: '700' }}>{commentCount}</Text></Pressable><Pressable onPress={() => onMore(item)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="share-outline" size={22} color={C.title} /><Text style={{ color: C.title, fontWeight: '700' }}>Share</Text></Pressable><Pressable onPress={() => onSave(item)} hitSlop={8} style={{ marginLeft: 'auto' }}><Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={22} color={isSaved ? C.purple : C.title} /></Pressable></View></View>);
  }
  return (<View style={[styles.inlineCard, { backgroundColor: C.card, borderColor: C.border }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Pressable onPress={() => onOpenProfile && onOpenProfile(item)}><UserAvatar name={safeName} photo={item.photo} size={40} textSize={16} /></Pressable><Pressable onPress={() => onOpenProfile && onOpenProfile(item)} style={{ flex: 1 }}><Text style={[styles.name, { color: C.title }]}>{safeName}</Text><Text style={[styles.username, { color: C.sub }]}>{safeHandle} • {getTimeAgo(item)}</Text></Pressable><View style={[styles.badge, { backgroundColor: '#111111', borderColor: C.border }]}><Text style={[styles.badgeText, { color: '#fff' }]}>{safeType.toUpperCase()}</Text></View><Pressable onPress={() => onMore(item)} hitSlop={10}><Ionicons name="ellipsis-horizontal" size={18} color={C.sub} /></Pressable></View>{safeTitle ? <Text style={{ color: C.title, fontSize: 17, fontWeight: '800', marginTop: 10, lineHeight: 22 }}>{safeTitle}</Text> : null}{safeLocation ? <Text style={{ color: C.purple, fontSize: 13, fontWeight: '700', marginTop: 4 }}>📍 {safeLocation}</Text> : null}{safeDesc ? <View><Text style={{ color: C.sub, fontSize: 14, lineHeight: 20, marginTop: 6 }}>{showText}</Text>{isLongText && <TouchableOpacity onPress={onToggleExpand}><Text style={{ color: C.purple, fontWeight: '800', marginTop: 4, fontSize: 14 }}>{expanded ? 'See Less ▲' : `See More... (${remainingChars} chars)`}</Text></TouchableOpacity>}</View> : null}{hasVideo ? (<Pressable onPress={handleVideoPress} style={{ marginTop: 12, position: 'relative', backgroundColor: '#000', borderRadius: 16, overflow: 'hidden' }}>{videoThumb ? <Image source={{ uri: videoThumb }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 16 }} resizeMode="cover" /> : <View style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 16, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="videocam" size={40} color="#555" /></View>}<View style={{ position: 'absolute', alignSelf: 'center', top: '42%', backgroundColor: 'rgba(0,0,0,0.6)', width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={28} color="#fff" /></View><View style={{ position: 'absolute', bottom: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{isShort ? 'SHORT • Tap to Watch' : 'VIDEO • Tap to Watch'}</Text></View>{durationText ? <View style={{ position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.85)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{durationText}</Text></View> : null}</Pressable>) : null}{realImages.length > 0 && !hasVideo && <MediaGrid images={realImages} onImage={onImage} crop={item.crop} />}{hasVideo ? (<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.border }}><Ionicons name="eye-outline" size={18} color={C.sub} /><Text style={{ color: C.sub, fontSize: 12, fontWeight: '600' }}>{getViewsText(item)}</Text><Text style={{ color: C.sub, fontSize: 12 }}>•</Text><Ionicons name="time-outline" size={16} color={C.sub} /><Text style={{ color: C.sub, fontSize: 12, fontWeight: '600' }}>{getUploadTimeText(item)}</Text><Pressable onPress={() => onMore(item)} style={{ marginLeft: 'auto', padding: 4 }} hitSlop={10}><Ionicons name="ellipsis-horizontal" size={18} color={C.sub} /></Pressable></View>) : null}{!isLongVideo ? (<View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: isMedia ? 14 : 10, paddingTop: isMedia ? 12 : 0, borderTopWidth: isMedia ? 1 : 0, borderTopColor: C.border }}><Pressable onPress={() => onLike(item.id)} disabled={likingId === String(item.id)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: likingId === String(item.id) ? 0.5 : 1 }}><Ionicons name={item.liked ? 'heart' : 'heart-outline'} size={22} color={item.liked ? '#FF3B30' : C.title} /><Text style={{ color: C.title, fontWeight: '700' }}>{likeCount}</Text></Pressable><Pressable onPress={() => onComment(item)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="chatbubble-outline" size={22} color={C.title} /><Text style={{ color: C.title, fontWeight: '700' }}>{commentCount}</Text></Pressable><Pressable onPress={() => onMore(item)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="share-outline" size={22} color={C.title} /><Text style={{ color: C.title, fontWeight: '700' }}>Share</Text></Pressable><Pressable onPress={() => onSave(item)} hitSlop={8} style={{ marginLeft: 'auto' }}><Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={22} color={isSaved ? C.purple : C.title} /></Pressable></View>) : null}</View>);
}

export default function HomeScreen({ route }) {
  const navigation = useNavigation();
  const { isDark, setIsDark, C: themeC, accent } = useTheme();
  const C = { ...themeC, bg: isDark ? '#050508' : '#FFFFFF', card: isDark ? '#12121A' : '#FFFFFF', cardUp: isDark ? '#1A1A26' : '#F2F2F7', border: isDark ? '#23232E' : '#E5E5EA', title: isDark ? '#FFFFFF' : '#111111', text: isDark ? '#FFFFFF' : '#111111', sub: isDark ? '#9C9CA8' : '#5A5A5E', purple: accent || themeC?.purple || '#7C3AED', lightPurple: isDark ? '#2E1A4A' : '#EDE9FE', purpleSoft: isDark ? '#2E1A4A' : '#EDE9FE', red: '#FF3B30', green: '#34C759' };
  const toggleTheme = useCallback(() => { setIsDark(!isDark); }, [isDark, setIsDark]);
  const [currentUser, setCurrentUser] = useState({ name: 'Nexo User', handle: '@nexo.user', photo: null });
  const [filter, setFilter] = useState('All');
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { width } = useWindowDimensions(); const isDesktop = width >= 768;
  const [showOptions, setShowOptions] = useState(false); const [selectedPost, setSelectedPost] = useState(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [fullImage, setFullImage] = useState(null);
  const [savedPosts, setSavedPosts] = useState(() => getSavedPosts().map(p => String(p.id)));
  const [hiddenPosts, setHiddenPosts] = useState([]);
  const slideAnim = useRef(new Animated.Value(-W * 0.8)).current;
  const [notifCount, setNotifCount] = useState(0);
  const likedIdsRef = useRef([]);
  const deviceIdRef = useRef('dev_unknown');
  const [likingId, setLikingId] = useState(null);
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  const prevViewsRef = useRef({});
  const bellClearedAtRef = useRef(0);
  // ✅ NEW - Views ko 1 baar hi bhejne ke liye - Double count nahi hoga
  const viewedInSessionRef = useRef(new Set());
  const viewingNowRef = useRef(new Set());
  const getBadgeText = (count) => { if (!count || count <= 0) return null; if (count > 99) return '99+'; return String(count); };
  const badgeText = getBadgeText(notifCount);
  useEffect(() => { const unsub = subscribeSaved((list) => { setSavedPosts((list || getSavedPosts()).map(p => String(p.id))); }); return () => unsub(); }, []);

  const refreshBellCount = useCallback(async () => {
    if (Date.now() - bellClearedAtRef.current < 3000) return;
    try {
      const myHandleLower = String(currentUserRef.current?.handle || '').replace('@','').toLowerCase();
      let localUnread = 0;
      try {
        const local = getLocalNotis ? getLocalNotis() : [];
        localUnread = (local || []).filter(n => { if (n.read || n.isRead || n.is_read) return false; const to = String(n.toUser || n.toUsername || '').replace('@','').toLowerCase(); if (to && myHandleLower && to !== myHandleLower) return false; return true; }).length;
      } catch {}
      let backendUnread = 0;
      try {
        const myHandle = String(currentUserRef.current?.handle || '').replace('@','');
        if (myHandle && myHandle.toLowerCase() !== 'nexo.user' && myHandle.toLowerCase() !== 'user') {
          const list = await getBackendNotis(myHandle);
          if (Array.isArray(list)) { backendUnread = list.filter(n => !(n.read || n.isRead || n.is_read)).length; }
        }
      } catch {}
      setNotifCount(Math.max(localUnread, backendUnread));
    } catch {}
  }, []);

  useEffect(() => {
    if (!subscribeNotifications) return;
    const unsub = subscribeNotifications((list) => {
      if (Date.now() - bellClearedAtRef.current < 3000) return;
      try {
        const myHandleLower = String(currentUserRef.current?.handle || '').replace('@','').toLowerCase();
        const c = (list || []).filter(n => { if (n.read || n.isRead) return false; const to = String(n.toUser || '').replace('@','').toLowerCase(); if (to && myHandleLower && to !== myHandleLower) return false; return true; }).length;
        if (c > 0) setNotifCount(prev => Math.max(prev, c));
      } catch {}
    });
    return () => { try { unsub && unsub(); } catch {} };
  }, []);

  useEffect(() => { refreshBellCount(); const t = setInterval(refreshBellCount, 5000); return () => clearInterval(t); }, [refreshBellCount]);

  // ✅ FIX - VIEWS CACHE - Sirf backup ke liye, backend hi jeetega
  const getCachedViewsMap = useCallback(async (ids) => {
    const map = {};
    for (const id of ids) {
      try {
        const v = await AsyncStorage.getItem(`nexo_views_cache_${id}`);
        if (v) map[String(id)] = Number(v) || 0;
      } catch {}
    }
    return map;
  }, []);

  // ✅ NEW - YOUTUBE / INSTAGRAM JAISA VIEW - Card dikhte hi 1 baar backend ko bhejega
  const sendViewToBackend = useCallback(async (postId) => {
    const pid = String(postId);
    if (!pid || viewedInSessionRef.current.has(pid) || viewingNowRef.current.has(pid)) return;
    // Sirf video wale ka view bhejo - photo / article ka view nahi ginte YouTube me bhi
    const post = feed.find(p => String(p.id) === pid);
    if (!post || !(post.video || post.videoUrl || post.videoUri)) return;
    viewedInSessionRef.current.add(pid);
    viewingNowRef.current.add(pid);
    try {
      const username = String(currentUserRef.current?.handle || '').replace('@','');
      const deviceId = deviceIdRef.current || await getDeviceId();
      // Owner bhi ginega - Owner ko skip mat karo, backend me bhi owner ko ginte hai
      const res = await fetch(`${BASE_URL}/api/posts/${pid}/view`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, user: username, from: username, deviceId, device_id: deviceId }),
      });
      const json = await res.json().catch(() => ({}));
      const newViews = Number(json?.views ?? json?.viewCount ?? json?.post?.views ?? json?.video?.views ?? 0);
      if (newViews > 0) {
        prevViewsRef.current[pid] = newViews;
        try { await AsyncStorage.setItem(`nexo_views_cache_${pid}`, String(newViews)); } catch {}
        setFeed(prev => prev.map(p => String(p.id) === pid ? { ...p, views: newViews, viewCount: newViews, viewsCount: newViews, totalViews: newViews } : p));
      }
    } catch {}
    finally { viewingNowRef.current.delete(pid); }
  }, [feed]);

  // ✅ NEW - FlatList ko batayega kaunsa card dikh raha hai
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    for (const v of (viewableItems || [])) {
      if (v?.isViewable && v?.item?.id) {
        // Thoda delay taaki scroll karte hue har card ka view na gine - 800ms ruka to hi view
        setTimeout(() => { sendViewToBackend(v.item.id); }, 800);
      }
    }
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60, minimumViewTime: 800 }).current;

  const loadUserAndFeed = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      deviceIdRef.current = await getDeviceId();
      let rawUser = null;
      for (const k of ['nexo_user', 'user', 'currentUser', 'nexoUser', 'loggedUser', 'authUser', 'profile']) {
        try { const v = await AsyncStorage.getItem(k); if (v) { const parsed = JSON.parse(v); const u = parsed?.user && typeof parsed.user === 'object' ? parsed.user : parsed; if (u?.username || u?.handle || u?.fullName || u?.name) { rawUser = u; break; } } } catch {}
      }
      let myHandle = '@nexo.user';
      if (rawUser) {
        const u = rawUser;
        const uname = u.username || u.handle || 'nexo.user';
        myHandle = '@' + String(uname).replace('@','');
        let rName = u.fullName || u.name || '';
        if (!rName || rName === 'Nexo User') rName = uname;
        const newUser = { name: rName, handle: myHandle, photo: fixUrl(u.photo || u.avatarUrl || u.avatar || null) };
        setCurrentUser(newUser);
        currentUserRef.current = newUser;
      }
      try { const v = await AsyncStorage.getItem('nexo_liked_posts_by_device'); if (v) likedIdsRef.current = JSON.parse(v); } catch {}
      const likedNow = likedIdsRef.current;
      const data = await getPosts();
      const rawList = data || [];
      const cacheMap = await getCachedViewsMap(rawList.map(p => String(p.id || p._id)));
      const cleaned = rawList.map(p => {
        const a = getAuthorObj(p);
        const rawThumb = p.thumbnailUrl || p.thumbnail || p.coverImage || p.cover || p.selectedCover || p.videoThumbnail || p.thumb || p.poster || p.preview || p.image || getFirstImage(p) || null;
        const thumb = rawThumb ? fixUrl(rawThumb) : null;
        let rawImages = [];
        if (typeof p.images === 'string' && p.images) rawImages = [p.images];
        else if (Array.isArray(p.images) && p.images.length > 0) rawImages = p.images;
        else if (rawThumb) rawImages = [rawThumb];
        const fixedImages = rawImages.filter(Boolean).map(fixUrl);
        const dur = Number(p.duration ?? p.durationSec ?? p.totalDuration ?? 0) || 0;
        const realName = getRealName(p);
        const realUser = getRealUsername(p);
        const likedBy = p.likedBy || p.likedUsers || p.likesBy || [];
        // ✅ LIKE FIX - deviceId + username dono se check, @ hatake
        const myNameClean = myHandle.replace('@','').toLowerCase();
        const likedFromBackend = Array.isArray(likedBy) ? likedBy.map(x => String(x).toLowerCase()).includes(deviceIdRef.current.toLowerCase()) || likedBy.map(x => String(x).toLowerCase()).includes('user:' + myNameClean) || likedBy.map(x => String(x).toLowerCase()).includes(myNameClean) : (p.liked === true);
        const isLiked = likedFromBackend || likedNow.map(String).includes(String(p.id));
        let likeNum = Number(p.likes ?? p.likeCount ?? p.likesCount ?? 0);
        const pid = String(p.id || p._id);
        const backendViews = getViewsNum(p);
        const prevViews = Number(prevViewsRef.current[pid] || 0);
        const cachedViews = Number(cacheMap[pid] || 0);
        // ✅ Backend jeetega - Backend 0 bhejega to bhi cache wala rahega, par backend ka naya bada number aate hi wahi dikhega
        const finalViews = Math.max(backendViews, prevViews, cachedViews);
        prevViewsRef.current[pid] = finalViews;
        return { ...p, createdAt: p.createdAt ?? p.created_at ?? p.postedAt ?? p.time ?? null, created_at: p.created_at ?? p.createdAt ?? p.postedAt ?? null, views: finalViews, viewCount: finalViews, viewsCount: finalViews, totalViews: finalViews, crop: p.crop || p.cropRatio || p.ratio || '1:1', images: fixedImages, thumbnail: thumb, thumbnailUrl: thumb, cover: thumb, coverImage: thumb, image: thumb || fixedImages[0] || null, selectedCover: thumb, video: fixUrl(p.video || p.videoUrl || p.videoUri || null), videoUrl: fixUrl(p.videoUrl || p.video || p.videoUri || null), videoUri: fixUrl(p.videoUri || p.video || p.videoUrl || null), photo: fixUrl(p.photo || p.avatar || p.userPhoto || a?.photo || a?.avatar || null), duration: dur, durationSec: dur, totalDuration: dur, location: getLocationName(p?.location || p?.locationName), locationName: getLocationName(p?.location || p?.locationName), title: toText(p?.title, ''), desc: toText(p?.desc || p?.content, ''), content: toText(p?.content || p?.desc, ''), subtitle: toText(p?.subtitle || '', ''), name: realName, fullName: realName, handle: '@' + realUser, username: realUser, liked: isLiked, likes: likeNum, };
      });
      const onlyHomePosts = cleaned.filter(p => !isShortPost(p));
      setFeed(onlyHomePosts);
    } catch { setFeed([]); }
    setLoading(false); setRefreshing(false);
  }, [getCachedViewsMap]);

  useFocusEffect(useCallback(() => {
    (async () => {
      try {
        const cached = await getCachedViewsMap(feed.map(p => String(p.id)));
        let changed = false;
        const next = feed.map(p => { const cv = cached[String(p.id)] || 0; if (cv > getViewsNum(p)) { changed = true; return { ...p, views: cv, viewCount: cv, viewsCount: cv, totalViews: cv }; } return p; });
        if (changed) setFeed(next);
      } catch {}
    })();
    if (route?.params?.updatedPostId && typeof route?.params?.updatedViews === 'number') {
      const pid = String(route.params.updatedPostId);
      const uv = Number(route.params.updatedViews);
      if (!isNaN(uv)) {
        prevViewsRef.current[pid] = Math.max(Number(prevViewsRef.current[pid] || 0), uv);
        setFeed(prev => prev.map(p => String(p.id) === pid ? { ...p, views: Math.max(getViewsNum(p), uv), viewCount: Math.max(getViewsNum(p), uv), viewsCount: Math.max(getViewsNum(p), uv) } : p));
      }
    }
    loadUserAndFeed();
    if (route?.params?.cleared) { setNotifCount(0); bellClearedAtRef.current = Date.now(); } else { refreshBellCount(); }
  }, [loadUserAndFeed, refreshBellCount, route?.params?.updatedPostId, route?.params?.updatedViews, route?.params?.cleared]));
  useEffect(() => { Animated.timing(slideAnim, { toValue: showSidebar ? 0 : -W * 0.8, duration: 250, useNativeDriver: true }).start(); }, [showSidebar]);
  const goToLongVideo = useCallback((item) => {
    const thumb = getThumb(item);
    const dur = Number(item.duration ?? item.durationSec ?? item.totalDuration ?? 0) || 0;
    const v = getViewsNum(item);
    const postToSend = { ...item, thumbnail: thumb, thumbnailUrl: thumb, cover: thumb, duration: dur, durationSec: dur, views: v, viewCount: v, viewsCount: v, totalViews: v };
    // ✅ Video kholte hi view bhejo - Owner bhi ginega
    sendViewToBackend(item.id);
    navigation.navigate('VideoDetail', { post: postToSend, videoId: item.id, videoUrl: item.video || item.videoUri || item.videoUrl, videoUri: item.video || item.videoUri || item.videoUrl, thumbnail: thumb, cover: thumb, selectedCover: thumb, duration: dur, durationSec: dur, totalDuration: dur, title: item.title, name: item.name, handle: item.handle, isDark: isDark, views: v, viewCount: v, createdAt: item.createdAt || item.created_at || item.postedAt || item.time });
  }, [navigation, isDark, sendViewToBackend]);
  const goToShorts = useCallback((item) => {
    const cleanVideo = { ...item, location: getLocationName(item?.location || item?.locationName), caption: toText(item?.caption || item?.title || item?.desc, ''), title: toText(item?.title || item?.caption, ''), video: item?.video || item?.videoUri || item?.videoUrl || '', videoUri: item?.video || item?.videoUri || item?.videoUrl || '' };
    sendViewToBackend(item.id);
    navigation.navigate('Shorts', { newVideo: cleanVideo, initialVideo: cleanVideo, uploadedVideo: cleanVideo, startIndex: 0, index: 0 });
  }, [navigation, sendViewToBackend]);
  const goToProfile = useCallback((item) => { navigation.navigate('UserProfile', { userId: (toText(item.handle, '@user')).replace('@', ''), username: item.handle, name: item.name, avatarColor: getAvatarColor(item.name), avatarText: (toText(item.name, 'A')).charAt(0).toUpperCase(), photo: item.photo || null, isDark: isDark, from: 'Home' }); }, [navigation, isDark]);
  const goToComments = useCallback((item) => { navigation.navigate('PostComments', { post: item, postId: item.id, postTitle: item.title, postType: item.type, isDark: isDark, currentUser: currentUserRef.current, currentName: currentUserRef.current.name, currentHandle: currentUserRef.current.handle, currentPhoto: currentUserRef.current.photo }); }, [navigation, isDark]);
  const onFilterChange = (f) => { if (f === filter) return; setFilter(f); setHiddenPosts([]); setExpanded({}); };
  // ✅ LIKE FIX - @ hatake bhejo, deviceId pakka bhejo, backend wala count hi dikhao
  const handleLike = async (id) => {
    if (likingId) return;
    const post = feed.find(p => String(p.id) === String(id));
    if (!post) return;
    const wasLiked = !!post.liked;
    const willLike = !wasLiked;
    setLikingId(String(id));
    if (willLike) { likedIdsRef.current = [...new Set([...likedIdsRef.current, String(id)])]; } else { likedIdsRef.current = likedIdsRef.current.filter(x => String(x) !== String(id)); }
    try { await AsyncStorage.setItem('nexo_liked_posts_by_device', JSON.stringify(likedIdsRef.current)); } catch {}
    setFeed(prev => prev.map(p => String(p.id) === String(id) ? { ...p, liked: willLike, likes: Math.max(0, (p.likes || 0) + (willLike ? 1 : -1)) } : p));
    try {
      const cleanHandle = String(currentUserRef.current.handle || '').replace('@','');
      const res = await likePost(id, cleanHandle, willLike, deviceIdRef.current);
      const newLikes = Number(res?.likes ?? res?.likeCount ?? res?.post?.likes);
      if (!isNaN(newLikes) && newLikes >= 0) { setFeed(prev => prev.map(p => String(p.id) === String(id) ? { ...p, likes: newLikes, liked: res?.liked ?? willLike } : p)); }
    } catch {}
    if (willLike && post.handle !== currentUserRef.current.handle) { try { await notifyLiked({ fromName: currentUserRef.current.name, fromUsername: currentUserRef.current.handle, toUsername: post.handle, postId: post.id, postTitle: post.title, postType: 'photo', postImage: post.image || (post.images ? post.images[0] : null), from: 'Home' }); } catch {} }
    setTimeout(() => setLikingId(null), 400);
  };
  const SIDEBAR = [
    { icon: 'home', label: 'Home', go: 'Home' },
    { icon: 'play-circle-outline', label: 'Shorts', go: 'Shorts' },
    { icon: 'bookmark-outline', label: 'Saved Posts', go: 'SavedPosts' },
    { icon: 'chatbubble-outline', label: 'Messages', go: 'ChatScreen' },
    { icon: 'settings-outline', label: 'Settings', go: 'ProfileSetting', altGo: ['ProfileSetting','ProfileSettings','Settings','Setting','ProfileSettingScreen'] },
    { icon: 'color-palette-outline', label: 'Appearance', go: 'AppearanceInfinity', badge: 'NEW' },
    { icon: 'layers-outline', label: 'Design System', go: 'DesignSystem', badge: 'v1.0' },
    { icon: 'person-outline', label: 'Profile', go: 'Profile' },
    { icon: 'help-circle-outline', label: 'Help & Support', go: 'HelpSupport', altGo: ['HelpSupport','Help','HelpSupportScreen','Support','HelpAndSupport'] },
    { icon: 'cash-outline', label: 'Monetization', go: 'Monetization', badge: 'SOON' },
    { icon: 'megaphone-outline', label: 'Ads Manager', go: 'AdsManager', badge: 'EARN' },
    { icon: 'gift-outline', label: 'Earn Rewards', go: 'EarnRewards', badge: '₹10', isNexoN: true, isEarn: true },
  ];
  const safeNavigate = (s) => { try { const state = navigation.getState ? navigation.getState() : null; const names = state?.routeNames || []; const candidates = s.altGo || [s.go]; for (const name of candidates) { if (names.length === 0 || names.includes(name)) { navigation.navigate(name, { isDark: isDark }); return true; } } return false; } catch { return false; } };
  const onSidebarPress = (s) => { setShowSidebar(false); setTimeout(() => { if (s.go === 'EarnRewards' || s.go === 'AdsManager') { Alert.alert('Coming Soon 🚀', `${s.label} next update me aayega. Thoda wait karo.`); return; } if (s.go === 'Monetization') { Alert.alert('Coming Soon 🚀', 'Monetization next update me start hoga. Thoda wait karo.'); return; } const ok = safeNavigate(s); if (!ok) Alert.alert('Coming Soon', `${s.label} screen App.js me add karo.`); }, 200); };
  const onBellPress = async () => { setNotifCount(0); bellClearedAtRef.current = Date.now(); navigation.navigate('HomeNotification', { from: 'Home', count: notifCount, isDark: isDark }); };
  const getPostLink = (post) => `https://nexo.app/post/${post?.id || 'post'}`;
  const handleSharePost = async () => { const post = selectedPost; setShowOptions(false); if (!post) return; try { await Share.share({ message: `${toText(post.title, '')}\n${toText(post.desc, '').slice(0, 100)}\n${getPostLink(post)}` }); } catch {} };
  const handleCopyLink = async () => { const post = selectedPost; setShowOptions(false); if (!post) return; await Clipboard.setStringAsync(getPostLink(post)); Alert.alert('Link Copied', 'Post link copy ho gaya'); };
  // ✅ SAVE FIX - Local + Backend dono me save hoga
  const handleSavePost = async () => { const post = selectedPost; setShowOptions(false); if (!post) return; const nowSaved = toggleSave(post); setSavedPosts(getSavedPosts().map(p => String(p.id))); try { const myHandle = String(currentUserRef.current?.handle || '').replace('@',''); await fetch(`${BASE_URL}/api/users/${myHandle}/saved`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId: post.id, willSave: nowSaved }) }); } catch {} Alert.alert(nowSaved ? 'Saved' : 'Unsaved', nowSaved ? 'Post save ho gaya.' : 'Post unsave kar diya'); };
  const handleCardSave = async (item) => { if (!item) return; const nowSaved = toggleSave(item); setSavedPosts(getSavedPosts().map(p => String(p.id))); try { const myHandle = String(currentUserRef.current?.handle || '').replace('@',''); await fetch(`${BASE_URL}/api/users/${myHandle}/saved`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId: item.id, willSave: nowSaved }) }); } catch {} };
  const handleReportPost = async () => { const post = selectedPost; setShowOptions(false); if (!post) return; navigation.navigate('Report', { type: 'post', postId: post.id, name: post.name, username: post.handle, isDark: isDark }); };
  const handleHidePost = () => { const post = selectedPost; setShowOptions(false); if (!post) return; setHiddenPosts(p => [...p, post.id]); Alert.alert('Hidden', 'Ye post hide kar diya gaya', [{ text: 'Undo', onPress: () => setHiddenPosts(p => p.filter(x => x !== post.id)) }, { text: 'OK' }]); };
  const filters = ['All', 'Media', 'Long', 'Article'];
  const visibleFeed = feed.filter(p => !hiddenPosts.includes(p.id)).filter(p => !isShortPost(p)).filter(p => { if (filter === 'All') return true; return (p.type || '').toLowerCase() === filter.toLowerCase(); });
  const renderItem = ({ item }) => { return <UnifiedPostCard item={item} C={C} isSaved={savedPosts.includes(String(item.id))} onLike={handleLike} likingId={likingId} onComment={goToComments} onMore={(it) => { setSelectedPost(it); setShowOptions(true); }} onSave={handleCardSave} onImage={(idx) => setFullImage({ images: (item.images || [item.image]).filter(Boolean).map(fixUrl), index: idx })} expanded={!!expanded[item.id]} onToggleExpand={() => setExpanded(p => ({ ...p, [item.id]: !p[item.id] }))} onOpenLongVideo={(it) => goToLongVideo(it)} onOpenShorts={(it) => goToShorts(it)} onOpenProfile={goToProfile} />; };
  const EmptyHome = () => (<View style={{ alignItems: 'center', paddingHorizontal: 24, paddingTop: 60 }}><NexoNLogo size={72} /><Text style={{ color: C.title, fontSize: 20, fontWeight: '900', marginTop: 18, textAlign: 'center' }}>Welcome, {currentUser.name}! 👋</Text><Text style={{ color: C.sub, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 8 }}>Abhi koi Post nahi hai.{'\n'}Yeh tera Real Nexo hai - koi nakli post nahi.</Text><TouchableOpacity onPress={() => navigation.navigate('Upload', { isDark: isDark })} style={{ backgroundColor: C.purple, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 8 }}><Ionicons name="add" size={20} color="#fff" /><Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>Pehla Post Banao</Text></TouchableOpacity><Text style={{ color: C.sub, fontSize: 12, marginTop: 12 }}>Post karte hi yahi dikhega • {API_URL}</Text></View>);
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}><View style={[styles.wrapper, { backgroundColor: C.bg }, isDesktop ? styles.wrapperDesktop : null]}><View style={[styles.container, { backgroundColor: C.bg }, isDesktop ? { ...styles.containerDesktop, borderColor: C.border } : null]}>
      <View style={[styles.topHeader, { borderBottomColor: C.border, backgroundColor: C.bg }]}><Pressable onPress={() => setShowSidebar(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><NexoNLogo size={30} /><Text style={[styles.logo, { color: C.title }]}>Nexo</Text></Pressable><View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}><Pressable onPress={toggleTheme} hitSlop={8}><Ionicons name={isDark ? 'sunny' : 'moon'} size={24} color={isDark ? '#FFC107' : C.title} /></Pressable><Pressable onPress={onBellPress} style={{ position: 'relative', padding: 4 }} hitSlop={8}><Ionicons name={notifCount > 0 ? 'notifications' : 'notifications-outline'} size={26} color={C.title} />{badgeText ? (<View style={styles.notifBadge}><Text style={styles.notifBadgeText}>{badgeText}</Text></View>) : null}</Pressable><Pressable onPress={async () => { navigation.navigate('Search', { isDark: isDark }); }}><Ionicons name="search-outline" size={26} color={C.title} /></Pressable></View></View>
      <View style={{ paddingTop: 10 }}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}>{filters.map(f => (<TouchableOpacity key={f} onPress={() => onFilterChange(f)} style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: filter === f ? C.purple : C.card }}><Text style={{ fontSize: 13, fontWeight: '700', color: filter === f ? '#fff' : C.title }}>{f === 'All' ? 'All Posts' : f}</Text></TouchableOpacity>))}</ScrollView></View>
      {loading ? <ActivityIndicator color={C.purple} style={{ marginTop: 40 }} /> : (<FlatList data={visibleFeed} renderItem={renderItem} keyExtractor={i => String(i.id)} showsVerticalScrollIndicator={false} refreshing={refreshing} onRefresh={() => { setRefreshing(true); viewedInSessionRef.current.clear(); loadUserAndFeed(true); }} ListEmptyComponent={<EmptyHome />} ListFooterComponent={<View style={{ height: 20 }} />} onViewableItemsChanged={onViewableItemsChanged} viewabilityConfig={viewabilityConfig} />)}
      <View style={[styles.bottomTabs, { borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.bg }]}><Pressable onPress={() => navigation.navigate('Home', { isDark: isDark })}><Ionicons name="home" size={26} color={C.purple} /></Pressable><Pressable onPress={() => navigation.navigate('Shorts', { isDark: isDark })}><Ionicons name="play-circle-outline" size={26} color={C.sub} /></Pressable><Pressable style={[styles.tabPlus, { backgroundColor: C.purple }]} onPress={async () => { navigation.navigate('Upload', { isDark: isDark }); }}><Ionicons name="add" size={28} color="white" /></Pressable><Pressable onPress={async () => { navigation.navigate('ChatScreen', { isDark: isDark }); }}><Ionicons name="chatbubble-outline" size={24} color={C.sub} /></Pressable><Pressable onPress={async () => { navigation.navigate('Profile', { isDark: isDark }); }}><Ionicons name="person-outline" size={24} color={C.sub} /></Pressable></View>
    </View></View>
      <Modal visible={showSidebar} transparent animationType="none" onRequestClose={() => setShowSidebar(false)}><Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={() => setShowSidebar(false)}><Animated.View style={{ width: W * 0.8, height: '100%', backgroundColor: C.card, padding: 20, transform: [{ translateX: slideAnim }] }}><Pressable onPress={(e) => e.stopPropagation()}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: C.border }}><UserAvatar name={currentUser.name} photo={currentUser.photo} size={48} /><View><Text style={{ color: C.title, fontWeight: '800', fontSize: 16 }}>{currentUser.name}</Text><Text style={{ color: C.sub, fontSize: 12 }}>{currentUser.handle}</Text></View><Pressable onPress={() => setShowSidebar(false)} style={{ marginLeft: 'auto' }}><Ionicons name="close" size={24} color={C.title} /></Pressable></View><FlatList data={SIDEBAR} keyExtractor={s => s.label} showsVerticalScrollIndicator={false} renderItem={({ item: s }) => { if (s.isNexoN) { return (<Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, paddingHorizontal: 8, borderRadius: 10, backgroundColor: C.purpleSoft || C.lightPurple, borderWidth: 1, borderColor: C.purple, marginBottom: 4 }} onPress={() => onSidebarPress(s)}><NexoNLogo size={28} /><View style={{ flex: 1 }}><Text style={{ color: C.title, fontSize: 15, fontWeight: '800' }}>{s.label}</Text><Text style={{ color: C.sub, fontSize: 11 }}>Video Dekho, Coin Kamao</Text></View><View style={{ backgroundColor: C.purple, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 }}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>{s.badge}</Text></View><Ionicons name="chevron-forward" size={16} color={C.sub} /></Pressable>); } return (<Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, paddingHorizontal: 8, borderRadius: 10 }} onPress={() => onSidebarPress(s)}><Ionicons name={s.icon} size={24} color={C.title} /><Text style={{ color: C.title, fontSize: 15, fontWeight: '600' }}>{s.label}</Text>{s.badge ? <View style={{ backgroundColor: s.go === 'AppearanceInfinity' ? C.purple : s.go === 'AdsManager' ? C.green : s.go === 'Monetization' ? '#F59E0B' : '#007AFF', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, marginLeft: 'auto' }}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>{s.badge}</Text></View> : <Ionicons name="chevron-forward" size={16} color={C.sub} style={{ marginLeft: 'auto' }} />}</Pressable>); }} /></Pressable></Animated.View></Pressable></Modal>
      <Modal visible={!!fullImage} transparent animationType="fade" onRequestClose={() => setFullImage(null)}><SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}><View style={{ flex: 1, justifyContent: 'center' }}><Pressable style={{ position: 'absolute', top: 10, right: 20, zIndex: 10 }} onPress={() => setFullImage(null)}><Ionicons name="close" size={30} color="#fff" /></Pressable>{fullImage && <FlatList data={fullImage.images} horizontal pagingEnabled initialScrollIndex={fullImage.index} showsHorizontalScrollIndicator={false} keyExtractor={(u, i) => i.toString()} renderItem={({ item: img }) => (<View style={{ width: W, height: 500, justifyContent: 'center' }}><Image source={{ uri: img }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /></View>)} />}</View></SafeAreaView></Modal>
      <Modal visible={showOptions} transparent animationType="fade" onRequestClose={() => setShowOptions(false)}><Pressable style={styles.overlay} onPress={() => setShowOptions(false)}><Pressable style={[styles.sheet, { backgroundColor: C.cardUp }]} onPress={() => { }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: C.border }}><Ionicons name="paper-plane-outline" size={24} color={C.title} /><Text style={{ color: C.title, fontSize: 18, fontWeight: '800' }}>Share Post</Text></View><Pressable style={styles.optRow} onPress={handleSharePost}><Ionicons name="paper-plane-outline" size={22} color={C.title} /><Text style={[styles.optText, { color: C.title }]}>Share Post</Text></Pressable><View style={[styles.optDivider, { backgroundColor: C.border }]} /><Pressable style={styles.optRow} onPress={handleCopyLink}><Ionicons name="link-outline" size={22} color={C.title} /><Text style={[styles.optText, { color: C.title }]}>Copy Link</Text></Pressable><View style={[styles.optDivider, { backgroundColor: C.border }]} /><Pressable style={styles.optRow} onPress={handleSavePost}><Ionicons name="bookmark-outline" size={22} color={C.title} /><Text style={[styles.optText, { color: C.title }]}>Save Post</Text></Pressable><View style={[styles.optDivider, { backgroundColor: C.border }]} /><Pressable style={styles.optRow} onPress={handleReportPost}><Ionicons name="flag-outline" size={22} color={C.title} /><Text style={[styles.optText, { color: C.title }]}>Report Post</Text></Pressable><View style={[styles.optDivider, { backgroundColor: C.border }]} /><Pressable style={styles.optRow} onPress={handleHidePost}><Ionicons name="eye-off-outline" size={22} color={C.title} /><Text style={[styles.optText, { color: C.title }]}>Hide Post</Text></Pressable></Pressable><View style={styles.cancelWrap}><Pressable style={[styles.cancelBtn, { backgroundColor: C.card, borderColor: '#FF3B30' }]} onPress={() => setShowOptions(false)}><Text style={styles.cancelText}>Cancel</Text></Pressable></View></Pressable></Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1 }, wrapper: { flex: 1 }, wrapperDesktop: { alignItems: 'center' }, container: { flex: 1, width: '100%' }, containerDesktop: { width: 390, borderWidth: 1, borderRadius: 32, overflow: 'hidden' },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 }, logo: { fontSize: 22, fontWeight: 'bold' },
  notifBadge: { position: 'absolute', top: -4, right: -6, backgroundColor: '#FF3B30', minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: '#000', zIndex: 10 },
  notifBadgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  inlineCard: { padding: 14, borderRadius: 20, marginHorizontal: 8, marginTop: 8, marginBottom: 12, borderWidth: 1 }, name: { fontSize: 17, fontWeight: '800' }, username: { fontSize: 12, marginTop: 1 }, badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 }, badgeText: { fontSize: 10, fontWeight: '800' },
  bottomTabs: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1 }, tabPlus: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', padding: 12 }, sheet: { borderRadius: 16, overflow: 'hidden' }, optRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 18 }, optText: { fontSize: 15, fontWeight: '500' }, optDivider: { height: 0.5 }, cancelWrap: { marginTop: 12, marginBottom: 10 }, cancelBtn: { height: 52, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1 }, cancelText: { color: '#FF3B30', fontWeight: '700', fontSize: 16 },
});