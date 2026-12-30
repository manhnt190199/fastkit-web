/**
 * Sao chép văn bản. navigator.clipboard chỉ có trong secure context (https/localhost);
 * trên http://IP dùng phương án dự phòng execCommand('copy') với textarea tạm.
 */
import { trackToolAction } from './track';

export async function copyText(text: string): Promise<boolean> {
  try {
    if (window.isSecureContext && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      trackToolAction('copy');
      return true;
    }
  } catch {
    /* thử cách dự phòng */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) trackToolAction('copy');
    return ok;
  } catch {
    return false;
  }
}
