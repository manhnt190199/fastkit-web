/**
 * robots.txt sinh theo SITE_ENV:
 *  - staging: chặn toàn bộ (Disallow: /), KHÔNG khai báo sitemap.
 *  - production: cho phép (trừ /api/ và /quan-tri), khai báo sitemap tuyệt đối từ PUBLIC_SITE_URL.
 *    Trang tài khoản KHÔNG chặn ở đây: chúng có meta noindex, bot phải đọc được trang mới thấy noindex.
 */
import type { APIRoute } from 'astro';
import { IS_PRODUCTION, absoluteUrl } from '@/config/site';

export const GET: APIRoute = () => {
  const body = IS_PRODUCTION
    ? `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /quan-tri\n\nSitemap: ${absoluteUrl('/sitemap.xml')}\n`
    : `# Bản thử nghiệm — không cho phép index\nUser-agent: *\nDisallow: /\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
