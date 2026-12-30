import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { Locale } from '@/tools/registry';
import { formatBytes, formatNumber } from '@/lib/format';
import { readJson, writeJson } from '@/lib/storage';
import { detectKind, KIND_LABEL, KIND_MIME, SNIFF_BYTES } from '@/lib/security/magic-bytes';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { DownloadButton } from '@/ui/DownloadButton';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { base64ToBytes, Base64Error, bytesToBase64, decodeText, encodeText, EXT, PREVIEWABLE } from './logic';

const T = {
  vi: {
    tabs: 'Loại dữ liệu',
    tabText: 'Văn bản',
    tabFile: 'File',
    direction: 'Chiều chuyển đổi',
    encode: 'Mã hoá',
    decode: 'Giải mã',
    urlSafe: 'URL-safe (- và _ thay cho + và /)',
    noPad: 'Bỏ dấu = ở cuối',
    inputText: 'Văn bản cần mã hoá',
    inputB64: 'Chuỗi Base64 cần giải mã',
    outB64: 'Kết quả Base64',
    outText: 'Văn bản đã giải mã',
    swap: 'Dùng kết quả làm đầu vào',
    errInvalidChar: 'Ký tự “{c}” ở vị trí {pos} không thuộc bảng mã Base64.',
    errBadLength: 'Độ dài chuỗi Base64 không hợp lệ (có thể bị thiếu ký tự khi sao chép).',
    errBadPadding: 'Dấu = (padding) đặt sai chỗ.',
    errNotUtf8: 'Giải mã được nhưng dữ liệu không phải văn bản UTF-8 — có thể là file. Hãy dùng thẻ “File”.',
    fileToB64: 'File → Base64',
    b64ToFile: 'Base64 → File',
    chooseFile: 'Chọn file',
    fileLimit: 'Mọi loại file, tối đa {max}. File được đọc ngay trên máy bạn.',
    fileTooLarge: '“{name}” quá lớn ({size}). Giới hạn là {max}.',
    fileEmpty: '“{name}” là file rỗng.',
    asDataUrl: 'Xuất dạng Data URL (data:…;base64,…)',
    truncated: 'Ô kết quả chỉ hiển thị một phần; nút Sao chép và Tải về luôn lấy đầy đủ.',
    decodeFile: 'Giải mã thành file',
    detected: 'Loại file nhận dạng: {type} · {size}',
    unknown: 'không xác định (sẽ lưu đuôi .bin)',
    preview: 'Xem trước ảnh đã giải mã',
    noPreview:
      'Chỉ xem trước ảnh PNG, JPG, WebP, GIF. Các loại khác (kể cả SVG, HTML) chỉ cho tải về, không mở trực tiếp.',
    b64File: 'base64.txt',
    decodedBase: 'giai-ma-base64',
    chars: 'ký tự',
  },
  en: {
    tabs: 'Data type',
    tabText: 'Text',
    tabFile: 'File',
    direction: 'Direction',
    encode: 'Encode',
    decode: 'Decode',
    urlSafe: 'URL-safe (- and _ instead of + and /)',
    noPad: 'Remove trailing =',
    inputText: 'Text to encode',
    inputB64: 'Base64 to decode',
    outB64: 'Base64 result',
    outText: 'Decoded text',
    swap: 'Use result as input',
    errInvalidChar: 'Character “{c}” at position {pos} is not valid Base64.',
    errBadLength: 'Invalid Base64 length (some characters may have been lost when copying).',
    errBadPadding: 'Padding (=) is in the wrong place.',
    errNotUtf8: 'Decoded, but the data is not UTF-8 text — it is probably a file. Use the “File” tab.',
    fileToB64: 'File → Base64',
    b64ToFile: 'Base64 → File',
    chooseFile: 'Choose file',
    fileLimit: 'Any file type, up to {max}. The file is read on your device.',
    fileTooLarge: '“{name}” is too large ({size}). The limit is {max}.',
    fileEmpty: '“{name}” is empty.',
    asDataUrl: 'Output as a Data URL (data:…;base64,…)',
    truncated: 'Only part of the result is shown; Copy and Download always use the full text.',
    decodeFile: 'Decode to file',
    detected: 'Detected file type: {type} · {size}',
    unknown: 'unknown (saved as .bin)',
    preview: 'Preview of the decoded image',
    noPreview:
      'Only PNG, JPG, WebP and GIF images are previewed. Other types (including SVG and HTML) can only be downloaded, never opened here.',
    b64File: 'base64.txt',
    decodedBase: 'decoded-base64',
    chars: 'characters',
  },
} as const;

type L = (typeof T)['vi'] | (typeof T)['en'];

