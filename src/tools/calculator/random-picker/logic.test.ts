import { describe, expect, it } from 'vitest';
import { groupsForSize, parseList, pick, randomNumbers, shuffle, splitGroups, type Rand } from './logic';

/** Bộ sinh số xác định cho test: luôn trả 0 (giữ nguyên thứ tự khi xáo kiểu "chọn phần tử đầu"). */
const zero: Rand = () => 0;
/** Lặp theo dãy cho trước. */
const seq = (xs: number[]): Rand => {
  let i = 0;
  return (max) => xs[i++ % xs.length]! % max;
};

describe('parseList', () => {
  it('mỗi dòng một mục, bỏ dòng trống', () => {
    expect(parseList('An\n\n Bình \nChi\n')).toEqual(['An', 'Bình', 'Chi']);
  });
  it('một dòng ngăn bởi dấu phẩy', () => expect(parseList('An, Bình; Chi')).toEqual(['An', 'Bình', 'Chi']));
  it('bỏ trùng không phân biệt hoa thường', () => {
    expect(parseList('An\nan\nBình', true)).toEqual(['An', 'Bình']);
    expect(parseList('An\nan', false)).toEqual(['An', 'an']);
  });
});

describe('shuffle / pick', () => {
  it('shuffle giữ nguyên các phần tử', () => {
    const a = Array.from({ length: 50 }, (_, i) => i);
    const b = shuffle(a);
    expect(b).toHaveLength(50);
    expect([...b].sort((x, y) => x - y)).toEqual(a);
  });
  it('shuffle xác định với rand cho trước', () => {
    // i=2: j=rand(3)=0 → [c,b,a]; i=1: j=rand(2)=0 → [b,c,a]
    expect(shuffle(['a', 'b', 'c'], zero)).toEqual(['b', 'c', 'a']);
  });
  it('pick không lặp', () => {
    for (let t = 0; t < 100; t++) {
      const r = pick(['a', 'b', 'c', 'd', 'e'], 3);
      expect(new Set(r).size).toBe(3);
    }
    expect(pick(['a', 'b'], 5)).toHaveLength(2);
    expect(pick([], 2)).toEqual([]);
  });
  it('pick có lặp', () => {
    expect(pick(['a', 'b'], 4, false, zero)).toEqual(['a', 'a', 'a', 'a']);
    expect(pick(['a', 'b', 'c'], 3, true, seq([2, 0, 0]))).toEqual(['c', 'b', 'a']);
  });
  it('phân bố gần đều (thống kê thô)', () => {
    const counts = [0, 0, 0, 0];
    for (let t = 0; t < 8000; t++) counts[pick([0, 1, 2, 3], 1)[0]!]!++;
    for (const c of counts) expect(c).toBeGreaterThan(1700);
  });
});

describe('randomNumbers', () => {
  it('trong khoảng, gồm 2 đầu', () => {
    const r = randomNumbers(1, 6, 500, false) as number[];
    expect(Math.min(...r)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...r)).toBeLessThanOrEqual(6);
    expect(new Set(r).size).toBe(6);
  });
  it('không trùng', () => {
    const r = randomNumbers(1, 10, 10, true) as number[];
    expect([...r].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const big = randomNumbers(1, 1_000_000, 100, true) as number[];
    expect(new Set(big).size).toBe(100);
  });
  it('lỗi', () => {
    expect(randomNumbers(5, 1, 1, false)).toBe('range');
    expect(randomNumbers(1, 3, 4, true)).toBe('tooMany');
    expect(randomNumbers(1, 3, 0, false)).toBe('count');
    expect(randomNumbers(1.5, 3, 1, false)).toBe('range');
  });
});

describe('chia nhóm', () => {
  it('sĩ số chênh tối đa 1, đủ người', () => {
    const list = Array.from({ length: 10 }, (_, i) => i);
    const g = splitGroups(list, 3);
    expect(g.map((x) => x.length).sort()).toEqual([3, 3, 4]);
    expect(g.flat().sort((a, b) => a - b)).toEqual(list);
  });
  it('số nhóm không vượt số người', () => expect(splitGroups(['a', 'b'], 5)).toHaveLength(2));
  it('theo sĩ số', () => {
    expect(groupsForSize(10, 4)).toBe(3);
    expect(groupsForSize(8, 4)).toBe(2);
  });
});
