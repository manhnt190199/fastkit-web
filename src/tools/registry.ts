/**
 * REGISTRY CÔNG CỤ — NGUỒN DUY NHẤT.
 * Thêm công cụ mới: thêm 1 mục ở đây + 1 component tại src/tools/<category>/<id>/Tool.tsx
 * + khai báo loader trong src/tools/loaders.ts + nội dung src/content/tools/{vi,en}/<id>.md.
 *
 * Slug đã công bố (sau go-live) KHÔNG được đổi. Nếu buộc phải đổi: thêm redirect trong
 * src/config/redirects.ts rồi chạy `pnpm run gen:redirects`.
 */

import { TOOLS_TEXTDEV } from './extra/textdev.registry';
import { TOOLS_IMAGE } from './extra/image.registry';
import { TOOLS_PDF } from './extra/pdf.registry';
import { TOOLS_CALC } from './extra/calc.registry';
import { TOOLS_MEDIA } from './extra/media.registry';
import { TOOLS_VECTOR } from './extra/vector.registry';
import { TOOLS_DOCS } from './extra/docs.registry';
import { TOOLS_FILE } from './extra/file.registry';
import { TOOLS_FENGSHUI } from './extra/fengshui.registry';

export type Locale = 'vi' | 'en';
export const LOCALES: Locale[] = ['vi', 'en'];

export type CategoryId =
  'pdf' | 'image' | 'media' | 'text' | 'file' | 'vietnam' | 'fengshui' | 'developer' | 'calculator';

/** Loại file nhận dạng bằng magic bytes (xem src/lib/security/magic-bytes.ts). */
export type FileKind =
  | 'pdf'
  | 'jpeg'
  | 'png'
  | 'webp'
  | 'gif'
  | 'bmp'
  | 'avif'
  | 'heic'
  | 'svg'
  // Office (Open XML = file ZIP; bản cũ .doc/.xls/.ppt = file OLE, chỉ chế độ LibreOffice đọc được)
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'doc'
  | 'xls'
  | 'ppt'
  // Âm thanh / video (xử lý bằng Mediabunny + WebCodecs của trình duyệt)
  | 'mp3'
  | 'm4a'
  | 'aac'
  | 'wav'
  | 'ogg'
  | 'opus'
  | 'flac'
  | 'mp4'
  | 'mov'
  | 'webm'
  | 'mkv'
  // File nén
  | 'zip'
  | 'rar'
  | '7z'
  | 'gz'
  | 'tar'
  | 'bz2'
  | 'xz'
  // Font
  | 'ttf'
  | 'otf'
  | 'woff'
  | 'woff2'
  // Sách điện tử
  | 'epub';

export const OFFICE_KINDS: FileKind[] = ['docx', 'xlsx', 'pptx', 'doc', 'xls', 'ppt'];

export const RASTER_IMAGES: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];
export const AUDIO_KINDS: FileKind[] = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'opus', 'flac'];
export const VIDEO_KINDS: FileKind[] = ['mp4', 'mov', 'webm', 'mkv'];
export const ARCHIVE_KINDS: FileKind[] = ['zip', 'rar', '7z', 'gz', 'tar', 'bz2', 'xz'];
export const FONT_KINDS: FileKind[] = ['ttf', 'otf', 'woff', 'woff2'];

export interface Category {
  id: CategoryId;
  slug: Record<Locale, string>;
  name: Record<Locale, string>;
  icon: string;
}

