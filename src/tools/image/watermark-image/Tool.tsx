import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { BatchImageTool } from '@/lib/image/BatchImageTool';
import { QualityField, Seg, useId, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { decodeImage, EXT_FOR } from '@/lib/image/decode';
import { fullSpec } from '@/lib/image/plan';
import { withSuffix } from '@/lib/security/filename';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { ctx2d, ensureFonts, FONT_STACK, makeCanvas, resolveType, type OutFmt } from '@/lib/image-kit/canvas';
import {
  CheckField,
  ColorInput,
  PreviewCanvas,
  RangeField,
  transformDecode,
  usePreviewBitmap,
} from '@/lib/image-kit/ui';
import {
  anchorCenter,
  fontSizeForWidth,
  POSITIONS,
  rotatedBox,
  sanitize,
  tileCenters,
  type Position,
  type WmOptions,
} from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];
const LOGO_ACCEPT: FileKind[] = ['png', 'webp', 'jpeg', 'svg', 'gif'];

const T = {
  vi: {
    start: 'Chèn watermark',
    suffix: '-watermark',
    zip: 'anh-watermark.zip',
    mode: 'Loại watermark',
    text: 'Chữ',
    logo: 'Logo (ảnh)',
    textLabel: 'Nội dung chữ',
    textDefault: '© Tên của bạn',
    color: 'Màu chữ',
    bold: 'Chữ đậm',
    shadow: 'Đổ bóng (dễ đọc trên nền sáng/tối)',
    logoPick: 'Chọn logo (PNG nền trong suốt là đẹp nhất)',
    logoChange: 'Đổi logo',
    logoNeed: 'Hãy chọn ảnh logo trước.',
    opacity: 'Độ mờ đục',
    size: 'Kích thước (so với chiều rộng ảnh)',
    layout: 'Bố cục',
    single: 'Một vị trí',
    tile: 'Lát chéo khắp ảnh',
    position: 'Vị trí',
    margin: 'Cách mép',
    angle: 'Góc xoay',
    gap: 'Khoảng cách giữa các ô',
    format: 'Định dạng đầu ra',
    keep: 'Giữ nguyên',
    preview: 'Xem trước watermark trên ảnh đầu tiên',
    pos: {
      tl: 'Trên trái',
      t: 'Trên giữa',
      tr: 'Trên phải',
      l: 'Giữa trái',
      c: 'Chính giữa',
      r: 'Giữa phải',
      bl: 'Dưới trái',
      b: 'Dưới giữa',
      br: 'Dưới phải',
    } as Record<Position, string>,
  },
  en: {
    start: 'Add watermark',
    suffix: '-watermarked',
    zip: 'watermarked-images.zip',
    mode: 'Watermark type',
    text: 'Text',
    logo: 'Logo (image)',
    textLabel: 'Text',
    textDefault: '© Your name',
    color: 'Text color',
    bold: 'Bold',
    shadow: 'Drop shadow (readable on light and dark areas)',
    logoPick: 'Choose a logo (a transparent PNG looks best)',
    logoChange: 'Change logo',
    logoNeed: 'Please choose a logo image first.',
    opacity: 'Opacity',
    size: 'Size (relative to image width)',
    layout: 'Layout',
    single: 'Single position',
    tile: 'Tiled diagonally',
    position: 'Position',
    margin: 'Margin',
    angle: 'Rotation',
    gap: 'Spacing between tiles',
    format: 'Output format',
    keep: 'Same as input',
    preview: 'Watermark preview on the first image',
    pos: {
      tl: 'Top left',
      t: 'Top center',
      tr: 'Top right',
      l: 'Middle left',
      c: 'Center',
      r: 'Middle right',
      bl: 'Bottom left',
      b: 'Bottom center',
      br: 'Bottom right',
    } as Record<Position, string>,
  },
} as const;

