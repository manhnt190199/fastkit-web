/**
 * ads.txt (chuẩn IAB): khai báo nhà xuất bản AdSense được phép bán quảng cáo trên site.
 * Chỉ có nội dung khi production + PUBLIC_ADSENSE_PUB_ID; f08c47fec0942fa0 là mã TAG cố định của Google.
 */
import type { APIRoute } from 'astro';
import { ADSENSE_PUB_ID, IS_PRODUCTION } from '@/config/site';

export const GET: APIRoute = () => {
  const body =
    IS_PRODUCTION && ADSENSE_PUB_ID
      ? `google.com, ${ADSENSE_PUB_ID}, DIRECT, f08c47fec0942fa0\n`
      : '# Chưa cấu hình nhà xuất bản quảng cáo.\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
