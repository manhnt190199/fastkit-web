import { describe, expect, it } from 'vitest';
import { detectKind } from '@/lib/security/magic-bytes';
import { parseDimensions } from '@/lib/security/image-dimensions';
import { sanitizeFilename, withExtension, withSuffix } from '@/lib/security/filename';
import { validateAnyFiles, validateFiles } from '@/lib/security/validate-files';
import { vi as viDict } from '@/i18n/vi';
import { en as enDict } from '@/i18n/en';

const bytes = (...xs: (number | string)[]) =>
  new Uint8Array(xs.flatMap((x) => (typeof x === 'string' ? [...x].map((c) => c.charCodeAt(0)) : [x])));

// PNG 1×1 hợp lệ
const PNG_1x1 = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0,
  0x1f, 0x15, 0xc4, 0x89,
]);

/** PNG "bom": header khai báo 30000×30000 nhưng file chỉ vài chục byte. */
function pngHeader(w: number, h: number) {
  const b = PNG_1x1.slice();
  new DataView(b.buffer).setUint32(16, w);
  new DataView(b.buffer).setUint32(20, h);
  return b;
}

describe('magic bytes — không tin đuôi file', () => {
  it('nhận đúng PDF, JPEG, PNG, WebP, GIF', () => {
    expect(detectKind(bytes('%PDF-1.7\n'))).toBe('pdf');
    expect(detectKind(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('jpeg');
    expect(detectKind(PNG_1x1)).toBe('png');
    expect(detectKind(bytes('RIFF', 0, 0, 0, 0, 'WEBPVP8 '))).toBe('webp');
    expect(detectKind(bytes('GIF89a'))).toBe('gif');
  });
  it('nhận HEIC và AVIF qua ftyp brand', () => {
    expect(detectKind(bytes(0, 0, 0, 24, 'ftypheic', 0, 0, 0, 0, 'mif1heic'))).toBe('heic');
    expect(detectKind(bytes(0, 0, 0, 24, 'ftypavif', 0, 0, 0, 0, 'mif1avif'))).toBe('avif');
  });
  it('file EXE đổi đuôi .jpg KHÔNG được nhận là ảnh', () => {
    expect(detectKind(bytes('MZ', 0x90, 0, 3, 0, 0, 0))).toBeNull();
  });
  it('HTML/script đổi đuôi .pdf không được nhận là PDF', () => {
    expect(detectKind(bytes('<html><script>alert(1)</script>'))).toBeNull();
  });
  it('nhận SVG (kể cả có khai báo XML/DOCTYPE ở đầu)', () => {
    expect(detectKind(bytes('<?xml version="1.0"?>\n<!DOCTYPE svg>\n<svg xmlns="x"><script>alert(1)</script></svg>'))).toBe('svg');
  });
});

describe('kích thước ảnh từ header (chống ảnh "bom")', () => {
  it('đọc kích thước PNG không cần decode', () => {
    expect(parseDimensions('png', pngHeader(30000, 30000))).toEqual({ width: 30000, height: 30000 });
  });
  it('đọc kích thước GIF', () => {
    expect(parseDimensions('gif', bytes('GIF89a', 0x40, 0x01, 0xf0, 0x00))).toEqual({ width: 320, height: 240 });
  });
});

describe('validateFiles', () => {
  const ui = viDict.ui;
  const file = (data: Uint8Array, name: string, type = '') => new File([data as BlobPart], name, { type });

  it('từ chối file giả mạo đuôi (EXE đặt tên .jpg, MIME image/jpeg)', async () => {
    const r = await validateFiles([file(bytes('MZ', 0x90, 0, 3, 0), 'anh.jpg', 'image/jpeg')], { accept: ['jpeg', 'png'], locale: 'vi' }, ui);
    expect(r.ok).toHaveLength(0);
    expect(r.errors[0]).toContain('anh.jpg');
  });
  it('từ chối file quá lớn', async () => {
    const big = file(new Uint8Array(2048), 'lon.pdf');
    const r = await validateFiles([big], { accept: ['pdf'], locale: 'vi', maxFileBytes: 1024 }, ui);
    expect(r.ok).toHaveLength(0);
    expect(r.errors[0]).toMatch(/quá lớn/);
  });
  it('từ chối quá nhiều file', async () => {
    const f = file(bytes('%PDF-1.4\n'), 'a.pdf');
    const r = await validateFiles([f, f, f], { accept: ['pdf'], locale: 'vi', maxFiles: 2 }, ui);
    expect(r.ok).toHaveLength(2);
    expect(r.errors[0]).toMatch(/tối đa 2/);
  });
  it('từ chối file rỗng', async () => {
    const r = await validateFiles([file(new Uint8Array(0), 'rong.pdf')], { accept: ['pdf'], locale: 'vi' }, ui);
    expect(r.ok).toHaveLength(0);
  });
  it('từ chối ảnh vượt giới hạn megapixel TRƯỚC khi decode', async () => {
    const r = await validateFiles([file(pngHeader(30000, 30000), 'bom.png')], { accept: ['png'], locale: 'vi' }, ui);
    expect(r.ok).toHaveLength(0);
    expect(r.errors[0]).toMatch(/30000×30000/);
  });
  it('nhận file hợp lệ, kèm kích thước ảnh', async () => {
    const r = await validateFiles([file(PNG_1x1, 'ok.png')], { accept: ['png'], locale: 'vi' }, ui);
    expect(r.errors).toHaveLength(0);
    expect(r.ok[0]).toMatchObject({ kind: 'png', width: 1, height: 1 });
  });
  it('dung lượng trong thông báo lỗi định dạng theo ngôn ngữ giao diện ("1.5 MB" / "1,5 MB")', async () => {
    const MB = 1024 * 1024;
    const big = () => file(new Uint8Array(3 * MB), 'big.bin');
    const en = await validateFiles([big()], { accept: ['png'], locale: 'en', maxFileBytes: 1.5 * MB }, enDict.ui);
    expect(en.errors).toHaveLength(1);
    expect(en.errors[0]).toContain('1.5 MB');
    expect(en.errors[0]).not.toContain('1,5');
    const vi = await validateFiles([big()], { accept: ['png'], locale: 'vi', maxFileBytes: 1.5 * MB }, ui);
    expect(vi.errors[0]).toContain('1,5 MB');
    const any = await validateAnyFiles([big()], { locale: 'en', maxFileBytes: 1.5 * MB }, enDict.ui);
    expect(any.errors[0]).toContain('1.5 MB');
    const total = await validateAnyFiles([big()], { locale: 'en', maxTotalBytes: 2.5 * MB }, enDict.ui);
    expect(total.errors[0]).toContain('2.5 MB');
  });
  it('ảnh khai báo kích thước 0 là file hỏng, không phải "quá lớn"', async () => {
    for (const [w, h] of [
      [0, 0],
      [0, 10],
      [10, 0],
    ] as const) {
      const r = await validateFiles([file(pngHeader(w, h), 'a.png')], { accept: ['png'], locale: 'en' }, enDict.ui);
      expect(r.ok).toHaveLength(0);
      expect(r.errors).toEqual([enDict.ui.errors.decode.replace('{name}', 'a.png')]);
    }
  });
});

describe('làm sạch tên file tải về', () => {
  it('chặn path traversal', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('..\\..\\windows\\system32\\a.dll')).toBe('a.dll');
  });
  it('bỏ ký tự điều khiển, ký tự cấm, ký tự đảo chiều (bidi)', () => {
    expect(sanitizeFilename('a\r\nb<>:"|?*.pdf')).toBe('a__b_______.pdf');
    expect(sanitizeFilename('invoice‮fdp.exe')).toBe('invoice_fdp.exe');
  });
  it('xử lý tên dành riêng của Windows, file ẩn, tên rỗng', () => {
    expect(sanitizeFilename('CON.txt')).toBe('_CON.txt');
    expect(sanitizeFilename('.htaccess')).toBe('htaccess');
    expect(sanitizeFilename('   ')).toBe('fastkit');
  });
  it('giữ tiếng Việt, đổi đuôi / thêm hậu tố', () => {
    expect(sanitizeFilename('Ảnh thẻ.jpg')).toBe('Ảnh thẻ.jpg');
    expect(withExtension('anh.png', 'jpg')).toBe('anh.jpg');
    expect(withSuffix('anh.png', '-nen', 'webp')).toBe('anh-nen.webp');
  });
});
