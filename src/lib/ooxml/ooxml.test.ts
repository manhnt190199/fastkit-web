import { describe, expect, it } from 'vitest';
import { strFromU8 } from 'fflate';
import { esc, int, stripInvalidXml } from './xml';
import { contentTypesXml, relsXml, w3cdtf } from './package';
import { buildDocx, contentBoxTwips, type DocxBlock } from './docx';
import { buildXlsx, colName, sanitizeSheetName } from './xlsx';
import { buildPptx, fitRect, slideSizeEmu, SLIDE_MAX_EMU, SLIDE_MIN_EMU } from './pptx';
import { NS } from './ns';
import { checkPackage, els, openPackage, parseXml, textOf } from './testing';

const VI = 'Tiếng Việt có dấu: Nguyễn Thị Hằng — Ứng dụng “đẹp” ở Đà Nẵng';
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
const created = new Date('2026-01-02T03:04:05.678Z');

describe('xml', () => {
  it('thoát & < > " \'', () => {
    expect(esc(`a & b < c > d " e ' f`)).toBe('a &amp; b &lt; c &gt; d &quot; e &apos; f');
  });

  it('bỏ ký tự điều khiển và ký tự cấm trong XML 1.0, giữ tab/xuống dòng', () => {
    expect(stripInvalidXml('a\u0000b\u0001c\u0008d\u000be\u000cf\u001fg\u007f')).toBe('abcdefg\u007f');
    expect(stripInvalidXml('x\ty\nz\r')).toBe('x\ty\nz\r');
    expect(stripInvalidXml('\uFFFE\uFFFFok')).toBe('ok');
    // Surrogate lẻ bị bỏ, cặp hợp lệ (emoji) được giữ
    expect(stripInvalidXml('a\uD800b\uDC00c😀')).toBe('abc😀');
  });

  it('chuỗi đã thoát luôn phân tích được bằng parser XML', () => {
    const nasty = 'x & y <tag> "q" \'s\' \u0000\u0002\u001b end ]]> \uD83D';
    const doc = parseXml(`<r a="${esc(nasty)}">${esc(nasty)}</r>`);
    expect(doc.documentElement?.textContent).toBe('x & y <tag> "q" \'s\'  end ]]> ');
    expect(doc.documentElement?.getAttribute('a')).toBe('x & y <tag> "q" \'s\'  end ]]> ');
  });

  it('giữ nguyên tiếng Việt (NFC)', () => {
    const doc = parseXml(`<r>${esc(VI)}</r>`);
    expect(doc.documentElement?.textContent).toBe(VI);
  });

  it('int làm tròn và kẹp', () => {
    expect(int(1.6)).toBe(2);
    expect(int(5, 0, 3)).toBe(3);
    expect(int(Number.NaN, 1, 9)).toBe(1);
  });
});

describe('package', () => {
  it('rels và content types well-formed', () => {
    const rels = parseXml(relsXml([{ id: 'rId1', type: 't&x', target: 'a b.xml' }]));
    expect(els(rels, NS.packageRels, 'Relationship')[0]?.getAttribute('Type')).toBe('t&x');
    const ct = parseXml(
      contentTypesXml([
        { path: 'x/y.xml', data: '', contentType: 'ct/a' },
        { path: 'm/i.jpeg', data: new Uint8Array() },
      ]),
    );
    const defaults = els(ct, NS.contentTypes, 'Default').map((e) => e.getAttribute('Extension'));
    expect(defaults).toEqual(expect.arrayContaining(['rels', 'xml', 'jpeg']));
    expect(els(ct, NS.contentTypes, 'Override')[0]?.getAttribute('PartName')).toBe('/x/y.xml');
  });

  it('w3cdtf bỏ phần nghìn giây', () => {
    expect(w3cdtf(created)).toBe('2026-01-02T03:04:05Z');
  });
});

