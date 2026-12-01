import React, { createContext, useContext, useEffect, useState } from 'react';
import { LOCALE_TAGS, RTL_LANGUAGES, TRANSLATIONS } from '../i18n';

interface LanguageContextValue {
  language: string;
  isRTL: boolean;
  setLanguage: (code: string) => void;
  t: (key: string) => string;
  formatCurrency: (amount: number) => string;
  formatDate: (date: string | Date) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  isRTL: false,
  setLanguage: () => undefined,
  t: (k) => k,
  formatCurrency: (n) => `₹${n.toLocaleString('en-IN')}`,
  formatDate: (d) => new Date(d).toLocaleDateString('en-IN'),
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLangState] = useState<string>(() => {
    const saved = localStorage.getItem('agriconnect_lang') || 'en';
    return TRANSLATIONS[saved] ? saved : 'en';
  });

  const isRTL = RTL_LANGUAGES.has(language);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  }, [language, isRTL]);

  const setLanguage = (code: string) => {
    const valid = TRANSLATIONS[code] ? code : 'en';
    setLangState(valid);
    localStorage.setItem('agriconnect_lang', valid);
  };

  const t = (key: string): string => {
    const dict = TRANSLATIONS[language] as Record<string, string> | undefined;
    const enDict = TRANSLATIONS.en as Record<string, string>;
    if (dict && dict[key]) return dict[key];
    if (enDict[key]) return enDict[key];
    return key;
  };

  const formatCurrency = (amount: number): string => {
    try {
      return new Intl.NumberFormat(LOCALE_TAGS[language] || 'en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `₹${amount.toLocaleString('en-IN')}`;
    }
  };

  const formatDate = (date: string | Date): string => {
    try {
      return new Intl.DateTimeFormat(LOCALE_TAGS[language] || 'en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(date));
    } catch {
      return new Date(date).toLocaleDateString('en-IN');
    }
  };

  return (
    <LanguageContext.Provider value={{ language, isRTL, setLanguage, t, formatCurrency, formatDate }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
