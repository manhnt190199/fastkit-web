/**
 * Chuyển đổi video MOV/WEBM/MKV/MP4 → MP4 / WebM / MOV.
 * Codec phù hợp thì chỉ đóng gói lại (remux, nhanh, không giảm chất lượng); không thì mã hoá lại bằng WebCodecs.
 * Tuỳ chọn giảm độ phân giải (1080p/720p/480p) và chất lượng. File không rời máy người dùng.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  Mp4OutputFormat,
  MovOutputFormat,
  Quality,
  WebMOutputFormat,
  getEncodableAudioCodecs,
  getEncodableVideoCodecs,
  type AudioCodec,
  type ConversionAudioOptions,
  type ConversionVideoOptions,
  type OutputFormat,
  type VideoCodec,
} from 'mediabunny';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ProgressBar } from '@/ui/ProgressBar';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { DownloadButton } from '@/ui/DownloadButton';
import { Icon } from '@/ui/Icon';
import { t, fmt } from '@/i18n';
import { formatBytes } from '@/lib/format';
import { Seg, useStoredOptions } from '@/lib/image/controls';
import { CheckField } from '@/lib/image-kit/ui';
import { convertMedia, ensureMp3Encoder, hasWebCodecsVideo, probeMedia, type MediaInfo } from '../shared/media';
import { MEDIA_LIMITS, codecLabel, outputName, variantTarget } from '../shared/logic';
import { BigFileNote, MEDIA_T, MediaInfoCard, describeMediaError, useObjectUrl } from '../shared/ui';
import {
  CONTAINERS,
  CONTAINER_INFO,
  COPY_AUDIO,
  COPY_VIDEO,
  PREFER_AUDIO,
  QUALITIES,
  RESOLUTIONS,
  isFastPath,
  outputSize,
  planTrack,
  sanitize,
  videoMustTranscode,
  videoPreference,
  type Container,
  type ConvertOptions,
  type TrackPlan,
  type VideoQuality,
} from './logic';

const ACCEPT: FileKind[] = ['mp4', 'mov', 'webm', 'mkv'];

const T = {
  vi: {
    drop: 'Kéo thả video cần chuyển đổi vào đây',
    another: 'Chọn video khác',
    format: 'Chuyển sang',
    mp4Hint: 'MP4 phát được trên hầu hết điện thoại, máy tính, TV và mạng xã hội.',
    webmHint: 'WebM hợp để nhúng lên web; một số TV, máy Windows cũ và phần mềm dựng phim không mở được.',
    movHint: 'MOV là định dạng của Apple (QuickTime, iMovie, Final Cut).',
    res: 'Độ phân giải',
    keep: 'Giữ nguyên',
    resHint: 'Tính theo cạnh ngắn, áp dụng cho cả video dọc. Giảm độ phân giải giúp file nhỏ hơn nhưng phải mã hoá lại.',
    quality: 'Chất lượng khi mã hoá lại',
    high: 'Cao',
    medium: 'Vừa',
    low: 'Thấp (file nhỏ)',
    compat: 'Chuyển hình sang H.264 để mở được trên mọi máy (chậm hơn)',
    compatHint: 'Video {codec} (VD quay bằng iPhone) có thể không mở được trên máy Windows hoặc TV đời cũ.',
    checking: 'Đang kiểm tra khả năng của trình duyệt…',
    fast: 'Chế độ nhanh: chỉ đóng gói lại sang {f}, không mã hoá lại — giữ nguyên chất lượng, xong trong chốc lát.',
    slow: 'Cần mã hoá lại {what} sang {codec}. Việc này dùng nhiều CPU và có thể mất vài phút với video dài; hãy giữ tab này mở.',
    video: 'hình',
    audio: 'âm thanh',
    audioDrop: 'Trình duyệt này không chuyển được âm thanh {codec} sang {f} nên video kết quả sẽ không có tiếng.',
    noVideoEnc: 'Trình duyệt này chưa mã hoá được video sang {f}. Hãy chọn định dạng khác hoặc dùng Chrome/Edge bản mới.',
    undecodable: 'Trình duyệt này không giải mã được hình {codec} nên không thể mã hoá lại. Hãy giữ nguyên độ phân giải hoặc thử Chrome/Edge trên máy tính.',
    start: 'Chuyển đổi',
    remux: 'Đang đóng gói lại…',
    encoding: 'Đang mã hoá lại video…',
    done: 'Xong: {name} · {before} → {after}',
    droppedAfter: 'Đã bỏ luồng âm thanh vì trình duyệt không xử lý được.',
    noWebCodecs: 'Trình duyệt này chưa có WebCodecs: chỉ đóng gói lại được video có codec phù hợp, không giảm độ phân giải được.',
  },
  en: {
    drop: 'Drop the video to convert here',
    another: 'Choose another video',
    format: 'Convert to',
    mp4Hint: 'MP4 plays on most phones, computers, TVs and social networks.',
    webmHint: 'WebM is great for embedding on the web; some TVs, older Windows PCs and video editors cannot open it.',
    movHint: 'MOV is the Apple format (QuickTime, iMovie, Final Cut).',
    res: 'Resolution',
    keep: 'Keep original',
    resHint: 'Measured on the short side, so it also works for vertical video. Lower resolution means smaller files but requires re-encoding.',
    quality: 'Quality when re-encoding',
    high: 'High',
    medium: 'Medium',
    low: 'Low (small file)',
    compat: 'Convert the picture to H.264 so it plays everywhere (slower)',
    compatHint: '{codec} video (e.g. recorded on an iPhone) may not play on older Windows PCs or TVs.',
    checking: 'Checking what this browser can do…',
    fast: 'Fast mode: the streams are just repackaged into {f}, not re-encoded — same quality, done in moments.',
    slow: 'The {what} must be re-encoded to {codec}. This is CPU-heavy and can take a few minutes for long videos; keep this tab open.',
    video: 'video',
    audio: 'audio',
    audioDrop: "This browser can't convert the {codec} audio to {f}, so the result will have no sound.",
    noVideoEnc: "This browser can't encode video for {f}. Pick another format or use a recent Chrome/Edge.",
    undecodable: "This browser can't decode {codec} video, so it can't be re-encoded. Keep the original resolution or try Chrome/Edge on a computer.",
    start: 'Convert',
    remux: 'Repackaging…',
    encoding: 'Re-encoding video…',
    done: 'Done: {name} · {before} → {after}',
    droppedAfter: "The audio track was dropped because this browser couldn't process it.",
    noWebCodecs: "This browser has no WebCodecs: only videos with compatible codecs can be repackaged, and resizing isn't available.",
  },
} as const;

interface Plan {
  video: TrackPlan | null;
  audio: TrackPlan | null;
  size: { w: number; h: number; scaled: boolean } | null;
}

interface Result {
  blob: Blob;
  name: string;
  audioDropped: boolean;
}

function outputFormat(c: Container, bytes: number): OutputFormat {
  // File lớn: bỏ "fast start" (chỉ mục ở cuối file) để không phải giữ hai bản dữ liệu trong RAM khi hoàn tất.
  const fastStart = bytes > 200 * 1024 * 1024 ? false : 'in-memory';
  if (c === 'webm') return new WebMOutputFormat();
  if (c === 'mov') return new MovOutputFormat({ fastStart });
  return new Mp4OutputFormat({ fastStart });
}

async function computePlan(info: MediaInfo, o: ConvertOptions): Promise<Plan> {
  const v = info.video;
  const a = info.audio;
  let video: TrackPlan | null = null;
  let size: Plan['size'] = null;
  if (v) {
    const must = videoMustTranscode(v.codec, v.width, v.height, o);
    size = outputSize(v.width, v.height, o.res);
    const friendly = COPY_VIDEO[o.format];
    const needEnc = must || !v.codec || !friendly.includes(v.codec);
    const prefer = videoPreference(o);
    const enc = needEnc && hasWebCodecsVideo()
      ? await getEncodableVideoCodecs(prefer as VideoCodec[], { width: size.w, height: size.h }).catch(() => [] as VideoCodec[])
      : [];
    const accepts = o.format === 'webm' ? ['vp8', 'vp9', 'av1'] : ['avc', 'hevc', 'vp9', 'av1', 'vp8', 'prores'];
    video = planTrack(v.codec, friendly, prefer, enc, must, !!v.codec && accepts.includes(v.codec));
  }
  let audio: TrackPlan | null = null;
  if (a) {
    const friendly = COPY_AUDIO[o.format];
    let enc: string[] = [];
    if (!a.codec || !friendly.includes(a.codec)) {
      const native = PREFER_AUDIO[o.format].filter((c) => c !== 'mp3') as AudioCodec[];
      // (MP3 không hỏi canEncodeAudio trước khi đăng ký LAME — Mediabunny ghi nhớ kết quả "false".)
      enc = await getEncodableAudioCodecs(native, { numberOfChannels: Math.min(2, a.channels || 2), sampleRate: 48000 }).catch(
        () => [] as AudioCodec[],
      );
      // Không có AAC/Opus: MP4/MOV vẫn nhận MP3 (bộ mã hoá LAME, không cần WebCodecs mã hoá).
      if (!enc.length && PREFER_AUDIO[o.format].includes('mp3')) {
        await ensureMp3Encoder();
        enc = ['mp3'];
      }
      if (!a.canDecode) enc = [];
    }
    // MP4/MOV chứa được hầu hết codec âm thanh: không mã hoá được thì vẫn chép thẳng (VD Opus trong MP4).
    audio = planTrack(a.codec, friendly, PREFER_AUDIO[o.format], enc, false, o.format !== 'webm' && !!a.codec && !a.codec.startsWith('pcm-'));
  }
  return { video, audio, size };
}

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const M = MEDIA_T[locale];
  const ui = t(locale).ui;
  const [opts, setOpts] = useStoredOptions('video-converter:opts', sanitize);
  const [cf, setCf] = useState<CheckedFile | null>(null);
  const [info, setInfo] = useState<MediaInfo | null>(null);
  const [probing, setProbing] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const abort = useRef<AbortController | null>(null);
  const url = useObjectUrl(result?.blob);
  const webcodecs = hasWebCodecsVideo();

  useEffect(() => {
    const to = variantTarget(variant, CONTAINERS);
    if (to && to !== opts.format) setOpts({ format: to });
    return () => abort.current?.abort();
  }, []);

  // Kế hoạch (chép thẳng / mã hoá lại) cập nhật theo file và tuỳ chọn.
  useEffect(() => {
    setPlan(null);
    if (!info) return;
    let alive = true;
    computePlan(info, opts).then(
      (p) => alive && setPlan(p),
      () => alive && setPlan({ video: { action: 'fail' }, audio: null, size: null }),
    );
    return () => {
      alive = false;
    };
  }, [info, opts.format, opts.res, opts.compat]);

  const pick = async (files: CheckedFile[]) => {
    const f = files[0];
    if (!f) return;
    abort.current?.abort();
    setCf(f);
    setInfo(null);
    setResult(null);
    setError(null);
    setProbing(true);
    try {
      const i = await probeMedia(f.file);
      if (!i.video) setError(M.errors.noVideo);
      setInfo(i);
    } catch (e) {
      setError(describeMediaError(e, locale, f.file.name));
    } finally {
      setProbing(false);
    }
  };

  const clear = () => {
    abort.current?.abort();
    setCf(null);
    setInfo(null);
    setResult(null);
    setError(null);
  };

  const v = info?.video ?? null;
  const fLabel = CONTAINER_INFO[opts.format].label;
  const vPlan = plan?.video ?? null;
  const aPlan = plan?.audio ?? null;
  const videoUndecodable = vPlan?.action === 'transcode' && v && !v.canDecode;
  const blocked = !plan || !v || vPlan?.action === 'fail' || !!videoUndecodable;
  const fast = plan ? isFastPath(vPlan, aPlan) : false;

  const run = async () => {
    if (!cf || !info || !plan || blocked || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    setProgress(0);
    const ac = new AbortController();
    abort.current = ac;
    try {
      const vp = plan.video;
      const ap = plan.audio;
      const video: ConversionVideoOptions =
        vp?.action === 'transcode'
          ? {
              codec: vp.codec as VideoCodec,
              ...(plan.size?.scaled ? { width: plan.size.w, height: plan.size.h, fit: 'fill' as const } : {}),
              quality: new Quality(opts.quality),
              forceTranscode: true,
            }
          : {};
      const audio: ConversionAudioOptions =
        !ap || ap.action === 'copy'
          ? {}
          : ap.action === 'transcode'
            ? { codec: ap.codec as AudioCodec, quality: new Quality({ bitrate: 192_000 }), forceTranscode: true }
            : { discard: true };
      if (ap?.action === 'transcode' && ap.codec === 'mp3') await ensureMp3Encoder();
      const r = await convertMedia({
        file: cf.file,
        format: outputFormat(opts.format, cf.file.size),
        video,
        audio,
        require: 'video',
        signal: ac.signal,
        onProgress: setProgress,
      });
      const ci = CONTAINER_INFO[opts.format];
      setResult({
        blob: new Blob([r.buffer], { type: ci.mime }),
        name: outputName(cf.file.name, ci.ext, 'video'),
        audioDropped: !!info.audio && (ap?.action === 'fail' || r.discarded.some((d) => d.track.type === 'audio')),
      });
    } catch (err) {
      setError(ac.signal.aborted ? M.cancelled : describeMediaError(err, locale, cf.file.name));
    } finally {
      abort.current = null;
      setBusy(false);
    }
  };

  const minSide = v ? Math.min(v.width, v.height) : 0;
  const showCompat = !!v && opts.format !== 'webm' && !!v.codec && v.codec !== 'avc';
  const hint = opts.format === 'mp4' ? L.mp4Hint : opts.format === 'webm' ? L.webmHint : L.movHint;
  const what =
    vPlan?.action === 'transcode' && aPlan?.action === 'transcode'
      ? `${L.video} + ${L.audio}`
      : vPlan?.action === 'transcode'
        ? L.video
        : L.audio;
  const toCodec =
    vPlan?.action === 'transcode' ? codecLabel(vPlan.codec) : aPlan?.action === 'transcode' ? codecLabel(aPlan.codec) : '';

  return (
    <div class="space-y-6">
      {!webcodecs && (
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>{L.noWebCodecs}</span>
        </p>
      )}
      {!cf ? (
        <Dropzone locale={locale} accept={ACCEPT} maxFileBytes={MEDIA_LIMITS.videoBytes} onFiles={pick} toolId={toolId} title={L.drop} />
      ) : (
        <div class="space-y-3">
          <MediaInfoCard locale={locale} name={cf.file.name} size={cf.file.size} info={info} loading={probing} onRemove={busy ? undefined : clear} />
          {!busy && <Dropzone locale={locale} accept={ACCEPT} maxFileBytes={MEDIA_LIMITS.videoBytes} onFiles={pick} compact title={L.another} />}
        </div>
      )}

      <div class="card space-y-5 p-4 sm:p-5">
        <Seg<Container>
          label={L.format}
          value={opts.format}
          options={CONTAINERS.map((c) => ({ value: c, label: CONTAINER_INFO[c].label, disabled: busy }))}
          onChange={(format) => setOpts({ format })}
          hint={hint}
        />
        <Seg<number>
          label={L.res}
          value={opts.res && minSide && minSide <= opts.res ? 0 : opts.res}
          options={RESOLUTIONS.map((r) => ({
            value: r,
            label: r === 0 ? L.keep : `${r}p`,
            disabled: busy || (r !== 0 && !!minSide && minSide <= r) || (r !== 0 && !webcodecs),
          }))}
          onChange={(res) => setOpts({ res })}
          hint={L.resHint}
        />
        {showCompat && (
          <div>
            <CheckField label={L.compat} checked={opts.compat} onChange={(compat) => setOpts({ compat })} disabled={busy || !webcodecs} />
            <p class="hint mt-1">{fmt(L.compatHint, { codec: codecLabel(v.codec) })}</p>
          </div>
        )}
        {vPlan?.action === 'transcode' && (
          <Seg<VideoQuality>
            label={L.quality}
            value={opts.quality}
            options={QUALITIES.map((q) => ({ value: q, label: L[q], disabled: busy }))}
            onChange={(quality) => setOpts({ quality })}
          />
        )}
        {info && v && !plan && <p class="hint">{L.checking}</p>}
        {plan && v && !blocked && (
          <p class={fast ? 'alert-success' : 'alert-info'}>
            <Icon name={fast ? 'bolt' : 'clock'} class="mt-0.5 shrink-0" />
            <span>{fast ? fmt(L.fast, { f: fLabel }) : fmt(L.slow, { what, codec: toCodec })}</span>
          </p>
        )}
        {plan && aPlan?.action === 'fail' && info?.audio && (
          <p class="alert-warning">
            <Icon name="alert" class="mt-0.5 shrink-0" />
            <span>{fmt(L.audioDrop, { codec: codecLabel(info.audio.codec), f: fLabel })}</span>
          </p>
        )}
        <p class="hint">{M.privacy}</p>
      </div>

      {plan && v && vPlan?.action === 'fail' && <ErrorMessage messages={fmt(L.noVideoEnc, { f: fLabel })} />}
      {plan && videoUndecodable && <ErrorMessage messages={fmt(L.undecodable, { codec: codecLabel(v?.codec) })} />}
      {cf && <BigFileNote size={cf.file.size} locale={locale} />}

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary btn-lg" onClick={run} disabled={!cf || blocked || busy || probing}>
          <Icon name="md-video" />
          {busy ? ui.processing : L.start}
        </button>
        {busy && (
          <button type="button" class="btn-secondary" onClick={() => abort.current?.abort()}>
            {ui.cancel}
          </button>
        )}
      </div>

      {busy && <ProgressBar value={progress} label={fast ? L.remux : L.encoding} />}
      <ErrorMessage messages={error} />

      <div aria-live="polite">
        {result && url && cf && (
          <div class="card space-y-3 p-4">
            <p class="font-semibold">
              {fmt(L.done, {
                name: result.name,
                before: formatBytes(cf.file.size, locale),
                after: formatBytes(result.blob.size, locale),
              })}
            </p>
            {result.audioDropped && <p class="hint">{L.droppedAfter}</p>}
            {/* Xem trước: trình duyệt có thể không phát được mọi codec (VD HEVC trên Firefox) dù file vẫn đúng. */}
            <video controls playsInline preload="metadata" src={url} class="mx-auto max-h-96 w-full rounded-lg bg-black" />
            <div class="flex flex-wrap gap-2">
              <DownloadButton blob={result.blob} filename={result.name} locale={locale} />
              <button type="button" class="btn-secondary" onClick={clear}>
                <Icon name="refresh" />
                {ui.reset}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

