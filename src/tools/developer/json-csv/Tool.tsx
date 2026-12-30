import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { formatNumber } from '@/lib/format';
import { downloadText } from '@/lib/download';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { useLive } from '@/lib/text/live';
import { ManualBar, TextInput } from '@/lib/text/ui';
import { ConvertError, csvToJson, jsonToCsv, type Delimiter } from './logic';
import { jsonErrorText } from './json-error';

const T = {
  vi: {
    direction: 'Chiều chuyển đổi',
    toCsv: 'JSON → CSV',
    toJson: 'CSV → JSON',
    inJson: 'JSON (mảng đối tượng)',
    inCsv: 'CSV',
    phJson: '[{"ten": "Lan", "tuoi": 25}, {"ten": "Minh", "tuoi": 30}]',
    phCsv: 'ten,tuoi\nLan,25\nMinh,30',
    openJson: 'Mở file .json',
    openCsv: 'Mở file .csv',
    delimiter: 'Dấu phân cách',
    auto: 'Tự nhận',
    comma: 'Phẩy ,',
    semicolon: 'Chấm phẩy ;',
    tab: 'Tab',
    flatten: 'Làm phẳng đối tượng lồng nhau (khoá a.b)',
    bom: 'Thêm BOM UTF-8 khi tải về (Excel hiển thị đúng tiếng Việt)',
    header: 'Hàng đầu là tiêu đề cột',
    infer: 'Nhận số, true/false (giữ nguyên số có 0 ở đầu)',
    unflatten: 'Ghép cột a.b thành đối tượng lồng nhau',
    output: 'Kết quả',
    fileBase: 'du-lieu',
    download: 'Tải về {ext}',
    swap: 'Dùng kết quả làm đầu vào',
    summaryCsv: '{rows} hàng × {cols} cột',
    summaryJson: '{rows} phần tử · phân cách “{d}”',
    ragged: '{n} hàng có số cột khác hàng tiêu đề — đã điền null hoặc thêm cột cot_N.',
    errors: {
      empty: 'Chưa có dữ liệu.',
      notArray: 'JSON cần là một mảng [ … ] các đối tượng (hoặc một đối tượng { … }).',
      unclosedQuote: 'Thiếu dấu nháy kép đóng — ô bắt đầu bằng " ở gần dòng {line} chưa được đóng.',
      badQuote: 'Dòng {line}, cột {col}: sau dấu nháy kép đóng phải là dấu phân cách hoặc xuống dòng. Dấu " trong ô phải viết thành "".',
    },
  },
  en: {
    direction: 'Direction',
    toCsv: 'JSON → CSV',
    toJson: 'CSV → JSON',
    inJson: 'JSON (array of objects)',
    inCsv: 'CSV',
    phJson: '[{"name": "Lan", "age": 25}, {"name": "Minh", "age": 30}]',
    phCsv: 'name,age\nLan,25\nMinh,30',
    openJson: 'Open .json file',
    openCsv: 'Open .csv file',
    delimiter: 'Delimiter',
    auto: 'Auto',
    comma: 'Comma ,',
    semicolon: 'Semicolon ;',
    tab: 'Tab',
    flatten: 'Flatten nested objects (a.b keys)',
    bom: 'Add a UTF-8 BOM when downloading (so Excel shows accents correctly)',
    header: 'First row is the header',
    infer: 'Detect numbers and true/false (keeps leading zeros)',
    unflatten: 'Rebuild a.b columns into nested objects',
    output: 'Result',
    fileBase: 'data',
    download: 'Download {ext}',
    swap: 'Use result as input',
    summaryCsv: '{rows} rows × {cols} columns',
    summaryJson: '{rows} items · delimiter “{d}”',
    ragged: '{n} rows have a different column count than the header — filled with null or extra cot_N columns.',
    errors: {
      empty: 'There is no data yet.',
      notArray: 'The JSON must be an array [ … ] of objects (or a single object { … }).',
      unclosedQuote: 'Missing closing double quote — a cell starting with " near line {line} is never closed.',
      badQuote: 'Line {line}, column {col}: a closing quote must be followed by a delimiter or line break. Write " inside a cell as "".',
    },
  },
} as const;

