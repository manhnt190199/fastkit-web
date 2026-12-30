import { useEffect, useState } from 'preact/hooks';
import { t } from '@/i18n';
import { ACCOUNT_PATHS } from '@/config/account-paths';
import type { Locale } from '@/tools/registry';
import { api, type ApiUser } from '@/lib/account/api';
import { finishLogin } from './LoginView';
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
  useConfirmPassword,
  useMe,
  withLinks,
  type FormEvent,
} from './common';

export function RegisterView({ locale }: { locale: Locale }) {
  const a = t(locale).account;
  const [me] = useMe();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const confirm = useConfirmPassword(a, password);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(urlError());
  const ret = returnParam(locale);

  useEffect(() => {
    if (me.user) location.assign(ret);
  }, [me.user]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!confirm.check()) return;
    if (!consent) return setError('CONSENT_REQUIRED');
    setBusy(true);
    setError('');
    const r = await api<{ user: ApiUser }>('POST', '/api/auth/register', { name, email, password, consent, locale });
    if (r.ok) return finishLogin(r.data.user, ACCOUNT_PATHS.account[locale]);
    setBusy(false);
    setError(r.error);
  };

  if (me.loading || me.user) return <p class="text-muted">{a.loading}</p>;
  const links = LegalLinks(locale, a);
  return (
    <div class="card mx-auto max-w-md space-y-5 p-5 sm:p-6">
      {error && <Alert kind="error">{errText(a, error)}</Alert>}
      <form class="space-y-4" onSubmit={submit}>
        <InsecureNotice a={a} />
        <Field id="name" label={a.nameOptional} value={name} onInput={setName} autocomplete="name" maxLength={80} />
        <Field id="email" label={a.email} type="email" value={email} onInput={setEmail} autocomplete="email" required maxLength={254} />
        <PasswordField
          id="password"
          label={a.password}
          value={password}
          onInput={setPassword}
          autocomplete="new-password"
          a={a}
          hint={a.passwordHint}
        />
        {confirm.field('password-confirm')}
        <label class="check items-start text-sm">
          <input type="checkbox" class="mt-1" checked={consent} onChange={(e) => setConsent(e.currentTarget.checked)} required />
          <span>{withLinks(a.consent, links)}</span>
        </label>
        <Submit busy={busy} class="w-full justify-center">
          {a.submitRegister}
        </Submit>
      </form>
      {me.google && (
        <>
          <Divider text={a.or} />
          <GoogleButton
            href={consent ? googleStartUrl(locale, ret) : null}
            label={a.google}
            onBlocked={() => setError('CONSENT_REQUIRED')}
          />
          {!consent && <p class="hint text-xs">{a.googleNeedConsent}</p>}
        </>
      )}
      <p class="border-line border-t pt-4 text-sm">
        {a.haveAccount} <a href={ACCOUNT_PATHS.login[locale]}>{a.signInLink}</a>
      </p>
    </div>
  );
}
