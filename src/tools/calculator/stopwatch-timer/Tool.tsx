import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { parseNum } from '@/lib/calc-kit/number';
import { useStored } from '@/lib/calc-kit/storage';
import { NumberField, Note, Seg } from '@/lib/calc-kit/ui';
import {
  cdDone,
  cdNew,
  cdPause,
  cdRemaining,
  cdStart,
  formatDuration,
  formatRemaining,
  hmsToMs,
  lapRows,
  MAX_TIMER_MS,
  nextPhase,
  phaseMs,
  POMODORO_DEFAULT,
  sanitizeConfig,
  swElapsed,
  swLap,
  swNew,
  swPause,
  swStart,
  type Countdown,
  type Phase,
  type PomodoroConfig,
} from './logic';
import { scheduleBeep, unlockAudio, type Scheduled } from './sound';

const T = {
  vi: {
    tabs: 'Chế độ',
    sw: 'Bấm giờ',
    timer: 'Hẹn giờ',
    pomo: 'Pomodoro',
    start: 'Bắt đầu',
    pause: 'Tạm dừng',
    resume: 'Tiếp tục',
    reset: 'Đặt lại',
    lap: 'Vòng',
    laps: 'Các vòng',
    lapN: 'Vòng',
    split: 'Thời gian vòng',
    total: 'Tổng',
    copyLaps: 'Sao chép các vòng',
    h: 'Giờ',
    m: 'Phút',
    s: 'Giây',
    presets: 'Chọn nhanh',
    min: '{n} phút',
    done: 'Hết giờ!',
    tooLong: 'Tối đa 99 giờ 59 phút.',
    zero: 'Hãy đặt thời gian lớn hơn 0.',
    work: 'Tập trung',
    short: 'Nghỉ ngắn',
    long: 'Nghỉ dài',
    workMin: 'Tập trung (phút)',
    shortMin: 'Nghỉ ngắn (phút)',
    longMin: 'Nghỉ dài (phút)',
    every: 'Nghỉ dài sau mỗi (phiên)',
    autoNext: 'Tự chuyển sang giai đoạn tiếp theo',
    skip: 'Chuyển giai đoạn',
    count: 'Đã hoàn thành {n} phiên tập trung',
    resetCfg: 'Khôi phục 25/5/15',
    sound: 'Chuông báo khi hết giờ',
    notify: 'Thông báo của trình duyệt khi hết giờ',
    notifyDenied: 'Trình duyệt đang chặn thông báo cho trang này. Bạn có thể bật lại trong phần cài đặt trang web.',
    notifyNA: 'Trình duyệt này không hỗ trợ thông báo.',
    testSound: 'Nghe thử',
    nTitle: 'FastKit — Hết giờ',
    nBodyTimer: 'Bộ hẹn giờ đã kết thúc.',
    nBodyPomo: 'Kết thúc “{p}”. Tiếp theo: “{n}”.',
    running: 'Đang chạy',
    hiddenNote:
      'Đồng hồ tính theo mốc thời gian nên vẫn đúng khi bạn chuyển tab; tiêu đề tab hiển thị thời gian còn lại. Chuông được hẹn trước bằng WebAudio nên vẫn kêu khi tab ẩn — hãy giữ tab mở và không tắt tiếng máy. Nếu máy tính chuyển sang chế độ ngủ, đồng hồ có thể dừng theo.',
  },
  en: {
    tabs: 'Mode',
    sw: 'Stopwatch',
    timer: 'Timer',
    pomo: 'Pomodoro',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    reset: 'Reset',
    lap: 'Lap',
    laps: 'Laps',
    lapN: 'Lap',
    split: 'Lap time',
    total: 'Total',
    copyLaps: 'Copy laps',
    h: 'Hours',
    m: 'Minutes',
    s: 'Seconds',
    presets: 'Presets',
    min: '{n} min',
    done: 'Time’s up!',
    tooLong: 'Maximum 99 h 59 min.',
    zero: 'Please set a time greater than zero.',
    work: 'Focus',
    short: 'Short break',
    long: 'Long break',
    workMin: 'Focus (minutes)',
    shortMin: 'Short break (minutes)',
    longMin: 'Long break (minutes)',
    every: 'Long break after every (sessions)',
    autoNext: 'Start the next phase automatically',
    skip: 'Next phase',
    count: '{n} focus sessions completed',
    resetCfg: 'Reset to 25/5/15',
    sound: 'Alarm sound when time is up',
    notify: 'Browser notification when time is up',
    notifyDenied: 'Notifications are blocked for this site. You can allow them in your browser’s site settings.',
    notifyNA: 'This browser does not support notifications.',
    testSound: 'Test sound',
    nTitle: 'FastKit — Time’s up',
    nBodyTimer: 'Your timer has finished.',
    nBodyPomo: '“{p}” finished. Next: “{n}”.',
    running: 'Running',
    hiddenNote:
      'Time is measured from timestamps, so it stays correct when you switch tabs, and the tab title shows the time left. The alarm is scheduled in advance with WebAudio so it still sounds in a background tab — keep the tab open and your device unmuted. If the computer goes to sleep, the clock may pause.',
  },
} as const;

