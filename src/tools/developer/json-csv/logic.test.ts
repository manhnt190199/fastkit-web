import { describe, expect, it } from 'vitest';
import {
  ConvertError,
  csvToJson,
  detectDelimiter,
  flattenObject,
  inferValue,
  jsonToCsv,
  parseCsv,
  quoteCell,
  unflatten,
} from './logic';

const err = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof ConvertError) return { code: e.code, line: e.line, col: e.col };
    throw e;
  }
  return null;
};

describe('JSON → CSV', () => {
  it('trích dẫn RFC 4180', () => {
    expect(quoteCell('abc', ',')).toBe('abc');
    expect(quoteCell('a,b', ',')).toBe('"a,b"');
    expect(quoteCell('a,b', ';')).toBe('a,b');
    expect(quoteCell('Anh nói "chào"', ',')).toBe('"Anh nói ""chào"""');
    expect(quoteCell('dòng 1\ndòng 2', ',')).toBe('"dòng 1\ndòng 2"');
    expect(quoteCell(' cách', ',')).toBe('" cách"');
  });
  it('làm phẳng khoá lồng nhau, hợp cột theo thứ tự xuất hiện', () => {
    const src = JSON.stringify([
      { id: 1, ten: 'Lan', diaChi: { tinh: 'Hà Nội', quan: 'Ba Đình' }, tags: ['a', 'b'] },
      { id: 2, ten: 'Minh, Jr.', email: 'minh@example.com', ghiChu: null },
    ]);
    const r = jsonToCsv(src, { delimiter: ',', flatten: true });
    expect(r.columns).toEqual(['id', 'ten', 'diaChi.tinh', 'diaChi.quan', 'tags', 'email', 'ghiChu']);
    expect(r.csv.split('\r\n')).toEqual([
      'id,ten,diaChi.tinh,diaChi.quan,tags,email,ghiChu',
      '1,Lan,Hà Nội,Ba Đình,"[""a"",""b""]",,',
      '2,"Minh, Jr.",,,,minh@example.com,',
    ]);
    expect(jsonToCsv(src, { delimiter: ';', flatten: false, crlf: false }).csv.split('\n')[1]).toBe(
      '1;Lan;"{""tinh"":""Hà Nội"",""quan"":""Ba Đình""}";"[""a"",""b""]";;',
    );
  });
  it('đối tượng đơn, mảng các mảng, giá trị nguyên thuỷ', () => {
    expect(jsonToCsv('{"a":1}', { delimiter: ',', flatten: true }).csv).toBe('a\r\n1');
    expect(jsonToCsv('[["x","y"],[1,"b\\"c"]]', { delimiter: '\t', flatten: true }).csv).toBe('x\ty\r\n1\t"b""c"');
    expect(jsonToCsv('[1,"a"]', { delimiter: ',', flatten: true }).csv).toBe('value\r\n1\r\na');
  });
  it('báo lỗi JSON có dòng/cột', () => {
    expect(err(() => jsonToCsv('[\n  {"a": 1,}\n]', { delimiter: ',', flatten: true }))).toMatchObject({
      code: 'json',
      line: 2,
    });
    expect(err(() => jsonToCsv('42', { delimiter: ',', flatten: true }))).toMatchObject({ code: 'notArray' });
    expect(err(() => jsonToCsv('  ', { delimiter: ',', flatten: true }))).toMatchObject({ code: 'empty' });
  });
  it('flattenObject giữ đối tượng rỗng', () => {
    expect(flattenObject({ a: { b: { c: 1 } }, d: {} })).toEqual({ 'a.b.c': 1, d: {} });
  });
});

describe('CSV → JSON', () => {
  it('phân tích ô có nháy, xuống dòng, CRLF, BOM', () => {
    const csv = '\uFEFFten,ghi chu\r\n"Lan","nói ""xin chào""\r\ndòng 2"\r\nMinh,\r\n';
    expect(parseCsv(csv, ',')).toEqual([
      ['ten', 'ghi chu'],
      ['Lan', 'nói "xin chào"\r\ndòng 2'],
      ['Minh', ''],
    ]);
  });
  it('tự nhận dấu phân cách', () => {
    expect(detectDelimiter('a;b;c\n1;2;3')).toBe(';');
    expect(detectDelimiter('a\tb\n')).toBe('\t');
    expect(detectDelimiter('"x;y",b,c')).toBe(',');
  });
  it('đoán kiểu nhưng giữ số 0 ở đầu (số điện thoại)', () => {
    expect(inferValue('42')).toBe(42);
    expect(inferValue('-3.5')).toBe(-3.5);
    expect(inferValue('0912345678')).toBe('0912345678');
    expect(inferValue('true')).toBe(true);
    expect(inferValue('12345678901234567890')).toBe('12345678901234567890');
  });
  it('ghép khoá chấm thành đối tượng lồng nhau', () => {
    expect(unflatten({ 'a.b': 1, 'a.c': 2, d: 3 })).toEqual({ a: { b: 1, c: 2 }, d: 3 });
    expect(unflatten({ a: 1, 'a.b': 2 })).toEqual({ a: 1, 'a.b': 2 });
    expect(unflatten({ '__proto__.x': 1 })).toEqual({ '__proto__.x': 1 });
  });
  it('khứ hồi JSON → CSV → JSON', () => {
    const data = [
      { id: 1, ten: 'Lan "Bé"', diaChi: { tinh: 'Huế' }, sdt: '0912345678' },
      { id: 2, ten: 'a,b\nc', diaChi: { tinh: 'Cần Thơ' }, sdt: '0987654321' },
    ];
    for (const d of [',', ';', '\t'] as const) {
      const csv = jsonToCsv(JSON.stringify(data), { delimiter: d, flatten: true }).csv;
      const back = csvToJson(csv, { delimiter: 'auto', header: true, inferTypes: true, unflatten: true, indent: 0 });
      expect(JSON.parse(back.json)).toEqual(data);
      expect(back.delimiter).toBe(d);
    }
  });
  it('tiêu đề trùng, hàng lệch số cột, không có tiêu đề', () => {
    const r = csvToJson('a,a,b\n1,2\n3,4,5,6', { delimiter: ',', header: true, inferTypes: false, unflatten: false, indent: 0 });
    expect(JSON.parse(r.json)).toEqual([
      { a: '1', a_2: '2', b: null },
      { a: '3', a_2: '4', b: '5', cot_4: '6' },
    ]);
    expect(r.ragged).toBe(2);
    const n = csvToJson('1,2\n3,4', { delimiter: ',', header: false, inferTypes: true, unflatten: false, indent: 0 });
    expect(JSON.parse(n.json)).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });
  it('báo lỗi nháy kép', () => {
    expect(err(() => parseCsv('a,b\n"abc,d', ','))).toMatchObject({ code: 'unclosedQuote' });
    expect(err(() => parseCsv('a\n"x"y', ','))).toMatchObject({ code: 'badQuote', line: 2, col: 4 });
  });
});
