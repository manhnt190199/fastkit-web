import { useEffect, useState } from 'preact/hooks';
import { fmt, t } from '@/i18n';
import { ACCOUNT_PATHS, ADMIN_PATH } from '@/config/account-paths';
import { homePath, type Locale } from '@/tools/registry';
import { Icon } from '@/ui/Icon';
import { api, type ApiUser } from '@/lib/account/api';
import { clearHint, setHint } from '@/lib/account/hint';
import { pull, SYNC_EVENT } from '@/lib/account/sync';
import { getFavorites, getRecent } from '@/lib/storage';
import { Alert, Card, Field, PasswordField, Submit, errText, useConfirmPassword, useMe, type Dict, type FormEvent } from './common';

interface SessionRow {
  current: boolean;
  createdAt: number;
  lastSeenAt: number;
  device: string;
}

type Msg = { kind: 'ok' | 'error'; text: string } | null;
const Note = ({ msg }: { msg: Msg }) => (msg ? <Alert kind={msg.kind}>{msg.text}</Alert> : null);

export function AccountView({ locale }: { locale: Locale }) {
  const a = t(locale).account;
  const [me, setMe] = useMe();
  const user = me.user;
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutMsg, setLogoutMsg] = useState<Msg>(null);
  /** Chỉ xoá trạng thái trên máy khi máy chủ đã huỷ phiên (hoặc phiên vốn đã hết — 401). */
  const logout = async () => {
    setLoggingOut(true);
    setLogoutMsg(null);
    const r = await api('POST', '/api/auth/logout');
    if (r.ok || r.status === 401) {
      clearHint();
      location.assign(homePath(locale));
      return;
    }
    setLoggingOut(false);
    setLogoutMsg({ kind: 'error', text: errText(a, r.error) });
  };

  useEffect(() => {
    if (me.loading) return;
    if (!user) {
      clearHint();
      if (me.error !== 'API_UNAVAILABLE' && me.error !== 'NETWORK') {
        location.replace(`${ACCOUNT_PATHS.login[locale]}?return=${encodeURIComponent(ACCOUNT_PATHS.account[locale])}`);
      }
      return;
    }
    setHint(user);
  }, [me.loading, user]);

  if (me.loading || (!user && !me.error)) return <p class="text-muted">{a.loading}</p>;
  if (!user) return <Alert kind="error">{errText(a, me.error)}</Alert>;
  const update = (u: ApiUser) => {
    setMe({ ...me, user: u });
    setHint(u);
  };

  return (
    <div class="mx-auto max-w-2xl space-y-6">
      <Profile a={a} locale={locale} user={user} onUpdate={update} />
      <Sync a={a} />
      <Security a={a} user={user} />
      <Sessions a={a} locale={locale} />
      <DataSection a={a} locale={locale} user={user} />
      <div class="flex flex-wrap gap-3">
        {user.role === 'admin' && (
          <a href={ADMIN_PATH} class="btn-secondary">
            <Icon name="shield" />
            {a.admin}
          </a>
        )}
        <button type="button" class="btn-secondary" onClick={() => void logout()} disabled={loggingOut} aria-busy={loggingOut}>
          <Icon name="logout" />
          {a.logout}
        </button>
      </div>
      <Note msg={logoutMsg} />
    </div>
  );
}

const dateFmt = (locale: Locale, ts: number, withTime = false) =>
  new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'long' }).format(
    new Date(ts),
  );

