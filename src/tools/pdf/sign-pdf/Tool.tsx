/**
 * Ký tên PDF (chữ ký hình ảnh): tạo chữ ký (vẽ / gõ / tải ảnh), bấm lên trang để đặt, kéo để di chuyển,
 * kéo góc để đổi cỡ; đặt nhiều lần trên nhiều trang; thêm ngày ký. Lưu: chữ ký được vẽ thẳng vào nội dung
 * trang (làm phẳng) bằng pdf-lib trong Web Worker. KHÔNG phải chữ ký số (chứng thư số).
 */
import { useEffect, useState } from 'preact/hooks';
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
import { loadFonts } from '@/lib/pdf-kit/fonts';
import type { PngImage } from '@/lib/pdf-kit/image';
import { PagePlacer, type PlacedItem } from '@/lib/pdf-kit/PagePlacer';
import { TextItemPanel, TextItemView, toStampText, type TextItem } from '@/lib/pdf-kit/TextItems';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { PdfDrop, useJob } from '@/lib/pdf-kit/ui';
import { formatToday } from '../add-text-pdf/logic';
import { SignatureMaker } from './SignatureMaker';
import { compactImages, initialPlacement } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần ký vào đây',
    notice:
      'Đây là chữ ký HÌNH ẢNH (giống ký tay rồi scan), không phải chữ ký số dùng chứng thư số (USB token, ký số từ xa). Hồ sơ yêu cầu chữ ký số có giá trị pháp lý thì cần dùng phần mềm ký số của nhà cung cấp.',
    step1: '1. Tạo chữ ký',
    step2: '2. Đặt chữ ký lên trang',
    yours: 'Chữ ký của bạn',
    selectSig: 'Chọn chữ ký {n} để đặt',
    removeSig: 'Xoá chữ ký {n}',
    newSig: 'Tạo thêm chữ ký',
    placeHint: 'Bấm vào trang để đặt chữ ký đang chọn. Kéo để di chuyển, kéo chấm tròn ở góc để đổi cỡ.',
    noSig: 'Tạo chữ ký ở bước 1 trước, rồi bấm lên trang để đặt.',
    addDate: 'Thêm ngày ký',
    signature: 'Chữ ký',
    placed: 'Đã đặt {count} chữ ký/ngày trên {pages} trang.',
    nothing: 'Chưa đặt chữ ký nào lên trang.',
    run: 'Lưu PDF đã ký',
    running: 'Đang lưu…',
    summary: 'Đã ký {count} vị trí · {size}',
    suffix: '-da-ky',
  },
  en: {
    dropTitle: 'Drop the PDF to sign here',
    notice:
      'This is a VISUAL signature (like signing on paper and scanning), not a digital signature backed by a certificate. If a document requires a legally recognised digital signature, use your certificate provider’s signing software.',
    step1: '1. Create your signature',
    step2: '2. Place it on the page',
    yours: 'Your signatures',
    selectSig: 'Select signature {n} to place',
    removeSig: 'Delete signature {n}',
    newSig: 'Create another signature',
    placeHint: 'Click on the page to place the selected signature. Drag to move; drag the corner dot to resize.',
    noSig: 'Create a signature in step 1 first, then click on the page to place it.',
    addDate: 'Add date',
    signature: 'Signature',
    placed: '{count} signatures/dates placed on {pages} pages.',
    nothing: 'No signature placed yet.',
    run: 'Save signed PDF',
    running: 'Saving…',
    summary: 'Signed in {count} places · {size}',
    suffix: '-signed',
  },
} as const;

type ImgItem = PlacedItem & { kind: 'img'; img: number };
type Item = ImgItem | TextItem;

