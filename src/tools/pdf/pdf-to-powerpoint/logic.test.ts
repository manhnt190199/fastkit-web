import { describe, expect, it } from 'vitest';
import { buildPptx, SLIDE_MAX_EMU } from '@/lib/ooxml/pptx';
import { NS } from '@/lib/ooxml/ns';
import { checkPackage, els, openPackage } from '@/lib/ooxml/testing';
import { HEAVY_PAGES, longSideFor, pageScale, slideSizeEmu } from './logic';

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);

describe('độ phân giải ảnh slide', () => {
  it('giảm dần theo số trang', () => {
    expect(longSideFor(1)).toBe(2000);
    expect(longSideFor(60)).toBe(2000);
    expect(longSideFor(61)).toBe(1600);
    expect(longSideFor(HEAVY_PAGES + 1)).toBe(1280);
    expect(longSideFor(2000)).toBe(1024);
  });

  it('cạnh dài đúng mục tiêu, không vượt giới hạn canvas', () => {
    // A4 dọc: cạnh dài 842pt → 2000px
    expect(Math.round(842 * pageScale(595, 842, 2000))).toBe(2000);
    // Trang ngang
    expect(Math.round(842 * pageScale(842, 595, 2000))).toBe(2000);
    // Trang khổng lồ (bản vẽ A0 × 10) vẫn bị kẹp theo giới hạn pixel
    const s = pageScale(33700, 23800, 20000);
    expect(33700 * s).toBeLessThanOrEqual(16384);
    expect(33700 * 23800 * s * s).toBeLessThanOrEqual(50_000_000);
  });
});

describe('gói .pptx', () => {
  it('slide theo tỉ lệ trang đầu, mỗi trang một ảnh phủ kín, XML hợp lệ', () => {
    const size = slideSizeEmu(960, 540); // 16:9
    expect(size.cx / size.cy).toBeCloseTo(16 / 9, 3);
    const slides = Array.from({ length: 3 }, (_, i) => ({
      data: JPEG,
      ext: 'jpeg' as const,
      widthPx: i === 2 ? 1000 : 2000,
      heightPx: i === 2 ? 1414 : 1125,
      name: `Trang ${i + 1}`,
    }));
    const pkg = openPackage(
      buildPptx({ widthEmu: size.cx, heightEmu: size.cy, slides, title: 'Bài thuyết trình' }),
    );
    expect(checkPackage(pkg)).toEqual([]);
    for (const f of [
      'ppt/presentation.xml',
      'ppt/slideMasters/slideMaster1.xml',
      'ppt/slideLayouts/slideLayout1.xml',
      'ppt/theme/theme1.xml',
      'ppt/presProps.xml',
      'ppt/viewProps.xml',
      'ppt/tableStyles.xml',
      'ppt/slides/slide3.xml',
      'ppt/media/image3.jpeg',
    ]) {
      expect(pkg.files[f], f).toBeDefined();
    }
    const pres = pkg.xml['ppt/presentation.xml']!;
    expect(els(pres, NS.p, 'sldId').map((e) => e.getAttribute('id'))).toEqual(['256', '257', '258']);
    // Slide 1: ảnh 16:9 phủ kín slide 16:9
    const ext1 = els(pkg.xml['ppt/slides/slide1.xml']!, NS.a, 'ext').at(-1)!;
    expect(Number(ext1.getAttribute('cx'))).toBe(size.cx);
    expect(Number(ext1.getAttribute('cy'))).toBe(size.cy);
    // Slide 3: trang dọc → giữ tỉ lệ, căn giữa
    const ext3 = els(pkg.xml['ppt/slides/slide3.xml']!, NS.a, 'ext').at(-1)!;
    expect(Number(ext3.getAttribute('cy'))).toBe(size.cy);
    expect(Number(ext3.getAttribute('cx'))).toBeLessThan(size.cx);
    // Quan hệ slide → layout và ảnh
    const rels = els(pkg.xml['ppt/slides/_rels/slide2.xml.rels']!, NS.packageRels, 'Relationship').map((r) =>
      r.getAttribute('Target'),
    );
    expect(rels).toEqual(['../slideLayouts/slideLayout1.xml', '../media/image2.jpeg']);
  });

  it('trang rất lớn bị kẹp trong giới hạn kích thước slide', () => {
    const size = slideSizeEmu(14400, 7200); // 200 × 100 inch
    expect(size.cx).toBe(SLIDE_MAX_EMU);
    expect(size.cx / size.cy).toBeCloseTo(2, 3);
  });
});
