/** Thông tin hiển thị của font: tên (bảng name), độ đậm/nghiêng (OS/2, head), số glyph (maxp), kiểu đường viền. */
import { i16, outlineKind, u16, type Sfnt } from './sfnt';

export interface FontInfo {
  family: string;
  subfamily: string;
  fullName: string;
  version: string;
  postscript: string;
  /** Mô tả giấy phép (nameID 13), cắt ngắn. */
  license: string;
  licenseUrl: string;
  weight: number;
  italic: boolean;
  glyphs: number;
  outline: 'truetype' | 'cff';
}

function decodeName(b: Uint8Array, platform: number): string {
  if (platform === 0 || platform === 3) {
    let s = '';
    for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode(u16(b, i));
    return s;
  }
  return new TextDecoder('latin1').decode(b); // Mac Roman ≈ latin1 cho chữ ASCII
}

// eslint-disable-next-line no-control-regex
const clean = (s: string, max = 200) => s.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, '').trim().slice(0, max);

/** Đọc bảng name: ưu tiên Windows tiếng Anh (0x409), rồi Windows bất kỳ, Unicode, Mac. */
export function readNames(name: Uint8Array | undefined): Map<number, string> {
  const out = new Map<number, string>();
  if (!name || name.length < 6) return out;
  const count = u16(name, 2);
  const strOff = u16(name, 4);
  const score = new Map<number, number>();
  for (let i = 0; i < count; i++) {
    const r = 6 + i * 12;
    if (r + 12 > name.length) break;
    const platform = u16(name, r);
    const enc = u16(name, r + 2);
    const lang = u16(name, r + 4);
    const id = u16(name, r + 6);
    const len = u16(name, r + 8);
    const off = strOff + u16(name, r + 10);
    if (off + len > name.length) continue;
    let sc = 0;
    if (platform === 3 && (enc === 1 || enc === 10)) sc = lang === 0x409 ? 4 : 3;
    else if (platform === 0) sc = 2;
    else if (platform === 1 && enc === 0) sc = 1;
    if (!sc || (score.get(id) ?? 0) >= sc) continue;
    const s = clean(decodeName(name.subarray(off, off + len), platform), id === 13 ? 300 : 200);
    if (!s) continue;
    score.set(id, sc);
    out.set(id, s);
  }
  return out;
}

export function fontInfo(font: Sfnt): FontInfo {
  const n = readNames(font.tables.get('name'));
  const os2 = font.tables.get('OS/2');
  const head = font.tables.get('head');
  const maxp = font.tables.get('maxp');
  const weight = os2 && os2.length >= 6 ? u16(os2, 4) : 400;
  const italic = (os2 && os2.length >= 64 && (u16(os2, 62) & 1) === 1) || (head && head.length >= 46 && (i16(head, 44) & 2) === 2);
  return {
    family: n.get(16) ?? n.get(1) ?? '',
    subfamily: n.get(17) ?? n.get(2) ?? '',
    fullName: n.get(4) ?? '',
    version: n.get(5) ?? '',
    postscript: n.get(6) ?? '',
    license: n.get(13) ?? '',
    licenseUrl: n.get(14) ?? '',
    weight: weight >= 1 && weight <= 1000 ? weight : 400,
    italic: !!italic,
    glyphs: maxp && maxp.length >= 6 ? u16(maxp, 4) : 0,
    outline: outlineKind(font),
  };
}
