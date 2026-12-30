/**
 * Chuyển đổi video: chọn chép thẳng (remux, nhanh, giữ nguyên chất lượng) hay mã hoá lại cho từng luồng.
 * Hàm thuần, test được trong Node.
 */
import { scaleToShortSide } from '../shared/logic';

export type Container = 'mp4' | 'webm' | 'mov';
export type VideoQuality = 'high' | 'medium' | 'low';

export const CONTAINERS: readonly Container[] = ['mp4', 'webm', 'mov'];
export const RESOLUTIONS = [0, 1080, 720, 480] as const;
export const QUALITIES: readonly VideoQuality[] = ['high', 'medium', 'low'];

export const CONTAINER_INFO: Record<Container, { ext: string; mime: string; label: string }> = {
  mp4: { ext: 'mp4', mime: 'video/mp4', label: 'MP4' },
  webm: { ext: 'webm', mime: 'video/webm', label: 'WebM' },
  mov: { ext: 'mov', mime: 'video/quicktime', label: 'MOV' },
};

/**
 * Codec được CHÉP THẲNG vào từng định dạng (phát được rộng rãi). Codec khác (VD VP9 → MP4) sẽ được mã hoá lại để
 * file mở được trên nhiều thiết bị, dù về kỹ thuật MP4 chứa được VP9.
 */
export const COPY_VIDEO: Record<Container, readonly string[]> = {
  mp4: ['avc', 'hevc', 'av1'],
  mov: ['avc', 'hevc', 'prores'],
  webm: ['vp8', 'vp9', 'av1'],
};
export const COPY_AUDIO: Record<Container, readonly string[]> = {
  mp4: ['aac', 'mp3', 'ac3', 'eac3'],
  mov: ['aac', 'mp3', 'ac3', 'eac3', 'pcm-s16', 'pcm-s16be', 'pcm-s24', 'pcm-s24be', 'pcm-f32'],
  webm: ['opus', 'vorbis'],
};

/** Thứ tự ưu tiên khi phải mã hoá lại (codec đầu tiên trình duyệt mã hoá được). */
export const PREFER_VIDEO: Record<Container, readonly ('avc' | 'hevc' | 'vp9' | 'vp8' | 'av1')[]> = {
  mp4: ['avc', 'hevc', 'av1', 'vp9'],
  mov: ['avc', 'hevc'],
  webm: ['vp9', 'vp8', 'av1'],
};
export const PREFER_AUDIO: Record<Container, readonly ('aac' | 'opus' | 'mp3' | 'vorbis')[]> = {
  mp4: ['aac', 'mp3'],
  mov: ['aac', 'mp3'],
  webm: ['opus', 'vorbis'],
};

export interface ConvertOptions {
  format: Container;
  /** Cạnh ngắn tối đa (px), 0 = giữ nguyên. */
  res: number;
  quality: VideoQuality;
  /** Ép H.264 (tương thích tối đa, VD video HEVC của iPhone trên máy Windows cũ). */
  compat: boolean;
}

export const DEFAULTS: ConvertOptions = { format: 'mp4', res: 0, quality: 'high', compat: false };

export function sanitize(v: unknown): ConvertOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<ConvertOptions>;
  return {
    format: CONTAINERS.includes(o.format as Container) ? (o.format as Container) : DEFAULTS.format,
    res: (RESOLUTIONS as readonly number[]).includes(Number(o.res)) ? Number(o.res) : 0,
    quality: QUALITIES.includes(o.quality as VideoQuality) ? (o.quality as VideoQuality) : DEFAULTS.quality,
    compat: o.compat === true,
  };
}

export type TrackPlan = { action: 'copy' } | { action: 'transcode'; codec: string } | { action: 'fail' };

/**
 * Quyết định cho một luồng.
 * @param friendly   codec chép thẳng được vào định dạng đích
 * @param prefer     codec đích theo thứ tự ưu tiên
 * @param encodable  codec trình duyệt mã hoá được (đã lọc theo `prefer`), rỗng nếu chưa biết/không có
 * @param mustTranscode  bắt buộc mã hoá lại (đổi kích thước, ép H.264…)
 * @param containerAccepts  định dạng đích chứa được codec nguồn (dùng khi không có bộ mã hoá nào: vẫn chép thẳng)
 */
export function planTrack(
  srcCodec: string | null,
  friendly: readonly string[],
  prefer: readonly string[],
  encodable: readonly string[],
  mustTranscode: boolean,
  containerAccepts = false,
): TrackPlan {
  const canCopy = !!srcCodec && !mustTranscode && friendly.includes(srcCodec);
  if (canCopy) return { action: 'copy' };
  const target = prefer.find((c) => encodable.includes(c));
  if (target) return { action: 'transcode', codec: target };
  // Không mã hoá được gì: chép thẳng nếu định dạng đích vẫn chứa được codec nguồn (VD VP9 trong MP4).
  if (!mustTranscode && srcCodec && containerAccepts) return { action: 'copy' };
  return { action: 'fail' };
}

/** Video có cần mã hoá lại không (độ phân giải, ép H.264, hoặc codec không chép được). */
export function videoMustTranscode(srcCodec: string | null, w: number, h: number, o: ConvertOptions): boolean {
  if (o.res && Math.min(w, h) > o.res) return true;
  if (o.compat && o.format !== 'webm' && srcCodec !== 'avc') return true;
  return false;
}

/** Kích thước đầu ra (cạnh chẵn) theo lựa chọn độ phân giải. */
export function outputSize(w: number, h: number, res: number) {
  return scaleToShortSide(w, h, res);
}

/** Danh sách codec ưu tiên khi mã hoá lại video, có tính tuỳ chọn ép H.264. */
export function videoPreference(o: ConvertOptions): readonly string[] {
  if (o.compat && o.format !== 'webm') return ['avc'];
  return PREFER_VIDEO[o.format];
}

/** Ước lượng sơ bộ: chép thẳng cả hai luồng → "nhanh". */
export function isFastPath(video: TrackPlan | null, audio: TrackPlan | null): boolean {
  return (!video || video.action === 'copy') && (!audio || audio.action === 'copy');
}
