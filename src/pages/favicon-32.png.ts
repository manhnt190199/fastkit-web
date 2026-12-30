import type { APIRoute } from 'astro';
import { renderIcon, pngResponse } from '@/lib/og';

export const GET: APIRoute = async () => pngResponse(await renderIcon(32));
