import { useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Note } from '@/lib/calc-kit/ui';
import {
  CHART_ROWS,
  MEANINGS,
  PERSONAL_YEAR,
  computeNumerology,
  type NumerologyError,
  type NumerologyResult,
} from '@/lib/fengshui/numerology';
import { DateField } from '@/ui/DateField';

/** Phần tử cuối (thay cho Array.prototype.at — Safari iOS < 15.4 chưa có). */
const last = <T,>(a: readonly T[]): T | undefined => a[a.length - 1];

const ERRORS: Record<NumerologyError, string> = {
  noName: 'Hãy nhập họ tên có chữ cái (có dấu hoặc không dấu đều được).',
  invalidDate: 'Ngày sinh không hợp lệ.',
};

const chainText = (c: number[]) => c.join(' → ');

function StatCard({ label, value, steps }: { label: string; value: number; steps: ComponentChildren }) {
  const master = value > 9;
  return (
    <div class="card p-4">
      <p class="hint">{label}</p>
      <p class="text-primary mt-1 font-mono text-3xl font-bold">
        {value}
        {master && <span class="text-accent-ink ml-2 align-middle text-xs font-semibold">master</span>}
      </p>
      <p class="hint mt-1 font-mono text-xs break-words">{steps}</p>
    </div>
  );
}

function Meaning({ label, value }: { label: string; value: number }) {
  const m = MEANINGS[value];
  if (!m) return null;
  return (
    <div>
      <h3 class="font-semibold">
        {label} {value}: {m.title}
      </h3>
      <p class="mt-1">{m.text}</p>
      <p class="mt-1 text-sm">
        <span class="text-success font-semibold">Điểm mạnh:</span> {m.strengths}.{' '}
        <span class="text-warning font-semibold">Thử thách:</span> {m.challenges}.
      </p>
    </div>
  );
}

export default function Tool(_: ToolProps) {
  const now = new Date();
  const [name, setName] = useState('');
  const [dateIso, setDateIso] = useState('');
  const [viewYear, setViewYear] = useState(String(now.getFullYear()));
  const currentMonth = now.getMonth() + 1;

  const result = useMemo((): NumerologyResult | { error: string } | null => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
    if (!name.trim() || !m) return null;
    if (!/^\d{4}$/.test(viewYear) || Number(viewYear) < 1900 || Number(viewYear) > 2199)
      return { error: 'Năm xem cần từ 1900 đến 2199.' };
    const r = computeNumerology({
      name,
      day: Number(m[3]),
      month: Number(m[2]),
      year: Number(m[1]),
      viewYear: Number(viewYear),
      currentMonth,
    });
    return 'error' in r ? { error: ERRORS[r.error] } : r;
  }, [name, dateIso, viewYear, currentMonth]);

  const vy = Number(viewYear);

  return (
    <div class="space-y-6">
      <section class="card space-y-4 p-4 sm:p-5" aria-label="Thông tin">
        <div>
          <label class="label" for="nm-name">
            Họ tên đầy đủ
          </label>
          <input
            id="nm-name"
            class="field"
            type="text"
            maxLength={120}
            autoComplete="off"
            placeholder="Nguyễn Văn An"
            value={name}
            onInput={(e) => setName(e.currentTarget.value)}
            aria-describedby="nm-name-hint"
          />
          <p id="nm-name-hint" class="hint mt-1">
            Nhập họ tên khai sinh, có dấu hay không dấu đều được (dấu được bỏ trước khi tính). Không lưu lại.
          </p>
        </div>
        <div class="flex flex-wrap items-end gap-4">
          <div>
            <label class="label" for="nm-date">
              Ngày sinh (dương lịch)
            </label>
            <DateField
              id="nm-date"
              class="w-auto"
              min="1900-01-01"
              max="2199-12-31"
              value={dateIso}
              onValue={setDateIso}
            />
          </div>
          <div>
            <label class="label" for="nm-year">
              Năm xem
            </label>
            <input
              id="nm-year"
              class="field w-28"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={viewYear}
              onInput={(e) => setViewYear(e.currentTarget.value.replace(/\D/g, ''))}
            />
          </div>
        </div>
      </section>

      <div aria-live="polite" class="space-y-6">
        {!result && <p class="hint">Nhập họ tên và ngày sinh để xem các chỉ số.</p>}
        {result && 'error' in result && <ErrorMessage messages={result.error} />}
        {result && !('error' in result) && <Results r={result} viewYear={vy} />}
      </div>
    </div>
  );
}