function Profile({ a, locale, user, onUpdate }: { a: Dict; locale: Locale; user: ApiUser; onUpdate: (u: ApiUser) => void }) {
  const [name, setName] = useState(user.name);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [resend, setResend] = useState<Msg>(null);
  const [resending, setResending] = useState(false);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await api<{ user: ApiUser }>('PATCH', '/api/me', { name, locale });
    setBusy(false);
    if (r.ok) {
      onUpdate(r.data.user);
      setMsg({ kind: 'ok', text: a.saved });
    } else setMsg({ kind: 'error', text: errText(a, r.error) });
  };
  return (
    <Card title={a.profile}>
      <div class="flex items-center gap-4">
        <span class="bg-primary text-on-primary flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl font-bold" aria-hidden="true">
          {([...(user.name || user.email).trim()][0] ?? '?').toUpperCase()}
        </span>
        <div class="min-w-0">
          <p class="truncate font-semibold">{user.email}</p>
          <p class="text-muted flex flex-wrap gap-x-3 text-sm">
            <span class={user.emailVerified ? 'text-success' : 'text-error'}>{user.emailVerified ? a.verified : a.notVerified}</span>
            <span>
              {a.plan}: {user.plan === 'pro' ? a.planPro : a.planFree}
            </span>
            {user.hasGoogle && <span>{a.linkedGoogle}</span>}
            <span>{fmt(a.memberSince, { date: dateFmt(locale, user.createdAt) })}</span>
          </p>
        </div>
      </div>
      {!user.emailVerified && (
        <div class="space-y-2">
          <p class="text-sm">{a.verifyPrompt}</p>
          <button
            type="button"
            class="btn-secondary btn-sm"
            disabled={resending}
            aria-busy={resending}
            onClick={async () => {
              setResending(true);
              const r = await api('POST', '/api/auth/resend-verification');
              setResending(false);
              setResend(r.ok ? { kind: 'ok', text: a.resent } : { kind: 'error', text: errText(a, r.error) });
            }}
          >
            <Icon name="mail" size={16} />
            {a.resend}
          </button>
          <Note msg={resend} />
        </div>
      )}
      <form class="flex flex-wrap items-end gap-3" onSubmit={save}>
        <div class="min-w-48 flex-1">
          <Field id="name" label={a.name} value={name} onInput={setName} autocomplete="name" maxLength={80} />
        </div>
        <Submit busy={busy}>{a.save}</Submit>
      </form>
      <Note msg={msg} />
    </Card>
  );
}

function Sync({ a }: { a: Dict }) {
  const [counts, setCounts] = useState({ fav: getFavorites().length, recent: getRecent().length });
  const [msg, setMsg] = useState<Msg>(null);
  const [syncing, setSyncing] = useState(false);
  useEffect(() => {
    const on = () => setCounts({ fav: getFavorites().length, recent: getRecent().length });
    window.addEventListener(SYNC_EVENT, on);
    return () => window.removeEventListener(SYNC_EVENT, on);
  }, []);
  return (
    <Card title={a.sync}>
      <p>{fmt(a.syncText, { fav: counts.fav, recent: counts.recent })}</p>
      <button
        type="button"
        class="btn-secondary btn-sm"
        disabled={syncing}
        aria-busy={syncing}
        onClick={async () => {
          setSyncing(true);
          const ok = await pull(true);
          setSyncing(false);
          setMsg(ok ? { kind: 'ok', text: a.synced } : { kind: 'error', text: a.errors.NETWORK });
        }}
      >
        <Icon name="refresh" size={16} />
        {a.syncNow}
      </button>
      <Note msg={msg} />
    </Card>
  );
}

function Security({ a, user }: { a: Dict; user: ApiUser }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const confirm = useConfirmPassword(a, next);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [hasPw, setHasPw] = useState(user.hasPassword);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!confirm.check()) return;
    setBusy(true);
    const r = await api('POST', '/api/me/password', { current, password: next });
    setBusy(false);
    if (r.ok) {
      setMsg({ kind: 'ok', text: a.passwordChanged });
      setCurrent('');
      setNext('');
      confirm.reset();
      setHasPw(true);
    } else setMsg({ kind: 'error', text: errText(a, r.error) });
  };
  return (
    <Card title={a.security}>
      {!hasPw && <p class="hint">{a.setPasswordHint}</p>}
      <form class="space-y-4" onSubmit={submit}>
        {hasPw && (
          <PasswordField id="current" label={a.currentPassword} value={current} onInput={setCurrent} autocomplete="current-password" a={a} />
        )}
        <PasswordField id="new" label={a.newPassword} value={next} onInput={setNext} autocomplete="new-password" a={a} hint={a.passwordHint} />
        {confirm.field('new-confirm')}
        <Submit busy={busy}>{hasPw ? a.changePassword : a.setPassword}</Submit>
      </form>
      <Note msg={msg} />
    </Card>
  );
}

