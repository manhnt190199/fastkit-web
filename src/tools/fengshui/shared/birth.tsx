/**
 * Ô nhập năm sinh dùng chung cho nhóm phong thủy (cung mệnh, hướng nhà, tuổi làm nhà, vợ chồng, biển số, SĐT).
 * Nhập năm âm lịch (số) HOẶC ngày sinh dương lịch → tự đổi sang năm âm bằng solarToLunar
 * (sinh trước Tết thuộc năm âm trước đó). Không lưu gì vào bộ nhớ trình duyệt.
 */
import { useId } from 'preact/hooks';
import { yearPillar } from '@/lib/fengshui/ganzhi';
import type { Gender } from '@/lib/fengshui/kua';
import { isValidSolar, solarToLunar } from '@/lib/vn/lunar';
import { DateField } from '@/ui/DateField';

export const MIN_BIRTH = 1900;
export const MAX_BIRTH = 2100;

export interface BirthValue {
  mode: 'year' | 'date';
  /** Năm âm lịch người dùng gõ. */
  year: string;
  /** Ngày dương lịch yyyy-mm-dd. */
  date: string;
  gender: Gender;
}

export const initialBirth = (year = '', gender: Gender = 'male'): BirthValue => ({
  mode: 'year',
  year,
  date: '',
  gender,
});

export type ResolvedBirth =
  | { ok: true; lunarYear: number; pillar: string; solar: { d: number; m: number; y: number } | null }
  | { ok: false; empty: boolean; error: string };

/** Năm âm lịch hiện tại (theo giờ máy người dùng). */
export function currentLunarYear(): number {
  const n = new Date();
  return solarToLunar(n.getDate(), n.getMonth() + 1, n.getFullYear()).year;
}

export function resolveBirth(v: BirthValue): ResolvedBirth {
  if (v.mode === 'year') {
    const t = v.year.trim();
    if (!t) return { ok: false, empty: true, error: 'Hãy nhập năm sinh âm lịch.' };
    if (!/^\d{4}$/.test(t)) return { ok: false, empty: false, error: 'Năm sinh gồm 4 chữ số, ví dụ 1990.' };
    const y = Number(t);
    if (y < MIN_BIRTH || y > MAX_BIRTH)
      return { ok: false, empty: false, error: `Chỉ hỗ trợ năm ${MIN_BIRTH}–${MAX_BIRTH}.` };
    return { ok: true, lunarYear: y, pillar: yearPillar(y).name, solar: null };
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.date);
  if (!m) return { ok: false, empty: !v.date, error: 'Hãy chọn ngày sinh dương lịch.' };
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (!isValidSolar(d, mo, y)) return { ok: false, empty: false, error: 'Ngày sinh không hợp lệ.' };
  if (y < MIN_BIRTH || y > MAX_BIRTH)
    return { ok: false, empty: false, error: `Chỉ hỗ trợ năm ${MIN_BIRTH}–${MAX_BIRTH}.` };
  const ly = solarToLunar(d, mo, y).year;
  return { ok: true, lunarYear: ly, pillar: yearPillar(ly).name, solar: { d, m: mo, y } };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Câu giải thích năm âm đã dùng: "Sinh ngày … thuộc năm âm lịch …, tuổi …". */
export function birthSentence(r: Extract<ResolvedBirth, { ok: true }>, nowYear = currentLunarYear()): string {
  const age = nowYear - r.lunarYear + 1;
  const ageText = age >= 1 ? `, năm nay (âm lịch ${nowYear}) ${age} tuổi mụ` : '';
  if (r.solar) {
    const s = r.solar;
    const before = s.y !== r.lunarYear ? ' (sinh trước Tết nên tính theo năm âm trước đó)' : '';
    return `Sinh ngày ${pad(s.d)}/${pad(s.m)}/${s.y} thuộc năm âm lịch ${r.lunarYear}${before}, tuổi ${r.pillar}${ageText}.`;
  }
  return `Năm âm lịch ${r.lunarYear}: tuổi ${r.pillar}${ageText}.`;
}

interface Props {
  value: BirthValue;
  onChange: (v: BirthValue) => void;
  /** Tiêu đề nhóm, VD "Năm sinh của chồng". */
  legend: string;
  /** Hiện chọn giới tính (nam/nữ). */
  withGender?: boolean;
  /** Không bắt buộc nhập (biển số, SĐT). */
  optional?: boolean;
  /** Ẩn câu giải thích bên dưới (công cụ tự hiển thị). */
  hideNote?: boolean;
}

export function BirthInput({ value, onChange, legend, withGender, optional, hideNote }: Props) {
  const id = useId();
  const r = resolveBirth(value);
  const set = (p: Partial<BirthValue>) => onChange({ ...value, ...p });
  const errId = `${id}-err`;
  const showErr = !r.ok && !r.empty;
  return (
    <fieldset class="min-w-0 space-y-3">
      <legend class="label">
        {legend}
        {optional && <span class="text-muted font-normal"> (không bắt buộc)</span>}
      </legend>
      <div class="flex flex-wrap items-end gap-3">
        <div role="group" aria-label="Cách nhập năm sinh" class="seg">
          <button type="button" aria-pressed={value.mode === 'year'} onClick={() => set({ mode: 'year' })}>
            Năm âm lịch
          </button>
          <button type="button" aria-pressed={value.mode === 'date'} onClick={() => set({ mode: 'date' })}>
            Ngày dương lịch
          </button>
        </div>
        {withGender && (
          <div role="group" aria-label="Giới tính" class="seg">
            <button
              type="button"
              aria-pressed={value.gender === 'male'}
              onClick={() => set({ gender: 'male' })}
            >
              Nam
            </button>
            <button
              type="button"
              aria-pressed={value.gender === 'female'}
              onClick={() => set({ gender: 'female' })}
            >
              Nữ
            </button>
          </div>
        )}
      </div>
      {value.mode === 'year' ? (
        <div>
          <label class="label" for={`${id}-y`}>
            Năm sinh âm lịch
          </label>
          <input
            id={`${id}-y`}
            class="field w-32 font-mono"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            placeholder="VD 1990"
            value={value.year}
            aria-invalid={showErr ? 'true' : undefined}
            aria-describedby={showErr ? errId : `${id}-h`}
            onInput={(e) => set({ year: e.currentTarget.value.replace(/\D/g, '') })}
          />
          <p id={`${id}-h`} class="hint mt-1">
            Sinh tháng 1–2 dương lịch có thể vẫn thuộc năm âm trước (trước Tết): khi đó nên nhập ngày sinh
            dương lịch.
          </p>
        </div>
      ) : (
        <div>
          <label class="label" for={`${id}-d`}>
            Ngày sinh dương lịch
          </label>
          <DateField
            id={`${id}-d`}
            class="w-auto"
            min={`${MIN_BIRTH}-01-01`}
            max={`${MAX_BIRTH}-12-31`}
            value={value.date}
            aria-invalid={showErr}
            aria-describedby={showErr ? errId : undefined}
            onValue={(v) => set({ date: v })}
          />
        </div>
      )}
      {showErr && (
        <p id={errId} class="text-error text-sm" role="alert">
          {r.error}
        </p>
      )}
      {r.ok && !hideNote && <p class="hint">{birthSentence(r)}</p>}
    </fieldset>
  );
}
