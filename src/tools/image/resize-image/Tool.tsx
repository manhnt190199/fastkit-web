import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { BatchImageTool } from '@/lib/image/BatchImageTool';
import { QualityField, Seg, useId, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { LIMITS } from '@/config/limits';
import {
  isValid,
  linkedDimension,
  planResize,
  PRESETS,
  resizePlan,
  sanitizeOptions,
  type FitMode,
  type ResizeBy,
  type ResizeFormat,
} from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    start: 'Đổi kích thước',
    zip: 'anh-doi-kich-thuoc.zip',
    presets: 'Mẫu nhanh',
    presetNames: {
      long1080: '1080 px cạnh dài',
      long1920: '1920 px cạnh dài',
      fhd: '1920×1080 (Full HD)',
      avatar: 'Ảnh đại diện 400×400',
      portrait: 'Ảnh dọc 1080×1350',
      half: 'Giảm 50%',
    } as Record<string, string>,
    by: 'Đổi theo',
    byPixels: 'Pixel',
    byPercent: 'Phần trăm',
    byLong: 'Cạnh dài',
    width: 'Chiều rộng (px)',
    height: 'Chiều cao (px)',
    auto: 'Tự động',
    lock: 'Khoá tỉ lệ',
    lockHint: 'Để trống một ô để tự tính theo tỉ lệ của từng ảnh.',
    mode: 'Khi tỉ lệ ảnh khác khung',
    modes: { fit: 'Vừa khít', cover: 'Cắt cho đầy khung', stretch: 'Kéo giãn' },
    modeHints: {
      fit: 'Giữ nguyên tỉ lệ, ảnh nằm gọn trong khung (một cạnh có thể nhỏ hơn).',
      cover: 'Ảnh đúng kích thước khung, phần thừa ở hai bên được cắt bỏ (giữ phần giữa).',
      stretch: 'Ảnh đúng kích thước khung nhưng có thể bị méo.',
    },
    percent: 'Tỉ lệ (%)',
    long: 'Cạnh dài (px)',
    noEnlarge: 'Không phóng to ảnh nhỏ hơn kích thước yêu cầu',
    format: 'Định dạng đầu ra',
    keep: 'Giữ nguyên',
    webpOff: 'Trình duyệt này không xuất được WebP.',
    preview: 'Ảnh đầu tiên: {a} → {b} px',
    limited: 'Kích thước bị giới hạn để trình duyệt xử lý được (tối đa {side} px mỗi cạnh, {mp} megapixel).',
    invalid: 'Nhập ít nhất chiều rộng hoặc chiều cao.',
  },
  en: {
    start: 'Resize',
    zip: 'resized-images.zip',
    presets: 'Quick presets',
    presetNames: {
      long1080: '1080 px long edge',
      long1920: '1920 px long edge',
      fhd: '1920×1080 (Full HD)',
      avatar: 'Profile picture 400×400',
      portrait: 'Portrait post 1080×1350',
      half: 'Half size (50%)',
    } as Record<string, string>,
    by: 'Resize by',
    byPixels: 'Pixels',
    byPercent: 'Percentage',
    byLong: 'Long edge',
    width: 'Width (px)',
    height: 'Height (px)',
    auto: 'Auto',
    lock: 'Lock aspect ratio',
    lockHint: "Leave one box empty to calculate it from each image's own ratio.",
    mode: "When the ratio doesn't match",
    modes: { fit: 'Fit inside', cover: 'Crop to fill', stretch: 'Stretch' },
    modeHints: {
      fit: 'Keeps the ratio; the image fits inside the box (one side may be smaller).',
      cover: 'Exactly the box size; the extra edges are cropped (keeps the center).',
      stretch: 'Exactly the box size, but the image may look distorted.',
    },
    percent: 'Scale (%)',
    long: 'Long edge (px)',
    noEnlarge: "Don't enlarge images that are already smaller",
    format: 'Output format',
    keep: 'Same as input',
    webpOff: "This browser can't export WebP.",
    preview: 'First image: {a} → {b} px',
    limited: 'Size was capped so your browser can handle it (max {side} px per side, {mp} megapixels).',
    invalid: 'Enter at least a width or a height.',
  },
} as const;

