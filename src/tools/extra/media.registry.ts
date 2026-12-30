/**
 * Công cụ nhóm "media" (âm thanh & video) — xử lý bằng Mediabunny (MPL-2.0) + WebCodecs của trình duyệt.
 * File không rời máy người dùng. Mục registry (gộp vào TOOLS trong ../registry.ts). Chỉ import KIỂU từ ../registry.
 */
import type { FileKind, Tool } from '../registry';

const D = '2026-12-09';
const AUDIO: FileKind[] = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'opus', 'flac'];
const VIDEO: FileKind[] = ['mp4', 'mov', 'webm', 'mkv'];
const pair = (from: string, to: string) => ({
  key: `${from}-${to}`,
  slug: { vi: `${from}-sang-${to}`, en: `${from}-to-${to}` },
  label: { vi: `${from.toUpperCase()} → ${to.toUpperCase()}`, en: `${from.toUpperCase()} → ${to.toUpperCase()}` },
});

export const TOOLS_MEDIA: Tool[] = [
  {
    id: 'audio-converter',
    category: 'media',
    icon: 'md-audio',
    slug: { vi: 'chuyen-doi-am-thanh', en: 'audio-converter' },
    name: { vi: 'Chuyển đổi âm thanh', en: 'Audio converter' },
    short: {
      vi: 'Đổi MP3, M4A, WAV, OGG, OPUS, FLAC qua lại ngay trên máy bạn.',
      en: 'Convert between MP3, M4A, WAV, OGG, OPUS and FLAC on your device.',
    },
    keywords: {
      vi: ['doi duoi am thanh', 'chuyen nhac', 'doi file mp3', 'chuyen file ghi am', 'doi dinh dang am thanh', 'm4a mp3', 'wav mp3', 'ogg mp3'],
      en: ['audio converter', 'convert to mp3', 'm4a to mp3', 'wav to mp3', 'ogg to mp3', 'opus to mp3', 'mp3 to wav'],
    },
    accepts: [...AUDIO, 'webm'],
    updated: D,
    related: ['video-to-audio', 'video-converter'],
    variants: [
      pair('m4a', 'mp3'),
      pair('wav', 'mp3'),
      pair('mp3', 'wav'),
      pair('ogg', 'mp3'),
      pair('opus', 'mp3'),
      pair('mp3', 'ogg'),
    ],
  },
  {
    id: 'video-to-audio',
    category: 'media',
    icon: 'md-extract',
    slug: { vi: 'tach-am-thanh-tu-video', en: 'extract-audio-from-video' },
    name: { vi: 'Tách âm thanh từ video', en: 'Extract audio from video' },
    short: {
      vi: 'Lấy nhạc, lời thoại từ video MP4, MOV thành file MP3, WAV, M4A.',
      en: 'Pull music or speech out of MP4/MOV video as MP3, WAV or M4A.',
    },
    keywords: {
      vi: ['tach nhac tu video', 'lay am thanh video', 'video sang mp3', 'chuyen video thanh nhac', 'mp4 mp3', 'mov mp3'],
      en: ['video to mp3', 'extract audio', 'mp4 to mp3', 'mov to mp3', 'mp4 to wav', 'rip audio from video'],
    },
    accepts: VIDEO,
    updated: D,
    related: ['audio-converter', 'video-converter', 'video-to-gif'],
    variants: [pair('mp4', 'mp3'), pair('mp4', 'wav'), pair('mov', 'mp3')],
  },
  {
    id: 'video-converter',
    category: 'media',
    icon: 'md-video',
    slug: { vi: 'chuyen-doi-video', en: 'video-converter' },
    name: { vi: 'Chuyển đổi video', en: 'Video converter' },
    short: {
      vi: 'Đổi MOV, WEBM, MKV sang MP4 (và ngược lại), giảm độ phân giải.',
      en: 'Convert MOV, WEBM and MKV to MP4 (and back), optionally downscale.',
    },
    keywords: {
      vi: ['doi duoi video', 'chuyen video iphone', 'mov sang mp4', 'doi dinh dang video', 'nen video', 'webm mp4'],
      en: ['video converter', 'mov to mp4', 'webm to mp4', 'mkv to mp4', 'convert iphone video'],
    },
    accepts: VIDEO,
    updated: D,
    related: ['video-to-audio', 'video-to-gif'],
    variants: [pair('mov', 'mp4'), pair('webm', 'mp4')],
  },
  {
    id: 'video-to-gif',
    category: 'media',
    icon: 'md-gif',
    slug: { vi: 'video-sang-gif', en: 'video-to-gif' },
    name: { vi: 'Video sang GIF', en: 'Video to GIF' },
    short: {
      vi: 'Cắt một đoạn video MP4, MOV thành ảnh GIF động, chọn tốc độ và cỡ.',
      en: 'Turn a clip of an MP4/MOV video into an animated GIF.',
    },
    keywords: {
      vi: ['tao gif tu video', 'cat video thanh gif', 'mp4 sang gif', 'anh dong tu video'],
      en: ['video to gif', 'mp4 to gif', 'mov to gif', 'make gif from video'],
    },
    accepts: VIDEO,
    updated: D,
    related: ['gif-maker', 'video-converter'],
    variants: [pair('mp4', 'gif')],
  },
];
