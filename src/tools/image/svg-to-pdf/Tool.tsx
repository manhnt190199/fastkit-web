import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { FileList, moveItem } from '@/ui/FileList';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { DownloadButton } from '@/ui/DownloadButton';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { formatBytes, formatNumber } from '@/lib/format';
import { downloadBlob } from '@/lib/download';
import { makeZip } from '@/lib/zip';
import { withExtension } from '@/lib/security/filename';
import { LIMITS } from '@/config/limits';
import { Seg, useStoredOptions } from '@/lib/image/controls';
import { NumberField } from '@/lib/image-kit/ui';
import { sanitizeOptions, sizeMm, type Orientation, type OutputMode, type PageSize, type PdfOptions } from './logic';
import { SvgError } from './sanitize';
import { buildPdf, prepareSvg, type PreparedSvg } from './pdf';

const ACCEPT: FileKind[] = ['svg'];
const MAX_SVG_BYTES = 20 * 1024 * 1024;

const T = {
  vi: {
    drop: 'Thả một hoặc nhiều file SVG vào đây',
    add: 'Thêm SVG',
    reading: 'Đang đọc SVG…',
    files: 'File SVG ({n})',
    clear: 'Bỏ tất cả',
    meta: '{w} × {h} mm',
    textTag: 'có chữ',
    invalid: '“{name}” không phải SVG hợp lệ (lỗi cú pháp XML hoặc không có thẻ <svg>).',
    page: 'Khổ trang',
    fit: 'Theo kích thước SVG',
    orientation: 'Hướng giấy',
    auto: 'Tự động',
    portrait: 'Dọc',
    landscape: 'Ngang',
    margin: 'Lề (mm)',
    fitHint: 'Mỗi trang PDF có đúng kích thước của SVG.',
    paperHint: 'SVG được co giãn vừa khổ giấy trong lề, giữ nguyên tỉ lệ và căn giữa.',
    output: 'Xuất ra',
    merge: 'Gộp thành một PDF',
    separate: 'Mỗi SVG một PDF',
    text: 'Có SVG chứa chữ (thẻ <text>). PDF dùng phông chữ chuẩn nên phông riêng sẽ bị thay và chữ có dấu tiếng Việt có thể hiển thị sai. Để chắc chắn, hãy chuyển chữ thành đường (Create Outlines / Object to Path) trong phần mềm thiết kế trước.',
    guessed: 'Một số SVG không khai báo kích thước (width/height/viewBox) nên dùng mặc định 300 × 150 px.',
    safe: 'SVG được làm sạch trước khi chuyển: bỏ script, liên kết và tài nguyên bên ngoài. Không có gì được tải từ mạng.',
    create: 'Tạo PDF',
    progress: 'Đang tạo PDF {i}/{n}…',
    done: 'Đã tạo {n} file PDF.',
    doneOne: 'Đã tạo PDF · {pages} trang · {size}',
    zip: 'svg-sang-pdf.zip',
    merged: 'svg-gop.pdf',
    private: 'File được xử lý ngay trên trình duyệt, không tải lên máy chủ.',
  },
  en: {
    drop: 'Drop one or more SVG files here',
    add: 'Add SVG',
    reading: 'Reading SVG…',
    files: 'SVG files ({n})',
    clear: 'Remove all',
    meta: '{w} × {h} mm',
    textTag: 'has text',
    invalid: '“{name}” is not a valid SVG (XML syntax error or no <svg> element).',
    page: 'Page size',
    fit: 'Same as SVG',
    orientation: 'Orientation',
    auto: 'Auto',
    portrait: 'Portrait',
    landscape: 'Landscape',
    margin: 'Margin (mm)',
    fitHint: 'Each PDF page matches the size of its SVG.',
    paperHint: 'The SVG is scaled to fit the paper inside the margins, keeping its proportions, centred.',
    output: 'Output',
    merge: 'One combined PDF',
    separate: 'One PDF per SVG',
    text: 'Some SVGs contain text (<text> elements). The PDF uses standard fonts, so custom fonts are replaced and accented or non-Latin characters may display incorrectly. To be safe, convert text to outlines (Create Outlines / Object to Path) in your design app first.',
    guessed: 'Some SVGs declare no size (width/height/viewBox), so the 300 × 150 px default is used.',
    safe: 'SVGs are cleaned before conversion: scripts, links and external resources are removed. Nothing is loaded from the network.',
    create: 'Create PDF',
    progress: 'Creating PDF {i}/{n}…',
    done: 'Created {n} PDF files.',
    doneOne: 'PDF created · {pages} pages · {size}',
    zip: 'svg-to-pdf.zip',
    merged: 'merged-svg.pdf',
    private: 'Files are processed in your browser and never uploaded.',
  },
} as const;

