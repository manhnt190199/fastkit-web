/**
 * Tách âm thanh từ video MP4/MOV/WEBM/MKV thành MP3, M4A hoặc WAV.
 * Video có âm thanh AAC → M4A: chép thẳng luồng (không mã hoá lại), gần như tức thì kể cả file lớn.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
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
import {
  MediaError,
  audioConversionOptions,
  audioOutputFormat,
  bitrateQuality,
  canUseWebAudioFallback,
  convertMedia,
  detectAudioEncoders,
  encodeViaWebAudio,
  ensureMp3Encoder,
  hasWebCodecsAudio,
  probeMedia,
  type MediaInfo,
} from '../shared/media';
import { MEDIA_LIMITS, formatInt, outputName, variantTarget } from '../shared/logic';
import { BigFileNote, MEDIA_T, MediaInfoCard, describeMediaError, useObjectUrl } from '../shared/ui';
import {
  EXTRACT_BITRATES,
  EXTRACT_FORMATS,
  EXTRACT_INFO,
  estimateBytes,
  planExtract,
  sanitize,
  type ExtractFormat,
} from './logic';

const ACCEPT: FileKind[] = ['mp4', 'mov', 'webm', 'mkv'];

const T = {
  vi: {
    drop: 'Kéo thả video cần tách âm thanh vào đây',
    format: 'Lưu âm thanh dạng',
    bitrate: 'Chất lượng (bitrate)',
    bitrateHint: '128 kbps đủ cho lời nói; 192–320 kbps cho nhạc.',
    copy: 'Nhanh: luồng âm thanh {codec} được chép nguyên vẹn sang M4A, không mã hoá lại nên không giảm chất lượng.',
    mp3Hint: 'MP3 mở được trên gần như mọi điện thoại, máy tính, loa và ô tô.',
    m4aHint: 'M4A (AAC) nhỏ gọn, phát tốt trên iPhone, Android và máy tính.',
    wavHint: 'WAV không nén, hợp để chỉnh sửa tiếp trong phần mềm âm thanh; file lớn.',
    m4aOff: 'Trình duyệt này chưa mã hoá được AAC nên chỉ tạo M4A khi video sẵn có âm thanh AAC. Hãy chọn MP3 hoặc WAV.',
    estimate: 'Dung lượng ước tính: khoảng {size}.',
    start: 'Tách âm thanh',
    working: 'Đang tách âm thanh…',
    done: 'Xong: {name} · {size}',
    another: 'Chọn video khác',
    fallback: 'Trình duyệt này chưa có WebCodecs cho âm thanh: chỉ tách được sang MP3/WAV với video tối đa {max}.',
  },
  en: {
    drop: 'Drop the video to extract audio from',
    format: 'Save audio as',
    bitrate: 'Quality (bitrate)',
    bitrateHint: '128 kbps is enough for speech; 192–320 kbps for music.',
    copy: 'Fast: the {codec} audio stream is copied into M4A as is — no re-encoding, no quality loss.',
    mp3Hint: 'MP3 plays on almost every phone, computer, speaker and car stereo.',
    m4aHint: 'M4A (AAC) is compact and plays well on iPhone, Android and computers.',
    wavHint: 'WAV is uncompressed — good for further editing in audio software; files are large.',
    m4aOff: "This browser can't encode AAC, so M4A only works when the video already has AAC audio. Pick MP3 or WAV.",
    estimate: 'Estimated size: about {size}.',
    start: 'Extract audio',
    working: 'Extracting audio…',
    done: 'Done: {name} · {size}',
    another: 'Choose another video',
    fallback: 'This browser has no WebCodecs audio support: only MP3/WAV extraction works, for videos up to {max}.',
  },
} as const;

interface Result {
  blob: Blob;
  name: string;
}

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const M = MEDIA_T[locale];
  const ui = t(locale).ui;
  const [opts, setOpts] = useStoredOptions('video-to-audio:opts', sanitize);
  const [cf, setCf] = useState<CheckedFile | null>(null);
  const [info, setInfo] = useState<MediaInfo | null>(null);
  const [probing, setProbing] = useState(false);
  const [aacOk, setAacOk] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const abort = useRef<AbortController | null>(null);
  const url = useObjectUrl(result?.blob);
  const webcodecs = hasWebCodecsAudio();

  useEffect(() => {
    const to = variantTarget(variant, EXTRACT_FORMATS);
    if (to && to !== opts.format) setOpts({ format: to });
    let alive = true;
    detectAudioEncoders().then((s) => alive && setAacOk(s.m4a));
    return () => {
      alive = false;
      abort.current?.abort();
    };
  }, []);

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
      setInfo(i);
      if (!i.audio) setError(M.errors.noAudio);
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

  const srcAudio = info?.audio ?? null;
  const m4aOff = webcodecs ? aacOk === false && srcAudio?.codec !== 'aac' : true;
  const format: ExtractFormat = opts.format === 'm4a' && m4aOff ? 'mp3' : opts.format;
  const p = planExtract(
    { codec: srcAudio?.codec ?? null, channels: srcAudio?.channels ?? 2, sampleRate: srcAudio?.sampleRate ?? 48000 },
    { ...opts, format },
  );
  const est = estimateBytes(p, info?.duration ?? null);

  const run = async () => {
    if (!cf || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    setProgress(0);
    const ac = new AbortController();
    abort.current = ac;
    const file = cf.file;
    const out = audioOutputFormat(format);
    const viaWebAudio = () => {
      if (format === 'm4a' || !canUseWebAudioFallback(file)) throw new MediaError('webcodecs');
      return encodeViaWebAudio({
        file,
        format: out,
        codec: EXTRACT_INFO[format].codec,
        quality: bitrateQuality(p.bitrate),
        sampleRate: format === 'mp3' ? 44100 : 48000,
        signal: ac.signal,
        onProgress: setProgress,
      });
    };
    try {
      if (format === 'mp3') await ensureMp3Encoder();
      let buffer: ArrayBuffer;
      if (!webcodecs) buffer = await viaWebAudio();
      else {
        try {
          buffer = (
            await convertMedia({
              file,
              format: out,
              video: { discard: true },
              audio: audioConversionOptions(p),
              require: 'audio',
              signal: ac.signal,
              onProgress: setProgress,
            })
          ).buffer;
        } catch (err) {
          if (err instanceof MediaError && err.code === 'undecodable' && format !== 'm4a' && canUseWebAudioFallback(file))
            buffer = await viaWebAudio();
          else throw err;
        }
      }
      const info2 = EXTRACT_INFO[format];
      setResult({ blob: new Blob([buffer], { type: info2.mime }), name: outputName(file.name, info2.ext, 'audio') });
    } catch (err) {
      setError(ac.signal.aborted ? M.cancelled : describeMediaError(err, locale, file.name));
    } finally {
      abort.current = null;
      setBusy(false);
    }
  };

  const hint = format === 'mp3' ? L.mp3Hint : format === 'm4a' ? L.m4aHint : L.wavHint;

  return (
    <div class="space-y-6">
      {!webcodecs && (
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>{fmt(L.fallback, { max: formatBytes(MEDIA_LIMITS.webAudioFallbackBytes, locale) })}</span>
        </p>
      )}
      {!cf ? (
        <Dropzone locale={locale} accept={ACCEPT} maxFileBytes={MEDIA_LIMITS.extractBytes} onFiles={pick} toolId={toolId} title={L.drop} />
      ) : (
        <div class="space-y-3">
          <MediaInfoCard
            locale={locale}
            name={cf.file.name}
            size={cf.file.size}
            info={info}
            loading={probing}
            onRemove={busy ? undefined : clear}
          />
          {!busy && <Dropzone locale={locale} accept={ACCEPT} maxFileBytes={MEDIA_LIMITS.extractBytes} onFiles={pick} compact title={L.another} />}
        </div>
      )}

      <div class="card space-y-5 p-4 sm:p-5">
        <Seg<ExtractFormat>
          label={L.format}
          value={format}
          options={EXTRACT_FORMATS.map((f) => ({
            value: f,
            label: EXTRACT_INFO[f].label,
            disabled: busy || (f === 'm4a' && m4aOff),
            title: f === 'm4a' && m4aOff ? L.m4aOff : undefined,
          }))}
          onChange={(f) => setOpts({ format: f })}
          hint={
            <>
              {hint}
              {m4aOff && aacOk === false && <> {L.m4aOff}</>}
            </>
          }
        />
        {p.copy && srcAudio ? (
          <p class="alert-success">
            <Icon name="bolt" class="mt-0.5 shrink-0" />
            <span>{fmt(L.copy, { codec: 'AAC' })}</span>
          </p>
        ) : (
          format !== 'wav' && (
            <Seg<number>
              label={L.bitrate}
              value={opts.bitrate}
              options={EXTRACT_BITRATES.filter((b) => format !== 'm4a' || b <= 256).map((b) => ({
                value: b,
                label: `${formatInt(b, locale)} kbps`,
              }))}
              onChange={(bitrate) => setOpts({ bitrate })}
              hint={L.bitrateHint}
              disabled={busy}
            />
          )
        )}
        {est != null && <p class="hint">{fmt(L.estimate, { size: formatBytes(est, locale) })}</p>}
        <p class="hint">{M.privacy}</p>
      </div>

      {cf && <BigFileNote size={cf.file.size} locale={locale} />}

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary btn-lg" onClick={run} disabled={!cf || !info?.audio || busy || probing}>
          <Icon name="md-extract" />
          {busy ? ui.processing : L.start}
        </button>
        {busy && (
          <button type="button" class="btn-secondary" onClick={() => abort.current?.abort()}>
            {ui.cancel}
          </button>
        )}
      </div>

      {busy && <ProgressBar value={progress} label={L.working} />}
      <ErrorMessage messages={error} />

      <div aria-live="polite">
        {result && url && (
          <div class="card space-y-3 p-4">
            <p class="font-semibold">{fmt(L.done, { name: result.name, size: formatBytes(result.blob.size, locale) })}</p>
            <audio controls preload="metadata" src={url} class="w-full" />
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
