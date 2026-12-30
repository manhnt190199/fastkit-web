/**
 * Chuông báo bằng WebAudio (không cần file âm thanh). AudioContext chỉ được tạo/khởi động trong thao tác của
 * người dùng (bấm Bắt đầu). Tiếng chuông được LÊN LỊCH trước theo đồng hồ âm thanh nên vẫn kêu đúng giờ khi tab
 * bị ẩn và trình duyệt làm chậm setInterval.
 */

type Ctx = AudioContext;
let ctx: Ctx | null = null;

function getCtx(): Ctx | null {
  if (ctx) return ctx;
  const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) return null;
  try {
    ctx = new C();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Gọi trong sự kiện click để trình duyệt cho phép phát âm thanh. */
export function unlockAudio(): void {
  const c = getCtx();
  if (c && c.state === 'suspended') void c.resume().catch(() => undefined);
}

export interface Scheduled {
  cancel: () => void;
}

/** Lên lịch 3 tiếng bíp sau `delayMs` (0 = ngay). */
export function scheduleBeep(delayMs: number, volume = 0.3): Scheduled {
  const c = getCtx();
  if (!c) return { cancel: () => undefined };
  const t0 = c.currentTime + Math.max(0, delayMs) / 1000;
  const nodes: OscillatorNode[] = [];
  for (let i = 0; i < 3; i++) {
    const start = t0 + i * 0.4;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
    osc.connect(gain).connect(c.destination);
    osc.start(start);
    osc.stop(start + 0.3);
    nodes.push(osc);
  }
  return {
    cancel: () =>
      nodes.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          /* đã dừng */
        }
      }),
  };
}
