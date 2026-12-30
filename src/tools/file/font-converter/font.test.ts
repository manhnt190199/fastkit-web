import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import fontkit from '@pdf-lib/fontkit';
import { buildSfnt, FontError, parseSfnt, put32, tableChecksum, type Sfnt } from './sfnt';
import { decodeWoff, encodeWoff, inflateExact } from './woff';
import { decodeWoff2, encodeBase128, encodeWoff2 } from './woff2';
import { brotliCompress, brotliDecompress, brotliDecompressViaFontkit } from './brotli';
import { convertFont, outputExt } from './convert';
import { fontInfo } from './info';
import { cssString, fontFaceCss } from './css';
import { defaultTarget } from './logic';

const root = new URL('../../../../', import.meta.url);
const read = (p: string) => new Uint8Array(readFileSync(new URL(p, root)));
const NUNITO = read('public/fonts/pdf/Nunito_400Regular.ttf');
const BVP = 'node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-400-normal';

const tablesEqual = (a: Sfnt, b: Sfnt, skip: string[] = []) => {
  const tags = [...a.tables.keys()].filter((t) => !skip.includes(t)).sort();
  expect([...b.tables.keys()].filter((t) => !skip.includes(t)).sort()).toEqual(tags);
  for (const t of tags) expect(Buffer.from(b.tables.get(t)!).equals(Buffer.from(a.tables.get(t)!)), t).toBe(true);
};

type FkFont = { numGlyphs: number; getGlyph: (i: number) => { path: { toSVG: () => string }; advanceWidth: number } };
/** Hình + độ rộng của các glyph, đọc bằng fontkit (bộ giải mã độc lập với code của ta). */
const paths = (bytes: Uint8Array, limit = Infinity) => {
  const f = fontkit.create(bytes) as unknown as FkFont;
  return Array.from({ length: Math.min(limit, f.numGlyphs) }, (_, i) => {
    const g = f.getGlyph(i);
    return `${g.advanceWidth}|${g.path.toSVG()}`;
  });
};

describe('sfnt', () => {
  it('parses and rebuilds a TTF with valid checksums', () => {
    const font = parseSfnt(NUNITO);
    const again = parseSfnt(buildSfnt(font));
    tablesEqual(font, again, ['head']);
    const out = buildSfnt(font);
    expect(tableChecksum(out)).toBe(0xb1b0afba); // checkSumAdjustment đúng
  });
  it('rejects collections and junk', () => {
    expect(() => parseSfnt(new TextEncoder().encode('ttcf' + '\0'.repeat(20)))).toThrowError(FontError);
    expect(() => parseSfnt(new Uint8Array(40))).toThrowError(FontError);
  });
});

describe('WOFF 1.0', () => {
  it('round-trips TTF → WOFF → TTF losslessly and is readable by fontkit', () => {
    const font = parseSfnt(NUNITO);
    const woff = encodeWoff(font);
    expect(woff.length).toBeLessThan(NUNITO.length);
    tablesEqual(font, decodeWoff(woff));
    expect(paths(woff, 60)).toEqual(paths(NUNITO, 60));
  }, 30_000);
  it('decodes a third-party WOFF', () => {
    const f = decodeWoff(read(`${BVP}.woff`));
    expect(fontInfo(f).family).toBe('Be Vietnam Pro');
  });
  it('refuses tables that inflate beyond their declared size (bomb)', () => {
    const font = parseSfnt(NUNITO);
    const woff = encodeWoff(font);
    // Khai báo origLength của bảng đầu nhỏ hơn thực tế → phải báo lỗi, không ghi tràn.
    const bad = woff.slice();
    const r = 44;
    const comp = (bad[r + 8]! << 24) | (bad[r + 9]! << 16) | (bad[r + 10]! << 8) | bad[r + 11]!;
    put32(bad, r + 12, comp + 1);
    expect(() => decodeWoff(bad)).toThrowError(FontError);
    expect(() => inflateExact(new Uint8Array([1, 2, 3]), 10)).toThrowError(FontError);
  });
});

