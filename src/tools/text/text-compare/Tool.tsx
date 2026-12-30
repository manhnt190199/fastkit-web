import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { formatNumber } from '@/lib/format';
import { readJson, writeJson } from '@/lib/storage';
import { downloadText } from '@/lib/download';
import { runWorker } from '@/lib/worker-client';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import {
  diffTexts,
  toUnifiedText,
  MAX_DIFF_LINES,
  WORKER_THRESHOLD_CHARS,
  WORKER_THRESHOLD_LINES,
  type DiffOptions,
  type DiffResult,
} from '@/lib/text/diff';
import { countLines } from '@/lib/text/lines';
import { TextInput } from '@/lib/text/ui';
import { DiffView, type ViewMode } from './DiffView';

const T = {
  vi: {
    a: 'Văn bản gốc',
    b: 'Văn bản mới',
    swap: 'Đổi chỗ hai văn bản',
    options: 'Tuỳ chọn so sánh',
    ignoreCase: 'Bỏ qua khác biệt hoa/thường',
    ignoreWs: 'Bỏ qua khác biệt khoảng trắng',
    view: 'Cách hiển thị',
    split: 'Song song',
    inline: 'Gộp',
    compare: 'So sánh',
    comparing: 'Đang so sánh…',
    big: 'Văn bản lớn: bấm “So sánh” để xem kết quả (chạy nền, không làm đứng trang).',
    added: '{n} dòng thêm',
    removed: '{n} dòng xoá',
    modified: '{n} dòng sửa',
    unchanged: '{n} dòng giống nhau',
    identical: 'Hai văn bản giống hệt nhau.',
    identicalOpts: 'Hai văn bản giống nhau (theo tuỳ chọn bỏ qua đã chọn).',
    coarse: 'Hai văn bản khác nhau rất nhiều nên một số đoạn được so sánh gần đúng.',
    tooLarge: 'Văn bản quá dài ({n} dòng). Công cụ chỉ so sánh tối đa {max} dòng mỗi bên.',
    empty: 'Nhập hoặc dán hai văn bản để xem điểm khác nhau.',
    downloadDiff: 'Tải về .txt',
    copyDiff: 'Sao chép kết quả',
    file: 'so-sanh-van-ban.txt',
  },
  en: {
    a: 'Original text',
    b: 'Changed text',
    swap: 'Swap texts',
    options: 'Compare options',
    ignoreCase: 'Ignore case differences',
    ignoreWs: 'Ignore whitespace differences',
    view: 'View',
    split: 'Side by side',
    inline: 'Unified',
    compare: 'Compare',
    comparing: 'Comparing…',
    big: 'Large text: press “Compare” to see the result (it runs in the background, so the page stays responsive).',
    added: '{n} added',
    removed: '{n} removed',
    modified: '{n} changed',
    unchanged: '{n} unchanged',
    identical: 'The two texts are identical.',
    identicalOpts: 'The two texts match (with the selected ignore options).',
    coarse: 'The texts differ a lot, so some sections are compared approximately.',
    tooLarge: 'Text too long ({n} lines). The tool compares up to {max} lines per side.',
    empty: 'Type or paste two texts to see what changed.',
    downloadDiff: 'Download .txt',
    copyDiff: 'Copy result',
    file: 'text-diff.txt',
  },
} as const;

interface Opts {
  ignoreCase: boolean;
  ignoreWhitespace: boolean;
  view: ViewMode;
}
const OPT_KEY = 'text-compare:opts';