type Tab = 'sw' | 'timer' | 'pomo';
const PRESETS = [1, 3, 5, 10, 15, 30, 60];

const OPTS = {
  tab: 'sw' as Tab,
  sound: true,
  notify: false,
  h: '0',
  m: '5',
  s: '0',
  autoNext: true,
  cfg: POMODORO_DEFAULT as PomodoroConfig,
};
function sanitize(raw: unknown): typeof OPTS {
  const r = (raw ?? {}) as Partial<typeof OPTS>;
  const str = (x: unknown, d: string) => (typeof x === 'string' ? x : d);
  return {
    tab: r.tab === 'timer' || r.tab === 'pomo' ? r.tab : 'sw',
    sound: r.sound !== false,
    notify: r.notify === true,
    h: str(r.h, OPTS.h),
    m: str(r.m, OPTS.m),
    s: str(r.s, OPTS.s),
    autoNext: r.autoNext !== false,
    cfg: sanitizeConfig((r.cfg ?? {}) as Partial<PomodoroConfig>),
  };
}

interface Pomo {
  phase: Phase;
  done: number;
  cd: Countdown | null;
}

const perfNow = () => performance.now();

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [o, setO] = useStored('stopwatch-timer:opts', OPTS, sanitize);
  const set = <K extends keyof typeof OPTS>(k: K, v: (typeof OPTS)[K]) => setO((p) => ({ ...p, [k]: v }));

  const [now, setNow] = useState(perfNow);
  const [sw, setSw] = useState(swNew);
  const [cd, setCd] = useState<Countdown | null>(null);
  const [timerDone, setTimerDone] = useState(false);
  const [pomo, setPomo] = useState<Pomo>({ phase: 'work', done: 0, cd: null });
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);
  const beepTimer = useRef<Scheduled | null>(null);
  const beepPomo = useRef<Scheduled | null>(null);
  const baseTitle = useRef('');

  const swRunning = sw.startedAt != null;
  const cdRunning = cd?.endAt != null;
  const pomoRunning = pomo.cd?.endAt != null;
  const anyRunning = swRunning || cdRunning || pomoRunning;

  // Nhịp cập nhật hiển thị. Thời gian thật luôn tính từ mốc nên nhịp chậm (tab ẩn) không làm sai số.
  useEffect(() => {
    if (!anyRunning) return;
    const id = window.setInterval(() => setNow(perfNow()), swRunning ? 47 : 200);
    const onVis = () => setNow(perfNow());
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [anyRunning, swRunning]);

  useEffect(() => {
    baseTitle.current = document.title;
    return () => {
      document.title = baseTitle.current;
      beepTimer.current?.cancel();
      beepPomo.current?.cancel();
    };
  }, []);

  const phaseLabel = (p: Phase) => (p === 'work' ? s.work : p === 'short' ? s.short : s.long);

  const notify = (body: string) => {
    if (!o.notify || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    try {
      new Notification(s.nTitle, { body, tag: 'fastkit-timer' });
    } catch {
      /* một số trình duyệt di động chỉ cho thông báo qua service worker */
    }
  };

  // Phát hiện hết giờ.
  useEffect(() => {
    if (cd && cd.endAt != null && cdDone(cd, now)) {
      setCd({ ...cd, endAt: null, left: 0 });
      setTimerDone(true);
      beepTimer.current = null;
      notify(s.nBodyTimer);
    }
    if (pomo.cd && pomo.cd.endAt != null && cdDone(pomo.cd, now)) {
      const done = pomo.phase === 'work' ? pomo.done + 1 : pomo.done;
      const next = nextPhase(pomo.phase, done, o.cfg);
      notify(fmt(s.nBodyPomo, { p: phaseLabel(pomo.phase), n: phaseLabel(next) }));
      beepPomo.current = null;
      let nextCd: Countdown | null = null;
      if (o.autoNext) {
        // Bắt đầu đúng từ mốc hết giờ (không cộng độ trễ của nhịp kiểm tra).
        const endAt = pomo.cd.endAt;
        nextCd = cdStart(cdNew(phaseMs(o.cfg, next)), endAt);
        if (o.sound) beepPomo.current = scheduleBeep(nextCd.endAt! - perfNow());
      }
      setPomo({ phase: next, done, cd: nextCd });
    }
  }, [now]);

  // Tiêu đề tab: thời gian còn lại / đang bấm giờ.
  useEffect(() => {
    if (!baseTitle.current) return;
    let t = '';
    if (cdRunning) t = `${formatRemaining(cdRemaining(cd!, now))} · ${s.timer}`;
    else if (pomoRunning) t = `${formatRemaining(cdRemaining(pomo.cd!, now))} · ${phaseLabel(pomo.phase)}`;
    else if (timerDone) t = `⏰ ${s.done}`;
    else if (swRunning) t = `${formatDuration(swElapsed(sw, now))} · ${s.sw}`;
    document.title = t ? `${t} — ${baseTitle.current}` : baseTitle.current;
  }, [now, cdRunning, pomoRunning, timerDone, swRunning]);

  // ── Bấm giờ ──
  const swElapsedNow = swElapsed(sw, now);

  // ── Hẹn giờ ──
  const num = (x: string) => parseNum(x, locale) ?? 0;
  const duration = hmsToMs(num(o.h), num(o.m), num(o.s));
  const timerErr = duration > MAX_TIMER_MS ? s.tooLong : null;
  const timerLeft = cd ? cdRemaining(cd, now) : duration;
  const timerTotal = cd?.duration ?? duration;

  const startTimer = () => {
    unlockAudio();
    const t = perfNow();
    let c = cd && cd.left > 0 ? cd : null;
    if (!c) {
      if (duration <= 0 || timerErr) return;
      c = cdNew(duration);
    }
    const started = cdStart(c, t);
    setCd(started);
    setTimerDone(false);
    setNow(t);
    beepTimer.current?.cancel();
    beepTimer.current = o.sound ? scheduleBeep(started.endAt! - t) : null;
  };
  const pauseTimer = () => {
    beepTimer.current?.cancel();
    beepTimer.current = null;
    setCd(cd ? cdPause(cd, perfNow()) : null);
  };
  const resetTimer = () => {
    beepTimer.current?.cancel();
    beepTimer.current = null;
    setCd(null);
    setTimerDone(false);
  };
  const preset = (min: number) => {
    resetTimer();
    setO((p) => ({ ...p, h: String(Math.floor(min / 60)), m: String(min % 60), s: '0' }));
  };

  // ── Pomodoro ──
  const pomoLeft = pomo.cd ? cdRemaining(pomo.cd, now) : phaseMs(o.cfg, pomo.phase);
  const pomoTotal = pomo.cd?.duration ?? phaseMs(o.cfg, pomo.phase);
  const startPomo = () => {
    unlockAudio();
    const t = perfNow();
    const c = cdStart(pomo.cd ?? cdNew(phaseMs(o.cfg, pomo.phase)), t);
    setPomo({ ...pomo, cd: c });
    setNow(t);
    beepPomo.current?.cancel();
    beepPomo.current = o.sound ? scheduleBeep(c.endAt! - t) : null;
  };
  const pausePomo = () => {
    beepPomo.current?.cancel();
    beepPomo.current = null;
    setPomo({ ...pomo, cd: pomo.cd ? cdPause(pomo.cd, perfNow()) : null });
  };
  const skipPomo = () => {
    beepPomo.current?.cancel();
    beepPomo.current = null;
    // Bỏ qua không tính là hoàn thành phiên.
    setPomo({ phase: pomo.phase === 'work' ? 'short' : 'work', done: pomo.done, cd: null });
  };
  const resetPomo = () => {
    beepPomo.current?.cancel();
    beepPomo.current = null;
    setPomo({ phase: 'work', done: 0, cd: null });
  };
  const setCfg = (k: keyof PomodoroConfig, text: string) => {
    const v = parseNum(text, locale);
    if (v == null || v <= 0) return;
    setO((p) => ({ ...p, cfg: sanitizeConfig({ ...p.cfg, [k]: v }) }));
  };

  // ── Âm thanh, thông báo ──
  const toggleSound = (on: boolean) => {
    set('sound', on);
    if (!on) {
      beepTimer.current?.cancel();
      beepPomo.current?.cancel();
      beepTimer.current = beepPomo.current = null;
    } else unlockAudio();
  };
  const toggleNotify = async (on: boolean) => {
    setNotifyMsg(null);
    if (!on) return set('notify', false);
    if (typeof Notification === 'undefined') return setNotifyMsg(s.notifyNA);
    let perm = Notification.permission;
    if (perm === 'default') perm = await Notification.requestPermission(); // chỉ hỏi khi người dùng bấm
    if (perm === 'granted') set('notify', true);
    else {
      set('notify', false);
      setNotifyMsg(s.notifyDenied);
    }
  };

  const tab: Tab = o.tab;

  return (
    <div class="space-y-5">
      <Seg
        label={s.tabs}
        value={tab}
        onChange={(t) => set('tab', t)}
        options={[
          { value: 'sw', label: <TabLabel text={s.sw} on={swRunning} title={s.running} /> },
          { value: 'timer', label: <TabLabel text={s.timer} on={cdRunning} title={s.running} /> },
          { value: 'pomo', label: <TabLabel text={s.pomo} on={pomoRunning} title={s.running} /> },
        ]}
      />

      {tab === 'sw' && (
        <section class="card space-y-4 p-4">
          <Display text={formatDuration(swElapsedNow, true)} />
          <div class="flex flex-wrap justify-center gap-2">
            {swRunning ? (
              <>
                <button type="button" class="btn-primary min-w-32" onClick={() => setSw(swPause(sw, perfNow()))}>
                  {s.pause}
                </button>
                <button type="button" class="btn-secondary min-w-24" onClick={() => setSw(swLap(sw, perfNow()))}>
                  <Icon name="plus" />
                  {s.lap}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  class="btn-primary min-w-32"
                  onClick={() => {
                    const t = perfNow();
                    setSw(swStart(sw, t));
                    setNow(t);
                  }}
                >
                  {swElapsedNow > 0 ? s.resume : s.start}
                </button>
                {swElapsedNow > 0 && (
                  <button type="button" class="btn-ghost" onClick={() => setSw(swNew())}>
                    <Icon name="refresh" />
                    {s.reset}
                  </button>
                )}
              </>
            )}
          </div>
          {sw.laps.length > 0 && (
            <div class="overflow-x-auto">
              <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 class="text-base font-semibold">{s.laps}</h2>
                <CopyButton
                  text={lapRows(sw.laps)
                    .reverse()
                    .map((r) => `${r.n}\t${formatDuration(r.split, true)}\t${formatDuration(r.total, true)}`)
                    .join('\n')}
                  locale={locale}
                  class="btn-ghost btn-sm"
                  label={s.copyLaps}
                />
              </div>
              <table class="w-full text-sm">
                <thead>
                  <tr class="text-muted text-left">
                    <th scope="col" class="px-2 py-1">{s.lapN}</th>
                    <th scope="col" class="px-2 py-1 text-right">{s.split}</th>
                    <th scope="col" class="px-2 py-1 text-right">{s.total}</th>
                  </tr>
                </thead>
                <tbody class="divide-line divide-y font-mono">
                  {lapRows(sw.laps).map((r) => (
                    <tr key={r.n}>
                      <td class="px-2 py-1">{r.n}</td>
                      <td class="px-2 py-1 text-right">{formatDuration(r.split, true)}</td>
                      <td class="px-2 py-1 text-right">{formatDuration(r.total, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'timer' && (
        <section class="card space-y-4 p-4">
          <Display text={formatRemaining(timerLeft)} alert={timerDone ? s.done : undefined} />
          <Progress left={timerLeft} total={timerTotal} />
          {!cd && (
            <>
              <div class="grid grid-cols-3 gap-3 sm:max-w-md">
                <NumberField id="sw-h" label={s.h} integer locale={locale} value={o.h} onValue={(x) => set('h', x)} />
                <NumberField id="sw-m" label={s.m} locale={locale} value={o.m} onValue={(x) => set('m', x)} />
                <NumberField id="sw-s" label={s.s} locale={locale} value={o.s} onValue={(x) => set('s', x)} />
              </div>
              <div role="group" aria-label={s.presets} class="flex flex-wrap gap-2">
                {PRESETS.map((m) => (
                  <button key={m} type="button" class="btn-secondary btn-sm" onClick={() => preset(m)}>
                    {fmt(s.min, { n: m })}
                  </button>
                ))}
              </div>
              {timerErr && <p class="text-error text-sm" role="alert">{timerErr}</p>}
            </>
          )}
          <div class="flex flex-wrap justify-center gap-2">
            {cdRunning ? (
              <button type="button" class="btn-primary min-w-32" onClick={pauseTimer}>
                {s.pause}
              </button>
            ) : (
              <button
                type="button"
                class="btn-primary min-w-32"
                onClick={startTimer}
                disabled={!cd?.left && (duration <= 0 || !!timerErr)}
              >
                {cd && cd.left > 0 && cd.left < cd.duration ? s.resume : s.start}
              </button>
            )}
            {(cd || timerDone) && (
              <button type="button" class="btn-ghost" onClick={resetTimer}>
                <Icon name="refresh" />
                {s.reset}
              </button>
            )}
          </div>
          {!cd && duration <= 0 && <p class="hint text-center">{s.zero}</p>}
        </section>
      )}

      {tab === 'pomo' && (
        <section class="card space-y-4 p-4">
          <p class="text-center text-lg font-semibold">{phaseLabel(pomo.phase)}</p>
          <Display text={formatRemaining(pomoLeft)} />
          <Progress left={pomoLeft} total={pomoTotal} />
          <p class="hint text-center">{fmt(s.count, { n: pomo.done })}</p>
          <div class="flex flex-wrap justify-center gap-2">
            {pomoRunning ? (
              <button type="button" class="btn-primary min-w-32" onClick={pausePomo}>
                {s.pause}
              </button>
            ) : (
              <button type="button" class="btn-primary min-w-32" onClick={startPomo}>
                {pomo.cd ? s.resume : s.start}
              </button>
            )}
            <button type="button" class="btn-secondary" onClick={skipPomo}>
              {s.skip}
            </button>
            <button type="button" class="btn-ghost" onClick={resetPomo}>
              <Icon name="refresh" />
              {s.reset}
            </button>
          </div>
          <details>
            <summary class="cursor-pointer text-sm font-semibold">{`${o.cfg.work}/${o.cfg.short}/${o.cfg.long} · ${o.cfg.every}`}</summary>
            <div class="mt-3 grid gap-3 sm:grid-cols-4">
              <CfgField id="pm-w" label={s.workMin} value={o.cfg.work} locale={locale} onValue={(x) => setCfg('work', x)} />
              <CfgField id="pm-s" label={s.shortMin} value={o.cfg.short} locale={locale} onValue={(x) => setCfg('short', x)} />
              <CfgField id="pm-l" label={s.longMin} value={o.cfg.long} locale={locale} onValue={(x) => setCfg('long', x)} />
              <CfgField id="pm-e" label={s.every} value={o.cfg.every} locale={locale} onValue={(x) => setCfg('every', x)} />
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-x-4">
              <label class="check">
                <input type="checkbox" checked={o.autoNext} onChange={(e) => set('autoNext', e.currentTarget.checked)} />
                {s.autoNext}
              </label>
              <button type="button" class="btn-ghost btn-sm" onClick={() => set('cfg', POMODORO_DEFAULT)}>
                {s.resetCfg}
              </button>
            </div>
          </details>
        </section>
      )}

      <fieldset class="flex flex-wrap items-center gap-x-5">
        <label class="check">
          <input type="checkbox" checked={o.sound} onChange={(e) => toggleSound(e.currentTarget.checked)} />
          {s.sound}
        </label>
        <button
          type="button"
          class="btn-ghost btn-sm"
          onClick={() => {
            unlockAudio();
            scheduleBeep(0);
          }}
        >
          {s.testSound}
        </button>
        <label class="check">
          <input type="checkbox" checked={o.notify} onChange={(e) => void toggleNotify(e.currentTarget.checked)} />
          {s.notify}
        </label>
      </fieldset>
      {notifyMsg && <p class="hint">{notifyMsg}</p>}

      <Note>{s.hiddenNote}</Note>
    </div>
  );
}

function TabLabel({ text, on, title }: { text: string; on: boolean; title: string }) {
  return (
    <span class="inline-flex items-center gap-1.5">
      {text}
      {on && (
        <span class="bg-success inline-block h-2 w-2 rounded-full" role="img" aria-label={title} title={title} />
      )}
    </span>
  );
}

function Display({ text, alert }: { text: string; alert?: string }) {
  return (
    <div class="text-center">
      <p class="font-mono text-5xl font-bold tabular-nums sm:text-7xl" role="timer" aria-live="off">
        {text}
      </p>
      {alert && (
        <p class="text-primary mt-2 text-xl font-bold" role="alert">
          {alert}
        </p>
      )}
    </div>
  );
}

function Progress({ left, total }: { left: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.max(0, ((total - left) / total) * 100)) : 0;
  return (
    <div class="bg-surface-2 h-2 w-full overflow-hidden rounded-full" aria-hidden="true">
      <span class="bg-primary block h-full rounded-full" style={{ width: `${pct}%` }} />
    </div>
  );
}

function CfgField({
  id,
  label,
  value,
  locale,
  onValue,
}: {
  id: string;
  label: string;
  value: number;
  locale: 'vi' | 'en';
  onValue: (text: string) => void;
}) {
  const [text, setText] = useState(String(value).replace('.', locale === 'vi' ? ',' : '.'));
  useEffect(() => {
    if (parseNum(text, locale) !== value) setText(String(value).replace('.', locale === 'vi' ? ',' : '.'));
  }, [value]);
  return (
    <NumberField
      id={id}
      label={label}
      locale={locale}
      value={text}
      formatOnBlur={false}
      onValue={(x) => {
        setText(x);
        onValue(x);
      }}
    />
  );
}
