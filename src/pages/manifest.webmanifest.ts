/** Web App Manifest (PWA). Đường dẫn tương đối → không phụ thuộc domain. */
import type { APIRoute } from 'astro';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      id: '/',
      name: 'FastKit — Công cụ trực tuyến miễn phí',
      short_name: 'FastKit',
      description: 'Công cụ PDF, ảnh, văn bản xử lý ngay trên trình duyệt, không tải file lên máy chủ.',
      lang: 'vi',
      dir: 'ltr',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#FFFFFF',
      theme_color: '#C2410C',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
      shortcuts: [
        { name: 'Nén ảnh', url: '/nen-anh' },
        { name: 'Ghép PDF', url: '/ghep-pdf' },
        { name: 'Tạo mã QR chuyển khoản', url: '/tao-ma-qr-chuyen-khoan' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' } },
  );
