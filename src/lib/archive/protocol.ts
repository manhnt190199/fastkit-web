/** Kiểu dữ liệu trao đổi giữa giao diện và archive.worker.ts. Chỉ chứa kiểu (không có mã chạy). */

export interface EntryInfo {
  /** Số thứ tự trong archive (dùng để yêu cầu giải nén). */
  index: number;
  /** Đường dẫn đã làm sạch (an toàn để hiển thị và ghi vào ZIP mới), các đoạn nối bằng "/". */
  path: string;
  /** Dung lượng sau giải nén; -1 nếu không biết trước. */
  size: number;
  encrypted: boolean;
}

export interface OpenResult {
  /** 'gzip' = file .gz chứa một file đơn (không phải TAR). */
  mode: 'libarchive' | 'gzip';
  entries: EntryInfo[];
  encrypted: boolean;
  /** Archive có nhiều mục hơn giới hạn → chỉ đọc phần đầu. */
  truncated: boolean;
  /** Số liên kết (symlink) / mục đặc biệt bị bỏ qua (không giải nén để an toàn). */
  skipped: number;
  /** Đọc được một phần rồi gặp lỗi (file hỏng / bị cắt). */
  partialError: string | null;
}

export interface PackOptions {
  /** null = tất cả. */
  indices: number[] | null;
  password: string | null;
  format: 'zip' | 'tgz';
  /** Mức nén 0–9. */
  level: number;
}

export type ArchiveRequest =
  | { id: number; op: 'open'; file: File; kind: string }
  | { id: number; op: 'extract'; indices: number[]; password: string | null }
  | ({ id: number; op: 'pack' } & PackOptions);

export type ArchiveResponse =
  | { id: number; type: 'progress'; value: number }
  | { id: number; type: 'done'; result: unknown }
  | { id: number; type: 'error'; code: string; message: string };

export interface ExtractedFile {
  index: number;
  data: Uint8Array;
}
