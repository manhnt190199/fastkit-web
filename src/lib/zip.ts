/**
 * Đóng gói nhiều file kết quả thành .zip (fflate, không nén lại ảnh/PDF vì đã nén sẵn).
 * Tên file trong zip được làm sạch và chống trùng.
 */
import { zip, type Zippable } from 'fflate';
import { sanitizeFilename, splitExt } from './security/filename';

export async function makeZip(files: { name: string; blob: Blob }[]): Promise<Blob> {
  const entries: Zippable = {};
  const used = new Set<string>();
  for (const f of files) {
    let name = sanitizeFilename(f.name);
    const [base, ext] = splitExt(name);
    for (let i = 2; used.has(name.toLowerCase()); i++) name = ext ? `${base} (${i}).${ext}` : `${base} (${i})`;
    used.add(name.toLowerCase());
    entries[name] = [new Uint8Array(await f.blob.arrayBuffer()), { level: 0 }];
  }
  const data = await new Promise<Uint8Array>((resolve, reject) =>
    zip(entries, (err, out) => (err ? reject(err) : resolve(out))),
  );
  return new Blob([data as BlobPart], { type: 'application/zip' });
}
