/**
 * Đặt mật khẩu PDF: mật khẩu mở file (bắt buộc), mật khẩu chủ sở hữu (tuỳ chọn) và quyền in/sao chép/chỉnh sửa.
 * Mã hoá AES-256 (mặc định) hoặc AES-128 (tương thích phần mềm cũ) bằng @cantoo/pdf-lib trong Web Worker.
 * Mật khẩu chỉ nằm trong bộ nhớ của trang: không lưu, không ghi log, không gửi đi đâu.
 */
import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { pdfBlob } from '@/lib/pdf/client';
import { PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { runKitTask } from '@/lib/pdf-kit/client';
import { useStoredOpts, bool, pick } from '@/lib/pdf-kit/useStoredOpts';
import { PdfDrop, useJob } from '@/lib/pdf-kit/ui';
import type { Permissions } from '@/lib/pdf-kit/tasks';
import { isPrintableAscii, MAX_PASSWORD, passwordStrength, type Strength } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần đặt mật khẩu vào đây',
    user: 'Mật khẩu mở file',
    userHint: 'Ai mở file cũng phải nhập mật khẩu này.',
    confirm: 'Nhập lại mật khẩu',
    mismatch: 'Hai mật khẩu chưa khớp.',
    show: 'Hiện mật khẩu',
    hide: 'Ẩn mật khẩu',
    strength: { empty: '', weak: 'Yếu', fair: 'Khá', strong: 'Mạnh' },
    strengthLabel: 'Độ mạnh: {s}',
    strengthHint:
      'Mật khẩu ngắn có thể bị dò ra bằng phần mềm thử liên tục. Nên dùng từ 12 ký tự trở lên, hoặc một cụm từ dài dễ nhớ.',
    perms: 'Quyền của người mở file',
    print: 'Cho phép in',
    copy: 'Cho phép sao chép chữ, hình',
    modify: 'Cho phép chỉnh sửa, điền biểu mẫu, chú thích',
    owner: 'Mật khẩu chủ sở hữu (tuỳ chọn)',
    ownerHint:
      'Dùng để thay đổi các quyền ở trên. Để trống: FastKit tạo một mật khẩu chủ ngẫu nhiên (không lưu lại), các hạn chế vẫn có hiệu lực.',
    sameOwner: 'Mật khẩu chủ nên khác mật khẩu mở file, nếu không người mở file sẽ có toàn quyền.',
    permNote:
      'Lưu ý: quyền in/sao chép/chỉnh sửa do phần mềm đọc PDF tự tuân thủ; một số phần mềm có thể bỏ qua. Mật khẩu mở file thì luôn được mã hoá thật.',
    algorithm: 'Kiểu mã hoá',
    aes256: 'AES-256 (khuyên dùng)',
    aes128: 'AES-128 (phần mềm rất cũ)',
    asciiOnly: 'AES-128 chỉ nhận mật khẩu không dấu (chữ cái tiếng Anh, số, ký hiệu). Hãy bỏ dấu hoặc chọn AES-256.',
    vnNote: 'Mật khẩu có dấu tiếng Việt dùng được với AES-256, nhưng hãy chắc chắn bạn gõ lại đúng như vậy khi mở file.',
    remember: 'Hãy ghi nhớ mật khẩu: nếu quên, không ai (kể cả FastKit) mở lại được file.',
    run: 'Đặt mật khẩu',
    running: 'Đang mã hoá…',
    summary: 'Đã mã hoá {pages} trang bằng {alg} · {size}',
    suffix: '-co-mat-khau',
  },
  en: {
    dropTitle: 'Drop the PDF to protect here',
    user: 'Open password',
    userHint: 'Anyone opening the file must enter this password.',
    confirm: 'Repeat password',
    mismatch: 'The passwords do not match.',
    show: 'Show password',
    hide: 'Hide password',
    strength: { empty: '', weak: 'Weak', fair: 'Fair', strong: 'Strong' },
    strengthLabel: 'Strength: {s}',
    strengthHint: 'Short passwords can be guessed by software that tries many combinations. Use 12+ characters or a long passphrase.',
    perms: 'Permissions for people who open the file',
    print: 'Allow printing',
    copy: 'Allow copying text and images',
    modify: 'Allow editing, form filling and comments',
    owner: 'Owner password (optional)',
    ownerHint: 'Needed to change the permissions above. Leave empty and FastKit uses a random owner password (not stored), so the restrictions still apply.',
    sameOwner: 'The owner password should differ from the open password, otherwise anyone who can open the file has full rights.',
    permNote:
      'Note: print/copy/edit permissions are enforced by the PDF reader and some apps ignore them. The open password is always real encryption.',
    algorithm: 'Encryption',
    aes256: 'AES-256 (recommended)',
    aes128: 'AES-128 (very old readers)',
    asciiOnly: 'AES-128 only accepts plain ASCII passwords (English letters, digits, symbols). Remove accents or choose AES-256.',
    vnNote: 'Accented characters work with AES-256, but make sure you can type them exactly the same way when opening the file.',
    remember: 'Remember the password: if you forget it, nobody (including FastKit) can open the file again.',
    run: 'Protect PDF',
    running: 'Encrypting…',
    summary: '{pages} pages encrypted with {alg} · {size}',
    suffix: '-protected',
  },
} as const;

interface Opts extends Permissions {
  algorithm: 'AES-256' | 'AES-128';
}

const STRENGTH_CLASS: Record<Strength, string> = { empty: '', weak: 'text-error', fair: 'text-warning', strong: 'text-success' };

