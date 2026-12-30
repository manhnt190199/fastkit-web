/**
 * Lớp bọc mỏng quanh libarchive (WebAssembly, từ gói libarchive.js — chỉ dùng phần glue + .wasm, KHÔNG dùng
 * client Comlink của gói vì nó dựng cây thư mục bằng object thường theo tên file trong archive → có thể bị
 * "prototype pollution" với tên như "__proto__/x").
 *
 * - Mỗi mục được xác định bằng số thứ tự (index) khi duyệt, không bằng tên (tên có thể trùng / độc hại).
 * - Giới hạn số mục và tổng dung lượng giải nén TRƯỚC khi cấp phát (chống zip bomb). libarchive chỉ đọc đúng
 *   số byte đã khai báo của mục nên dữ liệu ra không vượt con số đã kiểm tra.
 * - Không import alias "@/…": chạy trong Worker và trong test (Node).
 */

export type EntryType = 'file' | 'dir' | 'link' | 'other';

export interface RawEntry {
  index: number;
  /** Đường dẫn gốc trong archive (CHƯA làm sạch). */
  path: string;
  /** Dung lượng khai báo; -1 nếu không đọc được / quá lớn. */
  size: number;
  type: EntryType;
  encrypted: boolean;
}

export interface ListResult {
  entries: RawEntry[];
  /** Có mục bị mã hoá (cần mật khẩu khi giải nén). */
  encrypted: boolean;
  /** Dừng liệt kê vì vượt số mục tối đa. */
  truncated: boolean;
  /** Đọc được một phần rồi gặp lỗi (file hỏng / bị cắt). */
  partialError: string | null;
}

export type ArchiveErrorCode =
  | 'needPassword'
  | 'badPassword'
  | 'encryptedUnsupported'
  | 'unsupported'
  | 'corrupt'
  | 'tooBig'
  | 'tooMany'
  /** .bz2/.xz chứa một file đơn (không phải TAR): libarchive bản này không đọc được. */
  | 'singleCompressed';

