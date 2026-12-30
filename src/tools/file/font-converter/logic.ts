/** Logic thuần của công cụ chuyển đổi font (có test). */
import type { FontTarget } from './convert';

/** Định dạng đích mặc định theo biến thể: "ttf-woff2" → WOFF2; "woff-ttf"/"woff2-ttf" → TTF/OTF. */
export function defaultTarget(variant: string | undefined, woff2Ok: boolean): FontTarget {
  if (variant?.endsWith('-ttf')) return 'sfnt';
  if (variant?.endsWith('-woff2')) return 'woff2';
  return woff2Ok ? 'woff2' : 'woff';
}
