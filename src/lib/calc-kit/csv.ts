/**
 * Xuất CSV mở được bằng Excel (UTF-8 có BOM, xuống dòng CRLF, dấu phẩy phân cách).
 * Ô văn bản bắt đầu bằng = + - @ được thêm dấu ' để Excel không hiểu là công thức (CSV injection).
 */
import { downloadText } from '@/lib/download';

export type CsvCell = string | number | null | undefined;

function cell(v: CsvCell): string {
  if (v == null) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  let s = v;
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: CsvCell[][]): string {
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}

export function downloadCsv(rows: CsvCell[][], filename: string): void {
  downloadText(toCsv(rows), filename, 'text/csv;charset=utf-8');
}
