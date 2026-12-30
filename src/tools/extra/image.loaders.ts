/** Công cụ nhóm "image" — bảng nạp component (gộp vào LOADERS trong ../loaders.ts). */
import type { Loader } from '../loaders';

export const LOADERS_IMAGE: Record<string, Loader> = {
  'rotate-flip-image': () => import('../image/rotate-flip-image/Tool'),
  'image-filters': () => import('../image/image-filters/Tool'),
  'watermark-image': () => import('../image/watermark-image/Tool'),
  'add-text-to-image': () => import('../image/add-text-to-image/Tool'),
  'image-border': () => import('../image/image-border/Tool'),
  'circle-crop': () => import('../image/circle-crop/Tool'),
  'merge-images': () => import('../image/merge-images/Tool'),
  'split-image': () => import('../image/split-image/Tool'),
  'favicon-generator': () => import('../image/favicon-generator/Tool'),
  'image-to-ico': () => import('../image/image-to-ico/Tool'),
  'image-to-base64': () => import('../image/image-to-base64/Tool'),
  'exif-viewer': () => import('../image/exif-viewer/Tool'),
  'color-picker-image': () => import('../image/color-picker-image/Tool'),
  'blur-region': () => import('../image/blur-region/Tool'),
  'social-image-resizer': () => import('../image/social-image-resizer/Tool'),
  'remove-white-background': () => import('../image/remove-white-background/Tool'),
  'svg-to-png': () => import('../image/svg-to-png/Tool'),
  'gif-maker': () => import('../image/gif-maker/Tool'),
};