let nextId = 1;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const K = KIT_T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [sigs, setSigs] = useState<(PngImage | null)[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [making, setMaking] = useState(true);
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; count: number } | null>(null);

  useEffect(() => {
    setItems([]);
    setPage(0);
  }, [pdf]);
  useEffect(() => () => sigs.forEach((s) => s && URL.revokeObjectURL(s.url)), []);

  const reset = () => {
    clear();
    setResult(null);
    job.setError(null);
  };

  const addSig = (img: PngImage) => {
    setSigs((s) => [...s, img]);
    setActive(sigs.length);
    setMaking(false);
  };
  const removeSig = (i: number) => {
    const s = sigs[i];
    if (s) URL.revokeObjectURL(s.url);
    setSigs((list) => list.map((v, j) => (j === i ? null : v)));
    setItems((list) => list.filter((it) => !(it.kind === 'img' && it.img === i)));
    if (active === i) setActive(null);
  };

  const sel = items.find((i) => i.id === selected);
  const patch = (id: number, p: Partial<Item>) => setItems((list) => list.map((it) => (it.id === id ? ({ ...it, ...p } as Item) : it)));

  const run = async () => {
    if (!pdf || !items.length) return;
    const imgs = items.filter((i): i is ImgItem => i.kind === 'img');
    const texts = items.filter((i): i is TextItem => i.kind === 'text' && !!i.text.trim());
    const { order, map } = compactImages(imgs.map((i) => i.img));
    const res = await job.run(async (onProgress) => {
      const loaded = texts.length ? await loadFonts({ regular: true, bold: texts.some((t) => t.bold) }) : { fonts: {}, transfer: [] };
      const images = order.map((i) => sigs[i]!.bytes.slice(0));
      const buf = pdf.buffer.slice(0);
      return runKitTask(
        {
          op: 'stamp',
          file: buf,
          fonts: loaded.fonts,
          images,
          imgs: imgs.map((i) => ({ page: i.page, img: map.get(i.img)!, x: i.x, y: i.y, w: i.w, h: i.h })),
          texts: texts.map(toStampText),
        },
        [buf, ...loaded.transfer, ...images],
        { onProgress },
      );
    }, pdf.file.name);
    if (res) setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), count: imgs.length + texts.length });
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { count: result.count, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
    );
  }

  const notice = (
    <p class="alert-info">
      <Icon name="info" class="mt-0.5 shrink-0" />
      <span>{L.notice}</span>
    </p>
  );

  if (!pdf) {
    return (
      <div class="space-y-4">
        <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />
        {notice}
      </div>
    );
  }

  const usable = sigs.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  const pagesUsed = new Set(items.map((i) => i.page)).size;

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />
      {notice}

      <section class="space-y-3">
        <h2 class="text-lg font-bold">{L.step1}</h2>
        {usable.length > 0 && (
          <div class="space-y-2">
            <p class="label">{L.yours}</p>
            <ul class="flex flex-wrap gap-2">
              {usable.map((i, k) => (
                <li key={i} class={`card checker relative flex h-20 w-36 items-center justify-center p-1 ${active === i ? 'ring-primary ring-2' : ''}`}>
                  <button
                    type="button"
                    class="flex h-full w-full items-center justify-center"
                    aria-pressed={active === i}
                    aria-label={fmt(L.selectSig, { n: k + 1 })}
                    onClick={() => setActive(i)}
                  >
                    <img src={sigs[i]!.url} alt="" class="max-h-full max-w-full object-contain" />
                  </button>
                  <button
                    type="button"
                    class="bg-surface absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full border shadow"
                    aria-label={fmt(L.removeSig, { n: k + 1 })}
                    onClick={() => removeSig(i)}
                  >
                    <Icon name="x" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {making || !usable.length ? (
          <div class="card p-4">
            <SignatureMaker locale={locale} toolId={toolId} onCreate={addSig} />
          </div>
        ) : (
          <button type="button" class="btn-secondary btn-sm" onClick={() => setMaking(true)}>
            <Icon name="plus" size={18} />
            {L.newSig}
          </button>
        )}
      </section>

      <section class="space-y-3">
        <h2 class="text-lg font-bold">{L.step2}</h2>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn-secondary btn-sm"
            onClick={() => {
              const id = nextId++;
              setItems((l) => [
                ...l,
                { id, kind: 'text', page, x: 0.6, y: 0.85, w: 0, h: 0, text: formatToday(locale), size: 12, color: '#111827', bold: false },
              ]);
              setSelected(id);
            }}
          >
            <Icon name="calendar" size={18} />
            {L.addDate}
          </button>
        </div>
        {!usable.length && <p class="hint">{L.noSig}</p>}
        <div class="grid gap-4 lg:grid-cols-[1fr_18rem]">
          <PagePlacer<Item>
            locale={locale}
            doc={pdf.doc}
            pageCount={pdf.pages}
            page={page}
            onPage={(n) => setPage(Math.max(0, Math.min(pdf.pages - 1, n)))}
            items={items}
            onItems={setItems}
            selected={selected}
            onSelect={setSelected}
            hint={L.placeHint}
            disabled={job.busy}
            itemLabel={(it) => (it.kind === 'img' ? L.signature : it.text)}
            renderItem={(it, k) =>
              it.kind === 'img' ? (
                <img src={sigs[it.img]?.url} alt="" class="pointer-events-none block h-full w-full" draggable={false} />
              ) : (
                <TextItemView item={it} ptToPx={k} />
              )
            }
            resizable={(it) => it.kind === 'img'}
            keepAspect={() => true}
            autoSize={(it) => it.kind === 'text'}
            onPlace={(fx, fy, pg) => {
              const s = active != null ? sigs[active] : null;
              if (!s || active == null) return;
              const r = initialPlacement(fx, fy, s.width, s.height, pg.w, pg.h);
              const id = nextId++;
              setItems((l) => [...l, { id, kind: 'img', page, img: active, ...r }]);
              setSelected(id);
            }}
          />
          <div class="space-y-3">
            {sel?.kind === 'text' && (
              <TextItemPanel
                locale={locale}
                item={sel}
                onChange={(p) => patch(sel.id, p)}
                onRemove={() => {
                  setItems((l) => l.filter((i) => i.id !== sel.id));
                  setSelected(null);
                }}
              />
            )}
            {sel?.kind === 'img' && (
              <button
                type="button"
                class="btn-secondary btn-sm text-error"
                onClick={() => {
                  setItems((l) => l.filter((i) => i.id !== sel.id));
                  setSelected(null);
                }}
              >
                <Icon name="trash" size={18} />
                {K.remove}
              </button>
            )}
          </div>
        </div>
      </section>

      <div class="space-y-3" aria-live="polite">
        <p class="text-sm">{items.length ? fmt(L.placed, { count: items.length, pages: pagesUsed }) : L.nothing}</p>
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy || !items.length} onClick={run}>
          <Icon name="pd-sign" />
          {job.busy ? L.running : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
