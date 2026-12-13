import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(true);
  const [accent, setAccent] = useState('#7C3AED');

  // App khulte hi saved theme le aao
  useEffect(() => {
    (async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('nexo_theme');
        const savedAccent = await AsyncStorage.getItem('nexo_accent');
        if (savedTheme) setIsDark(savedTheme === 'dark');
        if (savedAccent) setAccent(savedAccent);
      } catch {}
    })();
  }, []);

  // Kahi se bhi badlo, sab jagah badlega
  const toggleTheme = async (dark) => {
    setIsDark(dark);
    await AsyncStorage.setItem('nexo_theme', dark ? 'dark' : 'light');
  };

  const changeAccent = async (color) => {
    setAccent(color);
    await AsyncStorage.setItem('nexo_accent', color);
  };

  // ✅ Real Colour - Yahi ek jagah se poora app chalega
  const C = isDark
    ? { bg: '#050508', card: '#12121A', cardUp: '#1A1A26', border: '#23232E', purple: accent, lightPurple: '#1E1B2E', title: '#FFFFFF', sub: '#9C9CA8', red: '#FF3B30', green: '#34C759' }
    : { bg: '#FFFFFF', card: '#F2F2F7', cardUp: '#FFFFFF', border: '#E5E5EA', purple: accent, lightPurple: '#F3EFFC', title: '#000000', sub: '#6B6B70', red: '#FF3B30', green: '#34C759' };

  return (
    <ThemeContext.Provider value={{ isDark, setIsDark: toggleTheme, accent, setAccent: changeAccent, C }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