function NumberField(props: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  placeholder?: string;
  max?: number;
}) {
  const id = useId('n');
  return (
    <div class="min-w-0 flex-1">
      <label for={id} class="label">
        {props.label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        max={props.max ?? LIMITS.maxCanvasSide}
        step={1}
        class="field"
        placeholder={props.placeholder}
        value={props.value ?? ''}
        onInput={(e) => {
          const raw = e.currentTarget.value.trim();
          const n = Math.round(Number(raw));
          props.onChange(
            raw === '' || !Number.isFinite(n) || n < 1
              ? null
              : Math.min(n, props.max ?? LIMITS.maxCanvasSide),
          );
        }}
      />
    </div>
  );
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const webpOk = useWebpSupport();
  const [opts, set] = useStoredOptions('resize-image:opts', sanitizeOptions);
  const [first, setFirst] = useState<CheckedFile | null>(null);
  const format: ResizeFormat = opts.format === 'webp' && webpOk === false ? 'keep' : opts.format;
  const lockId = useId('lock');
  const enlargeId = useId('enl');

  const ref = first?.width && first.height ? { w: first.width, h: first.height } : null;
  const setWidth = (width: number | null) => {
    if (opts.lock && ref && width != null)
      set({ width, height: linkedDimension(width, ref.w, ref.h, 'width') });
    else set({ width });
  };
  const setHeight = (height: number | null) => {
    if (opts.lock && ref && height != null)
      set({ height, width: linkedDimension(height, ref.w, ref.h, 'height') });
    else set({ height });
  };

  const valid = isValid(opts);
  const preview = ref && valid ? planResize(ref.w, ref.h, opts) : null;
  const both = opts.width != null && opts.height != null;
  const showQuality = format === 'jpeg' || format === 'webp' || (format === 'keep' && first?.kind !== 'png');

  return (
    <BatchImageTool
      locale={locale}
      toolId={toolId}
      accept={ACCEPT}
      startLabel={L.start}
      zipName={L.zip}
      blocked={!valid}
      onFilesChange={(files) => setFirst(files[0] ?? null)}
      plan={(src) => resizePlan(src, { ...opts, format }, webpOk !== false)}
    >
      <div>
        <p class="label">{L.presets}</p>
        <div class="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" class="btn-secondary btn-sm" onClick={() => set(p.patch)}>
              {L.presetNames[p.id]}
            </button>
          ))}
        </div>
      </div>

      <Seg<ResizeBy>
        label={L.by}
        value={opts.by}
        options={[
          { value: 'pixels', label: L.byPixels },
          { value: 'percent', label: L.byPercent },
          { value: 'long', label: L.byLong },
        ]}
        onChange={(by) => set({ by })}
      />

      {opts.by === 'pixels' && (
        <div class="space-y-3">
          <div class="flex gap-3">
            <NumberField label={L.width} value={opts.width} onChange={setWidth} placeholder={L.auto} />
            <NumberField label={L.height} value={opts.height} onChange={setHeight} placeholder={L.auto} />
          </div>
          <label class="check" for={lockId}>
            <input
              id={lockId}
              type="checkbox"
              checked={opts.lock}
              onChange={(e) => set({ lock: e.currentTarget.checked })}
            />
            <span>{L.lock}</span>
          </label>
          <p class="hint">{L.lockHint}</p>
          {!valid && <p class="text-error text-sm">{L.invalid}</p>}
          {both && (
            <Seg<FitMode>
              label={L.mode}
              value={opts.mode}
              options={(['fit', 'cover', 'stretch'] as const).map((m) => ({ value: m, label: L.modes[m] }))}
              onChange={(mode) => set({ mode })}
              hint={L.modeHints[opts.mode]}
            />
          )}
        </div>
      )}

      {opts.by === 'percent' && (
        <div class="space-y-2">
          <NumberField
            label={L.percent}
            value={opts.percent}
            onChange={(v) => set({ percent: v ?? 50 })}
            max={1000}
          />
          <div class="flex flex-wrap gap-2">
            {[25, 50, 75, 200].map((p) => (
              <button
                key={p}
                type="button"
                class="btn-ghost btn-sm"
                aria-pressed={opts.percent === p}
                onClick={() => set({ percent: p })}
              >
                {p}%
              </button>
            ))}
          </div>
        </div>
      )}

      {opts.by === 'long' && (
        <NumberField label={L.long} value={opts.long} onChange={(v) => set({ long: v ?? 1080 })} />
      )}

      <label class="check" for={enlargeId}>
        <input
          id={enlargeId}
          type="checkbox"
          checked={opts.noEnlarge}
          onChange={(e) => set({ noEnlarge: e.currentTarget.checked })}
        />
        <span>{L.noEnlarge}</span>
      </label>

      {preview && ref && (
        <div aria-live="polite" class="space-y-1">
          <p class="text-sm font-semibold">
            {L.preview.replace('{a}', `${ref.w}×${ref.h}`).replace('{b}', `${preview.outW}×${preview.outH}`)}
          </p>
          {preview.limited && (
            <p class="text-warning text-sm">
              {L.limited
                .replace('{side}', String(LIMITS.maxCanvasSide))
                .replace('{mp}', String(Math.round(LIMITS.maxImagePixels / 1e6)))}
            </p>
          )}
        </div>
      )}

      <Seg<ResizeFormat>
        label={L.format}
        value={format}
        options={[
          { value: 'keep', label: L.keep },
          { value: 'jpeg', label: 'JPG' },
          { value: 'png', label: 'PNG' },
          {
            value: 'webp',
            label: 'WebP',
            disabled: webpOk === false,
            title: webpOk === false ? L.webpOff : undefined,
          },
        ]}
        onChange={(f) => set({ format: f })}
        hint={webpOk === false ? L.webpOff : undefined}
      />
      {showQuality && (
        <QualityField locale={locale} value={opts.quality} onChange={(quality) => set({ quality })} />
      )}
    </BatchImageTool>
  );
}