function loadOpts(): Opts {
  const v = readJson<Partial<Opts>>(OPT_KEY, {});
  return {
    ignoreCase: v.ignoreCase === true,
    ignoreWhitespace: v.ignoreWhitespace === true,
    view: v.view === 'inline' ? 'inline' : 'split',
  };
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [opts, setOpts] = useState<Opts>(loadOpts);
  const [result, setResult] = useState<DiffResult | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const linesA = countLines(a);
  const linesB = countLines(b);
  const maxLines = Math.max(linesA, linesB);
  const tooLarge = maxLines > MAX_DIFF_LINES;
  const heavy = a.length + b.length > WORKER_THRESHOLD_CHARS || linesA + linesB > WORKER_THRESHOLD_LINES;
  const dopts: DiffOptions = { ignoreCase: opts.ignoreCase, ignoreWhitespace: opts.ignoreWhitespace };

  const setOpt = <K extends keyof Opts>(k: K, v: Opts[K]) => {
    const next = { ...opts, [k]: v };
    setOpts(next);
    writeJson(OPT_KEY, next);
  };

  const show = (r: DiffResult | null) => {
    setResult(r);
    setVersion((x) => x + 1);
    setStale(false);
  };

  /** So sánh trong Web Worker (văn bản lớn) để không khoá giao diện. */
  const runHeavy = async () => {
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setBusy(true);
    setError(null);
    try {
      const r = await runWorker<DiffResult>(
        () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
        { a, b, opts: dopts },
        [],
        { signal: ctl.signal },
      );
      if (!ctl.signal.aborted) show(r);
    } catch (e) {
      if ((e as { code?: string }).code === 'aborted') return;
      show(null);
      setError(describeError(e, ui));
    } finally {
      if (abort.current === ctl) setBusy(false);
    }
  };

  // Văn bản nhỏ: so sánh ngay khi gõ (chờ 200 ms sau lần gõ cuối). Văn bản lớn: chờ bấm nút.
  useEffect(() => {
    abort.current?.abort();
    setBusy(false);
    if (tooLarge) {
      show(null);
      setError(
        fmt(L.tooLarge, { n: formatNumber(maxLines, locale), max: formatNumber(MAX_DIFF_LINES, locale) }),
      );
      return;
    }
    setError(null);
    if (!a && !b) {
      show(null);
      return;
    }
    if (heavy) {
      setStale(true);
      return;
    }
    const id = setTimeout(() => {
      try {
        show(diffTexts(a, b, dopts));
      } catch (e) {
        show(null);
        setError(describeError(e, ui));
      }
    }, 200);
    return () => clearTimeout(id);
  }, [a, b, opts.ignoreCase, opts.ignoreWhitespace]);

  useEffect(() => () => abort.current?.abort(), []);

  const s = result?.stats;
  const unified = result && !result.identical ? toUnifiedText(result.rows) : '';
  const chip = 'rounded-lg px-3 py-1';

  return (
    <div class="space-y-5">
      <div class="grid gap-4 md:grid-cols-2">
        <TextInput id="tc-a" label={L.a} value={a} onChange={setA} locale={locale} rows={10} />
        <TextInput id="tc-b" label={L.b} value={b} onChange={setB} locale={locale} rows={10} />
      </div>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          class="btn-secondary"
          disabled={!a && !b}
          onClick={() => {
            setA(b);
            setB(a);
          }}
        >
          <Icon name="refresh" />
          {L.swap}
        </button>
        <fieldset class="flex flex-wrap gap-x-4">
          <legend class="sr-only">{L.options}</legend>
          <label class="check">
            <input
              type="checkbox"
              checked={opts.ignoreCase}
              onChange={(e) => setOpt('ignoreCase', e.currentTarget.checked)}
            />
            {L.ignoreCase}
          </label>
          <label class="check">
            <input
              type="checkbox"
              checked={opts.ignoreWhitespace}
              onChange={(e) => setOpt('ignoreWhitespace', e.currentTarget.checked)}
            />
            {L.ignoreWs}
          </label>
        </fieldset>
        <div class="seg" role="group" aria-label={L.view}>
          <button type="button" aria-pressed={opts.view === 'split'} onClick={() => setOpt('view', 'split')}>
            {L.split}
          </button>
          <button
            type="button"
            aria-pressed={opts.view === 'inline'}
            onClick={() => setOpt('view', 'inline')}
          >
            {L.inline}
          </button>
        </div>
      </div>

      {heavy && !tooLarge && (
        <div class="alert-info flex-wrap items-center justify-between">
          <p>{L.big}</p>
          <button type="button" class="btn-primary" onClick={runHeavy} disabled={busy || !stale}>
            {L.compare}
          </button>
        </div>
      )}
      {busy && <ProgressBar label={L.comparing} />}
      <ErrorMessage messages={error} />

      <div aria-live="polite" class="space-y-3">
        {!result && !error && !busy && <p class="hint">{L.empty}</p>}
        {result?.identical && (
          <div class="alert-success">
            <Icon name="check" class="mt-0.5 shrink-0" />
            <p>{opts.ignoreCase || opts.ignoreWhitespace ? L.identicalOpts : L.identical}</p>
          </div>
        )}
        {result && s && !result.identical && (
          <ul class="flex flex-wrap gap-2 text-sm font-semibold">
            <li class={`bg-success-soft text-success ${chip}`}>
              <span aria-hidden="true">+ </span>
              {fmt(L.added, { n: formatNumber(s.added, locale) })}
            </li>
            <li class={`bg-error-soft text-error ${chip}`}>
              <span aria-hidden="true">− </span>
              {fmt(L.removed, { n: formatNumber(s.removed, locale) })}
            </li>
            <li class={`bg-warning-soft text-warning ${chip}`}>
              <span aria-hidden="true">± </span>
              {fmt(L.modified, { n: formatNumber(s.modified, locale) })}
            </li>
            <li class={`bg-surface-2 text-muted ${chip}`}>
              {fmt(L.unchanged, { n: formatNumber(s.unchanged, locale) })}
            </li>
          </ul>
        )}
        {result?.coarse && <p class="alert-warning">{L.coarse}</p>}
      </div>

      {result && !result.identical && (
        <>
          <DiffView key={version} result={result} mode={opts.view} locale={locale} />
          <div class="flex flex-wrap gap-2">
            <CopyButton text={unified} locale={locale} label={L.copyDiff} />
            <button type="button" class="btn-secondary" onClick={() => downloadText(unified, L.file)}>
              <Icon name="download" />
              {L.downloadDiff}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
