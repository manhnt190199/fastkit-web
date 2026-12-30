import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  algsForHexLength,
  createHasher,
  digest,
  HASH_ALGS,
  hashBytesJs,
  normalizeHash,
  toHex,
  type HashAlg,
} from './logic';

const enc = (s: string) => new TextEncoder().encode(s);
const NODE: Record<HashAlg, string> = {
  MD5: 'md5',
  'SHA-1': 'sha1',
  'SHA-256': 'sha256',
  'SHA-384': 'sha384',
  'SHA-512': 'sha512',
};
const nodeHex = (alg: HashAlg, b: Uint8Array) => createHash(NODE[alg]).update(b).digest('hex');

describe('MD5 — bộ test RFC 1321', () => {
  const vectors: [string, string][] = [
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    ['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', 'd174ab98d277d9f5a5611c2c9f419d9f'],
    [
      '12345678901234567890123456789012345678901234567890123456789012345678901234567890',
      '57edf4a22be3c955ac49da2e2107b67a',
    ],
  ];
  for (const [input, hex] of vectors) {
    it(`MD5("${input.slice(0, 20)}")`, () => expect(toHex(hashBytesJs('MD5', enc(input)))).toBe(hex));
  }
});

describe('SHA bản JS — vector FIPS 180', () => {
  it('"abc"', () => {
    expect(toHex(hashBytesJs('SHA-1', enc('abc')))).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
    expect(toHex(hashBytesJs('SHA-256', enc('abc')))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(toHex(hashBytesJs('SHA-384', enc('abc')))).toBe(
      'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    );
    expect(toHex(hashBytesJs('SHA-512', enc('abc')))).toBe(
      'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    );
  });
  it('khớp node:crypto với mọi độ dài 0–300 byte (qua ranh giới khối 64/128)', () => {
    for (let n = 0; n <= 300; n++) {
      const b = Uint8Array.from({ length: n }, (_, i) => (i * 31 + n * 7) & 255);
      for (const alg of HASH_ALGS) expect(toHex(hashBytesJs(alg, b)), `${alg} n=${n}`).toBe(nodeHex(alg, b));
    }
  });
  it('băm từng đoạn (độ dài lẻ) cho kết quả như băm một lần', () => {
    const big = Uint8Array.from({ length: 200_003 }, (_, i) => (i * 2654435761) >>> 24);
    for (const alg of HASH_ALGS) {
      const h = createHasher(alg);
      for (let off = 0; off < big.length; off += 777) h.update(big.subarray(off, off + 777));
      expect(toHex(h.digest()), alg).toBe(nodeHex(alg, big));
    }
  });
  it('tiếng Việt UTF-8', () => {
    const b = enc('Xin chào Việt Nam');
    for (const alg of HASH_ALGS) expect(toHex(hashBytesJs(alg, b))).toBe(nodeHex(alg, b));
  });
});

describe('digest (WebCrypto khi có, JS khi không)', () => {
  it('hai đường cho cùng kết quả', async () => {
    const b = enc('FastKit');
    for (const alg of HASH_ALGS) {
      const a = toHex(await digest(alg, b, true));
      const j = toHex(await digest(alg, b, false));
      expect(a).toBe(j);
      expect(a).toBe(nodeHex(alg, b));
    }
  });
});

describe('so sánh hash', () => {
  it('chuẩn hoá và đoán thuật toán theo độ dài', () => {
    expect(normalizeHash(' D41D8CD9 8F00B204\nE9800998ECF8427E ')).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(algsForHexLength('d41d8cd98f00b204e9800998ecf8427e')).toEqual(['MD5']);
    expect(algsForHexLength('a'.repeat(64))).toEqual(['SHA-256']);
    expect(algsForHexLength('xyz')).toEqual([]);
    expect(toHex(new Uint8Array([0xab, 0x01]), true)).toBe('AB01');
  });
});
