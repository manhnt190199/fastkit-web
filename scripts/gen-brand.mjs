#!/usr/bin/env node
/**
 * Xuất bộ nhận diện từ src/brand/marks.ts:
 *   public/favicon.svg            — biểu tượng màu (favicon + nguồn cho icon PNG/PWA)
 *   docs/brand/*.svg              — logo màu, logo nền sáng/tối, bản đơn sắc, biểu tượng
 *   docs/brand/fastkit-brand.json — màu, font, SVG (bản bàn giao dạng máy đọc được)
 * Chạy: node scripts/gen-brand.mjs   (Node ≥ 23.6 tự bỏ kiểu TypeScript khi import .ts)
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BRAND, iconSvg, logoSvg } from '../src/brand/marks.ts';

const root = process.cwd();
const out = join(root, 'docs/brand');
await mkdir(out, { recursive: true });

const files = {
  'icon.svg': iconSvg(),
  'icon-mono.svg': iconSvg({ mono: true }),
  'logo.svg': logoSvg(),
  'logo-light.svg': logoSvg({ text: BRAND.ink }),
  'logo-dark.svg': logoSvg({ text: BRAND.inkDark }),
  'mono.svg': logoSvg({ mono: true }),
};
for (const [name, svg] of Object.entries(files)) await writeFile(join(out, name), svg + '\n');
await writeFile(join(root, 'public/favicon.svg'), files['icon.svg'] + '\n');

const brand = {
  name: 'FastKit',
  // Nguồn chạy thật của slogan: src/i18n/{vi,en}.ts (home.slogan; [ngoặc] = chữ nhấn màu primary, weight 800).
  slogan: { vi: 'Nhanh chóng. Miễn phí. Riêng tư.', en: 'Fast. Free. Private.' },
  description: {
    vi: 'Công cụ trực tuyến, xử lý 100% trên trình duyệt.',
    en: 'Online tools, processed 100% in your browser.',
  },
  // Design system 2026-12 (docs/REDESIGN-2026-12.md). Nguồn chạy thật: biến CSS trong src/styles/global.css.
  fonts: {
    heading: { family: 'Inter', weights: [600, 700] },
    body: { family: 'Inter', weights: [400, 500, 600] },
    // Vẽ chữ lên canvas/PDF (VietQR, watermark, sửa PDF…) và ảnh chia sẻ OG.
    canvasAndPdf: { family: 'Nunito', weights: [400, 600, 700, 800] },
  },
  colors: {
    light: {
      bg: '#FAFAF9',
      surface: '#FFFFFF',
      surface2: '#F4F3F1',
      border: '#E7E5E4',
      borderStrong: '#D6D3D1',
      field: '#8F8A84',
      ink: '#1C1917',
      inkMuted: '#57534E',
      primary: '#C2410C',
      primaryHover: '#A8360A',
      primarySoft: '#FFF4ED',
      accent: '#EA580C',
      success: '#15803D',
      warning: '#A16207',
      error: '#B91C1C',
    },
    dark: {
      bg: '#0F0D0C',
      surface: '#1A1715',
      surface2: '#262220',
      border: '#2E2A27',
      borderStrong: '#3D3834',
      field: '#7A736C',
      ink: '#FAFAF9',
      inkMuted: '#A8A29E',
      primary: '#FB923C',
      primaryHover: '#FDBA74',
      primarySoft: '#2A170C',
      accent: '#F97316',
      success: '#4ADE80',
      warning: '#FBBF24',
      error: '#F87171',
    },
  },
  logoSvg: files['logo.svg'],
  iconSvg: files['icon.svg'],
  monoSvg: files['mono.svg'],
};
await writeFile(join(out, 'fastkit-brand.json'), JSON.stringify(brand, null, 2) + '\n');
console.log(
  `gen-brand: ${Object.keys(files).length} SVG + fastkit-brand.json → docs/brand, favicon → public/`,
);
