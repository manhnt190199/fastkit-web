import { describe, expect, it } from 'vitest';
import { parseNum } from '@/lib/calc-kit/number';
import { computeGpa, convertScore, DEFAULT_SCALE, parseScoreList, rank10, rank4, weightedSubjectAverage } from './logic';

describe('quy đổi điểm', () => {
  it('bảng mặc định', () => {
    const c = (x: number) => convertScore(x, DEFAULT_SCALE)!;
    expect(c(10)).toMatchObject({ letter: 'A', point: 4 });
    expect(c(8.5)).toMatchObject({ letter: 'A' });
    expect(c(8.45)).toMatchObject({ letter: 'A' }); // làm tròn 8,5
    expect(c(8.44)).toMatchObject({ letter: 'B+', point: 3.5 });
    expect(c(7)).toMatchObject({ letter: 'B', point: 3 });
    expect(c(6.9)).toMatchObject({ letter: 'C+', point: 2.5 });
    expect(c(5.5)).toMatchObject({ letter: 'C', point: 2 });
    expect(c(5.4)).toMatchObject({ letter: 'D+', point: 1.5 });
    expect(c(4)).toMatchObject({ letter: 'D', point: 1 });
    expect(c(3.9)).toMatchObject({ letter: 'F', point: 0 });
    expect(c(0)).toMatchObject({ letter: 'F' });
  });
  it('bảng do người dùng sửa, không theo thứ tự', () => {
    const scale = [
      { letter: 'Đạt', min: 5, point: 2 },
      { letter: 'Giỏi', min: 8, point: 4 },
    ];
    expect(convertScore(9, scale)?.letter).toBe('Giỏi');
    expect(convertScore(6, scale)?.letter).toBe('Đạt');
    expect(convertScore(4, scale)).toBeNull();
  });
});

describe('GPA tín chỉ', () => {
  it('ví dụ tính tay', () => {
    const r = computeGpa(
      [
        { name: 'Toán', credits: 3, score: 8.5 },
        { name: 'Lý', credits: 2, score: 7.2 },
        { name: 'Hoá', credits: 4, score: 6 },
        { name: 'Thể dục', credits: 1, score: 9.25 },
      ],
      DEFAULT_SCALE,
    )!;
    expect(r.credits).toBe(10);
    expect(r.avg10).toBe(7.32);
    expect(r.gpa4).toBe(3);
    expect(r.direct).toMatchObject({ letter: 'B', point: 3 });
    expect(r.perCourse.map((g) => g?.letter)).toEqual(['A', 'B', 'C', 'A']);
  });
  it('bỏ qua dòng thiếu/sai', () => {
    const r = computeGpa(
      [
        { name: 'A', credits: 3, score: 9 },
        { name: 'B', credits: null, score: 5 },
        { name: 'C', credits: 2, score: 11 },
        { name: 'D', credits: 0, score: 7 },
      ],
      DEFAULT_SCALE,
    )!;
    expect(r.counted).toBe(1);
    expect(r.avg10).toBe(9);
    expect(r.gpa4).toBe(4);
    expect(computeGpa([], DEFAULT_SCALE)).toBeNull();
  });
  it('xếp loại', () => {
    expect(rank4(3.6)).toBe('excellent');
    expect(rank4(3.59)).toBe('veryGood');
    expect(rank4(3.2)).toBe('veryGood');
    expect(rank4(3.19)).toBe('good');
    expect(rank4(2.5)).toBe('good');
    expect(rank4(2.49)).toBe('average');
    expect(rank4(1.99)).toBe('weak');
    expect(rank4(0.5)).toBe('poor');
    expect(rank10(9)).toBe('excellent');
    expect(rank10(8.99)).toBe('veryGood');
    expect(rank10(7.32)).toBe('good');
    expect(rank10(5)).toBe('average');
    expect(rank10(4.5)).toBe('weak');
    expect(rank10(3.9)).toBe('poor');
  });
});

describe('ĐTB môn THPT (hệ số)', () => {
  it('ví dụ tính tay', () => {
    expect(
      weightedSubjectAverage([
        { weight: 1, scores: [8, 7.5] },
        { weight: 2, scores: [7] },
        { weight: 3, scores: [9] },
      ]),
    ).toBe(8.1);
    expect(weightedSubjectAverage([{ weight: 1, scores: [] }])).toBeNull();
  });
  it('tách danh sách điểm', () => {
    const p = (s: string) => parseNum(s, 'vi');
    expect(parseScoreList('8 7,5;9\n10', p)).toEqual({ scores: [8, 7.5, 9, 10], invalid: [] });
    expect(parseScoreList('8 abc 12', p)).toEqual({ scores: [8], invalid: ['abc', '12'] });
  });
});
