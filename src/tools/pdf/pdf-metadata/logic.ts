/** Sửa thông tin PDF — chuyển đổi ngày giữa ISO và ô <input type="datetime-local"> (giờ địa phương). Hàm thuần. */

const p2 = (n: number) => String(n).padStart(2, '0');

/** ISO → "YYYY-MM-DDTHH:mm" theo giờ máy người dùng; '' nếu không hợp lệ. */
export function isoToLocalInput(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

/** "YYYY-MM-DDTHH:mm" (giờ địa phương) → ISO; '' nếu trống/không hợp lệ. */
export function localInputToIso(s: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s.trim());
  if (!m) return '';
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

/** Chuẩn hoá từ khoá: tách theo dấu phẩy/chấm phẩy, bỏ trùng và khoảng trắng thừa, nối bằng ", ". */
export function normalizeKeywords(s: string): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of s.split(/[,;\n]/)) {
    const v = k.trim().replace(/\s+/g, ' ');
    if (v && !seen.has(v.toLowerCase())) {
      seen.add(v.toLowerCase());
      out.push(v);
    }
  }
  return out.join(', ');
}
