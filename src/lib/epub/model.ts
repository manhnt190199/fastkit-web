/**
 * Mô hình nội dung sách EPUB dùng chung cho EPUB → PDF, EPUB → TXT (đọc) và PDF → EPUB (ghi).
 * Chỉ là dữ liệu thuần (chữ + đường dẫn ảnh trong gói) — không bao giờ chứa HTML của file gốc,
 * nên có thể gửi sang Worker và không có gì để "thực thi".
 */

/** Một đoạn chữ cùng kiểu. `text` có thể chứa '\n' (xuống dòng <br>) và '\t' (ngăn cách ô bảng). */
export interface Inline {
  text: string;
  bold?: boolean;
  italic?: boolean;
  /** Chữ mã (code/kbd/samp) — hiển thị như chữ thường vì chỉ có một bộ font. */
  mono?: boolean;
}

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface ListInfo {
  /** Mức lồng, từ 1. */
  depth: number;
  /** Ký hiệu đầu mục ("•", "3.") — chỉ có ở đoạn ĐẦU của mục, các đoạn tiếp theo trong cùng mục để trống. */
  marker?: string;
}

export type Block =
  | { k: 'h'; level: HeadingLevel; runs: Inline[] }
  | {
      k: 'p';
      runs: Inline[];
      list?: ListInfo;
      /** Mức trích dẫn (blockquote lồng nhau), từ 1. */
      quote?: number;
      /** Văn bản giữ nguyên khoảng trắng (<pre>). */
      pre?: boolean;
    }
  /** Ảnh: `src` là đường dẫn tuyệt đối TRONG gói EPUB (VD "OEBPS/images/a.jpg"). */
  | { k: 'img'; src: string; alt: string }
  | { k: 'hr' };

export interface EpubChapter {
  /** Đường dẫn tài liệu trong gói. */
  path: string;
  /** Tên chương (theo mục lục, hoặc tiêu đề đầu tiên trong chương); null nếu không rõ. */
  title: string | null;
  blocks: Block[];
  /** id phần tử → chỉ số khối bắt đầu từ phần tử đó (để mục lục trỏ vào giữa chương). */
  anchors: Record<string, number>;
}

export interface TocEntry {
  title: string;
  /** Mức lồng trong mục lục, từ 0. */
  depth: number;
  /** Chỉ số chương (trong `chapters`) và khối bắt đầu. */
  chapter: number;
  block: number;
}

export interface EpubMeta {
  title: string;
  author: string;
  language: string;
}

export interface EpubBook extends EpubMeta {
  chapters: EpubChapter[];
  toc: TocEntry[];
  /** Ảnh được tham chiếu trong các chương: đường dẫn trong gói → bytes (chỉ khi đọc kèm ảnh). */
  images: Map<string, Uint8Array>;
}

/** Chữ của một dãy inline (bỏ kiểu). */
export const runsText = (runs: readonly Inline[]): string => runs.map((r) => r.text).join('');
