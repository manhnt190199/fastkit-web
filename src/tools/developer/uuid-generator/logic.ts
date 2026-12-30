/** Sinh UUID hàng loạt (dùng uuidV4/uuidV7 an toàn mật mã trong src/lib/random.ts). */
import { uuidV4, uuidV7 } from '@/lib/random';

export type UuidVersion = 'v4' | 'v7';

export interface UuidFormat {
  upper?: boolean;
  noHyphens?: boolean;
  braces?: boolean;
}

export const MAX_UUIDS = 1000;

export function formatUuid(u: string, f: UuidFormat): string {
  let s = u;
  if (f.noHyphens) s = s.replace(/-/g, '');
  if (f.upper) s = s.toUpperCase();
  if (f.braces) s = `{${s}}`;
  return s;
}

export function clampCount(n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_UUIDS, Math.max(1, Math.round(n)));
}

/**
 * Sinh `count` UUID. Với v7, các UUID tạo trong cùng một mili giây được sắp xếp tăng dần
 * để danh sách giữ đúng tính chất "sắp xếp được theo thời gian".
 */
export function generateUuids(count: number, version: UuidVersion, f: UuidFormat = {}): string[] {
  const n = clampCount(count);
  const list: string[] = [];
  for (let i = 0; i < n; i++) list.push(version === 'v4' ? uuidV4() : uuidV7());
  if (version === 'v7') list.sort();
  return list.map((u) => formatUuid(u, f));
}
