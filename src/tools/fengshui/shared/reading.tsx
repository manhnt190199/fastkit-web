/** Thành phần hiển thị dùng chung: lưu ý tham khảo, quẻ Kinh Dịch, phân tích dãy số (biển số, SĐT). */
import type { ComponentChildren } from 'preact';
import { Icon } from '@/ui/Icon';
import { ELEMENT_NAME } from '@/lib/fengshui/ganzhi';
import {
  ELEMENT_FIT_NAME,
  VERDICT_NAME,
  findPatterns,
  type DigitAnalysis,
  type Divination,
  type Hexagram,
  type Verdict,
} from '@/lib/fengshui/numbers';

export function Disclaimer({ children }: { children?: ComponentChildren }) {
  return (
    <div class="alert-info" role="note">
      <Icon name="info" class="mt-0.5 shrink-0" />
      <p class="min-w-0">
        {children ??
          'Kết quả dựa theo quan niệm dân gian, chỉ để tham khảo; không nên dùng làm căn cứ duy nhất cho quyết định quan trọng.'}
      </p>
    </div>
  );
}

/** Một dòng "nhãn – nội dung" trong bảng kết quả. */
export function InfoRow({ label, children }: { label: ComponentChildren; children: ComponentChildren }) {
  return (
    <tr>
      <th scope="row" class="text-muted py-2 pr-3 text-left align-top font-normal sm:whitespace-nowrap">
        {label}
      </th>
      <td class="py-2">{children}</td>
    </tr>
  );
}

const VERDICT_CLASS: Record<Verdict, string> = {
  cat: 'bg-success-soft text-success border-success/40',
  binh: 'bg-surface-2 text-ink border-line-strong',
  hung: 'bg-warning-soft text-warning border-warning/40',
};

