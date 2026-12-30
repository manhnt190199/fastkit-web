import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ELEMENT_NAME } from '@/lib/fengshui/ganzhi';
import {
  BAD_STARS,
  DIRECTIONS,
  DIRECTION_DEG,
  DIRECTION_NAME,
  GOOD_STARS,
  STAR_NAME,
  eightMansions,
  kuaNumber,
  starOfDirection,
  trigramByKua,
  type Direction,
  type Star,
} from '@/lib/fengshui/kua';
import { BirthInput, initialBirth, resolveBirth } from '../shared/birth';
import { Disclaimer, GoodBadge } from '../shared/reading';
import { STAR_INFO, degToDirection, parseDeg } from './logic';

const R_OUT = 112;
const R_IN = 34;
const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (r: number, deg: number) => [r * Math.sin(rad(deg)), -r * Math.cos(rad(deg))] as const;
const f = (n: number) => n.toFixed(2);

function wedge(center: number): string {
  const [a, b] = [center - 22.5, center + 22.5];
  const [x1, y1] = pt(R_OUT, a);
  const [x2, y2] = pt(R_OUT, b);
  const [x3, y3] = pt(R_IN, b);
  const [x4, y4] = pt(R_IN, a);
  return `M${f(x1)} ${f(y1)}A${R_OUT} ${R_OUT} 0 0 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${R_IN} ${R_IN} 0 0 0 ${f(x4)} ${f(y4)}Z`;
}

function Compass({ kua, selected }: { kua: number; selected: Direction | null }) {
  const tri = trigramByKua(kua);
  return (
    <svg
      viewBox="-120 -120 240 240"
      class="mx-auto block h-auto w-full max-w-sm"
      role="img"
      aria-label={`La bàn bát trạch cung ${tri.name}: ${DIRECTIONS.map((d) => `${DIRECTION_NAME[d]} ${STAR_NAME[starOfDirection(kua, d)]}`).join(', ')}`}
    >
      {DIRECTIONS.map((d) => {
        const star = starOfDirection(kua, d);
        const good = GOOD_STARS.includes(star);
        const c = DIRECTION_DEG[d];
        const [dx, dy] = pt(94, c);
        const [sx, sy] = pt(66, c);
        const isSel = selected === d;
        return (
          <g key={d}>
            <path
              d={wedge(c)}
              class={`${good ? 'fill-emerald-100 dark:fill-emerald-400/20' : 'fill-rose-100 dark:fill-rose-400/20'} ${
                isSel ? 'stroke-primary' : 'stroke-surface'
              }`}
              stroke-width={isSel ? 3 : 1.5}
            />
            <text
              x={dx}
              y={dy}
              text-anchor="middle"
              dominant-baseline="middle"
              font-size="10"
              font-weight="700"
              class="fill-ink"
            >
              {DIRECTION_NAME[d]}
            </text>
            <text
              x={sx}
              y={sy}
              text-anchor="middle"
              dominant-baseline="middle"
              font-size="9"
              class="fill-ink"
            >
              {STAR_NAME[star]}
            </text>
          </g>
        );
      })}
      <circle r={R_IN - 3} class="fill-surface stroke-line-strong" stroke-width="1" />
      <text y="-5" text-anchor="middle" font-size="9" class="fill-muted">
        Cung
      </text>
      <text y="9" text-anchor="middle" font-size="12" font-weight="700" class="fill-ink">
        {tri.name}
      </text>
    </svg>
  );
}

const STAR_ORDER: Star[] = [...GOOD_STARS, ...BAD_STARS];

