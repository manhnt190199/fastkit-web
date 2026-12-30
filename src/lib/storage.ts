/**
 * localStorage an toàn: mọi thao tác bọc try/catch (chế độ ẩn danh, bị chặn cookie, đầy bộ nhớ…).
 * CHỈ lưu tuỳ chọn giao diện, ID công cụ yêu thích/gần đây — KHÔNG BAO GIỜ lưu nội dung file người dùng.
 * (Lịch sử file "Gần đây" — tên + ảnh thu nhỏ — nằm riêng trong lib/file-history.ts, IndexedDB, không đồng bộ.)
 */

const PREFIX = 'fk:';

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* bỏ qua */
  }
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* bỏ qua */
  }
}

// ── Theo dõi thay đổi danh sách yêu thích/gần đây (để đồng bộ lên tài khoản nếu đã đăng nhập) ──
type ListListener = () => void;
const listeners = new Set<ListListener>();
/** Đăng ký nghe thay đổi do người dùng (toggleFavorite, pushRecent, clearRecent). Trả hàm huỷ. */
export function onListsChange(fn: ListListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const notify = () => listeners.forEach((fn) => fn());

export const FAVORITES_MAX = 30;
export const RECENT_MAX = 8;

const isIdList = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x));

export function getFavorites(): string[] {
  const v = readJson<unknown>('favorites', []);
  return isIdList(v) ? v : [];
}

export function toggleFavorite(id: string): boolean {
  const list = getFavorites();
  const on = !list.includes(id);
  writeJson('favorites', on ? [id, ...list].slice(0, FAVORITES_MAX) : list.filter((x) => x !== id));
  notify();
  return on;
}

export function getRecent(): string[] {
  const v = readJson<unknown>('recent', []);
  return isIdList(v) ? v : [];
}

export function pushRecent(id: string): void {
  writeJson('recent', [id, ...getRecent().filter((x) => x !== id)].slice(0, RECENT_MAX));
  notify();
}

export function clearRecent(): void {
  remove('recent');
  notify();
}

/** Ghi đè cả 2 danh sách (dùng khi đồng bộ từ tài khoản) — KHÔNG phát sự kiện thay đổi. */
export function replaceLists(favorites: string[], recent: string[]): void {
  writeJson('favorites', favorites.filter((x) => isIdList([x])).slice(0, FAVORITES_MAX));
  writeJson('recent', recent.filter((x) => isIdList([x])).slice(0, RECENT_MAX));
}
