/**
 * Ghi file Excel (.xlsx, SpreadsheetML) tối thiểu: nhiều sheet, ô chữ (sharedStrings) và ô số
 * (kèm định dạng số có sẵn của Excel), độ rộng cột. Hàm thuần — test được trong Node.
 */
import { CONTENT_TYPE, MIME, NS, REL_TYPE } from './ns';
import { corePropsXml, relsXml, zipPackage, type Part, type Rel } from './package';
import { esc, stripInvalidXml, XML_DECL } from './xml';

/** Định dạng hiển thị số (ánh xạ sang numFmtId có sẵn của Excel). */
export type NumFormat = 'general' | 'grouped0' | 'grouped2' | 'percent0' | 'percent2';

export interface NumberCell {
  v: number;
  fmt?: NumFormat;
}

/** Ô: null = trống, chuỗi = ô chữ, số / NumberCell = ô số. */
export type XlsxCell = null | string | number | NumberCell;

export interface XlsxSheet {
  name: string;
  rows: readonly (readonly XlsxCell[])[];
  /** Độ rộng cột (đơn vị ký tự của Excel). */
  colWidths?: readonly number[];
}

export interface XlsxOptions {
  sheets: readonly XlsxSheet[];
  title?: string;
  created?: Date;
}

export const XLSX_LIMITS = { rows: 1_048_576, cols: 16_384, cellChars: 32_767, sheetName: 31 } as const;

/** Thứ tự = chỉ số trong cellXfs (thuộc tính s của ô). */
const FORMATS: readonly { fmt: NumFormat; numFmtId: number }[] = [
  { fmt: 'general', numFmtId: 0 },
  { fmt: 'grouped0', numFmtId: 3 }, // #,##0
  { fmt: 'grouped2', numFmtId: 4 }, // #,##0.00
  { fmt: 'percent0', numFmtId: 9 }, // 0%
  { fmt: 'percent2', numFmtId: 10 }, // 0.00%
];

/** Chỉ số cột (0-based) → tên cột Excel: 0 → A, 25 → Z, 26 → AA. */
export function colName(index: number): string {
  let n = Math.max(0, Math.floor(index)) + 1;
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/**
 * Tên sheet hợp lệ: ≤ 31 ký tự, không chứa [ ] : * ? / \, không bắt đầu/kết thúc bằng dấu nháy đơn,
 * không rỗng, không trùng (không phân biệt hoa thường) với tên trong `used`, khác "History" (Excel dành riêng).
 * Tên trả về được thêm vào `used`.
 */
export function sanitizeSheetName(name: string, used: Set<string>, fallback = 'Sheet'): string {
  let s = stripInvalidXml(String(name ?? ''))
    .replace(/[[\]:*?/\\]/g, '-')
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^'+|'+$/g, '')
    .trim();
  if (!s) s = fallback;
  if (s.toLowerCase() === 'history') s += '-1';
  const cut = (t: string, max: number) => Array.from(t).slice(0, max).join('').trim();
  let base = cut(s, XLSX_LIMITS.sheetName);
  if (!base) base = fallback;
  let out = base;
  for (let i = 2; used.has(out.toLowerCase()); i++) {
    const suffix = ` (${i})`;
    out = cut(base, XLSX_LIMITS.sheetName - suffix.length) + suffix;
  }
  used.add(out.toLowerCase());
  return out;
}

/** Ghi số cho thẻ <v> (NaN/vô cực → null: bỏ ô). */
function numText(v: number): string | null {
  if (!Number.isFinite(v)) return null;
  return String(Object.is(v, -0) ? 0 : v);
}

class SharedStrings {
  private map = new Map<string, number>();
  readonly list: string[] = [];
  count = 0;
  index(s: string): number {
    this.count++;
    let i = this.map.get(s);
    if (i === undefined) {
      i = this.list.length;
      this.list.push(s);
      this.map.set(s, i);
    }
    return i;
  }
}

