/**
 * Sinh ảnh Open Graph (1200×630) và icon PNG LÚC BUILD (chạy trong Node, không có trên trình duyệt).
 * satori: dựng layout → SVG; resvg: SVG → PNG. Font Nunito lấy từ @fontsource (đã tự host); logo/màu từ src/brand/marks.ts.
 */
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ICONS } from './icons';
import { BRAND, iconSvg as brandIconSvg, logoSvg } from '@/brand/marks';
import { accentParts } from '@/i18n/fmt';

type Node = { type: string; props: Record<string, unknown> };
const el = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown,
  extra: Record<string, unknown> = {},
): Node => ({
  type,
  props: { style, children, ...extra },
});

let fontsCache: Awaited<ReturnType<typeof loadFonts>> | null = null;
async function loadFonts() {
  const dir = join(process.cwd(), 'node_modules/@fontsource/nunito/files');
  // Mỗi subset một tên riêng: satori chỉ dùng font đầu tiên trong các font TRÙNG tên,
  // còn khác tên thì nó tự dùng font sau làm dự phòng cho ký tự thiếu.
  const files: [string, string, 400 | 700 | 800][] = [];
  for (const subset of ['latin', 'vietnamese', 'latin-ext'])
    for (const w of [400, 700, 800] as const)
      files.push([`nunito-${subset}-${w}-normal.woff`, `NUN-${subset}`, w]);
  return Promise.all(
    files.map(async ([f, name, weight]) => ({
      name,
      data: await readFile(join(dir, f)),
      weight,
      style: 'normal' as const,
    })),
  );
}

const TONES: Record<string, [string, string]> = {
  pdf: ['#FFE4E6', '#BE123C'],
  image: ['#EDE9FE', '#6D28D9'],
  text: ['#E0F2FE', '#0369A1'],
  vietnam: ['#FEF3C7', '#92400E'],
  developer: ['#E2E8F0', '#334155'],
  calculator: ['#D1FAE5', '#065F46'],
  fengshui: ['#FFEDD5', '#9A3412'],
  media: ['#E0E7FF', '#4338CA'],
  file: ['#CCFBF1', '#115E59'],
  home: [BRAND.soft, BRAND.primary],
};

const svgUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const LOGO_DATA_URI = svgUri(logoSvg({ text: BRAND.ink }));
const ICON_DATA_URI = svgUri(brandIconSvg());
const FONT_FAMILY = 'NUN-latin, NUN-vietnamese, NUN-latin-ext';

async function toPng(tree: Node): Promise<Uint8Array> {
  fontsCache ??= await loadFonts();
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: fontsCache });
  return new Uint8Array(new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng());
}

/** Xuống dòng sau dấu phẩy đầu tiên (giữ dấu phẩy ở cuối dòng 1), như mẫu thương hiệu. */
function splitAtComma(s: string): string[] {
  const cut = s.indexOf(', ');
  return cut > 0 ? [s.slice(0, cut + 1), s.slice(cut + 2)] : [s];
}

/**
 * Ảnh chia sẻ trang chủ — theo mẫu ảnh chia sẻ nền trắng của bộ nhận diện:
 * logo trên trái, slogan 2 dòng (chữ [nhấn] màu cam 800, còn lại 700), mô tả, biểu tượng lớn bên phải, vạch cam đáy.
 * Slogan: mỗi câu một dòng (hoặc xuống dòng sau dấu phẩy); mô tả xuống dòng sau dấu phẩy; cỡ chữ tự thu nhỏ khi dòng dài (VD bản tiếng Anh).
 */
/** Slogan nhiều câu ("A. B. C.") → mỗi câu một dòng; một câu → xuống dòng sau dấu phẩy. */
function sloganLines(s: string): string[] {
  const sentences = s.split(/(?<=[.!?]\]?)\s+/).filter(Boolean);
  return sentences.length > 1 ? sentences : splitAtComma(s);
}

