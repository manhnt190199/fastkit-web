/**
 * Lớp mỏng quanh Mediabunny (MPL-2.0) cho các công cụ âm thanh & video.
 * - File được đọc dần từ đĩa (BlobSource), KHÔNG tải lên đâu cả; kết quả ghi vào bộ nhớ (BufferTarget).
 * - Giải mã/mã hoá dùng WebCodecs của trình duyệt; MP3 dùng bộ mã hoá LAME (WebAssembly, chạy trong Worker)
 *   của gói @mediabunny/mp3-encoder, nạp khi cần.
 * - Trình duyệt chưa có WebCodecs âm thanh (Safari cũ): dự phòng giải mã bằng Web Audio (decodeAudioData) rồi
 *   mã hoá WAV/MP3 — chỉ cho file vừa phải vì phải đọc cả file vào RAM.
 */
import {
  ALL_FORMATS,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  Conversion,
  ConversionCanceledError,
  FlacOutputFormat,
  Input,
  Mp3OutputFormat,
  Mp4OutputFormat,
  OggOutputFormat,
  Output,
  Quality,
  UnsupportedInputFormatError,
  WavOutputFormat,
  canEncodeAudio,
  type AudioCodec,
  type ConversionAudioOptions,
  type ConversionOptions,
  type DiscardedTrack,
  type OutputFormat,
} from 'mediabunny';
import { MEDIA_LIMITS, codecLabel } from './logic';

export type MediaErrorCode =
  /** Người dùng bấm Huỷ. */
  | 'aborted'
  /** Không nhận dạng/đọc được file. */
  | 'unreadable'
  /** File không có luồng âm thanh / video. */
  | 'noAudio'
  | 'noVideo'
  /** Trình duyệt không giải mã được codec của file. */
  | 'undecodable'
  /** Trình duyệt không có bộ mã hoá cho định dạng đích. */
  | 'noEncoder'
  /** Trình duyệt không có WebCodecs (và không dùng được cách dự phòng). */
  | 'webcodecs';

export class MediaError extends Error {
  constructor(
    public code: MediaErrorCode,
    /** Thông tin thêm (VD tên codec) để chèn vào thông báo. */
    public detail = '',
  ) {
    super(`${code}${detail ? `: ${detail}` : ''}`);
  }
}

export const aborted = () => new MediaError('aborted');

export interface MediaInfo {
  /** Thời lượng (giây) hoặc null nếu không xác định. */
  duration: number | null;
  /** Tên định dạng chứa (MP4, WebM, MP3…). */
  container: string;
  video: { codec: string | null; width: number; height: number; canDecode: boolean } | null;
  audio: { codec: string | null; channels: number; sampleRate: number; canDecode: boolean } | null;
}

export function openInput(file: Blob): Input {
  return new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
}

/** Đọc thông tin file (chỉ đọc phần đầu/phần chỉ mục, rất nhanh). */
export async function probeMedia(file: Blob): Promise<MediaInfo> {
  const input = openInput(file);
  try {
    if (!(await input.canRead())) throw new MediaError('unreadable');
    const format = await input.getFormat();
    const v = await input.getPrimaryVideoTrack();
    const a = await input.getPrimaryAudioTrack();
    let duration = await input.getDurationFromMetadata().catch(() => null);
    // Không có trong metadata (VD MP3 không có header Xing): chỉ tính chính xác với file nhỏ để không phải đọc cả file lớn.
    if (duration == null && file.size <= 100 * 1024 * 1024) duration = await input.computeDuration().catch(() => null);
    return {
      duration: duration != null && Number.isFinite(duration) && duration > 0 ? duration : null,
      container: format.name,
      video: v
        ? {
            codec: await v.getCodec(),
            width: await v.getDisplayWidth(),
            height: await v.getDisplayHeight(),
            canDecode: await v.canDecode().catch(() => false),
          }
        : null,
      audio: a
        ? {
            codec: await a.getCodec(),
            channels: await a.getNumberOfChannels(),
            sampleRate: await a.getSampleRate(),
            canDecode: await a.canDecode().catch(() => false),
          }
        : null,
    };
  } catch (e) {
    throw toMediaError(e);
  } finally {
    input.dispose();
  }
}

/** Chuẩn hoá lỗi của Mediabunny/WebCodecs về MediaError (giữ nguyên lỗi khác, VD hết bộ nhớ). */
export function toMediaError(e: unknown): unknown {
  if (e instanceof MediaError) return e;
  if (e instanceof ConversionCanceledError) return aborted();
  if (e instanceof UnsupportedInputFormatError) return new MediaError('unreadable');
  return e;
}

