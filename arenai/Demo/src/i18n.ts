import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import es from './locales/es.json';
import zh from './locales/zh.json';

function resolveInitialLanguage(): string {
  try {
    const urlLng = new URLSearchParams(window.location.search).get('lng');
    if (urlLng === 'en' || urlLng === 'es' || urlLng === 'zh') {
      return urlLng;
    }
    const pLang = localStorage.getItem('portfolio_lang');
    const iLang = localStorage.getItem('i18nextLng');
    if (pLang === 'es' || pLang === 'en') return pLang;
    if (iLang && (iLang.startsWith('es') || iLang.startsWith('en') || iLang.startsWith('zh'))) {
      return iLang.split('-')[0];
    }
  } catch {
    // Ignore storage restriction
  }
  return 'en';
}

const initialLng = resolveInitialLanguage();

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    debug: false,
    lng: initialLng,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    resources: {
      en: { translation: en },
      es: { translation: es },
      zh: { translation: zh },
    },
  });

i18n.on('languageChanged', (lng) => {
  const base = (lng || 'en').split('-')[0];
  try {
    localStorage.setItem('i18nextLng', base);
    if (base === 'en' || base === 'es') {
      localStorage.setItem('portfolio_lang', base);
    }
    document.documentElement.setAttribute('lang', base);
  } catch {
    // Ignore storage restriction
  }
});

try {
  document.documentElement.setAttribute('lang', initialLng);
} catch {
  // Ignore
}

export default i18n;
