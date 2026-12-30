import { useEffect, useState } from 'preact/hooks';
import { t } from '@/i18n';
import { ACCOUNT_PATHS } from '@/config/account-paths';
import type { Locale } from '@/tools/registry';
import { api, type ApiUser } from '@/lib/account/api';
import { setHint } from '@/lib/account/hint';
import { mergeAfterLogin } from '@/lib/account/sync';
import {
  Alert,
  Divider,
  Field,
  GoogleButton,
  InsecureNotice,
  LegalLinks,
  PasswordField,
  Submit,
  errText,
  googleStartUrl,
  returnParam,
  urlError,
  useMe,
  withLinks,
  type FormEvent,
} from './common';

/** Sau khi có phiên: lưu gợi ý, gộp yêu thích, chuyển trang. */
export async function finishLogin(user: ApiUser, to: string) {
  setHint(user);
  await mergeAfterLogin();
  location.assign(to);
}

export function LoginView({ locale }: { locale: Locale }) {
  const a = t(locale).account;
  const [me] = useMe();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(urlError());
  const ret = returnParam(locale);

  // Đã đăng nhập (VD vừa quay về từ Google) → hoàn tất và chuyển trang.
  useEffect(() => {
    if (me.user) void finishLogin(me.user, ret);
  }, [me.user]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await api<{ user: ApiUser }>('POST', '/api/auth/login', { email, password });
    if (r.ok) return finishLogin(r.data.user, ret);
    setBusy(false);
    setError(r.error);
  };

  if (me.loading || me.user) return <p class="text-muted">{a.loading}</p>;
  const q = ret !== ACCOUNT_PATHS.account[locale] ? `?return=${encodeURIComponent(ret)}` : '';
  return (
    <div class="card mx-auto max-w-md space-y-5 p-5 sm:p-6">
      {(error || me.error) && <Alert kind="error">{errText(a, error || me.error)}</Alert>}
      <form class="space-y-4" onSubmit={submit} noValidate={false}>
        <InsecureNotice a={a} />
        <Field id="email" label={a.email} type="email" value={email} onInput={setEmail} autocomplete="email" required maxLength={254} />
        <PasswordField id="password" label={a.password} value={password} onInput={setPassword} autocomplete="current-password" a={a} />
        <div class="flex flex-wrap items-center justify-between gap-3">
          <Submit busy={busy}>{a.submitLogin}</Submit>
          <a href={ACCOUNT_PATHS.resetPassword[locale]} class="text-sm">
            {a.forgot}
          </a>
        </div>
      </form>
      {me.google ? (
        <>
          <Divider text={a.or} />
          <div class="space-y-2">
            <GoogleButton href={googleStartUrl(locale, ret)} label={a.google} />
            <p class="hint text-xs">{withLinks(a.googleNotice, LegalLinks(locale, a))}</p>
          </div>
        </>
      ) : (
        <p class="hint">{a.googleUnavailable}</p>
      )}
      <p class="border-line border-t pt-4 text-sm">
        {a.noAccount} <a href={`${ACCOUNT_PATHS.register[locale]}${q}`}>{a.createOne}</a>
      </p>
    </div>
  );
}
