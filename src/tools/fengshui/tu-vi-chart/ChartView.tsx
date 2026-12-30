/** Hiển thị lá số: lưới 4×4 truyền thống (từ md trở lên và khi in) + danh sách thẻ 12 cung (màn hẹp). */
import type { ComponentChildren } from 'preact';
import type { ChartPalace, ChartStar, TuViChart } from '@/lib/fengshui/tuvi';

const pad = (n: number) => String(n).padStart(2, '0');

/** Vị trí ô theo địa chi (Tý = 0): Tỵ Ngọ Mùi Thân hàng trên, Dần Sửu Tý Hợi hàng dưới. */
const CELL_POS: readonly string[] = [
  'col-start-3 row-start-4', // Tý
  'col-start-2 row-start-4', // Sửu
  'col-start-1 row-start-4', // Dần
  'col-start-1 row-start-3', // Mão
  'col-start-1 row-start-2', // Thìn
  'col-start-1 row-start-1', // Tỵ
  'col-start-2 row-start-1', // Ngọ
  'col-start-3 row-start-1', // Mùi
  'col-start-4 row-start-1', // Thân
  'col-start-4 row-start-2', // Dậu
  'col-start-4 row-start-3', // Tuất
  'col-start-4 row-start-4', // Hợi
];

export const BRIGHTNESS_ABBR: Record<string, string> = {
  Miếu: 'M',
  Vượng: 'V',
  Đắc: 'Đ',
  Lợi: 'L',
  Bình: 'B',
  Bất: 'Bt',
  Hãm: 'H',
};

const HOA_CLASS: Record<string, string> = {
  Lộc: 'border-success/50 text-success',
  Quyền: 'border-primary/50 text-primary',
  Khoa: 'border-accent-ink/50 text-accent-ink',
  Kỵ: 'border-error/50 text-error',
};

function HoaBadge({ hoa }: { hoa: string }) {
  return (
    <span
      class={`ml-1 inline-block rounded border px-1 text-[10px] leading-4 font-semibold ${HOA_CLASS[hoa] ?? 'border-line-strong'}`}
      title={`Hóa ${hoa}`}
    >
      {hoa}
    </span>
  );
}

function starClass(s: ChartStar): string {
  if (s.tone === 'major') return s.weak ? 'text-muted font-semibold' : 'text-ink font-bold';
  if (s.tone === 'bad' || s.weak) return 'text-muted';
  if (s.tone === 'good') return 'text-ink';
  return 'text-muted';
}

function StarLabel({ s, full }: { s: ChartStar; full?: boolean }) {
  return (
    <span class={starClass(s)}>
      {s.name}
      {s.brightness && (
        <span class="font-normal" title={s.brightness}>
          {' '}
          ({full ? s.brightness : (BRIGHTNESS_ABBR[s.brightness] ?? s.brightness)})
        </span>
      )}
      {s.mutagen && <HoaBadge hoa={s.mutagen} />}
    </span>
  );
}

function Marks({ p, chart }: { p: ChartPalace; chart: TuViChart }) {
  const marks: string[] = [];
  if (p.isDecadalNow) marks.push('Đại vận');
  if (p.isAgeNow) marks.push('Tiểu hạn');
  if (p.isYearlyNow) marks.push(`Lưu niên ${chart.view.year}`);
  if (!marks.length) return null;
  return (
    <span class="flex flex-wrap gap-1">
      {marks.map((m) => (
        <span key={m} class="bg-primary-soft text-primary rounded px-1 text-[10px] leading-4 font-semibold">
          {m}
        </span>
      ))}
    </span>
  );
}

function palaceTitle(p: ChartPalace) {
  return (
    <>
      {p.name.toUpperCase()}
      {p.isBody && <span class="text-accent-ink"> · THÂN</span>}
    </>
  );
}

function GridCell({ p, chart }: { p: ChartPalace; chart: TuViChart }) {
  const highlight = p.isSoul ? 'border-primary border-2' : 'border-line';
  const bg = p.isDecadalNow ? 'bg-primary-soft/40' : 'bg-surface';
  return (
    <section
      class={`${CELL_POS[p.branchIndex]} ${highlight} ${bg} flex min-h-52 min-w-0 flex-col gap-1 border p-1.5 text-xs leading-snug print:min-h-0 print:break-inside-avoid`}
      aria-label={`Cung ${p.name}${p.isBody ? ' (Thân cư)' : ''}, ${p.stem} ${p.branch}`}
    >
      <div class="text-muted flex items-baseline justify-between gap-1 text-[11px]">
        <span>
          {p.stem} {p.branch}
        </span>
        <span title="Đại vận (tuổi)">
          {p.decadal[0]}–{p.decadal[1]}
        </span>
      </div>
      <h3 class="text-center text-[13px] font-bold tracking-wide">{palaceTitle(p)}</h3>
      <ul class="text-center text-[13px]">
        {p.major.length ? (
          p.major.map((s) => (
            <li key={s.name}>
              <StarLabel s={s} />
            </li>
          ))
        ) : (
          <li class="text-muted italic">Vô chính diệu</li>
        )}
      </ul>
      {p.minor.length > 0 && (
        <ul class="flex flex-wrap gap-x-2">
          {p.minor.map((s) => (
            <li key={s.name}>
              <StarLabel s={s} />
            </li>
          ))}
        </ul>
      )}
      {p.small.length > 0 && (
        <ul class="text-muted flex flex-wrap gap-x-2 text-[10.5px]">
          {p.small.map((s, i) => (
            <li key={`${s.name}${i}`}>{s.name}</li>
          ))}
        </ul>
      )}
      <div class="border-line text-muted mt-auto flex flex-wrap items-end justify-between gap-1 border-t pt-1 text-[10.5px]">
        <span>
          <span class="text-ink font-semibold" title="Vòng Tràng sinh">
            {p.changsheng}
          </span>
          <span title="Vòng Bác sĩ"> · {p.boshi}</span>
          <span title="Vòng Thái Tuế"> · {p.suiqian}</span>
        </span>
        <Marks p={p} chart={chart} />
      </div>
    </section>
  );
}

