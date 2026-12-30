import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';
import { PDFDocument } from '@cantoo/pdf-lib';
import {
  colIndex,
  parseRange,
  parseRef,
  readXlsx,
  applyTint,
  parseSharedStrings,
  type Workbook,
} from './xlsx';
import {
  formatGeneral,
  formatNumberValue,
  formatTextValue,
  serialToParts,
  splitSections,
  type FormatOptions,
} from './numfmt';
import {
  colWidthPt,
  layoutSheet,
  usedRange,
  wrapText,
  baselineY,
  lineX,
  type LayoutOptions,
  type Measure,
} from './logic';
import { xlsxToPdf } from './pdf';
import { OfficeError } from '@/lib/office/zip';

const VI: FormatOptions = { decimal: ',', group: '.', date1904: false, lang: 'vi' };
const EN: FormatOptions = { decimal: '.', group: ',', date1904: false, lang: 'en' };

/** Tạo file .xlsx tối giản để test. */
function makeXlsx(opts: {
  sheets: { name: string; xml: string; state?: string }[];
  shared?: string[];
  styles?: string;
  definedNames?: string;
  date1904?: boolean;
}): Uint8Array {
  const sheetsXml = opts.sheets
    .map(
      (s, i) =>
        `<sheet name="${s.name}" sheetId="${i + 1}"${s.state ? ` state="${s.state}"` : ''} r:id="rId${i + 1}"/>`,
    )
    .join('');
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8('<?xml version="1.0"?><Types></Types>'),
    'xl/workbook.xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns:r="urn:r">${opts.date1904 ? '<workbookPr date1904="1"/>' : ''}<sheets>${sheetsXml}</sheets>${opts.definedNames ? `<definedNames>${opts.definedNames}</definedNames>` : ''}</workbook>`,
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      `<Relationships>${opts.sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="ws" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`,
    ),
  };
  opts.sheets.forEach(
    (s, i) => (files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(`<worksheet>${s.xml}</worksheet>`)),
  );
  if (opts.shared)
    files['xl/sharedStrings.xml'] = strToU8(
      `<sst>${opts.shared.map((t) => `<si><t xml:space="preserve">${t}</t></si>`).join('')}</sst>`,
    );
  if (opts.styles) files['xl/styles.xml'] = strToU8(opts.styles);
  return zipSync(files);
}

const STYLES = `<styleSheet>
<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0 &quot;₫&quot;"/><numFmt numFmtId="165" formatCode="[&gt;=1000]#,##0,&quot;K&quot;;0"/></numFmts>
<fonts><font><sz val="11"/></font><font><b/><sz val="14"/><color rgb="FFFF0000"/></font></fonts>
<fills><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/></patternFill></fill></fills>
<borders><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="medium"/></border></borders>
<cellXfs>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0"/>
<xf numFmtId="14" fontId="0" fillId="0" borderId="0"/>
<xf numFmtId="10" fontId="1" fillId="2" borderId="1"><alignment horizontal="center" wrapText="1"/></xf>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0"/>
</cellXfs></styleSheet>`;

/** Đo chữ giả: mỗi ký tự rộng 0,5 × cỡ chữ. */
const measure: Measure = (s, size) => s.length * size * 0.5;

const LAYOUT: LayoutOptions = {
  paperW: 595.28,
  paperH: 841.89,
  orientation: 'auto',
  fit: 'width',
  gridlines: true,
  repeatHeader: false,
  margin: 30,
  fmt: VI,
};

describe('toạ độ ô', () => {
  it('đổi chữ cột và tham chiếu', () => {
    expect(colIndex('A')).toBe(0);
    expect(colIndex('Z')).toBe(25);
    expect(colIndex('AA')).toBe(26);
    expect(colIndex('XFD')).toBe(16383);
    expect(parseRef('$C$7')).toEqual({ r: 6, c: 2 });
    expect(parseRange('B2:A1')).toEqual({ r1: 0, c1: 0, r2: 1, c2: 1 });
    expect(parseRef('foo')).toBeNull();
  });
});

