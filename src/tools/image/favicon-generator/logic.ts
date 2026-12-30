/**
 * Tạo favicon: danh sách file đầu ra, đoạn HTML và web manifest. Hàm thuần, có test.
 * Bộ mã hoá ICO dùng chung nằm ở src/lib/image/icon-formats.ts.
 */

export interface IconFile {
  name: string;
  size: number;
  /** Ảnh cho iOS: nên có nền (iOS tô đen vùng trong suốt). */
  opaque?: boolean;
}

export const PNG_FILES: IconFile[] = [
  { name: 'favicon-16x16.png', size: 16 },
  { name: 'favicon-32x32.png', size: 32 },
  { name: 'favicon-48x48.png', size: 48 },
  { name: 'apple-touch-icon.png', size: 180, opaque: true },
  { name: 'android-chrome-192x192.png', size: 192 },
  { name: 'android-chrome-512x512.png', size: 512 },
];

export const ICO_SIZES = [16, 32, 48];

export function htmlSnippet(): string {
  return [
    '<link rel="icon" href="/favicon.ico" sizes="48x48">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
  ].join('\n');
}

export function webManifest(name: string, themeColor: string, bgColor: string): string {
  const n = name.trim().slice(0, 60);
  return JSON.stringify(
    {
      name: n,
      short_name: n.slice(0, 12),
      icons: [
        { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
      theme_color: themeColor,
      background_color: bgColor,
      display: 'standalone',
    },
    null,
    2,
  );
}

/** Vùng vẽ ảnh nguồn (giữ tỉ lệ, căn giữa) trong ô vuông `size` có lề `padding` %. */
export function fitInSquare(srcW: number, srcH: number, size: number, padding: number) {
  const inner = size * (1 - (2 * Math.max(0, Math.min(40, padding))) / 100);
  const k = inner / Math.max(srcW, srcH);
  const w = srcW * k;
  const h = srcH * k;
  return { x: (size - w) / 2, y: (size - h) / 2, w, h };
}
