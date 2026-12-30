/**
 * Thành phần giao diện + hook dùng chung cho nhóm công cụ ảnh mới (xoay/lật, watermark, viền, chỉnh màu…).
 * Mọi object URL / ImageBitmap tạo ra ở đây đều được thu hồi khi đổi ảnh hoặc rời trang.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { FileKind, Locale } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { DownloadButton } from '@/ui/DownloadButton';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { formatBytes } from '@/lib/format';
import { decodeImage } from '@/lib/image/decode';
import { useId } from '@/lib/image/controls';
import { canvasToBitmap, downscale } from './canvas';

export { fmt };

// ───────────────────────────── trường nhập ─────────────────────────────

export function RangeField(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  /** Hiển thị giá trị (mặc định: số + unit). */
  display?: (v: number) => string;
  unit?: string;
  hint?: ComponentChildren;
  disabled?: boolean;
}) {
  const id = useId('rg');
  const shown = props.display ? props.display(props.value) : `${props.value}${props.unit ?? ''}`;
  return (
    <div>
      <label for={id} class="label flex justify-between gap-2">
        <span>{props.label}</span>
        <span class="text-primary tabular-nums">{shown}</span>
      </label>
      <input
        id={id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        disabled={props.disabled}
        aria-valuetext={shown}
        class="accent-primary h-11 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
        onInput={(e) => props.onChange(Number(e.currentTarget.value))}
      />
      {props.hint && <p class="hint">{props.hint}</p>}
    </div>
  );
}

export function CheckField(props: {
  label: ComponentChildren;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label class="check">
      <input
        type="checkbox"
        checked={props.checked}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.currentTarget.checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

export function NumberField(props: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onCommit: (v: number) => void;
  hint?: ComponentChildren;
}) {
  const id = useId('nf');
  return (
    <div>
      <label for={id} class="label">
        {props.label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        class="field"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onChange={(e) => {
          const raw = e.currentTarget.value.trim();
          const v = Number(raw);
          if (raw !== '' && Number.isFinite(v)) {
            const c = Math.min(props.max ?? Infinity, Math.max(props.min ?? -Infinity, v));
            props.onCommit(c);
            e.currentTarget.value = String(c);
          } else e.currentTarget.value = String(props.value);
        }}
      />
      {props.hint && <p class="hint mt-1">{props.hint}</p>}
    </div>
  );
}

/** Ô chọn màu gọn (label + input color + mã HEX). */
export function ColorInput(props: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const id = useId('ci');
  return (
    <div>
      <label for={id} class="label">
        {props.label}
      </label>
      <div class="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={props.value}
          disabled={props.disabled}
          class="border-field h-11 w-14 cursor-pointer rounded-lg border bg-transparent p-1 disabled:opacity-50"
          onInput={(e) => props.onChange(e.currentTarget.value)}
        />
        <span class="text-muted font-mono text-sm">{props.value.toUpperCase()}</span>
      </div>
    </div>
  );
}

// ───────────────────────────── hook ─────────────────────────────

/** Đo chiều rộng phần tử (cập nhật khi đổi cỡ cửa sổ/xoay màn hình). */
export function useWidth(ref: { current: HTMLElement | null }): number {
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setW(el.clientWidth);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref.current]);
  return w;
}

/** Một ảnh đang mở: decode (đúng hướng EXIF, kiểm tra pixel), giữ ImageBitmap, đóng khi đổi/rời trang. */
export function useSingleImage(locale: Locale) {
  const ui = t(locale).ui;
  const [file, setFile] = useState<CheckedFile | null>(null);
  const [bmp, setBmp] = useState<ImageBitmap | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<ImageBitmap | null>(null);

  const setBitmap = (b: ImageBitmap | null) => {
    if (ref.current && ref.current !== b) ref.current.close();
    ref.current = b;
    setBmp(b);
  };
  useEffect(() => () => ref.current?.close(), []);

  const open = async (files: CheckedFile[], decode?: (f: CheckedFile) => Promise<ImageBitmap>) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setBusy(true);
    try {
      const b = decode ? await decode(f) : await decodeImage(f.file, f.kind);
      setFile(f);
      setBitmap(b);
    } catch (e) {
      setError(describeError(e, ui, f.file.name));
    } finally {
      setBusy(false);
    }
  };
  const reset = () => {
    setBitmap(null);
    setFile(null);
    setError(null);
  };
  return { file, bmp, busy, setBusy, error, setError, open, reset, setBitmap };
}

export interface BlobResult {
  blob: Blob;
  url: string;
  name: string;
  w: number;
  h: number;
}

/** Kết quả một file (object URL được thu hồi khi thay/xoá/rời trang). */
export function useBlobResult() {
  const [result, setRes] = useState<BlobResult | null>(null);
  const ref = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (ref.current) URL.revokeObjectURL(ref.current);
    },
    [],
  );
  const set = (r: Omit<BlobResult, 'url'> | null) => {
    if (ref.current) URL.revokeObjectURL(ref.current);
    const url = r ? URL.createObjectURL(r.blob) : null;
    ref.current = url;
    setRes(r && url ? { ...r, url } : null);
  };
  return { result, set, clear: () => set(null) };
}