describe('readXlsx', () => {
  const wbBytes = () =>
    makeXlsx({
      shared: ['Họ tên', 'Số tiền', 'Nguyễn Văn A &amp; B'],
      styles: STYLES,
      sheets: [
        {
          name: 'Bảng lương',
          xml: `<sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="20" customWidth="1"/><col min="3" max="3" width="5" hidden="1"/></cols>
<sheetData>
<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>
<row r="2" ht="30" customHeight="1"><c r="A2" t="s"><v>2</v></c><c r="B2" s="1"><v>1500000</v></c><c r="C2"><v>9</v></c></row>
<row r="3" hidden="1"><c r="A3" t="inlineStr"><is><r><t>Đậm</t></r><r><rPr><b/></rPr><t xml:space="preserve"> thường</t></r></is></c></row>
<row r="4"><c r="A4" t="b"><v>1</v></c><c r="B4" t="e"><v>#DIV/0!</v></c><c r="C4" t="str"><f>A1&amp;"x"</f><v>Họ tênx</v></c><c r="D4" s="2"><f>DATE(2024,3,15)</f><v>45366</v></c></row>
<row r="5"><c r="A5" s="3"><v>0.256</v></c><c r="B5" t="d"><v>2024-01-02T00:00:00Z</v></c></row>
</sheetData>
<mergeCells count="1"><mergeCell ref="A6:B6"/></mergeCells>
<rowBreaks count="1"><brk id="2" man="1"/></rowBreaks>
<pageSetup orientation="landscape"/>`,
        },
        {
          name: 'Ẩn',
          state: 'hidden',
          xml: '<sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData>',
        },
      ],
    });

  it('đọc trang tính, giá trị ô, công thức (giá trị đã tính), dòng/cột ẩn, gộp ô', () => {
    const wb = readXlsx(wbBytes());
    expect(wb.sheets.map((s) => [s.name, s.hidden])).toEqual([
      ['Bảng lương', false],
      ['Ẩn', true],
    ]);
    const s = wb.sheets[0]!;
    expect(s.rows.get(0)?.get(0)?.value).toEqual({ t: 's', v: 'Họ tên' });
    expect(s.rows.get(1)?.get(0)?.value).toEqual({ t: 's', v: 'Nguyễn Văn A & B' });
    expect(s.rows.get(1)?.get(1)).toEqual({ s: 1, value: { t: 'n', v: 1500000 } });
    expect(s.rows.get(2)?.get(0)?.value).toEqual({ t: 's', v: 'Đậm thường' });
    expect(s.rows.get(3)?.get(0)?.value).toEqual({ t: 'b', v: true });
    expect(s.rows.get(3)?.get(1)?.value).toEqual({ t: 'e', v: '#DIV/0!' });
    expect(s.rows.get(3)?.get(2)?.value).toEqual({ t: 's', v: 'Họ tênx' });
    expect(s.rows.get(3)?.get(3)?.value).toEqual({ t: 'n', v: 45366 });
    expect(s.rows.get(4)?.get(1)?.value).toEqual({ t: 'n', v: 45293 });
    expect(s.colWidths.get(0)).toBe(20);
    expect(s.hiddenCols.has(2)).toBe(true);
    expect(s.hiddenRows.has(2)).toBe(true);
    expect(s.rowHeights.get(1)).toEqual({ ht: 30, custom: true });
    expect(s.merges).toEqual([{ r1: 5, c1: 0, r2: 5, c2: 1 }]);
    expect([...s.rowBreaks]).toEqual([1]);
    expect(s.orientation).toBe('landscape');
  });

  it('đọc kiểu: định dạng số, đậm, cỡ, màu, nền, viền, căn lề', () => {
    const wb = readXlsx(wbBytes());
    expect(wb.styles[1]!.numFmt).toBe('#,##0 "₫"');
    const st = wb.styles[3]!;
    expect(st).toMatchObject({
      numFmt: '0.00%',
      bold: true,
      size: 14,
      color: [255, 0, 0],
      fill: [255, 255, 0],
      hAlign: 'center',
      wrap: true,
    });
    expect(st.border).toEqual({ l: 0.5, r: 0.5, t: 0.5, b: 1 });
    expect(wb.styles[4]!.numFmt).toBe('[>=1000]#,##0,"K";0');
  });

  it('vùng in và dòng lặp lại từ definedNames', () => {
    const wb = readXlsx(
      makeXlsx({
        sheets: [{ name: 'S', xml: '<sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData>' }],
        definedNames:
          '<definedName name="_xlnm.Print_Area" localSheetId="0">\'S\'!$A$1:$D$20</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">S!$1:$2</definedName>',
      }),
    );
    expect(wb.sheets[0]!.printArea).toEqual({ r1: 0, c1: 0, r2: 19, c2: 3 });
    expect(wb.sheets[0]!.titleRows).toEqual([0, 1]);
  });

  it('chuỗi dùng chung nhiều định dạng, bỏ phiên âm, giải mã _xHHHH_', () => {
    expect(
      parseSharedStrings(
        '<sst><si><r><t>A</t></r><r><t>B</t></r><rPh><t>x</t></rPh></si><si><t>a_x000D_b</t></si><si><t/></si></sst>',
      ),
    ).toEqual(['AB', 'a\rb', '']);
  });

  it('báo lỗi rõ ràng: không phải zip, có mật khẩu, thiếu workbook', () => {
    expect(() => readXlsx(new Uint8Array([1, 2, 3, 4, 5, 6]))).toThrow(OfficeError);
    const ole = new Uint8Array(16);
    ole.set([0xd0, 0xcf, 0x11, 0xe0]);
    expect(() => readXlsx(ole)).toThrow(/encrypted/);
    expect(() => readXlsx(zipSync({ 'a.txt': strToU8('x') }))).toThrow(/workbook/);
  });

  it('màu theme có tint', () => {
    expect(applyTint([68, 114, 196], 0)).toEqual([68, 114, 196]);
    const light = applyTint([68, 114, 196], 0.8);
    expect(light[0]).toBeGreaterThan(200);
    const dark = applyTint([255, 255, 255], -0.5);
    expect(dark).toEqual([128, 128, 128]);
  });
});

