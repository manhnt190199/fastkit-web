import { describe, expect, it } from 'vitest';
import { jsonToYaml, YamlJsonError, yamlToJson } from './logic';

const err = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof YamlJsonError) return { kind: e.kind, code: e.code, line: e.line, col: e.col };
    throw e;
  }
  return null;
};

describe('YAML → JSON', () => {
  it('chuyển đổi cơ bản, tiếng Việt, kiểu dữ liệu', () => {
    const y = 'ten: Cửa hàng Hoa Mai\nmo_cua: true\nso_nhan_vien: 12\nchi_nhanh:\n  - Hà Nội\n  - Đà Nẵng\nghi_chu: null\n';
    expect(JSON.parse(yamlToJson(y, 2).json)).toEqual({
      ten: 'Cửa hàng Hoa Mai',
      mo_cua: true,
      so_nhan_vien: 12,
      chi_nhanh: ['Hà Nội', 'Đà Nẵng'],
      ghi_chu: null,
    });
    expect(yamlToJson('a: 1', 2).json).toBe('{\n  "a": 1\n}');
    expect(yamlToJson('a: 1', 0).json).toBe('{"a":1}');
  });
  it('nhiều tài liệu → mảng; anchor/alias và merge', () => {
    const r = yamlToJson('a: 1\n---\nb: 2\n', 0);
    expect(r.docs).toBe(2);
    expect(JSON.parse(r.json)).toEqual([{ a: 1 }, { b: 2 }]);
    const m = yamlToJson('base: &b\n  x: 1\nchild:\n  <<: *b\n  y: 2\n', 0);
    expect(JSON.parse(m.json)).toEqual({ base: { x: 1 }, child: { x: 1, y: 2 } });
    expect(yamlToJson('# chỉ có chú thích\n', 0).json).toBe('null');
  });
  it('báo lỗi kèm dòng/cột', () => {
    expect(err(() => yamlToJson('a:\n  b: 1\n c: 2\n', 2))).toMatchObject({ kind: 'yaml', code: 'BAD_INDENT', line: 3, col: 1 });
    expect(err(() => yamlToJson('a:\n\tb: 1\n', 2))).toMatchObject({ code: 'TAB_AS_INDENT', line: 2 });
    expect(err(() => yamlToJson('a: 1\na: 2\n', 2))).toMatchObject({ kind: 'yaml', code: 'DUPLICATE_KEY', line: 2 });
    expect(err(() => yamlToJson('a: "abc\n', 2))).toMatchObject({ kind: 'yaml', code: 'MISSING_CHAR' });
    expect(err(() => yamlToJson('   ', 2))).toMatchObject({ kind: 'empty' });
  });
  it('chống bom alias (billion laughs)', () => {
    const lines = ['a0: &a0 [x, x, x, x, x, x, x, x, x, x]'];
    for (let i = 1; i < 9; i++) {
      const p = `*a${i - 1}`;
      lines.push(`a${i}: &a${i} [${Array(10).fill(p).join(', ')}]`);
    }
    expect(err(() => yamlToJson(lines.join('\n'), 0))).toMatchObject({ kind: 'yaml' });
  });
});

describe('JSON → YAML', () => {
  it('chuyển đổi và khứ hồi', () => {
    const data = { ten: 'FastKit', so: [1, 2], long: { a: 'dòng 1\ndòng 2', b: 'yes', c: '0912' } };
    const y = jsonToYaml(JSON.stringify(data), 2);
    expect(y).toContain('ten: FastKit');
    expect(JSON.parse(yamlToJson(y, 0).json)).toEqual(data);
  });
  it('báo lỗi JSON có dòng/cột', () => {
    expect(err(() => jsonToYaml('{\n  "a": 1,\n}', 2))).toMatchObject({ kind: 'json', code: 'trailingComma', line: 3 });
  });
});