function discardedError(list: DiscardedTrack[], want: 'audio' | 'video'): MediaError {
  const d = list.find((x) => x.track.type === want) ?? list[0];
  if (!d) return new MediaError(want === 'audio' ? 'noAudio' : 'noVideo');
  const codec = codecLabel(d.track.codec);
  if (d.reason === 'undecodable_source_codec' || d.reason === 'unknown_source_codec')
    return new MediaError('undecodable', codec);
  if (d.reason === 'no_encodable_target_codec') {
    const o = d.trackOptions as { codec?: string };
    return new MediaError('noEncoder', o.codec ? codecLabel(o.codec) : '');
  }
  return new MediaError(want === 'audio' ? 'noAudio' : 'noVideo');
}

export interface ConvertArgs {
  file: Blob;
  format: OutputFormat;
  video?: ConversionOptions['video'];
  audio?: ConversionOptions['audio'];
  trim?: ConversionOptions['trim'];
  /** Kết quả bắt buộc phải có luồng này (VD tách âm thanh → cần audio). */
  require: 'audio' | 'video';
  signal: AbortSignal;
  onProgress: (v: number) => void;
}

export interface ConvertResult {
  buffer: ArrayBuffer;
  /** Luồng bị bỏ (VD âm thanh AC-3 trình duyệt không giải mã được) — để báo cho người dùng. */
  discarded: DiscardedTrack[];
}

/** Chạy một Conversion của Mediabunny với huỷ + tiến độ; luôn giải phóng Input. */
export async function convertMedia(a: ConvertArgs): Promise<ConvertResult> {
  if (a.signal.aborted) throw aborted();
  const input = openInput(a.file);
  const output = new Output({ format: a.format, target: new BufferTarget() });
  let conv: Conversion | null = null;
  const onAbort = () => void conv?.cancel();
  a.signal.addEventListener('abort', onAbort);
  try {
    if (!(await input.canRead())) throw new MediaError('unreadable');
    const tracks = await input.getTracks();
    if (!tracks.some((t) => t.type === a.require)) throw new MediaError(a.require === 'audio' ? 'noAudio' : 'noVideo');
    conv = await Conversion.init({
      input,
      output,
      tracks: 'primary',
      video: a.video,
      audio: a.audio,
      trim: a.trim,
      showWarnings: false,
    });
    if (a.signal.aborted) throw aborted();
    const used = conv.utilizedTracks;
    if (!conv.isValid || !used.some((t) => t.type === a.require)) throw discardedError(conv.discardedTracks, a.require);
    conv.onProgress = (p) => a.onProgress(Math.max(0, Math.min(1, p)));
    await conv.execute();
    const buffer = output.target.buffer;
    if (!buffer) throw new MediaError('unreadable');
    return {
      buffer,
      discarded: conv.discardedTracks.filter((d) => d.reason !== 'discarded_by_user'),
    };
  } catch (e) {
    if (a.signal.aborted) throw aborted();
    throw toMediaError(e);
  } finally {
    a.signal.removeEventListener('abort', onAbort);
    input.dispose();
  }
}

// ───────────────────────────── MP3 (LAME WebAssembly) ─────────────────────────────

let mp3Ready: Promise<void> | null = null;

/**
 * Đăng ký bộ mã hoá MP3 (LAME). Trình duyệt hầu như không có bộ mã hoá MP3 sẵn trong WebCodecs nên luôn đăng ký;
 * KHÔNG gọi canEncodeAudio('mp3') trước khi đăng ký (Mediabunny ghi nhớ kết quả "false" đó).
 * Gói này tự tạo Worker từ blob: (CSP worker-src cho phép blob:), WebAssembly nằm sẵn trong gói (không tải từ ngoài).
 */
export function ensureMp3Encoder(): Promise<void> {
  mp3Ready ??= import('@mediabunny/mp3-encoder')
    .then((m) => m.registerMp3Encoder())
    .catch((e) => {
      mp3Ready = null;
      throw e;
    });
  return mp3Ready;
}

// ───────────────────────────── Kiểm tra khả năng trình duyệt ─────────────────────────────

export const hasWebCodecsAudio = () => typeof AudioDecoder !== 'undefined';
export const hasWebCodecsVideo = () => typeof VideoDecoder !== 'undefined' && typeof VideoEncoder !== 'undefined';

// ───────────────────────────── Dự phòng: Web Audio ─────────────────────────────

type OfflineCtor = new (channels: number, length: number, sampleRate: number) => OfflineAudioContext;

function offlineCtor(): OfflineCtor | null {
  const g = globalThis as unknown as { OfflineAudioContext?: OfflineCtor; webkitOfflineAudioContext?: OfflineCtor };
  return g.OfflineAudioContext ?? g.webkitOfflineAudioContext ?? null;
}

/**
 * Có dùng được cách dự phòng Web Audio cho file này không: trình duyệt thiếu WebCodecs âm thanh (Safari cũ) hoặc
 * AudioDecoder không nhận codec của file. File phải nhỏ vì decodeAudioData đọc và giải mã cả file vào RAM.
 */
