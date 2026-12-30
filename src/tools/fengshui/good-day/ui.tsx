/** Phần giao diện dùng chung cho "Xem ngày tốt xấu" và "Chọn ngày tốt theo việc". */
import { MAX_YEAR, MIN_YEAR, type SolarDate } from '@/lib/vn/lunar';
import { yearPillar } from '@/lib/fengshui/ganzhi';
import { VERDICT_NAME, type AgeConflict, type Verdict } from '@/lib/fengshui/days';

export const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

export const pad = (n: number) => String(n).padStart(2, '0');
export const toIso = (d: SolarDate) => `${String(d.year).padStart(4, '0')}-${pad(d.month)}-${pad(d.day)}`;
export const fmtSolar = (d: SolarDate) => `${pad(d.day)}/${pad(d.month)}/${d.year}`;

export function parseIso(v: string): SolarDate | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return m ? { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) } : null;
}

export function todaySolar(): SolarDate {
  const now = new Date();
  return { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear() };
}

/** Năm sinh âm lịch hợp lệ (1900–2199) hoặc null nếu bỏ trống / chưa hợp lệ. */
export function parseBirthYear(v: string): number | null {
  const t = v.trim();
  if (!/^\d{4}$/.test(t)) return null;
  const y = Number(t);
  return y >= MIN_YEAR && y <= MAX_YEAR ? y : null;
}

/** Lỗi hiển thị cho ô năm sinh (chỉ khi đã nhập mà chưa hợp lệ). */
export const birthYearError = (v: string) =>
  v.trim() && parseBirthYear(v) == null
    ? `Năm sinh cần là số có 4 chữ số từ ${MIN_YEAR} đến ${MAX_YEAR}.`
    : '';

const VERDICT_CLASS: Record<Verdict, string> = {
  tot: 'bg-success-soft text-success border-success/40',
  kha: 'bg-primary-soft text-ink border-line-strong',
  trungBinh: 'bg-surface-2 text-ink border-line-strong',
  xau: 'bg-error-soft text-error border-error/40',
};

export function VerdictBadge({ verdict, prefix }: { verdict: Verdict; prefix?: string }) {
  return (
    <span
      class={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-semibold ${VERDICT_CLASS[verdict]}`}
    >
      {prefix}
      {VERDICT_NAME[verdict]}
    </span>
  );
}

export function ThanBadge({ good, name }: { good: boolean; name: string }) {
  return (
    <span
      class={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm font-semibold ${
        good ? 'bg-success-soft text-success border-success/40' : 'bg-error-soft text-error border-error/40'
      }`}
    >
      {good ? 'Hoàng đạo' : 'Hắc đạo'} · {name}
    </span>
  );
}

export function BirthYearField({
  id,
  label,
  value,
  onInput,
}: {
  id: string;
  label: string;
  value: string;
  onInput: (v: string) => void;
}) {
  const err = birthYearError(value);
  const y = parseBirthYear(value);
  return (
    <div>
      <label class="label" for={id}>
        {label}
      </label>
      <input
        id={id}
        class="field w-32"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        placeholder="VD 1990"
        value={value}
        aria-invalid={err ? true : undefined}
        aria-describedby={`${id}-hint`}
        onInput={(e) => onInput(e.currentTarget.value.replace(/\D/g, '').slice(0, 4))}
      />
      <p id={`${id}-hint`} class={err ? 'text-error mt-1 text-sm' : 'hint mt-1'}>
        {err || (y != null ? `Tuổi ${yearPillar(y).name}` : 'Năm âm lịch')}
      </p>
    </div>
  );
}

/** Câu cảnh báo tuổi xung ngày. */
export function conflictText(year: number, level: AgeConflict, dayCanChi: string): string {
  const p = yearPillar(year).name;
  if (level === 'none') return `Tuổi ${p} (${year}) không xung ngày ${dayCanChi}.`;
  if (level === 'xungKhac')
    return `Tuổi ${p} (${year}) xung nặng ngày ${dayCanChi}: địa chi lục xung và thiên can tương khắc. Dân gian khuyên tránh làm việc lớn ngày này.`;
  return `Tuổi ${p} (${year}) xung ngày ${dayCanChi} (địa chi lục xung, thiên can không khắc). Nên cân nhắc chọn ngày khác cho việc quan trọng.`;
}

export const DISCLAIMER = 'Kết quả theo quan niệm dân gian về lịch vạn sự, chỉ để tham khảo.';
