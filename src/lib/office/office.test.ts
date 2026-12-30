import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { attrLocal, child, decodeEntities, decodeOoxmlEscapes, find, parseXml, scanXml } from './xml';
import {
  assertUnzippedSize,
  getPart,
  isOle,
  isZip,
  OfficeError,
  resolvePart,
  unzipOffice,
  utf8,
} from './zip';
import { captureScale, cssLengthToPt, emuToPt, MAX_CAPTURE_PIXELS } from './capture-logic';
import { describeOfficeError, isLegacy } from './strings';

describe('xml', () => {
  it('giải mã thực thể', () => {
    expect(decodeEntities('a &lt;b&gt; &amp; &quot;c&quot; &#272;&#x1EA1; &unknown;')).toBe(
      'a <b> & "c" Đạ &unknown;',
    );
    expect(decodeOoxmlEscapes('x_x000D__x005F_y')).toBe('x\r_y');
  });

  it('dựng cây, bỏ tiền tố namespace, thuộc tính có ">" và nháy đơn', () => {
    const root = parseXml(
      `<?xml version="1.0"?><!-- c --><x:a xmlns:x="urn:x" k='1'><x:b f="[>=10]0" r:id="rId7"/><c>t1<![CDATA[<raw>]]>t2</c></x:a>`,
    );
    const a = child(root, 'a')!;
    expect(a.attrs.k).toBe('1');
    expect(child(a, 'b')!.attrs.f).toBe('[>=10]0');
    expect(attrLocal(child(a, 'b')!.attrs, 'id')).toBe('rId7');
    expect(find(root, 'c')!.text).toBe('t1<raw>t2');
  });

  it('dung thứ thẻ đóng sai và XML cụt', () => {
    const root = parseXml('<a><b><c></b><d/></a><e');
    expect(find(root, 'd')).toBeTruthy();
    const names: string[] = [];
    scanXml('<p><q/>x', { open: (n) => names.push(n), text: (t) => names.push('#' + t) });
    expect(names).toEqual(['p', 'q', '#x']);
  });
});

describe('zip', () => {
  const z = zipSync({
    'a/b.xml': strToU8('<b/>'),
    'big.bin': new Uint8Array(100_000),
    'A/C.XML': strToU8('c'),
  });

  it('nhận dạng ZIP/OLE và chỉ giải nén mục cần', () => {
    expect(isZip(z)).toBe(true);
    expect(isOle(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0]))).toBe(true);
    const files = unzipOffice(z, (n) => n.endsWith('.xml') || n.endsWith('.XML'));
    expect([...files.keys()].sort()).toEqual(['A/C.XML', 'a/b.xml']);
    expect(utf8(getPart(files, 'a/c.xml'))).toBe('c');
  });

  it('chặn zip bomb theo dung lượng giải nén', () => {
    expect(() => unzipOffice(z, () => true, 50_000)).toThrow(OfficeError);
    try {
      unzipOffice(z, () => true, 50_000);
    } catch (e) {
      expect((e as OfficeError).code).toBe('tooLarge');
    }
  });

  it('kiểm tra dung lượng giải nén mà không giải nén', () => {
    expect(() => assertUnzippedSize(z, 200_000)).not.toThrow();
    expect(() => assertUnzippedSize(z, 50_000)).toThrow(/tooLarge/);
    expect(() => assertUnzippedSize(new Uint8Array([9, 9, 9, 9, 9]))).toThrow(/corrupt/);
  });

  it('báo lỗi file hỏng / có mật khẩu', () => {
    expect(() => unzipOffice(new Uint8Array([1, 2, 3, 4, 5]))).toThrow(/corrupt/);
    const ole = new Uint8Array(20);
    ole.set([0xd0, 0xcf, 0x11, 0xe0]);
    expect(() => unzipOffice(ole)).toThrow(/encrypted/);
    const broken = z.slice(0, 40);
    expect(() => unzipOffice(broken)).toThrow(OfficeError);
  });

  it('ghép đường dẫn trong gói', () => {
    expect(resolvePart('xl/', 'worksheets/sheet1.xml')).toBe('xl/worksheets/sheet1.xml');
    expect(resolvePart('ppt/', '/ppt/slides/slide2.xml')).toBe('ppt/slides/slide2.xml');
    expect(resolvePart('ppt/slides/', '../media/a.png')).toBe('ppt/media/a.png');
  });
});

describe('capture-logic', () => {
  it('tỉ lệ chụp tôn trọng giới hạn điểm ảnh và cạnh', () => {
    expect(captureScale(794, 1123)).toBe(2);
    const s = captureScale(794, 20_000);
    expect(794 * s * 20_000 * s).toBeLessThanOrEqual(MAX_CAPTURE_PIXELS);
    expect(20_000 * s).toBeLessThanOrEqual(16_384);
    expect(captureScale(100_000, 100_000)).toBe(0.25);
  });

  it('đổi đơn vị CSS sang pt', () => {
    expect(cssLengthToPt('595.3pt')).toBeCloseTo(595.3);
    expect(cssLengthToPt('794px')).toBeCloseTo(595.5);
    expect(cssLengthToPt('8.5in')).toBe(612);
    expect(cssLengthToPt('21cm')).toBeCloseTo(595.28, 1);
    expect(cssLengthToPt('210mm')).toBeCloseTo(595.28, 1);
    expect(cssLengthToPt('100')).toBe(75);
    expect(cssLengthToPt('auto')).toBeNull();
    expect(cssLengthToPt('')).toBeNull();
    expect(emuToPt(12_192_000)).toBe(960);
  });
});

describe('strings', () => {
  it('nhận biết định dạng cũ và diễn giải lỗi', () => {
    expect(isLegacy('doc')).toBe(true);
    expect(isLegacy('docx')).toBe(false);
    expect(describeOfficeError(new OfficeError('encrypted'), 'vi', 'a.docx')).toMatch(/mật khẩu/);
    expect(describeOfficeError(new OfficeError('corrupt'), 'en', 'a.docx')).toMatch(/a\.docx/);
    expect(describeOfficeError(new OfficeError('tooLarge'), 'vi', 'x')).toMatch(/quá lớn/);
  });
});