function Results({ r, viewYear }: { r: NumerologyResult; viewYear: number }) {
  const lp = r.lifePath;
  const pm = r.personalMonths[r.currentMonth - 1]!;
  const py = PERSONAL_YEAR[r.personalYear.value]!;
  return (
    <>
      <section aria-label="Các chỉ số" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Số chủ đạo (đường đời)"
          value={lp.value}
          steps={`Ngày ${chainText(lp.day)} · tháng ${chainText(lp.month)} · năm ${chainText(lp.year)} · cộng ${last(lp.day)} + ${last(lp.month)} + ${last(lp.year)} = ${chainText(lp.sum)}`}
        />
        <StatCard label="Số ngày sinh" value={last(r.birthday)!} steps={chainText(r.birthday)} />
        <StatCard
          label="Số sứ mệnh (mọi chữ cái)"
          value={r.expression.value}
          steps={`Tổng ${chainText(r.expression.chain)}`}
        />
        <StatCard
          label="Số linh hồn (nguyên âm)"
          value={r.soul.value}
          steps={`Tổng ${chainText(r.soul.chain)}`}
        />
        <StatCard
          label="Số nhân cách (phụ âm)"
          value={r.personality.value}
          steps={`Tổng ${chainText(r.personality.chain)}`}
        />
        <StatCard
          label={`Năm cá nhân ${viewYear}`}
          value={r.personalYear.value}
          steps={`${r.personalYear.parts.join(' + ')} = ${chainText(r.personalYear.sum)}`}
        />
        <StatCard
          label={`Tháng cá nhân (tháng ${r.currentMonth}/${viewYear})`}
          value={pm}
          steps={`${r.personalYear.value} + ${r.currentMonth} → ${pm}`}
        />
      </section>

      <section class="card p-4 sm:p-5">
        <h2 class="text-lg font-semibold">Quy đổi họ tên</h2>
        <p class="hint mt-1">
          Chữ in đậm màu là nguyên âm (tính vào số linh hồn); còn lại là phụ âm (số nhân cách).
        </p>
        <div class="mt-3 flex flex-wrap gap-4">
          {r.letters.map((word, wi) => (
            <table key={wi} class="border-line border text-center font-mono text-sm">
              <tbody>
                <tr>
                  {word.map((l, i) => (
                    <td
                      key={i}
                      class={`border-line border px-2 py-1 ${l.vowel ? 'text-primary font-bold' : ''}`}
                    >
                      {l.ch}
                    </td>
                  ))}
                </tr>
                <tr class="text-muted">
                  {word.map((l, i) => (
                    <td key={i} class="border-line border px-2 py-1">
                      {l.value}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          ))}
        </div>
      </section>

      <section class="card space-y-4 p-4 sm:p-5">
        <h2 class="text-lg font-semibold">Ý nghĩa các con số</h2>
        <Meaning label="Số chủ đạo" value={lp.value} />
        <Meaning label="Số sứ mệnh" value={r.expression.value} />
        <Meaning label="Số linh hồn" value={r.soul.value} />
        <Meaning label="Số nhân cách" value={r.personality.value} />
        <Meaning label="Số ngày sinh" value={last(r.birthday)!} />
      </section>

      <section class="card space-y-3 p-4 sm:p-5">
        <h2 class="text-lg font-semibold">
          Năm cá nhân {viewYear}: {r.personalYear.value} — {py.theme}
        </h2>
        <p>{py.text}</p>
        <h3 class="font-semibold">Tháng cá nhân trong năm {viewYear}</h3>
        <ol class="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {r.personalMonths.map((v, i) => (
            <li
              key={i}
              class={`rounded-lg border p-2 text-center ${i + 1 === r.currentMonth ? 'border-primary bg-primary-soft' : 'border-line'}`}
              title={PERSONAL_YEAR[v]?.theme}
            >
              <span class="text-muted block text-xs">Tháng {i + 1}</span>
              <span class="font-mono text-lg font-bold">{v}</span>
              <span class="text-muted block text-[11px] leading-tight">{PERSONAL_YEAR[v]?.theme}</span>
            </li>
          ))}
        </ol>
      </section>

      <section class="card p-4 sm:p-5">
        <h2 class="text-lg font-semibold">Biểu đồ ngày sinh</h2>
        <p class="hint mt-1">
          Các chữ số 1–9 có trong ngày sinh (bỏ số 0), xếp theo lưới 3-6-9 / 2-5-8 / 1-4-7.
        </p>
        <div class="mt-3 flex flex-wrap items-start gap-6">
          <table class="border-line border-2 text-center font-mono" aria-label="Biểu đồ ngày sinh 3×3">
            <tbody>
              {CHART_ROWS.map((row) => (
                <tr key={row[0]}>
                  {row.map((d) => {
                    const n = r.chart.counts[d]!;
                    return (
                      <td
                        key={d}
                        class={`border-line h-16 w-16 border text-lg sm:h-20 sm:w-20 ${n ? 'text-ink font-bold' : 'text-muted/40'}`}
                        aria-label={n ? `Số ${d}: ${n} lần` : `Số ${d}: không có`}
                      >
                        {n ? String(d).repeat(n) : d}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div class="min-w-0 flex-1 space-y-3">
            <div>
              <h3 class="font-semibold">Mũi tên đầy đủ</h3>
              {r.chart.full.length ? (
                <ul class="mt-1 space-y-1">
                  {r.chart.full.map((a) => (
                    <li key={a.name}>
                      <span class="text-success font-semibold">
                        {a.digits.join('-')} {a.name}:
                      </span>{' '}
                      {a.full}
                    </li>
                  ))}
                </ul>
              ) : (
                <p class="hint">Không có hàng, cột hay đường chéo nào đủ cả ba số.</p>
              )}
            </div>
            <div>
              <h3 class="font-semibold">Mũi tên trống</h3>
              {r.chart.empty.length ? (
                <ul class="mt-1 space-y-1">
                  {r.chart.empty.map((a) => (
                    <li key={a.name}>
                      <span class="text-warning font-semibold">
                        {a.digits.join('-')} {a.emptyName}:
                      </span>{' '}
                      {a.empty}
                    </li>
                  ))}
                </ul>
              ) : (
                <p class="hint">Không có hàng, cột hay đường chéo nào trống hoàn toàn.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <Note>
        Thần số học là quan niệm dân gian phổ biến, không có cơ sở khoa học; kết quả chỉ để tham khảo và tự
        chiêm nghiệm, không nên dùng làm căn cứ cho quyết định quan trọng.
      </Note>
    </>
  );
}
