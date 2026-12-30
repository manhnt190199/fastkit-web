import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { formatBytes } from '@/lib/format';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { runWorker } from '@/lib/worker-client';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { ProgressBar } from '@/ui/ProgressBar';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { TextInput } from '@/lib/text/ui';
import { algsForHexLength, digest, HASH_ALGS, normalizeHash, subtleAvailable, toHex, type HashAlg } from './logic';

const T = {
  vi: {
    tabs: 'Nguồn dữ liệu',
    tabText: 'Văn bản',
    tabFile: 'File',
    algs: 'Thuật toán',
    upper: 'Chữ IN HOA (A–F)',
    input: 'Văn bản cần băm (mã hoá UTF-8)',
    chooseFile: 'Chọn file',
    fileLimit: 'Mọi loại file, tối đa {max}. File được đọc ngay trên máy bạn, không tải lên đâu cả.',
    fileTooLarge: '“{name}” quá lớn ({size}). Giới hạn là {max}.',
    hashing: 'Đang tính hash…',
    results: 'Kết quả',
    noAlg: 'Hãy chọn ít nhất một thuật toán.',
    compare: 'So sánh với hash mong đợi (tuỳ chọn)',
    comparePh: 'Dán mã hash từ trang tải phần mềm…',
    match: 'Khớp với {alg} — dữ liệu giống bản gốc.',
    noMatch: 'Không khớp với hash nào ở trên.',
    maybeAlg: 'Độ dài chuỗi này giống {algs} — hãy bật thuật toán đó.',
    noSubtle:
      'Trang đang chạy qua kết nối không phải https nên trình duyệt tắt WebCrypto. Công cụ dùng bản JavaScript tương đương — kết quả giống hệt, chỉ chậm hơn với file lớn.',
    md5Note: 'MD5 và SHA-1 đã bị phá về mặt va chạm: chỉ dùng để kiểm tra lỗi tải file, không dùng cho bảo mật.',
  },
  en: {
    tabs: 'Input source',
    tabText: 'Text',
    tabFile: 'File',
    algs: 'Algorithms',
    upper: 'UPPERCASE hex (A–F)',
    input: 'Text to hash (UTF-8 encoded)',
    chooseFile: 'Choose file',
    fileLimit: 'Any file type, up to {max}. The file is read on your device and never uploaded.',
    fileTooLarge: '“{name}” is too large ({size}). The limit is {max}.',
    hashing: 'Calculating hashes…',
    results: 'Results',
    noAlg: 'Select at least one algorithm.',
    compare: 'Compare with an expected hash (optional)',
    comparePh: 'Paste the hash from the download page…',
    match: 'Matches {alg} — the data is identical to the original.',
    noMatch: 'Does not match any hash above.',
    maybeAlg: 'This length looks like {algs} — turn that algorithm on.',
    noSubtle:
      'This page is not served over https, so the browser disables WebCrypto. A JavaScript implementation is used instead — the results are identical, just slower for large files.',
    md5Note: 'MD5 and SHA-1 are broken for collisions: use them only to detect corrupted downloads, not for security.',
  },
} as const;

const MAX_FILE = 100 * 1024 * 1024;

interface Opts {
  tab: string;
  algs: string[];
  upper: boolean;
}
const DEFAULTS: Opts = { tab: 'text', algs: ['MD5', 'SHA-1', 'SHA-256', 'SHA-512'], upper: false };

