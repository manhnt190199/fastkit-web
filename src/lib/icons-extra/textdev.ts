/** Icon bổ sung cho nhóm "textdev" (lưới 24×24, nét 2px — cùng phong cách với ../icons.ts). Tên không được trùng icon có sẵn. */
export const ICONS_TEXTDEV: Record<string, string[]> = {
  // Làm sạch văn bản: các dòng + lấp lánh
  'td-sparkle': ['M3 6h10', 'M3 12h7', 'M3 18h9', 'M18 9l1.2 2.8L22 13l-2.8 1.2L18 17l-1.2-2.8L14 13l2.8-1.2z'],
  // Sắp xếp dòng: dòng ngắn dần + mũi tên xuống
  'td-sort': ['M3 6h10', 'M3 12h7', 'M3 18h4', 'M18 4v16', 'M15 17l3 3 3-3'],
  // Tìm và thay thế: kính lúp + mũi tên đổi
  'td-replace': ['M14 8.5a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0', 'M12.5 12.5L15 15', 'M14 19h7', 'M18 16l3 3-3 3', 'M3 19h6'],
  // Trích xuất email: @
  'td-at': ['M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0', 'M16 8v5a2.5 2.5 0 0 0 5 0v-1a9 9 0 1 0-3.5 7.1'],
  // Tiền tố/hậu tố: danh sách có ký hiệu đầu dòng
  'td-list': ['M9 6h12', 'M9 12h12', 'M9 18h12', 'M4 6h.01', 'M4 12h.01', 'M4 18h.01'],
  // Văn bản mẫu: ký hiệu đoạn văn ¶
  'td-paragraph': ['M13 4v16', 'M17 4v16', 'M19 4H9.5a4.5 4.5 0 0 0 0 9H13'],
  // Chữ kiểu: chữ A nghiêng + ngôi sao nhỏ
  'td-fancy': ['M3 20L9 5h1l4 15', 'M5.5 14h7', 'M19 3l.9 2.1L22 6l-2.1.9L19 9l-.9-2.1L16 6l2.1-.9z'],
  // SMS: khung tin nhắn + dòng chữ
  'td-sms': ['M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M7 9h10', 'M7 12.5h6'],
  // Morse: chấm và gạch
  'td-morse': ['M4 8h.01', 'M8 8h8', 'M20 8h.01', 'M4 16h8', 'M16 16h.01', 'M20 16h.01'],
  // Số La Mã: I V
  'td-roman': ['M5 5v14', 'M3 5h4', 'M3 19h4', 'M11 5l5 14 5-14'],
  // Hash: dấu #
  'td-hash': ['M4 9h16', 'M4 15h16', 'M10 3L8 21', 'M16 3l-2 18', 'M19 19l2 2'],
  // JWT: chìa khoá
  'td-key': ['M11 9a4 4 0 1 1-8 0a4 4 0 1 1 8 0', 'M10 11.5L20 21', 'M16 17l2-2', 'M18.5 19.5l2-2'],
  // Timestamp: đồng hồ + mũi tên đổi
  'td-timestamp': ['M15 10a7 7 0 1 0-7 7', 'M8 6v4l2.5 1.5', 'M14 18h7', 'M18 15l3 3-3 3'],
  // Regex: .*
  'td-regex': ['M17 3v10', 'M12.7 5.5l8.6 5', 'M12.7 10.5l8.6-5', 'M6 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0'],
  // JSON ↔ CSV: bảng
  'td-table': ['M3 4h18v16H3z', 'M3 10h18', 'M3 15h18', 'M9 4v16', 'M15 4v16'],
  // YAML ↔ JSON: dòng thụt lề
  'td-yaml': ['M4 5h8', 'M8 10h10', 'M8 15h6', 'M4 20h12', 'M4 5v15'],
  // SQL: cơ sở dữ liệu
  'td-database': [
    'M20 6c0 1.7-3.6 3-8 3s-8-1.3-8-3 3.6-3 8-3 8 1.3 8 3z',
    'M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6',
    'M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  ],
  // XML: < / >
  'td-code': ['M8 7l-5 5 5 5', 'M16 7l5 5-5 5', 'M14 4l-4 16'],
  // HTML entity: &
  'td-ampersand': ['M19 20L8.5 9.5a3 3 0 1 1 4.2-4.2c1.2 1.2 1 3-.6 4.4L7.5 13a4 4 0 0 0 5 6.3c1.6-1 3-2.6 4-5.3'],
  // Hệ cơ số: 0 1
  'td-base': ['M3 7a3 3 0 0 1 6 0v10a3 3 0 0 1-6 0z', 'M15 6l3-2v16', 'M15 20h6'],
  // Màu: bảng pha màu
  'td-palette': [
    'M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.1-.5-1.3.4-2.9 1.9-2.9H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z',
    'M7.5 11.5h.01',
    'M10 7.5h.01',
    'M14.5 7.5h.01',
  ],
  // Cron: lịch + đồng hồ
  'td-cron': ['M11 20H4V6h16v5', 'M4 10h16', 'M8 3v4', 'M16 3v4', 'M22 17a4 4 0 1 1-8 0a4 4 0 1 1 8 0', 'M18 15.5V17l1 1'],
};
