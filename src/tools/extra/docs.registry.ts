/**
 * Công cụ tài liệu / sách điện tử / trình chiếu: EPUB ↔ PDF, EPUB → TXT, Word → JPG, PowerPoint → JPG.
 * Mục registry (gộp vào TOOLS trong ../registry.ts). Chỉ import KIỂU từ ../registry.
 * Word/PowerPoint → JPG có chế độ "Chất lượng cao" (LibreOffice WASM) → cần COOP/COEP: xem bảng map nginx
 * trong deploy/nginx/conf.d/fastkit-http.conf và tests/unit/office-pages-nginx.test.ts.
 */
import type { Tool } from '../registry';

const D = '2026-12-09';

export const TOOLS_DOCS: Tool[] = [
  {
    id: 'epub-to-pdf',
    category: 'pdf',
    icon: 'dc-epub-pdf',
    slug: { vi: 'epub-sang-pdf', en: 'epub-to-pdf' },
    name: { vi: 'Chuyển EPUB sang PDF', en: 'EPUB to PDF' },
    short: {
      vi: 'Đổi sách điện tử EPUB thành PDF để đọc, in trên mọi thiết bị.',
      en: 'Turn EPUB e-books into PDFs you can read and print anywhere.',
    },
    keywords: {
      vi: ['epub sang pdf', 'doi sach dien tu', 'ebook sang pdf', 'in sach epub'],
      en: ['epub to pdf', 'ebook to pdf', 'convert epub', 'ebook converter'],
    },
    accepts: ['epub'],
    updated: D,
    related: ['pdf-to-epub', 'epub-to-txt'],
  },
  {
    id: 'pdf-to-epub',
    category: 'pdf',
    icon: 'dc-pdf-epub',
    slug: { vi: 'pdf-sang-epub', en: 'pdf-to-epub' },
    name: { vi: 'Chuyển PDF sang EPUB', en: 'PDF to EPUB' },
    short: {
      vi: 'Đổi PDF thành sách EPUB tự dàn trang, đọc dễ trên điện thoại, Kindle.',
      en: 'Turn a PDF into a reflowable EPUB for phones and e-readers.',
    },
    keywords: {
      vi: ['pdf sang epub', 'pdf sang ebook', 'doc pdf tren kindle', 'tao sach epub'],
      en: ['pdf to epub', 'pdf to ebook', 'pdf for kindle', 'ebook converter'],
    },
    accepts: ['pdf'],
    updated: D,
    related: ['epub-to-pdf', 'pdf-to-word', 'pdf-to-text'],
  },
  {
    id: 'word-to-image',
    category: 'pdf',
    icon: 'dc-word-jpg',
    slug: { vi: 'word-sang-jpg', en: 'word-to-jpg' },
    name: { vi: 'Chuyển Word sang JPG', en: 'Word to JPG' },
    short: {
      vi: 'Chuyển từng trang file Word (DOCX, DOC) thành ảnh JPG hoặc PNG.',
      en: 'Turn every page of a Word file (DOCX, DOC) into JPG or PNG images.',
    },
    keywords: {
      vi: ['word sang anh', 'doc sang jpg', 'docx sang jpg', 'chuyen word thanh hinh'],
      en: ['word to jpg', 'docx to jpg', 'doc to jpg', 'word to image'],
    },
    accepts: ['docx', 'doc'],
    updated: D,
    related: ['word-to-pdf', 'pdf-to-image'],
    variants: [
      { key: 'doc-jpg', slug: { vi: 'doc-sang-jpg', en: 'doc-to-jpg' }, label: { vi: 'DOC → JPG', en: 'DOC → JPG' } },
    ],
  },
  {
    id: 'powerpoint-to-image',
    category: 'pdf',
    icon: 'dc-ppt-jpg',
    slug: { vi: 'powerpoint-sang-jpg', en: 'powerpoint-to-jpg' },
    name: { vi: 'Chuyển PowerPoint sang JPG', en: 'PowerPoint to JPG' },
    short: {
      vi: 'Xuất từng slide PowerPoint (PPTX, PPT) thành ảnh JPG hoặc PNG.',
      en: 'Export each PowerPoint slide (PPTX, PPT) as a JPG or PNG image.',
    },
    keywords: {
      vi: ['powerpoint sang anh', 'pptx sang jpg', 'slide thanh anh', 'xuat slide ra anh'],
      en: ['powerpoint to jpg', 'pptx to jpg', 'ppt to image', 'slides to images'],
    },
    accepts: ['pptx', 'ppt'],
    updated: D,
    related: ['powerpoint-to-pdf', 'pdf-to-image'],
  },
  {
    id: 'epub-to-txt',
    category: 'text',
    icon: 'dc-epub-txt',
    slug: { vi: 'epub-sang-txt', en: 'epub-to-txt' },
    name: { vi: 'Chuyển EPUB sang TXT', en: 'EPUB to TXT' },
    short: {
      vi: 'Lấy toàn bộ chữ trong sách EPUB thành văn bản thuần, theo chương.',
      en: 'Extract all text from an EPUB e-book as plain text, chapter by chapter.',
    },
    keywords: {
      vi: ['epub sang txt', 'lay chu tu ebook', 'trich van ban epub'],
      en: ['epub to txt', 'epub to text', 'extract text from ebook'],
    },
    accepts: ['epub'],
    updated: D,
    related: ['epub-to-pdf', 'word-counter'],
  },
];
