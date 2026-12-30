/** Thành phần dùng chung cho các trang tài khoản. */
import type { ComponentChildren, Ref, TargetedSubmitEvent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '@/i18n';
import { Icon } from '@/ui/Icon';
import { ACCOUNT_PATHS } from '@/config/account-paths';
import { STATIC_PATHS } from '@/config/static-pages';
import type { Locale } from '@/tools/registry';
import { api, safeReturn, type ApiUser } from '@/lib/account/api';

export type Dict = ReturnType<typeof t>['account'];

/** Giống server/src/lib/validate.ts (PASSWORD_MIN / PASSWORD_MAX). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const errText = (a: Dict, code: string) => (a.errors as Record<string, string>)[code] ?? a.errors.SERVER_ERROR;

/** Chèn liên kết vào chuỗi dịch có {terms} / {privacy}. */
export function withLinks(template: string, links: Record<string, ComponentChildren>) {
  return template.split(/(\{\w+\})/).map((part) => {
    const m = /^\{(\w+)\}$/.exec(part);
    return m && m[1]! in links ? links[m[1]!] : part;
  });
}

export function LegalLinks(locale: Locale, a: Dict) {
  return {
    terms: (
      <a href={STATIC_PATHS.terms[locale]} target="_blank" rel="noopener">
        {a.terms}
      </a>
    ),
    privacy: (
      <a href={STATIC_PATHS.privacy[locale]} target="_blank" rel="noopener">
        {a.privacy}
      </a>
    ),
  };
}

export function Alert({ kind, children }: { kind: 'error' | 'ok' | 'info'; children: ComponentChildren }) {
  const cls =
    kind === 'error'
      ? 'border-error text-error'
      : kind === 'ok'
        ? 'border-success text-success'
        : 'border-line text-muted';
  return (
    <p class={`rounded-lg border px-3 py-2 text-sm ${cls}`} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon name={kind === 'error' ? 'alert' : kind === 'ok' ? 'check' : 'info'} size={16} class="mr-1 inline align-[-3px]" />
      {children}
    </p>
  );
}

export function Field(props: {
  id: string;
  label: string;
  type?: 'text' | 'email';
  value: string;
  onInput: (v: string) => void;
  autocomplete?: string;
  required?: boolean;
  hint?: string;
  maxLength?: number;
}) {
  return (
    <div>
      <label class="label" for={props.id}>
        {props.label}
      </label>
      <input
        id={props.id}
        class="field"
        // Kiểu JSX của Preact 11 phân nhánh theo `type`; giá trị động phải ép về 1 nhánh.
        type={(props.type ?? 'text') as 'text'}
        value={props.value}
        onInput={(e) => props.onInput(e.currentTarget.value)}
        autoComplete={props.autocomplete}
        required={props.required}
        maxLength={props.maxLength}
        spellcheck={false}
        aria-describedby={props.hint ? `${props.id}-hint` : undefined}
      />
      {props.hint && (
        <p class="hint mt-1" id={`${props.id}-hint`}>
          {props.hint}
        </p>
      )}
    </div>
  );
}

export function PasswordField(props: {
  id: string;
  label: string;
  value: string;
  onInput: (v: string) => void;
  autocomplete: 'current-password' | 'new-password';
  a: Dict;
  hint?: string;
  /** Lỗi hiện ngay dưới ô (VD mật khẩu nhập lại không khớp). */
  error?: string;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const [show, setShow] = useState(false);
  const describedBy = [props.hint && `${props.id}-hint`, props.error && `${props.id}-err`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label class="label" for={props.id}>
        {props.label}
      </label>
      <div class="relative">
        <input
          id={props.id}
          class="field pr-12"
          type={(show ? 'text' : 'password') as 'text'}
          value={props.value}
          onInput={(e) => props.onInput(e.currentTarget.value)}
          autoComplete={props.autocomplete}
          required
          // Mật khẩu mới: trình duyệt báo ngay nếu < 8 ký tự (khớp PASSWORD_MIN ở server/src/lib/validate.ts).
          minLength={props.autocomplete === 'new-password' ? PASSWORD_MIN : undefined}
          maxLength={PASSWORD_MAX}
          aria-describedby={describedBy}
          aria-invalid={props.error ? true : undefined}
          ref={props.inputRef}
        />
        <button
          type="button"
          class="btn-icon absolute top-0 right-0"
          onClick={() => setShow(!show)}
          aria-label={show ? props.a.hidePassword : props.a.showPassword}
          aria-pressed={show}
        >
          <Icon name={show ? 'eye-off' : 'eye'} />
        </button>
      </div>
      {props.hint && (
        <p class="hint mt-1" id={`${props.id}-hint`}>
          {props.hint}
        </p>
      )}
      {props.error && (
        <p class="text-error mt-1 text-sm font-semibold" id={`${props.id}-err`}>
          {props.error}
        </p>
      )}
    </div>
  );
}

/**
 * Ô "Nhập lại mật khẩu" — dùng chung cho đăng ký, đặt lại mật khẩu, đổi mật khẩu.
 * Chỉ báo "không khớp" khi người dùng đã gõ đủ độ dài (hoặc đã bấm gửi), tránh báo lỗi khi đang gõ dở.
 */
export function useConfirmPassword(a: Dict, password: string) {
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const mismatch = confirm !== password;
  const show = mismatch && (touched || (confirm.length > 0 && confirm.length >= password.length));
  const field = (id: string) => (
    <PasswordField
      id={id}
      label={a.confirmPassword}
      value={confirm}
      onInput={setConfirm}
      autocomplete="new-password"
      a={a}
      error={show ? a.errors.PASSWORD_MISMATCH : undefined}
      inputRef={ref}
    />
  );
  /** Gọi đầu hàm submit: false = không khớp (đã hiện lỗi + đưa con trỏ về ô nhập lại). */
  const check = () => {
    if (!mismatch) return true;
    setTouched(true);
    ref.current?.focus();
    return false;
  };
  const reset = () => {
    setConfirm('');
    setTouched(false);
  };
  return { field, check, reset };
}

/** Biểu tượng Google (4 màu) — theo hướng dẫn nút "Sign in with Google". */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.5 0 20.1 0 24s1 7.5 2.7 10.7l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export function googleStartUrl(locale: Locale, returnTo: string) {
  const q = new URLSearchParams({ locale, return: returnTo, consent: '1' });
  return `/api/auth/google/start?${q.toString()}`;
}

export function GoogleButton({ href, label, onBlocked }: { href: string | null; label: string; onBlocked?: () => void }) {
  const cls = 'btn-secondary w-full justify-center';
  // Dùng <a> (điều hướng thường) — không dùng form, vì CSP form-action chặn chuyển hướng sang Google.
  return href ? (
    <a href={href} class={cls} rel="nofollow">
      <GoogleMark />
      {label}
    </a>
  ) : (
    <button type="button" class={cls} onClick={onBlocked}>
      <GoogleMark />
      {label}
    </button>
  );
}

export function Divider({ text }: { text: string }) {
  return (
    <div class="text-muted flex items-center gap-3 text-sm" role="separator">
      <span class="bg-line h-px flex-1" />
      {text}
      <span class="bg-line h-px flex-1" />
    </div>
  );
}

export function InsecureNotice({ a }: { a: Dict }) {
  const insecure = typeof location !== 'undefined' && location.protocol === 'http:' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  return insecure ? <Alert kind="info">{a.insecure}</Alert> : null;
}

export function Card({ title, children }: { title?: string; children: ComponentChildren }) {
  return (
    <section class="card space-y-4 p-5 sm:p-6">
      {title && <h2 class="text-lg font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function Submit({ busy, children, class: cls = '' }: { busy: boolean; children: ComponentChildren; class?: string }) {
  return (
    <button type="submit" class={`btn-primary ${cls}`} disabled={busy} aria-busy={busy}>
      {children}
    </button>
  );
}

export const returnParam = (locale: Locale) =>
  safeReturn(new URLSearchParams(location.search).get('return'), ACCOUNT_PATHS.account[locale]);

export const urlError = () => new URLSearchParams(location.search).get('error') ?? '';

/** GET /api/auth/me một lần khi mở trang. */
export function useMe() {
  const [state, setState] = useState<{ loading: boolean; user: ApiUser | null; google: boolean; error: string }>({
    loading: true,
    user: null,
    google: false,
    error: '',
  });
  useEffect(() => {
    void api<{ user: ApiUser | null; google: boolean }>('GET', '/api/auth/me').then((r) =>
      setState(
        r.ok
          ? { loading: false, user: r.data.user, google: r.data.google, error: '' }
          : { loading: false, user: null, google: false, error: r.error },
      ),
    );
  }, []);
  return [state, setState] as const;
}

export type FormEvent = TargetedSubmitEvent<HTMLFormElement>;
