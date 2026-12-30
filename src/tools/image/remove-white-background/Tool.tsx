import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { Seg, useStoredOptions } from '@/lib/image/controls';
import { withSuffix } from '@/lib/security/filename';
import { ctx2d, downscale, makeCanvas, release, toBlob } from '@/lib/image-kit/canvas';
import { CheckField, ColorInput, ImagePicker, OtherImageButton, RangeField, ResultCard, useBlobResult, useSingleImage } from '@/lib/image-kit/ui';
import { autoLevels, contentBounds, removeBackground, sanitize, withMargin, type Ink } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'bmp', 'avif', 'heic'];

const T = {
  vi: {
    drop: 'Thả ảnh chụp/scan chữ ký hoặc con dấu trên giấy trắng',
    threshold: 'Ngưỡng tách nền',
    thresholdHint: 'Giảm nếu vẫn còn vệt giấy xám; tăng nếu nét mực bị mất.',
    softness: 'Độ mềm mép nét',
    auto: 'Tự cân bằng sáng (giấy ngả xám, chụp thiếu sáng)',
    ink: 'Màu mực',
    original: 'Giữ màu gốc',
    black: 'Đen',
    blue: 'Xanh',
    red: 'Đỏ',
    custom: 'Màu khác',
    customInk: 'Chọn màu mực',
    crop: 'Cắt sát chữ ký',
    margin: 'Lề quanh chữ ký',
    bg: 'Nền xem trước',
    bgChecker: 'Ô caro',
    bgWhite: 'Trắng',
    bgDark: 'Tối',
    preview: 'Xem trước chữ ký đã tách nền',
    save: 'Tạo PNG nền trong suốt',
    suffix: '-tach-nen',
    empty: 'Không còn nét nào sau khi tách — hãy tăng ngưỡng.',
    tip: 'Mẹo: chụp thẳng góc, đủ sáng, giấy phẳng. Chỉ dùng chữ ký/con dấu của chính bạn hoặc khi được phép.',
  },
  en: {
    drop: 'Drop a photo or scan of a signature or stamp on white paper',
    threshold: 'Background threshold',
    thresholdHint: 'Lower it if grey paper remains; raise it if ink strokes disappear.',
    softness: 'Edge softness',
    auto: 'Auto levels (greyish paper, dim photos)',
    ink: 'Ink color',
    original: 'Keep original',
    black: 'Black',
    blue: 'Blue',
    red: 'Red',
    custom: 'Custom',
    customInk: 'Pick ink color',
    crop: 'Crop to the signature',
    margin: 'Margin around it',
    bg: 'Preview background',
    bgChecker: 'Checkerboard',
    bgWhite: 'White',
    bgDark: 'Dark',
    preview: 'Preview of the signature with the background removed',
    save: 'Create transparent PNG',
    suffix: '-transparent',
    empty: 'Nothing is left after removal — raise the threshold.',
    tip: 'Tip: shoot straight on, in good light, with the paper flat. Only use your own signature or stamp, or one you are authorized to use.',
  },
} as const;

