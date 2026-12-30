import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CAN, CAN_ELEMENT, CHI, ELEMENT_NAME, yearPillar, type ChiRelation } from '@/lib/fengshui/ganzhi';
import { DIRECTION_NAME, STAR_NAME, trigramByKua } from '@/lib/fengshui/kua';
import { coupleScore, weddingYears, type CoupleResult } from '@/lib/fengshui/age';
import { BirthInput, currentLunarYear, initialBirth, resolveBirth } from '../shared/birth';
import { Disclaimer, GoodBadge } from '../shared/reading';

const CHI_REL_NAME: Record<ChiRelation, string> = {
  tamHop: 'Tam hợp',
  lucHop: 'Lục hợp',
  lucXung: 'Lục xung',
  tuongHinh: 'Tương hình',
  lucHai: 'Lục hại',
  same: 'Cùng chi',
  neutral: 'Bình thường',
};

const fmtScore = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

function menhText(c: CoupleResult): string {
  const h = `${c.husband.napAm.name} (${ELEMENT_NAME[c.husband.napAm.element]})`;
  const w = `${c.wife.napAm.name} (${ELEMENT_NAME[c.wife.napAm.element]})`;
  const H = ELEMENT_NAME[c.husband.napAm.element];
  const W = ELEMENT_NAME[c.wife.napAm.element];
  switch (c.menh.relation) {
    case 'aGeneratesB':
      return `Chồng ${h}, vợ ${w}: ${H} sinh ${W} – chồng sinh vợ, tương sinh.`;
    case 'bGeneratesA':
      return `Chồng ${h}, vợ ${w}: ${W} sinh ${H} – vợ sinh chồng, tương sinh.`;
    case 'same':
      return `Cả hai cùng hành ${H} (${c.husband.napAm.name}, ${c.wife.napAm.name}): bình hoà.`;
    case 'aControlsB':
      return `Chồng ${h}, vợ ${w}: ${H} khắc ${W} – chồng khắc vợ.`;
    case 'bControlsA':
      return `Chồng ${h}, vợ ${w}: ${W} khắc ${H} – vợ khắc chồng.`;
  }
}

function canText(c: CoupleResult): string {
  const hc = yearPillar(c.husband.year).can;
  const wc = yearPillar(c.wife.year).can;
  const pair = `${CAN[hc]} (${ELEMENT_NAME[CAN_ELEMENT[hc]!]}) – ${CAN[wc]} (${ELEMENT_NAME[CAN_ELEMENT[wc]!]})`;
  if (c.can.relation === 'hop') return `${pair}: thiên can ngũ hợp.`;
  if (c.can.relation === 'khac') return `${pair}: hành của hai can khắc nhau.`;
  return `${pair}: không hợp, không khắc.`;
}

function chiText(c: CoupleResult): string {
  const hc = yearPillar(c.husband.year).chi;
  const wc = yearPillar(c.wife.year).chi;
  const pair = `${CHI[hc]} – ${CHI[wc]}`;
  let t = `${pair}: ${CHI_REL_NAME[c.chi.relation].toLowerCase()}.`;
  if (c.chi.relation === 'tuongHinh' && hc === wc) t = `${pair}: tự hình (cùng chi ${CHI[hc]}).`;
  if (c.chi.tuHanhXung) t += ` Hai tuổi cùng nằm trong nhóm tứ hành xung.`;
  return t;
}

function Criterion({
  name,
  points,
  children,
}: {
  name: string;
  points: number;
  children: ComponentChildren;
}) {
  return (
    <tr>
      <th scope="row" class="py-2 pr-3 text-left align-top font-semibold whitespace-nowrap">
        {name}
      </th>
      <td class="py-2 pr-3 align-top">{children}</td>
      <td class="py-2 text-right align-top whitespace-nowrap">
        <GoodBadge good={points === 2 ? true : points === 0 ? false : null}>{points}/2</GoodBadge>
      </td>
    </tr>
  );
}

