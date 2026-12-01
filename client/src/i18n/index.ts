import { en, TranslationDict, TranslationKey } from './en';
import { as, bn, brx, doi, gu, hi, kn, ks } from './locales/part1';
import { kok, mai, ml, mni, mr, ne, or, pa } from './locales/part2';
import { sa, sat, sd, ta, te, ur } from './locales/part3';

export const TRANSLATIONS: Record<string, TranslationDict> = {
  en,
  as,
  bn,
  brx,
  doi,
  gu,
  hi,
  kn,
  ks,
  kok,
  mai,
  ml,
  mni,
  mr,
  ne,
  or,
  pa,
  sa,
  sat,
  sd,
  ta,
  te,
  ur,
};

export const RTL_LANGUAGES = new Set(['ur', 'sd', 'ks']);

export const LOCALE_TAGS: Record<string, string> = {
  en: 'en-IN',
  as: 'as-IN',
  bn: 'bn-IN',
  brx: 'brx-IN',
  doi: 'doi-IN',
  gu: 'gu-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  ks: 'ks-IN',
  kok: 'kok-IN',
  mai: 'mai-IN',
  ml: 'ml-IN',
  mni: 'mni-IN',
  mr: 'mr-IN',
  ne: 'ne-IN',
  or: 'or-IN',
  pa: 'pa-IN',
  sa: 'sa-IN',
  sat: 'sat-IN',
  sd: 'sd-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  ur: 'ur-IN',
};

export function validateTranslationCoverage(): {
  totalLanguages: number;
  totalKeys: number;
  incomplete: Array<{ code: string; missingKeys: string[] }>;
} {
  const masterKeys = Object.keys(en) as TranslationKey[];
  const incomplete: Array<{ code: string; missingKeys: string[] }> = [];

  for (const [code, dict] of Object.entries(TRANSLATIONS)) {
    const missing = masterKeys.filter((k) => !dict[k] || dict[k].trim().length === 0);
    if (missing.length > 0) {
      incomplete.push({ code, missingKeys: missing });
    }
  }

  return {
    totalLanguages: Object.keys(TRANSLATIONS).length,
    totalKeys: masterKeys.length,
    incomplete,
  };
}

export type { TranslationKey, TranslationDict };
