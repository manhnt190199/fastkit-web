/**
 * Tách âm thanh từ video: tuỳ chọn và kế hoạch (chép thẳng hay mã hoá lại). Hàm thuần, test được trong Node.
 */
export type ExtractFormat = 'mp3' | 'm4a' | 'wav';

export const EXTRACT_FORMATS: readonly ExtractFormat[] = ['mp3', 'm4a', 'wav'];

export const EXTRACT_INFO: Record<ExtractFormat, { codec: 'mp3' | 'aac' | 'pcm-s16'; ext: string; mime: string; label: string }> = {
  mp3: { codec: 'mp3', ext: 'mp3', mime: 'audio/mpeg', label: 'MP3' },
  m4a: { codec: 'aac', ext: 'm4a', mime: 'audio/mp4', label: 'M4A (AAC)' },
  wav: { codec: 'pcm-s16', ext: 'wav', mime: 'audio/wav', label: 'WAV' },
};

export const EXTRACT_BITRATES = [128, 192, 256, 320] as const;

export interface ExtractOptions {
  format: ExtractFormat;
  /** kbps cho MP3/M4A khi phải mã hoá lại. */
  bitrate: number;
}

export const DEFAULTS: ExtractOptions = { format: 'mp3', bitrate: 192 };

export function sanitize(v: unknown): ExtractOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<ExtractOptions>;
  const format = EXTRACT_FORMATS.includes(o.format as ExtractFormat) ? (o.format as ExtractFormat) : DEFAULTS.format;
  const b = Number(o.bitrate);
  return { format, bitrate: (EXTRACT_BITRATES as readonly number[]).includes(b) ? b : DEFAULTS.bitrate };
}

/** Bitrate tối đa của bộ mã hoá AAC trong trình duyệt (an toàn). */
const AAC_MAX = 256;
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

export interface ExtractPlan {
  codec: 'mp3' | 'aac' | 'pcm-s16';
  /** Chép thẳng luồng âm thanh gốc (VD video iPhone có AAC → M4A): rất nhanh, không giảm chất lượng. */
  copy: boolean;
  numberOfChannels: number;
  sampleRate: number;
  bitrate?: number;
}

/** Kế hoạch tách âm thanh cho codec/kênh/tần số của luồng âm thanh trong video. */
export function planExtract(src: { codec: string | null; channels: number; sampleRate: number }, o: ExtractOptions): ExtractPlan {
  const info = EXTRACT_INFO[o.format];
  const copy = src.codec === info.codec;
  const ch = src.channels > 0 ? src.channels : 2;
  const rate = src.sampleRate > 0 ? src.sampleRate : 48000;
  const numberOfChannels = o.format === 'wav' ? Math.min(8, ch) : Math.min(2, ch);
  const sampleRate =
    o.format === 'mp3' && !MP3_RATES.includes(rate) ? (rate > 48000 ? 48000 : 44100) : o.format === 'm4a' && rate > 48000 ? 48000 : rate;
  const kbps = o.format === 'm4a' ? Math.min(AAC_MAX, o.bitrate) : o.bitrate;
  return {
    codec: info.codec,
    copy: copy && numberOfChannels === ch && sampleRate === rate,
    numberOfChannels,
    sampleRate,
    bitrate: o.format === 'wav' ? undefined : kbps * 1000,
  };
}

/** Ước lượng dung lượng (byte) của file kết quả để hiển thị trước — chỉ khi biết thời lượng. */
export function estimateBytes(plan: ExtractPlan, duration: number | null): number | null {
  if (duration == null || !(duration > 0) || plan.copy) return null;
  if (plan.codec === 'pcm-s16') return Math.round(duration * plan.sampleRate * plan.numberOfChannels * 2);
  return plan.bitrate ? Math.round((duration * plan.bitrate) / 8) : null;
}