function sheetXml(sheet: XlsxSheet, sst: SharedStrings, first: boolean): string {
  const rows = sheet.rows.slice(0, XLSX_LIMITS.rows);
  let maxCol = 0;
  const body: string[] = [];
  rows.forEach((row, r) => {
    const cells: string[] = [];
    row.slice(0, XLSX_LIMITS.cols).forEach((cell, c) => {
      if (cell == null) return;
      const ref = `${colName(c)}${r + 1}`;
      if (typeof cell === 'string') {
        const text = Array.from(stripInvalidXml(cell)).slice(0, XLSX_LIMITS.cellChars).join('');
        if (!text) return;
        cells.push(`<c r="${ref}" t="s"><v>${sst.index(text)}</v></c>`);
      } else {
        const n = typeof cell === 'number' ? { v: cell } : cell;
        const v = numText(n.v);
        if (v == null) return;
        const s = Math.max(
          0,
          FORMATS.findIndex((f) => f.fmt === (n.fmt ?? 'general')),
        );
        cells.push(`<c r="${ref}"${s ? ` s="${s}"` : ''}><v>${v}</v></c>`);
      }
      maxCol = Math.max(maxCol, c + 1);
    });
    if (cells.length) body.push(`<row r="${r + 1}">${cells.join('')}</row>`);
  });
  const widths = (sheet.colWidths ?? []).slice(0, XLSX_LIMITS.cols);
  const cols = widths
    .map((w, i) =>
      Number.isFinite(w) && w > 0
        ? `<col min="${i + 1}" max="${i + 1}" width="${Math.min(255, Math.round(w * 100) / 100)}" customWidth="1"/>`
        : '',
    )
    .join('');
  const dim = maxCol && rows.length ? `A1:${colName(maxCol - 1)}${rows.length}` : 'A1';
  return (
    `${XML_DECL}<worksheet xmlns="${NS.sml}" xmlns:r="${NS.r}"><dimension ref="${dim}"/>` +
    `<sheetViews><sheetView${first ? ' tabSelected="1"' : ''} workbookViewId="0"/></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="15"/>` +
    (cols ? `<cols>${cols}</cols>` : '') +
    `<sheetData>${body.join('')}</sheetData></worksheet>`
  );
}

function stylesXml(): string {
  const xfs = FORMATS.map((f) =>
    f.numFmtId
      ? `<xf numFmtId="${f.numFmtId}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`
      : '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
  );
  return (
    `${XML_DECL}<styleSheet xmlns="${NS.sml}">` +
    `<fonts count="1"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>` +
    `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
    `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
    `</styleSheet>`
  );
}

/** Tạo file .xlsx (bytes). Tên sheet được làm sạch và chống trùng. */
export function buildXlsx(opts: XlsxOptions): Uint8Array {
  const sheets = opts.sheets.length ? opts.sheets : [{ name: 'Sheet1', rows: [] }];
  const used = new Set<string>();
  const sst = new SharedStrings();
  const parts: Part[] = [];
  const wbRels: Rel[] = [];
  const entries: string[] = [];
  sheets.forEach((sh, i) => {
    const name = sanitizeSheetName(sh.name, used, `Sheet${i + 1}`);
    const rId = `rId${i + 1}`;
    entries.push(`<sheet name="${esc(name)}" sheetId="${i + 1}" r:id="${rId}"/>`);
    wbRels.push({ id: rId, type: REL_TYPE.worksheet, target: `worksheets/sheet${i + 1}.xml` });
    parts.push({
      path: `xl/worksheets/sheet${i + 1}.xml`,
      data: sheetXml(sh, sst, i === 0),
      contentType: CONTENT_TYPE.xlsxSheet,
    });
  });
  const n = sheets.length;
  wbRels.push({ id: `rId${n + 1}`, type: REL_TYPE.styles, target: 'styles.xml' });
  wbRels.push({ id: `rId${n + 2}`, type: REL_TYPE.sharedStrings, target: 'sharedStrings.xml' });

  const workbook =
    `${XML_DECL}<workbook xmlns="${NS.sml}" xmlns:r="${NS.r}">` +
    `<bookViews><workbookView/></bookViews><sheets>${entries.join('')}</sheets></workbook>`;
  const shared =
    `${XML_DECL}<sst xmlns="${NS.sml}" count="${sst.count}" uniqueCount="${sst.list.length}">` +
    sst.list.map((s) => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join('') +
    `</sst>`;

  parts.unshift(
    {
      path: '_rels/.rels',
      data: relsXml([
        { id: 'rId1', type: REL_TYPE.officeDocument, target: 'xl/workbook.xml' },
        { id: 'rId2', type: REL_TYPE.coreProps, target: 'docProps/core.xml' },
      ]),
    },
    { path: 'xl/workbook.xml', data: workbook, contentType: CONTENT_TYPE.xlsxWorkbook },
    { path: 'xl/_rels/workbook.xml.rels', data: relsXml(wbRels) },
    { path: 'xl/styles.xml', data: stylesXml(), contentType: CONTENT_TYPE.xlsxStyles },
    { path: 'xl/sharedStrings.xml', data: shared, contentType: CONTENT_TYPE.xlsxSharedStrings },
    {
      path: 'docProps/core.xml',
      data: corePropsXml({ title: opts.title, created: opts.created }),
      contentType: CONTENT_TYPE.coreProps,
    },
  );
  return zipPackage(parts);
}

export const XLSX_MIME = MIME.xlsx;