describe('docx', () => {
  const page = {
    widthTwips: 11906,
    heightTwips: 16838,
    marginTwips: { top: 1134, right: 1134, bottom: 1134, left: 1701 },
  };

  it('tạo gói hợp lệ: đủ phần, quan hệ đúng, XML well-formed', () => {
    const blocks: DocxBlock[] = [
      { kind: 'p', style: 'Heading1', runs: [{ text: 'Chương 1 & <mở đầu>', bold: true, sizeHalfPt: 32 }] },
      {
        kind: 'p',
        align: 'both',
        indentTwips: 360,
        firstLineTwips: -200,
        spaceBeforeTwips: 120,
        lineAuto: 276,
        runs: [
          { text: VI, italic: true, font: 'Arial' },
          { text: '\tcột\u0001 hai\ndòng mới', sizeHalfPt: 22 },
        ],
      },
      {
        kind: 'image',
        data: JPEG,
        ext: 'jpeg',
        widthEmu: 5_000_000,
        heightEmu: 7_000_000,
        pageBreakBefore: true,
        name: 'Trang 2',
      },
      { kind: 'p', pageBreakBefore: true, align: 'center', runs: [{ text: 'Trang 3' }] },
    ];
    const pkg = openPackage(buildDocx({ blocks, page, title: 'Tài liệu "thử"', created }));
    expect(checkPackage(pkg)).toEqual([]);
    for (const f of [
      '[Content_Types].xml',
      '_rels/.rels',
      'word/document.xml',
      'word/styles.xml',
      'word/_rels/document.xml.rels',
      'docProps/core.xml',
      'word/media/image1.jpeg',
    ]) {
      expect(pkg.files[f], f).toBeDefined();
    }
    expect(pkg.files['word/media/image1.jpeg']).toEqual(JPEG);
    const doc = pkg.xml['word/document.xml']!;
    const texts = textOf(doc, NS.w, 't').join('|');
    expect(texts).toContain('Chương 1 & <mở đầu>');
    expect(texts).toContain(VI);
    expect(texts).toContain('cột hai'); // ký tự điều khiển bị bỏ
    expect(els(doc, NS.w, 'tab')).toHaveLength(1);
    expect(els(doc, NS.w, 'br')).toHaveLength(1);
    expect(els(doc, NS.w, 'pageBreakBefore')).toHaveLength(2);
    expect(els(doc, NS.w, 'pStyle')[0]?.getAttributeNS(NS.w, 'val')).toBe('Heading1');
    expect(els(doc, NS.w, 'ind')[0]?.getAttributeNS(NS.w, 'hanging')).toBe('200');
    expect(els(doc, NS.a, 'blip')[0]?.getAttributeNS(NS.r, 'embed')).toBe('rIdImg1');
    const pgSz = els(doc, NS.w, 'pgSz')[0]!;
    expect(pgSz.getAttributeNS(NS.w, 'w')).toBe('11906');
    expect(pgSz.getAttributeNS(NS.w, 'orient')).toBeNull();
    // sectPr là phần tử cuối của body
    const body = els(doc, NS.w, 'body')[0]!;
    expect(body.lastChild?.localName).toBe('sectPr');
    // Kiểu Heading 1–3 có trong styles.xml
    const styles = pkg.xml['word/styles.xml']!;
    const ids = els(styles, NS.w, 'style').map((s) => s.getAttributeNS(NS.w, 'styleId'));
    expect(ids).toEqual(expect.arrayContaining(['Normal', 'Heading1', 'Heading2', 'Heading3']));
    expect(textOf(pkg.xml['docProps/core.xml']!, NS.dc, 'title')).toEqual(['Tài liệu "thử"']);
  });

  it('thứ tự phần tử trong w:rPr và w:pPr đúng schema', () => {
    const pkg = openPackage(
      buildDocx({
        blocks: [
          {
            kind: 'p',
            align: 'right',
            pageBreakBefore: true,
            style: 'Heading2',
            spaceBeforeTwips: 10,
            indentTwips: 30,
            tabsTwips: [5000, 1000, 1000],
            runs: [{ text: 'x', font: 'Arial', bold: true, italic: true, sizeHalfPt: 20 }],
          },
        ],
        page,
      }),
    );
    const doc = pkg.xml['word/document.xml']!;
    const rPr = els(doc, NS.w, 'rPr')[0]!;
    expect(Array.from(rPr.childNodes).map((n) => n.localName)).toEqual([
      'rFonts',
      'b',
      'bCs',
      'i',
      'iCs',
      'sz',
      'szCs',
    ]);
    const pPr = els(doc, NS.w, 'pPr')[0]!;
    expect(Array.from(pPr.childNodes).map((n) => n.localName)).toEqual([
      'pStyle',
      'pageBreakBefore',
      'tabs',
      'spacing',
      'ind',
      'jc',
    ]);
    expect(els(doc, NS.w, 'tab').map((e) => e.getAttributeNS(NS.w, 'pos'))).toEqual(['1000', '5000']);
  });

  it('trang ngang, tài liệu rỗng vẫn hợp lệ', () => {
    const pkg = openPackage(
      buildDocx({ blocks: [], page: { ...page, widthTwips: 16838, heightTwips: 11906 } }),
    );
    expect(checkPackage(pkg)).toEqual([]);
    const doc = pkg.xml['word/document.xml']!;
    expect(els(doc, NS.w, 'pgSz')[0]?.getAttributeNS(NS.w, 'orient')).toBe('landscape');
    expect(els(doc, NS.w, 'p')).toHaveLength(1);
  });

  it('vùng soạn thảo trừ lề', () => {
    expect(contentBoxTwips(page)).toEqual({ width: 11906 - 1134 - 1701, height: 16838 - 2268 });
  });
});

