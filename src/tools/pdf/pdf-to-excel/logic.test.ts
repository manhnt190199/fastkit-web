import { describe, expect, it } from 'vitest';
import { buildXlsx } from '@/lib/ooxml/xlsx';
import { NS } from '@/lib/ooxml/ns';
import { checkPackage, els, openPackage, textOf } from '@/lib/ooxml/testing';
import {
  buildRows,
  buildSheets,
  columnSegments,
  detectConvention,
  estimateColWidths,
  gridToCells,
  parseNumber,
  rowsToGrid,
  splitWideSpaces,
  toXPiece,
  type XPiece,
} from './logic';

/** Mẩu chữ giả: rộng 6pt mỗi ký tự, cỡ 10. */
const pc = (str: string, x: number, y: number, h = 10): XPiece => ({
  str,
  x,
  y,
  w: Array.from(str).length * 6,
  h,
});

/** Mẩu căn phải tại `right`. */
const pr = (str: string, right: number, y: number): XPiece => pc(str, right - Array.from(str).length * 6, y);

describe('mẩu chữ', () => {
  it('chuyển toạ độ và bỏ chữ xoay', () => {
    const vp = [1, 0, 0, -1, 0, 800];
    expect(toXPiece('a', [10, 0, 0, 10, 50, 700], 6, 10, vp)).toEqual({
      str: 'a',
      x: 50,
      y: 100,
      w: 6,
      h: 10,
    });
    expect(toXPiece('a', [0, 10, -10, 0, 50, 700], 6, 10, vp)).toBeNull();
  });

  it('tách mẩu có nhiều dấu cách liền thành nhiều ô', () => {
    const parts = splitWideSpaces({ str: 'Tên   Số lượng\tGiá', x: 0, y: 0, w: 18 * 6, h: 10 });
    expect(parts.map((p) => [p.str, p.x])).toEqual([
      ['Tên', 0],
      ['Số lượng', 36],
      ['Giá', 90],
    ]);
    expect(splitWideSpaces(pc('một hai', 0, 0))).toHaveLength(1);
  });
});

describe('hàng và cột', () => {
  // Bảng sao kê: Ngày (trái) | Nội dung (trái) | Số tiền (phải) | Số dư (phải)
  const table: XPiece[] = [
    pc('SAO KÊ TÀI KHOẢN THÁNG 12 NĂM 2026 — NGÂN HÀNG', 40, 40, 12),
    pc('Ngày', 40, 80),
    pc('Nội dung', 120, 80),
    pr('Số tiền', 400, 80),
    pr('Số dư', 520, 80),
    pc('01/12', 40, 95),
    pc('Chuyển', 120, 95),
    pc('tiền', 120 + 7 * 6, 95), // cách 1 ký tự → cùng ô
    pr('1.500.000', 400, 95.6), // lệch baseline nhỏ → cùng hàng
    pr('11.500.000', 520, 95),
    pc('02/12', 40, 110),
    pc('Rút tiền mặt ATM', 120, 110),
    pr('(200.000)', 400, 110),
    pr('11.300.000', 520, 110),
    pc('03/12', 40, 125),
    pr('12,5%', 400, 125),
  ];

  it('gom hàng theo baseline, ghép mẩu gần nhau thành một ô', () => {
    const rows = buildRows(table);
    expect(rows).toHaveLength(5);
    expect(rows[2]!.chunks.map((c) => c.text)).toEqual(['01/12', 'Chuyển tiền', '1.500.000', '11.500.000']);
  });

  it('xác định cột theo khe trống chung, tiêu đề rộng vào cột đầu', () => {
    const rows = buildRows(table);
    expect(columnSegments(rows)).toHaveLength(4);
    const grid = rowsToGrid(rows);
    expect(grid).toEqual([
      ['SAO KÊ TÀI KHOẢN THÁNG 12 NĂM 2026 — NGÂN HÀNG', '', '', ''],
      ['Ngày', 'Nội dung', 'Số tiền', 'Số dư'],
      ['01/12', 'Chuyển tiền', '1.500.000', '11.500.000'],
      ['02/12', 'Rút tiền mặt ATM', '(200.000)', '11.300.000'],
      ['03/12', '', '12,5%', ''],
    ]);
  });

  it('tiêu đề căn giữa (bắt đầu ở khe giữa hai cột) vào cột bên trái', () => {
    const grid = rowsToGrid(
      buildRows([
        pc('BÁO CÁO DOANH THU CÁC CHI NHÁNH NĂM NAY', 150, 30, 14),
        pc('Chi nhánh', 40, 60),
        pr('Doanh thu', 400, 60),
        pc('Hà Nội', 40, 75),
        pr('1.000', 400, 75),
      ]),
    );
    expect(grid[0]).toEqual(['BÁO CÁO DOANH THU CÁC CHI NHÁNH NĂM NAY', '']);
  });

  it('trang không có hàng nhiều ô → một cột', () => {
    const grid = rowsToGrid(buildRows([pc('Dòng một', 40, 40), pc('Dòng hai', 60, 55)]));
    expect(grid).toEqual([['Dòng một'], ['Dòng hai']]);
    expect(rowsToGrid([])).toEqual([]);
  });

  it('chuẩn hoá NFC cho chữ tiếng Việt tổ hợp', () => {
    const rows = buildRows([{ str: 'Vie\u0302\u0323t Nam', x: 0, y: 10, w: 60, h: 10 }]);
    expect(rows[0]!.chunks[0]!.text).toBe('Việt Nam'.normalize('NFC'));
  });
});

