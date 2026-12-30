/**
 * Chép file phụ trợ của pdf.js (cmaps, font chuẩn, wasm giải mã ảnh JBIG2/JPEG2000, ICC) vào public/vendor/pdfjs/
 * để TỰ HOST (không tải từ CDN lúc chạy). Không chép quickjs (chỉ dùng cho chạy JavaScript trong PDF — ta KHÔNG bật).
 * Chạy tự động trước dev/build.
 */
import { cp, mkdir, rm, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const src = join(process.cwd(), 'node_modules/pdfjs-dist');
const dst = join(process.cwd(), 'public/vendor/pdfjs');
await rm(dst, { recursive: true, force: true });
await mkdir(dst, { recursive: true });
for (const dir of ['cmaps', 'standard_fonts', 'iccs']) await cp(join(src, dir), join(dst, dir), { recursive: true });
await mkdir(join(dst, 'wasm'), { recursive: true });
for (const f of await readdir(join(src, 'wasm'))) {
  if (f.startsWith('quickjs') || f.startsWith('LICENSE')) continue;
  await cp(join(src, 'wasm', f), join(dst, 'wasm', f));
}
await cp(join(src, 'LICENSE'), join(dst, 'LICENSE'));
console.log('[copy-vendor] pdf.js assets → public/vendor/pdfjs');
