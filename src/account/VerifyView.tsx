import { useEffect, useState } from 'preact/hooks';
import { t } from '@/i18n';
import { ACCOUNT_PATHS } from '@/config/account-paths';
import type { Locale } from '@/tools/registry';
import { api } from '@/lib/account/api';
import { Alert, errText } from './common';

/** Token nằm sau "#" trong link email (không bị gửi lên server khi mở trang). Đọc xong thì xoá khỏi thanh địa chỉ. */
export function takeHashToken(): string {
  const m = /[#&]token=([A-Za-z0-9_-]{20,100})/.exec(location.hash);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  return m?.[1] ?? '';
}

export function VerifyView({ locale }: { locale: Locale }) {
  const a = t(locale).account;
  const [state, setState] = useState<'busy' | 'ok' | 'fail'>('busy');
  const [error, setError] = useState('');
  useEffect(() => {
    const token = takeHashToken();
    if (!token) return setState('fail');
    void api('POST', '/api/auth/verify-email', { token }).then((r) => {
      if (r.ok) setState('ok');
      else {
        setState('fail');
        if (r.error !== 'TOKEN_INVALID') setError(r.error);
      }
    });
  }, []);
  return (
    <div class="card mx-auto max-w-md space-y-4 p-5 sm:p-6">
      {state === 'busy' && <p class="text-muted">{a.verifying}</p>}
      {state === 'ok' && <Alert kind="ok">{a.verifyOk}</Alert>}
      {state === 'fail' && <Alert kind="error">{error ? errText(a, error) : a.verifyFail}</Alert>}
      {state !== 'busy' && (
        <a href={ACCOUNT_PATHS.account[locale]} class="btn-primary">
          {a.toAccount}
        </a>
      )}
    </div>
  );
}
