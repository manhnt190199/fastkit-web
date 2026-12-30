/**
 * Chuyển đổi âm thanh hàng loạt: MP3, M4A, AAC, WAV, OGG, OPUS, FLAC, WEBM → MP3 / M4A (AAC) / OGG (Opus) / WAV / FLAC.
 * Mediabunny + WebCodecs; MP3 bằng LAME (WebAssembly). File không rời máy người dùng.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { LIMITS } from '@/config/limits';
import { Dropzone } from '@/ui/Dropzone';
import { FileList } from '@/ui/FileList';
import { ProgressBar } from '@/ui/ProgressBar';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { t, fmt } from '@/i18n';
import { downloadBlob } from '@/lib/download';
import { makeZip } from '@/lib/zip';
import { formatBytes } from '@/lib/format';
import { nextId } from '@/lib/image/batch';
import { Seg, useStoredOptions } from '@/lib/image/controls';
import { CheckField } from '@/lib/image-kit/ui';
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
import { MEDIA_T, describeMediaError, mediaSummary } from '../shared/ui';
import {
  BITRATES,
  DEFAULT_BITRATE,
  FORMATS,
  FORMAT_INFO,
  SAMPLE_RATES,
  clampBitrate,
  isLossy,
  planAudio,
  sanitize,
  type AudioFormat,
  type AudioOptions,
} from './logic';

const ACCEPT: FileKind[] = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'opus', 'flac', 'webm'];

const T = {
  vi: {
    drop: 'Kéo thả file âm thanh vào đây',
    selected: 'File đã chọn ({count}/{max})',
    clearAll: 'Bỏ tất cả',
    format: 'Chuyển sang',
    bitrate: 'Chất lượng (bitrate)',
    bitrateHint: 'Dung lượng file do bitrate quyết định. 64–128 kbps đủ cho giọng nói, ghi âm; 192–320 kbps cho nhạc.',
    oggHint: 'OGG dùng codec Opus: file nhỏ, chất lượng tốt, nhưng một số máy nghe nhạc/ô tô cũ không mở được.',
    m4aHint: 'M4A (AAC) phát tốt trên iPhone, iTunes, Android và hầu hết trình duyệt.',
    wavHint: 'WAV không nén (PCM 16-bit): giữ trọn chất lượng đã giải mã nhưng file lớn hơn nhiều so với MP3.',
    flacHint: 'FLAC nén không mất dữ liệu: nhỏ hơn WAV, chất lượng như bản giải mã.',
    mp3Hint: 'MP3 mở được trên gần như mọi thiết bị.',
    unsupported: 'Trình duyệt này chưa mã hoá được {f}. Hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới, hoặc chọn định dạng khác.',
    mono: 'Gộp thành mono (1 kênh) — hợp với ghi âm giọng nói',
    monoHint: 'WAV/FLAC mono nhỏ khoảng một nửa so với stereo. Với MP3/M4A/OGG, dung lượng theo bitrate: khi gộp mono có thể chọn bitrate thấp hơn mà vẫn rõ lời.',
    rate: 'Tần số lấy mẫu',
    keep: 'Giữ nguyên',
    rateHint: 'Opus luôn dùng 48 kHz. Đổi tần số không làm âm thanh hay hơn.',
    start: 'Chuyển đổi',
    progress: 'Đang chuyển {i}/{n}: {name}',
    summary: 'Đã chuyển {ok}/{n} file · {before} → {after}',
    zip: 'am-thanh-da-chuyen.zip',
    zipping: 'Đang đóng gói…',
    downloadOne: 'Tải {name}',
    fallback:
      'Trình duyệt này chưa có WebCodecs cho âm thanh nên chỉ chuyển được sang MP3 hoặc WAV, file tối đa {max}.',
    copyNote: 'Giữ nguyên dữ liệu âm thanh (không mã hoá lại)',
  },
  en: {
    drop: 'Drop audio files here',
    selected: 'Selected files ({count}/{max})',
    clearAll: 'Remove all',
    format: 'Convert to',
    bitrate: 'Quality (bitrate)',
    bitrateHint: 'File size is set by the bitrate. 64–128 kbps is enough for speech and recordings; 192–320 kbps for music.',
    oggHint: 'OGG uses the Opus codec: small files and good quality, but some older car stereos and players cannot open it.',
    m4aHint: 'M4A (AAC) plays well on iPhone, iTunes, Android and most browsers.',
    wavHint: 'WAV is uncompressed (16-bit PCM): it keeps everything that was decoded, but files are much bigger than MP3.',
    flacHint: 'FLAC is lossless compression: smaller than WAV with the same decoded quality.',
    mp3Hint: 'MP3 opens on almost any device.',
    unsupported: "This browser can't encode {f}. Use a recent Chrome, Edge, Firefox or Safari, or pick another format.",
    mono: 'Mix down to mono (1 channel) — good for voice recordings',
    monoHint: 'Mono WAV/FLAC files are about half the size of stereo. For MP3/M4A/OGG the size follows the bitrate: with mono you can pick a lower bitrate and speech stays clear.',
    rate: 'Sample rate',
    keep: 'Keep original',
    rateHint: 'Opus always uses 48 kHz. Changing the sample rate does not improve the sound.',
    start: 'Convert',
    progress: 'Converting {i}/{n}: {name}',
    summary: 'Converted {ok}/{n} files · {before} → {after}',
    zip: 'converted-audio.zip',
    zipping: 'Zipping…',
    downloadOne: 'Download {name}',
    fallback: "This browser has no WebCodecs audio support, so only MP3 or WAV output works, for files up to {max}.",
    copyNote: 'Audio data kept as is (not re-encoded)',
  },
} as const;

interface Entry {
  id: string;
  cf: CheckedFile;
  info: MediaInfo | null;
  infoFailed?: boolean;
}

interface Result {
  id: string;
  name: string;
  srcSize: number;
  blob?: Blob;
  url?: string;
  copied?: boolean;
  error?: string;
}

type Support = { m4a: boolean; ogg: boolean; flac: boolean } | null;

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const M = MEDIA_T[locale];
  const ui = t(locale).ui;
  const [opts, setOpts] = useStoredOptions('audio-converter:opts', sanitize);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);
  const [support, setSupport] = useState<Support>(null);
  const abort = useRef<AbortController | null>(null);
  const urls = useRef(new Set<string>());
  const live = useRef<Entry[]>([]);
  live.current = entries;
  const webcodecs = typeof window === 'undefined' ? true : hasWebCodecsAudio();

  const set = (p: Partial<AudioOptions>) => setOpts(p);

  useEffect(() => {
    // Trang biến thể (VD m4a-mp3): chọn sẵn định dạng đích.
    const to = variantTarget(variant, FORMATS);
    if (to && to !== opts.format) setOpts({ format: to, bitrate: isLossy(to) ? DEFAULT_BITRATE[to] : opts.bitrate });
    let alive = true;
    detectAudioEncoders().then((s) => alive && setSupport(s));
    return () => {
      alive = false;
      abort.current?.abort();
      urls.current.forEach((u) => URL.revokeObjectURL(u));
      urls.current.clear();
    };
  }, []);

  const available = (f: AudioFormat): boolean | null => {
    if (!webcodecs) return f === 'mp3' || f === 'wav';
    if (f === 'mp3' || f === 'wav') return true;
    return support ? support[f] : null;
  };
  const format: AudioFormat = available(opts.format) === false ? 'mp3' : opts.format;

  const freeResults = () => {
    results.forEach((r) => {
      if (r.url && urls.current.delete(r.url)) URL.revokeObjectURL(r.url);
    });
    setResults([]);
  };

  const addFiles = async (files: CheckedFile[]) => {
    const room = LIMITS.maxFiles - live.current.length;
    const add: Entry[] = files.slice(0, Math.max(0, room)).map((cf) => ({ id: nextId(), cf, info: null }));
    setError(files.length > room ? fmt(ui.errors.tooMany, { max: LIMITS.maxFiles }) : null);
    setEntries((prev) => [...prev, ...add]);
    // Đọc thông tin (thời lượng, codec) — chỉ đọc phần đầu file nên nhanh.
    for (const e of add) {
      const info = await probeMedia(e.cf.file).catch(() => null);
      setEntries((prev) => prev.map((x) => (x.id === e.id ? { ...x, info, infoFailed: !info } : x)));
    }
  };

  const removeAt = (i: number) => setEntries(entries.filter((_, k) => k !== i));
  const reset = () => {
    abort.current?.abort();
    freeResults();
    setEntries([]);
    setError(null);
  };

  const convertOne = async (e: Entry, o: AudioOptions, signal: AbortSignal, onP: (v: number) => void) => {
    const file = e.cf.file;
    const info = FORMAT_INFO[o.format];
    const out = audioOutputFormat(o.format);
    const bitrate = isLossy(o.format) ? clampBitrate(o.format, o.bitrate) * 1000 : undefined;
    const viaWebAudio = async () => {
      if ((o.format !== 'mp3' && o.format !== 'wav') || !canUseWebAudioFallback(file)) throw new MediaError('webcodecs');
      return {
        buffer: await encodeViaWebAudio({
          file,
          format: out,
          codec: info.codec,
          quality: bitrateQuality(bitrate),
          channels: o.mono ? 1 : undefined,
          sampleRate: o.sampleRate || (o.format === 'mp3' ? 44100 : 48000),
          signal,
          onProgress: onP,
        }),
        copied: false,
      };
    };
    if (o.format === 'mp3') await ensureMp3Encoder();
    if (!webcodecs) return viaWebAudio();
    const a = e.info?.audio;
    const plan = planAudio(
      { kind: e.cf.kind, codec: a?.codec ?? null, channels: a?.channels ?? 2, sampleRate: a?.sampleRate ?? 48000 },
      o,
    );
    try {
      const r = await convertMedia({
        file,
        format: out,
        audio: audioConversionOptions(plan),
        video: { discard: true },
        require: 'audio',
        signal,
        onProgress: onP,
      });
      return { buffer: r.buffer, copied: plan.copy };
    } catch (err) {
      // AudioDecoder không nhận codec này (VD AAC trên một số bản Chromium): thử giải mã bằng Web Audio.
      if (err instanceof MediaError && err.code === 'undecodable' && (o.format === 'mp3' || o.format === 'wav') && canUseWebAudioFallback(file))
        return viaWebAudio();
      throw err;
    }
  };

  const run = async () => {
    if (!entries.length || running) return;
    freeResults();
    setError(null);
    setRunning(true);
    setProgress(0);
    const ac = new AbortController();
    abort.current = ac;
    const o = { ...opts, format };
    const out: Result[] = [];
    const n = entries.length;
    for (let i = 0; i < n; i++) {
      if (ac.signal.aborted) break;
      const e = entries[i]!;
      const name = e.cf.file.name || 'audio';
      setLabel(fmt(L.progress, { i: i + 1, n, name }));
      try {
        const r = await convertOne(e, o, ac.signal, (v) => setProgress((i + v) / n));
        const blob = new Blob([r.buffer], { type: FORMAT_INFO[o.format].mime });
        const url = URL.createObjectURL(blob);
        urls.current.add(url);
        out.push({ id: e.id, name: outputName(name, FORMAT_INFO[o.format].ext, 'audio'), srcSize: e.cf.file.size, blob, url, copied: r.copied });
      } catch (err) {
        if (ac.signal.aborted) break;
        out.push({ id: e.id, name, srcSize: e.cf.file.size, error: describeMediaError(err, locale, name) ?? M.cancelled });
      }
      setResults([...out]);
      setProgress((i + 1) / n);
    }
    if (ac.signal.aborted) setError(M.cancelled);
    abort.current = null;
    setRunning(false);
  };

  const ok = results.filter((r) => r.blob);
  const downloadAll = async () => {
    if (ok.length < 2) return;
    setZipping(true);
    try {
      downloadBlob(await makeZip(ok.map((r) => ({ name: r.name, blob: r.blob! }))), L.zip);
    } catch (err) {
      setError(describeMediaError(err, locale));
    } finally {
      setZipping(false);
    }
  };

  const lossy = isLossy(format);
  const hint =
    format === 'ogg' ? L.oggHint : format === 'm4a' ? L.m4aHint : format === 'wav' ? L.wavHint : format === 'flac' ? L.flacHint : L.mp3Hint;
  const room = LIMITS.maxFiles - entries.length;
  const before = ok.reduce((s, r) => s + r.srcSize, 0);
  const after = ok.reduce((s, r) => s + (r.blob?.size ?? 0), 0);
  // FLAC chỉ hiện khi trình duyệt mã hoá được (hiếm) để không làm rối lựa chọn.
  const shown = FORMATS.filter((f) => f !== 'flac' || available('flac') === true);

  return (
    <div class="space-y-6">
      {!webcodecs && (
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>{fmt(L.fallback, { max: formatBytes(MEDIA_LIMITS.webAudioFallbackBytes, locale) })}</span>
        </p>
      )}
      {entries.length === 0 ? (
        <Dropzone
          locale={locale}
          accept={ACCEPT}
          multiple
          maxFiles={LIMITS.maxFiles}
          maxFileBytes={MEDIA_LIMITS.audioBytes}
          onFiles={addFiles}
          toolId={toolId}
          title={L.drop}
        />
      ) : (
        <section class="space-y-3" aria-label={fmt(L.selected, { count: entries.length, max: LIMITS.maxFiles })}>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-lg font-semibold">{fmt(L.selected, { count: entries.length, max: LIMITS.maxFiles })}</h2>
            <button type="button" class="btn-ghost btn-sm" onClick={reset} disabled={running}>
              <Icon name="trash" size={16} />
              {L.clearAll}
            </button>
          </div>
          <FileList
            locale={locale}
            items={entries.map((e) => ({
              id: e.id,
              name: e.cf.file.name,
              size: e.cf.file.size,
              meta: e.info ? mediaSummary(e.info, locale, { video: false }) : e.infoFailed ? undefined : M.reading,
            }))}
            onRemove={running ? undefined : removeAt}
          />
          {room > 0 && !running && (
            <Dropzone
              locale={locale}
              accept={ACCEPT}
              multiple
              maxFiles={room}
              maxFileBytes={MEDIA_LIMITS.audioBytes}
              onFiles={addFiles}
              compact
            />
          )}
        </section>
      )}

      <div class="card space-y-5 p-4 sm:p-5">
        <Seg<AudioFormat>
          label={L.format}
          value={format}
          options={shown.map((f) => {
            const off = available(f) === false;
            return {
              value: f,
              label: FORMAT_INFO[f].label,
              disabled: off || running,
              title: off ? fmt(L.unsupported, { f: FORMAT_INFO[f].label }) : undefined,
            };
          })}
          onChange={(f) => set({ format: f, bitrate: isLossy(f) ? clampBitrate(f, opts.bitrate) : opts.bitrate })}
          hint={
            <>
              {hint}
              {shown.some((f) => available(f) === false) && (
                <>
                  {' '}
                  {fmt(L.unsupported, {
                    f: shown
                      .filter((f) => available(f) === false)
                      .map((f) => FORMAT_INFO[f].label)
                      .join(', '),
                  })}
                </>
              )}
            </>
          }
        />
        {lossy && (
          <Seg<number>
            label={L.bitrate}
            value={clampBitrate(format, opts.bitrate)}
            options={BITRATES[format].map((b) => ({ value: b, label: `${formatInt(b, locale)} kbps` }))}
            onChange={(bitrate) => set({ bitrate })}
            hint={L.bitrateHint}
            disabled={running}
          />
        )}
        <div>
          <CheckField label={L.mono} checked={opts.mono} onChange={(mono) => set({ mono })} disabled={running} />
          <p class="hint mt-1">{L.monoHint}</p>
        </div>
        {format !== 'ogg' && (
          <Seg<number>
            label={L.rate}
            value={opts.sampleRate}
            options={SAMPLE_RATES.map((r) => ({
              value: r,
              label: r === 0 ? L.keep : `${new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US').format(r / 1000)} kHz`,
            }))}
            onChange={(sampleRate) => set({ sampleRate })}
            hint={L.rateHint}
            disabled={running}
          />
        )}
        <p class="hint">{M.privacy}</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary btn-lg" onClick={run} disabled={!entries.length || running}>
          <Icon name="md-audio" />
          {running ? ui.processing : L.start}
        </button>
        {running && (
          <button type="button" class="btn-secondary" onClick={() => abort.current?.abort()}>
            {ui.cancel}
          </button>
        )}
      </div>

      {running && <ProgressBar value={progress} label={label} />}
      <ErrorMessage messages={error} />

      <div aria-live="polite" class="space-y-4">
        {results.length > 0 && !running && (
          <div class="alert-success">
            <Icon name="check" class="mt-0.5 shrink-0" />
            <p>
              {fmt(L.summary, {
                ok: ok.length,
                n: results.length,
                before: formatBytes(before, locale),
                after: formatBytes(after, locale),
              })}
            </p>
          </div>
        )}
        {results.length > 0 && (
          <ul class="space-y-2">
            {results.map((r) => (
              <li key={r.id} class="card space-y-2 p-3">
                {r.error ? (
                  <div class="flex items-start gap-3">
                    <Icon name="alert" class="text-error mt-0.5 shrink-0" />
                    <div class="min-w-0">
                      <p class="truncate font-semibold" title={r.name}>
                        {r.name}
                      </p>
                      <p class="text-error text-sm break-words">{r.error}</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div class="flex flex-wrap items-center gap-3">
                      <div class="min-w-0 flex-1">
                        <p class="truncate font-semibold" title={r.name}>
                          {r.name}
                        </p>
                        <p class="text-muted text-sm">
                          {formatBytes(r.srcSize, locale)} → {formatBytes(r.blob?.size ?? 0, locale)}
                          {r.copied ? ` · ${L.copyNote}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        class="btn-secondary btn-sm"
                        onClick={() => r.blob && downloadBlob(r.blob, r.name)}
                        aria-label={fmt(L.downloadOne, { name: r.name })}
                      >
                        <Icon name="download" size={16} />
                        {ui.download}
                      </button>
                    </div>
                    {r.url && <audio controls preload="none" src={r.url} class="w-full" />}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        {results.length > 0 && !running && (
          <div class="flex flex-wrap gap-2">
            {ok.length > 1 && (
              <button type="button" class="btn-primary" onClick={downloadAll} disabled={zipping}>
                <Icon name="download" />
                {zipping ? L.zipping : ui.downloadAll}
              </button>
            )}
            {ok.length === 1 && (
              <button type="button" class="btn-primary" onClick={() => downloadBlob(ok[0]!.blob!, ok[0]!.name)}>
                <Icon name="download" />
                {ui.download}
              </button>
            )}
            <button type="button" class="btn-secondary" onClick={reset}>
              <Icon name="refresh" />
              {ui.reset}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
