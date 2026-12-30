/**
 * Video → GIF: xem trước video, chọn điểm bắt đầu + độ dài, tốc độ khung hình, chiều rộng.
 * Khung hình được giải mã bằng WebCodecs (Mediabunny) hoặc thẻ <video>, mã hoá GIF bằng gifenc trong Worker.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ProgressBar } from '@/ui/ProgressBar';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { t, fmt } from '@/i18n';
import { Seg, useStoredOptions } from '@/lib/image/controls';
import { NumberField, RangeField, ResultCard, useBlobResult } from '@/lib/image-kit/ui';
import { MediaError, aborted, hasWebCodecsVideo, probeMedia, type MediaInfo } from '../shared/media';
import { MEDIA_LIMITS, formatDuration, formatSeconds, outputName } from '../shared/logic';
import { MEDIA_T, MediaInfoCard, describeMediaError, useObjectUrl } from '../shared/ui';
import { createGifEncoder, grabWithMediabunny, grabWithVideoElement, type OnFrame } from './frames';
import {
  FPS_OPTIONS,
  MAX_FRAMES,
  MIN_SECONDS,
  WIDTHS,
  clampClip,
  frameDelayMs,
  frameTimes,
  gifDims,
  maxDurationFor,
  sanitize,
  type GifOptions,
} from './logic';

const ACCEPT: FileKind[] = ['mp4', 'mov', 'webm', 'mkv'];

const T = {
  vi: {
    drop: 'Kéo thả video cần làm GIF vào đây',
    another: 'Chọn video khác',
    previewOff: 'Trình duyệt không xem trước được video này (VD MKV trên Safari), nhưng vẫn có thể thử tạo GIF.',
    start: 'Bắt đầu từ (giây)',
    useCurrent: 'Lấy thời điểm đang xem',
    length: 'Độ dài đoạn GIF',
    lengthHint: 'Tối đa {max} ở {fps} khung/giây (giới hạn {frames} khung để GIF không quá nặng).',
    fps: 'Số khung hình mỗi giây',
    fpsHint: 'Nhiều khung hơn → chuyển động mượt hơn nhưng GIF nặng hơn. 10–12 khung/giây thường là đủ.',
    width: 'Chiều rộng GIF',
    widthHint: 'Video nhỏ hơn chiều rộng đã chọn sẽ giữ nguyên cỡ (không phóng to).',
    clip: 'Đoạn {from} → {to} · {n} khung · {w}×{h} px',
    make: 'Tạo GIF',
    reading: 'Đang lấy khung hình {i}/{n}…',
    finishing: 'Đang hoàn tất GIF…',
    note: 'GIF không có âm thanh và chỉ có tối đa 256 màu mỗi khung, nên cảnh nhiều màu có thể bị lấm tấm và file thường lớn hơn video gốc tính theo mỗi giây.',
  },
  en: {
    drop: 'Drop the video to turn into a GIF',
    another: 'Choose another video',
    previewOff: "This browser can't preview this video (e.g. MKV on Safari), but you can still try to make a GIF.",
    start: 'Start at (seconds)',
    useCurrent: 'Use current position',
    length: 'GIF length',
    lengthHint: 'Up to {max} at {fps} fps (capped at {frames} frames so the GIF stays manageable).',
    fps: 'Frames per second',
    fpsHint: 'More frames means smoother motion but a heavier GIF. 10–12 fps is usually enough.',
    width: 'GIF width',
    widthHint: 'Videos narrower than the selected width keep their size (no upscaling).',
    clip: 'Clip {from} → {to} · {n} frames · {w}×{h} px',
    make: 'Create GIF',
    reading: 'Grabbing frame {i} of {n}…',
    finishing: 'Finishing the GIF…',
    note: 'GIFs have no sound and at most 256 colors per frame, so colorful scenes may look grainy, and per second they are usually bigger than the source video.',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const M = MEDIA_T[locale];
  const ui = t(locale).ui;
  const [opts, setOpts] = useStoredOptions('video-to-gif:opts', sanitize);
  const [cf, setCf] = useState<CheckedFile | null>(null);
  const [info, setInfo] = useState<MediaInfo | null>(null);
  const [probing, setProbing] = useState(false);
  const [elDuration, setElDuration] = useState<number | null>(null);
  const [elSize, setElSize] = useState<{ w: number; h: number } | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [start, setStart] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { result, set: setResult, clear: clearResult } = useBlobResult();
  const abort = useRef<AbortController | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const srcUrl = useObjectUrl(cf?.file);

  useEffect(() => () => abort.current?.abort(), []);

  const pick = async (files: CheckedFile[]) => {
    const f = files[0];
    if (!f) return;
    abort.current?.abort();
    setCf(f);
    setInfo(null);
    setElDuration(null);
    setElSize(null);
    setPreviewFailed(false);
    setStart(0);
    setError(null);
    clearResult();
    setProbing(true);
    try {
      const i = await probeMedia(f.file);
      if (!i.video) setError(M.errors.noVideo);
      setInfo(i);
    } catch {
      // Mediabunny không đọc được: vẫn thử bằng thẻ <video> nếu trình duyệt phát được.
      setInfo(null);
    } finally {
      setProbing(false);
    }
  };

  const clear = () => {
    abort.current?.abort();
    setCf(null);
    setInfo(null);
    setError(null);
    clearResult();
  };

  const duration = info?.duration ?? elDuration;
  const srcW = info?.video?.width ?? elSize?.w ?? 0;
  const srcH = info?.video?.height ?? elSize?.h ?? 0;
  const clip = clampClip(start, opts.duration, opts.fps, duration);
  const times = frameTimes(clip.start, clip.duration, opts.fps);
  const dims = gifDims(srcW, srcH, opts.width);
  const maxD = Math.max(MIN_SECONDS, Math.min(maxDurationFor(opts.fps), duration != null ? Math.max(MIN_SECONDS, duration - clip.start) : Infinity));
  const set = (p: Partial<GifOptions>) => {
    setOpts(p);
    clearResult();
  };
  const canMake = !!cf && !busy && !probing && srcW > 0 && (!!info?.video || (!!elSize && !previewFailed));

  const make = async () => {
    if (!cf || !canMake) return;
    setBusy(true);
    setError(null);
    clearResult();
    setProgress(0);
    const ac = new AbortController();
    abort.current = ac;
    const n = times.length;
    const enc = createGifEncoder(dims.w, dims.h, frameDelayMs(opts.fps));
    let sent = 0;
    const onFrame: OnFrame = async (rgba, i) => {
      if (ac.signal.aborted) throw aborted();
      await enc.add(rgba);
      sent = i + 1;
      setLabel(fmt(L.reading, { i: i + 1, n }));
      setProgress(((i + 1) / n) * 0.95);
    };
    try {
      setLabel(fmt(L.reading, { i: 1, n }));
      const viaElement = () => {
        if (!srcUrl || previewFailed) throw new MediaError('undecodable');
        return grabWithVideoElement(srcUrl, times, dims.w, dims.h, ac.signal, onFrame);
      };
      if (hasWebCodecsVideo() && info?.video?.canDecode) {
        try {
          await grabWithMediabunny(cf.file, times, dims.w, dims.h, ac.signal, onFrame);
        } catch (e) {
          if (sent === 0 && !ac.signal.aborted && srcUrl && !previewFailed) await viaElement();
          else throw e;
        }
      } else await viaElement();
      setLabel(L.finishing);
      const bytes = await enc.finish();
      setProgress(1);
      setResult({
        blob: new Blob([bytes as BlobPart], { type: 'image/gif' }),
        name: outputName(cf.file.name, 'gif', 'video'),
        w: dims.w,
        h: dims.h,
      });
    } catch (err) {
      setError(ac.signal.aborted ? M.cancelled : describeMediaError(err, locale, cf.file.name));
    } finally {
      enc.close();
      abort.current = null;
      setBusy(false);
    }
  };

  const useCurrent = () => {
    const v = videoRef.current;
    if (!v) return;
    setStart(Math.floor(v.currentTime * 10) / 10);
    clearResult();
  };

  return (
    <div class="space-y-6">
      {!cf ? (
        <Dropzone locale={locale} accept={ACCEPT} maxFileBytes={MEDIA_LIMITS.gifBytes} onFiles={pick} toolId={toolId} title={L.drop} />
      ) : (
        <div class="space-y-3">
          <MediaInfoCard locale={locale} name={cf.file.name} size={cf.file.size} info={info} loading={probing} onRemove={busy ? undefined : clear} />
          {srcUrl && !previewFailed && (
            <video
              ref={videoRef}
              controls
              playsInline
              muted
              preload="metadata"
              src={srcUrl}
              class="mx-auto max-h-96 w-full rounded-lg bg-black"
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                if (Number.isFinite(v.duration) && v.duration > 0) setElDuration(v.duration);
                if (v.videoWidth && v.videoHeight) setElSize({ w: v.videoWidth, h: v.videoHeight });
              }}
              onError={() => setPreviewFailed(true)}
            />
          )}
          {previewFailed && <p class="hint">{L.previewOff}</p>}
          {!busy && <Dropzone locale={locale} accept={ACCEPT} maxFileBytes={MEDIA_LIMITS.gifBytes} onFiles={pick} compact title={L.another} />}
        </div>
      )}

      <div class="card space-y-5 p-4 sm:p-5">
        <div class="flex flex-wrap items-end gap-3">
          <div class="w-40">
            <NumberField
              label={L.start}
              value={clip.start}
              min={0}
              max={duration != null ? Math.max(0, Math.floor((duration - MIN_SECONDS) * 10) / 10) : undefined}
              step={0.1}
              onCommit={(v) => {
                setStart(v);
                clearResult();
              }}
            />
          </div>
          {srcUrl && !previewFailed && (
            <button type="button" class="btn-secondary" onClick={useCurrent} disabled={busy}>
              <Icon name="clock" />
              {L.useCurrent}
            </button>
          )}
        </div>
        <RangeField
          label={L.length}
          value={Math.min(clip.duration, maxD)}
          min={MIN_SECONDS}
          max={maxD}
          step={0.5}
          display={(v) => formatSeconds(v, locale)}
          onChange={(d) => set({ duration: d })}
          hint={fmt(L.lengthHint, { max: formatSeconds(maxDurationFor(opts.fps), locale), fps: opts.fps, frames: MAX_FRAMES })}
          disabled={busy}
        />
        <Seg<number>
          label={L.fps}
          value={opts.fps}
          options={FPS_OPTIONS.map((f) => ({ value: f, label: String(f) }))}
          onChange={(fps) => set({ fps, duration: Math.min(opts.duration, maxDurationFor(fps)) })}
          hint={L.fpsHint}
          disabled={busy}
        />
        <Seg<number>
          label={L.width}
          value={opts.width}
          options={WIDTHS.map((w) => ({ value: w, label: `${w} px` }))}
          onChange={(width) => set({ width })}
          hint={L.widthHint}
          disabled={busy}
        />
        {srcW > 0 && (
          <p class="text-muted text-sm">
            {fmt(L.clip, {
              from: formatDuration(clip.start),
              to: formatDuration(clip.start + clip.duration),
              n: times.length,
              w: dims.w,
              h: dims.h,
            })}
          </p>
        )}
        <p class="hint">{L.note}</p>
        <p class="hint">{M.privacy}</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary btn-lg" onClick={make} disabled={!canMake}>
          <Icon name="md-gif" />
          {busy ? ui.processing : L.make}
        </button>
        {busy && (
          <button type="button" class="btn-secondary" onClick={() => abort.current?.abort()}>
            {ui.cancel}
          </button>
        )}
      </div>

      {busy && <ProgressBar value={progress} label={label} />}
      <ErrorMessage messages={error} />
      <ResultCard locale={locale} result={result} checker={false} onReset={clear} />
    </div>
  );
}