type PreviewBg = 'checker' | 'white' | 'dark';

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const img = useSingleImage(locale);
  const { result, set: setResult, clear } = useBlobResult();
  const [opts, setOpts] = useStoredOptions('remove-white-background:opts', sanitize);
  const [bg, setBg] = useState<PreviewBg>('checker');
  const [base, setBase] = useState<ImageData | null>(null);
  const [levels, setLevels] = useState<{ lo: number; hi: number } | null>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const bmp = img.bmp;
  const set = (p: Partial<typeof opts>) => {
    setOpts(p);
    clear();
  };

  // Dữ liệu điểm ảnh của bản thu nhỏ + mức cân bằng tính một lần cho mỗi ảnh
  useEffect(() => {
    let alive = true;
    setBase(null);
    if (!bmp) return;
    downscale(bmp, 1000).then((b) => {
      const c = makeCanvas(b.width, b.height);
      try {
        const ctx = ctx2d(c, { willReadFrequently: true });
        ctx.drawImage(b, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height);
        if (alive) {
          setLevels(autoLevels(d.data));
          setBase(d);
        }
      } finally {
        release(c);
        b.close();
      }
    });
    return () => {
      alive = false;
    };
  }, [bmp]);

  useEffect(() => {
    const c = view.current;
    if (!c || !base) return;
    const d = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height);
    removeBackground(d.data, opts, opts.autoLevels ? levels : null);
    let r = { x: 0, y: 0, w: base.width, h: base.height };
    if (opts.crop) {
      const b = contentBounds(d.data, base.width, base.height);
      if (b) r = withMargin(b, opts.margin, base.width, base.height);
    }
    c.width = r.w;
    c.height = r.h;
    c.getContext('2d')?.putImageData(d, -r.x, -r.y);
  }, [base, levels, opts]);

  const save = async () => {
    const f = img.file;
    if (!bmp || !f) return;
    img.setBusy(true);
    img.setError(null);
    const c = makeCanvas(bmp.width, bmp.height);
    let out: HTMLCanvasElement | null = null;
    try {
      const ctx = ctx2d(c, { willReadFrequently: true });
      ctx.drawImage(bmp, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height);
      removeBackground(d.data, opts, opts.autoLevels ? levels : null);
      let r = { x: 0, y: 0, w: c.width, h: c.height };
      if (opts.crop) {
        const b = contentBounds(d.data, c.width, c.height);
        if (!b) throw new Error(L.empty);
        r = withMargin(b, opts.margin, c.width, c.height);
      }
      out = makeCanvas(r.w, r.h);
      ctx2d(out).putImageData(d, -r.x, -r.y);
      release(c);
      const blob = await toBlob(out, 'image/png');
      setResult({ blob, name: withSuffix(f.file.name || 'chu-ky', L.suffix, 'png'), w: r.w, h: r.h });
    } catch (e) {
      img.setError(e instanceof Error && e.message === L.empty ? L.empty : describeError(e, ui, f.file.name));
    } finally {
      release(c);
      release(out);
      img.setBusy(false);
    }
  };

  if (!bmp) {
    return (
      <div class="space-y-3">
        <ImagePicker locale={locale} toolId={toolId} accept={ACCEPT} busy={img.busy} error={img.error} onFiles={(f) => (clear(), void img.open(f))} title={L.drop} />
        <p class="hint">{L.tip}</p>
      </div>
    );
  }

  const bgClass = bg === 'checker' ? 'checker' : bg === 'white' ? 'bg-white' : 'bg-neutral-800';

  return (
    <div class="space-y-6">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div class="card space-y-3 p-3 sm:p-4">
          <div class={`${bgClass} rounded-lg p-2`}>
            <canvas ref={view} role="img" aria-label={L.preview} class="mx-auto block h-auto max-h-[60vh] w-auto max-w-full" />
          </div>
          <Seg<PreviewBg>
            label={L.bg}
            value={bg}
            options={[
              { value: 'checker', label: L.bgChecker },
              { value: 'white', label: L.bgWhite },
              { value: 'dark', label: L.bgDark },
            ]}
            onChange={setBg}
          />
        </div>
        <div class="card space-y-5 p-4 sm:p-5">
          <RangeField label={L.threshold} value={opts.threshold} min={60} max={254} onChange={(threshold) => set({ threshold })} hint={L.thresholdHint} />
          <RangeField label={L.softness} value={opts.softness} min={0} max={100} onChange={(softness) => set({ softness })} />
          <CheckField label={L.auto} checked={opts.autoLevels} onChange={(autoLevels) => set({ autoLevels })} />
          <Seg<Ink>
            label={L.ink}
            value={opts.ink}
            options={[
              { value: 'original', label: L.original },
              { value: 'black', label: L.black },
              { value: 'blue', label: L.blue },
              { value: 'red', label: L.red },
              { value: 'custom', label: L.custom },
            ]}
            onChange={(ink) => set({ ink })}
          />
          {opts.ink === 'custom' && <ColorInput label={L.customInk} value={opts.customInk} onChange={(customInk) => set({ customInk })} />}
          <CheckField label={L.crop} checked={opts.crop} onChange={(crop) => set({ crop })} />
          {opts.crop && <RangeField label={L.margin} value={opts.margin} min={0} max={20} unit="%" onChange={(margin) => set({ margin })} />}
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={save} disabled={img.busy}>
          <Icon name="download" />
          {img.busy ? ui.processing : L.save}
        </button>
        <OtherImageButton locale={locale} onClick={() => (clear(), img.reset())} disabled={img.busy} />
      </div>
      <p class="hint">{L.tip}</p>
      <ErrorMessage messages={img.error} />
      <ResultCard locale={locale} result={result} onReset={() => (clear(), img.reset())} />
    </div>
  );
}
