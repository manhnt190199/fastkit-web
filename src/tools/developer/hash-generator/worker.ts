/** Worker băm file: đọc từng đoạn 4 MB (không khoá giao diện, báo tiến độ). */
import { exposeTask } from '@/lib/worker-client';
import { createHasher, digest, subtleAvailable, toHex, type HashAlg } from './logic';

const CHUNK = 4 * 1024 * 1024;

exposeTask<{ file: File; algs: HashAlg[] }, Partial<Record<HashAlg, string>>>(async ({ file, algs }, progress) => {
  const out: Partial<Record<HashAlg, string>> = {};
  const useSubtle = subtleAvailable();
  // WebCrypto cần cả file trong bộ nhớ; bản JS (MD5, hoặc khi không có WebCrypto) băm từng đoạn.
  const subtleAlgs: HashAlg[] = useSubtle ? algs.filter((a) => a !== 'MD5') : [];
  const jsAlgs = algs.filter((a) => !subtleAlgs.includes(a));
  const hashers = jsAlgs.map((a) => [a, createHasher(a)] as const);
  const whole = subtleAlgs.length ? new Uint8Array(await file.arrayBuffer()) : null;
  const steps = jsAlgs.length ? file.size : 0;
  for (let off = 0; off < steps; off += CHUNK) {
    const chunk = whole
      ? whole.subarray(off, off + CHUNK)
      : new Uint8Array(await file.slice(off, off + CHUNK).arrayBuffer());
    for (const [, h] of hashers) h.update(chunk);
    progress(Math.min(off + CHUNK, file.size) / file.size / (subtleAlgs.length ? 2 : 1));
  }
  for (const [a, h] of hashers) out[a] = toHex(h.digest());
  for (const a of subtleAlgs) out[a] = toHex(await digest(a, whole!, true));
  progress(1);
  return { result: out };
});