interface Opts {
  dir: string;
  outDelim: string;
  inDelim: string;
  flatten: boolean;
  bom: boolean;
  header: boolean;
  infer: boolean;
  unflatten: boolean;
}
const DEFAULTS: Opts = {
  dir: 'toCsv',
  outDelim: ',',
  inDelim: 'auto',
  flatten: true,
  bom: true,
  header: true,
  infer: true,
  unflatten: true,
};
const DELIMS = [',', ';', '\t'];

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [opts, set] = usePersisted<Opts>('json-csv:opts', DEFAULTS, {
    dir: ['toCsv', 'toJson'],
    outDelim: DELIMS,
    inDelim: ['auto', ...DELIMS],
  });
  const toCsv = opts.dir === 'toCsv';
  const [text, setText] = useState('');

  const live = useLive(
    () => {
      if (!text.trim()) return null;
      try {
        if (toCsv) {
          const r = jsonToCsv(text, { delimiter: opts.outDelim as Delimiter, flatten: opts.flatten });
          return { ok: true as const, out: r.csv, summary: fmt(L.summaryCsv, { rows: formatNumber(r.rows, locale), cols: formatNumber(r.columns.length, locale) }), ragged: 0 };
        }
        const r = csvToJson(text, {
          delimiter: opts.inDelim as Delimiter | 'auto',
          header: opts.header,
          inferTypes: opts.infer,
          unflatten: opts.unflatten,
          indent: 2,
        });
        const d = r.delimiter === '\t' ? 'Tab' : r.delimiter;
        return { ok: true as const, out: r.json, summary: fmt(L.summaryJson, { rows: formatNumber(r.rows, locale), d }), ragged: r.ragged };
      } catch (e) {
        if (!(e instanceof ConvertError)) throw e;
        const msg =
          e.code === 'json'
            ? jsonErrorText(e.line, e.col, e.detail, locale)
            : fmt(L.errors[e.code], { line: e.line, col: e.col });
        return { ok: false as const, msg };
      }
    },
    [text, opts, locale],
    text.length,
  );
  const r = live.value;
  const out = r?.ok ? r.out : '';

  const delimLabel = (d: string) => (d === ',' ? L.comma : d === ';' ? L.semicolon : d === '\t' ? L.tab : L.auto);
  const ext = toCsv ? '.csv' : '.json';
  const download = () => {
    if (toCsv) downloadText((opts.bom ? '\uFEFF' : '') + out, `${L.fileBase}.csv`, 'text/csv;charset=utf-8');
    else downloadText(out, `${L.fileBase}.json`, 'application/json;charset=utf-8');
  };

  return (
    <div class="space-y-5">
      <div class="seg" role="group" aria-label={L.direction}>
        <button type="button" aria-pressed={toCsv} onClick={() => set('dir', 'toCsv')}>
          {L.toCsv}
        </button>
        <button type="button" aria-pressed={!toCsv} onClick={() => set('dir', 'toJson')}>
          {L.toJson}
        </button>
      </div>

      <TextInput
        id="jc-input"
        label={toCsv ? L.inJson : L.inCsv}
        value={text}
        onChange={setText}
        locale={locale}
        rows={10}
        placeholder={toCsv ? L.phJson : L.phCsv}
        accept={toCsv ? '.json,.txt,application/json,text/plain' : '.csv,.tsv,.txt,text/csv,text/plain'}
        fileLabel={toCsv ? L.openJson : L.openCsv}
      />

      <div class="space-y-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-sm font-semibold" id="jc-delim">
            {L.delimiter}
          </span>
          <div class="seg" role="group" aria-labelledby="jc-delim">
            {(toCsv ? DELIMS : ['auto', ...DELIMS]).map((d) => {
              const cur = toCsv ? opts.outDelim : opts.inDelim;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={cur === d}
                  onClick={() => set(toCsv ? 'outDelim' : 'inDelim', d)}
                >
                  {delimLabel(d)}
                </button>
              );
            })}
          </div>
        </div>
        <div class="flex flex-wrap gap-x-4">
          {toCsv ? (
            <>
              <Check label={L.flatten} checked={opts.flatten} onChange={(v) => set('flatten', v)} />
              <Check label={L.bom} checked={opts.bom} onChange={(v) => set('bom', v)} />
            </>
          ) : (
            <>
              <Check label={L.header} checked={opts.header} onChange={(v) => set('header', v)} />
              <Check label={L.infer} checked={opts.infer} onChange={(v) => set('infer', v)} />
              {opts.header && <Check label={L.unflatten} checked={opts.unflatten} onChange={(v) => set('unflatten', v)} />}
            </>
          )}
        </div>
      </div>

      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      <div aria-live="polite" class="space-y-2">
        {r && !r.ok && <ErrorMessage messages={r.msg} />}
        {r?.ok && <p class="hint">{r.summary}</p>}
        {r?.ok && r.ragged > 0 && <p class="alert-warning">{fmt(L.ragged, { n: r.ragged })}</p>}
      </div>

      <div>
        <label for="jc-output" class="label">
          {L.output}
        </label>
        <textarea id="jc-output" class="field" rows={12} value={out} readOnly spellcheck={false} />
        <div class="mt-2 flex flex-wrap gap-2">
          <CopyButton text={out} locale={locale} />
          <button type="button" class="btn-secondary" disabled={!out} onClick={download}>
            <Icon name="download" />
            {fmt(L.download, { ext })}
          </button>
          <button
            type="button"
            class="btn-ghost"
            disabled={!out}
            onClick={() => {
              setText(out);
              set('dir', toCsv ? 'toJson' : 'toCsv');
            }}
          >
            <Icon name="refresh" />
            {L.swap}
          </button>
        </div>
      </div>
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label class="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      {label}
    </label>
  );
}
