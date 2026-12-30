import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { BatchImageTool } from '@/lib/image/BatchImageTool';
import { QualityField, Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { EXT_FOR, type OutputType } from '@/lib/image/decode';
import { fullSpec } from '@/lib/image/plan';
import { withSuffix } from '@/lib/security/filename';
import { ctx2d, makeCanvas } from '@/lib/image-kit/canvas';
import { CheckField, ColorInput, PreviewCanvas, RangeField, transformDecode, usePreviewBitmap } from '@/lib/image-kit/ui';
import { frameLayout, roundedRectPath, sanitize, type BorderOptions } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    start: 'Áp dụng',
    suffix: '-bo-goc',
    zip: 'anh-bo-goc.zip',
    radius: 'Bo góc',
    radiusHint: '50% với ảnh vuông sẽ thành hình tròn.',
    border: 'Độ dày viền',
    borderColor: 'Màu viền',
    padding: 'Khoảng đệm ngoài viền',
    background: 'Nền phía ngoài',
    transparent: 'Trong suốt',
    color: 'Tô màu',
    bgColor: 'Màu nền',
    shadow: 'Đổ bóng',
    shadowSize: 'Độ lớn bóng',
    format: 'Định dạng đầu ra',
    jpgNote: 'JPG không có nền trong suốt: các góc bo sẽ được tô màu nền.',
    preview: 'Xem trước ảnh đầu tiên',
  },
  en: {
    start: 'Apply',
    suffix: '-rounded',
    zip: 'rounded-images.zip',
    radius: 'Corner radius',
    radiusHint: '50% on a square image makes a circle.',
    border: 'Border width',
    borderColor: 'Border color',
    padding: 'Padding outside the border',
    background: 'Outer background',
    transparent: 'Transparent',
    color: 'Solid color',
    bgColor: 'Background color',
    shadow: 'Drop shadow',
    shadowSize: 'Shadow size',
    format: 'Output format',
    jpgNote: 'JPG has no transparency: rounded corners are filled with the background color.',
    preview: 'Preview of the first image',
  },
} as const;

const TYPE: Record<BorderOptions['format'], OutputType> = { png: 'image/png', webp: 'image/webp', jpeg: 'image/jpeg' };

export function renderFrame(src: ImageBitmap, o: BorderOptions): HTMLCanvasElement {
  const l = frameLayout(src.width, src.height, o);
  const c = makeCanvas(l.cw, l.ch);
  const ctx = ctx2d(c);
  if (o.background === 'color') {
    ctx.fillStyle = o.bgColor;
    ctx.fillRect(0, 0, l.cw, l.ch);
  }
  const box = () => roundedRectPath(ctx, l.bx, l.by, l.bw, l.bh, l.rb);
  if (o.shadow && l.shadowBlur > 0) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = l.shadowBlur;
    ctx.shadowOffsetY = l.shadowY;
    ctx.fillStyle = o.border > 0 ? o.borderColor : '#808080';
    box();
    ctx.fill();
    ctx.restore();
  }
  if (o.border > 0) {
    ctx.fillStyle = o.borderColor;
    box();
    ctx.fill();
  }
  ctx.save();
  roundedRectPath(ctx, l.ix, l.iy, src.width, src.height, l.ri);
  ctx.clip();
  if (o.shadow && o.border === 0) ctx.clearRect(l.ix, l.iy, src.width, src.height);
  ctx.drawImage(src, l.ix, l.iy);
  ctx.restore();
  return c;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const webpOk = useWebpSupport() !== false;
  const [opts, set] = useStoredOptions('image-border:opts', sanitize);
  const [files, setFiles] = useState<CheckedFile[]>([]);
  const preview = usePreviewBitmap(files[0], 700);
  const format = opts.format === 'webp' && !webpOk ? 'png' : opts.format;

  return (
    <BatchImageTool
      locale={locale}
      toolId={toolId}
      accept={ACCEPT}
      startLabel={L.start}
      zipName={L.zip}
      onFilesChange={setFiles}
      decode={(cf) => transformDecode(cf, (src) => renderFrame(src, opts))}
      plan={(src) => {
        const type = TYPE[format];
        const bg = type === 'image/jpeg' ? (opts.background === 'color' ? opts.bgColor : '#ffffff') : undefined;
        return {
          spec: fullSpec(src.width, src.height, src.width, src.height, type, opts.quality, bg),
          filename: withSuffix(src.name, L.suffix, EXT_FOR[type]),
        };
      }}
    >
      {preview && (
        <PreviewCanvas label={L.preview} deps={[preview, opts]} render={() => renderFrame(preview, opts)} maxHeight={340} />
      )}
      <RangeField label={L.radius} value={opts.radius} min={0} max={50} unit="%" onChange={(radius) => set({ radius })} hint={L.radiusHint} />
      <div class="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <RangeField label={L.border} value={opts.border} min={0} max={20} step={0.5} unit="%" onChange={(border) => set({ border })} />
        <ColorInput label={L.borderColor} value={opts.borderColor} onChange={(borderColor) => set({ borderColor })} />
      </div>
      <RangeField label={L.padding} value={opts.padding} min={0} max={30} unit="%" onChange={(padding) => set({ padding })} />
      <div class="flex flex-wrap items-end gap-4">
        <Seg<'transparent' | 'color'>
          label={L.background}
          value={opts.background}
          options={[
            { value: 'transparent', label: L.transparent },
            { value: 'color', label: L.color },
          ]}
          onChange={(background) => set({ background })}
        />
        {opts.background === 'color' && <ColorInput label={L.bgColor} value={opts.bgColor} onChange={(bgColor) => set({ bgColor })} />}
      </div>
      <CheckField label={L.shadow} checked={opts.shadow} onChange={(shadow) => set({ shadow })} />
      {opts.shadow && (
        <RangeField label={L.shadowSize} value={opts.shadowSize} min={1} max={10} unit="%" onChange={(shadowSize) => set({ shadowSize })} />
      )}
      <Seg<BorderOptions['format']>
        label={L.format}
        value={format}
        options={[
          { value: 'png', label: 'PNG' },
          { value: 'webp', label: 'WebP', disabled: !webpOk },
          { value: 'jpeg', label: 'JPG' },
        ]}
        onChange={(f) => set({ format: f })}
        hint={format === 'jpeg' && opts.background === 'transparent' ? L.jpgNote : undefined}
      />
      {format !== 'png' && <QualityField locale={locale} value={opts.quality} onChange={(quality) => set({ quality })} />}
    </BatchImageTool>
  );
}
