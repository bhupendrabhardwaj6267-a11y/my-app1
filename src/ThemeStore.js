// ThemeStore.js - GLOBAL THEME + ACCENT + FONT - Nexo International
import AsyncStorage from '@react-native-async-storage/async-storage';

let isDark = true;
let accent = '#7C3AED'; // Default Purple
let fontSize = 'Medium'; // Small, Medium, Large, XLarge
let chatBg = 'Default';
let themeMode = 'Dark'; // Light, Dark, System

const listeners = new Set();
const accentListeners = new Set();

export const ACCENTS = [
  { name: 'Nexo Purple', value: '#7C3AED' },
  { name: 'Ocean Blue', value: '#0EA5E9' },
  { name: 'Emerald', value: '#10B981' },
  { name: 'Sunset Orange', value: '#F97316' },
  { name: 'Rose Pink', value: '#EC4899' },
  { name: 'Crimson Red', value: '#EF4444' },
  { name: 'Golden', value: '#EAB308' },
];

export const CHAT_BGS = ['Default', 'Midnight', 'Ocean', 'Sunset', 'Forest'];
export const FONT_SIZES = ['Small', 'Medium', 'Large', 'XLarge'];

// --- Getters ---
export const getTheme = () => isDark;
export const getAccent = () => accent;
export const getFontSize = () => fontSize;
export const getChatBg = () => chatBg;
export const getThemeMode = () => themeMode;

// Font Scale - Pura app isse size lega
export const getFontScale = () => {
  if (fontSize === 'Small') return 0.9;
  if (fontSize === 'Large') return 1.12;
  if (fontSize === 'XLarge') return 1.25;
  return 1;
};

// --- Setters - Sab jagah update hoga ---
export async function setTheme(v) {
  isDark = v; themeMode = v ? 'Dark' : 'Light';
  listeners.forEach(cb => cb(v));
  try { await AsyncStorage.setItem('nexo_theme', v ? 'dark' : 'light'); } catch(e) {}
}
export async function setThemeMode(mode) {
  themeMode = mode;
  if (mode !== 'System') setTheme(mode === 'Dark');
  else setTheme(true); // System pe abhi Dark rakha hai
  try { await AsyncStorage.setItem('nexo_theme_mode', mode); } catch(e) {}
}
export async function setAccent(color) {
  accent = color;
  accentListeners.forEach(cb => cb(color));
  listeners.forEach(cb => cb(isDark)); // Sabko refresh karne ke liye
  try { await AsyncStorage.setItem('nexo_accent', color); } catch(e) {}
}
export async function setFontSize(size) {
  fontSize = size;
  listeners.forEach(cb => cb(isDark));
  try { await AsyncStorage.setItem('nexo_font', size); } catch(e) {}
}
export async function setChatBg(bg) {
  chatBg = bg;
  listeners.forEach(cb => cb(isDark));
  try { await AsyncStorage.setItem('nexo_chatbg', bg); } catch(e) {}
}

// --- Load Saved - App khulte hi purana colour wapas ---
export async function loadTheme() {
  try {
    const t = await AsyncStorage.getItem('nexo_theme');
    const a = await AsyncStorage.getItem('nexo_accent');
    const f = await AsyncStorage.getItem('nexo_font');
    const c = await AsyncStorage.getItem('nexo_chatbg');
    const m = await AsyncStorage.getItem('nexo_theme_mode');
    if (t) isDark = t === 'dark';
    if (a) accent = a;
    if (f) fontSize = f;
    if (c) chatBg = c;
    if (m) themeMode = m;
  } catch(e) {}
}

export function subscribeTheme(cb) { listeners.add(cb); return () => listeners.delete(cb); }
export function subscribeAccent(cb) { accentListeners.add(cb); return () => accentListeners.delete(cb); }

// --- GLOBAL COLORS - Ab sab file yahi se colour legi ---
export function getColors(dark) {
  const d = dark ?? isDark;
  const scale = getFontScale();
  return {
    bg: d ? '#000000' : '#F2F2F7',
    card: d ? '#1C1C1E' : '#FFFFFF',
    text: d ? '#FFFFFF' : '#000000',
    sub: d ? '#A1A1AA' : '#6B7280',
    border: d ? '#2C2C2E' : '#E5E7EB',
    accent: accent, // 🔥 Yahi global hai - jaha bhi C.accent use hoga waha badlega
    accentLight: accent + '22',
    accentDark: accent,
    purple: accent, // Purane code ke liye - taaki purana code na toote
    fontScale: scale,
    chatBg: chatBg,
    isDark: d,
  };
}