const MAX_FILE = 10 * 1024 * 1024;
const MAX_B64_CHARS = Math.ceil((MAX_FILE * 4) / 3) + 4096;
const DISPLAY_LIMIT = 100_000;
const OPT_KEY = 'base64:opts';

interface Opts {
  tab: 'text' | 'file';
  decode: boolean;
  urlSafe: boolean;
  noPad: boolean;
  dataUrl: boolean;
}

function loadOpts(): Opts {
  const v = readJson<Partial<Opts>>(OPT_KEY, {});
  return {
    tab: v.tab === 'file' ? 'file' : 'text',
    decode: v.decode === true,
    urlSafe: v.urlSafe === true,
    noPad: v.noPad === true,
    dataUrl: v.dataUrl === true,
  };
}

function b64Error(L: L, r: { code: string; pos?: number; found?: string }): string {
  if (r.code === 'invalidChar') return fmt(L.errInvalidChar, { c: r.found ?? '?', pos: (r.pos ?? 0) + 1 });
  if (r.code === 'badLength') return L.errBadLength;
  if (r.code === 'badPadding') return L.errBadPadding;
  return L.errNotUtf8;
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [opts, setOpts] = useState<Opts>(loadOpts);
  const set = <K extends keyof Opts>(k: K, v: Opts[K]) => {
    const next = { ...opts, [k]: v };
    setOpts(next);
    writeJson(OPT_KEY, next);
  };
  return (
    <div class="space-y-5">
      <div class="seg" role="group" aria-label={L.tabs}>
        <button type="button" aria-pressed={opts.tab === 'text'} onClick={() => set('tab', 'text')}>
          {L.tabText}
        </button>
        <button type="button" aria-pressed={opts.tab === 'file'} onClick={() => set('tab', 'file')}>
          {L.tabFile}
        </button>
      </div>
      {opts.tab === 'text' ? (
        <TextTab locale={locale} opts={opts} set={set} />
      ) : (
        <FileTab locale={locale} opts={opts} set={set} />
      )}
    </div>
  );
}

interface TabProps {
  locale: Locale;
  opts: Opts;
  set: <K extends keyof Opts>(k: K, v: Opts[K]) => void;
}

function TextTab({ locale, opts, set }: TabProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const live = useLive(
    () => {
      if (!text) return { ok: true as const, text: '' };
      return opts.decode ? decodeText(text) : { ok: true as const, text: encodeText(text, opts) };
    },
    [text, opts.decode, opts.urlSafe, opts.noPad],
    text.length,
  );
  const r = live.value;
  const out = r?.ok ? r.text : '';

  return (
    <div class="space-y-5">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div class="seg" role="group" aria-label={L.direction}>
          <button type="button" aria-pressed={!opts.decode} onClick={() => set('decode', false)}>
            {L.encode}
          </button>
          <button type="button" aria-pressed={opts.decode} onClick={() => set('decode', true)}>
            {L.decode}
          </button>
        </div>
        {!opts.decode && (
          <>
            <label class="check">
              <input
                type="checkbox"
                checked={opts.urlSafe}
                onChange={(e) => set('urlSafe', e.currentTarget.checked)}
              />
              {L.urlSafe}
            </label>
            <label class="check">
              <input
                type="checkbox"
                checked={opts.noPad}
                onChange={(e) => set('noPad', e.currentTarget.checked)}
              />
              {L.noPad}
            </label>
          </>
        )}
      </div>
      <TextInput
        id="b64-input"
        label={opts.decode ? L.inputB64 : L.inputText}
        value={text}
        onChange={setText}
        locale={locale}
        rows={8}
      />
      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      <div aria-live="polite">{r && !r.ok && <ErrorMessage messages={b64Error(L, r)} />}</div>
      <OutputBox
        id="b64-output"
        label={opts.decode ? L.outText : L.outB64}
        value={out}
        locale={locale}
        filename={L.b64File}
        rows={8}
        displayLimit={DISPLAY_LIMIT}
        extra={
          <button
            type="button"
            class="btn-ghost"
            disabled={!out}
            onClick={() => {
              setText(out);
              set('decode', !opts.decode);
            }}
          >
            <Icon name="refresh" />
            {L.swap}
          </button>
        }
      />
      {out.length > DISPLAY_LIMIT && <p class="hint">{L.truncated}</p>}
    </div>
  );
}

