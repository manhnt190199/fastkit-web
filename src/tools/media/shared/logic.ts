/**
 * Hàm thuần dùng chung cho nhóm công cụ âm thanh & video (test được trong Node, không đụng tới DOM/WebCodecs).
 */
import { splitExt, sanitizeFilename } from '@/lib/security/filename';

export type Locale = 'vi' | 'en';

const MB = 1024 * 1024;
const GB = 1024 * MB;

/**
 * Giới hạn dung lượng file đầu vào. File được ĐỌC DẦN (BlobSource) nên có thể lớn hơn giới hạn chung 100 MB,
 * nhưng file kết quả nằm trong bộ nhớ trình duyệt cho tới khi tải về.
 */
export const MEDIA_LIMITS = {
  /** Chuyển đổi âm thanh (mỗi file). */
  audioBytes: 1 * GB,
  /** Tách âm thanh từ video: kết quả chỉ là âm thanh nên nhỏ. */
  extractBytes: 2 * GB,
  /** Chuyển đổi video: kết quả có thể lớn gần bằng file gốc. */
  videoBytes: 1 * GB,
  /** Video → GIF: chỉ đọc một đoạn ngắn. */
  gifBytes: 2 * GB,
  /** Trên ngưỡng này hiện cảnh báo bộ nhớ (kết quả giữ trong RAM). */
  warnBytes: 500 * MB,
  /** Cách giải mã dự phòng (Web Audio) phải đọc cả file vào RAM → chỉ dùng cho file nhỏ hơn. */
  webAudioFallbackBytes: 200 * MB,
} as const;

/** 3725.4 → "1:02:05"; 65 → "1:05"; 9.5 → "0:09". Giá trị không hợp lệ → "–". */
export function formatDuration(sec: number | null | undefined): string {
  if (sec == null || !Number.isFinite(sec) || sec < 0) return '–';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Giây có 1 chữ số thập phân theo ngôn ngữ: 2.5 → "2,5 giây" / "2.5 s". */
export function formatSeconds(sec: number, locale: Locale): string {
  const n = new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 1 }).format(sec);
  return locale === 'vi' ? `${n} giây` : `${n} s`;
}

const CODEC_LABEL: Record<string, string> = {
  avc: 'H.264',
  hevc: 'H.265 (HEVC)',
  vp8: 'VP8',
  vp9: 'VP9',
  av1: 'AV1',
  prores: 'ProRes',
  aac: 'AAC',
  opus: 'Opus',
  mp3: 'MP3',
  vorbis: 'Vorbis',
  flac: 'FLAC',
  ac3: 'AC-3',
  eac3: 'E-AC-3',
  dts: 'DTS',
  truehd: 'TrueHD',
  ulaw: 'G.711 µ-law',
  alaw: 'G.711 A-law',
};

/** Tên codec dễ đọc: "avc" → "H.264", "pcm-s16" → "PCM". */
export function codecLabel(codec: string | null | undefined): string {
  if (!codec) return '?';
  if (codec.startsWith('pcm-')) return 'PCM';
  return CODEC_LABEL[codec] ?? codec.toUpperCase();
}

/** 44100 → "44,1 kHz" (vi) / "44.1 kHz" (en). */
export function formatSampleRate(hz: number, locale: Locale): string {
  const k = hz / 1000;
  return `${new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 1 }).format(k)} kHz`;
}

/** Số kênh → nhãn ngắn. */
export function channelsLabel(n: number, locale: Locale): string {
  if (n === 1) return 'mono';
  if (n === 2) return 'stereo';
  return locale === 'vi' ? `${n} kênh` : `${n} channels`;
}

/** Tên file kết quả: ("ghi am.m4a", "mp3") → "ghi am.mp3". */
export function outputName(name: string, ext: string, fallback = 'fastkit'): string {
  const [base] = splitExt(sanitizeFilename(name || fallback, fallback));
  return sanitizeFilename(`${base || fallback}.${ext}`, fallback);
}

/** Khoá biến thể "m4a-mp3" → định dạng đầu ra "mp3" nếu thuộc danh sách cho phép. */
export function variantTarget<T extends string>(variant: string | undefined, allowed: readonly T[]): T | null {
  if (!variant) return null;
  const to = variant.split('-').pop() ?? '';
  return (allowed as readonly string[]).includes(to) ? (to as T) : null;
}

/** Làm tròn xuống số chẵn ≥ 2 (bộ mã hoá video 4:2:0 cần cạnh chẵn). */
export function even(n: number): number {
  return Math.max(2, Math.floor(n / 2) * 2);
}

/**
 * Thu nhỏ để CẠNH NGẮN bằng `short` (quy ước "720p" cho cả video ngang lẫn dọc), giữ tỉ lệ, cạnh chẵn.
 * Không phóng to: nếu video đã nhỏ hơn thì trả nguyên (làm chẵn).
 */
export function scaleToShortSide(w: number, h: number, short: number): { w: number; h: number; scaled: boolean } {
  const s = Math.min(w, h);
  if (!short || s <= short) return { w: even(w), h: even(h), scaled: false };
  const k = short / s;
  return { w: even(Math.round(w * k)), h: even(Math.round(h * k)), scaled: true };
}

/** Nhóm số lớn theo ngôn ngữ (hiển thị kbps…). */
export function formatInt(n: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 0 }).format(n);
}