function PasswordInput(props: { id: string; label: string; value: string; onInput: (v: string) => void; show: boolean; hint?: string; invalid?: boolean }) {
  return (
    <div>
      <label class="label" for={props.id}>
        {props.label}
      </label>
      <input
        id={props.id}
        class="field"
        // Kiểu JSX của Preact 11 phân nhánh theo `type`; giá trị động phải ép về 1 nhánh.
        type={(props.show ? 'text' : 'password') as 'text'}
        autocomplete="new-password"
        spellcheck={false}
        maxLength={MAX_PASSWORD}
        value={props.value}
        onInput={(e) => props.onInput(e.currentTarget.value)}
        aria-invalid={props.invalid}
        aria-describedby={props.hint ? `${props.id}-hint` : undefined}
      />
      {props.hint && (
        <p id={`${props.id}-hint`} class="hint mt-1">
          {props.hint}
        </p>
      )}
    </div>
  );
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<Opts>('protect-pdf:opts', (v) => ({
    print: bool(v.print, true),
    copy: bool(v.copy, true),
    modify: bool(v.modify, false),
    algorithm: pick(v.algorithm, ['AES-256', 'AES-128'] as const, 'AES-256'),
  }));
  // Mật khẩu: chỉ giữ trong state, không bao giờ lưu
  const [user, setUser] = useState('');
  const [confirm, setConfirm] = useState('');
  const [owner, setOwner] = useState('');
  const [show, setShow] = useState(false);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number } | null>(null);

  const strength = passwordStrength(user);
  const mismatch = !!confirm && confirm !== user;
  const asciiProblem = o.algorithm === 'AES-128' && (!isPrintableAscii(user) || !isPrintableAscii(owner));
  const hasAccents = !isPrintableAscii(user + owner);
  const ready = !!user && user === confirm && !asciiProblem;

  const reset = () => {
    clear();
    setResult(null);
    setUser('');
    setConfirm('');
    setOwner('');
    job.setError(null);
  };

  const run = async () => {
    if (!pdf || !ready) return;
    const res = await job.run(async (onProgress) => {
      const buf = pdf.buffer.slice(0);
      return runKitTask(
        { op: 'protect', file: buf, user, owner, perms: { print: o.print, copy: o.copy, modify: o.modify }, algorithm: o.algorithm },
        [buf],
        { onProgress },
      );
    }, pdf.file.name);
    if (res) {
      setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), pages: res.pages });
      setUser('');
      setConfirm('');
      setOwner('');
    }
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { pages: result.pages, alg: o.algorithm, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      >
        <p class="alert-info">
          <Icon name="lock" class="mt-0.5 shrink-0" />
          <span>{L.remember}</span>
        </p>
      </ResultCard>
    );
  }

  if (!pdf) return <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />;

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />
      <form
        class="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <div class="grid gap-4 sm:grid-cols-2">
          <PasswordInput id="pp-user" label={L.user} value={user} onInput={setUser} show={show} hint={L.userHint} />
          <PasswordInput id="pp-confirm" label={L.confirm} value={confirm} onInput={setConfirm} show={show} invalid={mismatch} />
        </div>
        <div class="flex flex-wrap items-center gap-4">
          <label class="check">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.currentTarget.checked)} />
            <span>{L.show}</span>
          </label>
          {strength !== 'empty' && (
            <p class={`text-sm font-semibold ${STRENGTH_CLASS[strength]}`} aria-live="polite">
              {fmt(L.strengthLabel, { s: L.strength[strength] })}
            </p>
          )}
        </div>
        {mismatch && <p class="alert-warning">{L.mismatch}</p>}
        {strength === 'weak' && <p class="hint">{L.strengthHint}</p>}

        <fieldset class="space-y-1">
          <legend class="label">{L.perms}</legend>
          {(['print', 'copy', 'modify'] as const).map((k) => (
            <label key={k} class="check flex">
              <input type="checkbox" checked={o[k]} onChange={(e) => set({ [k]: e.currentTarget.checked })} />
              <span>{L[k]}</span>
            </label>
          ))}
          <p class="hint">{L.permNote}</p>
        </fieldset>

        <div class="max-w-md">
          <PasswordInput id="pp-owner" label={L.owner} value={owner} onInput={setOwner} show={show} hint={L.ownerHint} />
          {owner && owner === user && <p class="alert-warning mt-2">{L.sameOwner}</p>}
        </div>

        <div class="max-w-md">
          <label class="label" for="pp-alg">
            {L.algorithm}
          </label>
          <select
            id="pp-alg"
            class="field"
            value={o.algorithm}
            onChange={(e) => set({ algorithm: e.currentTarget.value === 'AES-128' ? 'AES-128' : 'AES-256' })}
          >
            <option value="AES-256">{L.aes256}</option>
            <option value="AES-128">{L.aes128}</option>
          </select>
        </div>
        {asciiProblem && <p class="alert-warning">{L.asciiOnly}</p>}
        {!asciiProblem && hasAccents && <p class="hint">{L.vnNote}</p>}

        <div class="space-y-3">
          <button type="submit" class="btn-primary w-full sm:w-auto" disabled={job.busy || !ready}>
            <Icon name="lock" />
            {job.busy ? L.running : L.run}
          </button>
          {job.busy && <ProgressBar value={job.progress} label={L.running} />}
          <ErrorMessage messages={job.error} />
          <p class="hint">{L.remember}</p>
          <p class="hint">{P.privacy}</p>
        </div>
      </form>
    </div>
  );
}
