/**
 * Cấu hình site đọc từ biến môi trường lúc build.
 * KHÔNG hardcode domain/IP ở bất kỳ đâu khác: mọi URL tuyệt đối phải đi qua absoluteUrl().
 * (scripts/check-hardcoded-hosts.mjs sẽ báo lỗi nếu phát hiện.)
 */

export type SiteEnv = 'staging' | 'production';

const rawUrl = (import.meta.env.PUBLIC_SITE_URL as string | undefined) ?? '';
const rawEnv = (import.meta.env.SITE_ENV as string | undefined) ?? '';

/** Thiếu hoặc sai giá trị → coi là staging (mặc định an toàn: noindex). */
export const SITE_ENV: SiteEnv = rawEnv.trim() === 'production' ? 'production' : 'staging';
export const IS_PRODUCTION = SITE_ENV === 'production';

function parseSiteUrl(value: string): URL {
  const v = value.trim().replace(/\/+$/, '');
  if (!v) {
    if (IS_PRODUCTION) throw new Error('[site] SITE_ENV=production nhưng thiếu PUBLIC_SITE_URL.');
    return new URL('http://localhost:4321');
  }
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    throw new Error(`[site] PUBLIC_SITE_URL không hợp lệ: "${v}"`);
  }
  if (u.pathname !== '/' || u.search || u.hash) {
    throw new Error('[site] PUBLIC_SITE_URL chỉ được gồm scheme + host (+ port), không có đường dẫn.');
  }
  if (IS_PRODUCTION) {
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname) || u.hostname.startsWith('[');
    if (u.protocol !== 'https:') throw new Error('[site] Production bắt buộc PUBLIC_SITE_URL dùng https://');
    if (isIp) throw new Error('[site] Production không được dùng địa chỉ IP làm PUBLIC_SITE_URL.');
    if (u.hostname.startsWith('www.')) throw new Error('[site] Host chuẩn là không có "www".');
  }
  return u;
}

export const SITE_URL = parseSiteUrl(rawUrl);
/** Ví dụ: "https://example.com" (không có "/" cuối). */
export const SITE_ORIGIN = SITE_URL.origin;

export const SITE_NAME = 'FastKit';

/** Biến URL tương đối ("/nen-anh") thành tuyệt đối dựa trên PUBLIC_SITE_URL. */
export function absoluteUrl(path: string): string {
  if (!path.startsWith('/')) throw new Error(`absoluteUrl cần đường dẫn bắt đầu bằng "/": ${path}`);
  return path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
}

const trim = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export const GOOGLE_SITE_VERIFICATION = trim(import.meta.env.PUBLIC_GOOGLE_SITE_VERIFICATION);
export const BING_SITE_VERIFICATION = trim(import.meta.env.PUBLIC_BING_SITE_VERIFICATION);

/**
 * Mã nhà xuất bản AdSense ("pub-…" hoặc "ca-pub-…"). Chỉ dùng cho thẻ meta xác minh và ads.txt —
 * KHÔNG tải script quảng cáo nào. Trả "" nếu chưa đặt; sai dạng → dừng build.
 */
export function parseAdsensePubId(v: unknown): string {
  const s = trim(v).replace(/^ca-/, '');
  if (!s) return '';
  if (!/^pub-\d{10,20}$/.test(s)) throw new Error(`PUBLIC_ADSENSE_PUB_ID sai dạng (VD: pub-1234567890123456): "${s}"`);
  return s;
}
export const ADSENSE_PUB_ID = parseAdsensePubId(import.meta.env.PUBLIC_ADSENSE_PUB_ID);
const email = (name: string, v: unknown) => {
  const s = trim(v);
  if (s && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(s)) throw new Error(`${name} không phải địa chỉ email hợp lệ: "${s}"`);
  return s;
};
/** Email liên hệ chung (trang Giới thiệu/Quyền riêng tư, chân trang). */
export const CONTACT_EMAIL = email('PUBLIC_CONTACT_EMAIL', import.meta.env.PUBLIC_CONTACT_EMAIL);
/** Email hỗ trợ kỹ thuật / tài khoản. */
export const SUPPORT_EMAIL = email('PUBLIC_SUPPORT_EMAIL', import.meta.env.PUBLIC_SUPPORT_EMAIL);

/** Link nhóm hỗ trợ Zalo (https). Để trống = không hiện nút Zalo. */
export const ZALO_URL = (() => {
  const s = trim(import.meta.env.PUBLIC_ZALO_URL);
  if (!s) return '';
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new Error(`PUBLIC_ZALO_URL không phải URL hợp lệ: "${s}"`);
  }
  if (u.protocol !== 'https:') throw new Error('PUBLIC_ZALO_URL phải bắt đầu bằng https://');
  return u.href;
})();

/** Ngày build (YYYY-MM-DD), dùng cho trang không có ngày cập nhật riêng. */
export const BUILD_DATE = new Date().toISOString().slice(0, 10);
