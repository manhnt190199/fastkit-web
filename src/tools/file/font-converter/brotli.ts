/**
 * Brotli cho WOFF2, không dùng thư viện cần eval:
 * - Nén: CompressionStream('brotli') của trình duyệt (nếu có). Không có → báo rõ, không tạo được WOFF2.
 * - Giải nén: DecompressionStream('brotli') nếu có; nếu không, dùng bộ giải nén Brotli thuần JS có sẵn trong
 *   @pdf-lib/fontkit (đã là phụ thuộc của dự án, nạp lười).
 * Giải nén luôn có giới hạn: dừng khi vượt số byte khai báo trong file.
 */
import { FontError } from './sfnt';

const BROTLI = 'brotli' as CompressionFormat;

export function canCompressBrotli(): boolean {
  try {
    new CompressionStream(BROTLI);
    return true;
  } catch {
    return false;
  }
}

function canDecompressBrotliNatively(): boolean {
  try {
    new DecompressionStream(BROTLI);
    return true;
  } catch {
    return false;
  }
}

async function collect(stream: ReadableStream<Uint8Array>, limit: number): Promise<Uint8Array> {
  const reader = stream.getReader();
  const parts: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    got += value.length;
    if (got > limit) {
      void reader.cancel().catch(() => {});
      throw new FontError('invalid', 'brotli: output larger than declared');
    }
    parts.push(value);
  }
  const out = new Uint8Array(got);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

function pipeThrough(data: Uint8Array, ts: CompressionStream | DecompressionStream): ReadableStream<Uint8Array> {
  const writer = ts.writable.getWriter();
  // Không await ở đây (tránh tắc nghẽn khi luồng ra chưa được đọc); lỗi sẽ hiện ở phía đọc.
  writer.write(data as Uint8Array<ArrayBuffer>).catch(() => {});
  writer.close().catch(() => {});
  return ts.readable as ReadableStream<Uint8Array>;
}

export async function brotliCompress(data: Uint8Array): Promise<Uint8Array> {
  if (!canCompressBrotli()) throw new FontError('noBrotli', 'brotli compression not available');
  return collect(pipeThrough(data, new CompressionStream(BROTLI)), Number.MAX_SAFE_INTEGER);
}

type FontkitLike = { create: (d: Uint8Array) => unknown };

export async function brotliDecompress(data: Uint8Array, expected: number, woff2File?: Uint8Array): Promise<Uint8Array> {
  if (canDecompressBrotliNatively()) {
    try {
      return await collect(pipeThrough(data, new DecompressionStream(BROTLI)), expected);
    } catch (e) {
      if (e instanceof FontError) throw e;
      throw new FontError('invalid', 'brotli: corrupt data');
    }
  }
  // Dự phòng: fontkit tự giải nén luồng Brotli của WOFF2 (cần cả file để nó đọc mục lục).
  if (!woff2File) throw new FontError('noBrotli', 'brotli decompression not available');
  return brotliDecompressViaFontkit(woff2File, expected);
}

/** Giải nén luồng Brotli của một file WOFF2 bằng bộ giải mã thuần JS trong @pdf-lib/fontkit. */
export async function brotliDecompressViaFontkit(woff2File: Uint8Array, expected: number): Promise<Uint8Array> {
  const mod = (await import('@pdf-lib/fontkit')) as unknown as { default: FontkitLike };
  let buf: Uint8Array | undefined;
  try {
    const font = mod.default.create(woff2File) as { _decompress?: () => void; stream?: { buffer?: Uint8Array } };
    if (typeof font._decompress !== 'function') throw new FontError('noBrotli', 'fontkit decompressor unavailable');
    font._decompress();
    buf = font.stream?.buffer;
  } catch (e) {
    if (e instanceof FontError) throw e;
    throw new FontError('invalid', 'brotli: corrupt data');
  }
  if (!buf || buf.length !== expected) throw new FontError('invalid', 'brotli: size mismatch');
  return new Uint8Array(buf);
}
