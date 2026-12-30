/**
 * Hàm băm tự viết, xử lý TỪNG KHỐI (incremental) → băm được file lớn theo từng đoạn:
 *  - MD5 (RFC 1321) — WebCrypto không hỗ trợ MD5;
 *  - SHA-1, SHA-256, SHA-384, SHA-512 (FIPS 180-4) — dự phòng khi trình duyệt không có crypto.subtle
 *    (crypto.subtle chỉ có trong secure context: https hoặc localhost).
 * Hằng số SHA-2 được tính lại từ căn bậc 2 / bậc 3 của các số nguyên tố (BigInt) thay vì chép tay.
 */

export type HashAlg = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
export const HASH_ALGS: HashAlg[] = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
/** Độ dài digest (byte) — dùng để đoán thuật toán từ chuỗi hash mong đợi. */
export const DIGEST_BYTES: Record<HashAlg, number> = {
  MD5: 16,
  'SHA-1': 20,
  'SHA-256': 32,
  'SHA-384': 48,
  'SHA-512': 64,
};

export interface Hasher {
  update(data: Uint8Array): void;
  digest(): Uint8Array;
}

abstract class BlockHash implements Hasher {
  private buf: Uint8Array;
  private bufLen = 0;
  private total = 0;
  private done = false;

  constructor(
    private blockSize: 64 | 128,
    private littleEndianLength = false,
  ) {
    this.buf = new Uint8Array(blockSize);
  }

  protected abstract block(d: Uint8Array, o: number): void;
  protected abstract output(): Uint8Array;

  update(data: Uint8Array): void {
    if (this.done) throw new Error('Hasher đã kết thúc');
    const bs = this.blockSize;
    let i = 0;
    this.total += data.length;
    if (this.bufLen) {
      const n = Math.min(bs - this.bufLen, data.length);
      this.buf.set(data.subarray(0, n), this.bufLen);
      this.bufLen += n;
      i = n;
      if (this.bufLen < bs) return;
      this.block(this.buf, 0);
      this.bufLen = 0;
    }
    for (; i + bs <= data.length; i += bs) this.block(data, i);
    if (i < data.length) {
      this.buf.set(data.subarray(i), 0);
      this.bufLen = data.length - i;
    }
  }

  digest(): Uint8Array {
    const bs = this.blockSize;
    const lenBytes = bs === 128 ? 16 : 8;
    const bits = this.total * 8;
    const padLen = (((bs - lenBytes - 1 - this.bufLen) % bs) + bs) % bs;
    const tail = new Uint8Array(1 + padLen + lenBytes);
    tail[0] = 0x80;
    const hi = Math.floor(bits / 0x100000000);
    const lo = bits >>> 0;
    const end = tail.length;
    if (this.littleEndianLength) {
      const p = end - 8;
      for (let k = 0; k < 4; k++) {
        tail[p + k] = (lo >>> (8 * k)) & 255;
        tail[p + 4 + k] = (hi >>> (8 * k)) & 255;
      }
    } else {
      for (let k = 0; k < 4; k++) {
        tail[end - 1 - k] = (lo >>> (8 * k)) & 255;
        tail[end - 5 - k] = (hi >>> (8 * k)) & 255;
      }
    }
    const total = this.total;
    this.update(tail);
    this.total = total;
    this.done = true;
    return this.output();
  }
}

const be32 = (d: Uint8Array, p: number) => (d[p]! << 24) | (d[p + 1]! << 16) | (d[p + 2]! << 8) | d[p + 3]!;

function wordsBE(words: ArrayLike<number>, count = words.length): Uint8Array {
  const out = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    const w = words[i]!;
    out[i * 4] = (w >>> 24) & 255;
    out[i * 4 + 1] = (w >>> 16) & 255;
    out[i * 4 + 2] = (w >>> 8) & 255;
    out[i * 4 + 3] = w & 255;
  }
  return out;
}

// ───────────────────────────── MD5 ─────────────────────────────
const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4,
  11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
/** K[i] = floor(|sin(i + 1)| · 2^32) — định nghĩa trong RFC 1321. */
const MD5_K = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) | 0);

