import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { BatchImageTool } from '@/lib/image/BatchImageTool';
import { QualityField, Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { EXT_FOR } from '@/lib/image/decode';
import { fullSpec } from '@/lib/image/plan';
import { withSuffix } from '@/lib/security/filename';
import { ctx2d, makeCanvas, resolveType, type OutFmt } from '@/lib/image-kit/canvas';
import {
  CheckField,
  ColorInput,
  PreviewCanvas,
  RangeField,
  fmt,
  transformDecode,
  usePreviewBitmap,
} from '@/lib/image-kit/ui';
import { isRightAngle, outputGeometry, sanitize, totalAngle, type Quarter, type RotateOptions } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    start: 'Xoay / lật ảnh',
    suffix: '-xoay',
    zip: 'anh-da-xoay.zip',
    quarter: 'Xoay theo chiều kim đồng hồ',
    fine: 'Chỉnh góc tự do',
    fineHint: 'Dùng để làm thẳng ảnh bị nghiêng (đường chân trời, giấy tờ chụp lệch).',
    flipH: 'Lật ngang (gương)',
    flipV: 'Lật dọc',
    fill: 'Góc trống khi xoay lệch',
    transparent: 'Trong suốt',
    color: 'Tô màu',
    fillColor: 'Màu nền',
    format: 'Định dạng đầu ra',
    keep: 'Giữ nguyên',
    jpgFill: 'JPG không có nền trong suốt — góc trống sẽ được tô màu trắng. Chọn PNG/WebP hoặc “Giữ nguyên” (ảnh JPG sẽ lưu thành PNG) để giữ trong suốt.',
    preview: 'Xem trước ảnh đầu tiên',
    limited: 'Ảnh sau khi xoay vượt giới hạn trình duyệt nên sẽ được thu nhỏ còn {w} × {h} px.',
  },
  en: {
    start: 'Rotate / flip',
    suffix: '-rotated',
    zip: 'rotated-images.zip',
    quarter: 'Rotate clockwise',
    fine: 'Free angle',
    fineHint: 'Use it to straighten tilted photos (horizons, documents shot at an angle).',
    flipH: 'Flip horizontal (mirror)',
    flipV: 'Flip vertical',
    fill: 'Empty corners at odd angles',
    transparent: 'Transparent',
    color: 'Fill color',
    fillColor: 'Background color',
    format: 'Output format',
    keep: 'Same as input',
    jpgFill: 'JPG has no transparency — empty corners become white. Choose PNG/WebP or “Same as input” (JPG files are then saved as PNG) to keep them transparent.',
    preview: 'Preview of the first image',
    limited: 'The rotated image exceeds browser limits and will be scaled to {w} × {h} px.',
  },
} as const;

/** Vẽ ảnh đã xoay/lật lên canvas mới. Thứ tự: lật trước, xoay sau (giống cảm nhận người dùng). */
export function renderRotate(src: ImageBitmap, o: RotateOptions): HTMLCanvasElement {
  const deg = totalAngle(o);
  const g = outputGeometry(src.width, src.height, deg);
  const c = makeCanvas(g.width, g.height);
  const ctx = ctx2d(c);
  if (o.fill === 'color' && !isRightAngle(deg)) {
    ctx.fillStyle = o.color;
    ctx.fillRect(0, 0, g.width, g.height);
  }
  ctx.translate(g.width / 2, g.height / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.scale((o.flipH ? -1 : 1) * g.scale, (o.flipV ? -1 : 1) * g.scale);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const webpOk = useWebpSupport() !== false;
  const [opts, set] = useStoredOptions('rotate-flip-image:opts', sanitize);
  const [files, setFiles] = useState<CheckedFile[]>([]);
  const preview = usePreviewBitmap(files[0], 640);
  const deg = totalAngle(opts);
  const needAlpha = !isRightAngle(deg) && opts.fill === 'transparent';
  const kinds = files.map((f) => f.kind);
  const jpgOut = kinds.some((k) => resolveType(opts.format, k, webpOk, needAlpha) === 'image/jpeg');
  const first = files[0];
  const geo = first?.width && first.height ? outputGeometry(first.width, first.height, deg) : null;

  return (
    <BatchImageTool
      locale={locale}
      toolId={toolId}
      accept={ACCEPT}
      startLabel={L.start}
      zipName={L.zip}
      onFilesChange={setFiles}
      decode={(cf) => transformDecode(cf, (src) => renderRotate(src, opts))}
      plan={(src) => {
        const type = resolveType(opts.format, src.kind, webpOk, needAlpha);
        const bg = type === 'image/jpeg' ? (opts.fill === 'color' ? opts.color : '#ffffff') : undefined;
        return {
          spec: fullSpec(src.width, src.height, src.width, src.height, type, opts.quality, bg),
          filename: withSuffix(src.name, L.suffix, EXT_FOR[type]),
        };
      }}
      notice={() => (
        <>
          {needAlpha && jpgOut && <p class="alert-info">{L.jpgFill}</p>}
          {geo?.limited && (
            <p class="alert-warning">{fmt(L.limited, { w: geo.width, h: geo.height })}</p>
          )}
        </>
      )}
    >
      {preview && (
        <PreviewCanvas
          label={L.preview}
          deps={[preview, opts.quarter, opts.fine, opts.flipH, opts.flipV, opts.fill, opts.color]}
          render={() => renderRotate(preview, opts)}
          maxHeight={320}
        />
      )}
      <Seg<Quarter>
        label={L.quarter}
        value={opts.quarter}
        options={([0, 90, 180, 270] as const).map((v) => ({ value: v, label: `${v}°` }))}
        onChange={(quarter) => set({ quarter })}
      />
      <RangeField
        label={L.fine}
        value={opts.fine}
        min={-45}
        max={45}
        step={0.5}
        unit="°"
        onChange={(fine) => set({ fine })}
        hint={L.fineHint}
      />
      <div class="flex flex-wrap gap-x-6">
        <CheckField label={L.flipH} checked={opts.flipH} onChange={(flipH) => set({ flipH })} />
        <CheckField label={L.flipV} checked={opts.flipV} onChange={(flipV) => set({ flipV })} />
      </div>
      {!isRightAngle(deg) && (
        <div class="flex flex-wrap items-end gap-4">
          <Seg<'transparent' | 'color'>
            label={L.fill}
            value={opts.fill}
            options={[
              { value: 'transparent', label: L.transparent },
              { value: 'color', label: L.color },
            ]}
            onChange={(fill) => set({ fill })}
          />
          {opts.fill === 'color' && <ColorInput label={L.fillColor} value={opts.color} onChange={(color) => set({ color })} />}
        </div>
      )}
      <Seg<OutFmt>
        label={L.format}
        value={opts.format}
        options={[
          { value: 'keep', label: L.keep },
          { value: 'png', label: 'PNG' },
          { value: 'jpeg', label: 'JPG' },
          { value: 'webp', label: 'WebP', disabled: !webpOk },
        ]}
        onChange={(format) => set({ format })}
      />
      {opts.format !== 'png' && (
        <QualityField locale={locale} value={opts.quality} onChange={(quality) => set({ quality })} />
      )}
    </BatchImageTool>
  );
}
