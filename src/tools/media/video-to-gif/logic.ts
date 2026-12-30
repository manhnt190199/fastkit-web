/**
 * Video → GIF: tuỳ chọn, chọn thời điểm khung hình, kích thước, và bộ mã hoá GIF dạng luồng (gifenc).
 * Hàm thuần — test được trong Node; bộ mã hoá chạy trong Worker (./gif-worker.ts).
 */
import { GIFEncoder, applyPalette, quantize, type Encoder } from 'gifenc';

export const FPS_OPTIONS = [5, 8, 10, 12, 15, 20] as const;
export const WIDTHS = [240, 320, 480, 640, 720] as const;
/** Tổng số khung tối đa (giới hạn thời gian mã hoá và dung lượng GIF). */
export const MAX_FRAMES = 300;
/** Độ dài đoạn tối đa (giây). */
export const MAX_SECONDS = 30;
export const MIN_SECONDS = 0.5;

export interface GifOptions {
  fps: number;
  width: number;
  /** Độ dài đoạn cắt (giây). */
  duration: number;
}

export const DEFAULTS: GifOptions = { fps: 10, width: 480, duration: 5 };

/** Độ dài tối đa theo fps: 10 fps → 30 s, 15 fps → 20 s, 20 fps → 15 s. */
export function maxDurationFor(fps: number): number {
  return Math.min(MAX_SECONDS, Math.floor(MAX_FRAMES / Math.max(1, fps)));
}

export function sanitize(v: unknown): GifOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<GifOptions>;
  const fps = (FPS_OPTIONS as readonly number[]).includes(Number(o.fps)) ? Number(o.fps) : DEFAULTS.fps;
  const width = (WIDTHS as readonly number[]).includes(Number(o.width)) ? Number(o.width) : DEFAULTS.width;
  const d = Number(o.duration);
  const duration = Number.isFinite(d) ? Math.min(maxDurationFor(fps), Math.max(MIN_SECONDS, d)) : DEFAULTS.duration;
  return { fps, width, duration };
}

/**
 * Giới hạn đoạn cắt trong độ dài video: bắt đầu trong [0, độ dài), độ dài trong [MIN_SECONDS, tối đa theo fps]
 * và không vượt quá phần còn lại của video. `videoDuration` null = chưa biết (chỉ giới hạn theo fps).
 */
export function clampClip(start: number, duration: number, fps: number, videoDuration: number | null) {
  const maxD = maxDurationFor(fps);
  let s = Number.isFinite(start) ? Math.max(0, start) : 0;
  if (videoDuration != null && videoDuration > 0) s = Math.min(s, Math.max(0, videoDuration - MIN_SECONDS));
  let d = Number.isFinite(duration) ? Math.min(maxD, Math.max(MIN_SECONDS, duration)) : Math.min(maxD, DEFAULTS.duration);
  if (videoDuration != null && videoDuration > 0) d = Math.max(Math.min(d, videoDuration - s), Math.min(MIN_SECONDS, videoDuration));
  return { start: round1(s), duration: round1(d) };
}

const round1 = (n: number) => Math.round(n * 100) / 100;

/** Các thời điểm (giây) cần lấy khung hình: start, start + 1/fps, … (tối đa MAX_FRAMES). */
export function frameTimes(start: number, duration: number, fps: number): number[] {
  const n = Math.max(1, Math.min(MAX_FRAMES, Math.round(duration * fps)));
  return Array.from({ length: n }, (_, i) => round4(start + i / fps));
}

const round4 = (n: number) => Math.round(n * 10_000) / 10_000;

/** Kích thước GIF: chiều rộng đã chọn (không phóng to video nhỏ hơn), giữ tỉ lệ. */
export function gifDims(srcW: number, srcH: number, width: number): { w: number; h: number } {
  if (!(srcW > 0) || !(srcH > 0)) return { w: width, h: Math.round((width * 9) / 16) };
  const w = Math.max(1, Math.min(width, Math.round(srcW)));
  return { w, h: Math.max(1, Math.round((srcH * w) / srcW)) };
}

/** GIF lưu thời gian khung theo 1/100 giây: 15 fps → 70 ms (≈ 14,3 fps thực). Tối thiểu 20 ms. */
export function frameDelayMs(fps: number): number {
  return Math.max(20, Math.round(100 / Math.max(1, fps)) * 10);
}

/** Bộ mã hoá GIF nhận từng khung RGBA (không giữ cả đoạn trong RAM). Lặp vô hạn. */
export class GifStream {
  private enc: Encoder;
  private count = 0;
  constructor(
    private w: number,
    private h: number,
    private delay: number,
  ) {
    this.enc = GIFEncoder();
  }
  addFrame(rgba: Uint8Array | Uint8ClampedArray): void {
    if (rgba.length !== this.w * this.h * 4) throw new Error('frame size');
    const palette = quantize(rgba, 256);
    const index = applyPalette(rgba, palette);
    this.enc.writeFrame(index, this.w, this.h, { palette, delay: this.delay, repeat: 0 });
    this.count++;
  }
  get frames(): number {
    return this.count;
  }
  finish(): Uint8Array {
    if (!this.count) throw new Error('no frames');
    this.enc.finish();
    return this.enc.bytes();
  }
}

/** Tin nhắn main → worker. */
export type GifWorkerIn =
  | { type: 'start'; w: number; h: number; delay: number }
  | { type: 'frame'; data: ArrayBuffer }
  | { type: 'finish' };

/** Tin nhắn worker → main. */
export type GifWorkerOut = { type: 'ack' } | { type: 'done'; bytes: ArrayBuffer } | { type: 'error'; message: string };