export function VerdictBadge({ v }: { v: Verdict }) {
  return (
    <span class={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold ${VERDICT_CLASS[v]}`}>
      {VERDICT_NAME[v]}
    </span>
  );
}

/** Nhãn tốt / xấu chung. */
export function GoodBadge({ good, children }: { good: boolean | null; children: ComponentChildren }) {
  const cls =
    good === null
      ? 'bg-surface-2 text-ink border-line-strong'
      : good
        ? 'bg-success-soft text-success border-success/40'
        : 'bg-warning-soft text-warning border-warning/40';
  return (
    <span
      class={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}
    >
      {children}
    </span>
  );
}

/** Vẽ 6 hào (hào 6 ở trên cùng). Hào động tô màu nhấn. */
export function HexagramLines({ hex, moving }: { hex: Hexagram; moving?: number }) {
  const rows = [5, 4, 3, 2, 1, 0];
  return (
    <div
      class="flex w-16 shrink-0 flex-col gap-1.5"
      role="img"
      aria-label={`Quẻ ${hex.name}${moving ? `, hào ${moving} động` : ''}`}
    >
      {rows.map((i) => {
        const bar = i + 1 === moving ? 'bg-primary' : 'bg-ink';
        return hex.lines[i] ? (
          <span key={i} class={`block h-2 rounded-sm ${bar}`} />
        ) : (
          <span key={i} class="flex h-2 gap-2">
            <span class={`block flex-1 rounded-sm ${bar}`} />
            <span class={`block flex-1 rounded-sm ${bar}`} />
          </span>
        );
      })}
    </div>
  );
}

function HexCard({ title, hex, moving }: { title: string; hex: Hexagram; moving?: number }) {
  return (
    <div class="bg-surface-2 flex gap-4 rounded-xl p-3">
      <HexagramLines hex={hex} moving={moving} />
      <div class="min-w-0">
        <p class="hint">{title}</p>
        <p class="font-semibold">
          {hex.number}. {hex.name} <VerdictBadge v={hex.verdict} />
        </p>
        <p class="mt-1 text-sm">{hex.meaning}</p>
      </div>
    </div>
  );
}

/** Quẻ chủ + quẻ biến và cách lập quẻ. */
export function DivinationView({ d, label }: { d: Divination; label: string }) {
  return (
    <section class="card space-y-3 p-4">
      <h2 class="text-lg font-semibold">Quẻ Kinh Dịch của {label}</h2>
      <div class="grid gap-3 md:grid-cols-2">
        <HexCard title="Quẻ chủ (hiện tại)" hex={d.main} moving={d.movingLine} />
        <HexCard title={`Quẻ biến (hào ${d.movingLine} động, xu hướng về sau)`} hex={d.changed} />
      </div>
      <details class="text-sm">
        <summary class="cursor-pointer font-semibold">Cách lập quẻ (Mai Hoa Dịch Số)</summary>
        <ul class="mt-2 list-disc space-y-1 pl-5">
          <li>
            Nửa đầu <span class="font-mono">{d.firstHalf}</span>: tổng {d.upperSum}, chia 8 dư{' '}
            {d.upperSum % 8} → quẻ thượng {d.upper.symbol} {d.upper.name} ({d.upper.nature}).
          </li>
          <li>
            Nửa sau <span class="font-mono">{d.secondHalf}</span>: tổng {d.lowerSum}, chia 8 dư{' '}
            {d.lowerSum % 8} → quẻ hạ {d.lower.symbol} {d.lower.name} ({d.lower.nature}).
          </li>
          <li>
            Tổng tất cả {d.totalSum}, chia 6 dư {d.totalSum % 6} → hào {d.movingLine} động (hào 1 là hào dưới
            cùng).
          </li>
          <li>
            Dư 0 tính là 8 (Khôn) với quẻ, là 6 với hào. Số Tiên thiên: 1 Càn, 2 Đoài, 3 Ly, 4 Chấn, 5 Tốn, 6
            Khảm, 7 Cấn, 8 Khôn.
          </li>
        </ul>
      </details>
    </section>
  );
}

const BALANCE_TEXT = {
  balanced: 'Cân bằng âm dương',
  moreYang: 'Thiên về dương (nhiều số lẻ)',
  moreYin: 'Thiên về âm (nhiều số chẵn)',
};

/** Nút, âm dương, ngũ hành hợp mệnh, mẫu số đẹp. */
export function DigitAnalysisView({
  a,
  nutLabel,
  patternDigits,
  ownerName,
}: {
  a: DigitAnalysis;
  nutLabel: ComponentChildren;
  /** Dãy dùng để tìm mẫu số đẹp ở đuôi. */
  patternDigits: string;
  /** VD "Lộ Bàng Thổ (sinh 1990)". */
  ownerName: string | null;
}) {
  const patterns = findPatterns(patternDigits);
  const fitGood = a.element
    ? a.element.fit === 'tot' || a.element.fit === 'kha'
      ? true
      : a.element.fit === 'kem'
        ? false
        : null
    : null;
  return (
    <section class="card overflow-x-auto p-4">
      <h2 class="mb-2 text-lg font-semibold">Nút, âm dương, ngũ hành</h2>
      <table class="w-full text-sm">
        <tbody class="divide-line divide-y">
          <tr>
            <th scope="row" class="py-2 pr-3 text-left align-top font-semibold">
              Tổng nút
            </th>
            <td class="py-2">
              <span class="text-lg font-semibold">{a.nut.nut} nút</span>
              <span class="hint block">{nutLabel}</span>
              <span class="hint block">
                Tổng {a.nut.sum}, lấy hàng đơn vị{a.nut.nut === 10 ? ' (0 tính là 10 nút)' : ''}. Nhiều người
                ưa 9–10 nút, nhưng đây chỉ là sở thích dân gian.
              </span>
            </td>
          </tr>
          <tr>
            <th scope="row" class="py-2 pr-3 text-left align-top font-semibold">
              Âm dương
            </th>
            <td class="py-2">
              <span class="font-semibold">{BALANCE_TEXT[a.yinYang.balance]}</span>
              <span class="hint block">
                {a.yinYang.odd} số lẻ (dương), {a.yinYang.even} số chẵn (âm). Chênh lệch không quá 1 được xem
                là cân bằng.
              </span>
            </td>
          </tr>
          <tr>
            <th scope="row" class="py-2 pr-3 text-left align-top font-semibold">
              Ngũ hành
            </th>
            <td class="py-2">
              <span>
                Nút {a.nut.nut} thuộc hành <strong>{ELEMENT_NAME[a.nutElement]}</strong> (Hà Đồ: 1-6 Thủy, 2-7
                Hỏa, 3-8 Mộc, 4-9 Kim, 5-0 Thổ).
              </span>
              {a.element && ownerName ? (
                <span class="mt-1 block">
                  So với mệnh {ownerName}:{' '}
                  <GoodBadge good={fitGood}>{ELEMENT_FIT_NAME[a.element.fit]}</GoodBadge>{' '}
                  <span class="hint">{a.element.text}</span>
                </span>
              ) : (
                <span class="hint block">Nhập năm sinh để so với mệnh của bạn.</span>
              )}
            </td>
          </tr>
          <tr>
            <th scope="row" class="py-2 pr-3 text-left align-top font-semibold">
              Mẫu số
            </th>
            <td class="py-2">
              {patterns.length ? (
                <ul class="space-y-1">
                  {patterns.map((p) => (
                    <li key={p.key}>
                      <strong>{p.name}</strong> <span class="font-mono">{p.digits}</span>{' '}
                      <span class="hint">– {p.note}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <span class="hint">
                  Không có mẫu số đặc biệt ở đuôi (tứ quý, tam hoa, sảnh, gánh, lặp, kép, 68, 39, 38…).
                </span>
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