export const CATEGORIES: Category[] = [
  { id: 'pdf', slug: { vi: 'cong-cu-pdf', en: 'pdf-tools' }, name: { vi: 'PDF', en: 'PDF' }, icon: 'file' },
  {
    id: 'image',
    slug: { vi: 'cong-cu-anh', en: 'image-tools' },
    name: { vi: 'Ảnh', en: 'Image' },
    icon: 'image',
  },
  {
    id: 'fengshui',
    slug: { vi: 'cong-cu-phong-thuy', en: 'feng-shui-tools' },
    name: { vi: 'Phong thủy', en: 'Feng shui' },
    icon: 'fs-compass',
  },
  {
    id: 'media',
    slug: { vi: 'cong-cu-am-thanh-video', en: 'audio-video-tools' },
    name: { vi: 'Âm thanh & Video', en: 'Audio & Video' },
    icon: 'media',
  },
  {
    id: 'text',
    slug: { vi: 'cong-cu-van-ban', en: 'text-tools' },
    name: { vi: 'Văn bản', en: 'Text' },
    icon: 'count',
  },
  {
    id: 'vietnam',
    slug: { vi: 'cong-cu-viet-nam', en: 'vietnam-tools' },
    name: { vi: 'Việt Nam', en: 'Vietnam' },
    icon: 'star',
  },
  {
    id: 'developer',
    slug: { vi: 'cong-cu-lap-trinh', en: 'developer-tools' },
    name: { vi: 'Lập trình', en: 'Developer' },
    icon: 'json',
  },
  {
    id: 'calculator',
    slug: { vi: 'cong-cu-tinh-toan', en: 'calculators' },
    name: { vi: 'Tính toán', en: 'Calculators' },
    icon: 'calculator',
  },
  {
    id: 'file',
    slug: { vi: 'cong-cu-file-nen', en: 'file-tools' },
    name: { vi: 'File & Nén', en: 'Files & Archives' },
    icon: 'archive',
  },
];

export interface ToolVariant {
  /** Khoá biến thể, truyền vào component qua prop `variant`. */
  key: string;
  slug: { vi: string; en?: string };
  /** Nhãn nút chọn biến thể trên trang công cụ (VD "WebP → PNG"). Không có → "<key> cm" (ảnh thẻ). */
  label?: Record<Locale, string>;
}

export interface Tool {
  /** ID cố định (tiếng Anh, kebab-case). Dùng làm tên thư mục, tên file nội dung, khoá localStorage. */
  id: string;
  category: CategoryId;
  icon: string;
  /** Không có `en` nghĩa là công cụ chỉ có bản tiếng Việt. */
  slug: { vi: string; en?: string };
  /** Tên ngắn, hiển thị trên thẻ và breadcrumb. Tên en luôn có để tìm kiếm bằng từ khoá tiếng Anh. */
  name: Record<Locale, string>;
  /** Mô tả 1 câu trên thẻ công cụ. */
  short: Record<Locale, string>;
  /** Từ khoá tìm kiếm bổ sung (không cần dấu; tìm kiếm tự bỏ dấu). */
  keywords: Record<Locale, string[]>;
  /** Loại file công cụ nhận — dùng để gợi ý công cụ khi thả file ở trang chủ. */
  accepts?: FileKind[];
  /** Ngày cập nhật nội dung/chức năng gần nhất (YYYY-MM-DD) — dùng cho lastmod của sitemap. */
  updated: string;
  /** ID công cụ liên quan (ngoài các công cụ cùng danh mục). */
  related?: string[];
  /** Trang biến thể (VD ảnh thẻ 3x4, 4x6, 2x3): mỗi biến thể có slug + nội dung riêng. */
  variants?: ToolVariant[];
  /** Nhãn thanh chọn biến thể khi không phải cặp định dạng/cỡ ảnh (VD "Chọn việc cần xem"). */
  variantNav?: { label: Record<Locale, string>; all: Record<Locale, string> };
}

const D = '2026-12-04';

/** Biến thể "<từ> → <sang>" (VD webp-png: /webp-sang-png, /en/webp-to-png). */
const imagePair = (from: string, to: string): ToolVariant => ({
  key: `${from}-${to}`,
  slug: { vi: `${from}-sang-${to}`, en: `${from}-to-${to}` },
  label: {
    vi: `${from.toUpperCase()} → ${to.toUpperCase()}`,
    en: `${from.toUpperCase()} → ${to.toUpperCase()}`,
  },
});