export class ArchiveError extends Error {
  constructor(
    public code: ArchiveErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/** Phân loại thông báo lỗi tiếng Anh của libarchive. */
export function classifyLibarchiveError(msg: string): ArchiveErrorCode {
  const m = msg.toLowerCase();
  if (/passphrase required|password required|missing passphrase/.test(m)) return 'needPassword';
  if (/incorrect passphrase|wrong passphrase|bad password|incorrect password/.test(m)) return 'badPassword';
  if (/encrypt|decrypt|crypto|passphrase/.test(m)) return 'encryptedUnsupported';
  if (/unrecognized archive format|unsupported|not supported|unknown/.test(m)) return 'unsupported';
  return 'corrupt';
}

/** Phần Module emscripten cần dùng. */
export interface LaModule {
  HEAPU8: Uint8Array;
  cwrap: (name: string, ret: string | null, args: string[]) => (...args: unknown[]) => unknown;
}

const TYPE_MAP: Record<number, EntryType> = { 32768: 'file', 16384: 'dir', 40960: 'link' };

/** Số byte đọc thêm sau dung lượng khai báo để phát hiện dữ liệu thừa (xem LaArchive.readData). */
const PROBE = 72;
/** Số byte đầu của một khối nhớ đã free mà bộ cấp phát (dlmalloc) có thể ghi thông tin quản lý vào. */
const ALLOC_HEAD = 24;
/** Dãy byte mẫu (giả ngẫu nhiên, cố định) để nhận ra vùng nhớ chưa bị ghi. */
const probeByte = (i: number) => (Math.imul(i + 1, 2654435761) >>> 24) & 0xff;

export interface LaApi {
  mod: LaModule;
  /** Thông báo stderr của libarchive trong lần gọi gần nhất. */
  errs: string[];
  openArchive: (ptr: number, len: number, pass: string | null, locale: string) => number;
  nextEntry: (a: number) => number;
  fileData: (a: number, size: number) => number;
  skip: (a: number) => number;
  close: (a: number) => void;
  entrySize: (e: number) => number;
  entryName: (e: number) => string | null;
  entryType: (e: number) => number;
  entryEncrypted: (e: number) => number;
  errorString: (a: number) => string | null;
  malloc: (n: number) => number;
  free: (p: number) => void;
}

/** Gắn các hàm C của libarchive. `errs` phải là mảng mà Module.printErr đẩy thông báo vào. */
export function bindLibarchive(mod: LaModule, errs: string[]): LaApi {
  const c = mod.cwrap.bind(mod);
  return {
    mod,
    errs,
    openArchive: c('archive_open', 'number', ['number', 'number', 'string', 'string']) as LaApi['openArchive'],
    nextEntry: c('get_next_entry', 'number', ['number']) as LaApi['nextEntry'],
    fileData: c('get_filedata', 'number', ['number', 'number']) as LaApi['fileData'],
    skip: c('archive_read_data_skip', 'number', ['number']) as LaApi['skip'],
    close: c('archive_close', null, ['number']) as LaApi['close'],
    entrySize: c('archive_entry_size', 'number', ['number']) as LaApi['entrySize'],
    entryName: c('archive_entry_pathname', 'string', ['number']) as LaApi['entryName'],
    entryType: c('archive_entry_filetype', 'number', ['number']) as LaApi['entryType'],
    entryEncrypted: c('archive_entry_is_encrypted', 'number', ['number']) as LaApi['entryEncrypted'],
    errorString: c('archive_error_string', 'string', ['number']) as LaApi['errorString'],
    malloc: c('malloc', 'number', ['number']) as LaApi['malloc'],
    free: c('free', null, ['number']) as LaApi['free'],
  };
}

export interface ExtractLimits {
  /** Tổng dung lượng giải nén tối đa trong một lần. */
  maxTotalBytes: number;
}

/** Một archive đã nạp vào bộ nhớ WebAssembly. Gọi dispose() khi xong. */
export class LaArchive {
  private ptr: number;
  private len: number;

  constructor(
    private api: LaApi,
    data: Uint8Array,
  ) {
    this.len = data.length;
    this.ptr = api.malloc(Math.max(1, data.length));
    if (!this.ptr) throw new ArchiveError('tooBig', 'archive: out of memory');
    api.mod.HEAPU8.set(data, this.ptr);
  }

  dispose(): void {
    if (this.ptr) this.api.free(this.ptr);
    this.ptr = 0;
  }

  private open(password: string | null): number {
    this.api.errs.length = 0;
    const a = this.api.openArchive(this.ptr, this.len, password, 'en_US.UTF-8');
    if (!a) throw new ArchiveError('corrupt', 'archive: open failed');
    // Lỗi khi mở (định dạng lạ, file hỏng): wrapper C in ra "Memory read error" rồi lý do.
    if (this.api.errs.some((m) => /memory read error/i.test(m))) {
      const reason = this.api.errs.filter((m) => !/memory read error/i.test(m)).join('; ') || 'open failed';
      this.api.close(a);
      throw new ArchiveError(classifyLibarchiveError(reason), reason);
    }
    return a;
  }

  private readEntry(e: number, index: number): RawEntry {
    const api = this.api;
    const size = api.entrySize(e);
    const t = TYPE_MAP[api.entryType(e)] ?? 'other';
    return {
      index,
      path: api.entryName(e) ?? '',
      size: typeof size === 'number' && size >= 0 ? size : -1,
      type: t,
      encrypted: api.entryEncrypted(e) > 0,
    };
  }

  /** Liệt kê mục (không giải nén dữ liệu). */
  list(maxEntries: number): ListResult {
    const a = this.open(null);
    const entries: RawEntry[] = [];
    let truncated = false;
    try {
      for (let i = 0; ; i++) {
        const e = this.api.nextEntry(a);
        if (!e) break;
        if (entries.length >= maxEntries) {
          truncated = true;
          break;
        }
        entries.push(this.readEntry(e, i));
        this.api.skip(a);
      }
    } finally {
      this.api.close(a);
    }
    const errs = this.api.errs.filter((m) => m && !/^error:\s*(\(null\))?$/i.test(m.trim()));
    if (!entries.length && errs.length) {
      const reason = errs.join('; ');
      throw new ArchiveError(classifyLibarchiveError(reason), reason);
    }
    return {
      entries,
      encrypted: entries.some((x) => x.encrypted),
      truncated,
      partialError: errs.length ? errs.join('; ') : null,
    };
  }

  /**
   * Đọc dữ liệu một mục: đúng `size` byte đã khai báo, đồng thời phát hiện mục có NHIỀU dữ liệu hơn khai báo
   * (file hỏng / cố ý khai báo sai) → ArchiveError('corrupt'), thay vì lặng lẽ cắt bớt.
   *
   * Hàm C `get_filedata(a, n)` của libarchive.js chỉ trả về con trỏ vùng nhớ (không cho biết đã đọc bao nhiêu byte),
   * nên: xin đọc `size + PROBE` byte vào một vùng nhớ mà ta đã biết trước nội dung ở phần sau `size`:
   *  1. malloc(n) rồi free ngay → lần malloc kế tiếp cùng kích thước (bên trong get_filedata) trả lại đúng vùng này;
   *  2. ghi một dãy byte mẫu vào cửa sổ [size, size + PROBE − 8) của vùng đó (bộ cấp phát chỉ dùng 24 byte đầu và
   *     vài byte cuối của khối đã free nên cửa sổ này không bị đụng tới);
   *  3. sau get_filedata, cửa sổ khác mẫu ⇔ libarchive đã ghi dữ liệu vào đó ⇔ mục có dữ liệu vượt `size`.
   * Nếu bộ cấp phát trả về vùng khác (hiếm) thì không kết luận được → coi như không có dữ liệu thừa (như trước).
   * Đọc quá `size` cũng khiến libarchive tới cuối mục ngay trong lần gọi này → kiểm tra CRC (lỗi → số âm).
   */
  private readData(a: number, size: number): Uint8Array {
    const api = this.api;
    const want = size + PROBE;
    const w0 = Math.max(size, ALLOC_HEAD);
    const w1 = want - 8;
    const q = api.malloc(want);
    if (!q) throw new ArchiveError('tooBig', 'archive: out of memory');
    api.free(q);
    let heap = api.mod.HEAPU8;
    for (let i = w0; i < w1; i++) heap[q + i] = probeByte(i);
    api.errs.length = 0;
    const p = api.fileData(a, want);
    if (p <= 0) {
      const reason = api.errorString(a) || api.errs.join('; ') || 'read error';
      throw new ArchiveError(classifyLibarchiveError(reason), reason);
    }
    // HEAPU8 có thể đã đổi (bộ nhớ wasm tăng) → luôn lấy lại.
    heap = api.mod.HEAPU8;
    let extra = false;
    if (p === q) {
      for (let i = w0; i < w1; i++) {
        if (heap[p + i] !== probeByte(i)) {
          extra = true;
          break;
        }
      }
    }
    const data = heap.slice(p, p + size);
    api.free(p);
    if (extra) throw new ArchiveError('corrupt', 'archive: entry has more data than declared');
    return data;
  }

  /**
   * Duyệt archive một lượt, giải nén các mục FILE có index thuộc `wanted` (null = tất cả), gọi `onEntry` cho từng mục.
   * Kiểm tra giới hạn dung lượng TRƯỚC khi đọc dữ liệu. Dừng sớm khi đã lấy đủ.
   */
  extract(
    wanted: Set<number> | null,
    password: string | null,
    limits: ExtractLimits,
    onEntry: (entry: RawEntry, data: Uint8Array) => void,
    maxEntries: number,
  ): void {
    const a = this.open(password);
    let total = 0;
    let remaining = wanted ? wanted.size : Infinity;
    try {
      for (let i = 0; remaining > 0 && i < maxEntries; i++) {
        const e = this.api.nextEntry(a);
        if (!e) break;
        const entry = this.readEntry(e, i);
        if (entry.type !== 'file' || (wanted && !wanted.has(i))) {
          this.api.skip(a);
          continue;
        }
        remaining--;
        if (entry.size < 0) throw new ArchiveError('tooBig', 'entry too large');
        total += entry.size;
        if (total > limits.maxTotalBytes) throw new ArchiveError('tooBig', 'extracted size limit');
        const data = this.readData(a, entry.size);
        onEntry(entry, data);
      }
    } finally {
      this.api.close(a);
    }
  }
}
