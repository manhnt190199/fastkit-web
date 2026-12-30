/**
 * /.well-known/security.txt (RFC 9116): nơi người phát hiện lỗ hổng biết cách liên hệ.
 * Email lấy từ PUBLIC_SUPPORT_EMAIL (hoặc PUBLIC_CONTACT_EMAIL); domain từ PUBLIC_SITE_URL — không hardcode.
 * Expires: 1 năm kể từ lúc build (site build lại thường xuyên nên luôn còn hạn).
 */
import type { APIRoute } from 'astro';
import { CONTACT_EMAIL, SUPPORT_EMAIL, absoluteUrl } from '@/config/site';

export const GET: APIRoute = () => {
  const contact = SUPPORT_EMAIL || CONTACT_EMAIL;
  const expires = new Date(Date.now() + 365 * 86_400_000);
  expires.setUTCHours(0, 0, 0, 0);
  const lines = [
    ...(contact ? [`Contact: mailto:${contact}`] : []),
    `Expires: ${expires.toISOString()}`,
    'Preferred-Languages: vi, en',
    `Canonical: ${absoluteUrl('/.well-known/security.txt')}`,
  ];
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