export class Md5 extends BlockHash {
  private h = Int32Array.from([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]);
  private m = new Int32Array(16);
  constructor() {
    super(64, true);
  }
  protected block(d: Uint8Array, o: number): void {
    const M = this.m;
    for (let i = 0; i < 16; i++) {
      const p = o + i * 4;
      M[i] = d[p]! | (d[p + 1]! << 8) | (d[p + 2]! << 16) | (d[p + 3]! << 24);
    }
    let a = this.h[0]!;
    let b = this.h[1]!;
    let c = this.h[2]!;
    let dd = this.h[3]!;
    for (let i = 0; i < 64; i++) {
      let f: number;
      let g: number;
      if (i < 16) {
        f = (b & c) | (~b & dd);
        g = i;
      } else if (i < 32) {
        f = (dd & b) | (~dd & c);
        g = (5 * i + 1) & 15;
      } else if (i < 48) {
        f = b ^ c ^ dd;
        g = (3 * i + 5) & 15;
      } else {
        f = c ^ (b | ~dd);
        g = (7 * i) & 15;
      }
      const tmp = dd;
      dd = c;
      c = b;
      const x = (a + f + MD5_K[i]! + M[g]!) | 0;
      const s = MD5_S[i]!;
      b = (b + ((x << s) | (x >>> (32 - s)))) | 0;
      a = tmp;
    }
    this.h[0] = (this.h[0]! + a) | 0;
    this.h[1] = (this.h[1]! + b) | 0;
    this.h[2] = (this.h[2]! + c) | 0;
    this.h[3] = (this.h[3]! + dd) | 0;
  }
  protected output(): Uint8Array {
    const out = new Uint8Array(16);
    for (let i = 0; i < 4; i++) {
      const w = this.h[i]!;
      for (let k = 0; k < 4; k++) out[i * 4 + k] = (w >>> (8 * k)) & 255;
    }
    return out;
  }
}

// ───────────────────────────── SHA-1 ─────────────────────────────
export class Sha1 extends BlockHash {
  private h = Int32Array.from([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]);
  private w = new Int32Array(80);
  constructor() {
    super(64);
  }
  protected block(d: Uint8Array, o: number): void {
    const W = this.w;
    for (let i = 0; i < 16; i++) W[i] = be32(d, o + i * 4);
    for (let i = 16; i < 80; i++) {
      const x = W[i - 3]! ^ W[i - 8]! ^ W[i - 14]! ^ W[i - 16]!;
      W[i] = (x << 1) | (x >>> 31);
    }
    let [a, b, c, dd, e] = this.h as unknown as [number, number, number, number, number];
    for (let i = 0; i < 80; i++) {
      let f: number;
      let k: number;
      if (i < 20) {
        f = (b & c) | (~b & dd);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ dd;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & dd) | (c & dd);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ dd;
        k = 0xca62c1d6;
      }
      const t = (((a << 5) | (a >>> 27)) + f + e + k + W[i]!) | 0;
      e = dd;
      dd = c;
      c = (b << 30) | (b >>> 2);
      b = a;
      a = t;
    }
    const H = this.h;
    H[0] = (H[0]! + a) | 0;
    H[1] = (H[1]! + b) | 0;
    H[2] = (H[2]! + c) | 0;
    H[3] = (H[3]! + dd) | 0;
    H[4] = (H[4]! + e) | 0;
  }
  protected output(): Uint8Array {
    return wordsBE(this.h);
  }
}

// ─────────────────── Hằng số SHA-2 (tính bằng BigInt) ───────────────────
function primes(n: number): number[] {
  const out: number[] = [];
  for (let x = 2; out.length < n; x++) if (out.every((p) => x % p !== 0)) out.push(x);
  return out;
}

/** Căn bậc k nguyên (làm tròn xuống) bằng Newton. */
function iroot(n: bigint, k: bigint): bigint {
  if (n < 2n) return n;
  let x = 1n << (BigInt(n.toString(2).length) / k + 1n);
  for (;;) {
    const y = ((k - 1n) * x + n / x ** (k - 1n)) / k;
    if (y >= x) return x;
    x = y;
  }
}

const MASK64 = (1n << 64n) - 1n;
const P = primes(80);
/** 64 bit phần lẻ căn bậc 3 của 80 số nguyên tố đầu (hằng số vòng SHA-512); 32 bit cao = hằng số SHA-256. */
const K64 = P.map((p) => iroot(BigInt(p) << 192n, 3n) & MASK64);
/** 64 bit phần lẻ căn bậc 2 của 16 số nguyên tố đầu: 8 đầu = IV SHA-512 (32 bit cao = IV SHA-256), 8 sau = IV SHA-384. */
const H64 = P.slice(0, 16).map((p) => iroot(BigInt(p) << 128n, 2n) & MASK64);

const hi32 = (x: bigint) => Number(x >> 32n) | 0;
const lo32 = (x: bigint) => Number(x & 0xffffffffn) | 0;

