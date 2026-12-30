/**
 * Thống kê KHÔNG cookie gửi về chính máy chủ FastKit (/api/e) bằng navigator.sendBeacon.
 * Chỉ gửi: đường dẫn trang (không query/hash), tên miền giới thiệu, id công cụ, loại thao tác
 * (VD "download"), và với lỗi: tên + thông báo lỗi đã lược bỏ phần trong ngoặc kép.
 * KHÔNG gửi file, nội dung, tên file hay dữ liệu người dùng nhập. Không định danh người dùng.
 */
const ENDPOINT = '/api/e';

function send(payload: Record<string, string>) {
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon?.(ENDPOINT, body)) return;
    void fetch(ENDPOINT, { method: 'POST', body, keepalive: true, credentials: 'same-origin', headers: { 'content-type': 'text/plain' } }).catch(
      () => {},
    );
  } catch {
    /* thống kê không bao giờ được làm hỏng trang */
  }
}

const currentTool = () => document.getElementById('tool-root')?.dataset.tool ?? '';

export function trackPageview(): void {
  const tool = currentTool();
  send({ t: 'pageview', p: location.pathname, r: document.referrer, ...(tool ? { tool } : {}) });
}

/** Người dùng hoàn tất 1 thao tác trong công cụ (tải kết quả, sao chép…). action: [a-z0-9_-]{1,32}. */
const lastAction = new Map<string, number>();
export function trackToolAction(action: string): void {
  const tool = currentTool();
  if (!tool) return;
  // Bấm liên tục (VD tải từng file) chỉ tính 1 lần mỗi 10 giây.
  const now = Date.now();
  if (now - (lastAction.get(action) ?? 0) < 10_000) return;
  lastAction.set(action, now);
  send({ t: 'tool', p: location.pathname, tool, d: action });
}

/**
 * Lược thông báo lỗi để chắc chắn không chứa nội dung người dùng: bỏ phần trong ngoặc kép/đơn,
 * bỏ URL blob:/data:, cắt 200 ký tự.
 */
export function scrubError(name: string, message: string): string {
  const msg = message
    .replace(/"[^"]*"|'[^']*'|“[^”]*”|`[^`]*`/g, '"…"')
    .replace(/\b(blob|data|file):[^\s)]+/gi, '$1:…')
    .replace(/\s+/g, ' ')
    .slice(0, 200);
  return `${name || 'Error'}: ${msg}`.slice(0, 280);
}

let errorCount = 0;
export function trackError(name: string, message: string, where = ''): void {
  if (++errorCount > 5) return; // tối đa 5 lỗi mỗi lần mở trang
  const tool = currentTool();
  send({ t: 'error', p: location.pathname, d: scrubError(name, message) + (where ? ` @${where}` : ''), ...(tool ? { tool } : {}) });
}

/**
 * Script do lớp chống DDoS/CDN (Oneshield của iNET) tự chèn vào trang, phục vụ dưới cùng tên miền
 * (/_rum/beacon.js, /_osh-cs/widget.js…). Không phải mã của FastKit → lỗi của chúng không ghi nhận.
 */
const INJECTED_PATH = /^\/(?:_rum|_osh-[\w-]+|cdn-cgi)\//;

/**
 * Chỉ báo lỗi phát sinh từ file JS của chính site. Bỏ qua:
 * - "Script error." không kèm đối tượng lỗi: trình duyệt che lỗi của script khác nguồn hoặc mã do ứng dụng
 *   chèn vào (trình duyệt trong app Facebook, extension) — không có thông tin gì để sửa.
 * - Lỗi gắn với chính trang HTML (VD "@/:1"): CSP chặn script nội tuyến nên mã của site luôn nằm trong file .js;
 *   lỗi kiểu này là mã do app chèn vào trang (VD trình duyệt Zalo gọi biến zaloJSV2).
 * - Lỗi từ file của tên miền khác (extension trình duyệt…).
 */
export function isOwnScriptError(message: string, filename: string, hasError: boolean, origin: string): boolean {
  if (!hasError && /^(Uncaught )?Script error\.?$/i.test(message.trim())) return false;
  if (!filename) return true;
  if (!filename.startsWith(origin)) return false;
  try {
    const path = new URL(filename).pathname;
    return /\.m?js$/.test(path) && !INJECTED_PATH.test(path);
  } catch {
    return false;
  }
}


/**
 * Promise bị từ chối có phải từ mã của site không. Extension trình duyệt (ví MetaMask, trình chặn quảng cáo…)
 * chạy mã ngay trong trang nên lỗi của chúng cũng tới đây. Bỏ qua khi:
 * - stack trỏ tới file extension (chrome-extension://, moz-extension://, safari-web-extension://…);
 * - stack có đường dẫn file nhưng không file nào thuộc site;
 * - thông báo là lỗi kết nối ví tiền điện tử (MetaMask…): FastKit không dùng ví nào.
 * Không có stack (VD reject bằng chuỗi) → vẫn báo, vì không phân biệt được.
 */
export function isOwnRejection(message: string, stack: string, origin: string): boolean {
  if (/MetaMask|ethereum|web3/i.test(message)) return false;
  if (/\b(?:chrome|moz|safari-web|ms-browser)-extension:\/\/|webkit-masked-url:\/\//i.test(stack)) return false;
  // Khung wasm:// (thư viện wasm của chính site) không cho biết nguồn → không tính.
  const urls = (stack.match(/\b[a-z][a-z0-9+.-]*:\/\/[^\s)]+/gi) ?? []).filter((u) => !/^wasm:/i.test(u));
  const own = urls.filter((u) => u.startsWith(origin) && !INJECTED_PATH.test(u.slice(origin.length)));
  if (urls.length && !own.length) return false;
  return true;
}

/** Bắt lỗi JavaScript chưa xử lý (chỉ lỗi từ file của chính site). */
export function installErrorTracking(): void {
  window.addEventListener('error', (e) => {
    const file = typeof e.filename === 'string' ? e.filename : '';
    const msg = typeof e.message === 'string' ? e.message : '';
    if (!isOwnScriptError(msg, file, e.error instanceof Error, location.origin)) return;
    const err = e.error instanceof Error ? e.error : null;
    const where = file ? `${new URL(file).pathname}:${e.lineno}` : '';
    trackError(err?.name ?? 'Error', err?.message ?? String(e.message ?? ''), where);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r: unknown = e.reason;
    if (r instanceof Error) {
      if (!isOwnRejection(r.message, typeof r.stack === 'string' ? r.stack : '', location.origin)) return;
      trackError(r.name, r.message, 'promise');
    }
    // Lý do không phải Error và rỗng (undefined, null, Event…): mã của FastKit luôn ném Error có thông báo,
    // loại này đến từ script chèn vào trang (trình duyệt trong app, extension…) và không có gì để lần theo.
    else if (typeof r === 'string' && r.trim()) trackError('UnhandledRejection', r, 'promise');
  });
}
