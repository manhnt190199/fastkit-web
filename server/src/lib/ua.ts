/** Phân loại User-Agent thô sơ (đủ cho thống kê): thiết bị, trình duyệt, hệ điều hành, bot. */

const BOT_RE =
  /bot|crawl|spider|slurp|facebookexternalhit|zalo.*link|preview|fetch|curl|wget|python-|httpclient|java\/|go-http|axios|node-fetch|headless|lighthouse|pagespeed|monitor|uptime|scan/i;

export const isBot = (ua: string) => !ua || BOT_RE.test(ua);

export function parseUa(ua: string): { device: string; browser: string; os: string } {
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iOS'
      : /Mac OS X|Macintosh/.test(ua)
        ? 'macOS'
        : /Android/.test(ua)
          ? 'Android'
          : /CrOS/.test(ua)
            ? 'ChromeOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : 'Khác';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/.test(ua)
      ? 'Opera'
      : /CocCoc|coc_coc/i.test(ua)
        ? 'Cốc Cốc'
        : /Zalo/i.test(ua)
          ? 'Zalo'
          : /FBAN|FBAV|FB_IAB/.test(ua)
            ? 'Facebook'
            : /SamsungBrowser/.test(ua)
              ? 'Samsung'
              : /Firefox|FxiOS/.test(ua)
                ? 'Firefox'
                : /Chrome|CriOS/.test(ua)
                  ? 'Chrome'
                  : /Safari/.test(ua)
                    ? 'Safari'
                    : 'Khác';
  const device = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))
    ? 'tablet'
    : /Mobi|iPhone|iPod|Android/.test(ua)
      ? 'mobile'
      : 'desktop';
  return { device, browser, os };
}

/** Tóm tắt ngắn cho danh sách phiên đăng nhập ("Chrome · Windows"). */
export const uaSummary = (ua: string) => {
  const p = parseUa(ua);
  return `${p.browser} · ${p.os}`;
};