const BASE_TOOLS: Tool[] = [
  // ───────────────────────────── PDF ─────────────────────────────
  {
    id: 'merge-pdf',
    category: 'pdf',
    icon: 'merge',
    slug: { vi: 'ghep-pdf', en: 'merge-pdf' },
    name: { vi: 'Ghép PDF', en: 'Merge PDF' },
    short: {
      vi: 'Gộp nhiều file PDF thành một, sắp xếp theo ý muốn.',
      en: 'Combine several PDFs into one, in any order.',
    },
    keywords: { vi: ['gop pdf', 'noi pdf', 'ghep file pdf'], en: ['combine pdf', 'join pdf'] },
    accepts: ['pdf'],
    updated: D,
    related: ['split-pdf', 'reorder-pdf', 'image-to-pdf'],
  },
  {
    id: 'split-pdf',
    category: 'pdf',
    icon: 'split',
    slug: { vi: 'tach-pdf', en: 'split-pdf' },
    name: { vi: 'Tách PDF', en: 'Split PDF' },
    short: {
      vi: 'Tách PDF theo khoảng trang hoặc lấy ra từng trang.',
      en: 'Split a PDF by page ranges or into single pages.',
    },
    keywords: { vi: ['cat pdf', 'chia pdf', 'trich trang pdf'], en: ['extract pages', 'separate pdf'] },
    accepts: ['pdf'],
    updated: D,
    related: ['merge-pdf', 'reorder-pdf'],
  },
  {
    id: 'compress-pdf',
    category: 'pdf',
    icon: 'compress',
    slug: { vi: 'nen-pdf', en: 'compress-pdf' },
    name: { vi: 'Nén PDF', en: 'Compress PDF' },
    short: {
      vi: 'Giảm dung lượng PDF để gửi email, nộp hồ sơ online.',
      en: 'Shrink PDF file size for email and online forms.',
    },
    keywords: { vi: ['giam dung luong pdf', 'lam nhe pdf'], en: ['reduce pdf size', 'shrink pdf'] },
    accepts: ['pdf'],
    updated: D,
    related: ['compress-image', 'split-pdf'],
  },
  {
    id: 'rotate-pdf',
    category: 'pdf',
    icon: 'rotate',
    slug: { vi: 'xoay-pdf', en: 'rotate-pdf' },
    name: { vi: 'Xoay trang PDF', en: 'Rotate PDF' },
    short: {
      vi: 'Xoay một vài hoặc tất cả trang PDF rồi lưu lại.',
      en: 'Rotate some or all PDF pages and save.',
    },
    keywords: { vi: ['quay pdf', 'xoay file pdf'], en: ['turn pdf pages'] },
    accepts: ['pdf'],
    updated: D,
    related: ['reorder-pdf', 'merge-pdf'],
  },
  {
    id: 'reorder-pdf',
    category: 'pdf',
    icon: 'reorder',
    slug: { vi: 'sap-xep-trang-pdf', en: 'reorder-pdf-pages' },
    name: { vi: 'Sắp xếp trang PDF', en: 'Reorder PDF pages' },
    short: {
      vi: 'Đổi thứ tự, xoá bớt trang PDF bằng cách kéo thả.',
      en: 'Rearrange or delete PDF pages with drag and drop.',
    },
    keywords: {
      vi: ['doi thu tu trang pdf', 'xoa trang pdf'],
      en: ['rearrange pdf', 'delete pdf pages', 'organize pdf'],
    },
    accepts: ['pdf'],
    updated: D,
    related: ['rotate-pdf', 'split-pdf'],
  },
  {
    id: 'pdf-to-image',
    category: 'pdf',
    icon: 'pdf-image',
    slug: { vi: 'pdf-sang-anh', en: 'pdf-to-image' },
    name: { vi: 'PDF sang ảnh', en: 'PDF to image' },
    short: {
      vi: 'Chuyển từng trang PDF thành ảnh JPG hoặc PNG.',
      en: 'Turn each PDF page into a JPG or PNG image.',
    },
    keywords: {
      vi: ['pdf sang jpg', 'pdf sang png', 'chuyen pdf thanh anh'],
      en: ['pdf to jpg', 'pdf to png'],
    },
    accepts: ['pdf'],
    updated: D,
    related: ['image-to-pdf', 'compress-image'],
  },
  {
    id: 'image-to-pdf',
    category: 'pdf',
    icon: 'image-pdf',
    slug: { vi: 'anh-sang-pdf', en: 'image-to-pdf' },
    name: { vi: 'Ảnh sang PDF', en: 'Image to PDF' },
    short: {
      vi: 'Gộp ảnh JPG, PNG thành một file PDF.',
      en: 'Combine JPG and PNG images into a single PDF.',
    },
    keywords: {
      vi: ['jpg sang pdf', 'chuyen anh thanh pdf', 'scan anh sang pdf'],
      en: ['jpg to pdf', 'png to pdf'],
    },
    accepts: ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic'],
    updated: D,
    related: ['pdf-to-image', 'merge-pdf', 'compress-pdf'],
  },

  // ───────────────────────────── ẢNH ─────────────────────────────
  {
    id: 'compress-image',
    category: 'image',
    icon: 'compress',
    slug: { vi: 'nen-anh', en: 'compress-image' },
    name: { vi: 'Nén ảnh', en: 'Compress image' },
    short: {
      vi: 'Giảm dung lượng JPG, PNG, WebP mà vẫn giữ ảnh đẹp.',
      en: 'Make JPG, PNG and WebP files smaller, still sharp.',
    },
    keywords: {
      vi: ['giam dung luong anh', 'giam kb anh', 'nen jpg'],
      en: ['reduce image size', 'image compressor', 'shrink photo'],
    },
    accepts: RASTER_IMAGES,
    updated: D,
    related: ['resize-image', 'convert-image', 'compress-pdf'],
  },
  {
    id: 'convert-image',
    category: 'image',
    icon: 'convert',
    slug: { vi: 'doi-dinh-dang-anh', en: 'image-converter' },
    name: { vi: 'Đổi định dạng ảnh', en: 'Image converter' },
    short: {
      vi: 'Chuyển đổi qua lại giữa JPG, PNG và WebP.',
      en: 'Convert images between JPG, PNG and WebP.',
    },
    keywords: {
      vi: ['png sang jpg', 'webp sang jpg', 'jpg sang png', 'chuyen dinh dang anh'],
      en: ['png to jpg', 'webp to png', 'jpg to webp'],
    },
    accepts: [...RASTER_IMAGES, 'svg'],
    updated: '2026-12-09',
    related: ['heic-to-jpg', 'compress-image'],
    // Trang riêng cho từng cặp định dạng (chọn sẵn định dạng ra; nhận mọi loại ảnh như trang chính).
    variants: [
      imagePair('webp', 'png'),
      imagePair('webp', 'jpg'),
      imagePair('avif', 'jpg'),
      imagePair('avif', 'png'),
      imagePair('png', 'jpg'),
      imagePair('jpg', 'png'),
    ],
  },
  {
    id: 'heic-to-jpg',
    category: 'image',
    icon: 'camera',
    slug: { vi: 'heic-sang-jpg', en: 'heic-to-jpg' },
    name: { vi: 'HEIC sang JPG', en: 'HEIC to JPG' },
    short: { vi: 'Mở ảnh chụp từ iPhone (HEIC) và đổi sang JPG.', en: 'Convert iPhone HEIC photos to JPG.' },
    keywords: { vi: ['anh iphone', 'mo file heic', 'heif'], en: ['heif to jpg', 'iphone photo converter'] },
    accepts: ['heic'],
    updated: '2026-12-09',
    related: ['convert-image', 'compress-image'],
    variants: [imagePair('heic', 'png')],
  },
  {
    id: 'resize-image',
    category: 'image',
    icon: 'resize',
    slug: { vi: 'doi-kich-thuoc-anh', en: 'resize-image' },
    name: { vi: 'Đổi kích thước ảnh', en: 'Resize image' },
    short: {
      vi: 'Đổi kích thước ảnh theo pixel hoặc phần trăm.',
      en: 'Resize images by pixels or percentage.',
    },
    keywords: {
      vi: ['thay doi kich thuoc anh', 'resize anh', 'thu nho anh'],
      en: ['image resizer', 'scale image'],
    },
    accepts: RASTER_IMAGES,
    updated: D,
    related: ['crop-image', 'compress-image'],
  },
  {
    id: 'crop-image',
    category: 'image',
    icon: 'crop',
    slug: { vi: 'cat-anh', en: 'crop-image' },
    name: { vi: 'Cắt ảnh', en: 'Crop image' },
    short: {
      vi: 'Cắt ảnh tự do hoặc theo tỉ lệ 1:1, 4:3, 16:9.',
      en: 'Crop freely or to 1:1, 4:3, 16:9 ratios.',
    },
    keywords: { vi: ['crop anh', 'cat khung anh'], en: ['image cropper', 'cut image'] },
    accepts: RASTER_IMAGES,
    updated: D,
    related: ['resize-image', 'id-photo'],
  },
  {
    id: 'remove-exif',
    category: 'image',
    icon: 'shield',
    slug: { vi: 'xoa-exif-anh', en: 'remove-exif' },
    name: { vi: 'Xoá thông tin EXIF', en: 'Remove EXIF data' },
    short: {
      vi: 'Xoá vị trí GPS, thông tin máy chụp khỏi ảnh.',
      en: 'Strip GPS location and camera info from photos.',
    },
    keywords: {
      vi: ['xoa vi tri anh', 'xoa metadata', 'an thong tin anh'],
      en: ['strip metadata', 'remove gps from photo'],
    },
    accepts: ['jpeg', 'png', 'webp'],
    updated: D,
    related: ['compress-image', 'convert-image'],
  },

  // ─────────────────────────── VĂN BẢN ───────────────────────────
  {
    id: 'word-counter',
    category: 'text',
    icon: 'count',
    slug: { vi: 'dem-tu', en: 'word-counter' },
    name: { vi: 'Đếm từ, ký tự', en: 'Word counter' },
    short: {
      vi: 'Đếm số từ, ký tự, câu, đoạn và thời gian đọc.',
      en: 'Count words, characters, sentences and reading time.',
    },
    keywords: { vi: ['dem ky tu', 'dem chu', 'so tu'], en: ['character counter', 'letter count'] },
    updated: D,
    related: ['case-converter', 'remove-duplicate-lines'],
  },
  {
    id: 'case-converter',
    category: 'text',
    icon: 'case',
    slug: { vi: 'chuyen-chu-hoa-thuong', en: 'case-converter' },
    name: { vi: 'Chuyển chữ hoa/thường', en: 'Case converter' },
    short: {
      vi: 'IN HOA, chữ thường, Viết Hoa Đầu Từ chỉ một lần bấm.',
      en: 'UPPER, lower, Title Case and more in one click.',
    },
    keywords: { vi: ['viet hoa', 'in hoa', 'chu thuong'], en: ['uppercase', 'lowercase', 'title case'] },
    updated: D,
    related: ['word-counter', 'remove-accents'],
  },
  {
    id: 'text-compare',
    category: 'text',
    icon: 'compare',
    slug: { vi: 'so-sanh-van-ban', en: 'text-compare' },
    name: { vi: 'So sánh văn bản', en: 'Text compare' },
    short: { vi: 'Tìm điểm khác nhau giữa hai đoạn văn bản.', en: 'Find the differences between two texts.' },
    keywords: { vi: ['tim khac biet', 'so sanh 2 doan van'], en: ['diff checker', 'text diff'] },
    updated: D,
    related: ['remove-duplicate-lines', 'json-formatter'],
  },
  {
    id: 'remove-duplicate-lines',
    category: 'text',
    icon: 'dedupe',
    slug: { vi: 'xoa-dong-trung', en: 'remove-duplicate-lines' },
    name: { vi: 'Xoá dòng trùng', en: 'Remove duplicate lines' },
    short: { vi: 'Lọc bỏ các dòng lặp lại, sắp xếp danh sách.', en: 'Remove repeated lines and sort lists.' },
    keywords: { vi: ['loc trung', 'xoa trung lap', 'loc danh sach'], en: ['dedupe', 'unique lines'] },
    updated: D,
    related: ['text-compare', 'word-counter'],
  },

  // ─────────────────────────── VIỆT NAM ──────────────────────────
  {
    id: 'id-photo',
    category: 'vietnam',
    icon: 'id-photo',
    slug: { vi: 'cat-anh-the', en: 'id-photo' },
    name: { vi: 'Cắt ảnh thẻ', en: 'ID photo maker' },
    short: {
      vi: 'Cắt ảnh thẻ 3x4, 4x6, 2x3 đúng chuẩn, in được ngay.',
      en: 'Crop passport and visa photos to standard sizes.',
    },
    keywords: {
      vi: ['anh the', 'anh 3x4', 'anh 4x6', 'anh ho chieu', 'anh visa'],
      en: ['passport photo', 'visa photo'],
    },
    accepts: ['jpeg', 'png', 'webp', 'heic'],
    updated: D,
    related: ['crop-image', 'resize-image'],
    variants: [
      { key: '3x4', slug: { vi: 'cat-anh-the-3x4' } },
      { key: '4x6', slug: { vi: 'cat-anh-the-4x6' } },
      { key: '2x3', slug: { vi: 'cat-anh-the-2x3' } },
    ],
  },
  {
    id: 'number-to-words',
    category: 'vietnam',
    icon: 'number-words',
    slug: { vi: 'doc-so-thanh-chu' },
    name: { vi: 'Đọc số thành chữ', en: 'Number to Vietnamese words' },
    short: {
      vi: 'Viết số tiền bằng chữ cho hoá đơn, hợp đồng.',
      en: 'Spell out amounts in Vietnamese words.',
    },
    keywords: { vi: ['so tien bang chu', 'doc so tien', 'viet so thanh chu'], en: ['number to words'] },
    updated: D,
    related: ['salary-calculator', 'vietqr'],
  },
  {
    id: 'remove-accents',
    category: 'vietnam',
    icon: 'accent',
    slug: { vi: 'bo-dau-tieng-viet', en: 'remove-vietnamese-accents' },
    name: { vi: 'Bỏ dấu tiếng Việt', en: 'Remove Vietnamese accents' },
    short: {
      vi: 'Chuyển tiếng Việt có dấu thành không dấu.',
      en: 'Convert Vietnamese text to plain ASCII letters.',
    },
    keywords: { vi: ['xoa dau', 'chuyen khong dau', 'go dau'], en: ['strip diacritics', 'remove tones'] },
    updated: D,
    related: ['slug-generator', 'case-converter'],
  },
  {
    id: 'slug-generator',
    category: 'vietnam',
    icon: 'link',
    slug: { vi: 'tao-slug', en: 'slug-generator' },
    name: { vi: 'Tạo slug URL', en: 'Slug generator' },
    short: {
      vi: 'Tạo đường dẫn thân thiện SEO từ tiêu đề tiếng Việt.',
      en: 'Make SEO-friendly URL slugs from any title.',
    },
    keywords: { vi: ['duong dan', 'url than thien', 'permalink'], en: ['url slug', 'permalink'] },
    updated: D,
    related: ['remove-accents', 'url-encode'],
  },
  {
    id: 'legacy-to-unicode',
    category: 'vietnam',
    icon: 'font',
    slug: { vi: 'chuyen-tcvn3-vni-sang-unicode' },
    name: { vi: 'TCVN3/VNI sang Unicode', en: 'TCVN3/VNI to Unicode' },
    short: {
      vi: 'Sửa lỗi font .VnTime, VNI-Times sang Unicode.',
      en: 'Convert legacy Vietnamese fonts to Unicode.',
    },
    keywords: {
      vi: ['loi font', 'vntime', 'vni times', 'abc', 'chuyen ma'],
      en: ['vietnamese font converter'],
    },
    updated: D,
    related: ['remove-accents', 'case-converter'],
  },
  {
    id: 'lunar-converter',
    category: 'vietnam',
    icon: 'calendar',
    slug: { vi: 'doi-ngay-am-duong', en: 'lunar-calendar-converter' },
    name: { vi: 'Đổi ngày âm dương', en: 'Lunar calendar converter' },
    short: {
      vi: 'Đổi ngày âm lịch sang dương lịch và ngược lại.',
      en: 'Convert between Vietnamese lunar and solar dates.',
    },
    keywords: { vi: ['am lich', 'lich am', 'xem ngay am'], en: ['vietnamese lunar calendar', 'tet date'] },
    updated: D,
    related: ['good-day', 'auspicious-date-finder', 'salary-calculator', 'number-to-words'],
  },
  {
    id: 'vietqr',
    category: 'vietnam',
    icon: 'qr',
    slug: { vi: 'tao-ma-qr-chuyen-khoan', en: 'vietqr-generator' },
    name: { vi: 'Tạo mã QR chuyển khoản', en: 'VietQR generator' },
    short: { vi: 'Tạo mã VietQR có sẵn số tiền và nội dung.', en: 'Create bank transfer QR codes (VietQR).' },
    keywords: {
      vi: ['qr ngan hang', 'vietqr', 'qr thanh toan', 'napas'],
      en: ['bank qr code', 'payment qr'],
    },
    updated: D,
    related: ['number-to-words', 'salary-calculator'],
  },
  {
    id: 'salary-calculator',
    category: 'vietnam',
    icon: 'salary',
    slug: { vi: 'tinh-luong-gross-net', en: 'vietnam-salary-calculator' },
    name: { vi: 'Tính lương Gross Net', en: 'Salary calculator (Vietnam)' },
    short: {
      vi: 'Quy đổi lương Gross ↔ Net, tính bảo hiểm và thuế TNCN.',
      en: 'Gross ↔ net salary, insurance and income tax.',
    },
    keywords: {
      vi: ['thue tncn', 'luong net', 'bao hiem xa hoi', 'giam tru gia canh'],
      en: ['net salary', 'personal income tax'],
    },
    updated: D,
    related: ['number-to-words', 'vietqr'],
  },

  // ─────────────────────────── LẬP TRÌNH ─────────────────────────
  {
    id: 'json-formatter',
    category: 'developer',
    icon: 'json',
    slug: { vi: 'dinh-dang-json', en: 'json-formatter' },
    name: { vi: 'Định dạng JSON', en: 'JSON formatter' },
    short: { vi: 'Làm đẹp, rút gọn và kiểm tra lỗi JSON.', en: 'Beautify, minify and validate JSON.' },
    keywords: {
      vi: ['json beautify', 'kiem tra json'],
      en: ['json beautifier', 'json validator', 'json minify'],
    },
    updated: D,
    related: ['base64', 'url-encode'],
  },
  {
    id: 'base64',
    category: 'developer',
    icon: 'binary',
    slug: { vi: 'ma-hoa-base64', en: 'base64-encode-decode' },
    name: { vi: 'Mã hoá Base64', en: 'Base64 encode/decode' },
    short: {
      vi: 'Mã hoá, giải mã Base64 cho văn bản và file.',
      en: 'Encode and decode Base64 text and files.',
    },
    keywords: { vi: ['giai ma base64', 'base64 decode'], en: ['base64 decoder', 'base64 encoder'] },
    updated: D,
    related: ['url-encode', 'json-formatter'],
  },
  {
    id: 'url-encode',
    category: 'developer',
    icon: 'globe',
    slug: { vi: 'ma-hoa-url', en: 'url-encode-decode' },
    name: { vi: 'Mã hoá URL', en: 'URL encode/decode' },
    short: { vi: 'Mã hoá và giải mã ký tự đặc biệt trong URL.', en: 'Percent-encode and decode URLs.' },
    keywords: { vi: ['giai ma url', 'percent encoding'], en: ['url decoder', 'percent encoding'] },
    updated: D,
    related: ['base64', 'slug-generator'],
  },
  {
    id: 'uuid-generator',
    category: 'developer',
    icon: 'dice',
    slug: { vi: 'tao-uuid', en: 'uuid-generator' },
    name: { vi: 'Tạo UUID', en: 'UUID generator' },
    short: { vi: 'Tạo UUID v4, v7 ngẫu nhiên, hàng loạt.', en: 'Generate random UUID v4 and v7 in bulk.' },
    keywords: { vi: ['guid', 'ma dinh danh'], en: ['guid generator', 'uuid v4', 'uuid v7'] },
    updated: D,
    related: ['password-generator', 'base64'],
  },
  {
    id: 'password-generator',
    category: 'developer',
    icon: 'lock',
    slug: { vi: 'tao-mat-khau', en: 'password-generator' },
    name: { vi: 'Tạo mật khẩu', en: 'Password generator' },
    short: {
      vi: 'Tạo mật khẩu mạnh, ngẫu nhiên ngay trên máy bạn.',
      en: 'Create strong random passwords on your device.',
    },
    keywords: {
      vi: ['mat khau manh', 'sinh mat khau', 'pass ngau nhien'],
      en: ['random password', 'strong password'],
    },
    updated: D,
    related: ['uuid-generator'],
  },
];

