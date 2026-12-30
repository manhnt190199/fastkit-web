/**
 * Đồng bộ "Yêu thích" và "Dùng gần đây" với tài khoản (chỉ là id công cụ, VD "compress-image").
 * - Lúc đăng nhập: gộp danh sách trên máy với danh sách trên tài khoản rồi lưu cả 2 nơi.
 * - Sau đó: mỗi thay đổi trên máy được đẩy lên (gộp nhiều thay đổi trong 1,5 giây);
 *   khi mở trang (tối đa 5 phút/lần) kéo bản trên tài khoản về — tài khoản là bản chuẩn.
 * - Mất mạng khi đẩy → đánh dấu "dirty", lần sau đẩy bản trên máy thay vì kéo về.
 */
import { getFavorites, getRecent, onListsChange, readJson, replaceLists, writeJson, FAVORITES_MAX, RECENT_MAX } from '@/lib/storage';
import { api } from './api';
import { clearHint, getHint } from './hint';

interface SyncData {
  favorites: string[];
  recent: string[];
  updatedAt: number;
}

export const SYNC_EVENT = 'fk:lists-synced';
const PULL_EVERY = 5 * 60 * 1000;

const union = (a: string[], b: string[], max: number) => [...new Set([...a, ...b])].slice(0, max);

function announce() {
  window.dispatchEvent(new Event(SYNC_EVENT));
}

async function push(): Promise<boolean> {
  const r = await api<SyncData>('PUT', '/api/me/data', { favorites: getFavorites(), recent: getRecent() });
  if (r.ok) {
    writeJson('syncAt', Date.now());
    writeJson('syncDirty', false);
    return true;
  }
  if (r.status === 401) clearHint();
  else writeJson('syncDirty', true);
  return false;
}

/** Gọi ngay sau khi đăng nhập / đăng ký: gộp 2 phía. */
export async function mergeAfterLogin(): Promise<void> {
  const r = await api<SyncData>('GET', '/api/me/data');
  if (!r.ok) return;
  replaceLists(union(getFavorites(), r.data.favorites, FAVORITES_MAX), union(getRecent(), r.data.recent, RECENT_MAX));
  await push();
  announce();
}

type Lists = { favorites: string[]; recent: string[] };

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Người dùng đổi danh sách TRONG LÚC đang kéo bản trên tài khoản về (VD trang công cụ ghi "gần đây" khi GET chưa xong).
 * Gộp 3 chiều: lấy bản máy chủ làm gốc rồi áp lại đúng các thay đổi trên máy (before → now) — không ghi đè mất.
 *  - Yêu thích: thêm (đưa lên đầu) các id mới thêm, bỏ các id vừa bỏ.
 *  - Gần đây: vừa "xoá lịch sử" → theo bản trên máy; còn lại: các id mới được đưa lên đầu + bản máy chủ.
 */
export function mergeLocalChanges(server: Lists, before: Lists, now: Lists): Lists {
  const added = now.favorites.filter((x) => !before.favorites.includes(x));
  const removed = new Set(before.favorites.filter((x) => !now.favorites.includes(x)));
  const favorites = union(added, server.favorites.filter((x) => !removed.has(x)), FAVORITES_MAX);

  // pushRecent chỉ đưa id lên đầu (mục cũ nhất có thể rơi khỏi cuối) → mục mới nhất trước đó (before[0]) vẫn còn,
  // các id đứng trước nó là thay đổi mới. before[0] biến mất ⇒ người dùng đã "xoá lịch sử".
  const anchor = before.recent.length ? now.recent.indexOf(before.recent[0]!) : now.recent.length;
  const recent =
    anchor < 0 ? now.recent.slice(0, RECENT_MAX) : union(now.recent.slice(0, anchor), server.recent, RECENT_MAX);
  return { favorites, recent };
}

/** Kéo bản trên tài khoản về (hoặc đẩy lên nếu lần trước đẩy lỗi). force = bỏ qua giới hạn 5 phút. */
export async function pull(force = false): Promise<boolean> {
  if (!getHint()) return false;
  if (readJson<boolean>('syncDirty', false)) return push();
  if (!force && Date.now() - readJson<number>('syncAt', 0) < PULL_EVERY) return true;
  const before: Lists = { favorites: getFavorites(), recent: getRecent() };
  const r = await api<SyncData>('GET', '/api/me/data');
  if (!r.ok) {
    if (r.status === 401) clearHint();
    return false;
  }
  if (r.data.updatedAt === 0) return push(); // tài khoản chưa có dữ liệu → đẩy bản trên máy lên
  const now: Lists = { favorites: getFavorites(), recent: getRecent() };
  if (!sameList(before.favorites, now.favorites) || !sameList(before.recent, now.recent)) {
    // Có thay đổi trên máy trong lúc chờ GET (QA UI-27) → gộp rồi đẩy lên ngay.
    const merged = mergeLocalChanges(r.data, before, now);
    replaceLists(merged.favorites, merged.recent);
    announce();
    return push();
  }
  replaceLists(r.data.favorites, r.data.recent);
  writeJson('syncAt', Date.now());
  announce();
  return true;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let started = false;

/** Chạy trên mọi trang (client/app.ts). Chưa đăng nhập → không làm gì, không gọi mạng. */
export function startSync(): void {
  if (started || !getHint()) return;
  started = true;
  onListsChange(() => {
    if (!getHint()) return;
    writeJson('syncDirty', true);
    clearTimeout(timer);
    timer = setTimeout(() => void push(), 1500);
  });
  void pull();
}
