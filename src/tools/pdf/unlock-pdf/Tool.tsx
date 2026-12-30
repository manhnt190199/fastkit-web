/**
 * Mở khoá PDF khi NGƯỜI DÙNG BIẾT mật khẩu: giải mã bằng @cantoo/pdf-lib rồi lưu lại không mã hoá
 * (giữ nguyên chữ, liên kết). Không dò/bẻ mật khẩu. Nếu kiểu mã hoá không được hỗ trợ: phương án dự phòng
 * render từng trang bằng pdf.js (có mật khẩu) thành ảnh rồi ghép PDF mới — chữ không còn chọn được (có báo rõ).
 * Mật khẩu chỉ giữ trong bộ nhớ, không lưu, không gửi đi.
 */
import { useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { CheckedFile } from '@/lib/security/validate-files';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { runPdfTask, pdfBlob } from '@/lib/pdf/client';
import { canvasBlob, closePdf, pageSizePt, releaseCanvas, renderPageToCanvas, yieldToUI } from '@/lib/pdf/pdfjs';
import { fitRenderSize } from '@/lib/pdf/render-size';
import type { ImagePageInput } from '@/lib/pdf/tasks';
import { PDF_T } from '@/lib/pdf/strings';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { runKitTask } from '@/lib/pdf-kit/client';
import { openPdfjsWithPassword } from '@/lib/pdf-kit/pdfjs-password';
import { describeKitError } from '@/lib/pdf-kit/strings';
import type { ProbeResult } from '@/lib/pdf-kit/tasks';
import { PdfDrop, useJob } from '@/lib/pdf-kit/ui';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF có mật khẩu vào đây',
    checking: 'Đang kiểm tra file…',
    notice: 'Công cụ này KHÔNG dò hay bẻ khoá mật khẩu. Bạn cần biết mật khẩu và có quyền gỡ bảo vệ cho file.',
    none: 'File này không có mật khẩu hay hạn chế nào — bạn có thể dùng ngay.',
    password: 'File được bảo vệ bằng mật khẩu mở file. Nhập mật khẩu để tạo bản không cần mật khẩu.',
    ownerOnly:
      'File này mở được không cần mật khẩu nhưng bị hạn chế (in, sao chép hoặc chỉnh sửa) bằng mật khẩu chủ sở hữu. Nhập mật khẩu chủ sở hữu để gỡ hạn chế.',
    field: { password: 'Mật khẩu mở file', ownerOnly: 'Mật khẩu chủ sở hữu' },
    show: 'Hiện mật khẩu',
    run: 'Mở khoá PDF',
    running: 'Đang gỡ mật khẩu…',
    fallbackTitle: 'Phương án dự phòng: chuyển thành PDF dạng ảnh',
    fallbackText:
      'Mỗi trang sẽ được vẽ lại thành ảnh (150 DPI) rồi ghép thành PDF mới không mật khẩu. Nhược điểm: chữ không còn bôi đen, sao chép hay tìm kiếm được; liên kết và biểu mẫu bị mất; file có thể lớn hơn.',
    fallbackRun: 'Tạo PDF dạng ảnh',
    rendering: 'Đang vẽ trang {n}/{total}…',
    summary: 'Đã gỡ mật khẩu · {pages} trang · {size}',
    summaryImage: 'PDF dạng ảnh không mật khẩu · {pages} trang · {size}',
    suffix: '-da-mo-khoa',
  },
  en: {
    dropTitle: 'Drop the password-protected PDF here',
    checking: 'Checking the file…',
    notice: 'This tool does NOT guess or crack passwords. You need to know the password and have the right to remove it.',
    none: 'This file has no password or restrictions — you can use it as is.',
    password: 'This file needs a password to open. Enter it to create a copy without a password.',
    ownerOnly:
      'This file opens without a password but is restricted (printing, copying or editing) by an owner password. Enter the owner password to remove the restrictions.',
    field: { password: 'Open password', ownerOnly: 'Owner password' },
    show: 'Show password',
    run: 'Unlock PDF',
    running: 'Removing password…',
    fallbackTitle: 'Fallback: convert to an image-based PDF',
    fallbackText:
      'Each page is redrawn as an image (150 DPI) and combined into a new PDF without a password. Downside: text can no longer be selected, copied or searched; links and forms are lost; the file may be larger.',
    fallbackRun: 'Create image PDF',
    rendering: 'Rendering page {n} of {total}…',
    summary: 'Password removed · {pages} pages · {size}',
    summaryImage: 'Image-based PDF without password · {pages} pages · {size}',
    suffix: '-unlocked',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const [file, setFile] = useState<{ file: File; buffer: ArrayBuffer } | null>(null);
  const [probe, setProbe] = useState<ProbeResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [label, setLabel] = useState('');
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number; image: boolean } | null>(null);
  const token = useRef(0);

  const reset = () => {
    token.current++;
    setFile(null);
    setProbe(null);
    setPassword('');
    setFallback(false);
    setResult(null);
    setOpenError(null);
    job.setError(null);
  };

  const onFiles = async (files: CheckedFile[]) => {
    const f = files[0];
    if (!f) return;
    reset();
    const my = ++token.current;
    setChecking(true);
    try {
      const buffer = await f.file.arrayBuffer();
      const copy = buffer.slice(0);
      const r = await runKitTask({ op: 'probe', file: copy }, [copy]);
      if (my !== token.current) return;
      setFile({ file: f.file, buffer });
      setProbe(r.probe ?? 'password');
    } catch (e) {
      if (my === token.current) setOpenError(describeKitError(e, locale, f.file.name));
    } finally {
      if (my === token.current) setChecking(false);
    }
  };

  const unlock = async () => {
    if (!file || !password) return;
    setFallback(false);
    setLabel(L.running);
    let failed = false;
    const res = await job.run(async (onProgress) => {
      const buf = file.buffer.slice(0);
      try {
        return await runKitTask({ op: 'unlock', file: buf, password }, [buf], { onProgress });
      } catch (e) {
        if ((e as { code?: string })?.code === 'unlockFailed') failed = true;
        throw e;
      }
    }, file.file.name);
    if (failed) setFallback(true);
    if (res) {
      setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(file.file.name, L.suffix, 'pdf'), pages: res.pages, image: false });
      setPassword('');
    }
  };

  const rasterize = async () => {
    if (!file) return;
    const res = await job.run(async (onProgress) => {
      const doc = await openPdfjsWithPassword(file.buffer, password);
      const pages: ImagePageInput[] = [];
      try {
        for (let i = 1; i <= doc.numPages; i++) {
          setLabel(fmt(L.rendering, { n: i, total: doc.numPages }));
          const page = await doc.getPage(i);
          try {
            const { width, height } = pageSizePt(page);
            const size = fitRenderSize(width, height, 150);
            const canvas = await renderPageToCanvas(page, size.scale);
            try {
              const blob = await canvasBlob(canvas, 'image/jpeg', 0.88);
              pages.push({ bytes: await blob.arrayBuffer(), format: 'jpeg', place: { pageW: width, pageH: height, x: 0, y: 0, w: width, h: height } });
            } finally {
              releaseCanvas(canvas);
            }
          } finally {
            page.cleanup();
          }
          onProgress((i / doc.numPages) * 0.7);
          await yieldToUI();
        }
      } finally {
        void closePdf(doc);
      }
      setLabel(L.running);
      return runPdfTask({ op: 'images', pages }, pages.map((p) => p.bytes), { onProgress: (v) => onProgress(0.7 + v * 0.3) });
    }, file.file.name);
    if (res) {
      setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(file.file.name, L.suffix, 'pdf'), pages: res.pages, image: true });
      setPassword('');
    }
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(result.image ? L.summaryImage : L.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
    );
  }

  if (!file) {
    return (
      <div class="space-y-4">
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>{L.notice}</span>
        </p>
        <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={checking} error={openError} onFiles={onFiles} />
        {checking && <p class="hint">{L.checking}</p>}
      </div>
    );
  }

  return (
    <div class="space-y-5">
      <div class="card flex items-center gap-3 p-3">
        <span class="tone-pdf flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
          <Icon name="lock" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold" title={file.file.name}>
            {file.file.name}
          </p>
          <p class="text-muted text-sm">{formatBytes(file.file.size, locale)}</p>
        </div>
        <button type="button" class="btn-ghost btn-sm shrink-0" onClick={reset} disabled={job.busy}>
          {P.changeFile}
        </button>
      </div>

      {probe === 'none' ? (
        <p class="alert-success">
          <Icon name="check" class="mt-0.5 shrink-0" />
          <span>{L.none}</span>
        </p>
      ) : (
        <form
          class="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void unlock();
          }}
        >
          <p class="alert-info">
            <Icon name="info" class="mt-0.5 shrink-0" />
            <span>{probe === 'ownerOnly' ? L.ownerOnly : L.password}</span>
          </p>
          <div class="max-w-md">
            <label class="label" for="ul-pass">
              {L.field[probe === 'ownerOnly' ? 'ownerOnly' : 'password']}
            </label>
            <input
              id="ul-pass"
              class="field"
              type={(show ? 'text' : 'password') as 'text'}
              autocomplete="current-password"
              spellcheck={false}
              value={password}
              onInput={(e) => setPassword(e.currentTarget.value)}
            />
            <label class="check mt-1">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.currentTarget.checked)} />
              <span>{L.show}</span>
            </label>
          </div>
          <button type="submit" class="btn-primary w-full sm:w-auto" disabled={job.busy || !password}>
            <Icon name="pd-unlock" />
            {job.busy && !fallback ? L.running : L.run}
          </button>
          {job.busy && <ProgressBar value={job.progress} label={label || L.running} />}
          <ErrorMessage messages={job.error} />
          {fallback && probe === 'password' && (
            <div class="card space-y-3 p-4">
              <p class="font-semibold">{L.fallbackTitle}</p>
              <p class="text-sm">{L.fallbackText}</p>
              <button type="button" class="btn-secondary" onClick={rasterize} disabled={job.busy || !password}>
                <Icon name="pdf-image" />
                {L.fallbackRun}
              </button>
            </div>
          )}
        </form>
      )}
      <p class="hint">{L.notice}</p>
      <p class="hint">{P.privacy}</p>
    </div>
  );
}
