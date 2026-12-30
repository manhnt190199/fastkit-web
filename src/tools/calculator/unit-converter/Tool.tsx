import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { parseNum } from '@/lib/calc-kit/number';
import { Note, NumberField, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import { belowAbsoluteZero, CATEGORY_IDS, convertAll, formatSmart, unitsOf, type CategoryId, type LandRegion } from './logic';

const T = {
  vi: {
    category: 'Loại đại lượng',
    cats: {
      length: 'Độ dài',
      mass: 'Khối lượng',
      area: 'Diện tích',
      volume: 'Thể tích',
      temperature: 'Nhiệt độ',
      speed: 'Tốc độ',
      data: 'Dữ liệu',
      time: 'Thời gian',
      pressure: 'Áp suất',
      energy: 'Năng lượng',
    },
    value: 'Giá trị',
    from: 'Đơn vị gốc',
    region: 'Đơn vị ruộng đất theo vùng',
    north: 'Bắc Bộ (sào 360 m²)',
    central: 'Trung Bộ (sào 500 m²)',
    result: 'Kết quả quy đổi',
    unit: 'Đơn vị',
    converted: 'Giá trị',
    copy: 'Chép',
    fill: 'Nhập một giá trị để xem kết quả.',
    absZero: 'Nhiệt độ thấp hơn độ không tuyệt đối (−273,15 °C) không tồn tại.',
    landNote:
      'Sào, mẫu, thước khác nhau theo địa phương: sào Bắc Bộ 360 m², sào Trung Bộ 500 m², mẫu = 10 sào, thước = 1/15 sào. Công đất Nam Bộ thường 1.000 m² nhưng có nơi dùng công tầm cấy 1.296 m². Giấy tờ pháp lý luôn ghi m².',
    dataNote: 'KB, MB, GB theo hệ thập phân (1 KB = 1.000 B); KiB, MiB, GiB theo hệ nhị phân (1 KiB = 1.024 B). Windows hiển thị "GB" nhưng thực chất là GiB.',
    massNote: 'Lạng ở đây là lạng thông dụng ngày nay (100 g). Chỉ và lượng (cây) là đơn vị đo vàng: 1 chỉ = 3,75 g, 1 lượng = 10 chỉ.',
    timeNote: 'Tháng và năm là giá trị trung bình theo lịch Gregory (365,2425 ngày/năm).',
  },
  en: {
    category: 'Quantity',
    cats: {
      length: 'Length',
      mass: 'Mass',
      area: 'Area',
      volume: 'Volume',
      temperature: 'Temperature',
      speed: 'Speed',
      data: 'Data',
      time: 'Time',
      pressure: 'Pressure',
      energy: 'Energy',
    },
    value: 'Value',
    from: 'From unit',
    region: 'Vietnamese land units by region',
    north: 'Northern (sào = 360 m²)',
    central: 'Central (sào = 500 m²)',
    result: 'Converted values',
    unit: 'Unit',
    converted: 'Value',
    copy: 'Copy',
    fill: 'Enter a value to see the result.',
    absZero: 'Temperatures below absolute zero (−273.15 °C) do not exist.',
    landNote:
      'Traditional Vietnamese land units vary by region: a northern sào is 360 m², a central sào 500 m²; 1 mẫu = 10 sào; 1 thước = 1/15 sào. A southern công is usually 1,000 m² (công tầm cấy: 1,296 m²). Legal documents always use m².',
    dataNote: 'KB, MB, GB are decimal (1 KB = 1,000 B); KiB, MiB, GiB are binary (1 KiB = 1,024 B). Windows shows “GB” but means GiB.',
    massNote: 'Lạng is the modern 100 g unit. Chỉ and lượng (cây) are gold units: 1 chỉ = 3.75 g, 1 lượng = 10 chỉ.',
    timeNote: 'Month and year are Gregorian averages (365.2425 days per year).',
  },
} as const;

const DEFAULT_FROM: Record<CategoryId, string> = {
  length: 'm',
  mass: 'kg',
  area: 'm2',
  volume: 'l',
  temperature: 'c',
  speed: 'kmh',
  data: 'MB',
  time: 'h',
  pressure: 'bar',
  energy: 'kwh',
};

interface State {
  cat: CategoryId;
  from: Record<CategoryId, string>;
  region: LandRegion;
  value: string;
}

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [st, setSt] = useStored<State>(
    'unit-converter:state',
    { cat: 'length', from: DEFAULT_FROM, region: 'north', value: '1' },
    (raw, init) => {
      const r = (raw ?? {}) as Partial<State>;
      const cat = CATEGORY_IDS.includes(r.cat as CategoryId) ? (r.cat as CategoryId) : init.cat;
      const from = { ...DEFAULT_FROM };
      for (const c of CATEGORY_IDS) {
        const v = (r.from as Record<string, unknown> | undefined)?.[c];
        if (typeof v === 'string' && unitsOf(c).some((x) => x.id === v)) from[c] = v;
      }
      return {
        cat,
        from,
        region: r.region === 'central' ? 'central' : 'north',
        value: typeof r.value === 'string' ? r.value.slice(0, 32) : init.value,
      };
    },
  );
  const units = unitsOf(st.cat, st.region);
  const fromId = st.from[st.cat];
  const value = parseNum(st.value, locale);
  const tooCold = st.cat === 'temperature' && value != null && belowAbsoluteZero(value, fromId);
  const rows = value != null && !tooCold ? convertAll(value, fromId, st.cat, st.region) : null;

  return (
    <div class="space-y-5">
      <div>
        <label class="label" for="uc-cat">
          {s.category}
        </label>
        <select
          id="uc-cat"
          class="field sm:max-w-xs"
          value={st.cat}
          onChange={(e) => setSt((o) => ({ ...o, cat: e.currentTarget.value as CategoryId }))}
        >
          {CATEGORY_IDS.map((c) => (
            <option key={c} value={c}>
              {s.cats[c]}
            </option>
          ))}
        </select>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <NumberField
          id="uc-value"
          label={s.value}
          value={st.value}
          onValue={(v) => setSt((o) => ({ ...o, value: v }))}
          locale={locale}
          formatOnBlur={false}
          error={tooCold ? s.absZero : null}
        />
        <div>
          <label class="label" for="uc-from">
            {s.from}
          </label>
          <select
            id="uc-from"
            class="field"
            value={fromId}
            onChange={(e) => setSt((o) => ({ ...o, from: { ...o.from, [o.cat]: e.currentTarget.value } }))}
          >
            {units.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name[locale]} ({x.symbol})
              </option>
            ))}
          </select>
        </div>
      </div>

      {st.cat === 'area' && (
        <div>
          <span class="label">{s.region}</span>
          <Seg
            label={s.region}
            value={st.region}
            onChange={(v) => setSt((o) => ({ ...o, region: v }))}
            options={[
              { value: 'north', label: s.north },
              { value: 'central', label: s.central },
            ]}
          />
        </div>
      )}

      {rows ? (
        <section class="card overflow-x-auto p-4" aria-live="polite">
          <h2 class="mb-2 text-lg font-semibold">{s.result}</h2>
          <table class="w-full text-sm">
            <thead class="sr-only">
              <tr>
                <th scope="col">{s.unit}</th>
                <th scope="col">{s.converted}</th>
                <th scope="col">{s.copy}</th>
              </tr>
            </thead>
            <tbody class="divide-line divide-y">
              {rows.map(({ unit, value: v }) => {
                const text = formatSmart(v, locale);
                const self = unit.id === fromId;
                return (
                  <tr key={unit.id} class={self ? 'bg-primary-soft' : ''}>
                    <th scope="row" class="px-2 py-2 text-left font-normal">
                      {unit.name[locale]} <span class="text-muted">({unit.symbol})</span>
                    </th>
                    <td class={`px-2 py-2 text-right font-mono break-all ${self ? 'font-semibold' : ''}`}>{text}</td>
                    <td class="w-0 py-1 pl-1">
                      <CopyButton text={text} locale={locale} class="btn-ghost btn-sm" label={s.copy} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : (
        !st.value.trim() && <p class="hint">{s.fill}</p>
      )}

      {st.cat === 'area' && <Note>{s.landNote}</Note>}
      {st.cat === 'data' && <Note>{s.dataNote}</Note>}
      {st.cat === 'mass' && <Note>{s.massNote}</Note>}
      {st.cat === 'time' && <Note>{s.timeNote}</Note>}
    </div>
  );
}
