/**
 * Lịch sử file đã mở — CHỈ lưu trong IndexedDB của trình duyệt này, KHÔNG gửi lên máy chủ,
 * KHÔNG đồng bộ theo tài khoản. Chỉ giữ tên, dung lượng, loại, công cụ đã dùng và ảnh thu nhỏ
 * (tối đa 320px, chỉ với ảnh) — không giữ bản thân file.
 * Người dùng tắt được (tắt = xoá ngay toàn bộ). Tự xoá mục cũ hơn FILE_HISTORY_DAYS ngày.
 * Mọi lỗi (IndexedDB bị chặn, chế độ ẩn danh, đầy bộ nhớ…) → bỏ qua, công cụ vẫn chạy bình thường.
 */
import type { FileKind } from '@/tools/registry';
import { RASTER_IMAGES } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { readJson, writeJson } from '@/lib/storage';

export const FILE_HISTORY_MAX = 30;
export const FILE_HISTORY_DAYS = 30;
const THUMB_MAX = 320;
const DB = 'fastkit-history';
const STORE = 'files';

export interface FileEntry {
  id: string;
  name: string;
  size: number;
  kind: FileKind;
  toolId: string;
  at: number;
  thumb?: Blob;
}

// ───────────── Logic thuần (có test) ─────────────

/** Bỏ mục quá hạn, sắp mới → cũ, giữ tối đa FILE_HISTORY_MAX. Trả về [giữ lại, cần xoá]. */
export function prune(list: FileEntry[], now: number): [FileEntry[], FileEntry[]] {
  const cutoff = now - FILE_HISTORY_DAYS * 86_400_000;
  const sorted = [...list].sort((a, b) => b.at - a.at);
  const keep = sorted.filter((e) => e.at >= cutoff).slice(0, FILE_HISTORY_MAX);
  const ids = new Set(keep.map((e) => e.id));
  return [keep, sorted.filter((e) => !ids.has(e.id))];
}

/** Cùng tên + dung lượng + công cụ → coi là cùng một file (mở lại chỉ cập nhật thời điểm). */
export const sameFile = (a: Pick<FileEntry, 'name' | 'size' | 'toolId'>, b: Pick<FileEntry, 'name' | 'size' | 'toolId'>) =>
  a.name === b.name && a.size === b.size && a.toolId === b.toolId;

/** Tên hiển thị: bỏ đường dẫn, ký tự điều khiển; tối đa 200 ký tự. */
export const cleanName = (name: string) =>
  (name.split(/[\\/]/).pop() ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .slice(0, 200) || 'file';

// ───────────── Bật / tắt ─────────────

export function isFileHistoryOn(): boolean {
  return readJson<string>('fileHistory', 'on') !== 'off';
}

export async function setFileHistoryOn(on: boolean): Promise<void> {
  writeJson('fileHistory', on ? 'on' : 'off');
  if (!on) await clearFileHistory();
}

// ───────────── IndexedDB ─────────────

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await openDb();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

/** Danh sách mới → cũ (đã dọn mục quá hạn). */
export async function listFileHistory(): Promise<FileEntry[]> {
  try {
    const all = ((await withStore<FileEntry[]>('readonly', (s) => s.getAll())) ?? []).filter(
      (e) => e && typeof e.id === 'string' && typeof e.name === 'string',
    );
    const [keep, drop] = prune(all, Date.now());
    if (drop.length) await withStore('readwrite', (s) => void drop.forEach((e) => s.delete(e.id)));
    return keep;
  } catch {
    return [];
  }
}

export async function removeFileEntry(id: string): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.delete(id));
  } catch {
    /* bỏ qua */
  }
}

export async function clearFileHistory(): Promise<void> {
  try {
    await withStore('readwrite', (s) => s.clear());
  } catch {
    /* bỏ qua */
  }
}

/** Ghi nhận file người dùng vừa mở trong công cụ `toolId`. Không chờ, không ném lỗi. */
export async function recordFiles(toolId: string, files: CheckedFile[]): Promise<void> {
  if (!isFileHistoryOn() || typeof indexedDB === 'undefined') return;
  try {
    const existing = await listFileHistory();
    const now = Date.now();
    const entries: FileEntry[] = [];
    for (const [i, f] of files.slice(0, FILE_HISTORY_MAX).entries()) {
      const base = { name: cleanName(f.file.name), size: f.file.size, toolId };
      const old = existing.find((e) => sameFile(e, base));
      const thumb = old?.thumb ?? (await makeThumb(f));
      // Thứ tự trong cùng một lần chọn: file đầu tiên đứng đầu danh sách.
      entries.push({ ...base, id: old?.id ?? randomId(), kind: f.kind, at: now - i, ...(thumb ? { thumb } : {}) });
    }
    const [, drop] = prune([...entries, ...existing.filter((e) => !entries.some((n) => n.id === e.id))], now);
    await withStore('readwrite', (s) => {
      entries.forEach((e) => s.put(e));
      drop.forEach((e) => s.delete(e.id));
    });
  } catch {
    /* bỏ qua */
  }
}

const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Ảnh thu nhỏ ≤ 320px (WebP, dự phòng JPEG) — chỉ cho ảnh raster; lỗi → không có ảnh. */
async function makeThumb(f: CheckedFile): Promise<Blob | undefined> {
  if (!RASTER_IMAGES.includes(f.kind) || typeof createImageBitmap !== 'function') return undefined;
  try {
    const w0 = f.width ?? 0;
    const h0 = f.height ?? 0;
    const scale = w0 && h0 ? Math.min(1, THUMB_MAX / Math.max(w0, h0)) : 1;
    let bmp: ImageBitmap;
    try {
      bmp =
        w0 && h0
          ? await createImageBitmap(f.file, { resizeWidth: Math.max(1, Math.round(w0 * scale)), resizeHeight: Math.max(1, Math.round(h0 * scale)), resizeQuality: 'medium' })
          : await createImageBitmap(f.file);
    } catch {
      bmp = await createImageBitmap(f.file);
    }
    const s = Math.min(1, THUMB_MAX / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * s));
    const h = Math.max(1, Math.round(bmp.height * s));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.72));
    if (blob && blob.type === 'image/webp') return blob;
    return (await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.75))) ?? undefined;
  } catch {
    return undefined;
  }
}
