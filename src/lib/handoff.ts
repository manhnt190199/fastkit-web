/**
 * Chuyển file từ vùng thả file ở trang chủ sang trang công cụ được chọn, KHÔNG qua mạng:
 * lưu tạm File trong IndexedDB của chính trình duyệt, trang công cụ đọc rồi xoá ngay.
 * Tự hết hạn sau 10 phút. Lỗi (IndexedDB bị chặn…) → bỏ qua, người dùng chọn lại file.
 */
const DB = 'fastkit-handoff';
const STORE = 'files';
const KEY = 'pending';
const TTL_MS = 10 * 60 * 1000;

interface Pending {
  toolId: string;
  files: File[];
  at: number;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function setHandoff(toolId: string, files: File[]): Promise<void> {
  try {
    await tx('readwrite', (s) => s.put({ toolId, files, at: Date.now() } satisfies Pending, KEY));
  } catch {
    /* bỏ qua */
  }
}

/** Lấy file đang chờ cho công cụ `toolId` (nếu có) và xoá khỏi IndexedDB. */
export async function takeHandoff(toolId: string): Promise<File[]> {
  try {
    const p = (await tx('readonly', (s) => s.get(KEY))) as Pending | undefined;
    if (!p) return [];
    await tx('readwrite', (s) => s.delete(KEY));
    if (p.toolId !== toolId || Date.now() - p.at > TTL_MS || !Array.isArray(p.files)) return [];
    return p.files.filter((f) => f instanceof File);
  } catch {
    return [];
  }
}
