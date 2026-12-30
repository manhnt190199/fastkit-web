import type { APIRoute } from 'astro';
import { renderIcon, pngResponse } from '@/lib/og';

// iOS tự bo góc → dùng nền kín (padding nhỏ)
export const GET: APIRoute = async () => pngResponse(await renderIcon(180, 0.08));
