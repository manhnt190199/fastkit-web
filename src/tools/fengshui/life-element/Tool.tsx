import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import {
  CAN,
  CAN_ELEMENT,
  CHI,
  CHI_ELEMENT,
  ELEMENT_DIGITS,
  ELEMENT_NAME,
  colorsFor,
  generatorOf,
  napAm,
  tamHopGroup,
  tuHanhXungGroup,
  xungChi,
  yearPillar,
} from '@/lib/fengshui/ganzhi';
import {
  DIRECTION_NAME,
  GOOD_STARS,
  STAR_NAME,
  eightMansions,
  kuaNumber,
  trigramByKua,
} from '@/lib/fengshui/kua';
import { BirthInput, birthSentence, currentLunarYear, initialBirth, resolveBirth } from '../shared/birth';
import { Disclaimer, InfoRow as Row } from '../shared/reading';
import { NAP_AM_MEANING } from './napam';

const mod = (n: number, m: number) => ((n % m) + m) % m;

export default function Tool(_: ToolProps) {
  const [birth, setBirth] = useState(() => initialBirth('1990'));
  const r = resolveBirth(birth);
  const nowYear = useMemo(currentLunarYear, []);

  const info = useMemo(() => {
    if (!r.ok) return null;
    const y = r.lunarYear;
    const p = yearPillar(y);
    const na = napAm(y);
    const kua = kuaNumber(y, birth.gender);
    const tri = trigramByKua(kua);
    const mansions = eightMansions(kua);
    return {
      y,
      p,
      na,
      kua,
      tri,
      mansions,
      colors: colorsFor(na.element),
      mother: generatorOf(na.element),
      tamHop: tamHopGroup(p.chi).filter((c) => c !== p.chi),
      lucHop: mod(1 - p.chi, 12),
      xung: tuHanhXungGroup(p.chi).filter((c) => c !== p.chi),
      lucXung: xungChi(p.chi),
    };
  }, [r.ok && r.lunarYear, birth.gender]);

  return (
    <div class="space-y-5">
      <BirthInput legend="Năm sinh" value={birth} onChange={setBirth} withGender hideNote />

      <div aria-live="polite" class="space-y-4">
        {info && r.ok && (
          <>
            <p class="hint">{birthSentence(r, nowYear)}</p>

            <section class="card p-4">
              <h2 class="text-lg font-semibold">
                Tuổi {info.p.name} – mệnh {ELEMENT_NAME[info.na.element]} ({info.na.name})
              </h2>
              <p class="mt-1">{NAP_AM_MEANING[info.na.name]}</p>
              <table class="mt-3 w-full text-sm">
                <tbody class="divide-line divide-y">
                  <Row label="Can chi năm">
                    {info.p.name}: can {CAN[info.p.can]} hành {ELEMENT_NAME[CAN_ELEMENT[info.p.can]!]}, chi{' '}
                    {CHI[info.p.chi]} hành {ELEMENT_NAME[CHI_ELEMENT[info.p.chi]!]}
                  </Row>
                  <Row label="Mệnh nạp âm">
                    <strong>{info.na.name}</strong> – hành {ELEMENT_NAME[info.na.element]}
                  </Row>
                  <Row label="Tuổi mụ năm nay">
                    {nowYear - info.y + 1 >= 1
                      ? `${nowYear - info.y + 1} tuổi (năm âm lịch ${nowYear}, ${yearPillar(nowYear).name})`
                      : 'Chưa sinh'}
                  </Row>
                </tbody>
              </table>
            </section>

            <section class="card p-4">
              <h2 class="text-lg font-semibold">Cung phi bát trạch</h2>
              <table class="mt-2 w-full text-sm">
                <tbody class="divide-line divide-y">
                  <Row label="Cung (quẻ)">
                    <strong>{info.tri.name}</strong> – quái số {info.kua}, hành{' '}
                    {ELEMENT_NAME[info.tri.element]}
                  </Row>
                  <Row label="Nhóm">
                    {info.tri.group === 'east' ? 'Đông tứ mệnh' : 'Tây tứ mệnh'}
                    <span class="hint block">
                      {info.tri.group === 'east'
                        ? 'Nhóm Khảm, Ly, Chấn, Tốn: hợp các hướng Bắc, Nam, Đông, Đông Nam.'
                        : 'Nhóm Càn, Khôn, Cấn, Đoài: hợp các hướng Tây Bắc, Tây Nam, Đông Bắc, Tây.'}
                    </span>
                  </Row>
                  <Row label="4 hướng tốt">
                    <ul class="space-y-0.5">
                      {GOOD_STARS.map((s) => (
                        <li key={s}>
                          <strong>{DIRECTION_NAME[info.mansions[s]]}</strong> – {STAR_NAME[s]}
                        </li>
                      ))}
                    </ul>
                    <a class="mt-1 inline-block" href="/xem-huong-nha-hop-tuoi">
                      Xem đủ 8 hướng và la bàn
                    </a>
                  </Row>
                </tbody>
              </table>
              <p class="hint mt-2">
                Cung phi tính theo năm âm lịch và giới tính ({birth.gender === 'male' ? 'nam' : 'nữ'}); cùng
                năm sinh, nam và nữ thường khác cung.
              </p>
            </section>

            <section class="card p-4">
              <h2 class="text-lg font-semibold">
                Màu sắc và con số hợp mệnh {ELEMENT_NAME[info.na.element]}
              </h2>
              <table class="mt-2 w-full text-sm">
                <tbody class="divide-line divide-y">
                  {info.colors.good.map((g, i) => (
                    <Row key={g.element} label={i === 0 ? 'Màu tương sinh' : 'Màu bản mệnh'}>
                      {g.colors.join(', ')} <span class="hint">(hành {ELEMENT_NAME[g.element]})</span>
                    </Row>
                  ))}
                  <Row label="Màu nên hạn chế">
                    {info.colors.avoid.colors.join(', ')}{' '}
                    <span class="hint">
                      (hành {ELEMENT_NAME[info.colors.avoid.element]} khắc {ELEMENT_NAME[info.na.element]})
                    </span>
                  </Row>
                  <Row label="Con số hợp">
                    <strong class="font-mono">
                      {[...ELEMENT_DIGITS[info.mother], ...ELEMENT_DIGITS[info.na.element]].join(', ')}
                    </strong>
                    <span class="hint block">
                      Theo Hà Đồ: số {ELEMENT_DIGITS[info.mother].join(', ')} thuộc{' '}
                      {ELEMENT_NAME[info.mother]} (sinh ra {ELEMENT_NAME[info.na.element]}), số{' '}
                      {ELEMENT_DIGITS[info.na.element].join(', ')} thuộc chính hành{' '}
                      {ELEMENT_NAME[info.na.element]}.
                    </span>
                  </Row>
                </tbody>
              </table>
            </section>

            <section class="card p-4">
              <h2 class="text-lg font-semibold">Tuổi hợp và tuổi xung với {CHI[info.p.chi]}</h2>
              <table class="mt-2 w-full text-sm">
                <tbody class="divide-line divide-y">
                  <Row label="Tam hợp">
                    {[info.p.chi, ...info.tamHop].map((c) => CHI[c]).join(' – ')}{' '}
                    <span class="hint">(hợp với {info.tamHop.map((c) => CHI[c]).join(', ')})</span>
                  </Row>
                  <Row label="Lục hợp">
                    {CHI[info.p.chi]} – {CHI[info.lucHop]}
                  </Row>
                  <Row label="Tứ hành xung">
                    {[info.p.chi, ...info.xung].map((c) => CHI[c]).join(' – ')}{' '}
                    <span class="hint">(xung trực tiếp nhất: {CHI[info.lucXung]})</span>
                  </Row>
                </tbody>
              </table>
              <p class="hint mt-2">
                Muốn so kỹ hai tuổi (mệnh, can, chi, cung phi), dùng{' '}
                <a href="/xem-tuoi-vo-chong">Xem tuổi vợ chồng</a>.
              </p>
            </section>
          </>
        )}
      </div>

      <Disclaimer />
    </div>
  );
}