const K256 = Int32Array.from(K64.slice(0, 64), hi32);
const IV256 = Int32Array.from(H64.slice(0, 8), hi32);
const K512 = Int32Array.from(K64.flatMap((x) => [hi32(x), lo32(x)]));
const IV512 = Int32Array.from(H64.slice(0, 8).flatMap((x) => [hi32(x), lo32(x)]));
const IV384 = Int32Array.from(H64.slice(8, 16).flatMap((x) => [hi32(x), lo32(x)]));

// ───────────────────────────── SHA-256 ─────────────────────────────
export class Sha256 extends BlockHash {
  private h = Int32Array.from(IV256);
  private w = new Int32Array(64);
  constructor() {
    super(64);
  }
  protected block(d: Uint8Array, o: number): void {
    const W = this.w;
    for (let i = 0; i < 16; i++) W[i] = be32(d, o + i * 4);
    for (let i = 16; i < 64; i++) {
      const x = W[i - 15]!;
      const y = W[i - 2]!;
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      W[i] = (W[i - 16]! + s0 + W[i - 7]! + s1) | 0;
    }
    const H = this.h;
    let a = H[0]!,
      b = H[1]!,
      c = H[2]!,
      dd = H[3]!,
      e = H[4]!,
      f = H[5]!,
      g = H[6]!,
      h = H[7]!;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K256[i]! + W[i]!) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g;
      g = f;
      f = e;
      e = (dd + t1) | 0;
      dd = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    H[0] = (H[0]! + a) | 0;
    H[1] = (H[1]! + b) | 0;
    H[2] = (H[2]! + c) | 0;
    H[3] = (H[3]! + dd) | 0;
    H[4] = (H[4]! + e) | 0;
    H[5] = (H[5]! + f) | 0;
    H[6] = (H[6]! + g) | 0;
    H[7] = (H[7]! + h) | 0;
  }
  protected output(): Uint8Array {
    return wordsBE(this.h);
  }
}

// ──────────────────── SHA-512 / SHA-384 (cặp 32 bit hi/lo) ────────────────────
const TWO32 = 0x100000000;

export class Sha512 extends BlockHash {
  /** 16 số: hi0, lo0, hi1, lo1, … */
  private h: Int32Array;
  private wh = new Int32Array(80);
  private wl = new Int32Array(80);
  constructor(private bits: 384 | 512 = 512) {
    super(128);
    this.h = Int32Array.from(bits === 512 ? IV512 : IV384);
  }
  protected block(d: Uint8Array, o: number): void {
    const wh = this.wh;
    const wl = this.wl;
    for (let i = 0; i < 16; i++) {
      wh[i] = be32(d, o + i * 8);
      wl[i] = be32(d, o + i * 8 + 4);
    }
    for (let i = 16; i < 80; i++) {
      let xh = wh[i - 15]!;
      let xl = wl[i - 15]!;
      // σ0 = rotr1 ^ rotr8 ^ shr7
      const s0h = ((xh >>> 1) | (xl << 31)) ^ ((xh >>> 8) | (xl << 24)) ^ (xh >>> 7);
      const s0l = ((xl >>> 1) | (xh << 31)) ^ ((xl >>> 8) | (xh << 24)) ^ ((xl >>> 7) | (xh << 25));
      xh = wh[i - 2]!;
      xl = wl[i - 2]!;
      // σ1 = rotr19 ^ rotr61 ^ shr6
      const s1h = ((xh >>> 19) | (xl << 13)) ^ ((xl >>> 29) | (xh << 3)) ^ (xh >>> 6);
      const s1l = ((xl >>> 19) | (xh << 13)) ^ ((xh >>> 29) | (xl << 3)) ^ ((xl >>> 6) | (xh << 26));
      const l = (s1l >>> 0) + (wl[i - 7]! >>> 0) + (s0l >>> 0) + (wl[i - 16]! >>> 0);
      wh[i] = (s1h + wh[i - 7]! + s0h + wh[i - 16]! + Math.floor(l / TWO32)) | 0;
      wl[i] = l | 0;
    }
    const H = this.h;
    let ah = H[0]!, al = H[1]!, bh = H[2]!, bl = H[3]!, ch = H[4]!, cl = H[5]!, dh = H[6]!, dl = H[7]!;
    let eh = H[8]!, el = H[9]!, fh = H[10]!, fl = H[11]!, gh = H[12]!, gl = H[13]!, hh = H[14]!, hl = H[15]!;
    for (let i = 0; i < 80; i++) {
      // Σ1(e) = rotr14 ^ rotr18 ^ rotr41
      const S1h = ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23));
      const S1l = ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23));
      const chh = (eh & fh) ^ (~eh & gh);
      const chl = (el & fl) ^ (~el & gl);
      const t1l = (hl >>> 0) + (S1l >>> 0) + (chl >>> 0) + (K512[i * 2 + 1]! >>> 0) + (wl[i]! >>> 0);
      const t1h = (hh + S1h + chh + K512[i * 2]! + wh[i]! + Math.floor(t1l / TWO32)) | 0;
      // Σ0(a) = rotr28 ^ rotr34 ^ rotr39
      const S0h = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25));
      const S0l = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25));
      const mjh = (ah & bh) ^ (ah & ch) ^ (bh & ch);
      const mjl = (al & bl) ^ (al & cl) ^ (bl & cl);
      const t2l = (S0l >>> 0) + (mjl >>> 0);
      const t2h = (S0h + mjh + Math.floor(t2l / TWO32)) | 0;
      hh = gh;
      hl = gl;
      gh = fh;
      gl = fl;
      fh = eh;
      fl = el;
      const el2 = (dl >>> 0) + ((t1l | 0) >>> 0);
      eh = (dh + t1h + Math.floor(el2 / TWO32)) | 0;
      el = el2 | 0;
      dh = ch;
      dl = cl;
      ch = bh;
      cl = bl;
      bh = ah;
      bl = al;
      const al2 = ((t1l | 0) >>> 0) + ((t2l | 0) >>> 0);
      ah = (t1h + t2h + Math.floor(al2 / TWO32)) | 0;
      al = al2 | 0;
    }
    const add = (k: number, xh: number, xl: number) => {
      const l = (H[k + 1]! >>> 0) + (xl >>> 0);
      H[k] = (H[k]! + xh + Math.floor(l / TWO32)) | 0;
      H[k + 1] = l | 0;
    };
    add(0, ah, al);
    add(2, bh, bl);
    add(4, ch, cl);
    add(6, dh, dl);
    add(8, eh, el);
    add(10, fh, fl);
    add(12, gh, gl);
    add(14, hh, hl);
  }
  protected output(): Uint8Array {
    return wordsBE(this.h, this.bits === 512 ? 16 : 12);
  }
}

