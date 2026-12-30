/**
 * Chế độ "Chất lượng cao": chuyển Word/Excel/PowerPoint → PDF bằng LibreOffice biên dịch sang WebAssembly
 * (@matbee/libreoffice-converter, MPL-2.0), chạy HOÀN TOÀN trong trình duyệt — file không rời máy người dùng.
 *
 * Tự host: các file wasm/data/worker (~250 MB gốc, ~70–80 MB khi nén) KHÔNG nằm trong mỗi bản build mà được
 * chép một lần lên server tại /vendor/libreoffice/<phiên bản>/ (deploy/server/fastkit-install-libreoffice),
 * nginx phục vụ bản nén sẵn (.br/.gz) và cache dài hạn (immutable).
 *
 * Yêu cầu trình duyệt:
 * - `crossOriginIsolated` (SharedArrayBuffer cho đa luồng): nginx gửi COOP/COEP CHỈ trên 3 trang
 *   Word/Excel/PowerPoint sang PDF và trên thư mục /vendor/libreoffice/ (xem deploy/nginx).
 * - RAM lớn: một lần chuyển cần > 1,4 GB → chỉ đề nghị trên máy tính (không phải điện thoại/máy bảng),
 *   navigator.deviceMemory ≥ 4 (hoặc trình duyệt không cho biết).
 *
 * Bộ chuyển đổi được giữ lại trong phiên (khởi động mất vài chục giây), giải phóng khi rời trang
 * hoặc khi gọi disposeLibreOffice().
 */
import type { WorkerBrowserConverter, InputFormat } from '@matbee/libreoffice-converter/browser';

export const LO_VERSION = '2.7.2';
export const LO_BASE = `/vendor/libreoffice/${LO_VERSION}/`;
/** Dung lượng tải lần đầu (bản nén brotli/gzip, làm tròn lên) — hiển thị trong cảnh báo. */
export const LO_DOWNLOAD_MB = 80;

export type LoInput = Extract<InputFormat, 'doc' | 'docx' | 'xls' | 'xlsx' | 'ppt' | 'pptx'>;

export type LoUnsupported = 'isolation' | 'mobile' | 'memory' | 'wasm';

/** Kiểm tra máy có chạy được chế độ chất lượng cao không. Trả về null nếu được, hoặc lý do không được. */
export function loUnsupportedReason(): LoUnsupported | null {
  if (typeof window === 'undefined') return 'wasm';
  if (typeof WebAssembly !== 'object' || typeof SharedArrayBuffer === 'undefined') {
    return window.crossOriginIsolated ? 'wasm' : 'isolation';
  }
  if (!window.crossOriginIsolated) return 'isolation';
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean }; deviceMemory?: number };
  const mobile =
    nav.userAgentData?.mobile ??
    (/Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent) ||
      // iPadOS báo là "Macintosh" nhưng có màn hình cảm ứng
      (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1));
  if (mobile) return 'mobile';
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return 'memory';
  return null;
}

export interface LoProgress {
  /** Giai đoạn: tải + khởi động LibreOffice, hoặc đang chuyển file. */
  phase: 'load' | 'convert';
  /** 0..1, hoặc undefined khi không biết (hiện thanh chạy vô định). */
  value?: number;
}

let converter: WorkerBrowserConverter | null = null;
let starting: Promise<WorkerBrowserConverter> | null = null;
let progressSink: ((p: LoProgress) => void) | null = null;

/** Phần tiến độ dành cho bước tải file (phần còn lại là biên dịch + khởi động LibreOffice). */
const DOWNLOAD_SHARE = 0.7;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Định dạng nén mà trình duyệt tự giải được bằng DecompressionStream: brotli (trình duyệt mới) hoặc gzip
 * (mọi trình duyệt hiện đại). Không có → tải bản gốc.
 */
function pickCodec(): { ext: 'br' | 'gz'; format: string } | null {
  if (typeof DecompressionStream === 'undefined') return null;
  for (const [ext, format] of [
    ['br', 'brotli'],
    ['gz', 'gzip'],
  ] as const) {
    try {
      new DecompressionStream(format as CompressionFormat);
      return { ext, format };
    } catch {
      /* trình duyệt chưa hỗ trợ định dạng này */
    }
  }
  return null;
}

/**
 * Tải soffice.wasm / soffice.data bản NÉN SẴN (.br/.gz, gửi như file nhị phân thường, không có
 * Content-Encoding) rồi giải nén ngay trong trình duyệt → trả về blob: URL cho LibreOffice.
 *
 * Lý do: proxy/WAF phía trước máy chủ (Oneshield) bỏ nén HTTP với file lớn (đã đo: file > ~2 MB đến tay người
 * dùng ở dạng gốc) → soffice.wasm 147 MB + soffice.data 100 MB. Tải file .br/.gz trực tiếp thì proxy để
 * nguyên → chỉ ~57 MB (brotli) hoặc ~77 MB (gzip). Trình duyệt vẫn cache file nén (immutable).
 */
