/** Mã hoá / giải mã URL (percent-encoding) và phân tích URL. Hàm thuần, chạy được trong Node. */

export type UrlMode = 'component' | 'full' | 'decode';

export type UrlResult =
  | { ok: true; text: string }
  | { ok: false; code: 'badPercent' | 'badUtf8' | 'loneSurrogate'; pos?: number; snippet?: string };

/** encodeURIComponent: mã hoá cả / ? & = # … (dùng cho giá trị tham số). encodeURI: giữ cấu trúc URL. */
export function encodeUrl(s: string, mode: 'component' | 'full'): UrlResult {
  try {
    return { ok: true, text: mode === 'component' ? encodeURIComponent(s) : encodeURI(s) };
  } catch {
    // URIError: chuỗi chứa nửa cặp surrogate (ký tự Unicode hỏng)
    return { ok: false, code: 'loneSurrogate' };
  }
}

/**
 * Giải mã percent-encoding. Báo vị trí khi gặp "%" không theo sau bởi 2 chữ số hex,
 * hoặc chuỗi byte %XX không phải UTF-8 hợp lệ.
 * @param plusAsSpace coi "+" là dấu cách (dữ liệu form application/x-www-form-urlencoded)
 */
export function decodeUrl(s: string, plusAsSpace = false): UrlResult {
  const src = plusAsSpace ? s.replace(/\+/g, ' ') : s;
  const bad = /%(?![0-9a-fA-F]{2})/.exec(src);
  if (bad)
    return { ok: false, code: 'badPercent', pos: bad.index, snippet: src.slice(bad.index, bad.index + 3) };
  try {
    return { ok: true, text: decodeURIComponent(src) };
  } catch {
    // Tìm cụm %XX liên tiếp đầu tiên không giải mã được.
    const re = /(?:%[0-9a-fA-F]{2})+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src))) {
      try {
        decodeURIComponent(m[0]);
      } catch {
        return { ok: false, code: 'badUtf8', pos: m.index, snippet: m[0].slice(0, 24) };
      }
    }
    return { ok: false, code: 'badUtf8' };
  }
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export interface UrlParts {
  href: string;
  protocol: string;
  username: string;
  password: string;
  hostname: string;
  port: string;
  origin: string;
  pathname: string;
  pathnameDecoded: string;
  search: string;
  hash: string;
  hashDecoded: string;
  params: [string, string][];
  /** true nếu người dùng không ghi giao thức và công cụ đã tự thêm https:// để phân tích. */
  assumedScheme: boolean;
}

/** Phân tích URL bằng API URL chuẩn của trình duyệt. Trả null nếu không phải URL hợp lệ. */
export function parseUrl(input: string): UrlParts | null {
  const s = input.trim();
  if (!s) return null;
  let url: URL | null = null;
  let assumedScheme = false;
  try {
    url = new URL(s);
  } catch {
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s) && /^[^\s/?#]+\.[^\s/?#]+/.test(s)) {
      try {
        url = new URL(`https://${s}`);
        assumedScheme = true;
      } catch {
        url = null;
      }
    }
  }
  if (!url) return null;
  return {
    href: url.href,
    protocol: url.protocol,
    username: safeDecode(url.username),
    password: safeDecode(url.password),
    hostname: url.hostname,
    port: url.port,
    origin: url.origin,
    pathname: url.pathname,
    pathnameDecoded: safeDecode(url.pathname),
    search: url.search,
    hash: url.hash,
    hashDecoded: safeDecode(url.hash),
    params: [...url.searchParams.entries()],
    assumedScheme,
  };
}
