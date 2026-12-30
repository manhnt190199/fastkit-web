/**
 * Gửi email: MỌI thư đều ghi vào bảng email_outbox (xem được trong trang quản trị).
 * Có SMTP (SMTP_HOST… hoặc SMTP_URL) → gửi thật qua nodemailer; chưa có → trạng thái "logged" (staging: admin lấy link trong trang quản trị).
 * Không chèn HTML do người dùng nhập — thư chỉ là văn bản thuần.
 */
import { createTransport, type Transporter } from 'nodemailer';
import type { Config } from '../config.ts';
import type { DB } from '../db.ts';
import { now } from '../db.ts';

export interface MailResult {
  /** logged = chưa có SMTP, chỉ lưu hộp thư chờ; sent = đã gửi; failed = SMTP báo lỗi. */
  status: 'logged' | 'sent' | 'failed';
  error?: string;
}

export interface Mailer {
  send(to: string, subject: string, body: string): Promise<MailResult | void>;
}

export function createMailer(db: DB, cfg: Config, log: (m: string) => void = console.error): Mailer {
  let transport: Transporter | null = null;
  if (cfg.smtp) {
    transport = createTransport(
      typeof cfg.smtp === 'string' ? cfg.smtp : { ...cfg.smtp, connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000 },
    );
  }
  const ins = db.prepare('INSERT INTO email_outbox (ts, to_addr, subject, body, status) VALUES (?, ?, ?, ?, ?)');
  const upd = db.prepare('UPDATE email_outbox SET status = ?, error = ? WHERE id = ?');

  return {
    async send(to, subject, body): Promise<MailResult> {
      const { lastInsertRowid } = ins.run(now(), to, subject, body, transport ? 'queued' : 'logged');
      if (!transport) return { status: 'logged' };
      try {
        await transport.sendMail({ from: cfg.mailFrom, ...(cfg.mailReplyTo ? { replyTo: cfg.mailReplyTo } : {}), to, subject, text: body });
        upd.run('sent', '', lastInsertRowid);
        return { status: 'sent' };
      } catch (e) {
        const msg = e instanceof Error ? e.message.slice(0, 300) : 'unknown';
        upd.run('failed', msg, lastInsertRowid);
        log(`[mail] gửi tới ${to} lỗi: ${msg}`);
        return { status: 'failed', error: msg };
      }
    },
  };
}

type L = 'vi' | 'en';

export const mailText = {
  verify: (l: L, name: string, link: string) =>
    l === 'en'
      ? {
          subject: 'Confirm your FastKit email',
          body: `Hi ${name || 'there'},\n\nPlease confirm your email address for FastKit by opening this link (valid for 24 hours):\n\n${link}\n\nIf you did not create a FastKit account, you can ignore this email.\n\n— FastKit`,
        }
      : {
          subject: 'Xác nhận email FastKit của bạn',
          body: `Chào ${name || 'bạn'},\n\nVui lòng xác nhận địa chỉ email cho tài khoản FastKit bằng cách mở liên kết sau (hiệu lực 24 giờ):\n\n${link}\n\nNếu bạn không tạo tài khoản FastKit, hãy bỏ qua email này.\n\n— FastKit`,
        },
  reset: (l: L, name: string, link: string) =>
    l === 'en'
      ? {
          subject: 'Reset your FastKit password',
          body: `Hi ${name || 'there'},\n\nSomeone (hopefully you) asked to reset your FastKit password. Open this link to choose a new one (valid for 1 hour):\n\n${link}\n\nIf you did not request this, ignore this email — your password stays the same.\n\n— FastKit`,
        }
      : {
          subject: 'Đặt lại mật khẩu FastKit',
          body: `Chào ${name || 'bạn'},\n\nCó yêu cầu đặt lại mật khẩu cho tài khoản FastKit của bạn. Mở liên kết sau để chọn mật khẩu mới (hiệu lực 1 giờ):\n\n${link}\n\nNếu không phải bạn yêu cầu, hãy bỏ qua email này — mật khẩu vẫn giữ nguyên.\n\n— FastKit`,
        },
  test: (when: string) => ({
    subject: 'FastKit — thư thử cấu hình SMTP',
    body: `Thư này được gửi từ trang quản trị FastKit lúc ${when} để kiểm tra cấu hình gửi email.\n\nNhận được thư này nghĩa là email xác nhận tài khoản và đặt lại mật khẩu sẽ tới được người dùng.\n\n— FastKit`,
  }),
};
