import type { ToolProps } from '@/ui/types';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { fmtNum, parseNum } from '@/lib/calc-kit/number';
import { BigStat, Note, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import {
  computeGpa,
  DEFAULT_SCALE,
  parseScoreList,
  rank10,
  rank4,
  weightedSubjectAverage,
  type GradeRow,
  type Rank,
} from './logic';

const T = {
  vi: {
    mode: 'Chế độ',
    uni: 'Đại học (tín chỉ)',
    hs: 'THPT (hệ số)',
    course: 'Môn học',
    credits: 'Tín chỉ',
    score: 'Điểm hệ 10',
    letter: 'Điểm chữ',
    coursePh: 'Môn {n}',
    add: 'Thêm môn',
    remove: 'Xoá môn {n}',
    clear: 'Xoá hết',
    result: 'Kết quả',
    item: 'Mục',
    value: 'Giá trị',
    avg10: 'Điểm trung bình hệ 10',
    gpa4: 'GPA hệ 4',
    counted: 'Số môn / tín chỉ được tính',
    countedValue: '{n} môn / {c} tín chỉ',
    rank4: 'Xếp loại theo hệ 4',
    rank10: 'Xếp loại theo hệ 10',
    direct: 'Quy đổi trực tiếp ĐTB hệ 10',
    directValue: '{l} ({p})',
    ranks: { excellent: 'Xuất sắc', veryGood: 'Giỏi', good: 'Khá', average: 'Trung bình', weak: 'Yếu', poor: 'Kém' },
    fill: 'Nhập số tín chỉ và điểm của ít nhất một môn.',
    scale: 'Bảng quy đổi điểm (có thể sửa theo quy chế trường bạn)',
    minScore: 'Từ điểm (hệ 10)',
    point: 'Hệ 4',
    resetScale: 'Khôi phục bảng mặc định',
    howTo:
      'GPA hệ 4 = Σ(điểm hệ 4 của môn × tín chỉ) / Σ tín chỉ; điểm môn được làm tròn 1 chữ số trước khi quy đổi, điểm trung bình làm tròn 2 chữ số. Một số trường quy đổi thẳng điểm trung bình hệ 10 — kết quả đó hiển thị ở dòng "Quy đổi trực tiếp".',
    rules:
      'Mức xếp loại là mức phổ biến (hệ 4: Xuất sắc từ 3,6; Giỏi 3,2–3,59; Khá 2,5–3,19; Trung bình 2,0–2,49). Mỗi trường có thể quy định khác (môn điều kiện, môn F, học lại, hạ bậc khi có môn thi lại…) — hãy đối chiếu quy chế của trường.',
    w1: 'Điểm hệ số 1 (đánh giá thường xuyên)',
    w2: 'Điểm hệ số 2 (giữa kỳ)',
    w3: 'Điểm hệ số 3 (cuối kỳ)',
    listHint: 'Nhiều điểm cách nhau bằng dấu cách hoặc dấu chấm phẩy, VD: 8 7,5 9',
    invalid: 'Bỏ qua giá trị không hợp lệ (điểm phải từ 0 đến 10): {v}',
    hsAvg: 'Điểm trung bình môn',
    hsFormula: 'ĐTB môn = (tổng điểm hệ số 1 + 2 × điểm giữa kỳ + 3 × điểm cuối kỳ) / (số điểm hệ số 1 + 2 × số điểm giữa kỳ + 3 × số điểm cuối kỳ), làm tròn 1 chữ số thập phân.',
  },
  en: {
    mode: 'Mode',
    uni: 'University (credits)',
    hs: 'High school (weights)',
    course: 'Course',
    credits: 'Credits',
    score: 'Score (0–10)',
    letter: 'Letter',
    coursePh: 'Course {n}',
    add: 'Add course',
    remove: 'Remove course {n}',
    clear: 'Clear all',
    result: 'Result',
    item: 'Item',
    value: 'Value',
    avg10: 'Average (10-point scale)',
    gpa4: 'GPA (4-point scale)',
    counted: 'Courses / credits counted',
    countedValue: '{n} courses / {c} credits',
    rank4: 'Classification (4-point)',
    rank10: 'Classification (10-point)',
    direct: 'Direct conversion of the 10-point average',
    directValue: '{l} ({p})',
    ranks: { excellent: 'Excellent', veryGood: 'Very good', good: 'Good', average: 'Average', weak: 'Weak', poor: 'Poor' },
    fill: 'Enter credits and a score for at least one course.',
    scale: 'Conversion table (edit it to match your school)',
    minScore: 'From score (10-pt)',
    point: '4-pt',
    resetScale: 'Restore default table',
    howTo:
      'GPA (4-point) = Σ(course grade points × credits) / Σ credits. Course scores are rounded to 1 decimal before conversion; averages are rounded to 2 decimals. Some schools convert the 10-point average directly instead — that result is shown as “Direct conversion”.',
    rules:
      'The classification uses common Vietnamese thresholds (4-point: Excellent from 3.6; Very good 3.2–3.59; Good 2.5–3.19; Average 2.0–2.49). Rules differ between schools, so check your own regulations.',
    w1: 'Weight 1 scores (regular assessments)',
    w2: 'Weight 2 scores (mid-term)',
    w3: 'Weight 3 scores (final exam)',
    listHint: 'Separate several scores with spaces or semicolons, e.g. 8 7.5 9',
    invalid: 'Ignored invalid values (scores must be 0–10): {v}',
    hsAvg: 'Subject average',
    hsFormula: 'Average = (sum of weight-1 scores + 2 × mid-term + 3 × final) / (count of weight-1 scores + 2 × mid-terms + 3 × finals), rounded to 1 decimal.',
  },
} as const;

interface Row {
  name: string;
  credits: string;
  score: string;
}
interface ScaleText {
  letter: string;
  min: string;
  point: string;
}
interface State {
  mode: 'uni' | 'hs';
  rows: Row[];
  scale: ScaleText[];
  hs: [string, string, string];
}

const MAX_ROWS = 100;
const emptyRow = (): Row => ({ name: '', credits: '', score: '' });
const scaleToText = (s: GradeRow[]): ScaleText[] => s.map((r) => ({ letter: r.letter, min: String(r.min), point: String(r.point) }));
const str = (v: unknown, max = 60) => (typeof v === 'string' ? v.slice(0, max) : '');

function sanitize(raw: unknown, init: State): State {
  const r = (raw ?? {}) as Partial<State>;
  const rows = Array.isArray(r.rows)
    ? r.rows.slice(0, MAX_ROWS).map((x) => ({ name: str(x?.name), credits: str(x?.credits, 8), score: str(x?.score, 8) }))
    : init.rows;
  const scale = Array.isArray(r.scale)
    ? r.scale.slice(0, 20).map((x) => ({ letter: str(x?.letter, 8), min: str(x?.min, 8), point: str(x?.point, 8) }))
    : init.scale;
  const hs = Array.isArray(r.hs) && r.hs.length === 3 ? (r.hs.map((x) => str(x, 200)) as State['hs']) : init.hs;
  return { mode: r.mode === 'hs' ? 'hs' : 'uni', rows: rows.length ? rows : init.rows, scale: scale.length ? scale : init.scale, hs };
}

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const p = (x: string) => parseNum(x, locale);
  const n2 = (x: number) => fmtNum(x, locale, 2, 2);
  const [st, setSt] = useStored<State>(
    'gpa-calculator:state',
    { mode: 'uni', rows: [emptyRow(), emptyRow(), emptyRow()], scale: scaleToText(DEFAULT_SCALE), hs: ['', '', ''] },
    sanitize,
  );

  const scale: GradeRow[] = st.scale
    .map((r) => ({ letter: r.letter.trim() || '?', min: p(r.min) ?? NaN, point: p(r.point) ?? NaN }))
    .filter((r) => Number.isFinite(r.min) && Number.isFinite(r.point));
  const courses = st.rows.map((r) => ({ name: r.name, credits: p(r.credits), score: p(r.score) }));
  const res = st.mode === 'uni' ? computeGpa(courses, scale) : null;

  const setRow = (i: number, k: keyof Row, v: string) =>
    setSt((o) => ({ ...o, rows: o.rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));
  const setScale = (i: number, k: keyof ScaleText, v: string) =>
    setSt((o) => ({ ...o, scale: o.scale.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));

  const hsLists = st.hs.map((t) => parseScoreList(t, p));
  const hsAvg = weightedSubjectAverage(hsLists.map((l, i) => ({ weight: i + 1, scores: l.scores })));
  const hsInvalid = hsLists.flatMap((l) => l.invalid);
  const rankLabel = (r: Rank) => s.ranks[r];

  return (
    <div class="space-y-5">
      <Seg
        label={s.mode}
        value={st.mode}
        onChange={(v) => setSt((o) => ({ ...o, mode: v }))}
        options={[
          { value: 'uni', label: s.uni },
          { value: 'hs', label: s.hs },
        ]}
      />

      {st.mode === 'uni' ? (
        <>
          <section class="card overflow-x-auto p-4">
            <table class="w-full min-w-[30rem] text-sm">
              <thead>
                <tr class="text-muted text-left">
                  <th scope="col" class="px-1 py-1">
                    {s.course}
                  </th>
                  <th scope="col" class="w-24 px-1 py-1">
                    {s.credits}
                  </th>
                  <th scope="col" class="w-28 px-1 py-1">
                    {s.score}
                  </th>
                  <th scope="col" class="w-16 px-1 py-1 text-center">
                    {s.letter}
                  </th>
                  <th scope="col" class="w-12 px-1 py-1">
                    <span class="sr-only">{s.clear}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {st.rows.map((r, i) => {
                  const c = courses[i]!;
                  const badScore = r.score.trim() !== '' && (c.score == null || c.score < 0 || c.score > 10);
                  const badCredits = r.credits.trim() !== '' && (c.credits == null || c.credits <= 0 || c.credits > 50);
                  const g = res?.perCourse[i];
                  return (
                    <tr key={i}>
                      <td class="px-1 py-1">
                        <input
                          class="field"
                          type="text"
                          maxLength={60}
                          aria-label={`${s.course} ${i + 1}`}
                          placeholder={fmt(s.coursePh, { n: i + 1 })}
                          value={r.name}
                          onInput={(e) => setRow(i, 'name', e.currentTarget.value)}
                        />
                      </td>
                      <td class="px-1 py-1">
                        <input
                          class="field font-mono"
                          type="text"
                          inputMode="decimal"
                          maxLength={8}
                          aria-label={`${s.credits} – ${s.course} ${i + 1}`}
                          aria-invalid={badCredits ? 'true' : undefined}
                          value={r.credits}
                          onInput={(e) => setRow(i, 'credits', e.currentTarget.value)}
                        />
                      </td>
                      <td class="px-1 py-1">
                        <input
                          class={`field font-mono ${badScore ? 'border-error' : ''}`}
                          type="text"
                          inputMode="decimal"
                          maxLength={8}
                          aria-label={`${s.score} – ${s.course} ${i + 1}`}
                          aria-invalid={badScore ? 'true' : undefined}
                          value={r.score}
                          onInput={(e) => setRow(i, 'score', e.currentTarget.value)}
                        />
                      </td>
                      <td class="px-1 py-1 text-center font-mono font-semibold">{g ? g.letter : '—'}</td>
                      <td class="px-1 py-1">
                        <button
                          type="button"
                          class="btn-icon"
                          aria-label={fmt(s.remove, { n: i + 1 })}
                          disabled={st.rows.length <= 1}
                          onClick={() => setSt((o) => ({ ...o, rows: o.rows.filter((_, j) => j !== i) }))}
                        >
                          <Icon name="trash" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div class="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                class="btn-secondary btn-sm"
                disabled={st.rows.length >= MAX_ROWS}
                onClick={() => setSt((o) => ({ ...o, rows: [...o.rows, emptyRow()] }))}
              >
                <Icon name="plus" />
                {s.add}
              </button>
              <button type="button" class="btn-ghost btn-sm" onClick={() => setSt((o) => ({ ...o, rows: [emptyRow()] }))}>
                <Icon name="refresh" />
                {s.clear}
              </button>
            </div>
          </section>

          {res ? (
            <div class="space-y-4" aria-live="polite">
              <div class="grid gap-3 sm:grid-cols-2">
                <BigStat label={s.gpa4} value={n2(res.gpa4)} sub={rankLabel(rank4(res.gpa4))} />
                <BigStat label={s.avg10} value={n2(res.avg10)} sub={rankLabel(rank10(res.avg10))} />
              </div>
              <ResultTable title={s.result} colLabels={[s.item, s.value]}>
                <ResultRow
                  label={s.counted}
                  value={fmt(s.countedValue, { n: res.counted, c: fmtNum(res.credits, locale, 2) })}
                  muted
                />
                <ResultRow label={s.gpa4} value={n2(res.gpa4)} strong />
                <ResultRow label={s.rank4} value={rankLabel(rank4(res.gpa4))} />
                <ResultRow label={s.avg10} value={n2(res.avg10)} />
                <ResultRow label={s.rank10} value={rankLabel(rank10(res.avg10))} />
                {res.direct && (
                  <ResultRow
                    label={s.direct}
                    value={fmt(s.directValue, { l: res.direct.letter, p: fmtNum(res.direct.point, locale, 2) })}
                  />
                )}
              </ResultTable>
            </div>
          ) : (
            <p class="hint">{s.fill}</p>
          )}

          <details class="card p-4">
            <summary class="cursor-pointer font-semibold">{s.scale}</summary>
            <table class="mt-3 w-full max-w-md text-sm">
              <thead>
                <tr class="text-muted text-left">
                  <th scope="col" class="px-1 py-1">
                    {s.letter}
                  </th>
                  <th scope="col" class="px-1 py-1">
                    {s.minScore}
                  </th>
                  <th scope="col" class="px-1 py-1">
                    {s.point}
                  </th>
                </tr>
              </thead>
              <tbody>
                {st.scale.map((r, i) => (
                  <tr key={i}>
                    <td class="px-1 py-1">
                      <input
                        class="field"
                        type="text"
                        maxLength={8}
                        aria-label={`${s.letter} ${i + 1}`}
                        value={r.letter}
                        onInput={(e) => setScale(i, 'letter', e.currentTarget.value)}
                      />
                    </td>
                    <td class="px-1 py-1">
                      <input
                        class="field font-mono"
                        type="text"
                        inputMode="decimal"
                        maxLength={8}
                        aria-label={`${s.minScore} – ${r.letter}`}
                        value={r.min}
                        onInput={(e) => setScale(i, 'min', e.currentTarget.value)}
                      />
                    </td>
                    <td class="px-1 py-1">
                      <input
                        class="field font-mono"
                        type="text"
                        inputMode="decimal"
                        maxLength={8}
                        aria-label={`${s.point} – ${r.letter}`}
                        value={r.point}
                        onInput={(e) => setScale(i, 'point', e.currentTarget.value)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              type="button"
              class="btn-ghost btn-sm mt-2"
              onClick={() => setSt((o) => ({ ...o, scale: scaleToText(DEFAULT_SCALE) }))}
            >
              <Icon name="refresh" />
              {s.resetScale}
            </button>
          </details>
          <p class="hint">{s.howTo}</p>
          <Note>{s.rules}</Note>
        </>
      ) : (
        <>
          <div class="space-y-4">
            {([s.w1, s.w2, s.w3] as const).map((label, i) => (
              <div key={i}>
                <label class="label" for={`gpa-hs-${i}`}>
                  {label}
                </label>
                <input
                  id={`gpa-hs-${i}`}
                  class="field font-mono"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  maxLength={200}
                  aria-describedby="gpa-hs-hint"
                  value={st.hs[i]}
                  onInput={(e) => {
                    const v = e.currentTarget.value;
                    setSt((o) => {
                      const hs = [...o.hs] as State['hs'];
                      hs[i] = v;
                      return { ...o, hs };
                    });
                  }}
                />
              </div>
            ))}
            <p id="gpa-hs-hint" class="hint">
              {s.listHint}
            </p>
          </div>
          {hsInvalid.length > 0 && <Note kind="warning">{fmt(s.invalid, { v: hsInvalid.join(', ') })}</Note>}
          {hsAvg != null && <BigStat label={s.hsAvg} value={fmtNum(hsAvg, locale, 1, 1)} />}
          <p class="hint">{s.hsFormula}</p>
        </>
      )}
    </div>
  );
}
