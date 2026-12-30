/**
 * Gọi API tài khoản (cùng origin, cookie phiên httpOnly do trình duyệt tự gửi).
 * Chỉ gửi dữ liệu tài khoản (email, mật khẩu, id công cụ) — KHÔNG BAO GIỜ gửi file hay nội dung người dùng.
 */
export interface ApiUser {
  id: number;
  email: string;
  emailVerified: boolean;
  name: string;
  avatarUrl: string | null;
  role: 'user' | 'admin';
  plan: 'free' | 'pro';
  locale: string;
  hasPassword: boolean;
  hasGoogle: boolean;
  createdAt: number;
}

export type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; status: number; error: string };

export async function api<T = Record<string, unknown>>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: body === undefined ? { accept: 'application/json' } : { accept: 'application/json', 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, status: 0, error: 'NETWORK' };
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* không phải JSON (VD 502 HTML) */
  }
  if (res.ok) {
    // 2xx nhưng không phải JSON object (VD trang HTML của proxy/CDN trả 200) → coi là lỗi, không để nơi gọi
    // đọc r.data.user trên null rồi kẹt ở "Đang tải…".
    if (!data || typeof data !== 'object') return { ok: false, status: res.status, error: 'BAD_RESPONSE' };
    return { ok: true, status: res.status, data: data as T };
  }
  const code = data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string' ? (data as { error: string }).error : '';
  return { ok: false, status: res.status, error: code || (res.status === 429 ? 'RATE_LIMITED' : res.status >= 500 ? 'SERVER_ERROR' : 'BAD_REQUEST') };
}

/** Đường dẫn quay lại sau đăng nhập: chỉ path nội bộ (giống kiểm tra phía server). */
export function safeReturn(v: string | null | undefined, fallback: string): string {
  if (!v || v.length > 300) return fallback;
  return /^\/(?![/\\])[A-Za-z0-9._~\-/%?=&]*$/.test(v) ? v : fallback;
}