/** Vẽ ảnh + watermark. Mọi kích thước tương đối theo ảnh → bản xem trước nhỏ và ảnh thật giống nhau. */
export function renderWatermark(
  src: ImageBitmap,
  o: WmOptions,
  text: string,
  logo: ImageBitmap | null,
): HTMLCanvasElement {
  const W = src.width;
  const H = src.height;
  const c = makeCanvas(W, H);
  const ctx = ctx2d(c);
  ctx.drawImage(src, 0, 0);

  const targetW = (W * o.size) / 100;
  let w: number;
  let h: number;
  let draw: (cx: number, cy: number) => void;

  if (o.mode === 'logo') {
    if (!logo) return c;
    w = targetW;
    h = (targetW * logo.height) / logo.width;
    draw = (cx, cy) => ctx.drawImage(logo, cx - w / 2, cy - h / 2, w, h);
  } else {
    const s = text.trim();
    if (!s) return c;
    const weight = o.bold ? 700 : 400;
    ctx.font = `${weight} 100px ${FONT_STACK}`;
    const size = fontSizeForWidth(targetW, ctx.measureText(s).width);
    ctx.font = `${weight} ${size}px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = o.color;
    w = ctx.measureText(s).width;
    h = size * 1.2;
    if (o.shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = Math.max(1, size * 0.08);
      ctx.shadowOffsetX = Math.max(1, size * 0.03);
      ctx.shadowOffsetY = Math.max(1, size * 0.03);
    }
    draw = (cx, cy) => ctx.fillText(s, cx, cy);
  }

  ctx.globalAlpha = o.opacity / 100;
  const rad = (o.angle * Math.PI) / 180;
  if (o.layout === 'tile') {
    ctx.translate(W / 2, H / 2);
    ctx.rotate(rad);
    for (const p of tileCenters(W, H, w, h, o.gap)) draw(p.x, p.y);
  } else {
    const box = rotatedBox(w, h, o.angle);
    const margin = (Math.min(W, H) * o.margin) / 100;
    const p = anchorCenter(o.position, W, H, box.w, box.h, margin);
    ctx.translate(p.x, p.y);
    ctx.rotate(rad);
    draw(0, 0);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  return c;
}

function PositionGrid(props: { value: Position; onChange: (p: Position) => void; labels: Record<Position, string>; label: string }) {
  const id = useId('pos');
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} class="label">
        {props.label}
      </p>
      <div class="border-field inline-grid grid-cols-3 gap-1 rounded-[var(--radius-btn)] border p-1">
        {POSITIONS.map((p) => (
          <button
            key={p}
            type="button"
            title={props.labels[p]}
            aria-label={props.labels[p]}
            aria-pressed={props.value === p}
            onClick={() => props.onChange(p)}
            class={`flex h-10 w-10 items-center justify-center rounded-lg ${props.value === p ? 'bg-primary text-on-primary' : 'hover:bg-surface-2'}`}
          >
            <span class={`h-2.5 w-2.5 rounded-full ${props.value === p ? 'bg-on-primary' : 'bg-field'}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport() !== false;
  const [opts, set] = useStoredOptions('watermark-image:opts', sanitize);
  const [files, setFiles] = useState<CheckedFile[]>([]);
  const preview = usePreviewBitmap(files[0], 800);
  const [logo, setLogo] = useState<ImageBitmap | null>(null);
  const [logoErr, setLogoErr] = useState<string | null>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const logoRef = useRef<ImageBitmap | null>(null);
  const text = opts.text || L.textDefault;

  useEffect(() => {
    ensureFonts(text).then(() => setFontsReady(true));
  }, [text]);
  useEffect(() => () => logoRef.current?.close(), []);

  const pickLogo = async (f: CheckedFile[]) => {
    const cf = f[0];
    if (!cf) return;
    setLogoErr(null);
    try {
      const b = await decodeImage(cf.file, cf.kind);
      logoRef.current?.close();
      logoRef.current = b;
      setLogo(b);
    } catch (e) {
      setLogoErr(describeError(e, ui, cf.file.name));
    }
  };

  const blocked = opts.mode === 'logo' && !logo;

  return (
    <BatchImageTool
      locale={locale}
      toolId={toolId}
      accept={ACCEPT}
      startLabel={L.start}
      zipName={L.zip}
      blocked={blocked}
      onFilesChange={setFiles}
      decode={(cf) =>
        transformDecode(cf, async (src) => {
          await ensureFonts(text);
          return renderWatermark(src, opts, text, logo);
        })
      }
      plan={(src) => {
        const type = resolveType(opts.format, src.kind, webpOk);
        return {
          spec: fullSpec(src.width, src.height, src.width, src.height, type, opts.quality),
          filename: withSuffix(src.name, L.suffix, EXT_FOR[type]),
        };
      }}
      notice={() => blocked && files.length > 0 && <p class="alert-info">{L.logoNeed}</p>}
    >
      {preview && (
        <PreviewCanvas
          label={L.preview}
          deps={[preview, opts, text, logo, fontsReady]}
          render={() => renderWatermark(preview, opts, text, logo)}
          maxHeight={360}
        />
      )}
      <Seg<'text' | 'logo'>
        label={L.mode}
        value={opts.mode}
        options={[
          { value: 'text', label: L.text },
          { value: 'logo', label: L.logo },
        ]}
        onChange={(mode) => set({ mode })}
      />
      {opts.mode === 'text' ? (
        <div class="space-y-4">
          <div>
            <label class="label" for="wm-text">
              {L.textLabel}
            </label>
            <input
              id="wm-text"
              class="field"
              maxLength={200}
              value={opts.text}
              placeholder={L.textDefault}
              onInput={(e) => set({ text: e.currentTarget.value })}
            />
          </div>
          <div class="flex flex-wrap items-end gap-x-6 gap-y-2">
            <ColorInput label={L.color} value={opts.color} onChange={(color) => set({ color })} />
            <CheckField label={L.bold} checked={opts.bold} onChange={(bold) => set({ bold })} />
            <CheckField label={L.shadow} checked={opts.shadow} onChange={(shadow) => set({ shadow })} />
          </div>
        </div>
      ) : (
        <div class="space-y-2">
          {logo && (
            <p class="text-muted flex items-center gap-2 text-sm">
              <Icon name="check" size={16} class="text-success" />
              {logo.width} × {logo.height} px
            </p>
          )}
          <Dropzone
            locale={locale}
            accept={LOGO_ACCEPT}
            onFiles={pickLogo}
            compact
            title={logo ? L.logoChange : L.logoPick}
          />
          <ErrorMessage messages={logoErr} />
        </div>
      )}
      <RangeField label={L.opacity} value={opts.opacity} min={5} max={100} unit="%" onChange={(opacity) => set({ opacity })} />
      <RangeField label={L.size} value={opts.size} min={2} max={90} unit="%" onChange={(size) => set({ size })} />
      <Seg<'single' | 'tile'>
        label={L.layout}
        value={opts.layout}
        options={[
          { value: 'single', label: L.single },
          { value: 'tile', label: L.tile },
        ]}
        onChange={(layout) => set(layout === 'tile' && opts.angle === 0 ? { layout, angle: -30 } : { layout })}
      />
      {opts.layout === 'single' ? (
        <div class="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
          <PositionGrid label={L.position} labels={L.pos} value={opts.position} onChange={(position) => set({ position })} />
          <RangeField label={L.margin} value={opts.margin} min={0} max={15} unit="%" onChange={(margin) => set({ margin })} />
        </div>
      ) : (
        <RangeField label={L.gap} value={opts.gap} min={20} max={300} step={10} unit="%" onChange={(gap) => set({ gap })} />
      )}
      <RangeField label={L.angle} value={opts.angle} min={-90} max={90} unit="°" onChange={(angle) => set({ angle })} />
      <Seg<OutFmt>
        label={L.format}
        value={opts.format}
        options={[
          { value: 'keep', label: L.keep },
          { value: 'jpeg', label: 'JPG' },
          { value: 'png', label: 'PNG' },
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
