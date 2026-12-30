import { describe, expect, it } from 'vitest';
import { dedupeLines } from './dedupe';

describe('dedupeLines', () => {
  const text = 'Táo\ncam\ntáo\n  cam  \n\nchuối\nCam\n';
  it('giữ lần xuất hiện đầu, mặc định phân biệt hoa thường', () => {
    const r = dedupeLines(text);
    expect(r.lines).toEqual(['Táo', 'cam', 'táo', '  cam  ', '', 'chuối', 'Cam']);
    expect(r.before).toBe(8);
    expect(r.removed).toBe(1);
  });
  it('không phân biệt hoa thường + trim + bỏ dòng trống', () => {
    const r = dedupeLines(text, { ignoreCase: true, trim: true, removeEmpty: true });
    expect(r.lines).toEqual(['Táo', 'cam', 'chuối']);
    expect(r.after).toBe(3);
    expect(r.removed).toBe(5);
    expect(r.duplicateGroups).toBe(2);
  });
  it('sắp xếp A→Z, Z→A theo tiếng Việt, theo độ dài', () => {
    const t = 'đào\nanh\nbơ\nấu\nchuối';
    expect(dedupeLines(t, { sort: 'asc' }).lines).toEqual(['anh', 'ấu', 'bơ', 'chuối', 'đào']);
    expect(dedupeLines(t, { sort: 'desc' }).lines).toEqual(['đào', 'chuối', 'bơ', 'ấu', 'anh']);
    expect(dedupeLines(t, { sort: 'length' }).lines).toEqual(['ấu', 'bơ', 'anh', 'đào', 'chuối']);
    expect(dedupeLines('x10\nx9\nx1', { sort: 'asc' }).lines).toEqual(['x1', 'x9', 'x10']);
  });
  it('chỉ giữ dòng trùng', () => {
    expect(dedupeLines('a\nb\na\nc\nb\na', { onlyDuplicates: true }).lines).toEqual(['a', 'b']);
  });
  it('văn bản rỗng', () => {
    expect(dedupeLines('')).toMatchObject({ before: 0, after: 0, removed: 0 });
  });
});
