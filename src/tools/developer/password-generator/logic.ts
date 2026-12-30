/**
 * Sinh mật khẩu ngẫu nhiên bằng crypto.getRandomValues (qua randomInt, không lệch modulo).
 * Đảm bảo mỗi nhóm ký tự đã chọn có ít nhất 1 ký tự bằng cách SINH RỒI KIỂM TRA (rejection sampling):
 * mật khẩu không đạt thì sinh lại toàn bộ → phân phối đều trên tập mật khẩu hợp lệ, không lệch vị trí.
 */
import { randomInt } from '@/lib/random';

export type Group = 'upper' | 'lower' | 'digits' | 'symbols';

export const GROUPS: Record<Group, string> = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  // Không dùng dấu nháy, backtick, backslash, dấu cách: hay gây lỗi khi dán vào dòng lệnh, JSON, file cấu hình.
  symbols: '!#$%&()*+,-./:;<=>?@[]^_{|}~',
};

/** Ký tự dễ nhầm khi đọc/chép tay. */
export const AMBIGUOUS = 'Il1|O0o';

export const MIN_LENGTH = 8;
export const MAX_LENGTH = 128;
export const MAX_COUNT = 50;

export interface PasswordOptions {
  length: number;
  groups: Group[];
  excludeAmbiguous?: boolean;
}

/** Các bộ ký tự thực dùng (đã loại ký tự dễ nhầm nếu chọn). */
export function charsets(o: PasswordOptions): string[] {
  return o.groups.map((g) => {
    const s = GROUPS[g];
    return o.excludeAmbiguous ? [...s].filter((c) => !AMBIGUOUS.includes(c)).join('') : s;
  });
}

export function clampLength(n: number): number {
  if (!Number.isFinite(n)) return 16;
  return Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, Math.round(n)));
}

export function generatePassword(o: PasswordOptions, rnd: (max: number) => number = randomInt): string {
  const sets = charsets(o).filter(Boolean);
  if (!sets.length) throw new Error('noGroups');
  const pool = sets.join('');
  const len = clampLength(o.length);
  // Xác suất thiếu nhóm rất nhỏ với độ dài ≥ 8; giới hạn số lần thử chỉ để an toàn tuyệt đối.
  for (let attempt = 0; attempt < 10_000; attempt++) {
    const chars: string[] = [];
    for (let i = 0; i < len; i++) chars.push(pool[rnd(pool.length)]!);
    if (sets.every((s) => chars.some((c) => s.includes(c)))) return chars.join('');
  }
  throw new Error('unlucky');
}

export function generatePasswords(o: PasswordOptions, count: number): string[] {
  const n = Math.min(MAX_COUNT, Math.max(1, Math.round(count) || 1));
  return Array.from({ length: n }, () => generatePassword(o));
}

/** Entropy (bit) ≈ độ dài × log2(số ký tự có thể dùng). */
export function entropyBits(o: PasswordOptions): number {
  const pool = charsets(o).join('').length;
  return pool > 1 ? clampLength(o.length) * Math.log2(pool) : 0;
}

export type Strength = 'weak' | 'fair' | 'strong' | 'veryStrong';

export function strength(bits: number): Strength {
  if (bits < 50) return 'weak';
  if (bits < 70) return 'fair';
  if (bits < 100) return 'strong';
  return 'veryStrong';
}
