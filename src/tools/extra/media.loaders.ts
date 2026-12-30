/** Công cụ nhóm "media" — bảng nạp component (gộp vào LOADERS trong ../loaders.ts). */
import type { Loader } from '../loaders';

export const LOADERS_MEDIA: Record<string, Loader> = {
  'audio-converter': () => import('../media/audio-converter/Tool'),
  'video-to-audio': () => import('../media/video-to-audio/Tool'),
  'video-converter': () => import('../media/video-converter/Tool'),
  'video-to-gif': () => import('../media/video-to-gif/Tool'),
};