describe('xlsx', () => {
  it('tên cột', () => {
    expect([0, 25, 26, 51, 52, 701, 702, 16383].map(colName)).toEqual([
      'A',
      'Z',
      'AA',
      'AZ',
      'BA',
      'ZZ',
      'AAA',
      'XFD',
    ]);
  });

  it('tên sheet hợp lệ và không trùng', () => {
    const used = new Set<string>();
    expect(sanitizeSheetName('Bảng [1]: a*b?c/d\\e', used)).toBe('Bảng -1-- a-b-c-d-e');
    expect(sanitizeSheetName("'Trang 1'", used)).toBe('Trang 1');
    expect(sanitizeSheetName('trang 1', used)).toBe('trang 1 (2)');
    const long = sanitizeSheetName('Một tên sheet rất dài vượt quá ba mươi mốt ký tự', used);
    expect(Array.from(long).length).toBeLessThanOrEqual(31);
    const long2 = sanitizeSheetName('Một tên sheet rất dài vượt quá ba mươi mốt ký tự', used);
    expect(long2).not.toBe(long);
    expect(Array.from(long2).length).toBeLessThanOrEqual(31);
    expect(sanitizeSheetName('   ', used, 'Sheet3')).toBe('Sheet3');
    expect(sanitizeSheetName('History', used)).not.toBe('History');
  });

  it('tạo gói hợp lệ với ô chữ, ô số, định dạng', () => {
    const bytes = buildXlsx({
      title: 'Bảng',
      created,
      sheets: [
        {
          name: 'Trang 1',
          rows: [
            ['Họ tên', 'Số tiền', 'Tỉ lệ', null, 'Mã'],
            [VI, { v: 1234567.89, fmt: 'grouped2' }, { v: 0.125, fmt: 'percent2' }, null, '0912345678'],
            ['a & b <c>\u0003', -42, Number.NaN, 7, '  có khoảng trắng  '],
          ],
          colWidths: [30, 14, 10, 8, 12],
        },
        { name: 'Trang 1', rows: [[VI]] },
      ],
    });
    const pkg = openPackage(bytes);
    expect(checkPackage(pkg)).toEqual([]);
    const wb = pkg.xml['xl/workbook.xml']!;
    expect(els(wb, NS.sml, 'sheet').map((s) => s.getAttribute('name'))).toEqual(['Trang 1', 'Trang 1 (2)']);
    const sst = pkg.xml['xl/sharedStrings.xml']!;
    const strings = textOf(sst, NS.sml, 't');
    expect(strings).toContain(VI);
    expect(strings).toContain('a & b <c>');
    expect(strings).toContain('0912345678');
    expect(strings).toContain('  có khoảng trắng  ');
    // VI xuất hiện 2 lần nhưng chỉ lưu một lần
    expect(strings.filter((s) => s === VI)).toHaveLength(1);
    expect(sst.documentElement?.getAttribute('count')).toBe('9');
    const sheet = pkg.xml['xl/worksheets/sheet1.xml']!;
    const cells = els(sheet, NS.sml, 'c');
    const byRef = Object.fromEntries(cells.map((c) => [c.getAttribute('r'), c]));
    expect(byRef['B2']?.getAttribute('t')).toBeNull();
    expect(byRef['B2']?.textContent).toBe('1234567.89');
    expect(byRef['B2']?.getAttribute('s')).toBe('2');
    expect(byRef['C2']?.getAttribute('s')).toBe('4');
    expect(byRef['B3']?.textContent).toBe('-42');
    expect(byRef['C3']).toBeUndefined(); // NaN bị bỏ
    expect(byRef['D2']).toBeUndefined();
    expect(byRef['E2']?.getAttribute('t')).toBe('s');
    expect(els(sheet, NS.sml, 'dimension')[0]?.getAttribute('ref')).toBe('A1:E3');
    expect(els(sheet, NS.sml, 'col')).toHaveLength(5);
    const styles = pkg.xml['xl/styles.xml']!;
    expect(els(styles, NS.sml, 'cellXfs')[0]?.getAttribute('count')).toBe('5');
  });

  it('workbook rỗng vẫn có một sheet', () => {
    const pkg = openPackage(buildXlsx({ sheets: [] }));
    expect(checkPackage(pkg)).toEqual([]);
    expect(els(pkg.xml['xl/workbook.xml']!, NS.sml, 'sheet')).toHaveLength(1);
  });
});