// ───────────────────────────── Tiện ích ─────────────────────────────

/**
 * Công cụ chủ đạo: xếp lên đầu danh mục (trang chủ hiện 8 công cụ đầu mỗi danh mục).
 * Không nằm trong danh sách → giữ thứ tự khai báo.
 */
const FEATURED: string[] = [
  'merge-pdf',
  'split-pdf',
  'compress-pdf',
  'pdf-to-word',
  'pdf-to-powerpoint',
  'pdf-to-excel',
  'word-to-pdf',
  'powerpoint-to-pdf',
  'excel-to-pdf',
  'edit-pdf',
  'pdf-to-image',
  'image-to-pdf',
];
const rank = (t: Tool) => {
  const i = FEATURED.indexOf(t.id);
  return i < 0 ? FEATURED.length : i;
};

export const TOOLS: Tool[] = [
  ...BASE_TOOLS,
  ...TOOLS_TEXTDEV,
  ...TOOLS_IMAGE,
  ...TOOLS_PDF,
  ...TOOLS_CALC,
  ...TOOLS_MEDIA,
  ...TOOLS_VECTOR,
  ...TOOLS_DOCS,
  ...TOOLS_FILE,
  ...TOOLS_FENGSHUI,
]
  .map((t, i) => ({ t, i }))
  .sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i)
  .map((x) => x.t);

