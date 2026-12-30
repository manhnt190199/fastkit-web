import { describe, expect, it } from 'vitest';
import { gzipSync, strFromU8, strToU8 } from 'fflate';
import { baseName, safePath, safeSegments, UniquePaths } from './paths';
import { createTar, paxRecord, splitUstarPath, tarFileHeader } from './ustar';
import { ArchiveLimitError, crc32, GzipCorruptError, gunzipHead, gunzipLimited, looksLikeTar, parseGzipHeader } from './gzip';
import { buildTree, singleRoot, stripArchiveExt } from './names';
import { concatChunks, tgzSink, zipMtime } from './pack';
import { isAlreadyCompressed } from './compressed-ext';

/** Đọc lại TAR (tối giản, chỉ để kiểm tra): trả về [đường dẫn, nội dung]. */
function readTar(t: Uint8Array): [string, string][] {
  const out: [string, string][] = [];
  const dec = new TextDecoder();
  const str = (o: number, n: number) => dec.decode(t.subarray(o, o + n)).replace(/\0.*$/s, '');
  let pax: string | null = null;
  for (let p = 0; p + 512 <= t.length; ) {
    if (t.subarray(p, p + 512).every((b) => b === 0)) break;
    let sum = 0;
    for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : t[p + i]!;
    expect(parseInt(str(p + 148, 8), 8)).toBe(sum);
    const size = parseInt(str(p + 124, 12), 8);
    const type = str(p + 156, 1);
    const data = t.subarray(p + 512, p + 512 + size);
    if (type === 'x') pax = /\d+ path=(.*)\n/.exec(dec.decode(data))![1]!;
    else {
      const prefix = str(p + 345, 155);
      const name = pax ?? (prefix ? `${prefix}/${str(p, 100)}` : str(p, 100));
      out.push([name, dec.decode(data)]);
      pax = null;
    }
    p += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}

describe('safe archive paths', () => {
  it('strips traversal, absolute paths and drive letters', () => {
    expect(safeSegments('../../a/./b\\c')).toEqual(['a', 'b', 'c']);
    expect(safePath('/etc/passwd')).toBe('etc/passwd');
    expect(safePath('C:\\Windows\\System32\\x.dll')).toBe('Windows/System32/x.dll');
    expect(safePath('..')).toBe('file');
    expect(safePath('a/\u202Egnp.exe')).toBe('a/_gnp.exe');
    expect(safePath('dir/NUL.txt')).toBe('dir/_NUL.txt');
    expect(baseName('x/y/z.txt')).toBe('z.txt');
  });
  it('keeps hidden files but trims trailing dots/spaces', () => {
    expect(safePath('.gitignore')).toBe('.gitignore');
    expect(safePath('ten file. ')).toBe('ten file');
  });
  it('de-duplicates case-insensitively and avoids file/folder clashes', () => {
    const u = new UniquePaths();
    expect(u.take('a.txt')).toBe('a.txt');
    expect(u.take('A.TXT')).toBe('A (2).TXT');
    expect(u.take('docs')).toBe('docs');
    expect(u.take('docs/x.txt')).toBe('docs (2)/x.txt');
    expect(u.take('docs/x.txt')).toBe('docs (2)/x (2).txt');
  });
});

describe('ustar writer', () => {
  it('writes valid headers incl. prefix split, PAX for Unicode and long names', () => {
    const long = `${'a'.repeat(120)}/${'b'.repeat(90)}.txt`;
    const vi = 'Tài liệu/Báo cáo tháng 12.txt';
    const huge = `${'x'.repeat(300)}.txt`;
    const tar = createTar([
      { path: 'hello.txt', data: strToU8('hi') },
      { path: long, data: strToU8('long') },
      { path: vi, data: strToU8('việt') },
      { path: huge, data: new Uint8Array(0) },
    ]);
    expect(tar.length % 512).toBe(0);
    expect(readTar(tar)).toEqual([
      ['hello.txt', 'hi'],
      [long, 'long'],
      [vi, 'việt'],
      [huge, ''],
    ]);
  });
  it('splits paths per ustar rules and builds self-measuring PAX records', () => {
    expect(splitUstarPath('short')).toEqual(['', 'short']);
    expect(splitUstarPath('x'.repeat(200))).toBeNull();
    for (const v of ['a', 'é'.repeat(5), 'z'.repeat(95)]) {
      const r = new TextDecoder().decode(paxRecord('path', v));
      expect(Number(r.split(' ')[0])).toBe(new TextEncoder().encode(r).length);
    }
    expect(tarFileHeader('a', 1).length).toBe(512);
  });
  it('tgz sink output is a gzip of a valid tar with sanitized names', async () => {
    const s = tgzSink(6);
    s.add('../x.txt', strToU8('1'));
    s.add('x.txt', strToU8('2'));
    const tgz = concatChunks(s.finish());
    const tar = await gunzipLimited(new Blob([tgz as BlobPart]), 1 << 20);
    expect(readTar(tar)).toEqual([
      ['x.txt', '1'],
      ['x (2).txt', '2'],
    ]);
  });
});

describe('gzip helpers', () => {
  it('reads the original file name from the header', () => {
    // gzip có cờ FNAME: 1f 8b 08 08 + mtime + xfl + os + "bao-cao.txt\0" + dữ liệu deflate
    const body = gzipSync(strToU8('abc'));
    const name = strToU8('bao-cao.txt\0');
    const withName = new Uint8Array(body.length + name.length);
    withName.set(body.subarray(0, 10));
    withName[3] = 8;
    withName.set(name, 10);
    withName.set(body.subarray(10), 10 + name.length);
    expect(parseGzipHeader(withName)?.name).toBe('bao-cao.txt');
    expect(parseGzipHeader(strToU8('nope'))).toBeNull();
  });
  it('stops at the output limit (gzip bomb) and peeks only the head', async () => {
    const bomb = gzipSync(new Uint8Array(5_000_000));
    await expect(gunzipLimited(new Blob([bomb as BlobPart]), 1_000_000)).rejects.toBeInstanceOf(ArchiveLimitError);
    const head = await gunzipHead(new Blob([bomb as BlobPart]), 512);
    expect(head.length).toBe(512);
  });
  it('verifies CRC32/ISIZE of every member: corrupted or cut data is an error, multi-member is fine', async () => {
    const src = new Uint8Array(100_000).map((_, i) => i & 0xff);
    const gz = gzipSync(src, { level: 0 });
    const bad = gz.slice();
    bad[5000] = bad[5000]! ^ 0xff; // một byte dữ liệu trong khối "stored"
    await expect(gunzipLimited(new Blob([bad as BlobPart]), 1e9)).rejects.toBeInstanceOf(GzipCorruptError);
    const noTrailer = gz.subarray(0, gz.length - 8);
    await expect(gunzipLimited(new Blob([noTrailer as BlobPart]), 1e9)).rejects.toBeInstanceOf(GzipCorruptError);
    const badSecond = concatChunks([gzipSync(strToU8('hello ')), gzipSync(strToU8('world'))]);
    expect(strFromU8(await gunzipLimited(new Blob([badSecond as BlobPart]), 1e9))).toBe('hello world');
    badSecond[badSecond.length - 5] = badSecond[badSecond.length - 5]! ^ 1; // ISIZE của thành viên thứ hai
    await expect(gunzipLimited(new Blob([badSecond as BlobPart]), 1e9)).rejects.toBeInstanceOf(GzipCorruptError);
    expect(crc32(strToU8('123456789'))).toBe(0xcbf43926);
    expect(await gunzipLimited(new Blob([gz as BlobPart]), 1e9)).toEqual(src);
  });
  it('recognises TAR data', async () => {
    const tar = createTar([{ path: 'a', data: strToU8('x') }]);
    expect(looksLikeTar(tar)).toBe(true);
    expect(looksLikeTar(new Uint8Array(512).fill(65))).toBe(false);
    expect(looksLikeTar(await gunzipHead(new Blob([gzipSync(tar) as BlobPart]), 512))).toBe(true);
  });
});

describe('names / tree / misc', () => {
  it('strips double archive extensions', () => {
    expect(stripArchiveExt('a.tar.gz')).toBe('a');
    expect(stripArchiveExt('b.TGZ')).toBe('b');
    expect(stripArchiveExt('c.7z')).toBe('c');
    expect(stripArchiveExt('d.txt')).toBe('d.txt');
  });
  it('builds a folder tree with Map (no prototype pollution)', () => {
    const t = buildTree([
      { index: 0, path: 'root/__proto__/x.txt', size: 3, encrypted: false },
      { index: 1, path: 'root/a.txt', size: 5, encrypted: false },
      { index: 2, path: 'root/constructor/y.txt', size: -1, encrypted: false },
    ]);
    const r = singleRoot(t);
    expect(r.name).toBe('root');
    expect(r.count).toBe(3);
    expect(r.size).toBe(8);
    expect(r.dirs.map((d) => d.name)).toEqual(['__proto__', 'constructor']);
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });
  it('clamps ZIP timestamps and detects pre-compressed files', () => {
    expect(new Date(zipMtime(Date.UTC(2020, 0, 2))).getUTCFullYear()).toBe(2020);
    expect(new Date(zipMtime(0)).getFullYear()).toBeGreaterThanOrEqual(2026);
    expect(isAlreadyCompressed('a.JPG')).toBe(true);
    expect(isAlreadyCompressed('a.txt')).toBe(false);
  });
});
