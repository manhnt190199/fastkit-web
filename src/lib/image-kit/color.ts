/** Chuyển đổi màu (HEX ↔ RGB ↔ HSL) — hàm thuần, có test. */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

const h2 = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');

export function rgbToHex({ r, g, b }: RGB): string {
  return `#${h2(r)}${h2(g)}${h2(b)}`.toUpperCase();
}

/** "#abc", "#AABBCC", "aabbcc" → RGB; sai định dạng → null. */
export function hexToRgb(hex: string): RGB | null {
  let s = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, (c) => c + c);
  if (!/^[0-9a-f]{6}$/i.test(s)) return null;
  const n = parseInt(s, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

/** RGB → HSL (h 0..359, s/l 0..100, làm tròn). */
export function rgbToHsl({ r, g, b }: RGB): HSL {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  const d = max - min;
  if (d > 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h: Math.round(h) % 360, s: Math.round(s * 100), l: Math.round(l * 100) };
}

export const rgbCss = ({ r, g, b }: RGB) => `rgb(${r}, ${g}, ${b})`;
export const hslCss = (c: RGB) => {
  const { h, s, l } = rgbToHsl(c);
  return `hsl(${h}, ${s}%, ${l}%)`;
};

/** Chữ đen hay trắng thì dễ đọc hơn trên nền màu này. */
export function readableInk({ r, g, b }: RGB): '#000000' | '#ffffff' {
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#000000' : '#ffffff';
}
