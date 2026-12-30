/** Điểm chạy dịch vụ fastkit-api (systemd). Cấu hình qua biến môi trường — xem deploy/api/api.env.example. */
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { openDb } from './db.ts';
import { createMailer } from './lib/mail.ts';
import { cleanup } from './maintenance.ts';

const log = (m: string) => console.error(m);
const cfg = loadConfig();
const db = openDb(cfg.dbPath);
const mailer = createMailer(db, cfg, log);
const { app, sweepLimiters } = createApp({ db, cfg, mailer, fetch: globalThis.fetch, log });

const runCleanup = () => {
  try {
    const r = cleanup(db, cfg);
    sweepLimiters();
    const n = Object.values(r).map(Number).reduce((a, b) => a + b, 0);
    if (n) log(`[cleanup] ${JSON.stringify(r)}`);
  } catch (e) {
    log(`[cleanup] lỗi: ${String(e)}`);
  }
};
runCleanup();
const timer = setInterval(runCleanup, 3600 * 1000);
timer.unref();

const server = serve({ fetch: app.fetch, hostname: cfg.host, port: cfg.port }, (info) => {
  log(
    `[fastkit-api] nghe ${info.address}:${info.port} · Google: ${cfg.google ? 'bật' : 'tắt'} · SMTP: ${cfg.smtp ? `bật (${cfg.smtpLabel})` : cfg.smtpProblem ? `TẮT — ${cfg.smtpProblem}` : 'tắt (chỉ ghi hộp thư chờ)'}`,
  );
});

const shutdown = (sig: string) => {
  log(`[fastkit-api] nhận ${sig}, dừng…`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
