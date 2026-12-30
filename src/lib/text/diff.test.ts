import { describe, expect, it } from 'vitest';
import {
  diffIds,
  diffTexts,
  diffWords,
  myers,
  toUnifiedText,
  DiffTooLargeError,
  MAX_DIFF_LINES,
} from './diff';

/** Áp chuỗi thao tác lên a để kiểm tra tính đúng: phải ra đúng b. */
function apply(a: number[], b: number[], ops: number[]): number[] {
  const out: number[] = [];
  let i = 0;
  let j = 0;
  for (const op of ops) {
    if (op === 0) {
      expect(a[i]).toBe(b[j]);
      out.push(a[i]!);
      i++;
      j++;
    } else if (op === 1) i++;
    else out.push(b[j++]!);
  }
  expect(i).toBe(a.length);
  return out;
}

describe('myers', () => {
  it('tìm số khác biệt tối thiểu', () => {
    const a = [...'ABCABBA'].map((c) => c.charCodeAt(0));
    const b = [...'CBABAC'].map((c) => c.charCodeAt(0));
    const ops = myers(a, b, 100)!;
    expect(apply(a, b, ops)).toEqual(b);
    expect(ops.filter((o) => o !== 0).length).toBe(5);
  });
  it('trả null khi vượt ngưỡng', () => {
    expect(myers([1, 2, 3], [4, 5, 6], 2)).toBeNull();
  });
  it('dự phòng bằng neo vẫn cho kết quả đúng', () => {
    // Nhiều khác biệt nhưng có các phần tử duy nhất chung làm neo.
    const a = new Int32Array(3000);
    const b = new Int32Array(3000);
    for (let i = 0; i < 3000; i++) {
      a[i] = i % 3 === 0 ? i : 100000 + i;
      b[i] = i % 3 === 0 ? i : 200000 + i;
    }
    const { ops, coarse } = diffIds(a, b, 50);
    expect(coarse).toBe(true);
    expect(apply([...a], [...b], ops)).toEqual([...b]);
    expect(ops.filter((o) => o === 0).length).toBe(1000);
  });
  it('ngẫu nhiên: luôn tái tạo đúng b', () => {
    for (let t = 0; t < 50; t++) {
      const a = Array.from({ length: (t * 7) % 40 }, (_, i) => (i * 31 + t) % 5);
      const b = Array.from({ length: (t * 11) % 37 }, (_, i) => (i * 17 + t * 3) % 5);
      const { ops } = diffIds(Int32Array.from(a), Int32Array.from(b), 3);
      expect(apply(a, b, ops)).toEqual(b);
    }
  });
});

describe('diffTexts', () => {
  it('thêm, xoá, sửa và thống kê', () => {
    const a = 'một\nhai\nba\nbốn';
    const b = 'một\nhai sửa\nba\nnăm\nsáu';
    const r = diffTexts(a, b);
    expect(r.rows.map((x) => x.kind)).toEqual(['equal', 'mod', 'equal', 'mod', 'add']);
    expect(r.stats).toEqual({ added: 1, removed: 0, modified: 2, unchanged: 2 });
    const mod = r.rows[1]!;
    expect(mod.b!.segs).toEqual([
      { t: 'hai', c: false },
      { t: ' sửa', c: true },
    ]);
    expect(toUnifiedText(r.rows).split('\n')[1]).toBe('- hai');
  });
  it('bỏ qua hoa thường / khoảng trắng', () => {
    expect(diffTexts('Xin  Chào', 'xin chào').identical).toBe(false);
    expect(diffTexts('Xin  Chào', 'xin chào', { ignoreCase: true, ignoreWhitespace: true }).identical).toBe(
      true,
    );
  });
  it('văn bản rỗng', () => {
    expect(diffTexts('', '').identical).toBe(true);
    expect(diffTexts('', 'a\nb').stats.added).toBe(2);
    expect(diffTexts('a', '').stats.removed).toBe(1);
  });
  it('báo lỗi khi quá số dòng', () => {
    const big = 'x\n'.repeat(MAX_DIFF_LINES + 1);
    expect(() => diffTexts(big, 'y')).toThrow(DiffTooLargeError);
  });
  it('văn bản lớn khác nhau nhiều vẫn chạy nhanh', () => {
    const a = Array.from({ length: 15000 }, (_, i) => `dòng ${i} ${i % 7}`).join('\n');
    const b = Array.from({ length: 15000 }, (_, i) => (i % 2 ? `khác ${i}` : `dòng ${i} ${i % 7}`)).join(
      '\n',
    );
    const t0 = Date.now();
    const r = diffTexts(a, b);
    expect(Date.now() - t0).toBeLessThan(5000);
    expect(r.stats.unchanged).toBe(7500);
  });
  it('diff theo từ', () => {
    const w = diffWords('Hôm nay trời đẹp', 'Hôm qua trời đẹp')!;
    expect(w.a.filter((s) => s.c).map((s) => s.t)).toEqual(['nay']);
    expect(w.b.filter((s) => s.c).map((s) => s.t)).toEqual(['qua']);
  });
});
