import { fmt } from '@/i18n/fmt';
import type { Dict } from '@/i18n/vi';
import { LIMITS } from '@/config/limits';

/**
 * Chuyển lỗi kỹ thuật thành câu dễ hiểu cho người dùng. Nhận biết `code` của
 * WorkerTaskError / ImageError / lỗi PDF có mật khẩu.
 */
export function describeError(e: unknown, ui: Dict['ui'], name = ''): string {
  const err = e as { code?: string; message?: string; name?: string };
  const code = err?.code;
  const msg = String(err?.message ?? e ?? '');
  const E = ui.errors;
  if (code === 'timeout') return E.timeout;
  if (code === 'memory' || e instanceof RangeError || /out of memory|allocation failed/i.test(msg)) return E.memory;
  if (code === 'tooManyPixels')
    return fmt(E.tooManyPixels, { name, w: '?', h: '?', max: Math.round(LIMITS.maxImagePixels / 1e6) });
  if (code === 'decode') return fmt(E.decode, { name });
  if (code === 'encrypted' || /encrypt|password/i.test(msg) || err?.name === 'PasswordException')
    return fmt(E.encrypted, { name });
  if (code === 'unsupported') return E.unsupportedBrowser;
  // Không để lộ stack trace; cắt bớt thông điệp dài.
  return fmt(E.generic, { message: msg.slice(0, 200) || '?' });
}
