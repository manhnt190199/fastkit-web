/** Định dạng dung lượng: 1536 → "1,5 KB" (vi) / "1.5 KB" (en). */
export function formatBytes(bytes: number, locale: 'vi' | 'en' = 'vi'): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  const digits = i === 0 ? 0 : v < 10 ? 1 : 0;
  return `${new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: digits }).format(v)} ${units[i]}`;
}

/** Phần trăm giảm: (1000, 400) → "60%". */
export function percentSaved(before: number, after: number): string {
  if (before <= 0) return '0%';
  return `${Math.round((1 - after / before) * 100)}%`;
}

export function formatNumber(n: number, locale: 'vi' | 'en' = 'vi', maxFrac = 0): string {
  return new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: maxFrac }).format(n);
}
