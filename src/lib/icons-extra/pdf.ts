/** Icon bổ sung cho nhóm "pdf" (lưới 24×24, nét 2px — cùng phong cách với ../icons.ts). Tên không được trùng icon có sẵn. */
const PAGE = 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z';
const FOLD = 'M14 3v5h5';

export const ICONS_PDF: Record<string, string[]> = {
  // Trang + chữ chéo mờ
  'pd-watermark': [PAGE, FOLD, 'M8.5 17.5l7-7', 'M8.5 13.5l3-3'],
  // Trang + số "1" ở chân trang
  'pd-page-numbers': [PAGE, FOLD, 'M11 15.5l1.5-1V19', 'M11 19h3'],
  // Trang + dấu trừ
  'pd-delete-pages': [PAGE, FOLD, 'M9 14.5h6'],
  // Trang + các dòng chữ
  'pd-text': [PAGE, FOLD, 'M8.5 12h7', 'M8.5 15h7', 'M8.5 18h4'],
  // Ổ khoá đóng
  'pd-lock': ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4', 'M12 15v2'],
  // Ổ khoá mở
  'pd-unlock': ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 7.7-1.5', 'M12 15v2'],
  // Nét chữ ký + gạch chân
  'pd-sign': ['M3 17c3 0 4-9 6-9s1 7 3 7 2-3 3.5-3 1.5 2 3 2', 'M3 21h18'],
  // Chữ T + con trỏ
  'pd-add-text': ['M4 6V4h12v2', 'M10 4v14', 'M8 18h4', 'M17 11v9', 'M15 11h4', 'M15 20h4'],
  // Thẻ thông tin
  'pd-info': [PAGE, FOLD, 'M12 12v5', 'M12 9.5h.01'],
  // Lưới 2×2 trang trên một tờ
  'pd-n-up': ['M3 4h18v16H3z', 'M12 4v16', 'M3 12h18'],
  // Trang + mũi tên co giãn
  'pd-resize': ['M4 8V4h4', 'M20 16v4h-4', 'M4 4l6 6', 'M20 20l-6-6', 'M14 4h6v6', 'M4 14v6h6'],
  // Bộ đếm (#)
  'pd-count': ['M9 4L7 20', 'M17 4l-2 16', 'M4 9h16', 'M3 15h16'],
  // Hai trang so le
  'pd-odd-even': ['M3 6h8v14H3z', 'M13 4h8v14h-8z', 'M6 10h2', 'M16 8h2'],
  // Trang có thanh che đen
  'pd-redact': [PAGE, FOLD, 'M8 12h8v2.5H8z', 'M8 17h5'],
  // Trang + chữ W (Word)
  'pd-word': [PAGE, FOLD, 'M8 11.5l1.5 6 2.5-5 2.5 5 1.5-6'],
  // Trang + chữ X (Excel)
  'pd-excel': [PAGE, FOLD, 'M9 11.5l6 6.5', 'M15 11.5l-6 6.5'],
  // Trang + chữ P (PowerPoint)
  'pd-ppt': [PAGE, FOLD, 'M10 18.5v-7h2.5a2 2 0 0 1 0 4H10'],
  // Trang + bút chì
  'pd-edit': [PAGE, FOLD, 'M9 18.5l.8-2.8 4.7-4.7 2 2-4.7 4.7z'],
};
