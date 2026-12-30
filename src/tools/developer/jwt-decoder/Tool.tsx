import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { TextInput } from '@/lib/text/ui';
import { CLAIM_NAMES, decodeJwt, formatRelative, formatVnTime, JwtError, jwtStatus, type JwtStatus } from './logic';

const T = {
  vi: {
    input: 'Chuỗi JWT',
    placeholder: 'eyJhbGciOi… (có thể dán cả “Bearer …”)',
    notVerified:
      'Công cụ chỉ GIẢI MÃ để đọc nội dung, KHÔNG xác minh chữ ký. Token giải mã được không có nghĩa là token hợp lệ hay đáng tin.',
    privacy: 'Token được xử lý ngay trên trình duyệt của bạn, không gửi đi đâu và không được lưu lại.',
    header: 'Header (thuật toán, loại token)',
    payload: 'Payload (dữ liệu, claims)',
    signature: 'Chữ ký (chưa xác minh)',
    times: 'Thời gian trong token (giờ Việt Nam, UTC+7)',
    claim: 'Claim',
    value: 'Giá trị',
    when: 'Thời điểm',
    status: {
      valid: 'Còn hạn',
      expired: 'Đã hết hạn',
      notYet: 'Chưa có hiệu lực',
      noExp: 'Không có hạn dùng (exp)',
    },
    alg: 'Thuật toán: {alg}',
    algNone: 'Header ghi alg là “none”: token không có chữ ký, bất kỳ ai cũng có thể sửa nội dung.',
    errors: {
      empty: 'Chưa có token.',
      parts: 'JWT phải gồm 3 phần cách nhau bởi dấu chấm: header.payload.signature.',
      jwe: 'Đây là JWE (5 phần) — nội dung đã được mã hoá, không thể đọc nếu không có khoá.',
      base64: 'Phần {part} chứa ký tự không thuộc Base64URL — có thể token bị cắt hoặc dán thiếu.',
      utf8: 'Phần {part} không phải văn bản UTF-8.',
      json: 'Phần {part} không phải JSON hợp lệ.',
      notObject: 'Phần {part} phải là một đối tượng JSON { … }.',
    },
  },
  en: {
    input: 'JWT string',
    placeholder: 'eyJhbGciOi… (a “Bearer …” prefix is fine)',
    notVerified:
      'This tool only DECODES the token so you can read it. It does NOT verify the signature — a token that decodes is not necessarily valid or trustworthy.',
    privacy: 'The token is processed in your browser. It is never sent anywhere and never stored.',
    header: 'Header (algorithm, token type)',
    payload: 'Payload (data, claims)',
    signature: 'Signature (not verified)',
    times: 'Times in the token (Vietnam time, UTC+7)',
    claim: 'Claim',
    value: 'Value',
    when: 'Date and time',
    status: {
      valid: 'Not expired',
      expired: 'Expired',
      notYet: 'Not valid yet',
      noExp: 'No expiry (exp)',
    },
    alg: 'Algorithm: {alg}',
    algNone: 'The header says alg is “none”: the token is unsigned and anyone can change its content.',
    errors: {
      empty: 'There is no token yet.',
      parts: 'A JWT must have 3 parts separated by dots: header.payload.signature.',
      jwe: 'This is a JWE (5 parts) — the content is encrypted and cannot be read without the key.',
      base64: 'The {part} contains characters outside Base64URL — the token may be truncated.',
      utf8: 'The {part} is not UTF-8 text.',
      json: 'The {part} is not valid JSON.',
      notObject: 'The {part} must be a JSON object { … }.',
    },
  },
} as const;

const BADGE: Record<JwtStatus, string> = {
  valid: 'alert-success',
  expired: 'alert-error',
  notYet: 'alert-warning',
  noExp: 'alert-info',
};

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [token, setToken] = useState('');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const r = useMemo(() => {
    if (!token.trim()) return null;
    try {
      return { ok: true as const, jwt: decodeJwt(token) };
    } catch (e) {
      if (e instanceof JwtError) return { ok: false as const, code: e.code, part: e.part };
      throw e;
    }
  }, [token]);

  const jwt = r?.ok ? r.jwt : null;
  const status = jwt ? jwtStatus(jwt.times, now) : null;
  const alg = jwt && typeof jwt.header.alg === 'string' ? jwt.header.alg : '';

  return (
    <div class="space-y-5">
      <div class="alert-warning">
        <Icon name="alert" class="mt-0.5 shrink-0" />
        <p>{L.notVerified}</p>
      </div>
      <TextInput
        id="jwt-input"
        label={L.input}
        value={token}
        onChange={setToken}
        locale={locale}
        rows={5}
        allowFile={false}
        placeholder={L.placeholder}
      />
      <p class="hint">{L.privacy}</p>

      <div aria-live="polite" class="space-y-5">
        {r && !r.ok && (
          <ErrorMessage
            messages={fmt(L.errors[r.code], { part: r.part === 'header' ? 'header' : 'payload' })}
          />
        )}
        {jwt && status && (
          <>
            <div class="flex flex-wrap items-center gap-2">
              <span class={`${BADGE[status]} py-1.5 font-semibold`}>{L.status[status]}</span>
              {alg && <span class="text-muted text-sm">{fmt(L.alg, { alg })}</span>}
            </div>
            {alg.toLowerCase() === 'none' && <p class="alert-warning">{L.algNone}</p>}

            <JsonBlock id="jwt-header" label={L.header} value={jwt.headerJson} locale={locale} />
            <JsonBlock id="jwt-payload" label={L.payload} value={jwt.payloadJson} locale={locale} />

            {Object.keys(jwt.times).length > 0 && (
              <section>
                <h2 class="label">{L.times}</h2>
                <div class="overflow-x-auto">
                  <table class="w-full text-left text-sm">
                    <thead>
                      <tr class="border-line border-b">
                        <th class="py-2 pr-3">{L.claim}</th>
                        <th class="py-2 pr-3">{L.value}</th>
                        <th class="py-2">{L.when}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(['iat', 'nbf', 'exp'] as const)
                        .filter((k) => jwt.times[k] !== undefined)
                        .map((k) => {
                          const v = jwt.times[k]!;
                          return (
                            <tr key={k} class="border-line border-b align-top">
                              <td class="py-2 pr-3">
                                <code class="font-mono">{k}</code>
                                <div class="text-muted text-xs">{CLAIM_NAMES[k]![locale]}</div>
                              </td>
                              <td class="py-2 pr-3 font-mono">{v}</td>
                              <td class="py-2">
                                {formatVnTime(v, locale)}
                                <div class="text-muted text-xs">{formatRelative(v * 1000, now, locale)}</div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section>
              <h2 class="label">{L.signature}</h2>
              <code class="bg-surface border-line block rounded-lg border p-3 font-mono text-xs break-all">
                {jwt.signature || '—'}
              </code>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function JsonBlock({ id, label, value, locale }: { id: string; label: string; value: string; locale: 'vi' | 'en' }) {
  return (
    <section>
      <div class="mb-1 flex flex-wrap items-end justify-between gap-2">
        <h2 id={id} class="label mb-0">
          {label}
        </h2>
        <CopyButton text={value} locale={locale} class="btn-ghost btn-sm" />
      </div>
      <pre
        aria-labelledby={id}
        class="bg-surface border-line max-h-96 overflow-auto rounded-lg border p-3 font-mono text-sm leading-relaxed"
      >
        {value}
      </pre>
    </section>
  );
}
