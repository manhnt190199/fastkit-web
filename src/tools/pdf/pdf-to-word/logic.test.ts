import { describe, expect, it } from 'vitest';
import { buildDocx } from '@/lib/ooxml/docx';
import { NS } from '@/lib/ooxml/ns';
import { checkPackage, els, openPackage, textOf } from '@/lib/ooxml/testing';
import {
  buildLines,
  buildParagraphs,
  buildWordDocument,
  estimateMargins,
  headingLevel,
  mulMatrix,
  paragraphRuns,
  toPiece,
  type WordPiece,
} from './logic';

/** Mẩu chữ giả: chiều rộng ≈ 0,5 × cỡ chữ mỗi ký tự. */
const pc = (str: string, x: number, y: number, size = 12, extra: Partial<WordPiece> = {}): WordPiece => ({
  str,
  x,
  y,
  w: str.length * size * 0.5,
  size,
  ...extra,
});

/** Một dòng văn bản thân bài bắt đầu từ x, kết thúc ở `right` (tự kéo giãn chiều rộng). */
const fullLine = (str: string, x: number, y: number, right: number, size = 12): WordPiece => ({
  str,
  x,
  y,
  w: right - x,
  size,
});

const BOUNDS = { left: 72, right: 523 };

describe('toạ độ', () => {
  it('nhân ma trận và chuyển sang hệ thiết bị (gốc trên trái)', () => {
    expect(mulMatrix([1, 0, 0, 1, 10, 20], [2, 0, 0, 2, 5, 5])).toEqual([2, 0, 0, 2, 15, 25]);
    const vp = [1, 0, 0, -1, 0, 842];
    const p = toPiece('Xin chào', [12, 0, 0, 12, 72, 770], 48, 12, vp)!;
    expect(p).toMatchObject({ x: 72, y: 72, size: 12, w: 48, rotated: false });
    const r = toPiece('dọc', [0, 12, -12, 0, 100, 100], 20, 12, vp)!;
    expect(r.rotated).toBe(true);
    expect(toPiece('', [12, 0, 0, 12, 0, 0], 0, 12, vp)).toBeNull();
  });
});

describe('dòng', () => {
  it('ghép mẩu cùng dòng, thêm dấu cách theo khoảng cách, tab khi cách xa', () => {
    const lines = buildLines([
      pc('Họ', 72, 100),
      pc('và tên', 72 + 12 + 3, 100),
      pc('Nguyễn Văn A', 300, 100),
      pc('Dòng hai', 72, 115),
    ]);
    expect(lines).toHaveLength(2);
    expect(lines[0]!.text).toBe('Họ và tên\tNguyễn Văn A');
    expect(lines[0]!.tabs).toEqual([300]);
    expect(lines[1]!.text).toBe('Dòng hai');
  });

  it('dấu tiếng Việt rời (ký tự tổ hợp) được ghép và chuẩn hoá NFC', () => {
    // "Việt" lưu thành "Vie" + dấu mũ + dấu nặng (tổ hợp) + "t"
    const lines = buildLines([
      pc('Vie', 72, 100),
      pc('\u0302', 84, 100, 12, { w: 0 }),
      pc('\u0323', 84, 100, 12, { w: 0 }),
      pc('t', 90, 100),
    ]);
    expect(lines[0]!.text).toBe('Việt');
    expect(lines[0]!.text).toBe('Việt'.normalize('NFC'));
    expect(lines[0]!.runs.map((r) => r.text).join('')).toBe('Việt'.normalize('NFC'));
  });

  it('giữ đậm/nghiêng theo run, chỉ số trên không tách dòng', () => {
    const lines = buildLines([
      pc('Đậm', 72, 100, 12, { bold: true }),
      pc('thường', 96, 100),
      pc('2', 136, 96, 7),
    ]);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.runs[0]).toMatchObject({ text: 'Đậm ', bold: true });
    expect(lines[0]!.size).toBe(12);
  });

  it('bỏ mẩu chỉ có khoảng trắng', () => {
    expect(buildLines([pc('   ', 72, 100), pc('', 80, 100)])).toEqual([]);
  });
});

