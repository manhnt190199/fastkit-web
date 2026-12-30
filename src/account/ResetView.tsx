import { useState } from 'preact/hooks';
import { t } from '@/i18n';
import { ACCOUNT_PATHS } from '@/config/account-paths';
import type { Locale } from '@/tools/registry';
import { api, type ApiUser } from '@/lib/account/api';
import { finishLogin } from './LoginView';
import { takeHashToken } from './VerifyView';
import { Alert, Field, InsecureNotice, PasswordField, Submit, errText, useConfirmPassword, type FormEvent } from './common';

/** Không có token → form "quên mật khẩu" (nhập email). Có token (từ link email) → form đặt mật khẩu mới. */
export function ResetView({ locale }: { locale: Locale }) {
  const a = t(locale).account;
  const [token] = useState(takeHashToken);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const confirm = useConfirmPassword(a, password);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const forgot = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await api('POST', '/api/auth/forgot', { email, locale });
    setBusy(false);
    if (r.ok) setSent(true);
    else setError(r.error);
  };
  const reset = async (e: FormEvent) => {
    e.preventDefault();
    if (!confirm.check()) return;
    setBusy(true);
    setError('');
    const r = await api<{ user: ApiUser }>('POST', '/api/auth/reset', { token, password });
    if (r.ok) return finishLogin(r.data.user, ACCOUNT_PATHS.account[locale]);
    setBusy(false);
    setError(r.error);
  };

  return (
    <div class="card mx-auto max-w-md space-y-5 p-5 sm:p-6">
      {error && <Alert kind="error">{errText(a, error)}</Alert>}
      {token ? (
        <form class="space-y-4" onSubmit={reset}>
          <p>{a.resetText}</p>
          <InsecureNotice a={a} />
          <PasswordField
            id="password"
            label={a.newPassword}
            value={password}
            onInput={setPassword}
            autocomplete="new-password"
            a={a}
            hint={a.passwordHint}
          />
          {confirm.field('password-confirm')}
          <Submit busy={busy}>{a.resetSubmit}</Submit>
        </form>
      ) : sent ? (
        <Alert kind="ok">{a.forgotSent}</Alert>
      ) : (
        <form class="space-y-4" onSubmit={forgot}>
          <p>{a.forgotText}</p>
          <Field id="email" label={a.email} type="email" value={email} onInput={setEmail} autocomplete="email" required maxLength={254} />
          <Submit busy={busy}>{a.sendLink}</Submit>
        </form>
      )}
      <p class="border-line border-t pt-4 text-sm">
        <a href={ACCOUNT_PATHS.login[locale]}>{a.backToLogin}</a>
      </p>
    </div>
  );
}
