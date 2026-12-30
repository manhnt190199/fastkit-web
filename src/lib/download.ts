import { sanitizeFilename } from './security/filename';
import { trackToolAction } from './track';

/**
 * Tải Blob về máy. Tên file luôn được làm sạch. Object URL được thu hồi sau khi bấm tải
 * để giải phóng bộ nhớ (revokeObjectURL).
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = sanitizeFilename(filename);
  a.rel = 'noopener';
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Safari cần object URL còn sống thêm một chút sau click.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  trackToolAction('download');
}

/** Tải chuỗi văn bản về dưới dạng file .txt/.json… */
export function downloadText(text: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([text], { type: mime }), filename);
}