describe('định dạng số', () => {
  it('General', () => {
    expect(formatGeneral(1234.5, VI)).toBe('1234,5');
    expect(formatGeneral(0.1 + 0.2, EN)).toBe('0.3');
    expect(formatGeneral(123456789012, EN)).toBe('1.23457E+11');
    expect(formatGeneral(0.000001, EN)).toBe('1E-06');
    expect(formatGeneral(-42, EN)).toBe('-42');
  });

  it('mã định dạng thường gặp', () => {
    const f = (v: number, code: string, o = VI) => formatNumberValue(v, code, o).text;
    expect(f(1234567.891, '#,##0')).toBe('1.234.568');
    expect(f(1234567.891, '#,##0.00', EN)).toBe('1,234,567.89');
    expect(f(1.005, '0.00', EN)).toBe('1.01');
    expect(f(0.256, '0.0%')).toBe('25,6%');
    expect(f(-1500, '#,##0 "₫"')).toBe('-1.500 ₫');
    expect(f(-1500, '#,##0;(#,##0)', EN)).toBe('(1,500)');
    expect(formatNumberValue(-5, '0;[Red]-0', EN)).toMatchObject({ text: '-5', color: [255, 0, 0] });
    expect(f(0, '#,##0;-#,##0;"-"', EN)).toBe('-');
    expect(f(12345, '0.00E+00', EN)).toBe('1.23E+04');
    expect(f(2500000, '#,##0,"K"', EN)).toBe('2,500K');
    expect(f(1500, '[>=1000]#,##0,"K";0', EN)).toBe('2K');
    expect(f(15, '[>=1000]#,##0,"K";0', EN)).toBe('15');
    expect(f(5, '[$₫-42A] #,##0')).toBe('₫ 5');
    expect(f(1234, '_(* #,##0_);_(* (#,##0);_(* "-"_);_(@_)', EN)).toBe(' 1,234 ');
    expect(f(0.5, '#.##', EN)).toBe('.5');
    expect(f(7, '000', EN)).toBe('007');
  });

  it('ngày giờ', () => {
    const f = (v: number, code: string, o = VI) => formatNumberValue(v, code, o).text;
    expect(serialToParts(45366, false)).toMatchObject({ y: 2024, m: 3, d: 15 });
    expect(serialToParts(1, false)).toMatchObject({ y: 1900, m: 1, d: 1 });
    expect(serialToParts(0, true)).toMatchObject({ y: 1904, m: 1, d: 1 });
    expect(f(45366, '\u0001date')).toBe('15/03/2024');
    expect(f(45366, '\u0001date', EN)).toBe('3/15/2024');
    expect(f(45366.75, 'dd/mm/yyyy hh:mm')).toBe('15/03/2024 18:00');
    expect(f(45366.75, 'h:mm AM/PM', EN)).toBe('6:00 PM');
    expect(f(45366, 'd mmm yyyy', EN)).toBe('15 Mar 2024');
    expect(f(45366, 'dddd', EN)).toBe('Friday');
    expect(f(45366, 'dddd')).toBe('Thứ Sáu');
    expect(f(1.5, '[h]:mm:ss', EN)).toBe('36:00:00');
    expect(f(0.000694444, 'mm:ss', EN)).toBe('01:00');
  });

  it('chữ với "@" và tách phần', () => {
    expect(formatTextValue('abc', '0;-0;0;"Mã: "@').text).toBe('Mã: abc');
    expect(formatTextValue('abc', '@').text).toBe('abc');
    expect(splitSections('0;"a;b";[Red]0')).toEqual(['0', '"a;b"', '[Red]0']);
  });
});

