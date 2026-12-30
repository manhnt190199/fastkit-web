/**
 * Tách trang chẵn/lẻ (in hai mặt thủ công), đảo thứ tự trang, hoặc xen kẽ hai file scan mặt trước/mặt sau.
 * Một file: dùng thao tác reorder của worker PDF dùng chung. Hai file: thao tác 'interleave' của bộ công cụ.
 */
import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt, t } from '@/i18n';
import { runPdfTask, pdfBlob } from '@/lib/pdf/client';
import { countPages } from '@/lib/pdf/pdfjs';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { runKitTask } from '@/lib/pdf-kit/client';
import { useStoredOpts, pick, bool } from '@/lib/pdf-kit/useStoredOpts';
import { PdfDrop, useJob } from '@/lib/pdf-kit/ui';
import { interleaveOrder, selectPages, type OddEvenMode } from './logic';

const MODES: OddEvenMode[] = ['odd', 'even', 'evenReverse', 'reverse', 'interleave'];

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF vào đây',
    mode: 'Bạn muốn',
    modes: {
      odd: 'Lấy trang lẻ (1, 3, 5…)',
      even: 'Lấy trang chẵn (2, 4, 6…)',
      evenReverse: 'Trang chẵn, thứ tự ngược',
      reverse: 'Đảo ngược toàn bộ thứ tự',
      interleave: 'Xen kẽ 2 file scan (mặt trước + mặt sau)',
    },
    hints: {
      odd: 'In mặt thứ nhất khi in hai mặt thủ công.',
      even: 'In mặt thứ hai sau khi lật xấp giấy (dùng khi máy in nhả giấy úp mặt xuống).',
      evenReverse: 'In mặt thứ hai khi máy in nhả giấy ngửa mặt lên: in ngược để không phải xếp lại giấy.',
      reverse: 'Trang cuối lên đầu — hữu ích khi file scan bị ngược thứ tự.',
      interleave:
        'Scan mặt trước của cả xấp thành file 1, lật xấp giấy scan mặt sau thành file 2. Công cụ ghép xen kẽ: trước 1, sau 1, trước 2, sau 2…',
    },
    duplexTip: 'Mẹo in hai mặt: nếu tài liệu có số trang lẻ, mặt sau của tờ cuối sẽ trống — đừng quên bỏ thêm tờ đó vào khi in lượt hai.',
    front: 'File mặt trước',
    back: 'File mặt sau',
    chooseFront: 'Chọn file mặt trước',
    chooseBack: 'Chọn file mặt sau',
    reverseBack: 'File mặt sau được scan theo thứ tự ngược (trang cuối là mặt sau của tờ đầu tiên)',
    reverseHint: 'Thường gặp khi lật cả xấp giấy rồi đưa vào khay scan.',
    willHave: 'Kết quả: {count} trang.',
    order: 'Thứ tự: {list}',
    mismatch: 'Hai file có số trang khác nhau ({a} và {b}); trang dư sẽ được nối vào cuối.',
    empty: 'Chế độ này không có trang nào (file chỉ có 1 trang?).',
    run: 'Tạo PDF',
    running: 'Đang xử lý…',
    summary: '{pages} trang · {size}',
    suffix: { odd: '-trang-le', even: '-trang-chan', evenReverse: '-trang-chan-nguoc', reverse: '-dao-nguoc', interleave: '-xen-ke' },
  },
  en: {
    dropTitle: 'Drop the PDF here',
    mode: 'You want to',
    modes: {
      odd: 'Extract odd pages (1, 3, 5…)',
      even: 'Extract even pages (2, 4, 6…)',
      evenReverse: 'Even pages, reversed',
      reverse: 'Reverse the page order',
      interleave: 'Interleave 2 scans (fronts + backs)',
    },
    hints: {
      odd: 'Print the first side when doing manual duplex printing.',
      even: 'Print the second side after flipping the stack (printers that output face down).',
      evenReverse: 'Print the second side on printers that output face up, so you do not have to re-sort the paper.',
      reverse: 'Last page first — handy when a scan came out in reverse order.',
      interleave: 'Scan all fronts into file 1, flip the stack and scan the backs into file 2. Pages are merged front 1, back 1, front 2, back 2…',
    },
    duplexTip: 'Duplex tip: if the document has an odd number of pages, the back of the last sheet is blank — remember to put that sheet back in for the second pass.',
    front: 'Fronts file',
    back: 'Backs file',
    chooseFront: 'Choose the fronts file',
    chooseBack: 'Choose the backs file',
    reverseBack: 'The backs were scanned in reverse order (the last page is the back of the first sheet)',
    reverseHint: 'Typical when you flip the whole stack and feed it back into the scanner.',
    willHave: 'Result: {count} pages.',
    order: 'Order: {list}',
    mismatch: 'The files have different page counts ({a} and {b}); extra pages are appended at the end.',
    empty: 'This option has no pages (does the file have only 1 page?).',
    run: 'Create PDF',
    running: 'Processing…',
    summary: '{pages} pages · {size}',
    suffix: { odd: '-odd', even: '-even', evenReverse: '-even-reversed', reverse: '-reversed', interleave: '-interleaved' },
  },
} as const;

