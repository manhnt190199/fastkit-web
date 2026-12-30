import { describe, expect, it } from 'vitest';
import { excerpt, formatJson, parseJson, printJson } from './logic';

const pretty = (s: string, indent: '2' | '4' | 'tab' | null = '2', sortKeys = false) => {
  const r = formatJson(s, { indent, sortKeys });
  if (!r.ok) throw new Error(r.code);
  return r.output;
};

describe('json formatter', () => {
  it('làm đẹp giống JSON.stringify', () => {
    const src = '{"a":1,"b":[true,false,null,{"c":"xin chào"}],"d":{},"e":[]}';
    expect(pretty(src)).toBe(JSON.stringify(JSON.parse(src), null, 2));
    expect(pretty(src, '4')).toBe(JSON.stringify(JSON.parse(src), null, 4));
    expect(pretty(src, 'tab')).toBe(JSON.stringify(JSON.parse(src), null, '\t'));
    expect(pretty(pretty(src), null)).toBe(src);
  });
  it('giữ nguyên số lớn và chuỗi escape', () => {
    const src = '{"id":12345678901234567890,"x":1.50e+10,"s":"\\u00e9\\n"}';
    expect(pretty(src, null)).toBe(src);
  });
  it('sắp xếp khoá đệ quy', () => {
    expect(pretty('{"b":1,"a":{"d":1,"c":2}}', null, true)).toBe('{"a":{"c":2,"d":1},"b":1}');
  });
  it('báo lỗi đúng dòng/cột', () => {
    const r = formatJson('{\n  "a": 1,\n  "b": 2,\n}', { indent: '2' });
    expect(r).toMatchObject({ ok: false, code: 'trailingComma', line: 4, col: 1 });
    expect(formatJson('{"a" 1}', { indent: '2' })).toMatchObject({ code: 'expectedColon', line: 1, col: 6 });
    expect(formatJson("{'a':1}", { indent: '2' })).toMatchObject({ code: 'singleQuote', col: 2 });
    expect(formatJson('[1,2', { indent: '2' })).toMatchObject({ code: 'unexpectedEnd', col: 5 });
    expect(formatJson('{"á": tru}', { indent: '2' })).toMatchObject({ code: 'unexpectedChar', col: 7 });
    expect(formatJson('[01]', { indent: '2' })).toMatchObject({ code: 'badNumber' });
    expect(formatJson('{} x', { indent: '2' })).toMatchObject({ code: 'extraData', col: 4 });
    expect(formatJson('// c\n{}', { indent: '2' })).toMatchObject({ code: 'comment' });
    expect(formatJson('"a\tb"', { indent: '2' })).toMatchObject({ code: 'controlChar' });
    expect(formatJson('"\\x"', { indent: '2' })).toMatchObject({ code: 'badEscape' });
    expect(formatJson('  ', { indent: '2' })).toMatchObject({ code: 'empty' });
    expect(formatJson('[1 2]', { indent: '2' })).toMatchObject({ code: 'expectedCommaOrBracket', col: 4 });
  });
  it('giới hạn độ sâu', () => {
    expect(formatJson('['.repeat(1000) + ']'.repeat(1000), { indent: null })).toMatchObject({
      code: 'tooDeep',
    });
  });
  it('khớp JSON.parse trên dữ liệu hợp lệ', () => {
    const v = { a: [1, -2.5, 'x"y', { z: null }], ké: true };
    const s = JSON.stringify(v);
    expect(JSON.parse(printJson(parseJson(s), { indent: '2' }))).toEqual(v);
  });
  it('đoạn trích quanh lỗi', () => {
    const e = excerpt('x'.repeat(100) + 'Y' + 'x'.repeat(100), 101, 10);
    expect(e.text[e.caret]).toBe('Y');
  });
});
