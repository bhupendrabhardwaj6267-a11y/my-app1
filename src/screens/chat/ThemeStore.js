// src/screens/chat/ThemeStore.js - 100% SAFE - FIXED
export const THEMES = [
  { id: 'purple', name: 'Purple', color: '#B026A0', bubble: '#B026A0', bubbleText: '#FFFFFF' },
  { id: 'blue', name: 'Ocean', color: '#007AFF', bubble: '#007AFF', bubbleText: '#FFFFFF' },
  { id: 'green', name: 'Forest', color: '#34C759', bubble: '#34C759', bubbleText: '#FFFFFF' },
  { id: 'orange', name: 'Sunset', color: '#FF9500', bubble: '#FF9500', bubbleText: '#FFFFFF' },
  { id: 'red', name: 'Rose', color: '#FF3B30', bubble: '#FF3B30', bubbleText: '#FFFFFF' },
  { id: 'pink', name: 'Pink', color: '#FF2D92', bubble: '#FF2D92', bubbleText: '#FFFFFF' },
];

let currentId = 'purple';
let currentMode = 'dark';
let listeners = [];

function buildTheme() {
  const found = THEMES.find(t => t.id === currentId) || THEMES[0];
  const isDark = currentMode === 'dark';
  return {
    ...found,
    id: found.id,
    name: found.name,
    mode: currentMode,
    isDark,
    bg: isDark ? '#000000' : '#EDEDED',
    card: isDark ? '#1C1C1E' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#000000',
    sub: '#888888',
    color: found.color,
    bubble: found.bubble,
    bubbleText: found.bubbleText,
    inBubble: isDark ? '#2A2A2E' : '#FFFFFF',
    inBubbleText: isDark ? '#FFFFFF' : '#000000',
  };
}

export function getTheme() { return buildTheme(); }

export function setTheme(idOrObject, mode) {
  // Dono tareeka chalega - setTheme('blue','dark') ya setTheme({...})
  if (typeof idOrObject === 'string') {
    currentId = idOrObject;
    if (mode) currentMode = mode;
  } else if (idOrObject && typeof idOrObject === 'object') {
    if (idOrObject.id) currentId = idOrObject.id;
    if (idOrObject.mode) currentMode = idOrObject.mode;
    if (mode) currentMode = mode;
  }
  const t = buildTheme();
  listeners.forEach(fn => { try { fn(t); } catch (e) {} });
  return t;
}

export function subscribe(fn) {
  listeners.push(fn);
  return () => { listeners = listeners.filter(x => x !== fn); };
}
