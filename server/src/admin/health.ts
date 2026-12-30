/**
 * Kiểm tra sức khoẻ hệ thống cho trang quản trị. Chỉ đọc (không thay đổi gì), mỗi kiểm tra có giới hạn thời gian.
 * Mức: ok (xanh) · warn (vàng) · crit (đỏ) · off (không áp dụng / tắt).
 */
import { readFileSync, readdirSync, readlinkSync, statSync, statfsSync } from 'node:fs';
import { cpus, freemem, loadavg, totalmem, uptime } from 'node:os';
import { basename, dirname } from 'node:path';
import { connect } from 'node:tls';
import type { Config } from '../config.ts';
import { ago, bytes, num } from './layout.ts';

export type Level = 'ok' | 'warn' | 'crit' | 'off';
export interface Check {
  key: string;
  label: string;
  level: Level;
  value: string;
  hint: string;
  /** Câu cảnh báo khi level là warn/crit. */
  alert?: string;
}

const DAY = 86_400_000;
const RANK: Record<Level, number> = { off: 0, ok: 1, warn: 2, crit: 3 };
export const worst = (checks: Check[]): Level =>
  checks.reduce<Level>((a, c) => (RANK[c.level] > RANK[a] ? c.level : a), 'ok');

const safe = <T>(fn: () => T, d: T): T => {
  try {
    return fn();
  } catch {
    return d;
  }
};

/** RAM đang dùng thật (MemAvailable tính cả cache có thể giải phóng; os.freemem() thì không). */
export function memory() {
  const total = totalmem();
  const avail = safe(() => {
    const m = /MemAvailable:\s+(\d+) kB/.exec(readFileSync('/proc/meminfo', 'utf8'));
    return m ? Number(m[1]) * 1024 : null;
  }, null);
  const used = total - (avail ?? freemem());
  return { total, used, pct: Math.round((used / total) * 100) };
}

export function disk(path = '/') {
  return safe(() => {
    const s = statfsSync(path);
    const total = s.blocks * s.bsize;
    const free = s.bavail * s.bsize;
    return { total, free, pct: Math.round(((total - free) / total) * 100) };
  }, null);
}

export function backups(dbPath: string) {
  const dir = `${dirname(dbPath)}/backups`;
  return safe(
    () =>
      readdirSync(dir)
        .filter((f) => f.endsWith('.db'))
        .map((f) => {
          const st = statSync(`${dir}/${f}`);
          return { f, size: st.size, mtime: st.mtimeMs };
        })
        .sort((a, b) => b.mtime - a.mtime),
    [] as { f: string; size: number; mtime: number }[],
  );
}

export const webRelease = (webRoot: string) => safe(() => basename(readlinkSync(webRoot)), null);

let tlsCache: { at: number; host: string; days: number | null } | null = null;
/** Số ngày còn lại của chứng chỉ HTTPS mà khách nhìn thấy (đã qua CDN/WAF nếu có). Lưu tạm 6 giờ. */
async function certDaysLeft(host: string): Promise<number | null> {
  if (tlsCache && tlsCache.host === host && Date.now() - tlsCache.at < 6 * 3600_000) return tlsCache.days;
  const days = await new Promise<number | null>((resolve) => {
    const done = (v: number | null) => {
      s.destroy();
      resolve(v);
    };
    const s = connect({ host, port: 443, servername: host, timeout: 3000 }, () => {
      const c = s.getPeerCertificate();
      done(c?.valid_to ? Math.floor((Date.parse(c.valid_to) - Date.now()) / DAY) : null);
    });
    s.on('error', () => done(null));
    s.on('timeout', () => done(null));
  });
  tlsCache = { at: Date.now(), host, days };
  return days;
}

async function nginxOk(): Promise<string> {
  try {
    const r = await fetch('http://127.0.0.1/healthz', { signal: AbortSignal.timeout(2000) });
    return r.ok ? 'OK' : `HTTP ${r.status}`;
  } catch {
    return 'không phản hồi';
  }
}

