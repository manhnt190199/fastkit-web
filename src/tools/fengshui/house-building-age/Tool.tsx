import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CHI, yearPillar } from '@/lib/fengshui/ganzhi';
import { buildCheck, tamTaiChis, type BuildCheck } from '@/lib/fengshui/age';
import { BirthInput, currentLunarYear, initialBirth, resolveBirth } from '../shared/birth';
import { Disclaimer, GoodBadge, InfoRow } from '../shared/reading';

const YEARS = 15;

function problems(c: BuildCheck): string[] {
  const out: string[] = [];
  if (c.kimLau) out.push(c.kimLau.name);
  if (c.hoangOc && !c.hoangOc.good) out.push(`Hoang Ốc (${c.hoangOc.name})`);
  if (c.tamTai) out.push('Tam Tai');
  return out;
}

export default function Tool(_props: ToolProps) {
  const nowYear = useMemo(currentLunarYear, []);
  const [birth, setBirth] = useState(() => initialBirth('1990'));
  const [yearText, setYearText] = useState(String(nowYear));
  const r = resolveBirth(birth);

  const y = /^\d{4}$/.test(yearText) ? Number(yearText) : null;
  const yearErr =
    y === null || y < 1900 || y > 2199
      ? 'Năm xem gồm 4 chữ số, từ 1900 đến 2199.'
      : r.ok && y < r.lunarYear + 9
        ? 'Năm xem phải sau năm sinh (từ 10 tuổi mụ trở lên).'
        : null;

  const check = r.ok && y !== null && !yearErr ? buildCheck(r.lunarYear, y) : null;
  const table = useMemo(
    () =>
      r.ok
        ? Array.from({ length: YEARS }, (_, i) =>
            buildCheck(r.lunarYear, Math.max(nowYear, r.lunarYear + 9) + i),
          )
        : [],
    [r.ok && r.lunarYear, nowYear],
  );
  const tt = r.ok
    ? tamTaiChis(yearPillar(r.lunarYear).chi)
        .map((c) => CHI[c])
        .join(', ')
    : '';
  const bad = check ? problems(check) : [];

  return (
    <div class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-[1fr_auto]">
        <BirthInput legend="Năm sinh người đứng tên làm nhà" value={birth} onChange={setBirth} />
        <div>
          <label class="label" for="hb-year">
            Năm định làm nhà (âm lịch)
          </label>
          <input
            id="hb-year"
            class="field w-32 font-mono"
            type="text"
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            value={yearText}
            aria-invalid={yearErr ? 'true' : undefined}
            aria-describedby="hb-year-h"
            onInput={(e) => setYearText(e.currentTarget.value.replace(/\D/g, ''))}
          />
          <p id="hb-year-h" class={yearErr ? 'text-error mt-1 text-sm' : 'hint mt-1'}>
            {yearErr ?? `Mặc định năm âm hiện tại ${nowYear} (${yearPillar(nowYear).name}).`}
          </p>
        </div>
      </div>

      <div aria-live="polite" class="space-y-4">
        {check && (
          <section class="card space-y-3 p-4">
            <h2 class="text-lg font-semibold">
              Năm {check.year} ({check.pillar}) – {check.age} tuổi mụ
            </h2>
            <div class={check.ok ? 'alert-success' : 'alert-warning'}>
              <p class="min-w-0">
                {check.ok
                  ? 'Không phạm Kim Lâu, Hoang Ốc, Tam Tai: theo quan niệm dân gian, đây là năm thuận để tự đứng tên làm nhà.'
                  : `Phạm ${bad.join(', ')}. Theo tục lệ, nhiều gia đình chọn năm khác hoặc mượn tuổi người khác đứng ra làm lễ động thổ.`}
              </p>
            </div>
            <table class="w-full text-sm">
              <tbody class="divide-line divide-y">
                <InfoRow label="Kim Lâu">
                  {check.kimLau ? (
                    <>
                      <GoodBadge good={false}>Phạm</GoodBadge> {check.kimLau.name} – theo quan niệm ảnh hưởng
                      tới {check.kimLau.affects}.
                    </>
                  ) : (
                    <>
                      <GoodBadge good={true}>Không phạm</GoodBadge>
                    </>
                  )}
                  <span class="hint block">
                    {check.age} chia 9 dư {check.age % 9}; phạm khi dư 1 (Thân), 3 (Thê), 6 (Tử), 8 (Lục Súc).
                  </span>
                </InfoRow>
                <InfoRow label="Hoang Ốc">
                  {check.hoangOc ? (
                    <>
                      <GoodBadge good={check.hoangOc.good}>
                        {check.hoangOc.good ? 'Không phạm' : 'Phạm'}
                      </GoodBadge>{' '}
                      {check.hoangOc.name} – {check.hoangOc.meaning}.
                    </>
                  ) : (
                    'Không áp dụng cho tuổi dưới 10.'
                  )}
                </InfoRow>
                <InfoRow label="Tam Tai">
                  <GoodBadge good={!check.tamTai}>{check.tamTai ? 'Phạm' : 'Không phạm'}</GoodBadge>{' '}
                  <span class="hint">
                    Tuổi {r.ok ? CHI[yearPillar(r.lunarYear).chi] : ''} gặp Tam Tai vào các năm {tt}.
                  </span>
                </InfoRow>
              </tbody>
            </table>
          </section>
        )}

        {table.length > 0 && (
          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-lg font-semibold">Bảng {YEARS} năm tới</h2>
            <table class="w-full min-w-[36rem] text-sm">
              <thead>
                <tr class="text-muted border-line border-b text-left">
                  <th scope="col" class="py-2 pr-2 font-semibold">
                    Năm
                  </th>
                  <th scope="col" class="py-2 pr-2 font-semibold">
                    Tuổi mụ
                  </th>
                  <th scope="col" class="py-2 pr-2 font-semibold">
                    Kim Lâu
                  </th>
                  <th scope="col" class="py-2 pr-2 font-semibold">
                    Hoang Ốc
                  </th>
                  <th scope="col" class="py-2 pr-2 font-semibold">
                    Tam Tai
                  </th>
                  <th scope="col" class="py-2 font-semibold">
                    Kết luận
                  </th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                {table.map((c) => (
                  <tr key={c.year} class={c.ok ? 'bg-success-soft' : ''}>
                    <th scope="row" class="py-2 pr-2 text-left font-semibold whitespace-nowrap">
                      {c.year} <span class="text-muted font-normal">{c.pillar}</span>
                    </th>
                    <td class="py-2 pr-2">{c.age}</td>
                    <td class="py-2 pr-2">{c.kimLau ? c.kimLau.name.replace('Kim Lâu ', '') : '–'}</td>
                    <td class="py-2 pr-2">{c.hoangOc ? c.hoangOc.name : 'Không áp dụng'}</td>
                    <td class="py-2 pr-2">{c.tamTai ? 'Có' : '–'}</td>
                    <td class="py-2">
                      <GoodBadge good={c.ok}>{c.ok ? 'Đẹp' : 'Phạm'}</GoodBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p class="hint mt-2">
              Năm "Đẹp" là năm không phạm cả Kim Lâu, Hoang Ốc lẫn Tam Tai. Các năm đều là năm âm lịch.
            </p>
          </section>
        )}
      </div>

      <section class="card space-y-2 p-4 text-sm">
        <h2 class="text-lg font-semibold">Mượn tuổi làm nhà là gì?</h2>
        <p>
          Theo tục lệ, nếu người đứng tên phạm tuổi mà vẫn cần làm nhà năm đó, gia đình có thể nhờ một người
          khác không phạm Kim Lâu, Hoang Ốc, Tam Tai trong năm ấy (thường là người thân, nam giới, khoẻ mạnh)
          đứng ra làm lễ động thổ và các nghi lễ chính. Trong lúc làm lễ, chủ nhà tạm lánh đi; xong lễ mới
          quay về trông coi.
        </p>
        <p>
          Đây là tập quán, mỗi vùng mỗi khác. Bạn có thể dùng công cụ này để kiểm tra năm sinh của người định
          mượn tuổi, rồi <a href="/xem-ngay-dong-tho">chọn ngày động thổ</a> phù hợp.
        </p>
      </section>

      <Disclaimer />
    </div>
  );
}
