import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { concatChunks, zipSink } from '@/lib/archive/pack';
import { savedPercent, suggestName, zipFileName } from './logic';

describe('create-zip logic', () => {
  it('suggests a name from a single root folder or single file', () => {
    expect(suggestName(['Ảnh/a.jpg', 'Ảnh/b/c.jpg'], 'nen-file')).toBe('Ảnh');
    expect(suggestName(['bao-cao.docx'], 'nen-file')).toBe('bao-cao');
    expect(suggestName(['a.txt', 'b.txt'], 'nen-file')).toBe('nen-file');
  });
  it('always produces a clean .zip file name', () => {
    expect(zipFileName('du an.zip', 'x')).toBe('du an.zip');
    expect(zipFileName('../../evil', 'x')).toBe('evil.zip');
    expect(zipFileName('   ', 'fastkit')).toBe('fastkit.zip');
  });
  it('computes savings honestly (negative when bigger)', () => {
    expect(savedPercent(1000, 250)).toBe(75);
    expect(savedPercent(100, 110)).toBe(-10);
    expect(savedPercent(0, 10)).toBe(0);
  });
  it('zips with sanitized, de-duplicated paths and UTF-8 names', () => {
    const sink = zipSink(6);
    sink.add('../../etc/passwd', new TextEncoder().encode('x'));
    sink.add('Thư mục/ảnh.txt', new TextEncoder().encode('a'));
    sink.add('thư mục/ẢNH.txt', new TextEncoder().encode('b'));
    sink.add('C:\\Windows\\con.txt', new TextEncoder().encode('c'));
    const files = unzipSync(concatChunks(sink.finish()));
    expect(Object.keys(files).sort()).toEqual(
      ['Thư mục/ảnh.txt', 'Windows/_con.txt', 'etc/passwd', 'thư mục/ẢNH (2).txt'].sort(),
    );
    expect(strFromU8(files['etc/passwd']!)).toBe('x');
  });
});
