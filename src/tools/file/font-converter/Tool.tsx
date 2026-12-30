/**
 * Chuyển đổi font TTF/OTF ↔ WOFF ↔ WOFF2 ngay trên trình duyệt (Worker). Chỉ đổi lớp vỏ nén:
 * đường viền TrueType/CFF giữ nguyên nên đuôi .ttf/.otf luôn theo font gốc. Kèm mã @font-face.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { FONT_KINDS } from '@/tools/registry';
import { Dropzone } from '@/ui/Dropzone';
import { FileList, type FileItem } from '@/ui/FileList';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { CopyButton } from '@/ui/CopyButton';
import { DownloadButton } from '@/ui/DownloadButton';
import { Icon } from '@/ui/Icon';
import { formatBytes } from '@/lib/format';
import { fmt, t } from '@/i18n';
import { runWorker } from '@/lib/worker-client';
import { describeError } from '@/ui/errors';
import { withExtension } from '@/lib/security/filename';
import { KIND_LABEL } from '@/lib/security/magic-bytes';
import type { CheckedFile } from '@/lib/security/validate-files';
import { ZipButton } from '@/lib/pdf/ResultFiles';
import { FILE_T } from '../shared';
import { canCompressBrotli } from './brotli';
import { FONT_MIME, type ConvertResult, type FontTarget } from './convert';
import { fontFaceCss, type WebFormat } from './css';
import { defaultTarget } from './logic';
import type { FontJob } from './worker';

const T = {
  vi: {
    dropTitle: 'Kéo thả file font TTF, OTF, WOFF, WOFF2 vào đây',
    to: 'Chuyển sang',
    sfnt: 'TTF / OTF',
    sfntHint:
      'Font cài trên máy tính. Đuôi .ttf hay .otf do font gốc quyết định: font dùng đường viền TrueType ra .ttf, font dùng CFF ra .otf.',
    woffHint: 'WOFF: font web nén zlib, mọi trình duyệt đều hỗ trợ.',
    woff2Hint: 'WOFF2: font web nén Brotli, thường nhỏ nhất — nên dùng cho website hiện nay.',
    woff2Off:
      'Trình duyệt này chưa có bộ nén Brotli nên chưa tạo được WOFF2 (vẫn đọc được WOFF2). Hãy chọn WOFF hoặc thử trình duyệt khác.',
    outlineNote:
      'Lưu ý: công cụ không đổi được TTF ↔ OTF. Hai loại khác nhau ở cách vẽ nét chữ (TrueType và CFF), đổi qua lại cần dựng lại toàn bộ nét chữ chứ không chỉ đổi đuôi file.',
    convert: 'Chuyển đổi',
    converting: 'Đang chuyển đổi…',
    results: 'Kết quả',
    zip: 'font-da-chuyen.zip',
    family: 'Họ font',
    style: 'Kiểu',
    weight: 'Độ đậm',
    glyphs: 'Số glyph',
    outline: 'Đường viền',
    truetype: 'TrueType (glyf)',
    cff: 'CFF (PostScript)',
    becameOtf: 'Font này dùng đường viền CFF nên được lưu là .otf.',
    css: 'Mã CSS @font-face',
    cssHint: 'Đặt file font cạnh file CSS (hoặc sửa đường dẫn trong url()).',
    copyCss: 'Sao chép CSS',
    license:
      'Đổi định dạng không thay đổi giấy phép của font. Chỉ nhúng font lên website khi giấy phép cho phép (nhiều font thương mại cần giấy phép web riêng).',
    licenseOf: 'Giấy phép ghi trong font: {text}',
    again: 'Chuyển file khác',
    failed: '“{name}”: {msg}',
    invalid: 'file font bị hỏng hoặc không hợp lệ.',
    collection: 'là bộ sưu tập font (TTC/OTC), công cụ chưa hỗ trợ — hãy tách thành từng font trước.',
    tooBig: 'font quá lớn để xử lý trên trình duyệt.',
    unsupported: 'font dùng tính năng WOFF2 chưa được hỗ trợ.',
  },
  en: {
    dropTitle: 'Drop TTF, OTF, WOFF or WOFF2 font files here',
    to: 'Convert to',
    sfnt: 'TTF / OTF',
    sfntHint:
      'Desktop font. Whether you get .ttf or .otf depends on the original: TrueType outlines give .ttf, CFF outlines give .otf.',
    woffHint: 'WOFF: zlib-compressed web font supported by every browser.',
    woff2Hint: 'WOFF2: Brotli-compressed web font, usually the smallest — the one to use on websites today.',
    woff2Off:
      'This browser has no Brotli compressor, so it can’t create WOFF2 (it can still read WOFF2). Choose WOFF or try another browser.',
    outlineNote:
      'Note: the tool can’t turn TTF into OTF or vice versa. They differ in how glyph outlines are drawn (TrueType vs CFF); converting would mean rebuilding every outline, not just renaming the file.',
    convert: 'Convert',
    converting: 'Converting…',
    results: 'Results',
    zip: 'converted-fonts.zip',
    family: 'Family',
    style: 'Style',
    weight: 'Weight',
    glyphs: 'Glyphs',
    outline: 'Outlines',
    truetype: 'TrueType (glyf)',
    cff: 'CFF (PostScript)',
    becameOtf: 'This font uses CFF outlines, so it is saved as .otf.',
    css: '@font-face CSS',
    cssHint: 'Put the font files next to your CSS file (or adjust the url() paths).',
    copyCss: 'Copy CSS',
    license:
      'Converting does not change a font’s licence. Only embed a font on a website if its licence allows it (many commercial fonts need a separate web licence).',
    licenseOf: 'Licence stated in the font: {text}',
    again: 'Convert other files',
    failed: '“{name}”: {msg}',
    invalid: 'the font file is damaged or invalid.',
    collection: 'is a font collection (TTC/OTC), which isn’t supported — split it into single fonts first.',
    tooBig: 'the font is too large to process in the browser.',
    unsupported: 'the font uses a WOFF2 feature that isn’t supported.',
  },
} as const;

interface Item {
  id: string;
  checked: CheckedFile;
}
interface Done {
  name: string;
  blob: Blob;
  res: ConvertResult;
}

const WEB_FORMAT: Record<ConvertResult['ext'], WebFormat> = { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' };

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const F = FILE_T[locale];
  const ui = t(locale).ui;
  const [woff2Ok, setWoff2Ok] = useState(true);
  const [target, setTarget] = useState<FontTarget>(defaultTarget(variant, true));
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState<Done[] | null>(null);
  const seq = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    const ok = canCompressBrotli();
    setWoff2Ok(ok);
    if (!ok) setTarget((cur) => (cur === 'woff2' ? 'woff' : cur));
    return () => {
      alive.current = false;
    };
  }, []);

  const describe = (e: unknown, name: string) => {
    const code = (e as { code?: string })?.code;
    if (code === 'invalid' || code === 'collection' || code === 'tooBig' || code === 'unsupported')
      return fmt(L.failed, { name, msg: L[code] });
    if (code === 'noBrotli') return fmt(L.failed, { name, msg: L.woff2Off });
    return describeError(e, ui, name);
  };

  const run = async () => {
    setBusy(true);
    setErrors([]);
    setProgress(0);
    const out: Done[] = [];
    const errs: string[] = [];
    for (const [i, it] of items.entries()) {
      const f = it.checked.file;
      try {
        const job: FontJob = { file: f, kind: it.checked.kind, target };
        const res = await runWorker<ConvertResult>(
          () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
          job,
        );
        out.push({ name: withExtension(f.name, res.ext), blob: new Blob([res.data as BlobPart], { type: FONT_MIME[res.ext] }), res });
      } catch (e) {
        errs.push(describe(e, f.name));
      }
      if (!alive.current) return;
      setProgress((i + 1) / items.length);
    }
    setBusy(false);
    setErrors(errs);
    if (out.length) setDone(out);
  };

  const reset = () => {
    setItems([]);
    setDone(null);
    setErrors([]);
  };

  const targetSeg = (
    <fieldset class="space-y-2">
      <legend class="label">{L.to}</legend>
      <div class="seg" role="group" aria-label={L.to}>
        {(['woff2', 'woff', 'sfnt'] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={target === f}
            disabled={f === 'woff2' && !woff2Ok}
            title={f === 'woff2' && !woff2Ok ? L.woff2Off : undefined}
            onClick={() => setTarget(f)}
          >
            {f === 'sfnt' ? L.sfnt : f.toUpperCase()}
          </button>
        ))}
      </div>
      <p class="hint">{target === 'woff2' ? L.woff2Hint : target === 'woff' ? L.woffHint : L.sfntHint}</p>
      {!woff2Ok && <p class="alert-info">{L.woff2Off}</p>}
    </fieldset>
  );

  if (done) {
    const css = done
      .map((d) => fontFaceCss(d.res.info, [{ name: d.name, format: WEB_FORMAT[d.res.ext] }], d.name.replace(/\.[^.]+$/, '')))
      .join('\n\n');
    const licences = [...new Set(done.map((d) => d.res.info.license).filter(Boolean))];
    return (
      <div class="space-y-5" aria-live="polite">
        <div class="alert-success">
          <Icon name="check" class="mt-0.5 shrink-0" />
          <p class="font-semibold">{ui.done}</p>
        </div>
        <ErrorMessage messages={errors} />
        <section class="space-y-3" aria-label={L.results}>
          {done.length > 1 && <ZipButton locale={locale} files={done} zipName={L.zip} />}
          <ul class="space-y-3">
            {done.map((d) => (
              <li key={d.name} class="card space-y-2 p-3">
                <div class="flex flex-wrap items-center gap-3">
                  <div class="min-w-0 flex-1">
                    <p class="truncate font-semibold" title={d.name}>
                      {d.name}
                    </p>
                    <p class="text-muted text-sm">{formatBytes(d.blob.size, locale)}</p>
                  </div>
                  <DownloadButton blob={d.blob} filename={d.name} locale={locale} variant={done.length > 1 ? 'secondary' : 'primary'} />
                </div>
                <dl class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-5">
                  <div>
                    <dt class="text-muted">{L.family}</dt>
                    <dd class="break-words">{d.res.info.family || '—'}</dd>
                  </div>
                  <div>
                    <dt class="text-muted">{L.style}</dt>
                    <dd class="break-words">{d.res.info.subfamily || '—'}</dd>
                  </div>
                  <div>
                    <dt class="text-muted">{L.weight}</dt>
                    <dd>{d.res.info.weight}</dd>
                  </div>
                  <div>
                    <dt class="text-muted">{L.glyphs}</dt>
                    <dd>{d.res.info.glyphs || '—'}</dd>
                  </div>
                  <div>
                    <dt class="text-muted">{L.outline}</dt>
                    <dd>{d.res.info.outline === 'cff' ? L.cff : L.truetype}</dd>
                  </div>
                </dl>
                {target === 'sfnt' && d.res.ext === 'otf' && <p class="hint">{L.becameOtf}</p>}
              </li>
            ))}
          </ul>
        </section>
        <section class="space-y-2">
          <label class="label" for="font-css">
            {L.css}
          </label>
          <textarea id="font-css" class="field font-mono text-sm" rows={Math.min(16, css.split('\n').length + 1)} readOnly value={css} />
          <div class="flex flex-wrap items-center gap-2">
            <CopyButton text={css} locale={locale} label={L.copyCss} />
          </div>
          <p class="hint">{L.cssHint}</p>
        </section>
        <div class="alert-warning">
          <div class="space-y-1">
            <p>{L.license}</p>
            {licences.map((l) => (
              <p key={l} class="text-sm break-words">
                {fmt(L.licenseOf, { text: l })}
              </p>
            ))}
          </div>
        </div>
        <button type="button" class="btn-secondary" onClick={reset}>
          <Icon name="refresh" />
          {L.again}
        </button>
      </div>
    );
  }

  const add = (files: CheckedFile[]) => {
    setErrors([]);
    setItems((prev) => [...prev, ...files.map((checked) => ({ id: String(++seq.current), checked }))]);
  };

  if (!items.length) {
    return (
      <div class="space-y-4">
        <Dropzone locale={locale} accept={FONT_KINDS} toolId={toolId} multiple onFiles={add} title={L.dropTitle} />
        {targetSeg}
        <p class="hint">{L.outlineNote}</p>
        <p class="hint">{F.privacy}</p>
      </div>
    );
  }

  const list: FileItem[] = items.map((it) => ({
    id: it.id,
    name: it.checked.file.name,
    size: it.checked.file.size,
    meta: KIND_LABEL[it.checked.kind],
  }));

  return (
    <div class="space-y-5">
      <FileList items={list} locale={locale} onRemove={(i) => setItems((p) => p.filter((_, j) => j !== i))} />
      <Dropzone locale={locale} accept={FONT_KINDS} multiple compact onFiles={add} disabled={busy} />
      {targetSeg}
      <p class="hint">{L.outlineNote}</p>
      <div class="space-y-3">
        <button type="button" class="btn-primary w-full sm:w-auto" onClick={run} disabled={busy || !items.length}>
          <Icon name="fl-font" />
          {busy ? L.converting : L.convert}
        </button>
        <div aria-live="polite">{busy && <ProgressBar value={progress} label={L.converting} />}</div>
        <ErrorMessage messages={errors} />
      </div>
      <p class="hint">{F.privacy}</p>
    </div>
  );
}
