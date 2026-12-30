import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import {
  formatVietnameseInteger,
  MAX_INTEGER_DIGITS,
  NumberParseError,
  parseVietnameseNumber,
  readParsed,
  type ParsedNumber,
  type ReadOptions,
} from '@/lib/vn/number-to-words';

/** Công cụ chỉ có bản tiếng Việt. */
const S = {
  input: 'Số cần đọc',
  placeholder: 'VD: 1.250.000',
  inputHint: 'Dấu chấm (hoặc khoảng trắng) phân cách hàng nghìn, dấu phẩy là phần thập phân: 1.250.000,5',
  suffix: 'Đơn vị',
  none: 'Không',
  dong: 'đồng',
  dongChan: 'đồng chẵn',
  zeroTens: 'Hàng chục bằng 0',
  thousand: 'Hàng nghìn',
  capitalize: 'Viết hoa chữ cái đầu',
  result: 'Số tiền bằng chữ',
  understood: 'Hiểu là: {n}',
  notes: {
    dotAsThousands: 'Dấu chấm được hiểu là phân cách hàng nghìn. Nếu bạn muốn nhập số thập phân, hãy dùng dấu phẩy (VD 1,25).',
    dotAsDecimal: 'Dấu chấm được hiểu là dấu thập phân. Theo cách viết Việt Nam nên dùng dấu phẩy (VD 12,5).',
    commaAmbiguous: 'Dấu phẩy được hiểu là dấu thập phân (cách viết Việt Nam). Nếu ý bạn là số nghìn, hãy nhập 1.250 hoặc 1250.',
    commaThousands: 'Dấu phẩy được hiểu là phân cách hàng nghìn (cách viết quốc tế).',
  } as Record<string, string>,
  errors: {
    empty: '',
    invalid: 'Chỉ nhập chữ số, dấu chấm, dấu phẩy, khoảng trắng và dấu trừ ở đầu.',
    groups: 'Nhóm hàng nghìn không đúng: sau dấu phân cách đầu tiên mỗi nhóm phải đủ 3 chữ số (VD 1.250.000).',
    tooLong: `Số quá dài (tối đa ${MAX_INTEGER_DIGITS} chữ số phần nguyên).`,
  },
};

export default function Tool(_props: ToolProps) {
  const [text, setText] = useState('1.250.000');
  const [suffix, setSuffix] = useState<NonNullable<ReadOptions['suffix']>>('đồng');
  const [zeroTens, setZeroTens] = useState<'linh' | 'lẻ'>('linh');
  const [thousand, setThousand] = useState<'nghìn' | 'ngàn'>('nghìn');
  const [capitalize, setCapitalize] = useState(true);

  const parsed = useMemo((): { p: ParsedNumber } | { error: string } | null => {
    if (!text.trim()) return null;
    try {
      return { p: parseVietnameseNumber(text) };
    } catch (e) {
      return { error: e instanceof NumberParseError ? S.errors[e.code] : S.errors.invalid };
    }
  }, [text]);

  const words = parsed && 'p' in parsed ? readParsed(parsed.p, { suffix, zeroTens, thousand, capitalize }) : '';
  const shown =
    parsed && 'p' in parsed
      ? `${parsed.p.negative ? '−' : ''}${formatVietnameseInteger(parsed.p.integer)}${parsed.p.fraction ? `,${parsed.p.fraction}` : ''}`
      : '';

  return (
    <div class="space-y-4">
      <div>
        <label class="label" for="nw-in">
          {S.input}
        </label>
        <input
          id="nw-in"
          class="field font-mono text-lg"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          placeholder={S.placeholder}
          aria-describedby="nw-hint"
          onInput={(e) => setText(e.currentTarget.value)}
        />
        <p id="nw-hint" class="hint mt-1">
          {S.inputHint}
        </p>
      </div>

      <div class="flex flex-wrap gap-x-6 gap-y-3">
        <Seg
          label={S.suffix}
          value={suffix}
          options={[
            ['', S.none],
            ['đồng', S.dong],
            ['đồng chẵn', S.dongChan],
          ]}
          onChange={setSuffix}
        />
        <Seg
          label={S.zeroTens}
          value={zeroTens}
          options={[
            ['linh', 'linh'],
            ['lẻ', 'lẻ'],
          ]}
          onChange={setZeroTens}
        />
        <Seg
          label={S.thousand}
          value={thousand}
          options={[
            ['nghìn', 'nghìn'],
            ['ngàn', 'ngàn'],
          ]}
          onChange={setThousand}
        />
      </div>
      <label class="check">
        <input type="checkbox" checked={capitalize} onChange={(e) => setCapitalize(e.currentTarget.checked)} />
        <span>{S.capitalize}</span>
      </label>

      {parsed && 'error' in parsed && <ErrorMessage messages={parsed.error} />}

      <section class="card space-y-3 p-4 sm:p-5" aria-live="polite">
        <h2 class="text-muted text-sm font-semibold">{S.result}</h2>
        <p class="text-lg leading-relaxed font-semibold break-words sm:text-xl">{words || '—'}</p>
        {shown && <p class="hint font-mono">{S.understood.replace('{n}', shown)}</p>}
        {parsed &&
          'p' in parsed &&
          parsed.p.notes.map((n) => (
            <p key={n} class="alert-info">
              {S.notes[n]}
            </p>
          ))}
        <CopyButton text={words} locale="vi" class="btn-primary" />
      </section>
    </div>
  );
}

function Seg<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: [V, string][];
  onChange: (v: V) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      <span class="label" aria-hidden="true">
        {label}
      </span>
      <div class="seg">
        {options.map(([v, text]) => (
          <button key={v || 'none'} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