describe('số', () => {
  it('kiểu Việt Nam', () => {
    expect(parseNumber('1.234.567,89', 'dot')).toEqual({ value: 1234567.89, fmt: 'grouped2' });
    expect(parseNumber('1.234', 'dot')).toEqual({ value: 1234, fmt: 'grouped0' });
    expect(parseNumber('12,5', 'dot')).toEqual({ value: 12.5, fmt: 'general' });
    expect(parseNumber('100.000đ', 'dot')).toEqual({ value: 100000, fmt: 'grouped0' });
    expect(parseNumber('2.500.000 VND', 'dot')?.value).toBe(2500000);
    expect(parseNumber('12,5%', 'dot')).toEqual({ value: 0.125, fmt: 'percent2' });
  });

  it('kiểu Anh', () => {
    expect(parseNumber('1,234,567.89', 'comma')).toEqual({ value: 1234567.89, fmt: 'grouped2' });
    expect(parseNumber('1,234', 'comma')).toEqual({ value: 1234, fmt: 'grouped0' });
    expect(parseNumber('1.234', 'comma')).toEqual({ value: 1.234, fmt: 'general' });
    expect(parseNumber('$1,200.50', 'comma')?.value).toBe(1200.5);
    expect(parseNumber('3.14', 'comma')?.value).toBe(3.14);
    // Không nhầm lẫn khi có đủ cả hai dấu, bất kể quy ước
    expect(parseNumber('1.234.567,89', 'comma')?.value).toBe(1234567.89);
    expect(parseNumber('1,234,567.89', 'dot')?.value).toBe(1234567.89);
  });

  it('số âm, phần trăm, dấu cách hàng nghìn', () => {
    expect(parseNumber('(1.234)', 'dot')?.value).toBe(-1234);
    expect(parseNumber('-5', 'dot')?.value).toBe(-5);
    expect(parseNumber('−7,5', 'dot')?.value).toBe(-7.5);
    expect(parseNumber('1.000-', 'dot')?.value).toBe(-1000);
    expect(parseNumber('100%', 'dot')).toEqual({ value: 1, fmt: 'percent0' });
    expect(parseNumber('-3,25 %', 'dot')?.value).toBe(-0.0325);
    expect(parseNumber('1 234 567', 'dot')?.value).toBe(1234567);
    expect(parseNumber('0', 'dot')?.value).toBe(0);
    expect(parseNumber('0,5', 'dot')?.value).toBe(0.5);
    expect(parseNumber('2026', 'dot')?.value).toBe(2026);
  });

  it('giữ dạng chữ cho mã, số điện thoại, ngày, số mục', () => {
    for (const s of [
      '0912345678',
      '001234567890',
      '+84912345678',
      '1234567890123',
      '007',
      '12/05/2026',
      '10:30',
      '1.2.3',
      '1,2,3',
      'abc',
      '',
      '-',
      '5.',
      '.5',
      'A1',
      '1.234,56,7',
      '((5))',
      '12345678901234567890',
    ]) {
      expect(parseNumber(s, 'dot'), s).toBeNull();
    }
  });

  it('đoán quy ước số của tài liệu', () => {
    expect(detectConvention(['1.234.567', 'Tổng', '12,5'], 'comma')).toBe('dot');
    expect(detectConvention(['1,234,567.00', '3.5'], 'dot')).toBe('comma');
    expect(detectConvention(['1.234', 'abc'], 'dot')).toBe('dot');
    expect(detectConvention(['1.234', 'abc'], 'comma')).toBe('comma');
  });

  it('chuyển lưới thành ô (tuỳ chọn tắt chuyển số)', () => {
    const grid = [
      ['Mã', 'Số tiền'],
      ['0123', '1.500.000'],
    ];
    expect(gridToCells(grid, 'dot', true)).toEqual([
      ['Mã', 'Số tiền'],
      ['0123', { v: 1500000, fmt: 'grouped0' }],
    ]);
    expect(gridToCells(grid, 'dot', false)[1]).toEqual(['0123', '1.500.000']);
    expect(estimateColWidths([['ab', 'Một chuỗi khá dài']])).toEqual([6, 19]);
  });
});