describe('đoạn văn', () => {
  it('gộp các dòng cùng lề, cách dòng đều; tách khi khoảng cách lớn; căn đều hai bên', () => {
    const lines = buildLines([
      fullLine('Dòng một của đoạn văn đầu tiên khá dài', 72, 100, 523),
      fullLine('dòng hai của đoạn văn tiếp tục ở đây', 72, 114, 523),
      fullLine('dòng ba cũng chạm mép phải trang', 72, 128, 523),
      pc('dòng cuối ngắn.', 72, 142),
      fullLine('Đoạn thứ hai bắt đầu sau khoảng trống lớn', 72, 175, 523),
      pc('và kết thúc.', 72, 189),
    ]);
    const paras = buildParagraphs(lines, BOUNDS, 12);
    expect(paras).toHaveLength(2);
    expect(paras[0]!.lines).toHaveLength(4);
    expect(paras[0]!.align).toBe('both');
    expect(
      paragraphRuns(paras[0]!)
        .map((r) => r.text)
        .join(''),
    ).toBe(
      'Dòng một của đoạn văn đầu tiên khá dài dòng hai của đoạn văn tiếp tục ở đây dòng ba cũng chạm mép phải trang dòng cuối ngắn.',
    );
    expect(paras[1]!.lines).toHaveLength(2);
  });

  it('dòng trước kết thúc sớm bằng dấu chấm → sang đoạn mới dù cách dòng bình thường', () => {
    const lines = buildLines([
      fullLine('Câu thứ nhất kết thúc ở giữa dòng.', 72, 100, 300),
      fullLine('Đoạn mới bắt đầu ngay dòng sau và dài', 72, 114, 523),
    ]);
    expect(buildParagraphs(lines, BOUNDS, 12)).toHaveLength(2);
  });

  it('thụt dòng đầu và đầu mục danh sách', () => {
    const lines = buildLines([
      fullLine('Dòng đầu thụt vào một khoảng', 108, 100, 523),
      fullLine('dòng sau thẳng lề trái của trang', 72, 114, 523),
      pc('- Mục một', 72, 128),
      pc('- Mục hai', 72, 142),
    ]);
    const paras = buildParagraphs(lines, BOUNDS, 12);
    expect(paras).toHaveLength(3);
    expect(paras[0]!.firstLine).toBe(36);
    expect(paras[0]!.leftX).toBe(72);
  });

  it('tiêu đề theo cỡ chữ, căn giữa và căn phải', () => {
    expect(headingLevel(20, 12, 10)).toBe(1);
    expect(headingLevel(16, 12, 10)).toBe(2);
    expect(headingLevel(14, 12, 10)).toBe(3);
    expect(headingLevel(12, 12, 10)).toBe(0);
    expect(headingLevel(20, 12, 500)).toBe(0);
    const title = 'CỘNG HOÀ XÃ HỘI';
    const w = title.length * 10;
    const lines = buildLines([
      pc(title, (72 + 523) / 2 - w / 2, 80, 20),
      pc('Hà Nội, ngày 1/1', 523 - 16 * 6, 110),
      fullLine('Nội dung', 72, 140, 523),
    ]);
    const paras = buildParagraphs(lines, BOUNDS, 12);
    expect(paras.map((p) => [p.level, p.align])).toEqual([
      [1, 'center'],
      [0, 'right'],
      [0, 'left'],
    ]);
  });

  it('văn bản hai cột: cột phải không bị coi là căn phải', () => {
    const lines = buildLines([
      fullLine('cột phải dòng một dài', 310, 100, 523),
      fullLine('cột phải dòng hai dài', 310, 114, 523),
      fullLine('cột phải dòng ba dài', 310, 128, 523),
      pc('dòng cuối.', 310, 142),
    ]);
    const paras = buildParagraphs(lines, BOUNDS, 12);
    expect(paras).toHaveLength(1);
    expect(paras[0]!.align).toBe('both');
    expect(paras[0]!.lines).toHaveLength(4);
  });

  it('tiêu đề căn giữa nhiều dòng vẫn căn giữa', () => {
    const center = (str: string, y: number) => pc(str, 297.5 - (str.length * 6) / 2, y);
    const lines = buildLines([
      center('QUYẾT ĐỊNH VỀ VIỆC BAN HÀNH', 100),
      center('quy chế làm việc', 114),
      center('của cơ quan nhà', 128),
    ]);
    const paras = buildParagraphs(lines, BOUNDS, 12);
    expect(paras).toHaveLength(1);
    expect(paras[0]!.align).toBe('center');
  });

  it('nối từ bị ngắt bằng gạch nối cuối dòng', () => {
    const lines = buildLines([fullLine('an infor-', 72, 100, 523), pc('mation line', 72, 114)]);
    const paras = buildParagraphs(lines, BOUNDS, 12);
    expect(paragraphRuns(paras[0]!)[0]!.text).toBe('an information line');
  });
});

