/**
 * Bảng theo dõi kiểu Grafana cho trang quản trị: chọn khoảng thời gian, gộp theo bước (5 phút … 1 ngày),
 * biểu đồ chuỗi thời gian SVG có đường dò + chú thích khi rê chuột — chỉ SVG + CSS, không JavaScript.
 * Mọi mốc thời gian tính theo giờ Việt Nam (UTC+7).
 */
import { escapeHtml, html, raw, type SafeHtml } from './html.ts';
import { delta } from './chart.ts';

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;
const TZ = 7 * HOUR;

export const STEPS = { '5m': 5 * MIN, '15m': 15 * MIN, '30m': 30 * MIN, '1h': HOUR, '3h': 3 * HOUR, '6h': 6 * HOUR, '1d': DAY } as const;
export type StepKey = keyof typeof STEPS;
export const STEP_KEYS = Object.keys(STEPS) as StepKey[];
export const STEP_LABEL: Record<StepKey, string> = {
  '5m': '5 phút',
  '15m': '15 phút',
  '30m': '30 phút',
  '1h': '1 giờ',
  '3h': '3 giờ',
  '6h': '6 giờ',
  '1d': '1 ngày',
};
export const isStepKey = (v: unknown): v is StepKey => typeof v === 'string' && Object.hasOwn(STEPS, v);

/** Khoảng nhanh (giống "Quick ranges" của Grafana). */
export const PRESETS = [
  ['1h', '1 giờ qua'],
  ['6h', '6 giờ qua'],
  ['24h', '24 giờ qua'],
  ['today', 'Hôm nay'],
  ['yesterday', 'Hôm qua'],
  ['7d', '7 ngày qua'],
  ['30d', '30 ngày qua'],
  ['90d', '90 ngày qua'],
] as const;
export type PresetKey = (typeof PRESETS)[number][0];
const PRESET_LABEL = new Map<string, string>(PRESETS);

export interface TimeRange {
  /** Khoá khoảng nhanh, hoặc 'custom'. */
  key: PresetKey | 'custom';
  label: string;
  /** Đầu trục (ms). */
  from: number;
  /** Cuối trục (ms) — có thể sau "bây giờ" (phần tương lai để trống, VD "Hôm nay"). */
  to: number;
  /** Độ dài kỳ trước dùng để so sánh. */
  shift: number;
  /** Tham số khoảng không hợp lệ → đã về mặc định. */
  invalid?: boolean;
}

// ───────── Ngày giờ (giờ Việt Nam) ─────────

const p2 = (n: number) => String(n).padStart(2, '0');
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const vnParts = (ts: number) => {
  const d = new Date(ts + TZ);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), wd: d.getUTCDay() };
};
/** 00:00 giờ Việt Nam của ngày chứa `ts`. */
export const vnMidnight = (ts: number) => Math.floor((ts + TZ) / DAY) * DAY - TZ;
/** "T2 14/12" */
export const fmtDay = (ts: number) => {
  const p = vnParts(ts);
  return `${WD[p.wd]} ${p2(p.d)}/${p2(p.mo)}`;
};
/** "14/12/2026" */
export const fmtDate = (ts: number) => {
  const p = vnParts(ts);
  return `${p2(p.d)}/${p2(p.mo)}/${p.y}`;
};
/** "09:05" */
export const fmtHm = (ts: number) => {
  const p = vnParts(ts);
  return `${p2(p.h)}:${p2(p.mi)}`;
};
/** "14/12/2026 09:05" (ô nhập "Từ / Đến"). */
export const fmtFull = (ts: number) => `${fmtDate(ts)} ${fmtHm(ts)}`;
/** "2026-12-14T09:05" (tham số URL). */
export const isoVn = (ts: number) => {
  const p = vnParts(ts);
  return `${p.y}-${p2(p.mo)}-${p2(p.d)}T${p2(p.h)}:${p2(p.mi)}`;
};

