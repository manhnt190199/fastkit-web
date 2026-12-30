/** Công cụ nhóm "textdev" — mục registry (gộp vào TOOLS trong ../registry.ts). Chỉ import KIỂU từ ../registry. */
import type { Tool } from '../registry';

const D = '2026-12-07';

export const TOOLS_TEXTDEV: Tool[] = [
  // ─────────────────────────── VĂN BẢN ───────────────────────────
  {
    id: 'text-cleaner',
    category: 'text',
    icon: 'td-sparkle',
    slug: { vi: 'lam-sach-van-ban', en: 'clean-up-text' },
    name: { vi: 'Làm sạch văn bản', en: 'Text cleaner' },
    short: {
      vi: 'Xoá khoảng trắng thừa, dòng trống, ký tự ẩn khi dán văn bản.',
      en: 'Remove extra spaces, blank lines and hidden characters.',
    },
    keywords: {
      vi: ['xoa khoang trang thua', 'xoa dong trong', 'chuan hoa van ban', 'loc ky tu an', 'don dep van ban'],
      en: ['remove extra spaces', 'remove empty lines', 'normalize text', 'zero width characters'],
    },
    updated: D,
    related: ['remove-duplicate-lines', 'word-counter', 'case-converter'],
  },
  {
    id: 'sort-lines',
    category: 'text',
    icon: 'td-sort',
    slug: { vi: 'sap-xep-dong', en: 'sort-lines' },
    name: { vi: 'Sắp xếp dòng', en: 'Sort lines' },
    short: {
      vi: 'Sắp xếp danh sách A→Z đúng thứ tự tiếng Việt, theo số, độ dài.',
      en: 'Sort lists alphabetically, numerically, by length or shuffle.',
    },
    keywords: {
      vi: ['sap xep abc', 'sap xep danh sach', 'xep ten theo abc', 'tron ngau nhien', 'dao nguoc dong'],
      en: ['alphabetical order', 'sort list', 'shuffle lines', 'natural sort'],
    },
    updated: D,
    related: ['remove-duplicate-lines', 'line-tools', 'text-cleaner'],
  },
  {
    id: 'find-replace',
    category: 'text',
    icon: 'td-replace',
    slug: { vi: 'tim-va-thay-the', en: 'find-and-replace' },
    name: { vi: 'Tìm và thay thế', en: 'Find and replace' },
    short: {
      vi: 'Tìm, thay thế hàng loạt trong văn bản, hỗ trợ regex.',
      en: 'Find and replace text in bulk, with regex support.',
    },
    keywords: {
      vi: ['thay the tu', 'tim kiem thay the', 'doi chu hang loat', 'thay the regex'],
      en: ['replace text online', 'regex replace', 'bulk replace'],
    },
    updated: D,
    related: ['regex-tester', 'text-cleaner', 'text-compare'],
  },
  {
    id: 'extract-data',
    category: 'text',
    icon: 'td-at',
    slug: { vi: 'trich-xuat-email-so-dien-thoai', en: 'extract-emails-urls' },
    name: { vi: 'Lọc email, số điện thoại', en: 'Extract emails & URLs' },
    short: {
      vi: 'Lọc email, số điện thoại, link, hashtag ra khỏi văn bản.',
      en: 'Pull emails, phone numbers, URLs and hashtags from text.',
    },
    keywords: {
      vi: ['loc email', 'loc so dien thoai', 'trich xuat sdt', 'lay link', 'tach email', 'loc sdt'],
      en: ['email extractor', 'url extractor', 'phone number extractor', 'hashtag extractor'],
    },
    updated: D,
    related: ['remove-duplicate-lines', 'find-replace', 'sort-lines'],
  },
  {
    id: 'line-tools',
    category: 'text',
    icon: 'td-list',
    slug: { vi: 'them-tien-to-hau-to', en: 'add-prefix-suffix' },
    name: { vi: 'Thêm tiền tố, hậu tố', en: 'Add prefix & suffix' },
    short: {
      vi: 'Thêm ký tự đầu/cuối dòng, đánh số, nối hoặc tách dòng.',
      en: 'Add text to each line, number lines, join or split lines.',
    },
    keywords: {
      vi: ['them ky tu dau dong', 'danh so dong', 'noi dong', 'tach dong', 'them dau nhay', 'sql in'],
      en: ['add text to lines', 'number lines', 'join lines', 'quote lines', 'sql in list'],
    },
    updated: D,
    related: ['sort-lines', 'remove-duplicate-lines', 'find-replace'],
  },
  {
    id: 'lorem-ipsum',
    category: 'text',
    icon: 'td-paragraph',
    slug: { vi: 'tao-van-ban-mau', en: 'lorem-ipsum-generator' },
    name: { vi: 'Tạo văn bản mẫu', en: 'Lorem ipsum generator' },
    short: {
      vi: 'Tạo đoạn Lorem ipsum hoặc văn bản mẫu tiếng Việt.',
      en: 'Generate Lorem ipsum or Vietnamese placeholder text.',
    },
    keywords: {
      vi: ['lorem ipsum', 'van ban gia', 'chu mau', 'doan van mau', 'noi dung mau'],
      en: ['placeholder text', 'dummy text', 'filler text'],
    },
    updated: D,
    related: ['word-counter', 'fancy-text'],
  },
  {
    id: 'fancy-text',
    category: 'text',
    icon: 'td-fancy',
    slug: { vi: 'chu-kieu-facebook', en: 'fancy-text-generator' },
    name: { vi: 'Tạo chữ kiểu', en: 'Fancy text generator' },
    short: {
      vi: 'Chữ đậm, nghiêng, chữ viết tay… dán vào Facebook, TikTok.',
      en: 'Bold, italic, script and more Unicode styles to copy.',
    },
    keywords: {
      vi: ['chu dep', 'chu in dam facebook', 'chu nghieng', 'font chu facebook', 'ki tu dac biet', 'chu kieu tiktok'],
      en: ['bold text generator', 'italic text', 'unicode fonts', 'cool text'],
    },
    updated: D,
    related: ['case-converter', 'sms-counter'],
  },
  {
    id: 'sms-counter',
    category: 'text',
    icon: 'td-sms',
    slug: { vi: 'dem-ky-tu-sms', en: 'sms-character-counter' },
    name: { vi: 'Đếm ký tự SMS', en: 'SMS character counter' },
    short: {
      vi: 'Đếm ký tự, số tin nhắn SMS; nhận biết tin có dấu (Unicode).',
      en: 'Count SMS characters and segments, GSM-7 or Unicode.',
    },
    keywords: {
      vi: ['dem ky tu tin nhan', 'sms co dau', 'so tin nhan', 'sms brandname', 'dem sms'],
      en: ['sms length', 'gsm 7', 'ucs-2', 'sms segments'],
    },
    updated: D,
    related: ['word-counter', 'remove-accents'],
  },
  {
    id: 'morse-code',
    category: 'text',
    icon: 'td-morse',
    slug: { vi: 'ma-morse', en: 'morse-code-translator' },
    name: { vi: 'Mã Morse', en: 'Morse code translator' },
    short: {
      vi: 'Dịch chữ sang mã Morse và ngược lại, nghe phát âm thanh.',
      en: 'Translate text to Morse code and back, with audio.',
    },
    keywords: {
      vi: ['dich ma morse', 'ma moc', 'tin hieu morse', 'giai ma morse'],
      en: ['morse translator', 'morse decoder', 'morse audio'],
    },
    updated: D,
    related: ['remove-accents', 'roman-numerals'],
  },
  {
    id: 'roman-numerals',
    category: 'text',
    icon: 'td-roman',
    slug: { vi: 'so-la-ma', en: 'roman-numeral-converter' },
    name: { vi: 'Đổi số La Mã', en: 'Roman numeral converter' },
    short: {
      vi: 'Đổi số thường sang số La Mã (1–3999) và ngược lại.',
      en: 'Convert numbers to Roman numerals (1–3999) and back.',
    },
    keywords: {
      vi: ['chu so la ma', 'doi so la ma', 'so la ma la gi', 'viet so la ma'],
      en: ['roman numerals', 'roman to number'],
    },
    updated: D,
    related: ['number-base', 'number-to-words'],
  },

  // ─────────────────────────── LẬP TRÌNH ─────────────────────────
  {
    id: 'hash-generator',
    category: 'developer',
    icon: 'td-hash',
    slug: { vi: 'tao-ma-hash', en: 'hash-generator' },
    name: { vi: 'Tạo mã hash', en: 'Hash generator' },
    short: {
      vi: 'Tính MD5, SHA-1, SHA-256, SHA-512 cho văn bản và file.',
      en: 'MD5, SHA-1, SHA-256 and SHA-512 for text and files.',
    },
    keywords: {
      vi: ['ma bam', 'kiem tra md5', 'checksum file', 'sha256', 'md5 online'],
      en: ['md5 generator', 'sha256 generator', 'checksum', 'file hash'],
    },
    updated: D,
    related: ['base64', 'password-generator', 'jwt-decoder'],
  },
  {
    id: 'jwt-decoder',
    category: 'developer',
    icon: 'td-key',
    slug: { vi: 'giai-ma-jwt', en: 'jwt-decoder' },
    name: { vi: 'Giải mã JWT', en: 'JWT decoder' },
    short: {
      vi: 'Xem header, payload và hạn dùng của JWT ngay trên máy.',
      en: 'Inspect JWT header, payload and expiry locally.',
    },
    keywords: {
      vi: ['doc jwt', 'jwt token', 'xem token', 'giai ma token'],
      en: ['jwt parser', 'decode token', 'json web token'],
    },
    updated: D,
    related: ['base64', 'json-formatter', 'timestamp-converter'],
  },
  {
    id: 'timestamp-converter',
    category: 'developer',
    icon: 'td-timestamp',
    slug: { vi: 'chuyen-doi-timestamp', en: 'unix-timestamp-converter' },
    name: { vi: 'Chuyển đổi timestamp', en: 'Unix timestamp converter' },
    short: {
      vi: 'Đổi Unix timestamp sang ngày giờ Việt Nam và ngược lại.',
      en: 'Convert Unix timestamps to dates and back, any timezone.',
    },
    keywords: {
      vi: ['unix time', 'epoch', 'doi timestamp', 'thoi gian unix', 'timestamp sang ngay'],
      en: ['epoch converter', 'unix time', 'timestamp to date'],
    },
    updated: D,
    related: ['cron-helper', 'jwt-decoder', 'lunar-converter'],
  },
  {
    id: 'regex-tester',
    category: 'developer',
    icon: 'td-regex',
    slug: { vi: 'kiem-tra-regex', en: 'regex-tester' },
    name: { vi: 'Kiểm tra regex', en: 'Regex tester' },
    short: {
      vi: 'Thử biểu thức chính quy, xem kết quả khớp và nhóm.',
      en: 'Test regular expressions, see matches and groups.',
    },
    keywords: {
      vi: ['bieu thuc chinh quy', 'test regex', 'regex javascript', 'kiem tra bieu thuc'],
      en: ['regexp tester', 'regular expression', 'regex checker'],
    },
    updated: D,
    related: ['find-replace', 'extract-data', 'json-formatter'],
  },
  {
    id: 'json-csv',
    category: 'developer',
    icon: 'td-table',
    slug: { vi: 'chuyen-json-csv', en: 'json-to-csv' },
    name: { vi: 'Chuyển JSON ↔ CSV', en: 'JSON to CSV' },
    short: {
      vi: 'Chuyển mảng JSON sang CSV mở được bằng Excel và ngược lại.',
      en: 'Convert JSON arrays to Excel-ready CSV and back.',
    },
    keywords: {
      vi: ['json sang csv', 'csv sang json', 'json sang excel', 'xuat csv'],
      en: ['csv to json', 'json to excel', 'convert json'],
    },
    updated: D,
    related: ['json-formatter', 'yaml-json'],
  },
  {
    id: 'yaml-json',
    category: 'developer',
    icon: 'td-yaml',
    slug: { vi: 'chuyen-yaml-json', en: 'yaml-to-json' },
    name: { vi: 'Chuyển YAML ↔ JSON', en: 'YAML to JSON' },
    short: {
      vi: 'Chuyển YAML sang JSON và ngược lại, báo lỗi đúng dòng.',
      en: 'Convert YAML to JSON and back, with clear errors.',
    },
    keywords: {
      vi: ['yaml sang json', 'json sang yaml', 'kiem tra yaml', 'yml'],
      en: ['json to yaml', 'yaml validator', 'yml converter'],
    },
    updated: D,
    related: ['json-formatter', 'json-csv'],
  },
  {
    id: 'sql-formatter',
    category: 'developer',
    icon: 'td-database',
    slug: { vi: 'dinh-dang-sql', en: 'sql-formatter' },
    name: { vi: 'Định dạng SQL', en: 'SQL formatter' },
    short: {
      vi: 'Làm đẹp, rút gọn câu lệnh SQL cho MySQL, PostgreSQL…',
      en: 'Beautify or minify SQL for MySQL, PostgreSQL and more.',
    },
    keywords: {
      vi: ['lam dep sql', 'format sql', 'sql beautify', 'can le sql'],
      en: ['sql beautifier', 'format sql query', 'sql minify'],
    },
    updated: D,
    related: ['json-formatter', 'xml-formatter', 'line-tools'],
  },
  {
    id: 'xml-formatter',
    category: 'developer',
    icon: 'td-code',
    slug: { vi: 'dinh-dang-xml', en: 'xml-formatter' },
    name: { vi: 'Định dạng XML', en: 'XML formatter' },
    short: {
      vi: 'Làm đẹp, rút gọn và kiểm tra lỗi XML.',
      en: 'Beautify, minify and validate XML.',
    },
    keywords: {
      vi: ['lam dep xml', 'kiem tra xml', 'format xml', 'xml hoa don dien tu'],
      en: ['xml beautifier', 'xml validator', 'xml minify'],
    },
    updated: D,
    related: ['json-formatter', 'html-entities', 'sql-formatter'],
  },
  {
    id: 'html-entities',
    category: 'developer',
    icon: 'td-ampersand',
    slug: { vi: 'ma-hoa-html', en: 'html-entity-encoder' },
    name: { vi: 'Mã hoá HTML entity', en: 'HTML entity encoder' },
    short: {
      vi: 'Chuyển ký tự đặc biệt thành HTML entity và ngược lại.',
      en: 'Encode and decode HTML entities, named or numeric.',
    },
    keywords: {
      vi: ['html entity', 'escape html', 'giai ma html', 'ky tu dac biet html'],
      en: ['html escape', 'html unescape', 'html decode'],
    },
    updated: D,
    related: ['url-encode', 'base64', 'xml-formatter'],
  },
  {
    id: 'number-base',
    category: 'developer',
    icon: 'td-base',
    slug: { vi: 'chuyen-he-co-so', en: 'number-base-converter' },
    name: { vi: 'Chuyển hệ cơ số', en: 'Number base converter' },
    short: {
      vi: 'Đổi số giữa nhị phân, bát phân, thập phân, thập lục phân.',
      en: 'Convert numbers between binary, octal, decimal and hex.',
    },
    keywords: {
      vi: ['he nhi phan', 'he thap luc phan', 'doi so nhi phan', 'he 16', 'bu hai'],
      en: ['binary converter', 'hex to decimal', 'twos complement'],
    },
    updated: D,
    related: ['roman-numerals', 'color-converter', 'hash-generator'],
  },
  {
    id: 'color-converter',
    category: 'developer',
    icon: 'td-palette',
    slug: { vi: 'chuyen-ma-mau', en: 'color-converter' },
    name: { vi: 'Chuyển mã màu', en: 'Color converter' },
    short: {
      vi: 'Đổi màu HEX, RGB, HSL, CMYK; kiểm tra độ tương phản WCAG.',
      en: 'HEX, RGB, HSL, CMYK conversion and WCAG contrast check.',
    },
    keywords: {
      vi: ['ma mau hex', 'doi mau rgb', 'bang mau', 'do tuong phan mau', 'chon mau'],
      en: ['hex to rgb', 'color picker', 'contrast checker', 'rgb to hsl'],
    },
    updated: D,
    related: ['number-base', 'html-entities'],
  },
  {
    id: 'cron-helper',
    category: 'developer',
    icon: 'td-cron',
    slug: { vi: 'giai-thich-cron', en: 'cron-expression-explainer' },
    name: { vi: 'Giải thích biểu thức cron', en: 'Cron expression explainer' },
    short: {
      vi: 'Đọc biểu thức cron thành câu dễ hiểu, xem 10 lần chạy tới.',
      en: 'Explain cron expressions and list the next 10 runs.',
    },
    keywords: {
      vi: ['cron job', 'crontab', 'lich chay cron', 'bieu thuc cron'],
      en: ['crontab', 'cron schedule', 'cron parser'],
    },
    updated: D,
    related: ['timestamp-converter', 'regex-tester'],
  },
];
