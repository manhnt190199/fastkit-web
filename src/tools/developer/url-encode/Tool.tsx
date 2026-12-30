import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { Locale } from '@/tools/registry';
import { readJson, writeJson } from '@/lib/storage';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { CopyButton } from '@/ui/CopyButton';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { decodeUrl, encodeUrl, parseUrl, type UrlMode, type UrlParts, type UrlResult } from './logic';

const T = {
  vi: {
    mode: 'Chế độ',
    modes: { component: 'Mã hoá thành phần', full: 'Mã hoá toàn URL', decode: 'Giải mã' },
    hints: {
      component:
        'Dùng encodeURIComponent: mã hoá cả / ? & = # — phù hợp cho giá trị tham số, đoạn đường dẫn.',
      full: 'Dùng encodeURI: giữ nguyên cấu trúc URL (/ ? & = #), chỉ mã hoá dấu cách, tiếng Việt, ký tự đặc biệt.',
      decode: 'Đổi các chuỗi %XX trở lại ký tự gốc.',
    },
    plus: 'Coi dấu + là dấu cách (dữ liệu form)',
    input: 'Văn bản hoặc URL',
    output: 'Kết quả',
    errBadPercent: 'Chuỗi “{s}” ở vị trí {pos} không hợp lệ: sau % phải là 2 chữ số hex (VD %20).',
    errBadUtf8: 'Chuỗi “{s}” ở vị trí {pos} không giải mã được thành ký tự UTF-8.',
    errBadUtf8NoPos: 'Chuỗi % không giải mã được thành ký tự UTF-8.',
    errSurrogate: 'Văn bản chứa ký tự Unicode bị hỏng (nửa cặp surrogate) nên không mã hoá được.',
    analyze: 'Phân tích URL',
    analyzeHint: 'Nhập một URL đầy đủ (VD https://example.com/trang?q=1) để xem từng phần.',
    assumed: 'Không thấy giao thức nên đã tạm thêm https:// để phân tích.',
    parts: {
      protocol: 'Giao thức',
      username: 'Tên đăng nhập',
      password: 'Mật khẩu',
      hostname: 'Tên miền (host)',
      port: 'Cổng',
      origin: 'Origin',
      pathname: 'Đường dẫn',
      search: 'Chuỗi truy vấn',
      hash: 'Neo (#)',
    },
    params: 'Tham số truy vấn (đã giải mã)',
    key: 'Tên',
    value: 'Giá trị',
    noParams: 'URL không có tham số truy vấn.',
    file: 'url.txt',
  },
  en: {
    mode: 'Mode',
    modes: { component: 'Encode component', full: 'Encode full URL', decode: 'Decode' },
    hints: {
      component:
        'Uses encodeURIComponent: also encodes / ? & = # — right for query values and path segments.',
      full: 'Uses encodeURI: keeps the URL structure (/ ? & = #) and only encodes spaces, accents and special characters.',
      decode: 'Turns %XX sequences back into the original characters.',
    },
    plus: 'Treat + as a space (form data)',
    input: 'Text or URL',
    output: 'Result',
    errBadPercent: '“{s}” at position {pos} is invalid: % must be followed by two hex digits (e.g. %20).',
    errBadUtf8: '“{s}” at position {pos} does not decode to valid UTF-8 characters.',
    errBadUtf8NoPos: 'The % sequences do not decode to valid UTF-8 characters.',
    errSurrogate: 'The text contains a broken Unicode character (lone surrogate) and cannot be encoded.',
    analyze: 'URL breakdown',
    analyzeHint: 'Enter a full URL (e.g. https://example.com/page?q=1) to see each part.',
    assumed: 'No scheme found, so https:// was added for parsing.',
    parts: {
      protocol: 'Protocol',
      username: 'Username',
      password: 'Password',
      hostname: 'Host',
      port: 'Port',
      origin: 'Origin',
      pathname: 'Path',
      search: 'Query string',
      hash: 'Fragment (#)',
    },
    params: 'Query parameters (decoded)',
    key: 'Name',
    value: 'Value',
    noParams: 'This URL has no query parameters.',
    file: 'url.txt',
  },
} as const;

