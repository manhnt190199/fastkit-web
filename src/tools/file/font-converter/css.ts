/** Sinh đoạn CSS @font-face sẵn dùng cho font web. */
import type { FontInfo } from './info';

export type WebFormat = 'woff2' | 'woff' | 'truetype' | 'opentype';

/** Chuỗi an toàn trong CSS '...': bỏ ký tự điều khiển, escape \ và '. */
export function cssString(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function fontFaceCss(info: FontInfo, files: { name: string; format: WebFormat }[], fallbackFamily: string): string {
  const family = cssString(info.family || fallbackFamily);
  const src = files.map((f) => `url('${cssString(encodeURI(f.name))}') format('${f.format}')`).join(',\n       ');
  return [
    '@font-face {',
    `  font-family: '${family}';`,
    `  src: ${src};`,
    `  font-weight: ${info.weight};`,
    `  font-style: ${info.italic ? 'italic' : 'normal'};`,
    '  font-display: swap;',
    '}',
  ].join('\n');
}