/** Bitmap thu nhỏ của một file để xem trước (đóng khi đổi file). */
export function usePreviewBitmap(cf: CheckedFile | null | undefined, maxEdge = 900): ImageBitmap | null {
  const [bmp, setBmp] = useState<ImageBitmap | null>(null);
  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    setBmp(null);
    if (!cf) return;
    (async () => {
      try {
        const full = await decodeImage(cf.file, cf.kind);
        try {
          made = await downscale(full, maxEdge);
        } finally {
          full.close();
        }
        if (alive) setBmp(made);
        else made.close();
      } catch {
        /* bỏ qua: lỗi sẽ hiện khi xử lý thật */
      }
    })();
    return () => {
      alive = false;
      made?.close();
    };
  }, [cf]);
  return bmp;
}

/**
 * Tạo hàm decode cho BatchImageTool: decode ảnh gốc → biến đổi bằng `render` (trả canvas mới) → ImageBitmap.
 * Ảnh gốc được đóng ngay sau khi vẽ xong.
 */
export function transformDecode(
  cf: CheckedFile,
  render: (src: ImageBitmap) => HTMLCanvasElement | Promise<HTMLCanvasElement>,
): () => Promise<ImageBitmap> {
  return async () => {
    const src = await decodeImage(cf.file, cf.kind);
    let c: HTMLCanvasElement;
    try {
      c = await render(src);
    } finally {
      src.close();
    }
    return canvasToBitmap(c);
  };
}

// ───────────────────────────── thành phần ─────────────────────────────

const PICK = {
  vi: { loading: 'Đang mở ảnh…' },
  en: { loading: 'Opening image…' },
} as const;

/** Vùng chọn một ảnh (Dropzone + trạng thái + lỗi). */
export function ImagePicker(props: {
  locale: Locale;
  toolId: string;
  accept: FileKind[];
  busy: boolean;
  error: string | null;
  onFiles: (f: CheckedFile[]) => void;
  title?: string;
  maxFileBytes?: number;
}) {
  return (
    <div class="space-y-3">
      <Dropzone
        locale={props.locale}
        accept={props.accept}
        onFiles={props.onFiles}
        toolId={props.toolId}
        paste
        disabled={props.busy}
        title={props.title}
        maxFileBytes={props.maxFileBytes}
      />
      {props.busy && (
        <p class="hint" aria-live="polite">
          {PICK[props.locale].loading}
        </p>
      )}
      <ErrorMessage messages={props.error} />
    </div>
  );
}

const RES = {
  vi: { info: '{w} × {h} px · {size}', alt: 'Kết quả, {w} × {h} px' },
  en: { info: '{w} × {h} px · {size}', alt: 'Result, {w} × {h} px' },
} as const;

/** Thẻ kết quả: ảnh xem trước + kích thước + tải về + làm lại. */
export function ResultCard(props: {
  locale: Locale;
  result: BlobResult | null;
  onReset?: () => void;
  checker?: boolean;
  children?: ComponentChildren;
}) {
  const { result, locale } = props;
  const ui = t(locale).ui;
  const R = RES[locale];
  return (
    <div aria-live="polite">
      {result && (
        <div class="card space-y-3 p-4">
          <img
            src={result.url}
            alt={fmt(R.alt, { w: result.w, h: result.h })}
            width={result.w}
            height={result.h}
            class={`${props.checker === false ? '' : 'checker'} mx-auto h-auto max-h-96 w-auto max-w-full rounded-lg object-contain`}
          />
          <p class="text-muted text-center text-sm">
            {fmt(R.info, { w: result.w, h: result.h, size: formatBytes(result.blob.size, locale) })}
          </p>
          {props.children}
          <div class="flex flex-wrap justify-center gap-2">
            <DownloadButton blob={result.blob} filename={result.name} locale={locale} />
            {props.onReset && (
              <button type="button" class="btn-secondary" onClick={props.onReset}>
                <Icon name="refresh" />
                {ui.reset}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Hiển thị canvas do `render` tạo ra, co vừa khung (giữ tỉ lệ). `render` được gọi lại khi `deps` đổi;
 * canvas tạm được giải phóng sau khi vẽ.
 */
export function PreviewCanvas(props: {
  render: () => HTMLCanvasElement | null;
  deps: unknown[];
  label: string;
  maxHeight?: number;
  checker?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const view = ref.current;
      if (!view) return;
      let out: HTMLCanvasElement | null;
      try {
        out = props.render();
      } catch {
        out = null;
      }
      if (!out) return;
      view.width = out.width;
      view.height = out.height;
      const ctx = view.getContext('2d');
      ctx?.clearRect(0, 0, view.width, view.height);
      ctx?.drawImage(out, 0, 0);
      setSize({ w: out.width, h: out.height });
      out.width = 0;
      out.height = 0;
    });
    return () => cancelAnimationFrame(id);
  }, props.deps);
  const maxH = props.maxHeight ?? 420;
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={props.label}
      class={`${props.checker === false ? '' : 'checker'} mx-auto block h-auto w-auto max-w-full rounded-lg`}
      style={{ maxHeight: `${maxH}px`, aspectRatio: size ? `${size.w} / ${size.h}` : undefined }}
    />
  );
}

/** Nút phụ chọn ảnh khác. */
export function OtherImageButton(props: { locale: Locale; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" class="btn-secondary" onClick={props.onClick} disabled={props.disabled}>
      {props.locale === 'vi' ? 'Chọn ảnh khác' : 'Choose another image'}
    </button>
  );
}
