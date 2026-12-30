/**
 * Logic thuần cho đồng hồ bấm giờ / hẹn giờ / Pomodoro. Thời gian luôn tính từ mốc (performance.now()),
 * KHÔNG cộng dồn theo nhịp setInterval → không bị trôi khi tab bị trình duyệt làm chậm.
 */

// ───────────── Định dạng ─────────────

const p2 = (n: number) => String(n).padStart(2, '0');

/** 3723450 → "01:02:03.45" (withCs) / "1:02:03"; dưới 1 giờ: "02:03.45" / "02:03". */
export function formatDuration(ms: number, withCs = false): string {
  const t = Math.max(0, Math.floor(ms));
  const cs = Math.floor((t % 1000) / 10);
  const totalS = Math.floor(t / 1000);
  const h = Math.floor(totalS / 3600);
  const m = Math.floor((totalS % 3600) / 60);
  const s = totalS % 60;
  const base = h > 0 ? `${p2(h)}:${p2(m)}:${p2(s)}` : `${p2(m)}:${p2(s)}`;
  return withCs ? `${base}.${p2(cs)}` : base;
}

/** Hiển thị thời gian còn lại của bộ đếm ngược: làm tròn LÊN giây (còn 0,2 s vẫn hiện 00:01). */
export const formatRemaining = (ms: number) => formatDuration(Math.ceil(Math.max(0, ms) / 1000) * 1000);

/** Giờ, phút, giây → ms (bỏ qua số âm / không hợp lệ). */
export function hmsToMs(h: number, m: number, s: number): number {
  const v = (x: number) => (Number.isFinite(x) && x > 0 ? x : 0);
  return Math.round((v(h) * 3600 + v(m) * 60 + v(s)) * 1000);
}

export const MAX_TIMER_MS = 100 * 3600 * 1000 - 1000;

// ───────────── Bấm giờ ─────────────

export interface Stopwatch {
  /** Mốc bắt đầu chạy (performance.now) — null khi đang dừng. */
  startedAt: number | null;
  /** Thời gian đã tích luỹ trước lần chạy hiện tại. */
  acc: number;
  /** Tổng thời gian tại mỗi lần bấm vòng. */
  laps: number[];
}

export const swNew = (): Stopwatch => ({ startedAt: null, acc: 0, laps: [] });
export const swElapsed = (w: Stopwatch, now: number) => w.acc + (w.startedAt == null ? 0 : now - w.startedAt);
export const swStart = (w: Stopwatch, now: number): Stopwatch => (w.startedAt == null ? { ...w, startedAt: now } : w);
export const swPause = (w: Stopwatch, now: number): Stopwatch =>
  w.startedAt == null ? w : { ...w, acc: swElapsed(w, now), startedAt: null };
export const swLap = (w: Stopwatch, now: number): Stopwatch => ({ ...w, laps: [...w.laps, swElapsed(w, now)] });

export interface LapRow {
  n: number;
  split: number;
  total: number;
}

/** Các vòng (mới nhất trước): thời gian của vòng và tổng tại thời điểm bấm. */
export function lapRows(laps: number[]): LapRow[] {
  return laps.map((total, i) => ({ n: i + 1, split: total - (i ? laps[i - 1]! : 0), total })).reverse();
}

// ───────────── Đếm ngược ─────────────

export interface Countdown {
  duration: number;
  /** Mốc kết thúc (performance.now) khi đang chạy. */
  endAt: number | null;
  /** Thời gian còn lại khi tạm dừng. */
  left: number;
}

export const cdNew = (duration: number): Countdown => ({ duration, endAt: null, left: duration });
export const cdRemaining = (c: Countdown, now: number) => (c.endAt == null ? c.left : Math.max(0, c.endAt - now));
export const cdStart = (c: Countdown, now: number): Countdown =>
  c.endAt != null || c.left <= 0 ? c : { ...c, endAt: now + c.left };
export const cdPause = (c: Countdown, now: number): Countdown =>
  c.endAt == null ? c : { ...c, left: cdRemaining(c, now), endAt: null };
export const cdDone = (c: Countdown, now: number) => c.duration > 0 && cdRemaining(c, now) <= 0;

// ───────────── Pomodoro ─────────────

export type Phase = 'work' | 'short' | 'long';

export interface PomodoroConfig {
  work: number;
  short: number;
  long: number;
  /** Nghỉ dài sau mỗi N phiên làm việc. */
  every: number;
}

export const POMODORO_DEFAULT: PomodoroConfig = { work: 25, short: 5, long: 15, every: 4 };

/** Phút của một giai đoạn → ms. */
export const phaseMs = (cfg: PomodoroConfig, phase: Phase) => Math.round(cfg[phase] * 60_000);

/** Giai đoạn kế tiếp sau khi kết thúc `phase`; `doneWork` = số phiên làm việc đã hoàn thành (tính cả phiên vừa xong). */
export function nextPhase(phase: Phase, doneWork: number, cfg: PomodoroConfig): Phase {
  if (phase !== 'work') return 'work';
  return cfg.every > 0 && doneWork > 0 && doneWork % cfg.every === 0 ? 'long' : 'short';
}

export function sanitizeConfig(raw: Partial<PomodoroConfig>): PomodoroConfig {
  const n = (x: unknown, d: number, max: number) => {
    const v = Number(x);
    return Number.isFinite(v) && v > 0 ? Math.min(max, Math.round(v * 100) / 100) : d;
  };
  return {
    work: n(raw.work, POMODORO_DEFAULT.work, 180),
    short: n(raw.short, POMODORO_DEFAULT.short, 60),
    long: n(raw.long, POMODORO_DEFAULT.long, 120),
    every: Math.round(n(raw.every, POMODORO_DEFAULT.every, 12)),
  };
}