describe('cả tài liệu', () => {
  it('ước lề trang, kẹp trong khoảng hợp lý', () => {
    const lines = buildLines([fullLine('x', 85, 100, 510)]);
    const m = estimateMargins([{ widthPt: 595, heightPt: 842, lines }]);
    expect(m.left).toBe(85);
    expect(m.right).toBe(85);
    expect(estimateMargins([])).toEqual({ top: 72, right: 72, bottom: 72, left: 72 });
    const edge = estimateMargins([
      { widthPt: 595, heightPt: 842, lines: buildLines([fullLine('x', 2, 5, 594)]) },
    ]);
    expect(edge.left).toBe(18);
    // Trang nhiều dòng quyết định lề; trang thưa chữ (VD trang cuối) không làm lề phình ra
    const dense = buildLines(Array.from({ length: 30 }, (_, i) => fullLine('dòng', 70, 80 + i * 24, 525)));
    const sparse = buildLines([pc('Hết', 300, 100)]);
    const m2 = estimateMargins([
      { widthPt: 595, heightPt: 842, lines: dense },
      { widthPt: 842, heightPt: 595, lines: sparse },
    ]);
    expect(m2.left).toBe(70);
    expect(m2.right).toBe(70);
    expect(m2.bottom).toBeLessThanOrEqual(72);
  });

  it('tạo khối .docx: tiêu đề, đoạn, trang scan thành ảnh, ngắt trang — file hợp lệ', () => {
    const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const built = buildWordDocument([
      {
        kind: 'text',
        widthPt: 595,
        heightPt: 842,
        pieces: [
          pc('Chương 1: Giới thiệu & mục tiêu', 72, 90, 22, { bold: true, family: 'sans-serif' }),
          fullLine('Đây là đoạn văn tiếng Việt có dấu: ắ ằ ẳ ẵ ặ, ơ ư đ.', 72, 130, 523),
          pc('Dòng thứ hai <không> phải thẻ.', 72, 144),
        ].map((p) => ({ family: 'serif' as const, ...p })),
      },
      { kind: 'image', widthPt: 595, heightPt: 842, data: JPEG, widthPx: 1200, heightPx: 1700 },
      { kind: 'text', widthPt: 595, heightPt: 842, pieces: [pc('Trang ba', 72, 100, 12, { italic: true })] },
    ]);
    expect(built.imagePages).toEqual([2]);
    expect(built.font).toBe('Times New Roman');
    expect(built.sizeHalfPt).toBe(24);
    expect(built.page.widthTwips).toBe(595 * 20);
    expect(built.blocks.map((b) => b.kind)).toEqual(['p', 'p', 'image', 'p']);
    const [h, body, img, last] = built.blocks;
    expect(h).toMatchObject({ kind: 'p', style: 'Heading1' });
    expect(body).toMatchObject({ kind: 'p', style: undefined });
    expect(img).toMatchObject({ kind: 'image', pageBreakBefore: true });
    expect(last).toMatchObject({ kind: 'p', pageBreakBefore: true });
    if (img?.kind === 'image') {
      // Ảnh nằm gọn trong vùng soạn thảo
      const box = (595 - 72 - 72) * 12700;
      expect(img.widthEmu).toBeLessThanOrEqual(box + 1);
      expect(img.heightEmu / img.widthEmu).toBeCloseTo(1700 / 1200, 2);
    }

    const pkg = openPackage(buildDocx({ ...built, title: 'Thử' }));
    expect(checkPackage(pkg)).toEqual([]);
    const doc = pkg.xml['word/document.xml']!;
    const text = textOf(doc, NS.w, 't').join('');
    expect(text).toContain('Chương 1: Giới thiệu & mục tiêu');
    expect(text).toContain('ắ ằ ẳ ẵ ặ, ơ ư đ. Dòng thứ hai <không> phải thẻ.');
    expect(text).toContain('Trang ba');
    expect(els(doc, NS.w, 'pageBreakBefore')).toHaveLength(2);
    expect(els(doc, NS.w, 'i').length).toBeGreaterThan(0);
    expect(pkg.files['word/media/image1.jpeg']).toEqual(JPEG);
  });

  it('tắt ngắt trang', () => {
    const built = buildWordDocument(
      [
        { kind: 'text', widthPt: 595, heightPt: 842, pieces: [pc('Một', 72, 100)] },
        { kind: 'text', widthPt: 595, heightPt: 842, pieces: [pc('Hai', 72, 100)] },
      ],
      { pageBreaks: false },
    );
    expect(built.blocks.some((b) => b.pageBreakBefore)).toBe(false);
  });
});
