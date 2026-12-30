/** Thông báo lỗi JSON ngắn gọn (dùng chung cho JSON ↔ CSV và YAML ↔ JSON). */
import type { Locale } from '@/tools/registry';

const MSG: Record<string, { vi: string; en: string }> = {
  unexpectedEnd: { vi: 'JSON kết thúc đột ngột — có thể thiếu } ] hoặc ".', en: 'Unexpected end — a } ] or " may be missing.' },
  unexpectedChar: { vi: 'Có ký tự không hợp lệ.', en: 'Unexpected character.' },
  expectedColon: { vi: 'Thiếu dấu hai chấm “:” sau tên khoá.', en: 'Missing colon “:” after the key.' },
  expectedCommaOrBrace: { vi: 'Thiếu dấu phẩy “,” hoặc dấu đóng “}”.', en: 'Missing comma “,” or closing “}”.' },
  expectedCommaOrBracket: { vi: 'Thiếu dấu phẩy “,” hoặc dấu đóng “]”.', en: 'Missing comma “,” or closing “]”.' },
  expectedKey: { vi: 'Tên khoá phải đặt trong nháy kép.', en: 'Keys must be in double quotes.' },
  trailingComma: { vi: 'Dấu phẩy thừa trước dấu đóng.', en: 'Trailing comma before a closing bracket.' },
  singleQuote: { vi: 'JSON chỉ dùng nháy kép ("), không dùng nháy đơn.', en: 'JSON uses double quotes ("), not single quotes.' },
  comment: { vi: 'JSON không hỗ trợ chú thích.', en: 'JSON does not support comments.' },
  controlChar: { vi: 'Chuỗi chứa xuống dòng/tab chưa escape.', en: 'A string contains an unescaped newline or tab.' },
  badEscape: { vi: 'Chuỗi escape không hợp lệ.', en: 'Invalid escape sequence.' },
  badNumber: { vi: 'Số không hợp lệ.', en: 'Invalid number.' },
  extraData: { vi: 'Có nội dung thừa sau khi JSON đã kết thúc.', en: 'Extra content after the end of the JSON.' },
  tooDeep: { vi: 'JSON lồng nhau quá sâu.', en: 'JSON is nested too deeply.' },
};

export function jsonErrorText(line: number, col: number, detail: string, locale: Locale): string {
  const where =
    line > 0
      ? locale === 'vi'
        ? `JSON không hợp lệ ở dòng ${line}, cột ${col}.`
        : `Invalid JSON at line ${line}, column ${col}.`
      : locale === 'vi'
        ? 'JSON không hợp lệ.'
        : 'Invalid JSON.';
  const m = MSG[detail];
  return m ? `${where} ${m[locale]}` : where;
}