export function canUseWebAudioFallback(file: Blob): boolean {
  return !!offlineCtor() && file.size <= MEDIA_LIMITS.webAudioFallbackBytes;
}

export interface WebAudioArgs {
  file: Blob;
  format: OutputFormat;
  /** Chỉ codec không cần WebCodecs: 'pcm-s16' (WAV) hoặc 'mp3' (LAME). */
  codec: AudioCodec;
  quality?: Quality;
  channels?: number;
  sampleRate: number;
  signal: AbortSignal;
  onProgress: (v: number) => void;
}

/**
 * Giải mã cả file bằng decodeAudioData (trình duyệt tự đổi tần số lấy mẫu sang `sampleRate`) rồi mã hoá bằng
 * Mediabunny. Dùng cho trình duyệt chưa có AudioDecoder (VD Safari trước bản 26). Tốn RAM: chỉ cho file nhỏ.
 */
export async function encodeViaWebAudio(a: WebAudioArgs): Promise<ArrayBuffer> {
  const Ctor = offlineCtor();
  if (!Ctor) throw new MediaError('webcodecs');
  if (a.codec === 'mp3') await ensureMp3Encoder();
  const ctx = new Ctor(2, 1, a.sampleRate);
  let audio: AudioBuffer;
  try {
    audio = await ctx.decodeAudioData(await a.file.arrayBuffer());
  } catch {
    throw new MediaError('undecodable');
  }
  if (a.signal.aborted) throw aborted();
  const output = new Output({ format: a.format, target: new BufferTarget() });
  const src = new AudioBufferSource({
    codec: a.codec,
    quality: a.quality,
    transform: a.channels ? { numberOfChannels: a.channels } : undefined,
  });
  output.addAudioTrack(src);
  await output.start();
  const step = audio.sampleRate * 5;
  for (let off = 0; off < audio.length; off += step) {
    if (a.signal.aborted) {
      await output.cancel();
      throw aborted();
    }
    const len = Math.min(step, audio.length - off);
    const part = ctx.createBuffer(audio.numberOfChannels, len, audio.sampleRate);
    for (let c = 0; c < audio.numberOfChannels; c++) part.copyToChannel(audio.getChannelData(c).subarray(off, off + len), c);
    await src.add(part);
    a.onProgress((off + len) / audio.length);
  }
  src.close();
  await output.finalize();
  const buf = output.target.buffer;
  if (!buf) throw new MediaError('unreadable');
  return buf;
}

// ───────────────────────────── Âm thanh: định dạng & tuỳ chọn ─────────────────────────────

export type AudioOut = 'mp3' | 'wav' | 'ogg' | 'm4a' | 'flac';

/** Đối tượng định dạng đầu ra của Mediabunny cho một định dạng âm thanh. */
export function audioOutputFormat(f: AudioOut): OutputFormat {
  switch (f) {
    case 'mp3':
      return new Mp3OutputFormat();
    case 'wav':
      return new WavOutputFormat();
    case 'ogg':
      return new OggOutputFormat();
    case 'flac':
      return new FlacOutputFormat();
    case 'm4a':
      return new Mp4OutputFormat();
  }
}

export interface AudioPlanLike {
  codec: string;
  numberOfChannels: number;
  sampleRate: number;
  bitrate?: number;
  copy: boolean;
}

/** Tuỳ chọn Conversion cho luồng âm thanh: chép thẳng nếu được, không thì mã hoá lại theo kế hoạch. */
export function audioConversionOptions(p: AudioPlanLike): ConversionAudioOptions {
  const codec = p.codec as AudioCodec;
  if (p.copy) return { codec };
  return {
    codec,
    numberOfChannels: p.numberOfChannels,
    sampleRate: p.sampleRate,
    quality: p.bitrate ? new Quality({ bitrate: p.bitrate }) : undefined,
    forceTranscode: true,
  };
}

export const bitrateQuality = (bps: number | undefined) => (bps ? new Quality({ bitrate: bps }) : undefined);

/**
 * Trình duyệt có mã hoá được các định dạng cần WebCodecs không (AAC cho M4A, Opus cho OGG, FLAC).
 * MP3 (LAME WebAssembly) và WAV (PCM) luôn có, không cần kiểm tra.
 */
export async function detectAudioEncoders(): Promise<{ m4a: boolean; ogg: boolean; flac: boolean }> {
  const opt = { numberOfChannels: 2, sampleRate: 48000 };
  const [m4a, ogg, flac] = await Promise.all([
    canEncodeAudio('aac', { ...opt, quality: new Quality({ bitrate: 192_000 }) }).catch(() => false),
    canEncodeAudio('opus', { ...opt, quality: new Quality({ bitrate: 128_000 }) }).catch(() => false),
    canEncodeAudio('flac', opt).catch(() => false),
  ]);
  return { m4a, ogg, flac };
}
