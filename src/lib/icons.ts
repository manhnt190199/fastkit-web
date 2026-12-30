/**
 * Bộ icon SVG tự vẽ (lưới 24×24, nét 2px, đầu tròn). Dùng chung cho Astro (Icon.astro) và Preact (ui/Icon.tsx).
 * Mỗi icon là danh sách thuộc tính `d` của <path>.
 */
import { ICONS_TEXTDEV } from './icons-extra/textdev';
import { ICONS_IMAGE } from './icons-extra/image';
import { ICONS_PDF } from './icons-extra/pdf';
import { ICONS_CALC } from './icons-extra/calc';
import { ICONS_CONVERT } from './icons-extra/convert';
import { ICONS_FENGSHUI } from './icons-extra/fengshui';

const BASE_ICONS: Record<string, string[]> = {
  // ── Tài khoản ──
  user: ['M20 21a8 8 0 0 0-16 0', 'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  mail: ['M3 5h18v14H3z', 'M3 6l9 7 9-7'],
  chat: ['M21 11.5a8.5 8.5 0 0 1-12.4 7.6L3 21l1.9-5.2A8.5 8.5 0 1 1 21 11.5z', 'M8.5 11.5h.01', 'M12 11.5h.01', 'M15.5 11.5h.01'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0'],
  'eye-off': ['M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.1', 'M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6', 'M9.9 9.9a3 3 0 0 0 4.2 4.2', 'M3 3l18 18'],
  device: ['M4 5h16v10H4z', 'M2 19h20', 'M9 15v4', 'M15 15v4'],
  // ── Khung site ──
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  bolt: ['M13 2L4.5 13.5H12L11 22l8.5-11.5H12L13 2z'],
  gift: ['M3 8h18v4H3z', 'M5 12v9h14v-9', 'M12 8v13', 'M12 8H8.5a2.5 2.5 0 1 1 0-5C11 3 12 8 12 8z', 'M12 8h3.5a2.5 2.5 0 1 0 0-5C13 3 12 8 12 8z'],
  // ── Công cụ ──
  file: ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M14 3v5h5'],
  merge: ['M4 4h7v7H4z', 'M13 13h7v7h-7z', 'M11 7.5h3a2.5 2.5 0 0 1 2.5 2.5v3', 'M14.5 11l2 2 2-2'],
  split: ['M5 3h14v6H5z', 'M5 15h14v6H5z', 'M2 12h3', 'M8 12h3', 'M14 12h3', 'M20 12h2'],
  compress: ['M4 14h6v6', 'M20 10h-6V4', 'M14 10l7-7', 'M3 21l7-7'],
  rotate: ['M3 12a9 9 0 1 0 2.6-6.4L3 8', 'M3 3v5h5'],
  reorder: ['M7 20V4', 'M4 7l3-3 3 3', 'M17 4v16', 'M14 17l3 3 3-3'],
  'pdf-image': [
    'M14 3H7a2 2 0 0 0-2 2v6',
    'M14 3v5h5v3',
    'M5 14h14v7H5z',
    'M5 20l4-3 3 2 3-2 4 3',
  ],
  'image-pdf': ['M3 4h10v8H3z', 'M3 10l3-2 3 2 4-3', 'M15 9h3l3 3v9H11v-6', 'M18 9v3h3'],
  image: [
    'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
    'M3 16l5-5 5 5',
    'M13 14l2-2 6 6',
    'M17.5 8.5a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0',
  ],
  convert: ['M4 8h13', 'M14 5l3 3-3 3', 'M20 16H7', 'M10 13l-3 3 3 3'],
  camera: ['M4 8h3l2-3h6l2 3h3v11H4z', 'M15 13a3 3 0 1 1-6 0a3 3 0 1 1 6 0'],
  resize: ['M15 3h6v6', 'M9 21H3v-6', 'M21 3l-7 7', 'M3 21l7-7'],
  crop: ['M6 2v14a2 2 0 0 0 2 2h14', 'M18 22V8a2 2 0 0 0-2-2H2'],
  shield: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', 'M9 12l2 2 4-4'],
  count: ['M4 9h16', 'M4 15h16', 'M10 3L8 21', 'M16 3l-2 18'],
  case: ['M3 18l4.5-12h1L13 18', 'M5 14h6', 'M20 11v7', 'M20 14.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0'],
  compare: [
    'M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4',
    'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4',
    'M12 2v20',
  ],
  dedupe: ['M4 6h10', 'M4 12h10', 'M4 18h6', 'M16 15l5 5', 'M21 15l-5 5'],
  'id-photo': [
    'M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z',
    'M15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
    'M7.5 18c.8-2.2 2.5-3.3 4.5-3.3s3.7 1.1 4.5 3.3',
  ],
  'number-words': ['M4 8l2-1.5V17', 'M4 17h4', 'M12 7h8', 'M12 12h8', 'M12 17h5'],
  accent: ['M5 20l5-11 5 11', 'M7 16h6', 'M7.5 3.5c.6 1.4 1.5 2 2.5 2s1.9-.6 2.5-2', 'M17 4l4 4', 'M21 4l-4 4'],
  link: [
    'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7',
    'M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  ],
  font: ['M4 7V4h16v3', 'M12 4v16', 'M9 20h6'],
  calendar: [
    'M4 5h16v16H4z',
    'M4 10h16',
    'M8 3v4',
    'M16 3v4',
    'M14 13.2a3 3 0 1 0 2.8 4.3 2.5 2.5 0 0 1-2.8-4.3z',
  ],
  qr: [
    'M4 4h6v6H4z',
    'M14 4h6v6h-6z',
    'M4 14h6v6H4z',
    'M14 14h2.5v2.5H14z',
    'M17.5 17.5H20V20h-2.5z',
    'M14 20h1',
    'M20 14v1',
  ],
  salary: ['M3 6h18v12H3z', 'M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0', 'M6 9v.01', 'M18 15v.01'],
  json: [
    'M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2v2a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1',
    'M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2v2a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1',
  ],
  binary: ['M5 5v14', 'M3 7l2-2', 'M3 19h4', 'M12 5h7v14h-7z'],
  globe: [
    'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0',
    'M3 12h18',
    'M12 3c2.5 2.5 3.5 6 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-6-3.5-9s1-6.5 3.5-9z',
  ],
  dice: [
    'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
    'M8 8h.01',
    'M16 8h.01',
    'M12 12h.01',
    'M8 16h.01',
    'M16 16h.01',
  ],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4', 'M12 15v2'],

  // ── Giao diện ──
  search: ['M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0', 'M15.5 15.5L20 20'],
  sun: [
    'M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
    'M12 2v2',
    'M12 20v2',
    'M4.9 4.9l1.4 1.4',
    'M17.7 17.7l1.4 1.4',
    'M2 12h2',
    'M20 12h2',
    'M4.9 19.1l1.4-1.4',
    'M17.7 6.3l1.4-1.4',
  ],
  moon: ['M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'],
  grid: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  star: ['M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z'],
  upload: ['M12 16V4', 'M7 9l5-5 5 5', 'M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3'],
  download: ['M12 4v12', 'M7 11l5 5 5-5', 'M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  chevron: ['M9 6l6 6-6 6'],
  'chevron-down': ['M6 9l6 6 6-6'],
  alert: ['M12 3l9.5 17h-19z', 'M12 10v4', 'M12 17h.01'],
  info: ['M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0', 'M12 11v5', 'M12 8h.01'],
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  'arrow-up': ['M12 19V5', 'M6 11l6-6 6 6'],
  'arrow-down': ['M12 5v14', 'M6 13l6 6 6-6'],
  plus: ['M12 5v14', 'M5 12h14'],
  refresh: ['M20 11a8 8 0 0 0-14.8-3.5L3 10', 'M3 4v6h6', 'M4 13a8 8 0 0 0 14.8 3.5L21 14', 'M21 20v-6h-6'],
  clock: ['M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0', 'M12 7v5l3 2'],
  offline: ['M3 3l18 18', 'M8.5 16.5a5 5 0 0 1 7 0', 'M5 12.6a10 10 0 0 1 5.2-2.7', 'M19 12.6a10 10 0 0 0-2.5-1.7', 'M12 20h.01'],
  calculator: ['M5 3h14v18H5z', 'M8 7h8v3H8z', 'M8 14h.01', 'M12 14h.01', 'M16 14h.01', 'M8 17.5h.01', 'M12 17.5h.01', 'M16 17.5h.01'],
};

export const ICONS: Record<string, string[]> = { ...ICONS_TEXTDEV, ...ICONS_IMAGE, ...ICONS_PDF, ...ICONS_CALC, ...ICONS_CONVERT, ...ICONS_FENGSHUI, ...BASE_ICONS };

export type IconName = keyof typeof ICONS;

/** Màu nền icon theo danh mục (chỉ dùng cho icon, không dùng cho chữ). */
export const CATEGORY_TONE: Record<string, string> = {
  pdf: 'tone-pdf',
  image: 'tone-image',
  text: 'tone-text',
  vietnam: 'tone-vietnam',
  developer: 'tone-developer',
  calculator: 'tone-calculator',
  fengshui: 'tone-fengshui',
  media: 'tone-media',
  file: 'tone-file',
};
