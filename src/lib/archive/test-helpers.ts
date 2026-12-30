/** Tiện ích chỉ dùng trong test: nạp libarchive (Node), tạo ZIP mã hoá ZipCrypto. */
import factory from 'libarchive.js/src/webworker/wasm-gen/libarchive.js';
import { deflateSync } from 'fflate';
import { bindLibarchive, type LaApi, type LaModule } from './engine';

export async function loadLibarchiveForTest(): Promise<LaApi> {
  const errs: string[] = [];
  const mod = (await factory({
    print: () => {},
    printErr: (...t: unknown[]) => errs.push(t.join(' ')),
  })) as LaModule;
  return bindLibarchive(mod, errs);
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crcByte = (c: number, b: number) => (CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8)) >>> 0;
export function crc32(d: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of d) c = crcByte(c, b);
  return (c ^ 0xffffffff) >>> 0;
}

/** ZIP một file, mã hoá ZipCrypto (PKWARE truyền thống) — để kiểm thử nhánh mật khẩu. */
export function encryptedZip(name: string, data: Uint8Array, password: string): Uint8Array {
  const keys = [0x12345678, 0x23456789, 0x34567890];
  const upd = (b: number) => {
    keys[0] = crcByte(keys[0]!, b);
    keys[1] = (keys[1]! + (keys[0]! & 0xff)) >>> 0;
    keys[1] = (Math.imul(keys[1]!, 134775813) + 1) >>> 0;
    keys[2] = crcByte(keys[2]!, (keys[1]! >>> 24) & 0xff);
  };
  for (const ch of new TextEncoder().encode(password)) upd(ch);
  const crc = crc32(data);
  const comp = deflateSync(data);
  const plain = new Uint8Array(12 + comp.length);
  plain.set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, (crc >>> 24) & 0xff]);
  plain.set(comp, 12);
  const encd = new Uint8Array(plain.length);
  plain.forEach((b, i) => {
    const t = (keys[2]! | 2) & 0xffff;
    encd[i] = b ^ ((Math.imul(t, t ^ 1) >>> 8) & 0xff);
    upd(b);
  });
  const fn = new TextEncoder().encode(name);
  const u16 = (v: number) => [v & 0xff, (v >>> 8) & 0xff];
  const u32 = (v: number) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
  const local = [...u32(0x04034b50), ...u16(20), ...u16(1), ...u16(8), ...u16(0), ...u16(0x21), ...u32(crc),
    ...u32(encd.length), ...u32(data.length), ...u16(fn.length), ...u16(0)];
  const central = [...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(1), ...u16(8), ...u16(0), ...u16(0x21),
    ...u32(crc), ...u32(encd.length), ...u32(data.length), ...u16(fn.length), ...u16(0), ...u16(0), ...u16(0),
    ...u16(0), ...u32(0), ...u32(0)];
  const localLen = local.length + fn.length + encd.length;
  const eocd = [...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(1), ...u16(1), ...u32(central.length + fn.length),
    ...u32(localLen), ...u16(0)];
  const out = new Uint8Array(localLen + central.length + fn.length + eocd.length);
  let o = 0;
  for (const part of [Uint8Array.from(local), fn, encd, Uint8Array.from(central), fn, Uint8Array.from(eocd)]) {
    out.set(part, o);
    o += part.length;
  }
  return out;
}
