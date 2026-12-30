/** Icon PWA sinh từ biểu tượng thương hiệu (src/brand/marks.ts) lúc build. */
import type { APIRoute, GetStaticPaths } from 'astro';
import { renderIcon, pngResponse } from '@/lib/og';

const SIZES: Record<string, [number, number]> = {
  'icon-192': [192, 0],
  'icon-512': [512, 0],
  'maskable-512': [512, 0.12],
};

export const getStaticPaths: GetStaticPaths = () => Object.keys(SIZES).map((name) => ({ params: { name } }));

export const GET: APIRoute = async ({ params }) => {
  const [size, pad] = SIZES[params.name!]!;
  return pngResponse(await renderIcon(size, pad));
};
