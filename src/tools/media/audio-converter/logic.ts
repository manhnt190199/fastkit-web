/**
 * Chuyển đổi âm thanh: tuỳ chọn và kế hoạch mã hoá cho từng file (hàm thuần, test được trong Node).
 */
import type { FileKind } from '@/tools/registry';

export type AudioFormat = 'mp3' | 'wav' | 'ogg' | 'm4a' | 'flac';
/** Codec Mediabunny tương ứng (chuỗi trùng kiểu AudioCodec của mediabunny). */
export type AudioCodecId = 'mp3' | 'pcm-s16' | 'opus' | 'aac' | 'flac';

export const FORMATS: readonly AudioFormat[] = ['mp3', 'm4a', 'ogg', 'wav', 'flac'];

export const FORMAT_INFO: Record<AudioFormat, { codec: AudioCodecId; ext: string; mime: string; label: string; lossy: boolean }> = {
  mp3: { codec: 'mp3', ext: 'mp3', mime: 'audio/mpeg', label: 'MP3', lossy: true },
  m4a: { codec: 'aac', ext: 'm4a', mime: 'audio/mp4', label: 'M4A (AAC)', lossy: true },
  ogg: { codec: 'opus', ext: 'ogg', mime: 'audio/ogg', label: 'OGG (Opus)', lossy: true },
  wav: { codec: 'pcm-s16', ext: 'wav', mime: 'audio/wav', label: 'WAV', lossy: false },
  flac: { codec: 'flac', ext: 'flac', mime: 'audio/flac', label: 'FLAC', lossy: false },
};

/** Bitrate (kbps) cho từng định dạng nén. Opus/AAC tối đa 256 kbps (bộ mã hoá trình duyệt). */
export const BITRATES: Record<'mp3' | 'm4a' | 'ogg', readonly number[]> = {
  mp3: [64, 96, 128, 160, 192, 256, 320],
  m4a: [64, 96, 128, 160, 192, 256],
  ogg: [64, 96, 128, 160, 192, 256],
};

export const DEFAULT_BITRATE: Record<'mp3' | 'm4a' | 'ogg', number> = { mp3: 192, m4a: 192, ogg: 128 };

/** Tần số lấy mẫu người dùng chọn: 0 = giữ nguyên. */
export const SAMPLE_RATES = [0, 44100, 48000] as const;

/** Tần số MP3 (MPEG-1/2/2.5) mà bộ mã hoá LAME nhận. */
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
/** Tần số AAC phổ biến mà bộ mã hoá của trình duyệt nhận. */
const AAC_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

export interface AudioOptions {
  format: AudioFormat;
  /** kbps, chỉ dùng cho định dạng nén. */
  bitrate: number;
  mono: boolean;
  sampleRate: number;
}

export const DEFAULTS: AudioOptions = { format: 'mp3', bitrate: 192, mono: false, sampleRate: 0 };

export function isLossy(f: AudioFormat): f is 'mp3' | 'm4a' | 'ogg' {
  return FORMAT_INFO[f].lossy;
}

/** Bitrate hợp lệ cho định dạng (gần nhất trong danh sách). */
export function clampBitrate(format: AudioFormat, kbps: number): number {
  if (!isLossy(format)) return kbps;
  const list = BITRATES[format];
  if (!Number.isFinite(kbps)) return DEFAULT_BITRATE[format];
  return list.reduce((best, b) => (Math.abs(b - kbps) < Math.abs(best - kbps) ? b : best), list[0]!);
}

export function sanitize(v: unknown): AudioOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<AudioOptions>;
  const format = FORMATS.includes(o.format as AudioFormat) ? (o.format as AudioFormat) : DEFAULTS.format;
  return {
    format,
    bitrate: clampBitrate(format, Number(o.bitrate) || (isLossy(format) ? DEFAULT_BITRATE[format] : DEFAULTS.bitrate)),
    mono: o.mono === true,
    sampleRate: (SAMPLE_RATES as readonly number[]).includes(Number(o.sampleRate)) ? Number(o.sampleRate) : 0,
  };
}

/** Đuôi/định dạng file nguồn tương ứng với định dạng đích (đổi "MP3 → MP3" nghĩa là muốn mã hoá lại). */
const SAME: Record<AudioFormat, FileKind[]> = {
  mp3: ['mp3'],
  m4a: ['m4a'],
  ogg: ['opus'],
  wav: ['wav'],
  flac: ['flac'],
};

/** Tần số lấy mẫu đầu ra: theo lựa chọn, rồi ép về giá trị bộ mã hoá nhận được. */
export function pickSampleRate(format: AudioFormat, src: number, user: number): number {
  const want = user || src || 48000;
  if (format === 'ogg') return 48000; // Opus luôn hoạt động ở 48 kHz
  if (format === 'mp3') return MP3_RATES.includes(want) ? want : want > 48000 ? 48000 : 44100;
  if (format === 'm4a') return AAC_RATES.includes(want) ? want : want > 48000 ? 48000 : 44100;
  if (format === 'flac') return Math.min(want, 192000);
  return want;
}

/** Số kênh đầu ra: mono → 1; định dạng nén giới hạn stereo (bộ mã hoá MP3 chỉ nhận 1–2 kênh). */
export function pickChannels(format: AudioFormat, src: number, mono: boolean): number {
  if (mono) return 1;
  const n = src > 0 ? src : 2;
  return isLossy(format) ? Math.min(2, n) : Math.min(8, n);
}

export interface AudioPlan {
  codec: AudioCodecId;
  numberOfChannels: number;
  sampleRate: number;
  /** bit/giây, undefined cho WAV/FLAC. */
  bitrate?: number;
  /** Có thể chép thẳng dữ liệu (không mã hoá lại) — VD AAC trong .aac → .m4a. */
  copy: boolean;
}

/**
 * Kế hoạch cho một file: nếu codec nguồn trùng codec đích, không đổi kênh/tần số và không phải cùng định dạng file
 * (VD AAC thô .aac → M4A, Opus trong WebM → OGG) thì chép thẳng, nhanh và không giảm chất lượng.
 */
export function planAudio(
  src: { kind: FileKind; codec: string | null; channels: number; sampleRate: number },
  o: AudioOptions,
): AudioPlan {
  const info = FORMAT_INFO[o.format];
  const numberOfChannels = pickChannels(o.format, src.channels, o.mono);
  const sampleRate = pickSampleRate(o.format, src.sampleRate, o.sampleRate);
  const sameFile = SAME[o.format].includes(src.kind);
  const copy =
    src.codec === info.codec &&
    !sameFile && numberOfChannels === src.channels && sampleRate === src.sampleRate;
  return {
    codec: info.codec,
    numberOfChannels,
    sampleRate,
    bitrate: isLossy(o.format) ? clampBitrate(o.format, o.bitrate) * 1000 : undefined,
    copy,
  };
}
