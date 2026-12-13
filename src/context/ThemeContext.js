// FILE: src/context/ThemeContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
const ThemeContext = createContext();
export function ThemeProvider({ children }) {
  const [isDark, setIsDarkState] = useState(true);
  const [accent, setAccentState] = useState('#7C3AED');
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem('nexo_theme');
        const a = await AsyncStorage.getItem('nexo_accent');
        if (s) setIsDarkState(s === 'dark');
        if (a) setAccentState(a);
      } catch {}
    })();
  }, []);
  const setIsDark = async (val) => {
    const next = typeof val === 'function' ? val(isDark) : val;
    if (typeof next !== 'boolean') return;
    setIsDarkState(next);
    await AsyncStorage.setItem('nexo_theme', next ? 'dark' : 'light');
  };
  const toggleTheme = async (dark) => {
    const next = typeof dark === 'boolean' ? dark : !isDark;
    await setIsDark(next);
  };
  const changeAccent = async (c) => { setAccentState(c); await AsyncStorage.setItem('nexo_accent', c); };
  const C = isDark
    ? { bg: '#050508', card: '#12121A', border: '#23232E', purple: accent, text: '#FFFFFF', sub: '#9C9CA8' }
    : { bg: '#FFFFFF', card: '#F2F2F7', border: '#E5E5EA', purple: accent, text: '#111111', sub: '#5A5A5E' };
  return <ThemeContext.Provider value={{ isDark, dark: isDark, darkMode: isDark, mode: isDark ? 'dark' : 'light', theme: isDark ? 'dark' : 'light', C, colors: C, accent, purple: accent, setIsDark, toggleTheme, setAccent: changeAccent, changeAccent }}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
