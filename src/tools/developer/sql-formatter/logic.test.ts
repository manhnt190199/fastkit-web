import { describe, expect, it } from 'vitest';
import { formatSql, minifySql, SqlFormatError } from './logic';

describe('sql-formatter', () => {
  it('làm đẹp, chữ hoa từ khoá', () => {
    expect(formatSql('select a,b from t where x=1 and y in (1,2)', { dialect: 'mysql', keywordCase: 'upper', indent: '2' })).toBe(
      ['SELECT', '  a,', '  b', 'FROM', '  t', 'WHERE', '  x = 1', '  AND y IN (1, 2)'].join('\n'),
    );
  });
  it('thụt lề 4 và tab, chữ thường', () => {
    const r = formatSql('SELECT a FROM t', { dialect: 'postgresql', keywordCase: 'lower', indent: '4' });
    expect(r).toBe('select\n    a\nfrom\n    t');
    expect(formatSql('SELECT a FROM t', { dialect: 'sql', keywordCase: 'preserve', indent: 'tab' })).toBe('SELECT\n\ta\nFROM\n\tt');
  });
  it('giữ nguyên chuỗi tiếng Việt', () => {
    expect(formatSql("select * from kh where ten = 'Nguyễn  Văn A'", { dialect: 'sql', keywordCase: 'upper', indent: '2' })).toContain(
      "'Nguyễn  Văn A'",
    );
  });
  it('báo lỗi kèm dòng/cột', () => {
    try {
      formatSql('select (a from t', { dialect: 'sql', keywordCase: 'upper', indent: '2' });
      throw new Error('không báo lỗi');
    } catch (e) {
      expect(e).toBeInstanceOf(SqlFormatError);
      expect((e as SqlFormatError).line).toBe(1);
      expect((e as SqlFormatError).message).not.toContain('\n');
    }
  });
  it('rút gọn: bỏ chú thích, gộp khoảng trắng, giữ chuỗi', () => {
    const src = `-- lấy khách hàng
SELECT  id ,
        ten   -- tên
FROM khach_hang /* bảng chính */
WHERE ten = 'a  --  b' AND ghi_chu = "x  y"
  AND id IN ( 1 , 2 ) ;`;
    expect(minifySql(src)).toBe(`SELECT id,ten FROM khach_hang WHERE ten = 'a  --  b' AND ghi_chu = "x  y" AND id IN (1,2);`);
    expect(minifySql("SELECT 'it''s'   FROM t")).toBe("SELECT 'it''s' FROM t");
    expect(minifySql('SELECT /*+ INDEX(t) */ a  FROM t')).toBe('SELECT /*+ INDEX(t) */ a FROM t');
    expect(minifySql('SELECT [Ho  Ten] FROM t', 'transactsql')).toBe('SELECT [Ho  Ten] FROM t');
    expect(minifySql("SELECT 'a\\'  b' # c\nFROM t", 'mysql')).toBe("SELECT 'a\\'  b' FROM t");
    expect(minifySql('SELECT $$a   b$$', 'postgresql')).toBe('SELECT $$a   b$$');
    expect(minifySql('SELECT COUNT( * ) FROM t')).toBe('SELECT COUNT(*) FROM t');
  });
});
