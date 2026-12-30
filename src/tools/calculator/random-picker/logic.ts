/**
 * Bốc thăm ngẫu nhiên. Mặc định dùng randomInt (crypto.getRandomValues, không lệch modulo);
 * hàm sinh số được truyền vào để kiểm thử.
 */
import { randomInt } from '@/lib/random';

/** Trả số nguyên đều trong [0, max). */
export type Rand = (max: number) => number;

export const MAX_ITEMS = 5000;
export const MAX_NUMBERS = 1000;

/** Tách danh sách: mỗi dòng một mục (hoặc ngăn bởi dấu phẩy / chấm phẩy nếu chỉ có một dòng). */
export function parseList(text: string, dedupe = false): string[] {
  const lines = text.split(/\r?\n/);
  const raw = lines.filter((l) => l.trim()).length <= 1 ? text.split(/[,;\r\n]/) : lines;
  let items = raw.map((x) => x.trim()).filter(Boolean);
  if (dedupe) {
    const seen = new Set<string>();
    items = items.filter((x) => {
      const k = x.toLocaleLowerCase('vi');
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  return items.slice(0, MAX_ITEMS);
}

/** Xáo trộn Fisher–Yates (trả mảng mới). */
export function shuffle<T>(arr: readonly T[], rand: Rand = randomInt): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Chọn n mục. unique = không lặp lại (mỗi mục trúng tối đa một lần). */
export function pick<T>(list: readonly T[], n: number, unique = true, rand: Rand = randomInt): T[] {
  if (!list.length || n <= 0) return [];
  if (unique) {
    // Xáo trộn một phần: chỉ cần n vị trí đầu.
    const a = list.slice();
    const k = Math.min(n, a.length);
    for (let i = 0; i < k; i++) {
      const j = i + rand(a.length - i);
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a.slice(0, k);
  }
  return Array.from({ length: n }, () => list[rand(list.length)]!);
}

export type NumberError = 'range' | 'tooMany' | 'count';

/** n số nguyên ngẫu nhiên trong [min, max] (gồm cả hai đầu). */
export function randomNumbers(
  min: number,
  max: number,
  n: number,
  unique: boolean,
  rand: Rand = randomInt,
): number[] | NumberError {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) return 'range';
  const size = max - min + 1;
  if (size > 2 ** 32) return 'range';
  if (!Number.isInteger(n) || n < 1 || n > MAX_NUMBERS) return 'count';
  if (unique && n > size) return 'tooMany';
  if (!unique) return Array.from({ length: n }, () => min + rand(size));
  const out = new Set<number>();
  if (size <= 4 * n) return pick(Array.from({ length: size }, (_, i) => min + i), n, true, rand);
  while (out.size < n) out.add(min + rand(size));
  return [...out];
}

/** Chia danh sách thành k nhóm (đã xáo trộn), sĩ số các nhóm chênh nhau tối đa 1. */
export function splitGroups<T>(list: readonly T[], k: number, rand: Rand = randomInt): T[][] {
  const groups = Math.max(1, Math.min(Math.floor(k), list.length || 1));
  const out: T[][] = Array.from({ length: groups }, () => []);
  shuffle(list, rand).forEach((x, i) => out[i % groups]!.push(x));
  return out;
}

/** Số nhóm cần để mỗi nhóm có tối đa `size` người. */
export const groupsForSize = (count: number, size: number) => Math.max(1, Math.ceil(count / Math.max(1, size)));