describe('sheet', () => {
  const page1: XPiece[] = [
    pc('Tên', 40, 50),
    pr('Điểm', 300, 50),
    pc('Nguyễn Văn An', 40, 65),
    pr('8,5', 300, 65),
  ];
  const page2: XPiece[] = [pc('Trần Thị Bình', 40, 50), pr('9,25', 300, 50)];

  it('mỗi trang một sheet, bỏ trang trống, tạo .xlsx hợp lệ', () => {
    const res = buildSheets([{ pieces: page1 }, { pieces: [] }, { pieces: page2 }], {
      mode: 'per-page',
      convertNumbers: true,
      fallback: 'comma',
      pageName: (n) => `Trang ${n}`,
      singleName: 'Dữ liệu',
    });
    expect(res.convention).toBe('dot');
    expect(res.emptyPages).toEqual([2]);
    expect(res.sheets.map((s) => s.name)).toEqual(['Trang 1', 'Trang 3']);
    expect(res.sheets[0]!.rows[1]).toEqual(['Nguyễn Văn An', { v: 8.5, fmt: 'general' }]);

    const pkg = openPackage(buildXlsx({ sheets: res.sheets }));
    expect(checkPackage(pkg)).toEqual([]);
    expect(textOf(pkg.xml['xl/sharedStrings.xml']!, NS.sml, 't')).toEqual(
      expect.arrayContaining(['Nguyễn Văn An', 'Trần Thị Bình']),
    );
    const cells = els(pkg.xml['xl/worksheets/sheet1.xml']!, NS.sml, 'c');
    expect(cells.find((c) => c.getAttribute('r') === 'B2')?.textContent).toBe('8.5');
  });

  it('gộp mọi trang vào một sheet, cột thống nhất giữa các trang', () => {
    const res = buildSheets([{ pieces: page1 }, { pieces: page2 }], {
      mode: 'single',
      convertNumbers: true,
      fallback: 'dot',
      pageName: (n) => `Trang ${n}`,
      singleName: 'Dữ liệu',
    });
    expect(res.sheets).toHaveLength(1);
    expect(res.grids[0]).toEqual([
      ['Tên', 'Điểm'],
      ['Nguyễn Văn An', '8,5'],
      ['Trần Thị Bình', '9,25'],
    ]);
  });
});