async function fetchUnpacked(name: string, type: string, onBytes: (seen: number, total: number) => void): Promise<string> {
  const codec = pickCodec();
  const res = await fetch(`${LO_BASE}${name}${codec ? `.${codec.ext}` : ''}`, { credentials: 'same-origin' });
  if (!res.ok || !res.body) throw new Error(`LibreOffice ${name}: HTTP ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  let seen = 0;
  let stream = res.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, ctl) {
        seen += chunk.byteLength;
        onBytes(seen, total);
        ctl.enqueue(chunk);
      },
    }),
  );
  if (codec) stream = stream.pipeThrough(new DecompressionStream(codec.format as CompressionFormat) as unknown as TransformStream<Uint8Array, Uint8Array>);
  const blob = await new Response(stream).blob();
  return URL.createObjectURL(new Blob([blob], { type }));
}

async function getConverter(): Promise<WorkerBrowserConverter> {
  if (converter?.isReady()) return converter;
  starting ??= (async () => {
    const { WorkerBrowserConverter, createWasmPaths } = await import('@matbee/libreoffice-converter/browser');
    // Tải song song 2 file lớn, tiến độ = tổng byte đã nhận / tổng dung lượng (bản nén)
    const seen = [0, 0];
    const total = [0, 0];
    const report = (i: number) => (s: number, t: number) => {
      seen[i] = s;
      total[i] = t;
      const all = total[0]! + total[1]!;
      progressSink?.({ phase: 'load', value: all && total[0] && total[1] ? clamp01((seen[0]! + seen[1]!) / all) * DOWNLOAD_SHARE : undefined });
    };
    const urls: string[] = [];
    try {
      const [wasmUrl, dataUrl] = await Promise.all([
        fetchUnpacked('soffice.wasm', 'application/wasm', report(0)).then((u) => (urls.push(u), u)),
        fetchUnpacked('soffice.data', 'application/octet-stream', report(1)).then((u) => (urls.push(u), u)),
      ]);
      const c = new WorkerBrowserConverter({
        ...createWasmPaths(LO_BASE),
        sofficeWasm: wasmUrl,
        sofficeData: dataUrl,
        browserWorkerJs: `${LO_BASE}browser.worker.global.js`,
        onProgress: (p) => progressSink?.({ phase: 'load', value: DOWNLOAD_SHARE + (1 - DOWNLOAD_SHARE) * clamp01(p.percent / 100) }),
      });
      await c.initialize();
      converter = c;
      window.addEventListener('pagehide', () => void disposeLibreOffice(), { once: true });
      return c;
    } finally {
      // LibreOffice đã đọc xong vào bộ nhớ của nó → thả bản blob (~250 MB)
      for (const u of urls) URL.revokeObjectURL(u);
    }
  })();
  try {
    return await starting;
  } catch (e) {
    converter = null;
    throw e;
  } finally {
    starting = null;
  }
}

/** Đã khởi động xong trong phiên này (lần chuyển tiếp theo không phải tải/khởi động lại). */
export const loReady = () => !!converter?.isReady();

/**
 * Chuyển một file Office sang PDF. Lần đầu tải + khởi động LibreOffice (có tiến độ), các lần sau dùng lại.
 * Ném lỗi nếu file hỏng, có mật khẩu, hoặc trình duyệt hết bộ nhớ.
 */
export async function convertWithLibreOffice(
  data: ArrayBuffer | Uint8Array,
  inputFormat: LoInput,
  filename: string,
  onProgress?: (p: LoProgress) => void,
): Promise<Uint8Array> {
  progressSink = onProgress ?? null;
  try {
    const c = await getConverter();
    onProgress?.({ phase: 'convert' });
    // Sao chép: bộ chuyển đổi transfer buffer sang worker, bản gốc vẫn dùng được cho chế độ nhẹ.
    const input = new Uint8Array(data instanceof Uint8Array ? data : new Uint8Array(data)).slice();
    const res = await c.convert(input, { outputFormat: 'pdf', inputFormat }, filename);
    return res.data;
  } catch (e) {
    // Worker chết (thường do hết RAM) → bỏ bộ chuyển đổi để lần sau khởi động lại từ đầu
    await disposeLibreOffice();
    throw e;
  } finally {
    progressSink = null;
  }
}

/** Giải phóng LibreOffice (worker + bộ nhớ wasm). */
export async function disposeLibreOffice(): Promise<void> {
  const c = converter;
  converter = null;
  if (c) await c.destroy().catch(() => undefined);
}

/** Đuôi file → định dạng đầu vào LibreOffice (theo loại đã nhận dạng bằng magic bytes). */
export function loInputFromKind(kind: string): LoInput | null {
  return (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'] as const).find((k) => k === kind) ?? null;
}