type Results = Partial<Record<HashAlg, string>>;

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [opts, set] = usePersisted<Opts>('hash-generator:opts', DEFAULTS, { tab: ['text', 'file'] });
  const algs = HASH_ALGS.filter((a) => opts.algs.includes(a));
  const [text, setText] = useState('');
  const [textRes, setTextRes] = useState<Results>({});
  const [file, setFile] = useState<File | null>(null);
  const [fileRes, setFileRes] = useState<Results>({});
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expected, setExpected] = useState('');
  const abort = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [hasSubtle] = useState(subtleAvailable);
  const algKey = algs.join(',');

  // Văn bản: tính lại sau mỗi lần gõ (chờ 150 ms).
  useEffect(() => {
    let cancelled = false;
    const id = setTimeout(async () => {
      const bytes = new TextEncoder().encode(text);
      const out: Results = {};
      try {
        for (const a of algs) out[a] = toHex(await digest(a, bytes));
        if (!cancelled) setTextRes(out);
      } catch (e) {
        if (!cancelled) setError(describeError(e, ui));
      }
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [text, algKey]);

  // File: băm trong Worker mỗi khi đổi file hoặc thuật toán.
  useEffect(() => {
    abort.current?.abort();
    setFileRes({});
    if (!file || !algs.length) return;
    const ctl = new AbortController();
    abort.current = ctl;
    setProgress(0);
    setError(null);
    runWorker<Results>(
      () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
      { file, algs },
      [],
      { signal: ctl.signal, onProgress: setProgress },
    ).then(
      (r) => {
        if (ctl.signal.aborted) return;
        setFileRes(r);
        setProgress(null);
      },
      (e: { code?: string }) => {
        if (e.code === 'aborted') return;
        setProgress(null);
        setError(describeError(e, ui, file.name));
      },
    );
    return () => ctl.abort();
  }, [file, algKey]);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    setError(null);
    if (f.size > MAX_FILE) {
      setFile(null);
      setError(
        fmt(L.fileTooLarge, {
          name: f.name || 'file',
          size: formatBytes(f.size, locale),
          max: formatBytes(MAX_FILE, locale),
        }),
      );
      return;
    }
    setFile(f);
  };

  const toggleAlg = (a: HashAlg, on: boolean) =>
    set('algs', on ? [...opts.algs.filter((x) => x !== a), a] : opts.algs.filter((x) => x !== a));

  const res: Results = opts.tab === 'file' ? fileRes : text ? textRes : {};
  const shown = algs.filter((a) => res[a]);
  const exp = normalizeHash(expected);
  const matched = exp ? shown.find((a) => res[a] === exp) : undefined;
  const suggest = exp && !matched ? algsForHexLength(exp).filter((a) => !algs.includes(a)) : [];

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

      <fieldset>
        <legend class="label">{L.algs}</legend>
        <div class="flex flex-wrap gap-x-4">
          {HASH_ALGS.map((a) => (
            <label key={a} class="check">
              <input type="checkbox" checked={algs.includes(a)} onChange={(e) => toggleAlg(a, e.currentTarget.checked)} />
              {a}
            </label>
          ))}
          <label class="check">
            <input type="checkbox" checked={opts.upper} onChange={(e) => set('upper', e.currentTarget.checked)} />
            {L.upper}
          </label>
        </div>
      </fieldset>

      {!hasSubtle && <p class="alert-info">{L.noSubtle}</p>}

      {opts.tab === 'text' ? (
        <TextInput id="hash-input" label={L.input} value={text} onChange={setText} locale={locale} rows={6} />
      ) : (
        <div class="card space-y-3 p-4">
          <div class="flex flex-wrap items-center gap-3">
            <button
              type="button"
              class="btn-primary"
              disabled={progress != null}
              onClick={() => fileRef.current?.click()}
            >
              <Icon name="upload" />
              {L.chooseFile}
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
                onFile(f);
              }}
            />
            <p class="hint">{fmt(L.fileLimit, { max: formatBytes(MAX_FILE, locale) })}</p>
          </div>
          {file && (
            <p class="text-sm">
              <span class="font-semibold break-all">{file.name}</span> · {formatBytes(file.size, locale)}
            </p>
          )}
          {progress != null && <ProgressBar value={progress} label={L.hashing} />}
        </div>
      )}

      <ErrorMessage messages={error} />
      {!algs.length && <p class="alert-warning">{L.noAlg}</p>}

      {shown.length > 0 && (
        <section class="space-y-2" aria-live="polite">
          <h2 class="label">{L.results}</h2>
          <ul class="space-y-2">
            {shown.map((a) => {
              const hex = opts.upper ? res[a]!.toUpperCase() : res[a]!;
              return (
                <li
                  key={a}
                  class={`card flex flex-wrap items-center gap-2 p-3 ${matched === a ? 'border-success' : ''}`}
                >
                  <span class="w-20 shrink-0 text-sm font-semibold">{a}</span>
                  <code class="min-w-0 flex-1 font-mono text-sm break-all">{hex}</code>
                  <CopyButton text={hex} locale={locale} class="btn-ghost btn-sm" />
                </li>
              );
            })}
          </ul>
          {(algs.includes('MD5') || algs.includes('SHA-1')) && <p class="hint">{L.md5Note}</p>}
        </section>
      )}

      <div>
        <label for="hash-expected" class="label">
          {L.compare}
        </label>
        <input
          id="hash-expected"
          class="field font-mono"
          value={expected}
          placeholder={L.comparePh}
          spellcheck={false}
          autoComplete="off"
          onInput={(e) => setExpected(e.currentTarget.value)}
        />
        <div aria-live="polite" class="mt-2 space-y-2">
          {exp && shown.length > 0 && matched && (
            <p class="alert-success">
              <Icon name="check" class="mt-0.5 shrink-0" />
              {fmt(L.match, { alg: matched })}
            </p>
          )}
          {exp && shown.length > 0 && !matched && (
            <div class="alert-error" role="alert">
              <Icon name="alert" class="mt-0.5 shrink-0" />
              <p>
                {L.noMatch} {suggest.length > 0 && fmt(L.maybeAlg, { algs: suggest.join(', ') })}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
