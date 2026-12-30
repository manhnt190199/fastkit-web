/**
 * Làm sạch văn bản: mỗi tuỳ chọn là một bước độc lập, áp dụng theo thứ tự cố định
 * (ký tự ẩn → chuẩn hoá Unicode → dấu câu → khoảng trắng → dòng trống).
 */

export interface CleanOptions {
  /** Xoá ký tự độ rộng 0 (ZWSP, ZWNJ, ZWJ, BOM, soft hyphen, word joiner). */
  zeroWidth: boolean;
  /** Chuẩn hoá Unicode NFC (gộp chữ có dấu tổ hợp thành dựng sẵn). */
  nfc: boolean;
  /** Đổi dấu nháy cong “ ” ‘ ’ thành " '. */
  quotes: boolean;
  /** Đổi gạch ngang dài – — thành -. */
  dashes: boolean;
  /** Gộp nhiều khoảng trắng (kể cả tab, nbsp) liên tiếp thành 1. */
  extraSpaces: boolean;
  /** Xoá khoảng trắng đầu/cuối mỗi dòng. */
  trimLines: boolean;
  /** Xoá khoảng trắng đứng trước dấu câu , . ; : ! ? ) và sau ( . */
  punctuation: boolean;
  /** Xoá mọi dòng trống. */
  removeEmpty: boolean;
  /** Gộp nhiều dòng trống liên tiếp thành 1 (bỏ qua nếu đã xoá mọi dòng trống). */
  collapseEmpty: boolean;
}

export const DEFAULT_CLEAN: CleanOptions = {
  zeroWidth: true,
  nfc: true,
  quotes: false,
  dashes: false,
  extraSpaces: true,
  trimLines: true,
  punctuation: false,
  removeEmpty: false,
  collapseEmpty: true,
};

export const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF\u00AD]/g;

export interface CleanResult {
  text: string;
  /** Số ký tự ẩn đã xoá. */
  zeroWidth: number;
  /** Số dòng trống đã xoá. */
  emptyLinesRemoved: number;
}

export function cleanText(input: string, o: CleanOptions): CleanResult {
  let s = input;
  let zw = 0;
  if (o.zeroWidth) {
    s = s.replace(ZERO_WIDTH, () => {
      zw++;
      return '';
    });
  }
  if (o.nfc) s = s.normalize('NFC');
  if (o.quotes) s = s.replace(/[“”„‟″«»]/g, '"').replace(/[‘’‚‛′]/g, "'");
  if (o.dashes) s = s.replace(/[‐‑‒–—―−]/g, '-');

  let lines = s.split(/\r\n|\r|\n/);
  const before = lines.filter((l) => l.trim() === '').length;
  lines = lines.map((l) => {
    let x = l;
    if (o.extraSpaces) x = x.replace(/[ \t\u00A0\u2000-\u200A\u202F\u205F\u3000]{2,}/g, ' ');
    if (o.punctuation) x = x.replace(/[ \t\u00A0]+([,.;:!?…)\]}%])/g, '$1').replace(/([([{])[ \t\u00A0]+/g, '$1');
    if (o.trimLines) x = x.trim();
    return x;
  });
  if (o.removeEmpty) lines = lines.filter((l) => l.trim() !== '');
  else if (o.collapseEmpty) {
    const out: string[] = [];
    for (const l of lines) {
      const empty = l.trim() === '';
      if (empty && (out.length === 0 || out[out.length - 1]!.trim() === '')) continue;
      out.push(l);
    }
    while (out.length && out[out.length - 1]!.trim() === '') out.pop();
    lines = out;
  }
  const after = lines.filter((l) => l.trim() === '').length;
  return { text: lines.join('\n'), zeroWidth: zw, emptyLinesRemoved: before - after };
}