const MODES: UrlMode[] = ['component', 'full', 'decode'];
const OPT_KEY = 'url-encode:opts';

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [opts, setOpts] = useState(() => {
    const v = readJson<{ mode?: UrlMode; plus?: boolean }>(OPT_KEY, {});
    return {
      mode: MODES.includes(v.mode as UrlMode) ? (v.mode as UrlMode) : 'component',
      plus: v.plus === true,
    };
  });
  const set = (next: typeof opts) => {
    setOpts(next);
    writeJson(OPT_KEY, next);
  };

  const live = useLive<UrlResult>(
    () => (opts.mode === 'decode' ? decodeUrl(text, opts.plus) : encodeUrl(text, opts.mode)),
    [text, opts],
    text.length,
  );
  const r = live.value;
  const out = r?.ok ? r.text : '';
  const err =
    r && !r.ok
      ? r.code === 'badPercent'
        ? fmt(L.errBadPercent, { s: r.snippet ?? '%', pos: (r.pos ?? 0) + 1 })
        : r.code === 'badUtf8'
          ? r.pos != null
            ? fmt(L.errBadUtf8, { s: r.snippet ?? '', pos: r.pos + 1 })
            : L.errBadUtf8NoPos
          : L.errSurrogate
      : null;

  // Phân tích URL: lấy dòng đầu của ô nhập (nếu đang giải mã thì phân tích chuỗi gốc — URL API tự giải mã tham số).
  const parts = useMemo(() => {
    const first = text.trim().split(/\r?\n/)[0] ?? '';
    return first.length <= 8000 ? parseUrl(first) : null;
  }, [text]);

  return (
    <div class="space-y-5">
      <div class="space-y-2">
        <div class="seg" role="group" aria-label={L.mode}>
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={opts.mode === m}
              onClick={() => set({ ...opts, mode: m })}
            >
              {L.modes[m]}
            </button>
          ))}
        </div>
        <p class="hint">{L.hints[opts.mode]}</p>
        {opts.mode === 'decode' && (
          <label class="check">
            <input
              type="checkbox"
              checked={opts.plus}
              onChange={(e) => set({ ...opts, plus: e.currentTarget.checked })}
            />
            {L.plus}
          </label>
        )}
      </div>

      <TextInput id="url-input" label={L.input} value={text} onChange={setText} locale={locale} rows={5} />
      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      <div aria-live="polite">
        <ErrorMessage messages={err} />
      </div>
      <OutputBox id="url-output" label={L.output} value={out} locale={locale} filename={L.file} rows={5} />

      <section class="card space-y-3 p-4" aria-live="polite">
        <h2 class="text-lg font-semibold">{L.analyze}</h2>
        {parts ? <UrlTable parts={parts} locale={locale} /> : <p class="hint">{L.analyzeHint}</p>}
      </section>
    </div>
  );
}

/** Bảng các phần của URL — chỉ hiển thị dạng chữ (không tạo liên kết bấm được). */
function UrlTable({ parts, locale }: { parts: UrlParts; locale: Locale }) {
  const L = T[locale];
  const rows: [string, string][] = (
    [
      [L.parts.protocol, parts.protocol],
      [L.parts.username, parts.username],
      [L.parts.password, parts.password],
      [L.parts.hostname, parts.hostname],
      [L.parts.port, parts.port],
      [L.parts.origin, parts.origin],
      [L.parts.pathname, parts.pathnameDecoded],
      [L.parts.search, parts.search],
      [L.parts.hash, parts.hashDecoded],
    ] as [string, string][]
  ).filter(([, v]) => v !== '' && v !== 'null');
  const cell = 'border-line border-b px-3 py-2 text-left align-top';
  return (
    <div class="space-y-4">
      {parts.assumedScheme && <p class="alert-warning">{L.assumed}</p>}
      <dl class="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} class="contents">
            <dt class="text-muted font-semibold">{k}</dt>
            <dd class="flex min-w-0 items-start gap-2">
              <code class="bg-surface-2 min-w-0 flex-1 rounded px-2 py-1 font-mono break-all">{v}</code>
            </dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 class="mb-2 font-semibold">{L.params}</h3>
        {parts.params.length ? (
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-sm">
              <thead>
                <tr class="bg-surface-2">
                  <th scope="col" class={cell}>
                    {L.key}
                  </th>
                  <th scope="col" class={cell}>
                    {L.value}
                  </th>
                </tr>
              </thead>
              <tbody>
                {parts.params.map(([k, v], i) => (
                  <tr key={i}>
                    <td class={`${cell} font-mono break-all`}>{k}</td>
                    <td class={`${cell} font-mono break-all`}>
                      <span class="flex items-start justify-between gap-2">
                        <span class="min-w-0">{v}</span>
                        <CopyButton text={v} locale={locale} class="btn-ghost btn-sm shrink-0" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p class="hint">{L.noParams}</p>
        )}
      </div>
    </div>
  );
}