function Sessions({ a, locale }: { a: Dict; locale: Locale }) {
  const [rows, setRows] = useState<SessionRow[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const load = () =>
    void api<{ sessions: SessionRow[] }>('GET', '/api/me/sessions').then((r) => {
      if (r.ok && Array.isArray(r.data.sessions)) {
        setRows(r.data.sessions);
        setLoadError('');
      } else setLoadError(r.ok ? 'BAD_RESPONSE' : r.error);
    });
  useEffect(load, []);
  return (
    <Card title={a.sessions}>
      {!rows && loadError ? (
        <Alert kind="error">{errText(a, loadError)}</Alert>
      ) : !rows ? (
        <p class="text-muted">{a.loading}</p>
      ) : (
        <ul class="divide-line divide-y" role="list">
          {rows.map((s) => (
            <li class="flex items-center gap-3 py-2" key={s.createdAt}>
              <Icon name="device" class="text-muted shrink-0" />
              <span class="min-w-0 flex-1">
                <span class="block font-medium">
                  {s.device}
                  {s.current && <span class="text-success ml-2 text-sm">({a.thisDevice})</span>}
                </span>
                <span class="text-muted block text-sm">{fmt(a.lastActive, { date: dateFmt(locale, s.lastSeenAt, true) })}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {rows && rows.length > 1 && (
        <button
          type="button"
          class="btn-secondary btn-sm"
          disabled={busy}
          aria-busy={busy}
          onClick={async () => {
            setBusy(true);
            const r = await api('POST', '/api/me/logout-others');
            setBusy(false);
            setMsg(r.ok ? { kind: 'ok', text: a.loggedOutOthers } : { kind: 'error', text: errText(a, r.error) });
            load();
          }}
        >
          <Icon name="logout" size={16} />
          {a.logoutOthers}
        </button>
      )}
      <Note msg={msg} />
    </Card>
  );
}

function DataSection({ a, locale, user }: { a: Dict; locale: Locale; user: ApiUser }) {
  const [confirm, setConfirm] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const del = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await api('DELETE', '/api/me', { confirm, password });
    if (r.ok) {
      clearHint();
      setMsg({ kind: 'ok', text: a.deleted });
      setTimeout(() => location.assign(homePath(locale)), 2000);
      return;
    }
    setBusy(false);
    setMsg({ kind: 'error', text: errText(a, r.error) });
  };
  return (
    <Card title={a.data}>
      <p>{a.exportText}</p>
      <a href="/api/me/export" class="btn-secondary btn-sm" download>
        <Icon name="download" size={16} />
        {a.export}
      </a>
      <div class="border-line space-y-3 border-t pt-4">
        <h3 class="text-error font-bold">{a.deleteTitle}</h3>
        <p class="text-sm">{a.deleteText}</p>
        <form class="space-y-3" onSubmit={del}>
          <Field id="del-confirm" label={a.deleteConfirm} type="email" value={confirm} onInput={setConfirm} autocomplete="off" required />
          {user.hasPassword && (
            <PasswordField id="del-pw" label={a.currentPassword} value={password} onInput={setPassword} autocomplete="current-password" a={a} />
          )}
          <button
            type="submit"
            class="btn bg-error text-on-error hover:opacity-90"
            disabled={busy || confirm.trim().toLowerCase() !== user.email.toLowerCase()}
          >
            <Icon name="trash" />
            {a.deleteButton}
          </button>
        </form>
        <Note msg={msg} />
      </div>
    </Card>
  );
}
