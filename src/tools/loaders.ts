/**
 * Bảng nạp component công cụ. Mỗi công cụ là một chunk JS riêng (dynamic import) → thư viện nặng
 * (pdf.js, pdf-lib, heic…) chỉ được tải khi người dùng mở đúng công cụ đó.
 */
import type { ComponentType } from 'preact';
import type { ToolProps } from '@/ui/types';

import { LOADERS_TEXTDEV } from './extra/textdev.loaders';
import { LOADERS_IMAGE } from './extra/image.loaders';
import { LOADERS_PDF } from './extra/pdf.loaders';
import { LOADERS_CALC } from './extra/calc.loaders';
import { LOADERS_MEDIA } from './extra/media.loaders';
import { LOADERS_VECTOR } from './extra/vector.loaders';
import { LOADERS_DOCS } from './extra/docs.loaders';
import { LOADERS_FILE } from './extra/file.loaders';
import { LOADERS_FENGSHUI } from './extra/fengshui.loaders';

export type Loader = () => Promise<{ default: ComponentType<ToolProps> }>;

const BASE_LOADERS: Record<string, Loader> = {
  'merge-pdf': () => import('./pdf/merge-pdf/Tool'),
  'split-pdf': () => import('./pdf/split-pdf/Tool'),
  'compress-pdf': () => import('./pdf/compress-pdf/Tool'),
  'rotate-pdf': () => import('./pdf/rotate-pdf/Tool'),
  'reorder-pdf': () => import('./pdf/reorder-pdf/Tool'),
  'pdf-to-image': () => import('./pdf/pdf-to-image/Tool'),
  'image-to-pdf': () => import('./pdf/image-to-pdf/Tool'),
  'compress-image': () => import('./image/compress-image/Tool'),
  'convert-image': () => import('./image/convert-image/Tool'),
  'heic-to-jpg': () => import('./image/heic-to-jpg/Tool'),
  'resize-image': () => import('./image/resize-image/Tool'),
  'crop-image': () => import('./image/crop-image/Tool'),
  'remove-exif': () => import('./image/remove-exif/Tool'),
  'word-counter': () => import('./text/word-counter/Tool'),
  'case-converter': () => import('./text/case-converter/Tool'),
  'text-compare': () => import('./text/text-compare/Tool'),
  'remove-duplicate-lines': () => import('./text/remove-duplicate-lines/Tool'),
  'id-photo': () => import('./vietnam/id-photo/Tool'),
  'number-to-words': () => import('./vietnam/number-to-words/Tool'),
  'remove-accents': () => import('./vietnam/remove-accents/Tool'),
  'slug-generator': () => import('./vietnam/slug-generator/Tool'),
  'legacy-to-unicode': () => import('./vietnam/legacy-to-unicode/Tool'),
  'lunar-converter': () => import('./vietnam/lunar-converter/Tool'),
  'vietqr': () => import('./vietnam/vietqr/Tool'),
  'salary-calculator': () => import('./vietnam/salary-calculator/Tool'),
  'json-formatter': () => import('./developer/json-formatter/Tool'),
  'base64': () => import('./developer/base64/Tool'),
  'url-encode': () => import('./developer/url-encode/Tool'),
  'uuid-generator': () => import('./developer/uuid-generator/Tool'),
  'password-generator': () => import('./developer/password-generator/Tool'),
};

export const LOADERS: Record<string, Loader> = {
  ...BASE_LOADERS,
  ...LOADERS_TEXTDEV,
  ...LOADERS_IMAGE,
  ...LOADERS_PDF,
  ...LOADERS_CALC,
  ...LOADERS_MEDIA,
  ...LOADERS_VECTOR,
  ...LOADERS_DOCS,
  ...LOADERS_FILE,
  ...LOADERS_FENGSHUI,
};
