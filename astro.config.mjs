// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

// Đọc .env lúc build. URL site KHÔNG hardcode: luôn lấy từ PUBLIC_SITE_URL.
const env = loadEnv(process.env.NODE_ENV === 'development' ? 'development' : 'production', process.cwd(), '');
const site = env.PUBLIC_SITE_URL || 'http://localhost:4321';

export default defineConfig({
  site,
  output: 'static',
  // URL không có "/" cuối và không có ".html": /nen-anh → dist/nen-anh.html (Nginx: try_files $uri $uri.html)
  trailingSlash: 'never',
  build: {
    format: 'file',
    // CSP style-src 'self' → không cho phép <style> nội tuyến, mọi CSS phải là file riêng.
    inlineStylesheets: 'never',
  },
  compressHTML: true,
  devToolbar: { enabled: false },
  prefetch: false,
  // Tắt Shiki: nó sinh thuộc tính style="" mà CSP chặn.
  markdown: { syntaxHighlight: false },
  integrations: [preact()],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // 0 = không bao giờ nhúng asset/script dưới dạng data: hoặc nội tuyến.
      assetsInlineLimit: 0,
      sourcemap: false,
    },
    worker: { format: 'es' },
  },
});
