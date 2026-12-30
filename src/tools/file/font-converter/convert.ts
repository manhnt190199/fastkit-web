/** Chuyển đổi font giữa TTF/OTF ↔ WOFF ↔ WOFF2 (chỉ đổi lớp vỏ; đường viền TrueType/CFF giữ nguyên). */
import { buildSfnt, FontError, outlineKind, parseSfnt, type Sfnt } from './sfnt';
import { decodeWoff, encodeWoff } from './woff';
import { decodeWoff2, encodeWoff2 } from './woff2';
import { brotliCompress, brotliDecompress } from './brotli';
import { fontInfo, type FontInfo } from './info';

export type FontTarget = 'sfnt' | 'woff' | 'woff2';
export type FontExt = 'ttf' | 'otf' | 'woff' | 'woff2';

export const FONT_MIME: Record<FontExt, string> = {
  ttf: 'font/ttf',
  otf: 'font/otf',
  woff: 'font/woff',
  woff2: 'font/woff2',
};

export async function readFont(bytes: Uint8Array, kind: string): Promise<Sfnt> {
  if (kind === 'woff') return decodeWoff(bytes);
  if (kind === 'woff2') return decodeWoff2(bytes, (d, n) => brotliDecompress(d, n, bytes));
  if (kind === 'ttf' || kind === 'otf') return parseSfnt(bytes);
  throw new FontError('unsupported', 'unknown font kind');
}

/** Đuôi file đầu ra: TTF/OTF theo kiểu đường viền thực tế của font, không theo lựa chọn của người dùng. */
export function outputExt(font: Sfnt, target: FontTarget): FontExt {
  if (target === 'woff') return 'woff';
  if (target === 'woff2') return 'woff2';
  return outlineKind(font) === 'cff' ? 'otf' : 'ttf';
}

export interface ConvertResult {
  data: Uint8Array;
  ext: FontExt;
  info: FontInfo;
}

export async function convertFont(bytes: Uint8Array, kind: string, target: FontTarget): Promise<ConvertResult> {
  const font = await readFont(bytes, kind);
  const info = fontInfo(font);
  const ext = outputExt(font, target);
  let data: Uint8Array;
  if (target === 'woff') data = encodeWoff(font);
  else if (target === 'woff2') data = await encodeWoff2(font, brotliCompress);
  else data = buildSfnt(font);
  return { data, ext, info };
}
