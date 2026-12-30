/**
 * Công cụ quản trị dòng lệnh (chạy trên server qua wrapper /usr/local/sbin/fastkit-api-cli):
 *   fastkit-api-cli create-admin <email> [tên]   tạo tài khoản quản trị (hỏi mật khẩu, không hiện ký tự)
 *   fastkit-api-cli make-admin <email>           cấp quyền quản trị cho tài khoản đã có
 *   fastkit-api-cli revoke-admin <email>         thu hồi quyền quản trị
 *   fastkit-api-cli set-password <email>         đặt lại mật khẩu (hỏi mật khẩu)
 *   fastkit-api-cli disable <email> | enable <email>
 *   fastkit-api-cli list-admins
 *   fastkit-api-cli backup <file.db>             sao lưu CSDL nhất quán (VACUUM INTO) — update-api.sh gọi trước mỗi lần cập nhật
 */
import { openDb, now, type DB } from './db.ts';
import { audit } from './http.ts';
import { hashPassword } from './lib/crypto.ts';
import { destroyUserSessions, type UserRow } from './lib/session.ts';
import { checkPassword, cleanName, normalizeEmail } from './lib/validate.ts';
import { CONSENT_VERSION } from './pages.ts';

const die = (m: string): never => {
  console.error(`[LỖI] ${m}`);
  process.exit(1);
};

function readSecret(prompt: string): Promise<string> {
  const stdin = process.stdin;
  if (!stdin.isTTY) {
    // Không phải terminal (VD: printf '%s' "$PW" | fastkit-api-cli ...): đọc dòng đầu.
    return new Promise((res) => {
      let buf = '';
      stdin.setEncoding('utf8');
      stdin.on('data', (d) => (buf += String(d)));
      stdin.on('end', () => res(buf.split(/\r?\n/)[0] ?? ''));
    });
  }
  process.stderr.write(prompt);
  return new Promise((res) => {
    let buf = '';
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (d: string) => {
      for (const ch of d) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          process.stderr.write('\n');
          return res(buf);
        }
        if (ch === '\u0003') process.exit(130);
        if (ch === '\u007f' || ch === '\b') buf = buf.slice(0, -1);
        else buf += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function askPassword(email: string): Promise<string> {
  const pw = await readSecret('Mật khẩu mới: ');
  const err = checkPassword(pw, email);
  if (err) die(`Mật khẩu không hợp lệ (${err}). Tối thiểu 8 ký tự, không quá phổ biến.`);
  if (process.stdin.isTTY) {
    const again = await readSecret('Nhập lại: ');
    if (again !== pw) die('Hai lần nhập không khớp.');
  }
  return pw;
}

const getUser = (db: DB, emailArg: string | undefined): UserRow => {
  const email = normalizeEmail(emailArg) ?? die('Thiếu hoặc sai email.');
  return (db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined) ?? die(`Không có tài khoản ${email}.`);
};

const activeAdmins = (db: DB) =>
  (db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active'").get() as { n: number }).n;

async function main() {
  const [cmd, arg, ...rest] = process.argv.slice(2);
  const db = openDb(process.env.DB_PATH || '/var/lib/fastkit-api/fastkit.db');
  switch (cmd) {
    case 'create-admin': {
      const email = normalizeEmail(arg) ?? die('Thiếu hoặc sai email.');
      if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) die('Email đã có tài khoản — dùng make-admin.');
      const pw = await askPassword(email);
      const t = now();
      const id = db
        .prepare(
          `INSERT INTO users (email, email_verified, password_hash, name, role, consent_version, consent_at, created_at, signup_method)
           VALUES (?, 1, ?, ?, 'admin', ?, ?, ?, 'cli')`,
        )
        .run(email, await hashPassword(pw), cleanName(rest.join(' ')), CONSENT_VERSION, t, t).lastInsertRowid;
      audit(db, null, 'cli.create_admin', `#${id}`);
      console.log(`Đã tạo tài khoản quản trị #${id} (${email}).`);
      break;
    }
    case 'make-admin':
    case 'revoke-admin': {
      const u = getUser(db, arg);
      if (cmd === 'revoke-admin' && u.role === 'admin' && u.status === 'active' && activeAdmins(db) <= 1) die('Đây là quản trị viên cuối cùng.');
      db.prepare('UPDATE users SET role = ? WHERE id = ?').run(cmd === 'make-admin' ? 'admin' : 'user', u.id);
      audit(db, null, `cli.${cmd.replace('-', '_')}`, `#${u.id}`);
      console.log(`Xong: ${u.email} → ${cmd === 'make-admin' ? 'admin' : 'user'}.`);
      break;
    }
    case 'set-password': {
      const u = getUser(db, arg);
      const pw = await askPassword(u.email);
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(pw), u.id);
      destroyUserSessions(db, u.id);
      audit(db, null, 'cli.set_password', `#${u.id}`);
      console.log(`Đã đặt mật khẩu mới cho ${u.email} và đăng xuất mọi thiết bị.`);
      break;
    }
    case 'disable':
    case 'enable': {
      const u = getUser(db, arg);
      if (cmd === 'disable' && u.role === 'admin' && u.status === 'active' && activeAdmins(db) <= 1) die('Đây là quản trị viên cuối cùng.');
      db.prepare('UPDATE users SET status = ? WHERE id = ?').run(cmd === 'disable' ? 'disabled' : 'active', u.id);
      if (cmd === 'disable') destroyUserSessions(db, u.id);
      audit(db, null, `cli.${cmd}`, `#${u.id}`);
      console.log(`Xong: ${u.email} → ${cmd === 'disable' ? 'đã khoá' : 'hoạt động'}.`);
      break;
    }
    case 'list-admins': {
      const rows = db.prepare("SELECT id, email, status, last_login_at FROM users WHERE role = 'admin' ORDER BY id").all() as {
        id: number;
        email: string;
        status: string;
        last_login_at: number | null;
      }[];
      if (!rows.length) console.log('(chưa có quản trị viên)');
      for (const r of rows) {
        console.log(`#${r.id}\t${r.email}\t${r.status}\t${r.last_login_at ? new Date(r.last_login_at).toISOString() : '-'}`);
      }
      break;
    }
    case 'backup': {
      if (!arg || !arg.endsWith('.db')) die('Cần đường dẫn file .db đích.');
      db.prepare('VACUUM INTO ?').run(String(arg));
      console.log(`Đã sao lưu CSDL vào ${arg}.`);
      break;
    }
    default:
      console.error('Lệnh: backup <file.db> | create-admin <email> [tên] | make-admin <email> | revoke-admin <email> | set-password <email> | disable <email> | enable <email> | list-admins');
      process.exit(cmd ? 1 : 0);
  }
  db.close();
}

void main();
