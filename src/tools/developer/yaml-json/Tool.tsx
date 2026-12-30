import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { useLive } from '@/lib/text/live';
import { ManualBar, OutputBox, TextInput } from '@/lib/text/ui';
import { jsonErrorText } from '../json-csv/json-error';
import { jsonToYaml, YAML_HINTS, YamlJsonError, yamlToJson } from './logic';

const T = {
  vi: {
    direction: 'Chiều chuyển đổi',
    toJson: 'YAML → JSON',
    toYaml: 'JSON → YAML',
    inYaml: 'YAML đầu vào',
    inJson: 'JSON đầu vào',
    phYaml: 'ten: FastKit\ncong_cu:\n  - YAML\n  - JSON',
    phJson: '{"ten": "FastKit", "cong_cu": ["YAML", "JSON"]}',
    openYaml: 'Mở file .yaml',
    openJson: 'Mở file .json',
    indent: 'Thụt lề',
    spaces: '{n} dấu cách',
    minify: 'Rút gọn',
    output: 'Kết quả',
    swap: 'Dùng kết quả làm đầu vào',
    valid: 'Hợp lệ.',
    multi: 'Có {n} tài liệu YAML (phân cách bằng ---) nên kết quả là một mảng.',
    yamlAt: 'Lỗi YAML ở dòng {line}, cột {col}.',
    yamlErr: 'Lỗi YAML.',
    original: 'Thông báo gốc: {msg}',
    empty: 'Chưa có dữ liệu.',
    warn: 'Cảnh báo: {msg}',
  },
  en: {
    direction: 'Direction',
    toJson: 'YAML → JSON',
    toYaml: 'JSON → YAML',
    inYaml: 'YAML input',
    inJson: 'JSON input',
    phYaml: 'name: FastKit\ntools:\n  - YAML\n  - JSON',
    phJson: '{"name": "FastKit", "tools": ["YAML", "JSON"]}',
    openYaml: 'Open .yaml file',
    openJson: 'Open .json file',
    indent: 'Indent',
    spaces: '{n} spaces',
    minify: 'Minify',
    output: 'Result',
    swap: 'Use result as input',
    valid: 'Valid.',
    multi: 'The input has {n} YAML documents (separated by ---), so the result is an array.',
    yamlAt: 'YAML error at line {line}, column {col}.',
    yamlErr: 'YAML error.',
    original: 'Parser message: {msg}',
    empty: 'There is no data yet.',
    warn: 'Warning: {msg}',
  },
} as const;

interface Opts {
  dir: string;
  indent: number;
}

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [opts, set] = usePersisted<Opts>('yaml-json:opts', { dir: 'toJson', indent: 2 }, {
    dir: ['toJson', 'toYaml'],
    indent: [0, 2, 4],
  });
  const toJson = opts.dir === 'toJson';
  const indent = !toJson && opts.indent === 0 ? 2 : opts.indent;
  const [text, setText] = useState('');

  const live = useLive(
    () => {
      if (!text.trim()) return null;
      try {
        if (toJson) {
          const r = yamlToJson(text, indent);
          return { ok: true as const, out: r.json, docs: r.docs, warnings: r.warnings };
        }
        return { ok: true as const, out: jsonToYaml(text, indent), docs: 1, warnings: [] as string[] };
      } catch (e) {
        if (!(e instanceof YamlJsonError)) throw e;
        return { ok: false as const, err: e };
      }
    },
    [text, toJson, indent],
    text.length,
  );
  const r = live.value;
  const out = r?.ok ? r.out : '';

  const errorLines = (e: YamlJsonError): string[] => {
    if (e.kind === 'empty') return [L.empty];
    if (e.kind === 'json') return [jsonErrorText(e.line, e.col, e.code, locale)];
    const head = e.line ? fmt(L.yamlAt, { line: e.line, col: e.col }) : L.yamlErr;
    const hint = YAML_HINTS[e.code]?.[locale];
    return [hint ? `${head} ${hint}` : head, ...(e.detail ? [fmt(L.original, { msg: e.detail })] : [])];
  };

  return (
    <div class="space-y-5">
      <div class="seg" role="group" aria-label={L.direction}>
        <button type="button" aria-pressed={toJson} onClick={() => set('dir', 'toJson')}>
          {L.toJson}
        </button>
        <button type="button" aria-pressed={!toJson} onClick={() => set('dir', 'toYaml')}>
          {L.toYaml}
        </button>
      </div>

      <TextInput
        id="yj-input"
        label={toJson ? L.inYaml : L.inJson}
        value={text}
        onChange={setText}
        locale={locale}
        rows={12}
        placeholder={toJson ? L.phYaml : L.phJson}
        accept={toJson ? '.yaml,.yml,.txt,text/plain' : '.json,.txt,application/json,text/plain'}
        fileLabel={toJson ? L.openYaml : L.openJson}
      />

      <div class="seg" role="group" aria-label={L.indent}>
        {(toJson ? [2, 4, 0] : [2, 4]).map((n) => (
          <button key={n} type="button" aria-pressed={indent === n} onClick={() => set('indent', n)}>
            {n === 0 ? L.minify : fmt(L.spaces, { n })}
          </button>
        ))}
      </div>

      {live.manual && <ManualBar locale={locale} stale={live.stale} onRun={live.run} />}
      {live.error != null && <ErrorMessage messages={describeError(live.error, ui)} />}
      <div aria-live="polite" class="space-y-2">
        {r && !r.ok && <ErrorMessage messages={errorLines(r.err)} />}
        {r?.ok && (
          <div class="alert-success">
            <Icon name="check" class="mt-0.5 shrink-0" />
            <p>
              {L.valid} {r.docs > 1 && fmt(L.multi, { n: r.docs })}
            </p>
          </div>
        )}
        {r?.ok && r.warnings.length > 0 && (
          <p class="alert-warning">{fmt(L.warn, { msg: r.warnings.slice(0, 3).join(' · ') })}</p>
        )}
      </div>

      <OutputBox
        id="yj-output"
        label={L.output}
        value={out}
        locale={locale}
        filename={toJson ? 'data.json' : 'data.yaml'}
        mime={toJson ? 'application/json;charset=utf-8' : 'application/yaml;charset=utf-8'}
        rows={14}
        extra={
          <button
            type="button"
            class="btn-ghost"
            disabled={!out}
            onClick={() => {
              setText(out);
              set('dir', toJson ? 'toYaml' : 'toJson');
            }}
          >
            <Icon name="refresh" />
            {L.swap}
          </button>
        }
      />
    </div>
  );
}