/**
 * Đọc mốc thời gian giờ Việt Nam: "2026-12-14", "2026-12-14T09:30", "14/12/2026", "14/12/2026 09:30".
 * Chỉ có ngày + `endOfDay` → hết ngày đó (00:00 hôm sau).
 */
export function parseTime(s: string | undefined | null, endOfDay = false): number | null {
  const t = (s ?? '').trim();
  if (!t || t.length > 40) return null;
  let y: number, mo: number, d: number, h: string | undefined, mi: string | undefined;
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?$/.exec(t);
  if (m) {
    [y, mo, d, h, mi] = [+m[1]!, +m[2]!, +m[3]!, m[4], m[5]];
  } else {
    m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ T,]+(\d{1,2})[:h](\d{2}))?$/.exec(t);
    if (!m) return null;
    [d, mo, y, h, mi] = [+m[1]!, +m[2]!, +m[3]!, m[4], m[5]];
  }
  const hh = h === undefined ? 0 : +h;
  const mm = mi === undefined ? 0 : +mi;
  if (y < 2000 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31 || hh > 23 || mm > 59) return null;
  const ts = Date.UTC(y, mo - 1, d, hh, mm) - TZ;
  const back = vnParts(ts);
  if (back.d !== d || back.mo !== mo) return null; // 31/02…
  return h === undefined && endOfDay ? ts + DAY : ts;
}

function customRange(from: number, to: number): TimeRange {
  const dayAligned = vnMidnight(from) === from && vnMidnight(to) === to;
  let label: string;
  if (dayAligned && to - from === DAY) label = `${fmtDay(from)}/${vnParts(from).y}`;
  else if (dayAligned) label = `${fmtDate(from)} – ${fmtDate(to - DAY)}`;
  else if (vnMidnight(from) === vnMidnight(to - 1)) label = `${fmtDate(from)} ${fmtHm(from)} – ${fmtHm(to)}`;
  else label = `${fmtFull(from)} – ${fmtFull(to)}`;
  return { key: 'custom', label, from, to, shift: to - from };
}

/** Khoảng theo tham số URL: r (khoảng nhanh) | from + to | d (một ngày, link cũ). Mặc định: Hôm nay. */
export function resolveRange(q: { r?: string; from?: string; to?: string; d?: string }, now: number, maxDays = 400): TimeRange {
  const today = vnMidnight(now);
  const oldest = today - maxDays * DAY;
  let invalid = false;
  if (q.d) {
    const f = parseTime(q.d);
    if (f !== null && vnMidnight(f) === f && f <= now && f >= oldest) return customRange(f, f + DAY);
    invalid = true;
  } else if (q.from || q.to) {
    const f = parseTime(q.from);
    const t = parseTime(q.to, true);
    if (f !== null && t !== null && t - f >= 5 * MIN && f < now && f >= oldest && t <= today + 2 * DAY) return customRange(f, t);
    invalid = true;
  }
  const key = q.r && PRESET_LABEL.has(q.r) ? (q.r as PresetKey) : 'today';
  if (q.r && !PRESET_LABEL.has(q.r)) invalid = true;
  const label = PRESET_LABEL.get(key)!;
  const rel = /^(\d+)h$/.exec(key);
  const days = /^(\d+)d$/.exec(key);
  let r: TimeRange;
  if (rel) {
    const span = +rel[1]! * HOUR;
    r = { key, label, from: now - span, to: now, shift: span };
  } else if (days) {
    const n = +days[1]!;
    r = { key, label, from: today - (n - 1) * DAY, to: today + DAY, shift: n * DAY };
  } else if (key === 'yesterday') {
    r = { key, label, from: today - DAY, to: today, shift: DAY };
  } else {
    r = { key, label, from: today, to: today + DAY, shift: DAY };
  }
  return invalid ? { ...r, invalid } : r;
}

/** Bước gộp: theo yêu cầu nếu hợp lý (≤ 1500 điểm), không thì tự chọn (≤ 200 điểm; trên 10 ngày → theo ngày). */
export function pickStep(span: number, want?: string): StepKey {
  if (isStepKey(want) && STEPS[want] <= span && span / STEPS[want] <= 1500) return want;
  if (span > 10 * DAY) return '1d';
  return STEP_KEYS.find((k) => span / STEPS[k] <= 200) ?? '1d';
}

