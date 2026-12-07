import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import mn from './mn';
import en from './en';

export type Lang = 'mn' | 'en';

// Language is kept in memory only (reset with the kiosk session) — nothing personal is persisted.
i18n.use(initReactI18next).init({
  resources: { mn: { translation: mn }, en: { translation: en } },
  lng: 'mn',
  fallbackLng: 'mn',
  interpolation: { escapeValue: false },
  returnObjects: true,
});

export default i18n;

export function useLang() {
  const { t, i18n: inst } = useTranslation();
  const lang = (inst.language === 'en' ? 'en' : 'mn') as Lang;
  return { t, lang, setLang: (l: Lang) => inst.changeLanguage(l) };
}

/**
 * Bilingual field picker. Never machine-translates: if the English version is missing,
 * returns the Mongolian text with `fallback = true` so the UI can label it.
 */
export function pick<T extends object>(row: T, field: string, lang: Lang): { text: string; fallback: boolean } {
  const r = row as Record<string, unknown>;
  const mnText = (r[`${field}_mn`] as string | null) ?? '';
  if (lang === 'mn') return { text: mnText, fallback: false };
  const enText = r[`${field}_en`] as string | null;
  return enText && enText.trim() ? { text: enText, fallback: false } : { text: mnText, fallback: !!mnText };
}