export default function Tool(_props: ToolProps) {
  const nowYear = useMemo(currentLunarYear, []);
  const [husband, setHusband] = useState(() => initialBirth('1990', 'male'));
  const [wife, setWife] = useState(() => initialBirth('1992', 'female'));
  const rh = resolveBirth(husband);
  const rw = resolveBirth(wife);

  const res = rh.ok && rw.ok ? coupleScore(rh.lunarYear, rw.lunarYear) : null;
  const wedding = rw.ok ? weddingYears(rw.lunarYear, nowYear, 5) : [];

  return (
    <div class="space-y-5">
      <div class="grid gap-5 md:grid-cols-2">
        <BirthInput legend="Năm sinh người chồng (nam)" value={husband} onChange={setHusband} />
        <BirthInput legend="Năm sinh người vợ (nữ)" value={wife} onChange={setWife} />
      </div>

      <div aria-live="polite" class="space-y-4">
        {res && (
          <section class="card space-y-3 p-4">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <h2 class="text-lg font-semibold">
                Chồng {res.husband.pillar} – vợ {res.wife.pillar}
              </h2>
              <p class="text-xl font-semibold">
                {fmtScore(res.score10)}/10 <span class="text-base">· {res.label}</span>
              </p>
            </div>
            <p class="hint">
              Tổng {res.total}/8 điểm theo 4 tiêu chí (mỗi tiêu chí 0–2 điểm), quy ra thang 10.
            </p>
            <div class="overflow-x-auto">
              <table class="w-full text-sm">
                <tbody class="divide-line divide-y">
                  <Criterion name="Mệnh" points={res.menh.points}>
                    {menhText(res)}
                  </Criterion>
                  <Criterion name="Thiên can" points={res.can.points}>
                    {canText(res)}
                  </Criterion>
                  <Criterion name="Địa chi" points={res.chi.points}>
                    {chiText(res)}
                  </Criterion>
                  <Criterion name="Cung phi" points={res.cungPhi.points}>
                    Chồng cung {trigramByKua(res.husband.kua).name}, vợ cung {trigramByKua(res.wife.kua).name}{' '}
                    (hướng {DIRECTION_NAME[trigramByKua(res.wife.kua).direction]}). Trong bát trạch của chồng,
                    cung của vợ rơi vào sao <strong>{STAR_NAME[res.cungPhi.star]}</strong> –{' '}
                    {res.cungPhi.good ? 'sao tốt' : 'sao xấu'}.
                  </Criterion>
                </tbody>
              </table>
            </div>
            <details class="text-sm">
              <summary class="cursor-pointer font-semibold">Cách chấm điểm</summary>
              <ul class="mt-2 list-disc space-y-1 pl-5">
                <li>Mệnh nạp âm: tương sinh 2, cùng hành 1, tương khắc 0.</li>
                <li>Thiên can: ngũ hợp 2, bình thường 1, hành hai can khắc nhau 0.</li>
                <li>
                  Địa chi: tam hợp hoặc lục hợp 2; bình thường hoặc cùng chi 1; lục xung, tương hình, lục hại
                  0.
                </li>
                <li>
                  Cung phi: cung của vợ là Sinh Khí, Thiên Y, Diên Niên, Phục Vị trong bát trạch của chồng
                  được 2; sao xấu 0.
                </li>
                <li>Nhãn: 7–8 điểm "Rất hợp", 5–6 "Hợp", 3–4 "Trung bình", 0–2 "Ít hợp".</li>
              </ul>
            </details>
          </section>
        )}

        {wedding.length > 0 && rw.ok && (
          <section class="card overflow-x-auto p-4">
            <h2 class="mb-1 text-lg font-semibold">Năm cưới theo Kim Lâu của cô dâu</h2>
            <p class="hint mb-2">Theo tục lệ, xem tuổi mụ của cô dâu; năm âm lịch, tính từ năm nay.</p>
            <table class="w-full text-sm">
              <thead>
                <tr class="text-muted border-line border-b text-left">
                  <th scope="col" class="py-2 pr-2 font-semibold">
                    Năm
                  </th>
                  <th scope="col" class="py-2 pr-2 font-semibold">
                    Tuổi mụ cô dâu
                  </th>
                  <th scope="col" class="py-2 font-semibold">
                    Kim Lâu
                  </th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                {wedding.map((w) => (
                  <tr key={w.year} class={w.kimLau ? '' : 'bg-success-soft'}>
                    <th scope="row" class="py-2 pr-2 text-left font-semibold whitespace-nowrap">
                      {w.year} <span class="text-muted font-normal">{w.pillar}</span>
                    </th>
                    <td class="py-2 pr-2">{w.age}</td>
                    <td class="py-2">
                      <GoodBadge good={!w.kimLau}>{w.kimLau ? w.kimLau.name : 'Không phạm'}</GoodBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p class="hint mt-2">
              Chọn được năm, bạn có thể <a href="/xem-ngay-cuoi-hoi">xem ngày cưới hỏi</a> cụ thể.
            </p>
          </section>
        )}
      </div>

      <Disclaimer>
        Kết quả theo quan niệm dân gian, chỉ để tham khảo. Hạnh phúc gia đình phụ thuộc chủ yếu vào sự thấu
        hiểu và vun đắp của hai người.
      </Disclaimer>
    </div>
  );
}