describe('pptx', () => {
  it('kích thước slide giữ tỉ lệ và nằm trong giới hạn PowerPoint', () => {
    const a4 = slideSizeEmu(595.28, 841.89);
    expect(a4.cx).toBe(Math.round(595.28 * 12700));
    expect(a4.cy).toBe(Math.round(841.89 * 12700));
    const huge = slideSizeEmu(10000, 5000);
    expect(huge.cx).toBe(SLIDE_MAX_EMU);
    expect(huge.cy).toBe(SLIDE_MAX_EMU / 2);
    const tiny = slideSizeEmu(36, 18);
    expect(tiny.cy).toBe(SLIDE_MIN_EMU);
    expect(tiny.cx).toBe(SLIDE_MIN_EMU * 2);
    const strip = slideSizeEmu(10000, 10);
    expect(strip.cx).toBeLessThanOrEqual(SLIDE_MAX_EMU);
    expect(strip.cy).toBeGreaterThanOrEqual(SLIDE_MIN_EMU);
  });

  it('fitRect căn giữa và giữ tỉ lệ', () => {
    expect(fitRect(1000, 500, 2000, 1000)).toEqual({ x: 0, y: 0, cx: 2000, cy: 1000 });
    expect(fitRect(500, 1000, 2000, 1000)).toEqual({ x: 750, y: 0, cx: 500, cy: 1000 });
    // Sai số làm tròn pixel → vẫn phủ kín
    expect(fitRect(1414, 2000, 595, 842)).toEqual({ x: 0, y: 0, cx: 595, cy: 842 });
  });

  it('tạo gói hợp lệ: presentation, master, layout, theme, slide + ảnh', () => {
    const size = slideSizeEmu(842, 595);
    const pkg = openPackage(
      buildPptx({
        widthEmu: size.cx,
        heightEmu: size.cy,
        created,
        title: VI,
        slides: [
          { data: JPEG, ext: 'jpeg', widthPx: 2000, heightPx: 1414, name: 'Trang 1' },
          { data: JPEG, ext: 'jpeg', widthPx: 1414, heightPx: 2000, name: 'Trang <2>' },
        ],
      }),
    );
    expect(checkPackage(pkg)).toEqual([]);
    const pres = pkg.xml['ppt/presentation.xml']!;
    expect(els(pres, NS.p, 'sldId')).toHaveLength(2);
    const sz = els(pres, NS.p, 'sldSz')[0]!;
    expect(Number(sz.getAttribute('cx'))).toBe(size.cx);
    expect(Number(sz.getAttribute('cy'))).toBe(size.cy);
    // Slide 2 (trang dọc trên slide ngang) được căn giữa
    const s2 = pkg.xml['ppt/slides/slide2.xml']!;
    const off = els(s2, NS.a, 'off').at(-1)!;
    expect(Number(off.getAttribute('x'))).toBeGreaterThan(0);
    expect(els(s2, NS.p, 'cNvPr').at(-1)?.getAttribute('name')).toBe('Trang <2>');
    // Theme có đủ 3 mục mỗi danh sách định dạng
    const theme = pkg.xml['ppt/theme/theme1.xml']!;
    for (const lst of ['fillStyleLst', 'lnStyleLst', 'effectStyleLst', 'bgFillStyleLst']) {
      expect(els(theme, NS.a, lst)[0]?.childNodes.length, lst).toBe(3);
    }
    expect(Object.keys(pkg.files).filter((f) => f.startsWith('ppt/media/'))).toHaveLength(2);
    expect(strFromU8(pkg.files['[Content_Types].xml']!)).toContain('presentationml.slide+xml');
  });
});