export async function healthChecks(
  cfg: Config,
  opts: { startedAt: number; errors24h: number },
): Promise<Check[]> {
  const checks: Check[] = [];
  const lvl = (v: number, warn: number, crit: number): Level =>
    v >= crit ? 'crit' : v >= warn ? 'warn' : 'ok';

  checks.push({
    key: 'api',
    label: 'API',
    level: 'ok',
    value: 'Đang chạy',
    hint: `khởi động ${ago(opts.startedAt)}`,
  });

  const ng = await nginxOk();
  checks.push({
    key: 'nginx',
    label: 'Máy chủ web (nginx)',
    level: ng === 'OK' ? 'ok' : 'crit',
    value: ng === 'OK' ? 'Hoạt động' : ng,
    hint: '/healthz',
    alert: 'nginx không trả lời /healthz — site có thể đang không truy cập được.',
  });

  const rel = webRelease(cfg.webRoot);
  const hasIndex = safe(() => statSync(`${cfg.webRoot}/index.html`).isFile(), false);
  checks.push({
    key: 'web',
    label: 'Bản website',
    level: hasIndex ? 'ok' : 'crit',
    value: hasIndex ? 'Sẵn sàng' : 'Thiếu index.html',
    hint: rel ?? cfg.webRoot,
    alert: 'Thư mục website không có index.html — kiểm tra lần deploy gần nhất.',
  });

  const tlsHost = cfg.publicBaseUrl.startsWith('https://') ? new URL(cfg.publicBaseUrl).hostname : null;
  if (tlsHost) {
    const d = await certDaysLeft(tlsHost);
    checks.push({
      key: 'tls',
      label: 'Chứng chỉ HTTPS',
      level: d === null ? 'warn' : d < 7 ? 'crit' : d < 21 ? 'warn' : 'ok',
      value: d === null ? 'Không kiểm tra được' : `còn ${num(d)} ngày`,
      hint: tlsHost,
      alert:
        d === null
          ? 'Không kết nối HTTPS tới site để kiểm tra chứng chỉ.'
          : `Chứng chỉ HTTPS của ${tlsHost} sắp hết hạn (còn ${d} ngày).`,
    });
  }

  const cores = cpus().length || 1;
  const load = loadavg()[0] ?? 0;
  checks.push({
    key: 'cpu',
    label: 'Tải CPU',
    level: lvl(load / cores, 0.9, 1.5),
    value: load.toFixed(2),
    hint: `${cores} vCPU · 1 phút`,
    alert: `CPU đang quá tải (tải ${load.toFixed(2)} trên ${cores} vCPU).`,
  });

  const mem = memory();
  checks.push({
    key: 'ram',
    label: 'RAM',
    level: lvl(mem.pct, 85, 95),
    value: `${mem.pct}%`,
    hint: `${bytes(mem.used)} / ${bytes(mem.total)}`,
    alert: `RAM máy chủ đã dùng ${mem.pct}%.`,
  });

  const dk = disk('/');
  if (dk)
    checks.push({
      key: 'disk',
      label: 'Ổ đĩa',
      level: lvl(dk.pct, 80, 90),
      value: `${dk.pct}%`,
      hint: `còn trống ${bytes(dk.free)}`,
      alert: `Ổ đĩa đã dùng ${dk.pct}%, chỉ còn ${bytes(dk.free)}.`,
    });

  const bk = backups(cfg.dbPath)[0];
  const bkDays = bk ? Math.floor((Date.now() - bk.mtime) / DAY) : null;
  checks.push({
    key: 'backup',
    label: 'Sao lưu CSDL',
    level: bkDays === null || bkDays > 30 ? 'warn' : 'ok',
    value: bk ? ago(bk.mtime) : 'Chưa có',
    hint: bk ? bytes(bk.size) : 'tạo khi cập nhật API',
    alert: bk ? `Bản sao lưu CSDL gần nhất đã ${bkDays} ngày.` : 'Chưa có bản sao lưu CSDL nào.',
  });

  checks.push({
    key: 'smtp',
    label: 'Gửi email',
    level: cfg.smtp ? 'ok' : 'warn',
    value: cfg.smtp ? 'Bật' : 'Tắt',
    hint: cfg.smtp ? cfg.smtpLabel : 'thư chỉ lưu ở Hộp thư',
    alert: 'SMTP chưa bật: email xác nhận / đặt lại mật khẩu không được gửi đi.',
  });

  checks.push({
    key: 'errors',
    label: 'Lỗi trình duyệt',
    level: lvl(opts.errors24h, 20, 100),
    value: `${num(opts.errors24h)} / 24h`,
    hint: opts.errors24h ? 'xem mục Lỗi' : 'không có lỗi',
    alert: `${num(opts.errors24h)} lỗi JavaScript trong 24 giờ qua.`,
  });

  checks.push({
    key: 'uptime',
    label: 'Máy chủ chạy',
    level: 'ok',
    value: `${num(Math.floor(uptime() / 86400))} ngày`,
    hint: `${Math.floor((uptime() % 86400) / 3600)} giờ`,
  });

  return checks;
}
