/**
 * "Gợi ý đăng nhập" trong localStorage: chỉ để header hiện tên/chữ cái đầu mà KHÔNG phải gọi API mỗi trang.
 * Không phải thông tin xác thực (phiên thật nằm trong cookie httpOnly). Chỉ lưu tên hiển thị ngắn, không lưu email.
 */
import { readJson, remove, writeJson } from '@/lib/storage';
import type { ApiUser } from './api';

export interface AccountHint {
  label: string;
  admin?: boolean;
}

export function getHint(): AccountHint | null {
  const v = readJson<unknown>('acct', null);
  return v && typeof v === 'object' && typeof (v as AccountHint).label === 'string' ? (v as AccountHint) : null;
}

export function setHint(u: ApiUser): void {
  const label = (u.name || u.email.split('@')[0] || '').slice(0, 40);
  writeJson('acct', u.role === 'admin' ? { label, admin: true } : { label });
}

export function clearHint(): void {
  remove('acct');
  remove('syncAt');
  remove('syncDirty');
}
