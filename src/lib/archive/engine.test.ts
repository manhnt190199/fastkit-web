import { beforeAll, describe, expect, it } from 'vitest';
import { gzipSync, strToU8, zipSync, strFromU8 } from 'fflate';
import { ArchiveError, LaArchive, type LaApi } from './engine';
import { createTar } from './ustar';
import { encryptedZip, loadLibarchiveForTest } from './test-helpers';

let api: LaApi;
beforeAll(async () => {
  api = await loadLibarchiveForTest();
}, 30_000);

const LIM = { maxTotalBytes: 1 << 20 };

function extractAll(a: LaArchive, password: string | null = null) {
  const out: Record<string, string> = {};
  a.extract(null, password, LIM, (e, d) => (out[e.path] = strFromU8(d)), 1000);
  return out;
}

describe('libarchive engine', () => {
  it('lists and extracts a ZIP, keeping hostile names as raw data', () => {
    const zip = zipSync({
      'a.txt': strToU8('hello'),
      'sub/b.txt': strToU8('world'),
      '../evil.txt': strToU8('x'),
      '__proto__/polluted': strToU8('p'),
    });
    const a = new LaArchive(api, zip);
    const l = a.list(100);
    expect(l.entries.map((e) => e.path)).toEqual(['a.txt', 'sub/b.txt', '../evil.txt', '__proto__/polluted']);
    expect(l.entries.every((e) => e.type === 'file')).toBe(true);
    expect(l.encrypted).toBe(false);
    expect(extractAll(a)['sub/b.txt']).toBe('world');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    a.dispose();
  });

  it('extracts only the wanted entries', () => {
    const zip = zipSync({ 'a.txt': strToU8('A'), 'b.txt': strToU8('B'), 'c.txt': strToU8('C') });
    const a = new LaArchive(api, zip);
    const got: string[] = [];
    a.extract(new Set([1]), null, LIM, (e, d) => got.push(`${e.path}=${strFromU8(d)}`), 1000);
    expect(got).toEqual(['b.txt=B']);
    a.dispose();
  });

  it('reads TAR and TAR.GZ written by our ustar writer (incl. Vietnamese + long names)', () => {
    const long = `${'thu-muc-rat-dai/'.repeat(10)}tệp tiếng Việt.txt`;
    const tar = createTar([
      { path: 'a.txt', data: strToU8('hello') },
      { path: long, data: strToU8('xin chào') },
    ]);
    for (const data of [tar, gzipSync(tar)]) {
      const a = new LaArchive(api, data);
      expect(a.list(10).entries.map((e) => e.path)).toEqual(['a.txt', long]);
      expect(extractAll(a)[long]).toBe('xin chào');
      a.dispose();
    }
  });

  it('enforces the total size limit before reading data (zip bomb)', () => {
    const zip = zipSync({ 'big.bin': new Uint8Array(200_000) });
    const a = new LaArchive(api, zip);
    expect(() => a.extract(null, null, { maxTotalBytes: 100_000 }, () => {}, 10)).toThrowError(ArchiveError);
    a.dispose();
  });

  it('caps the number of listed entries', () => {
    const files: Record<string, Uint8Array> = {};
    for (let i = 0; i < 30; i++) files[`f${i}.txt`] = strToU8(String(i));
    const a = new LaArchive(api, zipSync(files));
    const l = a.list(10);
    expect(l.entries.length).toBe(10);
    expect(l.truncated).toBe(true);
    a.dispose();
  });

  it('handles password-protected ZIP: missing, wrong and right password', () => {
    const z = encryptedZip('secret.txt', strToU8('top secret'), 'pass123');
    const a = new LaArchive(api, z);
    const l = a.list(10);
    expect(l.encrypted).toBe(true);
    expect(() => extractAll(a)).toThrowError(expect.objectContaining({ code: 'needPassword' }));
    expect(() => extractAll(a, 'nope')).toThrowError(expect.objectContaining({ code: 'badPassword' }));
    expect(extractAll(a, 'pass123')['secret.txt']).toBe('top secret');
    a.dispose();
  });

  it('rejects garbage and truncated archives with a clear error', () => {
    const junk = new Uint8Array(4000).map((_, i) => (i * 7919) & 0xff);
    const a = new LaArchive(api, junk);
    expect(() => a.list(10)).toThrowError(ArchiveError);
    a.dispose();
    let x = 1;
    const noisy = new Uint8Array(50_000).map(() => (x = (Math.imul(x, 1103515245) + 12345) >>> 0) >>> 24);
    const tgz = gzipSync(createTar([{ path: 'a.txt', data: noisy }]));
    const b = new LaArchive(api, tgz.subarray(0, 20_000));
    // Header TAR đọc được nhưng dữ liệu bị cắt → lỗi khi giải nén, không trả về dữ liệu rác.
    expect(() => {
      const l = b.list(10);
      if (l.entries.length) extractAll(b);
    }).toThrowError(ArchiveError);
    b.dispose();
  });

  it('detects a bad CRC instead of returning corrupted data', () => {
    const zip = zipSync({ 'a.bin': new Uint8Array(5000).map((_, i) => i & 0xff) }, { level: 0 });
    zip[200] = zip[200]! ^ 0xff;
    const a = new LaArchive(api, zip);
    expect(a.list(10).entries.length).toBe(1);
    expect(() => extractAll(a)).toThrowError(expect.objectContaining({ code: 'corrupt' }));
    a.dispose();
  });

  it('reports an entry holding more data than its declared size as corrupt (no silent truncation)', () => {
    /** ZIP "stored" một mục, rồi sửa dung lượng gốc khai báo (local header + central directory) thành `declared`. */
    const lying = (real: number, declared: number) => {
      const zip = zipSync({ 'a.txt': [new Uint8Array(real).fill(65), { level: 0 }] });
      const dv = new DataView(zip.buffer);
      dv.setUint32(22, declared, true);
      const cd = dv.getUint32(zip.length - 22 + 16, true);
      dv.setUint32(cd + 24, declared, true);
      return zip;
    };
    for (const [real, declared] of [
      [100_000, 1],
      [100_000, 1000],
      [5000, 4999],
      [300, 0],
    ] as const) {
      const a = new LaArchive(api, lying(real, declared));
      expect(a.list(10).entries[0]!.size).toBe(declared);
      expect(() => extractAll(a), `${real}/${declared}`).toThrowError(expect.objectContaining({ code: 'corrupt' }));
      a.dispose();
    }
    // Đối chứng: dung lượng khai báo đúng → đọc bình thường, kể cả mục rỗng.
    const ok = new LaArchive(api, zipSync({ 'a.txt': [new Uint8Array(5000).fill(65), { level: 0 }], 'e.txt': new Uint8Array(0) }));
    const out = extractAll(ok);
    expect(out['a.txt']!.length).toBe(5000);
    expect(out['e.txt']).toBe('');
    ok.dispose();
  });

  it('does not support single-file .gz (handled separately with fflate)', () => {
    const a = new LaArchive(api, gzipSync(strToU8('just text, not a tar'.repeat(40))));
    expect(() => a.list(10)).toThrowError(expect.objectContaining({ code: 'unsupported' }));
    a.dispose();
  });
});