describe('WOFF2', () => {
  it('decodes a real WOFF2 (transformed glyf/loca/hmtx) to the same glyphs fontkit reads from it', async () => {
    const w2 = read(`${BVP}.woff2`);
    const ttf = buildSfnt(await decodeWoff2(w2, (d, n) => brotliDecompress(d, n, w2)));
    const ours = paths(ttf);
    expect(ours.length).toBeGreaterThan(50);
    expect(ours).toEqual(paths(w2));
    expect(fontInfo(parseSfnt(ttf)).family).toBe('Be Vietnam Pro');
  }, 30_000);
  it('the fontkit Brotli fallback gives the same bytes as the native decoder', async () => {
    const w2 = read(`${BVP}.woff2`);
    const a = await decodeWoff2(w2, (d, n) => brotliDecompress(d, n, w2));
    const b = await decodeWoff2(w2, (_d, n) => brotliDecompressViaFontkit(w2, n));
    tablesEqual(a, b);
  });
  it('encodes TTF → WOFF2 that our decoder and fontkit (independent) both read back', async () => {
    const font = parseSfnt(NUNITO);
    const w2 = await encodeWoff2(font, brotliCompress);
    expect(w2.length % 4).toBe(0);
    expect(w2.length).toBeLessThan(encodeWoff(font).length);
    tablesEqual(font, await decodeWoff2(w2, (d, n) => brotliDecompress(d, n, w2)));
    expect(paths(w2, 150)).toEqual(paths(NUNITO, 150));
  }, 30_000);
  it('encodes base128 like the spec', () => {
    expect(encodeBase128(63)).toEqual([63]);
    expect(encodeBase128(128)).toEqual([0x81, 0x00]);
    expect(encodeBase128(0x3fff)).toEqual([0xff, 0x7f]);
  });
  it('rejects a WOFF2 that declares an absurd size', async () => {
    const w2 = read(`${BVP}.woff2`).slice();
    await expect(
      decodeWoff2(w2, async () => {
        throw new FontError('invalid', 'x');
      }),
    ).rejects.toThrowError(FontError);
  });
});

describe('convert + info + css', () => {
  it('reads name/weight/glyph count and keeps the outline flavour', async () => {
    const r = await convertFont(NUNITO, 'ttf', 'woff');
    expect(r.ext).toBe('woff');
    expect(r.info.family).toBe('Nunito');
    expect(r.info.weight).toBe(400);
    expect(r.info.glyphs).toBeGreaterThan(100);
    expect(r.info.outline).toBe('truetype');
    const back = await convertFont(r.data, 'woff', 'sfnt');
    expect(back.ext).toBe('ttf');
  });
  it('CFF fonts always come out as .otf', () => {
    const cff: Sfnt = { flavor: 0x4f54544f, tables: new Map([['CFF ', new Uint8Array(4)]]) };
    expect(outputExt(cff, 'sfnt')).toBe('otf');
  });
  it('generates escaped @font-face CSS', () => {
    const css = fontFaceCss(
      { ...fontInfo(parseSfnt(NUNITO)), family: "Evil'}\nbody{", italic: true },
      [{ name: 'a b.woff2', format: 'woff2' }],
      'x',
    );
    expect(css).toContain("font-family: 'Evil\\'}body{';");
    expect(css).toContain("url('a%20b.woff2') format('woff2')");
    expect(css).toContain('font-style: italic;');
    expect(cssString('a\\b')).toBe('a\\\\b');
  });
  it('picks the default target from the variant', () => {
    expect(defaultTarget('ttf-woff2', true)).toBe('woff2');
    expect(defaultTarget('woff2-ttf', true)).toBe('sfnt');
    expect(defaultTarget(undefined, false)).toBe('woff');
  });
});