interface Side {
  file: File;
  buffer: ArrayBuffer;
  pages: number;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<{ mode: OddEvenMode; reverseBack: boolean }>('odd-even-pdf:opts', (v) => ({
    mode: pick(v.mode, MODES, 'odd'),
    reverseBack: bool(v.reverseBack, true),
  }));
  const [front, setFront] = useState<Side | null>(null);
  const [back, setBack] = useState<Side | null>(null);
  const [sideError, setSideError] = useState<string | null>(null);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number } | null>(null);

  const reset = () => {
    clear();
    setFront(null);
    setBack(null);
    setResult(null);
    job.setError(null);
  };

  const loadSide = async (files: CheckedFile[], setter: (s: Side) => void) => {
    const f = files[0];
    if (!f) return;
    setSideError(null);
    try {
      const buffer = await f.file.arrayBuffer();
      setter({ file: f.file, buffer, pages: await countPages(buffer) });
    } catch (e) {
      setSideError(describePdfError(e, locale, f.file.name));
    }
  };

  const modeSeg = (
    <fieldset class="space-y-2">
      <legend class="label">{L.mode}</legend>
      <div class="grid gap-2 sm:grid-cols-2">
        {MODES.map((m) => (
          <label
            key={m}
            class={`card flex min-h-11 cursor-pointer items-center gap-2 p-3 text-sm font-semibold has-[:focus-visible]:outline-2 ${o.mode === m ? 'ring-primary bg-primary-soft ring-2' : ''}`}
          >
            <input type="radio" name="oe-mode" class="accent-primary h-4 w-4" checked={o.mode === m} onChange={() => set({ mode: m })} />
            {L.modes[m]}
          </label>
        ))}
      </div>
      <p class="hint">{L.hints[o.mode]}</p>
    </fieldset>
  );

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
    );
  }

  // ── Xen kẽ hai file ──
  if (o.mode === 'interleave') {
    const ready = front && back;
    const order = ready ? interleaveOrder(front.pages, back.pages, o.reverseBack) : [];
    const sample = order
      .slice(0, 8)
      .map((p) => `${p.src === 0 ? (locale === 'vi' ? 'T' : 'F') : locale === 'vi' ? 'S' : 'B'}${p.index + 1}`)
      .join(', ');
    const run = async () => {
      if (!front || !back) return;
      const res = await job.run(async (onProgress) => {
        const a = front.buffer.slice(0);
        const b = back.buffer.slice(0);
        return runKitTask({ op: 'interleave', front: a, back: b, reverseBack: o.reverseBack }, [a, b], { onProgress });
      }, front.file.name);
      if (res) setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(front.file.name, L.suffix.interleave, 'pdf'), pages: res.pages });
    };
    const side = (label: string, choose: string, s: Side | null, setter: (s: Side) => void) => (
      <div class="card space-y-2 p-3">
        <p class="label">{label}</p>
        {s && (
          <p class="text-sm">
            <span class="font-semibold break-all">{s.file.name}</span> · {fmt(t(locale).ui.pages, { count: s.pages })}
          </p>
        )}
        <Dropzone locale={locale} accept={['pdf']} toolId={toolId} compact title={choose} onFiles={(f) => loadSide(f, setter)} disabled={job.busy} />
      </div>
    );
    return (
      <div class="space-y-5">
        {modeSeg}
        <div class="grid gap-3 sm:grid-cols-2">
          {side(L.front, L.chooseFront, front, setFront)}
          {side(L.back, L.chooseBack, back, setBack)}
        </div>
        <ErrorMessage messages={sideError} />
        <label class="check">
          <input type="checkbox" checked={o.reverseBack} onChange={(e) => set({ reverseBack: e.currentTarget.checked })} />
          <span>{L.reverseBack}</span>
        </label>
        <p class="hint">{L.reverseHint}</p>
        {ready && (
          <div class="space-y-1 text-sm" aria-live="polite">
            <p class="font-semibold">{fmt(L.willHave, { count: order.length })}</p>
            <p class="text-muted">{fmt(L.order, { list: sample + (order.length > 8 ? '…' : '') })}</p>
            {front.pages !== back.pages && <p class="alert-warning">{fmt(L.mismatch, { a: front.pages, b: back.pages })}</p>}
          </div>
        )}
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy || !ready} onClick={run}>
          <Icon name="pd-odd-even" />
          {job.busy ? L.running : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    );
  }

  // ── Một file ──
  if (!pdf) {
    return (
      <div class="space-y-5">
        {modeSeg}
        <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />
      </div>
    );
  }

  const mode = o.mode;
  const order = selectPages(pdf.pages, mode);
  const run = async () => {
    if (!order.length) return;
    const res = await job.run(async (onProgress) => {
      const buf = pdf.buffer.slice(0);
      return runPdfTask({ op: 'reorder', file: buf, order }, [buf], { onProgress });
    }, pdf.file.name);
    if (res) setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix[mode], 'pdf'), pages: res.pages });
  };

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />
      {modeSeg}
      <div class="space-y-3" aria-live="polite">
        {order.length ? (
          <>
            <p class="text-sm font-semibold">{fmt(L.willHave, { count: order.length })}</p>
            <p class="text-muted text-sm">
              {fmt(L.order, {
                list:
                  order
                    .slice(0, 12)
                    .map((i) => i + 1)
                    .join(', ') + (order.length > 12 ? '…' : ''),
              })}
            </p>
          </>
        ) : (
          <p class="alert-warning">{L.empty}</p>
        )}
        {(mode === 'odd' || mode === 'even' || mode === 'evenReverse') && pdf.pages % 2 === 1 && <p class="hint">{L.duplexTip}</p>}
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy || !order.length} onClick={run}>
          <Icon name="pd-odd-even" />
          {job.busy ? L.running : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