export default function Tool(_props: ToolProps) {
  const [birth, setBirth] = useState(() => initialBirth('1990'));
  const [pick, setPick] = useState<Direction | null>(null);
  const [degText, setDegText] = useState('');
  const r = resolveBirth(birth);

  const kua = r.ok ? kuaNumber(r.lunarYear, birth.gender) : null;
  const mansions = useMemo(() => (kua ? eightMansions(kua) : null), [kua]);
  const tri = kua ? trigramByKua(kua) : null;

  const deg = parseDeg(degText);
  const degErr = degText.trim() !== '' && deg === null;
  const checkDir: Direction | null = deg !== null ? degToDirection(deg) : pick;
  const checkStar = kua && checkDir ? starOfDirection(kua, checkDir) : null;

  return (
    <div class="space-y-5">
      <BirthInput
        legend="Năm sinh của chủ nhà (người trụ cột)"
        value={birth}
        onChange={setBirth}
        withGender
      />

      <div aria-live="polite" class="space-y-4">
        {kua && tri && mansions && (
          <>
            <section class="card space-y-3 p-4">
              <h2 class="text-lg font-semibold">
                Cung {tri.name} (quái số {kua}) – {tri.group === 'east' ? 'Đông tứ mệnh' : 'Tây tứ mệnh'}
              </h2>
              <p class="text-sm">
                Hành của quẻ: {ELEMENT_NAME[tri.element]}. Hướng tốt:{' '}
                <strong>
                  {GOOD_STARS.map((s) => `${DIRECTION_NAME[mansions[s]]} (${STAR_NAME[s]})`).join(', ')}
                </strong>
                .
              </p>
              <Compass kua={kua} selected={checkDir} />
              <p class="hint flex flex-wrap justify-center gap-x-4 gap-y-1">
                <span class="inline-flex items-center gap-1.5">
                  <span
                    class="inline-block h-3 w-3 rounded-sm bg-emerald-100 dark:bg-emerald-400/20"
                    aria-hidden="true"
                  />{' '}
                  Hướng tốt
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <span
                    class="inline-block h-3 w-3 rounded-sm bg-rose-100 dark:bg-rose-400/20"
                    aria-hidden="true"
                  />{' '}
                  Hướng xấu
                </span>
                <span>Bắc ở trên cùng</span>
              </p>
            </section>

            <section class="card overflow-x-auto p-4">
              <h2 class="mb-2 text-lg font-semibold">8 hướng theo cung {tri.name}</h2>
              <table class="w-full min-w-[34rem] text-sm">
                <thead>
                  <tr class="text-muted border-line border-b text-left">
                    <th scope="col" class="py-2 pr-2 font-semibold">
                      Hướng
                    </th>
                    <th scope="col" class="py-2 pr-2 font-semibold">
                      Sao
                    </th>
                    <th scope="col" class="py-2 pr-2 font-semibold">
                      Đánh giá
                    </th>
                    <th scope="col" class="py-2 font-semibold">
                      Ý nghĩa và nên dùng cho
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-line divide-y">
                  {STAR_ORDER.map((s) => {
                    const good = GOOD_STARS.includes(s);
                    return (
                      <tr key={s}>
                        <th scope="row" class="py-2 pr-2 text-left align-top font-semibold whitespace-nowrap">
                          {DIRECTION_NAME[mansions[s]]}
                        </th>
                        <td class="py-2 pr-2 align-top whitespace-nowrap">{STAR_NAME[s]}</td>
                        <td class="py-2 pr-2 align-top">
                          <GoodBadge good={good}>{good ? 'Tốt' : 'Xấu'}</GoodBadge>
                        </td>
                        <td class="py-2 align-top">
                          {STAR_INFO[s].meaning} <span class="text-muted">Nên dùng: {STAR_INFO[s].use}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            <section class="card space-y-3 p-4">
              <h2 class="text-lg font-semibold">Kiểm tra một hướng cụ thể</h2>
              <p class="hint">
                Hướng nhà là hướng mặt tiền / cửa chính nhìn ra: đứng trong nhà, quay mặt ra cửa chính rồi đo
                bằng la bàn (hoặc ứng dụng la bàn trên điện thoại, để xa vật kim loại).
              </p>
              <div role="group" aria-label="Chọn hướng" class="seg">
                {DIRECTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={deg === null && pick === d}
                    onClick={() => {
                      setPick(d);
                      setDegText('');
                    }}
                  >
                    {DIRECTION_NAME[d]}
                  </button>
                ))}
              </div>
              <div>
                <label class="label" for="hd-deg">
                  Hoặc nhập số độ la bàn (0–359)
                </label>
                <input
                  id="hd-deg"
                  class="field w-32 font-mono"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  maxLength={6}
                  placeholder="VD 135"
                  value={degText}
                  aria-invalid={degErr ? 'true' : undefined}
                  aria-describedby="hd-deg-h"
                  onInput={(e) => setDegText(e.currentTarget.value)}
                />
                <p id="hd-deg-h" class={degErr ? 'text-error mt-1 text-sm' : 'hint mt-1'}>
                  {degErr
                    ? 'Số độ phải từ 0 đến dưới 360.'
                    : 'Mỗi hướng gồm ±22,5° quanh tâm: Bắc 337,5–22,5°, Đông Bắc 22,5–67,5°, Đông 67,5–112,5°…'}
                </p>
              </div>
              {checkDir && checkStar && (
                <div class={GOOD_STARS.includes(checkStar) ? 'alert-success' : 'alert-warning'}>
                  <p class="min-w-0">
                    {deg !== null && <>{String(deg).replace('.', ',')}° thuộc hướng </>}
                    <strong>{DIRECTION_NAME[checkDir]}</strong>: sao <strong>{STAR_NAME[checkStar]}</strong> –{' '}
                    {GOOD_STARS.includes(checkStar)
                      ? `hướng tốt với cung ${tri.name}. ${STAR_INFO[checkStar].meaning}`
                      : `hướng xấu với cung ${tri.name}. ${STAR_INFO[checkStar].meaning} Nếu không đổi được hướng, nhiều người chọn cửa phụ, bàn làm việc, giường theo hướng tốt để bù.`}
                  </p>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <Disclaimer />
    </div>
  );
}
