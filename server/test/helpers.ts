import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { openDb } from '../src/db.ts';
import type { Mailer } from '../src/lib/mail.ts';

export const BASE = 'http://staging.test';
export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';

export function setup(env: Record<string, string> = {}, fetchImpl: typeof fetch = globalThis.fetch) {
  const db = openDb(':memory:');
  const cfg = loadConfig({ PUBLIC_BASE_URL: BASE, ...env });
  const mails: { to: string; subject: string; body: string }[] = [];
  const mailer: Mailer = {
    async send(to, subject, body) {
      mails.push({ to, subject, body });
    },
  };
  const logs: string[] = [];
  const { app } = createApp({ db, cfg, mailer, fetch: fetchImpl, log: (m) => logs.push(m) });

  let ipCounter = 0;
  async function call(
    method: string,
    path: string,
    opts: { body?: unknown; cookie?: string; headers?: Record<string, string>; ip?: string } = {},
  ) {
    const headers: Record<string, string> = {
      origin: cfg.publicBaseUrl,
      'user-agent': UA,
      'x-real-ip': opts.ip ?? `10.0.0.${(ipCounter++ % 250) + 1}`,
      ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(opts.cookie ? { cookie: opts.cookie } : {}),
      ...opts.headers,
    };
    const res = await app.request(path, {
      method,
      headers,
      body: opts.body === undefined ? undefined : typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body),
    });
    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      /* không phải JSON */
    }
    return { res, status: res.status, json, setCookie: res.headers.get('set-cookie') ?? '' };
  }

  /** Lấy "fk_sid=..." từ Set-Cookie. */
  const sid = (setCookie: string) => /fk_sid=[^;]+/.exec(setCookie)?.[0] ?? '';

  async function register(email = 'an@example.com', password = 'mat-khau-dai-123') {
    const r = await call('POST', '/api/auth/register', { body: { email, password, name: 'An', consent: true } });
    return { ...r, cookie: sid(r.setCookie) };
  }

  /** Lấy token từ link trong email gần nhất. */
  const lastToken = () => /#token=([A-Za-z0-9_-]+)/.exec(mails.at(-1)?.body ?? '')?.[1] ?? '';

  return { db, cfg, app, call, sid, register, mails, logs, lastToken };
}
