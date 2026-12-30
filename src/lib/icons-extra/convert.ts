/**
 * Icon cho nhóm Âm thanh & Video, File & Nén, vector, tài liệu (lưới 24×24, nét 2px — cùng phong cách ../icons.ts).
 * Tên không được trùng icon có sẵn.
 */
const PAGE = 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z';
const FOLD = 'M14 3v5h5';
const OPEN_BOOK = ['M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2z', 'M22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z'];

export const ICONS_CONVERT: Record<string, string[]> = {
  // Danh mục
  media: ['M3 5h18v14H3z', 'M10 9l5 3-5 3z'],
  archive: ['M3 4h18v4H3z', 'M5 8v12h14V8', 'M10 12h4'],
  // Âm thanh & video
  'md-audio': ['M9 18V5l11-2v13', 'M9 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0', 'M20 16a3 3 0 1 1-6 0a3 3 0 1 1 6 0'],
  'md-extract': ['M2 5h12v9H2z', 'M6.5 8l3 1.5-3 1.5z', 'M19 19V9l3-1', 'M19 19a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0'],
  'md-video': ['M3 6h13v12H3z', 'M16 10l5-3v10l-5-3z'],
  'md-gif': ['M3 5h18v14H3z', 'M10 10H8.5A1.5 1.5 0 0 0 7 11.5v1A1.5 1.5 0 0 0 8.5 14H10v-2H9', 'M13 10v4', 'M16 14v-4h2.5', 'M16 12h2'],
  // Vector
  'vc-svg': ['M4 18C7 9 17 9 20 18', 'M2.5 16.5h3v3h-3z', 'M18.5 16.5h3v3h-3z', 'M10.5 4.5h3v3h-3z', 'M5 6h5.5', 'M13.5 6H19'],
  'vc-dxf': ['M12 3v3', 'M12 6L5 21', 'M12 6l7 15', 'M7.5 15.5h9'],
  'vc-svg-pdf': [PAGE, FOLD, 'M8 17c1.5-4 6.5-4 8 0'],
  // Tài liệu / sách điện tử / trình chiếu
  'dc-epub-pdf': OPEN_BOOK,
  'dc-pdf-epub': [PAGE, FOLD, 'M8 13h2.5a1.5 1.5 0 0 1 1.5 1.5V18', 'M16 13h-2.5a1.5 1.5 0 0 0-1.5 1.5'],
  'dc-epub-txt': ['M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2z', 'M15 8h6', 'M15 12h6', 'M15 16h4'],
  'dc-word-jpg': [PAGE, FOLD, 'M8 17l2.5-3 2 2 1.5-1.5 2 2.5'],
  'dc-ppt-jpg': ['M3 4h18v12H3z', 'M12 16v4', 'M8 20h8', 'M7 13l3-3 2 2 2-2 3 3'],
  // File & nén
  'fl-extract': ['M3 10h18v10H3z', 'M12 3v10', 'M8 7l4-4 4 4'],
  'fl-zip': ['M6 3h9l4 4v14H6z', 'M10 3v2', 'M12 5v2', 'M10 7v2', 'M12 9v2', 'M10 12h2v3h-2z'],
  'fl-convert': ['M3 4h8v6H3z', 'M13 14h8v6h-8z', 'M7 10v4a3 3 0 0 0 3 3h3', 'M17 14v-4a3 3 0 0 0-3-3h-3'],
  'fl-font': ['M4 20L10 4h1l6 16', 'M6.5 14h8', 'M17 20h4'],
};
