import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LANGUAGE_OPTIONS, translations } from './translations';

const STORAGE_KEY = 'gramconnect_language';
const VALID_CODES = new Set(LANGUAGE_OPTIONS.map((opt) => opt.code));

const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
  t: (key, fallback) => fallback || key,
  translateCategory: (cat) => cat,
  translateStatus: (st) => st,
});

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && VALID_CODES.has(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'en';
  });

  const setLanguage = useCallback((nextLang) => {
    const resolved = VALID_CODES.has(nextLang) ? nextLang : 'en';
    setLanguageState(resolved);
    try {
      localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback(
    (key, fallback) => {
      const activeTable = translations[language] || translations.en;
      if (Object.prototype.hasOwnProperty.call(activeTable, key)) {
        return activeTable[key];
      }
      if (Object.prototype.hasOwnProperty.call(translations.en, key)) {
        return translations.en[key];
      }
      return fallback || key;
    },
    [language]
  );

  const translateCategory = useCallback(
    (category) => (category ? t(`cat.${category}`, category) : ''),
    [t]
  );

  const translateStatus = useCallback(
    (status) => (status ? t(`status.${status}`, status) : ''),
    [t]
  );

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t, translateCategory, translateStatus }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