export function createHasher(alg: HashAlg): Hasher {
  switch (alg) {
    case 'MD5':
      return new Md5();
    case 'SHA-1':
      return new Sha1();
    case 'SHA-256':
      return new Sha256();
    case 'SHA-384':
      return new Sha512(384);
    case 'SHA-512':
      return new Sha512(512);
  }
}

/** Băm toàn bộ mảng byte bằng bản JS. */
export function hashBytesJs(alg: HashAlg, bytes: Uint8Array): Uint8Array {
  const h = createHasher(alg);
  h.update(bytes);
  return h.digest();
}

export function toHex(bytes: Uint8Array, upper = false): string {
  let s = '';
  for (const b of bytes) s += b.toString(16).padStart(2, '0');
  return upper ? s.toUpperCase() : s;
}

/** crypto.subtle có sẵn không (chỉ trong https/localhost). */
export function subtleAvailable(): boolean {
  return typeof crypto !== 'undefined' && !!crypto.subtle && typeof crypto.subtle.digest === 'function';
}

/** Băm: SHA dùng WebCrypto nếu có (nhanh, chuẩn), không thì bản JS; MD5 luôn dùng bản JS. */
export async function digest(alg: HashAlg, bytes: Uint8Array, useSubtle = subtleAvailable()): Promise<Uint8Array> {
  if (alg !== 'MD5' && useSubtle) {
    try {
      return new Uint8Array(await crypto.subtle.digest(alg, bytes as BufferSource));
    } catch {
      /* dùng bản JS bên dưới */
    }
  }
  return hashBytesJs(alg, bytes);
}

/** Chuẩn hoá chuỗi hash người dùng dán vào: bỏ khoảng trắng, dấu ":" ; về chữ thường. */
export function normalizeHash(s: string): string {
  return s.replace(/[\s:]/g, '').toLowerCase();
}

/** Thuật toán có độ dài digest khớp với chuỗi hex (để gợi ý khi không khớp). */
export function algsForHexLength(hex: string): HashAlg[] {
  if (!/^[0-9a-f]+$/.test(hex)) return [];
  return HASH_ALGS.filter((a) => DIGEST_BYTES[a] * 2 === hex.length);
}