function FileTab({ locale, opts, set }: TabProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; size: number; b64: string; mime: string } | null>(null);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [b64, setB64] = useState('');
  const [decoded, setDecoded] = useState<{ blob: Blob; kind: string | null; size: number } | null>(null);
  const [decErr, setDecErr] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  // Thu hồi object URL ảnh xem trước khi đổi kết quả / rời trang.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setFileErr(null);
    setFile(null);
    const name = f.name || 'file';
    if (f.size === 0) return setFileErr(fmt(L.fileEmpty, { name }));
    if (f.size > MAX_FILE)
      return setFileErr(
        fmt(L.fileTooLarge, { name, size: formatBytes(f.size, locale), max: formatBytes(MAX_FILE, locale) }),
      );
    setBusy(true);
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const kind = detectKind(bytes.subarray(0, SNIFF_BYTES));
      setFile({
        name,
        size: f.size,
        b64: bytesToBase64(bytes),
        mime: kind ? KIND_MIME[kind] : 'application/octet-stream',
      });
    } catch (e) {
      setFileErr(describeError(e, ui, name));
    } finally {
      setBusy(false);
    }
  };

  const decodeFile = () => {
    setDecErr(null);
    setDecoded(null);
    setPreview(null);
    try {
      const bytes = base64ToBytes(b64);
      if (!bytes.length) return;
      const kind = detectKind(bytes.subarray(0, SNIFF_BYTES));
      const blob = new Blob([bytes as BlobPart], {
        type: kind ? KIND_MIME[kind] : 'application/octet-stream',
      });
      setDecoded({ blob, kind, size: bytes.length });
      // Chỉ ảnh raster mới được xem trước; SVG/HTML… không bao giờ được hiển thị trực tiếp.
      if (kind && (PREVIEWABLE as readonly string[]).includes(kind)) setPreview(URL.createObjectURL(blob));
    } catch (e) {
      if (e instanceof Base64Error) setDecErr(b64Error(L, e));
      else setDecErr(describeError(e, ui));
    }
  };

  const output = file ? (opts.dataUrl ? `data:${file.mime};base64,${file.b64}` : file.b64) : '';
  const ext = decoded?.kind ? (EXT[decoded.kind] ?? 'bin') : 'bin';

  return (
    <div class="space-y-6">
      <section class="card space-y-4 p-4">
        <h2 class="text-lg font-semibold">{L.fileToB64}</h2>
        <div class="flex flex-wrap items-center gap-3">
          <button type="button" class="btn-primary" disabled={busy} onClick={() => fileRef.current?.click()}>
            <Icon name="upload" />
            {busy ? ui.processing : L.chooseFile}
          </button>
          <input
            ref={fileRef}
            type="file"
            class="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const el = e.currentTarget;
              const f = el.files?.[0];
              el.value = '';
              void onFile(f);
            }}
          />
          <p class="hint">{fmt(L.fileLimit, { max: formatBytes(MAX_FILE, locale) })}</p>
        </div>
        <ErrorMessage messages={fileErr} />
        <label class="check">
          <input
            type="checkbox"
            checked={opts.dataUrl}
            onChange={(e) => set('dataUrl', e.currentTarget.checked)}
          />
          {L.asDataUrl}
        </label>
        {file && (
          <>
            <p class="text-sm" aria-live="polite">
              <span class="font-semibold break-all">{file.name}</span> · {formatBytes(file.size, locale)} →{' '}
              {formatNumber(output.length, locale)} {L.chars}
            </p>
            <OutputBox
              id="b64-file-output"
              label={L.outB64}
              value={output}
              locale={locale}
              filename={L.b64File}
              rows={6}
              displayLimit={DISPLAY_LIMIT}
            />
            {output.length > DISPLAY_LIMIT && <p class="hint">{L.truncated}</p>}
          </>
        )}
      </section>

      <section class="card space-y-4 p-4">
        <h2 class="text-lg font-semibold">{L.b64ToFile}</h2>
        <TextInput
          id="b64-file-input"
          label={L.inputB64}
          value={b64}
          onChange={(v) => {
            setB64(v);
            setDecoded(null);
            setDecErr(null);
            setPreview(null);
          }}
          locale={locale}
          rows={6}
          maxChars={MAX_B64_CHARS}
        />
        <button type="button" class="btn-primary" disabled={!b64.trim()} onClick={decodeFile}>
          {L.decodeFile}
        </button>
        <div aria-live="polite" class="space-y-3">
          <ErrorMessage messages={decErr} />
          {decoded && (
            <>
              <p class="text-sm">
                {fmt(L.detected, {
                  type: decoded.kind ? KIND_LABEL[decoded.kind as keyof typeof KIND_LABEL] : L.unknown,
                  size: formatBytes(decoded.size, locale),
                })}
              </p>
              <DownloadButton blob={decoded.blob} filename={`${L.decodedBase}.${ext}`} locale={locale} />
              {preview ? (
                <figure class="space-y-1">
                  <img
                    src={preview}
                    alt={L.preview}
                    class="checker border-line max-h-80 max-w-full rounded-lg border object-contain"
                  />
                  <figcaption class="hint">{L.preview}</figcaption>
                </figure>
              ) : (
                <p class="hint">{L.noPreview}</p>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