interface Item extends PreparedSvg {
  thumb: string;
}

interface Out {
  name: string;
  blob: Blob;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [opts, setStored] = useStoredOptions('svg-to-pdf:opts', sanitizeOptions);
  const [items, setItems] = useState<Item[]>([]);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [outs, setOuts] = useState<{ files: Out[]; merged: boolean } | null>(null);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;
  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.thumb)), []);

  const set = (p: Partial<PdfOptions>) => {
    setStored(p);
    setOuts(null);
  };
  const updateItems = (next: Item[]) => {
    setItems(next);
    setOuts(null);
  };

  const add = async (files: CheckedFile[]) => {
    setReading(true);
    setErrors([]);
    const ok: Item[] = [];
    const errs: string[] = [];
    const room = Math.max(0, LIMITS.maxFiles - itemsRef.current.length);
    if (files.length > room) errs.push(fmt(ui.errors.tooMany, { max: LIMITS.maxFiles }));
    for (const cf of files.slice(0, room)) {
      try {
        const p = await prepareSvg(cf.file);
        ok.push({ ...p, thumb: URL.createObjectURL(cf.file) });
      } catch (e) {
        errs.push(e instanceof SvgError ? fmt(L.invalid, { name: cf.file.name }) : describeError(e, ui, cf.file.name));
      }
    }
    updateItems([...itemsRef.current, ...ok]);
    setErrors(errs);
    setReading(false);
  };

  const remove = (i: number) => {
    const it = items[i];
    if (it) URL.revokeObjectURL(it.thumb);
    updateItems(items.filter((_, k) => k !== i));
  };
  const clearAll = () => {
    items.forEach((i) => URL.revokeObjectURL(i.thumb));
    updateItems([]);
    setErrors([]);
  };

  const create = async () => {
    setBusy(true);
    setDone(0);
    setErrors([]);
    setOuts(null);
    try {
      if (opts.output === 'separate' && items.length > 1) {
        const files: Out[] = [];
        for (const it of items) {
          files.push({ name: withExtension(it.name, 'pdf'), blob: await buildPdf([it], opts) });
          setDone(files.length);
        }
        setOuts({ files, merged: false });
      } else {
        const blob = await buildPdf(items, opts, setDone);
        const name = items.length === 1 && items[0] ? withExtension(items[0].name, 'pdf') : L.merged;
        setOuts({ files: [{ name, blob }], merged: true });
      }
    } catch (e) {
      setErrors([describeError(e, ui)]);
    } finally {
      setBusy(false);
    }
  };

  const mm = (v: number) => formatNumber(v, locale, 1);
  const hasText = items.some((i) => i.hasText);
  const guessed = items.some((i) => i.guessed);

  return (
    <div class="space-y-6">
      {items.length > 0 && (
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-lg font-semibold">{fmt(L.files, { n: items.length })}</h2>
            <button type="button" class="btn-ghost btn-sm" onClick={clearAll} disabled={busy}>
              <Icon name="trash" />
              {L.clear}
            </button>
          </div>
          <FileList
            locale={locale}
            items={items.map((it) => {
              const s = sizeMm(it.w, it.h);
              return {
                id: it.id,
                name: it.name,
                size: it.size,
                thumb: it.thumb,
                meta: fmt(L.meta, { w: mm(s.w), h: mm(s.h) }) + (it.hasText ? ` · ${L.textTag}` : ''),
              };
            })}
            onMove={busy ? undefined : (from, to) => updateItems(moveItem(items, from, to))}
            onRemove={busy ? undefined : remove}
          />
        </div>
      )}

      <Dropzone
        locale={locale}
        accept={ACCEPT}
        onFiles={add}
        toolId={toolId}
        multiple
        maxFileBytes={MAX_SVG_BYTES}
        compact={items.length > 0}
        title={items.length ? L.add : L.drop}
        disabled={reading || busy}
      />
      {reading && (
        <p class="hint" aria-live="polite">
          {L.reading}
        </p>
      )}
      <ErrorMessage messages={errors} />

      {items.length > 0 && (
        <>
          <div class="card space-y-5 p-4 sm:p-5">
            <Seg<PageSize>
              label={L.page}
              value={opts.size}
              options={[
                { value: 'fit', label: L.fit },
                { value: 'a4', label: 'A4' },
                { value: 'a3', label: 'A3' },
                { value: 'letter', label: 'Letter' },
              ]}
              onChange={(size) => set({ size })}
              hint={opts.size === 'fit' ? L.fitHint : L.paperHint}
              disabled={busy}
            />
            {opts.size !== 'fit' && (
              <div class="grid gap-5 sm:grid-cols-2">
                <Seg<Orientation>
                  label={L.orientation}
                  value={opts.orientation}
                  options={[
                    { value: 'auto', label: L.auto },
                    { value: 'portrait', label: L.portrait },
                    { value: 'landscape', label: L.landscape },
                  ]}
                  onChange={(orientation) => set({ orientation })}
                  disabled={busy}
                />
                <NumberField
                  label={L.margin}
                  value={opts.marginMm}
                  min={0}
                  max={50}
                  onCommit={(marginMm) => set({ marginMm })}
                />
              </div>
            )}
            {items.length > 1 && (
              <Seg<OutputMode>
                label={L.output}
                value={opts.output}
                options={[
                  { value: 'merge', label: L.merge },
                  { value: 'separate', label: L.separate },
                ]}
                onChange={(output) => set({ output })}
                disabled={busy}
              />
            )}
          </div>

          {hasText && (
            <p class="alert-warning">
              <Icon name="alert" class="mt-0.5 shrink-0" />
              <span>{L.text}</span>
            </p>
          )}
          {guessed && <p class="hint">{L.guessed}</p>}

          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn-primary" onClick={create} disabled={busy || reading}>
              <Icon name="file" />
              {busy ? ui.processing : L.create}
            </button>
          </div>
          {busy && (
            <ProgressBar value={items.length ? done / items.length : undefined} label={fmt(L.progress, { i: Math.min(done + 1, items.length), n: items.length })} />
          )}

          <div aria-live="polite">
            {outs && (
              <div class="card space-y-3 p-4">
                {outs.merged && outs.files[0] ? (
                  <>
                    <p class="alert-success">
                      <Icon name="check" class="mt-0.5 shrink-0" />
                      <span>
                        {fmt(L.doneOne, { pages: items.length, size: formatBytes(outs.files[0].blob.size, locale) })}
                      </span>
                    </p>
                    <DownloadButton blob={outs.files[0].blob} filename={outs.files[0].name} locale={locale} />
                  </>
                ) : (
                  <>
                    <p class="alert-success">
                      <Icon name="check" class="mt-0.5 shrink-0" />
                      <span>{fmt(L.done, { n: outs.files.length })}</span>
                    </p>
                    <ul class="space-y-2">
                      {outs.files.map((f, i) => (
                        <li key={i} class="flex flex-wrap items-center justify-between gap-2">
                          <span class="min-w-0 truncate text-sm" title={f.name}>
                            {f.name} · {formatBytes(f.blob.size, locale)}
                          </span>
                          <DownloadButton blob={f.blob} filename={f.name} locale={locale} variant="secondary" />
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      class="btn-primary"
                      onClick={async () => downloadBlob(await makeZip(outs.files), L.zip)}
                    >
                      <Icon name="download" />
                      {ui.downloadAll}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <p class="hint">{L.safe}</p>
        </>
      )}
      <p class="hint">{L.private}</p>
    </div>
  );
}