export async function renderHomeOg(slogan: string, subtitle: string): Promise<Uint8Array> {
  const lines = sloganLines(slogan);
  const subLines = splitAtComma(subtitle);
  const longest = Math.max(...lines.map((l) => l.replace(/[[\]]/g, '').length));
  // Mẫu: 96px cho dòng ~14 ký tự trong khung chữ ~700px.
  // 3 dòng trở lên → trần 84px để khối chữ không sát logo.
  const size = Math.min(lines.length > 2 ? 84 : 96, Math.floor((96 * 15) / longest));
  // Căn giữa khối chữ theo chiều dọc, giữa logo (đáy y≈116) và vạch cam (y=614).
  const blockH = lines.length * size * 1.17 + 28 + subLines.length * 35 * 1.32;
  const top = Math.round(116 + (498 - blockH) / 2);
  const tree = el(
    'div',
    {
      width: 1200,
      height: 630,
      display: 'flex',
      position: 'relative',
      background: '#FFFFFF',
      fontFamily: FONT_FAMILY,
      color: BRAND.ink,
    },
    [
      el('img', { position: 'absolute', top: 56, left: 72, width: 235, height: 60 }, undefined, {
        src: LOGO_DATA_URI,
        width: 235,
        height: 60,
      }),
      el(
        'div',
        { position: 'absolute', left: 72, top, width: 720, display: 'flex', flexDirection: 'column' },
        [
          ...lines.map((line) =>
            el(
              'div',
              { display: 'flex', fontSize: size, lineHeight: 1.17, fontWeight: 700, letterSpacing: -0.5 },
              accentParts(line).map((p) =>
                el(
                  'span',
                  p.accent
                    ? { fontWeight: 800, color: BRAND.primary, whiteSpace: 'pre' }
                    : { whiteSpace: 'pre' },
                  p.text,
                ),
              ),
            ),
          ),
          el(
            'div',
            {
              display: 'flex',
              flexDirection: 'column',
              fontSize: 35,
              lineHeight: 1.32,
              color: BRAND.muted,
              marginTop: 28,
            },
            subLines.map((l) => el('div', {}, l)),
          ),
        ],
      ),
      el('img', { position: 'absolute', left: 800, top: 190, width: 360, height: 360 }, undefined, {
        src: ICON_DATA_URI,
        width: 360,
        height: 360,
      }),
      el('div', {
        position: 'absolute',
        left: 0,
        bottom: 0,
        width: 1200,
        height: 16,
        background: BRAND.orange,
      }),
    ],
  );
  return toPng(tree);
}

function iconSvg(name: string, color: string, size: number): Node {
  return {
    type: 'svg',
    props: {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      children: (ICONS[name] ?? ICONS.file!).map((d) => ({ type: 'path', props: { d } })),
    },
  };
}

export interface OgInput {
  title: string;
  subtitle: string;
  tone: keyof typeof TONES | string;
  icon: string;
  footer: string;
}

/** Ký tự font không có (VD "↔") → thay bằng ký tự gần nghĩa để không bị trống. */
const fixGlyphs = (s: string) => s.replace(/\s*↔\s*/g, ' – ');

export async function renderOg(raw: OgInput): Promise<Uint8Array> {
  const input = { ...raw, title: fixGlyphs(raw.title), subtitle: fixGlyphs(raw.subtitle) };
  const [bg, fg] = TONES[input.tone] ?? TONES.home!;
  const tree = el(
    'div',
    {
      // satori dùng content-box: width/height KHÔNG gồm padding → trừ padding để tổng đúng 1200×630.
      width: 1200 - 72 * 2,
      height: 630 - 120 - 110,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      padding: '120px 72px 110px',
      background: '#FFFFFF',
      fontFamily: FONT_FAMILY,
      color: BRAND.ink,
      position: 'relative',
    },
    [
      el('div', { position: 'absolute', top: 52, left: 72, display: 'flex' }, [
        el('img', { width: 282, height: 72 }, undefined, { src: LOGO_DATA_URI, width: 282, height: 72 }),
      ]),
      el('div', { display: 'flex', alignItems: 'center', gap: 40 }, [
        el(
          'div',
          {
            width: 168,
            height: 168,
            borderRadius: 40,
            background: bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          },
          [iconSvg(input.icon, fg, 96)],
        ),
        el('div', { display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 840 }, [
          el(
            'div',
            {
              fontSize: input.title.length > 28 ? 56 : 68,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: -1.5,
            },
            input.title,
          ),
          el(
            'div',
            { fontSize: input.subtitle.length > 90 ? 26 : 30, color: BRAND.muted, lineHeight: 1.35 },
            input.subtitle,
          ),
        ]),
      ]),
      el(
        'div',
        {
          position: 'absolute',
          bottom: 52,
          left: 72,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          fontSize: 26,
          color: '#15803D',
          fontWeight: 800,
        },
        [iconSvg('shield', '#15803D', 32), el('span', {}, input.footer)],
      ),
      el('div', {
        position: 'absolute',
        left: 0,
        bottom: 0,
        width: 1200,
        height: 16,
        background: BRAND.orange,
      }),
    ],
  );
  return toPng(tree);
}

/**
 * Vẽ biểu tượng thương hiệu ra PNG ở kích thước `size`.
 * `padding` (0..0.5) > 0 → đặt biểu tượng trên nền kín màu `background` (icon "maskable" của Android,
 * apple-touch-icon — iOS tô đen phần trong suốt).
 */
export async function renderIcon(size: number, padding = 0, background = '#FFFFFF'): Promise<Uint8Array> {
  let svg = brandIconSvg();
  if (padding > 0) {
    const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    const s = 32 * (1 - 2 * padding);
    const o = 32 * padding;
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${background}"/><g transform="translate(${o} ${o}) scale(${s / 32})">${inner}</g></svg>`;
  }
  return new Uint8Array(new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng());
}

export function pngResponse(data: Uint8Array): Response {
  return new Response(data as BodyInit, { headers: { 'Content-Type': 'image/png' } });
}