describe('dàn trang', () => {
  it('độ rộng cột theo công thức Excel', () => {
    expect(colWidthPt(9.140625)).toBe(48); // 64 px mặc định
    expect(colWidthPt(0)).toBe(0);
  });

  it('ngắt dòng chữ', () => {
    expect(wrapText('một hai ba bốn', 25, 10, false, measure)).toEqual(['một', 'hai', 'ba', 'bốn']);
    expect(wrapText('a b\nc', 100, 10, false, measure)).toEqual(['a b', 'c']);
    expect(wrapText('abcdefghij', 20, 10, false, measure)).toEqual(['abcd', 'efgh', 'ij']);
  });

  const grid = (rows: number, cols: number, extra = '') => {
    let xml = '<sheetData>';
    for (let r = 1; r <= rows; r++) {
      xml += `<row r="${r}">`;
      for (let c = 0; c < cols; c++)
        xml += `<c r="${String.fromCharCode(65 + c)}${r}"><v>${r * 10 + c}</v></c>`;
      xml += '</row>';
    }
    return xml + '</sheetData>' + extra;
  };

  it('vùng dữ liệu, ngắt trang theo chiều cao, lặp lại dòng tiêu đề', () => {
    const wb = readXlsx(makeXlsx({ sheets: [{ name: 'S', xml: grid(120, 3) }] }));
    const s = wb.sheets[0]!;
    expect(usedRange(wb, s, VI)).toEqual({ r1: 0, c1: 0, r2: 119, c2: 2 });
    const pages = layoutSheet(wb, s, LAYOUT, measure);
    // 120 dòng × 15 pt = 1800 pt, mỗi trang ~781 pt → 3 trang
    expect(pages.length).toBe(3);
    expect(pages[0]!.width).toBeCloseTo(595.28);
    const rep = layoutSheet(wb, s, { ...LAYOUT, repeatHeader: true }, measure);
    // Trang 2 bắt đầu bằng dòng tiêu đề "10" (ô A1)
    const firstText = rep[1]!.texts[0]!;
    expect(firstText.lines[0]).toBe('10');
    expect(firstText.y).toBeCloseTo(30);
  });

  it('số căn phải, chữ căn trái, đường lưới bỏ qua ô gộp', () => {
    const wb = readXlsx(
      makeXlsx({
        shared: ['Tiêu đề dài'],
        sheets: [
          {
            name: 'S',
            xml: '<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2"><v>5</v></c><c r="B2"><v>6</v></c></row></sheetData><mergeCells><mergeCell ref="A1:B1"/></mergeCells>',
          },
        ],
      }),
    );
    const [page] = layoutSheet(wb, wb.sheets[0]!, LAYOUT, measure);
    expect(page).toBeTruthy();
    const title = page!.texts.find((t) => t.lines[0] === 'Tiêu đề dài')!;
    expect(title.w).toBeCloseTo(96); // trải hai cột
    expect(title.align).toBe('left');
    const five = page!.texts.find((t) => t.lines[0] === '5')!;
    expect(five.align).toBe('right');
    expect(lineX(five, 0)).toBeLessThan(five.x + five.w);
    expect(baselineY(five, 0)).toBeGreaterThan(five.y);
    // Đường dọc ở giữa (x = 30 + 48) chỉ có ở dòng 2, không cắt qua ô gộp dòng 1
    const midV = page!.lines.filter((l) => l.x1 === l.x2 && Math.abs(l.x1 - 78) < 0.01);
    expect(midV).toHaveLength(1);
    expect(midV[0]!.y1).toBeCloseTo(45);
  });

  it('chữ tràn sang ô trống bên phải', () => {
    const wb = readXlsx(
      makeXlsx({
        shared: ['Một dòng chữ rất dài tràn sang ô bên cạnh'],
        sheets: [
          {
            name: 'S',
            xml: '<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="D1"><v>1</v></c></row></sheetData>',
          },
        ],
      }),
    );
    const [page] = layoutSheet(wb, wb.sheets[0]!, { ...LAYOUT, gridlines: false }, measure);
    const t = page!.texts[0]!;
    expect(t.w).toBeCloseTo(48 * 3); // tràn qua B, C; dừng trước D có dữ liệu
    expect(t.clip).toBe(true);
  });

  it('chia cột sang trang sau hoặc thu nhỏ vừa khổ; tự chọn hướng ngang', () => {
    const cols = '<cols><col min="1" max="12" width="15" customWidth="1"/></cols>';
    const wb = readXlsx(makeXlsx({ sheets: [{ name: 'S', xml: cols + grid(10, 12) }] }));
    const s = wb.sheets[0]!;
    const fit = layoutSheet(wb, s, LAYOUT, measure);
    expect(fit.length).toBe(1);
    expect(fit[0]!.width).toBeGreaterThan(fit[0]!.height); // ngang
    const right = Math.max(...fit[0]!.lines.map((l) => Math.max(l.x1, l.x2)));
    expect(right).toBeLessThanOrEqual(fit[0]!.width - 30 + 0.01);
    const split = layoutSheet(wb, s, { ...LAYOUT, fit: 'split', orientation: 'portrait' }, measure);
    expect(split.length).toBeGreaterThan(1);
    expect(split[0]!.height).toBeGreaterThan(split[0]!.width);
  });

  it('trang tính trống → không có trang', () => {
    const wb = readXlsx(makeXlsx({ sheets: [{ name: 'S', xml: '<sheetData/>' }] }));
    expect(layoutSheet(wb, wb.sheets[0]!, LAYOUT, measure)).toEqual([]);
  });
});

