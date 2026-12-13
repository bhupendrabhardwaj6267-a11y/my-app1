// LanguageContext.js - Ek baar banao, pure app me kaam karega
import React, { createContext, useContext, useState } from 'react';

const LanguageContext = createContext();

export const translations = {
  en: { skip: 'Skip', next: 'Next', share: 'Share', yourWorld: 'Your World', whoMatter: 'Who Matter.', desc1: 'Share your moments, ideas and', desc2: 'creativity with the world.', tagline: 'WHERE THE WORLD CONNECTS' },
  hi: { skip: 'Chhodein', next: 'Aage', share: 'Share Karein', yourWorld: 'Apni Duniya', whoMatter: 'Jo Matter Karta Hai.', desc1: 'Apne moments, ideas aur', desc2: 'creativity duniya ke saath share karein.', tagline: 'JAHAN DUNIYA JUDTI HAI' },
  hinglish: { skip: 'Skip', next: 'Aage', share: 'Share Karo', yourWorld: 'Apni Duniya', whoMatter: 'Jo Matter Karta Hai.', desc1: 'Apne moments, ideas aur', desc2: 'creativity duniya ke saath share karo.', tagline: 'WHERE THE WORLD CONNECTS' },
};

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('en');
  return <LanguageContext.Provider value={{ lang, setLang, t: translations[lang] }}>{children}</LanguageContext.Provider>;
}
export const useLanguage = () => useContext(LanguageContext);