/** Các bucket (đầu bucket căn theo giờ Việt Nam) phủ [from, to). */
export function bucketsOf(from: number, to: number, step: number) {
  const start = Math.floor((from + TZ) / step) * step - TZ;
  return { start, n: Math.max(1, Math.ceil((to - start) / step)) };
}

// ───────── Biểu đồ ─────────

export type Tone = 'g' | 'b' | 'y' | 'r' | 'p' | 'o' | 'm';
export interface Series {
  name: string;
  tone: Tone;
  /** null = chưa tới (tương lai) → không vẽ. */
  values: (number | null)[];
  kind?: 'line' | 'area' | 'bar';
  dashed?: boolean;
  /** Giá trị hiện ở chú thích dưới biểu đồ (VD tổng). */
  total?: string;
}

const nf = new Intl.NumberFormat('vi-VN');

/** Trần trục Y "đẹp" + bước lưới (số nguyên). */
export function niceAxis(max: number): { top: number; tick: number } {
  const raw = Math.max(1, max) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const tick = Math.max(1, [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow);
  return { top: Math.max(tick, Math.ceil(Math.max(1, max) / tick) * tick), tick };
}

const TICKS = [5 * MIN, 10 * MIN, 15 * MIN, 30 * MIN, HOUR, 2 * HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY, 2 * DAY, 7 * DAY, 14 * DAY, 30 * DAY];
const f1 = (n: number) => n.toFixed(1);

/**
 * Biểu đồ chuỗi thời gian. Mỗi bucket có vùng rê chuột: đường dò dọc + điểm + hộp chú thích (CSS :hover).
 * `zoom(start, end)` → link phóng to khi bấm (chỉ với bucket ≥ 1 giờ).
 */
export function timeChart(o: {
  start: number;
  step: number;
  n: number;
  now: number;
  series: Series[];
  height?: number;
  zoom?: (start: number, end: number) => string;
  label?: string;
}): SafeHtml {
  const W = 1000;
  const H = o.height ?? 240;
  const P = { l: 48, r: 12, t: 24, b: 26 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  const end = o.start + o.n * o.step;
  const X = (ts: number) => P.l + ((ts - o.start) / (end - o.start)) * iw;
  const bw = iw / o.n;
  let max = 0;
  for (const s of o.series) for (const v of s.values) if (v !== null && v > max) max = v;
  const { top, tick } = niceAxis(max);
  const Y = (v: number) => P.t + ih - (v / top) * ih;
  const parts: string[] = [];

  // Phần chưa tới
  if (o.now > o.start && o.now < end) {
    parts.push(`<rect class="fut" x="${f1(X(o.now))}" y="${P.t}" width="${f1(X(end) - X(o.now))}" height="${ih}"/>`);
  }
  // Lưới ngang + nhãn trục Y
  for (let v = 0; v <= top; v += tick) {
    const yy = f1(Y(v));
    parts.push(`<line class="gy" x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}"/>`);
    parts.push(`<text x="${P.l - 8}" y="${f1(+yy + 4)}" text-anchor="end">${nf.format(v)}</text>`);
  }
  // Ranh giới ngày (khi gộp dưới 1 ngày): vạch đứt + nhãn "T2 14/12"
  if (o.step < DAY) {
    const mids: number[] = [];
    for (let m = vnMidnight(o.start) + DAY; m < end; m += DAY) mids.push(m);
    const firstX = mids.length ? X(mids[0]!) : Infinity;
    if (firstX - P.l > 70) parts.push(`<text class="dl" x="${P.l + 4}" y="${P.t - 9}">${fmtDay(o.start)}</text>`);
    for (const m of mids) {
      const x = f1(X(m));
      parts.push(`<line class="dsep" x1="${x}" x2="${x}" y1="${P.t - 4}" y2="${P.t + ih}"/>`);
      if (end - m > (end - o.start) * 0.04) parts.push(`<text class="dl" x="${f1(+x + 4)}" y="${P.t - 9}">${fmtDay(m)}</text>`);
    }
  }
  // Nhãn trục X
  const span = end - o.start;
  const tStep = TICKS.find((t) => span / t <= 9) ?? 30 * DAY;
  const firstTick = tStep >= DAY ? vnMidnight(o.start) + (vnMidnight(o.start) < o.start ? DAY : 0) : Math.ceil((o.start + TZ) / tStep) * tStep - TZ;
  for (let t = firstTick; t <= end; t += tStep) {
    const x = X(t);
    if (x < P.l + 14 || x > W - P.r - 14) continue;
    const isMid = vnMidnight(t) === t;
    const lbl = isMid ? fmtDay(t).slice(3) : fmtHm(t);
    parts.push(`<line class="gx" x1="${f1(x)}" x2="${f1(x)}" y1="${P.t + ih}" y2="${P.t + ih + 4}"/>`);
    parts.push(`<text class="xl${isMid ? ' d' : ''}" x="${f1(x)}" y="${H - 7}" text-anchor="middle">${lbl}</text>`);
  }
  // Chuỗi số liệu: cột → vùng → đường (đứt trước)
  const cxOf = (i: number) => P.l + i * bw + bw / 2;
  const order = [...o.series].sort((a, b) => rank(a) - rank(b));
  for (const s of order) {
    const cls = `t-${s.tone}`;
    if (s.kind === 'bar') {
      const w = Math.max(1, bw * (o.n > 60 ? 0.8 : 0.66));
      s.values.forEach((v, i) => {
        if (v === null || v <= 0) return;
        parts.push(`<rect class="br ${cls}" x="${f1(cxOf(i) - w / 2)}" y="${f1(Y(v))}" width="${f1(w)}" height="${f1(P.t + ih - Y(v))}" rx="1.5"/>`);
      });
      continue;
    }
    for (const seg of segments(s.values)) {
      const pts = seg.map((i) => `${f1(cxOf(i))},${f1(Y(s.values[i]!))}`);
      if (seg.length === 1) {
        parts.push(`<circle class="pt ${cls}" cx="${f1(cxOf(seg[0]!))}" cy="${f1(Y(s.values[seg[0]!]!))}" r="2.5"/>`);
        continue;
      }
      if (s.kind === 'area') {
        const base = f1(P.t + ih);
        parts.push(`<path class="ar ${cls}" d="M${f1(cxOf(seg[0]!))},${base} L${pts.join(' L')} L${f1(cxOf(seg[seg.length - 1]!))},${base} Z"/>`);
      }
      parts.push(`<path class="ln ${cls}${s.dashed ? ' dash' : ''}" d="M${pts.join(' L')}"/>`);
    }
  }
  // Vùng rê chuột / bấm để phóng to
  for (let i = 0; i < o.n; i++) {
    const vals = o.series.map((s) => s.values[i] ?? null);
    if (vals.every((v) => v === null)) continue;
    const bs = o.start + i * o.step;
    const cx = cxOf(i);
    const title = o.step >= DAY ? `${fmtDay(bs)}/${vnParts(bs).y}` : `${fmtDay(bs)} · ${fmtHm(bs)}–${fmtHm(bs + o.step)}`;
    const rows = o.series.map((s, j) => ({ s, v: vals[j] })).filter((r) => r.v !== null);
    const longest = Math.max(title.length, ...rows.map((r) => r.s.name.length + nf.format(r.v!).length + 3));
    const tw = Math.min(280, Math.max(150, longest * 6.8 + 30));
    const th = 26 + rows.length * 18;
    const tx = cx + 14 + tw > W - 4 ? cx - 14 - tw : cx + 14;
    const ty = P.t + 2;
    const dots = rows
      .filter((r) => r.s.kind !== 'bar')
      .map((r) => `<circle class="dt t-${r.s.tone}" cx="${f1(cx)}" cy="${f1(Y(r.v!))}" r="4"/>`)
      .join('');
    const tip = [
      `<g class="tip"><rect class="tb" x="${f1(tx)}" y="${ty}" width="${f1(tw)}" height="${th}" rx="6"/>`,
      `<text class="th" x="${f1(tx + 10)}" y="${ty + 17}">${escapeHtml(title)}</text>`,
      ...rows.map((r, j) => {
        const yy = ty + 26 + j * 18;
        return `<rect class="sw t-${r.s.tone}${r.s.dashed ? ' dash' : ''}" x="${f1(tx + 10)}" y="${yy + 3}" width="10" height="${r.s.kind === 'bar' ? 10 : 3}" rx="1.5"/><text x="${f1(tx + 26)}" y="${yy + 11}">${escapeHtml(r.s.name)}</text><text class="tv" x="${f1(tx + tw - 10)}" y="${yy + 11}" text-anchor="end">${nf.format(r.v!)}</text>`;
      }),
      '</g>',
    ].join('');
    const g = `<rect class="hit" x="${f1(P.l + i * bw)}" y="${P.t}" width="${f1(bw)}" height="${ih}"/><line class="cx" x1="${f1(cx)}" x2="${f1(cx)}" y1="${P.t}" y2="${P.t + ih}"/>${dots}${tip}`;
    // Link chỉ ghép đường dẫn nội bộ do code tạo (escape cho chắc).
    parts.push(o.zoom && o.step >= HOUR ? `<a class="hv" href="${escapeHtml(o.zoom(bs, bs + o.step))}">${g}</a>` : `<g class="hv">${g}</g>`);
  }
  const legend = o.series.map(
    (s) => html`<span><i class="t-${s.tone}${s.kind === 'bar' ? ' bar' : ''}${s.dashed ? ' dash' : ''}"></i>${s.name}${s.total !== undefined ? html`<b>${s.total}</b>` : ''}</span>`,
  );
  return html`<div class="tsc"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label ?? 'Biểu đồ theo thời gian'}">${raw(parts.join(''))}</svg></div>
    <div class="lgd">${legend}</div>`;
}

const rank = (s: Series) => (s.kind === 'bar' ? 0 : s.dashed ? 1 : s.kind === 'area' ? 2 : 3);

/** Các đoạn liên tiếp không null (chỉ số). */
function segments(values: (number | null)[]): number[][] {
  const out: number[][] = [];
  let cur: number[] = [];
  values.forEach((v, i) => {
    if (v === null) {
      if (cur.length) out.push(cur);
      cur = [];
    } else cur.push(i);
  });
  if (cur.length) out.push(cur);
  return out;
}

/** Ô số liệu kiểu "Stat" của Grafana: số lớn, so với kỳ trước, biểu đồ nhỏ phía dưới. */
export function statPanel(o: {
  label: string;
  value: number;
  prev: number | null;
  prevLabel: string;
  spark: (number | null)[];
  tone: Tone;
  lowerIsBetter?: boolean;
}): SafeHtml {
  const vals = o.spark.map((v) => v ?? 0);
  const lastReal = o.spark.reduce<number>((acc, v, i) => (v === null ? acc : i), -1);
  const used = vals.slice(0, lastReal + 1);
  let spark = '';
  if (used.length >= 2) {
    const W = 120;
    const H = 34;
    const mx = Math.max(1, ...used);
    const step = W / (vals.length - 1 || 1);
    const pts = used.map((v, i) => `${f1(i * step)},${f1(H - 2 - (v / mx) * (H - 6))}`);
    spark = `<svg class="sp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="M0,${H} L${pts.join(' L')} L${f1((used.length - 1) * step)},${H} Z"/><path class="l" d="M${pts.join(' L')}"/></svg>`;
  }
  return html`<section class="stat t-${o.tone}"><div class="sl">${o.label}</div><div class="sv">${nf.format(o.value)}</div>
    <div class="ss">${o.prev === null ? '' : html`${delta(o.value, o.prev, o.lowerIsBetter)}<span>${o.prevLabel}</span>`}</div>${raw(spark)}</section>`;
}
