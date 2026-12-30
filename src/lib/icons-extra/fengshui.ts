/** Icon nhóm "Phong thủy" (lưới 24×24, nét 2px — cùng phong cách ../icons.ts). Tên không được trùng icon có sẵn. */
const CAL = ['M4 5h16v16H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'];
const HOUSE = ['M3 11l9-7 9 7', 'M5 9.5V20h14V9.5'];

export const ICONS_FENGSHUI: Record<string, string[]> = {
  'fs-compass': ['M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0', 'M15.5 8.5l-2 5-5 2 2-5z'],
  'fs-day': [...CAL, 'M12 12.5l1.1 2.2 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z'],
  'fs-pick': [...CAL, 'M9 15.5l2 2 4-4'],
  'fs-tuvi': ['M3 3h18v18H3z', 'M7.5 7.5h9v9h-9z', 'M3 12h4.5', 'M16.5 12H21', 'M12 3v4.5', 'M12 16.5V21'],
  'fs-element': ['M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0', 'M12 3a4.5 4.5 0 0 1 0 9a4.5 4.5 0 0 0 0 9', 'M12 7.5h.01', 'M12 16.5h.01'],
  'fs-house': [...HOUSE, 'M12 18v-6', 'M9.5 14.5L12 12l2.5 2.5'],
  'fs-build': [...HOUSE, 'M9 15h6', 'M12 12v6'],
  'fs-couple': ['M14 14a5 5 0 1 1-10 0a5 5 0 1 1 10 0', 'M20 10a5 5 0 1 1-10 0a5 5 0 1 1 10 0'],
  'fs-plate': ['M2 7h20v10H2z', 'M5.5 12h3', 'M11.5 10v4', 'M14.5 10h3.5v4h-3.5z'],
  'fs-phone': ['M7 2h10v20H7z', 'M11 18h2', 'M12 6.5l0.9 1.8 2 0.3-1.45 1.4 0.35 2-1.8-0.95-1.8 0.95 0.35-2L9.1 8.6l2-0.3z'],
  'fs-numerology': ['M4 9h16', 'M4 15h16', 'M10 3L8 21', 'M16 3l-2 18'],
};
