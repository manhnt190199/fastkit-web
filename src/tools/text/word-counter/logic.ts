/** Định dạng thời lượng ước tính: 150 → "2 phút 30 giây" / "2 min 30 sec". */
export function formatDuration(seconds: number, locale: 'vi' | 'en'): string {
  const s = Math.max(0, Math.round(seconds));
  const u = locale === 'vi' ? { h: 'giờ', m: 'phút', s: 'giây' } : { h: 'hr', m: 'min', s: 'sec' };
  if (s < 60) return `${s} ${u.s}`;
  if (s < 3600) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return r ? `${m} ${u.m} ${r} ${u.s}` : `${m} ${u.m}`;
  }
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return m ? `${h} ${u.h} ${m} ${u.m}` : `${h} ${u.h}`;
}
