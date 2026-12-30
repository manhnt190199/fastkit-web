/**
 * /favicon.ico (16, 32, 48 px) sinh từ biểu tượng thương hiệu lúc build.
 * Google Tìm kiếm và nhiều công cụ vẫn gọi thẳng /favicon.ico; Google yêu cầu icon là bội số của 48 px.
 */
import type { APIRoute } from 'astro';
import { renderIcon } from '@/lib/og';
import { encodeIco } from '@/lib/image/icon-formats';

export const GET: APIRoute = async () => {
  const sizes = [16, 32, 48];
  const pngs = await Promise.all(sizes.map((s) => renderIcon(s)));
  const ico = encodeIco(sizes.map((size, i) => ({ size, data: pngs[i]! })));
  return new Response(ico as BodyInit, { headers: { 'Content-Type': 'image/x-icon' } });
};