describe('xlsxToPdf', () => {
  const fonts = {
    regular: new Uint8Array(readFileSync('public/fonts/pdf/Nunito_400Regular.ttf')).buffer,
    bold: new Uint8Array(readFileSync('public/fonts/pdf/Nunito_700Bold.ttf')).buffer,
  };

  it('tạo PDF có chữ tiếng Việt, mỗi trang tính một hoặc nhiều trang', async () => {
    const wb: Workbook = readXlsx(
      makeXlsx({
        shared: ['Họ và tên', 'Nguyễn Thị Hương', 'Thành tiền', '漢'],
        styles: STYLES,
        sheets: [
          {
            name: 'A',
            xml: '<sheetData><row r="1"><c r="A1" t="s" s="3"><v>0</v></c><c r="B1" t="s"><v>2</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2" s="1"><v>2500000</v></c><c r="C2" t="s"><v>3</v></c></row></sheetData>',
          },
          { name: 'B', xml: '<sheetData/>' },
          { name: 'C', xml: '<sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData>' },
        ],
      }),
    );
    const res = await xlsxToPdf({ wb, sheets: [0, 1, 2], opts: LAYOUT, fonts, title: 'Test' });
    expect(res.pages).toBe(2);
    const doc = await PDFDocument.load(res.bytes);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getTitle()).toBe('Test');
  });

  it('các trang tính đều trống → lỗi empty', async () => {
    const wb = readXlsx(makeXlsx({ sheets: [{ name: 'S', xml: '<sheetData/>' }] }));
    await expect(xlsxToPdf({ wb, sheets: [0], opts: LAYOUT, fonts })).rejects.toMatchObject({
      code: 'empty',
    });
  });
});
