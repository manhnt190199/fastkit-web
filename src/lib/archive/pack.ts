/**
 * Ghi file nén đầu ra theo luồng (từng file một, không giữ toàn bộ dữ liệu gốc): ZIP (fflate) hoặc TAR.GZ
 * (ustar.ts + gzip fflate). Đường dẫn được làm sạch và chống trùng ở đây — nơi DUY NHẤT tạo tên trong archive mới.
 * Không import alias "@/…": dùng trong Worker và test.
 */
import { Gzip, Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { safePath, UniquePaths } from './paths';
import { tarEnd, tarFileHeader, tarPadding } from './ustar';
import { levelFor } from './compressed-ext';

type Level = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface PackSink {
  /** Thêm một file. `path` là đường dẫn thô (sẽ được làm sạch + chống trùng). Trả về tên thực tế đã ghi. */
  add(path: string, data: Uint8Array, mtimeMs?: number): string;
  /** Kết thúc, trả về các khúc dữ liệu của file nén. */
  finish(): Uint8Array[];
}

const clampLevel = (n: number): Level => Math.max(0, Math.min(9, Math.round(n))) as Level;

/** ZIP chỉ lưu được thời điểm 1980–2107; ngoài khoảng → dùng thời điểm hiện tại. */
export function zipMtime(ms: number | undefined): number {
  if (ms == null || !Number.isFinite(ms)) return Date.now();
  const y = new Date(ms).getFullYear();
  return y >= 1980 && y <= 2099 ? ms : Date.now();
}

export function zipSink(level: number): PackSink {
  const chunks: Uint8Array[] = [];
  let failure: Error | null = null;
  const zip = new Zip((err, data) => {
    if (err) failure = err;
    else chunks.push(data);
  });
  const names = new UniquePaths();
  return {
    add(path, data, mtimeMs) {
      const name = names.take(safePath(path));
      const lv = clampLevel(levelFor(name, level));
      const f = lv === 0 ? new ZipPassThrough(name) : new ZipDeflate(name, { level: lv });
      f.mtime = zipMtime(mtimeMs);
      zip.add(f);
      f.push(data, true);
      if (failure) throw failure;
      return name;
    },
    finish() {
      zip.end();
      if (failure) throw failure;
      return chunks;
    },
  };
}

export function tgzSink(level: number): PackSink {
  const chunks: Uint8Array[] = [];
  const gz = new Gzip({ level: clampLevel(level) }, (data) => {
    chunks.push(data);
  });
  const names = new UniquePaths();
  return {
    add(path, data, mtimeMs) {
      const name = names.take(safePath(path));
      gz.push(tarFileHeader(name, data.length, mtimeMs ?? 0));
      gz.push(data);
      gz.push(tarPadding(data.length));
      return name;
    },
    finish() {
      gz.push(tarEnd(), true);
      return chunks;
    },
  };
}

export function concatChunks(chunks: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0));
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}
