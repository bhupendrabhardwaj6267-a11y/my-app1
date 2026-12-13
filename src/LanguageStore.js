import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', flag: '🇺🇸' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'hinglish', name: 'Hinglish', native: 'Hinglish', flag: '🇮🇳' },
  { code: 'es', name: 'Spanish', native: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', native: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', native: 'Deutsch', flag: '🇩🇪' },
  { code: 'pt', name: 'Portuguese', native: 'Português', flag: '🇧🇷' },
  { code: 'ar', name: 'Arabic', native: 'العربية', flag: '🇸🇦' },
  { code: 'ru', name: 'Russian', native: 'Русский', flag: '🇷🇺' },
  { code: 'ja', name: 'Japanese', native: '日本語', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', native: '한국어', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese', native: '中文', flag: '🇨🇳' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', flag: '🇮🇳' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', flag: '🇮🇳' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', flag: '🇮🇳' },
];

export const TRANSLATIONS = {
  en: { language: 'Language', appLanguage: 'App Language', translateMsg: 'Translate Messages', preferred: 'Preferred Languages', search: 'Search language...', choose: 'Choose a Language that works best for you.', home: 'Home', profile: 'Profile', settings: 'Settings', messages: 'Messages', notifications: 'Notifications', saved: 'Saved Posts', archived: 'Archived Posts', activity: 'Activity', privacy: 'Privacy & Safety', account: 'Account Settings', logout: 'Log Out', darkMode: 'Dark Mode', goPremium: 'Go Premium - ₹99/mo', contentPref: 'Content Preferences' },
  hi: { language: 'भाषा', appLanguage: 'ऐप की भाषा', translateMsg: 'संदेश अनुवाद करें', preferred: 'पसंदीदा भाषाएं', search: 'भाषा खोजें...', choose: 'ऐसी भाषा चुनें जो आपके लिए सबसे अच्छी हो।', home: 'होम', profile: 'प्रोफाइल', settings: 'सेटिंग्स', messages: 'संदेश', notifications: 'सूचनाएं', saved: 'सेव किए पोस्ट', archived: 'आर्काइव पोस्ट', activity: 'गतिविधि', privacy: 'प्राइवेसी और सुरक्षा', account: 'अकाउंट सेटिंग्स', logout: 'लॉग आउट', darkMode: 'डार्क मोड', goPremium: 'प्रीमियम लें - ₹99/माह', contentPref: 'कंटेंट पसंद' },
  hinglish: { language: 'Language', appLanguage: 'App Language', translateMsg: 'Messages Translate Karo', preferred: 'Preferred Languages', search: 'Language dhoondo...', choose: 'Aisi language chuno jo tere liye best ho.', home: 'Home', profile: 'Profile', settings: 'Settings', messages: 'Messages', notifications: 'Notifications', saved: 'Saved Posts', archived: 'Archived Posts', activity: 'Activity', privacy: 'Privacy & Safety', account: 'Account Settings', logout: 'Log Out', darkMode: 'Dark Mode', goPremium: 'Go Premium - ₹99/mo', contentPref: 'Content Preferences' },
  es: { language: 'Idioma', appLanguage: 'Idioma de la app', translateMsg: 'Traducir mensajes', preferred: 'Idiomas preferidos', search: 'Buscar idioma...', choose: 'Elige un idioma que te funcione mejor.', home: 'Inicio', profile: 'Perfil', settings: 'Ajustes', messages: 'Mensajes', notifications: 'Notificaciones', saved: 'Guardados', archived: 'Archivados', activity: 'Actividad', privacy: 'Privacidad y seguridad', account: 'Ajustes de cuenta', logout: 'Cerrar sesión', darkMode: 'Modo oscuro', goPremium: 'Hazte Premium - ₹99/mes', contentPref: 'Preferencias de contenido' },
  fr: { language: 'Langue', appLanguage: "Langue de l'app", translateMsg: 'Traduire les messages', preferred: 'Langues préférées', search: 'Rechercher une langue...', choose: 'Choisis une langue qui te convient le mieux.', home: 'Accueil', profile: 'Profil', settings: 'Paramètres', messages: 'Messages', notifications: 'Notifications', saved: 'Enregistrés', archived: 'Archivés', activity: 'Activité', privacy: 'Confidentialité et sécurité', account: 'Paramètres du compte', logout: 'Déconnexion', darkMode: 'Mode sombre', goPremium: 'Passez Premium - ₹99/mois', contentPref: 'Préférences de contenu' },
  de: { language: 'Sprache', appLanguage: 'App-Sprache', translateMsg: 'Nachrichten übersetzen', preferred: 'Bevorzugte Sprachen', search: 'Sprache suchen...', choose: 'Wähle eine Sprache, die am besten zu dir passt.', home: 'Start', profile: 'Profil', settings: 'Einstellungen', messages: 'Nachrichten', notifications: 'Benachrichtigungen', saved: 'Gespeichert', archived: 'Archiviert', activity: 'Aktivität', privacy: 'Datenschutz & Sicherheit', account: 'Kontoeinstellungen', logout: 'Abmelden', darkMode: 'Dunkelmodus', goPremium: 'Premium holen - ₹99/Monat', contentPref: 'Inhaltseinstellungen' },
};

// Baaki languages ke liye English fallback chalega, crash nahi hoga
['pt','ar','ru','ja','ko','zh','ta','te','bn','mr','pa','gu'].forEach(c => { if (!TRANSLATIONS[c]) TRANSLATIONS[c] = TRANSLATIONS.en; });

// ✅ ADVANCE - Context, isse pura App ek sath change hoga
const LanguageContext = createContext({ lang: 'en', t: (k) => TRANSLATIONS.en[k] || k, setLanguage: async () => {}, translateOn: true, setTranslateMessages: async () => {} });

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState('en');
  const [translateOn, setTranslateOn] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const l = await AsyncStorage.getItem('nexo_lang_v1');
        if (l) setLangState(l);
        const tr = await AsyncStorage.getItem('nexo_translate_v1');
        if (tr !== null) setTranslateOn(tr === '1');
      } catch(e){}
    })();
  }, []);

  const setLanguage = async (code) => {
    setLangState(code);
    try { await AsyncStorage.setItem('nexo_lang_v1', code); } catch(e){}
  };
  const setTranslateMessages = async (v) => {
    setTranslateOn(v);
    try { await AsyncStorage.setItem('nexo_translate_v1', v ? '1' : '0'); } catch(e){}
  };

  const t = useMemo(() => (key) => {
    const o = TRANSLATIONS[lang] || TRANSLATIONS.en;
    return o[key] || TRANSLATIONS.en[key] || key;
  }, [lang]);

  const value = useMemo(() => ({ lang, t, setLanguage, translateOn, setTranslateMessages }), [lang, translateOn, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

// ✅ Har page me bas ye 1 line - const { t } = useLanguage();
export const useLanguage = () => useContext(LanguageContext);
export const useT = () => useContext(LanguageContext).t;

// Purane code ke liye backward compat - taaki purani file crash na ho
let _lang = 'en';
export const getLanguage = () => _lang;
export const getTranslateMessages = () => true;
export const subscribeLanguage = () => () => {};
export const t = (k) => TRANSLATIONS.en[k] || k;
