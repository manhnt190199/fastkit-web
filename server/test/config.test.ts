import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.ts';
import { createMailer } from '../src/lib/mail.ts';
import { openDb } from '../src/db.ts';

const BASE = { PUBLIC_BASE_URL: 'https://fastkit.test' };

describe('cấu hình SMTP', () => {
  it('không khai báo → tắt, không lỗi', () => {
    const c = loadConfig(BASE);
    expect(c.smtp).toBeNull();
    expect(c.smtpProblem).toBe('');
  });

  it('SMTP_HOST/PORT/USER/PASS → 587 bắt buộc STARTTLS; mật khẩu giữ nguyên ký tự đặc biệt; MAIL_FROM mặc định theo USER', () => {
    const c = loadConfig({ ...BASE, SMTP_HOST: 'smtp.mail.test', SMTP_PORT: '587', SMTP_USER: 'support@fastkit.test', SMTP_PASS: 'p@ss:w/rd#1', MAIL_REPLY_TO: 'support@fastkit.test' });
    expect(c.smtp).toEqual({ host: 'smtp.mail.test', port: 587, secure: false, requireTLS: true, auth: { user: 'support@fastkit.test', pass: 'p@ss:w/rd#1' } });
    expect(c.smtpLabel).toBe('smtp.mail.test:587 · support@fastkit.test');
    expect(c.mailFrom).toBe('FastKit <support@fastkit.test>');
    expect(c.mailReplyTo).toBe('support@fastkit.test');
  });

  it('cổng 465 → TLS ngay; thiếu mật khẩu → tắt và báo rõ', () => {
    expect(loadConfig({ ...BASE, SMTP_HOST: 'smtp.mail.test', SMTP_PORT: '465', SMTP_USER: 'a@fastkit.test', SMTP_PASS: 'x' }).smtp).toMatchObject({ secure: true, requireTLS: false });
    const c = loadConfig({ ...BASE, SMTP_HOST: 'smtp.mail.test', SMTP_USER: 'a@fastkit.test' });
    expect(c.smtp).toBeNull();
    expect(c.smtpProblem).toBe('thiếu SMTP_PASS');
  });

  it('giá trị sai → dừng khởi động', () => {
    expect(() => loadConfig({ ...BASE, SMTP_HOST: 'smtp.mail.test:587' })).toThrow(/SMTP_HOST/);
    expect(() => loadConfig({ ...BASE, SMTP_URL: 'http://x' })).toThrow(/SMTP_URL/);
  });

  it('chưa có SMTP → thư chỉ lưu hộp thư chờ, trả về "logged"', async () => {
    const db = openDb(':memory:');
    const m = createMailer(db, loadConfig(BASE));
    expect(await m.send('a@fastkit.test', 'S', 'B')).toEqual({ status: 'logged' });
    expect(db.prepare('SELECT to_addr, status FROM email_outbox').all()).toEqual([{ to_addr: 'a@fastkit.test', status: 'logged' }]);
  });
});