function InfoLine({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <div class="flex flex-wrap gap-x-1.5">
      <dt class="text-muted">{label}:</dt>
      <dd class="font-semibold">{children}</dd>
    </div>
  );
}

export function ChartInfo({ chart, name }: { chart: TuViChart; name: string }) {
  const { solar, lunar, chartLunar } = chart;
  return (
    <dl class="space-y-0.5 text-sm">
      {name && (
        <div class="mb-1 text-center text-base font-bold break-words">
          <dt class="sr-only">Họ tên</dt>
          <dd>{name}</dd>
        </div>
      )}
      <InfoLine label="Dương lịch">
        {pad(solar.day)}/{pad(solar.month)}/{solar.year}
      </InfoLine>
      <InfoLine label="Âm lịch">
        {lunar.day}/{lunar.month}
        {lunar.leap ? ' (nhuận)' : ''} năm {chart.canChi.year}
        {chart.lateRat &&
          ` — an sao theo ngày ${chartLunar.day}/${chartLunar.month}${chartLunar.leap ? ' (nhuận)' : ''}`}
      </InfoLine>
      <InfoLine label="Giờ sinh">
        {chart.hour.label} ({chart.hour.range})
      </InfoLine>
      <InfoLine label="Can chi">
        năm {chart.canChi.year}, tháng {chart.canChi.month}, ngày {chart.canChi.day}, giờ {chart.canChi.hour}
      </InfoLine>
      <InfoLine label="Âm dương">{chart.yinYangGender}</InfoLine>
      <InfoLine label="Bản mệnh">{chart.napAm.name}</InfoLine>
      <InfoLine label="Cục">
        {chart.cuc.name} <span class="font-normal">({chart.cucRelation})</span>
      </InfoLine>
      <InfoLine label="Mệnh chủ">{chart.menhChu}</InfoLine>
      <InfoLine label="Thân chủ">{chart.thanChu}</InfoLine>
      <InfoLine label="Thân cư">{chart.bodyPalaceName}</InfoLine>
      <InfoLine label="Năm xem">
        {chart.view.year} ({chart.view.canChi}){chart.view.age >= 1 ? `, ${chart.view.age} tuổi mụ` : ''}
      </InfoLine>
      <InfoLine label={`Tứ hóa năm ${chart.view.canChi}`}>
        {chart.view.tuHoa.map((x) => `${x.star} ${x.hoa}`).join(', ')}
      </InfoLine>
    </dl>
  );
}

/** Lưới 4×4: hiện từ md trở lên và luôn hiện khi in. */
export function ChartGrid({ chart, name }: { chart: TuViChart; name: string }) {
  return (
    <div class="hidden grid-cols-4 grid-rows-[repeat(4,auto)] md:grid print:grid print:text-[10px]">
      {chart.palaces.map((p) => (
        <GridCell key={p.branchIndex} p={p} chart={chart} />
      ))}
      <div class="border-line bg-surface-2 col-span-2 col-start-2 row-span-2 row-start-2 flex flex-col justify-center border p-3 print:bg-transparent">
        <p class="text-muted mb-2 text-center text-xs font-semibold tracking-widest uppercase">Lá số tử vi</p>
        <ChartInfo chart={chart} name={name} />
      </div>
    </div>
  );
}

/** Danh sách thẻ 12 cung cho màn hẹp: bắt đầu từ cung Mệnh theo thứ tự cung (Mệnh, Huynh Đệ, Phu Thê…). */
export function ChartCards({ chart }: { chart: TuViChart }) {
  const order = Array.from({ length: 12 }, (_, k) => chart.palaces[(chart.soulBranch - k + 12) % 12]!);
  return (
    <ol class="space-y-3 md:hidden print:hidden">
      {order.map((p) => (
        <li
          key={p.branchIndex}
          class={`card p-3 text-sm ${p.isSoul ? 'border-primary border-2' : ''} ${p.isDecadalNow ? 'bg-primary-soft/40' : ''}`}
        >
          <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 class="font-bold tracking-wide">{palaceTitle(p)}</h3>
            <span class="text-muted text-xs">
              {p.stem} {p.branch} · Đại vận {p.decadal[0]}–{p.decadal[1]} tuổi
            </span>
          </div>
          <Marks p={p} chart={chart} />
          <p class="mt-1.5">
            <span class="text-muted">Chính tinh: </span>
            {p.major.length ? (
              p.major.map((s, i) => (
                <span key={s.name}>
                  {i > 0 && ', '}
                  <StarLabel s={s} full />
                </span>
              ))
            ) : (
              <span class="text-muted italic">Vô chính diệu</span>
            )}
          </p>
          {p.minor.length > 0 && (
            <p class="mt-1">
              <span class="text-muted">Phụ tinh: </span>
              {p.minor.map((s, i) => (
                <span key={s.name}>
                  {i > 0 && ', '}
                  <StarLabel s={s} full />
                </span>
              ))}
            </p>
          )}
          {p.small.length > 0 && (
            <p class="text-muted mt-1 text-xs">Sao nhỏ: {p.small.map((s) => s.name).join(', ')}</p>
          )}
          <p class="text-muted mt-1 text-xs">
            Tràng sinh: <span class="text-ink font-semibold">{p.changsheng}</span> · Bác sĩ: {p.boshi} · Thái
            Tuế: {p.suiqian}
          </p>
        </li>
      ))}
    </ol>
  );
}
