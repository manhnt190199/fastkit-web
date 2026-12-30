import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { fmt } from '@/i18n';
import { fmtNum, parseNum } from '@/lib/calc-kit/number';
import { BigStat, Note, NumberField, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import { BANDS, evaluate, LIMITS, NORMAL, type ClassId, type Scheme } from './logic';

const T = {
  vi: {
    scheme: 'Ngưỡng phân loại',
    asia: 'Châu Á (WHO Tây Thái Bình Dương)',
    who: 'WHO toàn cầu',
    height: 'Chiều cao',
    weight: 'Cân nặng',
    errHeight: `Chiều cao cần trong khoảng ${LIMITS.minHeightCm}–${LIMITS.maxHeightCm} cm.`,
    errWeight: `Cân nặng cần trong khoảng ${LIMITS.minWeightKg}–${LIMITS.maxWeightKg} kg.`,
    fill: 'Nhập chiều cao và cân nặng để tính BMI.',
    bmi: 'Chỉ số BMI',
    range: 'Cân nặng ứng với BMI {lo}–{hi} ở chiều cao này',
    rangeValue: '{a} – {b} kg',
    within: 'Cân nặng đang nằm trong khoảng tham khảo.',
    below: 'Thấp hơn khoảng tham khảo {n} kg.',
    above: 'Cao hơn khoảng tham khảo {n} kg.',
    table: 'Bảng phân loại',
    cls: 'Phân loại',
    bmiRange: 'BMI',
    classes: {
      under: 'Thiếu cân',
      thin3: 'Gầy độ III',
      thin2: 'Gầy độ II',
      thin1: 'Gầy độ I',
      normal: 'Bình thường',
      over: 'Thừa cân',
      obese1: 'Béo phì độ I',
      obese2: 'Béo phì độ II',
      obese3: 'Béo phì độ III',
    },
    current: '(bạn)',
    over: 'Từ {a}',
    under: 'Dưới {b}',
    disclaimer:
      'BMI chỉ là chỉ số sàng lọc tham khảo, không phản ánh tỷ lệ mỡ, khối cơ hay sức khoẻ tổng thể và không thay thế tư vấn của nhân viên y tế. Không áp dụng cho trẻ em, thanh thiếu niên dưới 18 tuổi, phụ nữ mang thai hoặc vận động viên có khối cơ lớn.',
    privacy: 'Số đo chỉ được tính trên trình duyệt và không được lưu lại.',
  },
  en: {
    scheme: 'Cut-offs',
    asia: 'Asian (WHO Western Pacific)',
    who: 'WHO global',
    height: 'Height',
    weight: 'Weight',
    errHeight: `Height must be between ${LIMITS.minHeightCm} and ${LIMITS.maxHeightCm} cm.`,
    errWeight: `Weight must be between ${LIMITS.minWeightKg} and ${LIMITS.maxWeightKg} kg.`,
    fill: 'Enter your height and weight to calculate BMI.',
    bmi: 'BMI',
    range: 'Weight for BMI {lo}–{hi} at this height',
    rangeValue: '{a} – {b} kg',
    within: 'Your weight is within the reference range.',
    below: '{n} kg below the reference range.',
    above: '{n} kg above the reference range.',
    table: 'Categories',
    cls: 'Category',
    bmiRange: 'BMI',
    classes: {
      under: 'Underweight',
      thin3: 'Severe thinness',
      thin2: 'Moderate thinness',
      thin1: 'Mild thinness',
      normal: 'Normal',
      over: 'Overweight',
      obese1: 'Obese class I',
      obese2: 'Obese class II',
      obese3: 'Obese class III',
    },
    current: '(you)',
    over: '{a} and above',
    under: 'Below {b}',
    disclaimer:
      'BMI is a rough screening measure. It does not reflect body fat, muscle mass or overall health and is not a substitute for advice from a health professional. It does not apply to children and teenagers under 18, pregnant women or very muscular athletes.',
    privacy: 'Your measurements are calculated in the browser and never stored.',
  },
} as const;

const BAR: Record<ClassId, string> = {
  under: 'bg-sky-400',
  thin3: 'bg-sky-600',
  thin2: 'bg-sky-500',
  thin1: 'bg-sky-400',
  normal: 'bg-emerald-500',
  over: 'bg-amber-400',
  obese1: 'bg-orange-500',
  obese2: 'bg-red-500',
  obese3: 'bg-red-700',
};
const SCALE_MIN = 12;
const SCALE_MAX = 42;
const pos = (v: number) => ((Math.min(SCALE_MAX, Math.max(SCALE_MIN, v)) - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const n1 = (x: number) => fmtNum(x, locale, 1, 1);
  const [scheme, setScheme] = useStored<Scheme>('bmi-calculator:scheme', 'asia', (raw) => (raw === 'who' ? 'who' : 'asia'));
  const [hText, setHText] = useState('');
  const [wText, setWText] = useState('');
  const h = parseNum(hText, locale);
  const w = parseNum(wText, locale);
  const res = h != null && w != null ? evaluate(w, h, scheme) : null;
  const errors = res && !res.ok ? res.errors.map((e) => (e === 'height' ? s.errHeight : s.errWeight)) : [];
  const bands = BANDS[scheme];
  const upper = (b: (typeof bands)[number]) => (b.max == null ? null : b.max - 0.1);

  return (
    <div class="space-y-5">
      <div>
        <span class="label">{s.scheme}</span>
        <Seg
          label={s.scheme}
          value={scheme}
          onChange={setScheme}
          options={[
            { value: 'asia', label: s.asia },
            { value: 'who', label: s.who },
          ]}
        />
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <NumberField id="bmi-h" label={s.height} value={hText} onValue={setHText} locale={locale} suffix="cm" placeholder="165" />
        <NumberField id="bmi-w" label={s.weight} value={wText} onValue={setWText} locale={locale} suffix="kg" placeholder="58,5" />
      </div>

      <ErrorMessage messages={errors} />
      {!res && <p class="hint">{s.fill}</p>}

      {res?.ok && (
        <div class="space-y-4" aria-live="polite">
          <div class="grid gap-3 sm:grid-cols-2">
            <BigStat label={s.bmi} value={n1(res.bmi)} sub={s.classes[res.band.id]} />
            <BigStat
              label={fmt(s.range, { lo: n1(NORMAL[scheme][0]), hi: n1(NORMAL[scheme][1]) })}
              value={fmt(s.rangeValue, { a: n1(res.range[0]), b: n1(res.range[1]) })}
              sub={
                res.delta === 0
                  ? s.within
                  : fmt(res.delta < 0 ? s.below : s.above, { n: fmtNum(Math.abs(res.delta), locale, 1) })
              }
            />
          </div>

          <div aria-hidden="true">
            <div class="relative flex h-3 overflow-hidden rounded-full">
              {bands.map((b) => (
                <span
                  key={b.id}
                  class={`block h-full ${BAR[b.id]}`}
                  style={{ width: `${pos(b.max ?? SCALE_MAX) - pos(Math.max(b.min, SCALE_MIN))}%` }}
                />
              ))}
            </div>
            <div class="relative h-4">
              <span
                class="border-b-ink absolute top-0 h-0 w-0 -translate-x-1/2 border-x-[6px] border-b-[8px] border-x-transparent"
                style={{ left: `${pos(res.bmi)}%` }}
              />
            </div>
          </div>

          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-lg font-semibold">{s.table}</h2>
            <table class="w-full text-sm">
              <thead>
                <tr class="text-muted text-left">
                  <th scope="col" class="px-2 py-1">
                    {s.cls}
                  </th>
                  <th scope="col" class="px-2 py-1 text-right">
                    {s.bmiRange}
                  </th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                {bands.map((b) => {
                  const on = b.id === res.band.id;
                  const hi = upper(b);
                  return (
                    <tr key={b.id} class={on ? 'bg-primary-soft font-semibold' : ''}>
                      <td class="px-2 py-2">
                        <span class={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${BAR[b.id]}`} aria-hidden="true" />
                        {s.classes[b.id]} {on && s.current}
                      </td>
                      <td class="px-2 py-2 text-right font-mono">
                        {b.min === 0
                          ? fmt(s.under, { b: n1(b.max!) })
                          : hi == null
                            ? fmt(s.over, { a: n1(b.min) })
                            : `${n1(b.min)} – ${n1(hi)}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      )}

      <Note kind="warning">{s.disclaimer}</Note>
      <p class="hint">{s.privacy}</p>
    </div>
  );
}
