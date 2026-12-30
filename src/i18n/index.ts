import { vi, type Dict } from './vi';
import { en } from './en';
import type { Locale } from '@/tools/registry';

const DICTS: Record<Locale, Dict> = { vi, en };

export function t(locale: Locale): Dict {
  return DICTS[locale];
}

/** Thay {key} trong chuỗi. Giá trị được chèn như văn bản thuần (Astro/Preact tự escape khi render). */
export { fmt, accentParts, plainAccent, type AccentPart } from './fmt';

export const HTML_LANG: Record<Locale, string> = { vi: 'vi', en: 'en' };
export const OG_LOCALE: Record<Locale, string> = { vi: 'vi_VN', en: 'en_US' };

export type { Dict };
