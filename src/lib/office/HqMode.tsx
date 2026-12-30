/**
 * Khối "Chất lượng cao (LibreOffice)" dùng chung cho Word/Excel/PowerPoint sang PDF.
 * - Chỉ đề nghị khi loUnsupportedReason() === null; nếu không, hiện một dòng gợi ý nhỏ giải thích lý do
 *   (file định dạng cũ thì hiện hướng dẫn lưu lại định dạng mới).
 * - Lần đầu: hỏi xác nhận kèm cảnh báo dung lượng tải, RAM, thời gian khởi động.
 * - Thanh tiến độ cho giai đoạn tải/khởi động và chuyển đổi; lỗi (hết RAM, worker chết) → câu dễ hiểu.
 * - Kết quả hiển thị bằng ResultCard.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { FileKind, Locale } from '@/tools/registry';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { ProgressBar } from '@/ui/ProgressBar';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { withExtension } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import {
  convertWithLibreOffice,
  loInputFromKind,
  loReady,
  loUnsupportedReason,
  LO_DOWNLOAD_MB,
  type LoProgress,
} from './lo';
import { LEGACY_LABEL, MODERN_OF, OFFICE_T } from './strings';
import type { RenderOfficeResult } from './OfficeTool';

interface Props {
  locale: Locale;
  file: File;
  kind: FileKind;
  /** File định dạng cũ: chế độ này là cách DUY NHẤT → hiện nổi bật, không hỏi "bố cục chưa giống". */
  legacy?: boolean;
  onReset: () => void;
  /** Thay ResultCard PDF mặc định (VD xuất ảnh từ PDF của LibreOffice). */
  renderResult?: RenderOfficeResult;
}

type State =
  | { s: 'offer' }
  | { s: 'confirm' }
  | { s: 'run'; p: LoProgress }
  | { s: 'done'; blob: Blob; pages: number | null }
  | { s: 'error'; msg: string };

/** Đếm số trang PDF (nhẹ, không cần pdf.js). */
async function countPdfPages(bytes: Uint8Array): Promise<number | null> {
  try {
    const { PDFDocument } = await import('@cantoo/pdf-lib');
    const doc = await PDFDocument.load(bytes, {
      updateMetadata: false,
      ignoreEncryption: true,
      throwOnInvalidObject: false,
    });
    return doc.getPageCount();
  } catch {
    return null;
  }
}

function describeLoError(e: unknown, locale: Locale, legacy: boolean, loaded: boolean): string {
  const H = OFFICE_T[locale].hq;
  const msg = String((e as { message?: unknown })?.message ?? e ?? '');
  if (e instanceof RangeError || /memory|oom|allocation|abort|worker|terminated|crash/i.test(msg))
    return H.memory;
  if (/password|encrypt/i.test(msg)) return OFFICE_T[locale].errors.encrypted;
  if (!loaded && /fetch|network|load|404|failed to/i.test(msg)) return H.loadFailed;
  return legacy ? H.failedLegacy : H.failed;
}

export function HqMode({ locale, file, kind, legacy = false, onReset, renderResult }: Props) {
  const L = OFFICE_T[locale];
  const H = L.hq;
  const reason = useMemo(() => loUnsupportedReason(), []);
  const input = loInputFromKind(kind);
  const [st, setSt] = useState<State>({ s: 'offer' });
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  // File khác → về trạng thái ban đầu
  useEffect(() => setSt({ s: 'offer' }), [file]);

  if (!input) return null;

  if (reason) {
    if (legacy)
      return (
        <div class="alert-warning">
          <Icon name="alert" class="mt-0.5 shrink-0" />
          <div class="min-w-0 space-y-1">
            <p class="font-semibold">{fmt(L.legacy, { type: LEGACY_LABEL[kind] ?? kind })}</p>
            <p>{fmt(L.legacyNoHq, { reason: H.reasons[reason], modern: MODERN_OF[kind] ?? '' })}</p>
          </div>
        </div>
      );
    return <p class="hint">{fmt(H.unavailable, { reason: H.reasons[reason] })}</p>;
  }

  const run = async () => {
    let loaded = loReady();
    setSt({ s: 'run', p: { phase: loaded ? 'convert' : 'load', value: loaded ? undefined : 0 } });
    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const out = await convertWithLibreOffice(data, input, file.name, (p) => {
        if (p.phase === 'convert') loaded = true;
        if (alive.current) setSt({ s: 'run', p });
      });
      const pages = await countPdfPages(out);
      if (!alive.current) return;
      setSt({ s: 'done', blob: new Blob([out as BlobPart], { type: 'application/pdf' }), pages });
    } catch (e) {
      if (alive.current) setSt({ s: 'error', msg: describeLoError(e, locale, legacy, loaded) });
    }
  };

  const start = () => (loReady() ? void run() : setSt({ s: 'confirm' }));

  return (
    <section class={legacy ? 'space-y-3' : 'border-line space-y-3 border-t pt-4'} aria-label={H.title}>
      {legacy && (
        <div class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <div class="min-w-0 space-y-1">
            <p class="font-semibold">{fmt(L.legacy, { type: LEGACY_LABEL[kind] ?? kind })}</p>
            <p>{fmt(L.legacyHq, { modern: MODERN_OF[kind] ?? '' })}</p>
          </div>
        </div>
      )}

      {st.s === 'offer' && (
        <div class="space-y-1">
          <button type="button" class={legacy ? 'btn-primary' : 'btn-secondary'} onClick={start}>
            <Icon name="star" />
            {legacy ? H.offerPrimary : H.offer}
          </button>
          <p class="hint">{H.intro}</p>
        </div>
      )}

      {st.s === 'confirm' && (
        <div class="card space-y-3 p-4">
          <div class="alert-warning">
            <Icon name="alert" class="mt-0.5 shrink-0" />
            <div class="min-w-0">
              <p class="font-semibold">{H.warnTitle}</p>
              <ul class="mt-1 list-disc space-y-1 pl-4">
                <li>{fmt(H.warnDownload, { mb: LO_DOWNLOAD_MB })}</li>
                <li>{H.warnRam}</li>
                <li>{H.warnTime}</li>
                <li>{H.warnPrivacy}</li>
              </ul>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn-primary" onClick={() => void run()}>
              {H.start}
            </button>
            <button type="button" class="btn-secondary" onClick={() => setSt({ s: 'offer' })}>
              {H.cancel}
            </button>
          </div>
        </div>
      )}

      {st.s === 'run' && (
        <ProgressBar
          value={st.p.phase === 'load' ? st.p.value : undefined}
          label={st.p.phase === 'load' ? H.loading : H.convertingHq}
        />
      )}

      {st.s === 'error' && (
        <div class="space-y-2">
          <ErrorMessage messages={st.msg} />
          <button type="button" class="btn-secondary" onClick={start}>
            <Icon name="refresh" />
            {H.retry}
          </button>
        </div>
      )}

      {st.s === 'done' && renderResult && renderResult({ blob: st.blob, pages: st.pages, mode: 'hq', file, onReset })}

      {st.s === 'done' && !renderResult && (
        <ResultCard
          locale={locale}
          blob={st.blob}
          filename={withExtension(file.name, 'pdf')}
          summary={
            st.pages != null
              ? fmt(H.summary, { pages: st.pages, size: formatBytes(st.blob.size, locale) })
              : formatBytes(st.blob.size, locale)
          }
          onReset={onReset}
        />
      )}
    </section>
  );
}