export const TOOL_COUNT = TOOLS.length;

export function getTool(id: string): Tool {
  const t = TOOLS.find((x) => x.id === id);
  if (!t) throw new Error(`Không có công cụ "${id}" trong registry`);
  return t;
}

export function getCategory(id: CategoryId): Category {
  const c = CATEGORIES.find((x) => x.id === id);
  if (!c) throw new Error(`Không có danh mục "${id}"`);
  return c;
}

export function toolsInCategory(id: CategoryId, locale?: Locale): Tool[] {
  return TOOLS.filter((t) => t.category === id && (!locale || hasLocale(t, locale)));
}

/** Danh mục có ít nhất một công cụ ở ngôn ngữ này (VD "Phong thủy" chỉ có bản tiếng Việt). */
export function categoriesFor(locale: Locale): Category[] {
  return CATEGORIES.filter((c) => toolsInCategory(c.id, locale).length > 0);
}

export function hasLocale(t: Tool, locale: Locale): boolean {
  return locale === 'vi' || !!t.slug.en;
}

/** Đường dẫn tương đối tới trang công cụ: "/nen-anh" hoặc "/en/compress-image". */
export function toolPath(t: Tool, locale: Locale): string | undefined {
  if (locale === 'vi') return `/${t.slug.vi}`;
  return t.slug.en ? `/en/${t.slug.en}` : undefined;
}

export function categoryPath(c: Category, locale: Locale): string {
  return locale === 'vi' ? `/${c.slug.vi}` : `/en/${c.slug.en}`;
}

export function homePath(locale: Locale): string {
  return locale === 'vi' ? '/' : '/en';
}

/** Công cụ liên quan: danh sách `related` trước, sau đó bổ sung công cụ cùng danh mục, tối đa `max`. */
export function relatedTools(t: Tool, locale: Locale, max = 4): Tool[] {
  const out: Tool[] = [];
  const push = (x: Tool | undefined) => {
    if (x && x.id !== t.id && hasLocale(x, locale) && !out.includes(x)) out.push(x);
  };
  for (const id of t.related ?? []) push(TOOLS.find((x) => x.id === id));
  for (const x of toolsInCategory(t.category, locale)) push(x);
  return out.slice(0, max);
}

/** Gợi ý công cụ theo loại file (trang chủ, vùng thả file). */
export function toolsForFileKind(kind: FileKind, locale: Locale): Tool[] {
  return TOOLS.filter((t) => t.accepts?.includes(kind) && hasLocale(t, locale));
}
