import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { FileList } from '@/ui/FileList';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { DownloadButton } from '@/ui/DownloadButton';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { LIMITS } from '@/config/limits';
import { formatBytes } from '@/lib/format';
import { downloadBlob } from '@/lib/download';
import { makeZip } from '@/lib/zip';
import { splitExt, sanitizeFilename, withExtension, withSuffix } from '@/lib/security/filename';
import { decodeImage } from '@/lib/image/decode';
import { rasterizeSvg } from '@/lib/image/svg';
import { Seg, useId, useStoredOptions } from '@/lib/image/controls';
import {
  encodeIcns,
  encodeIco,
  encodeIcoBitmap,
  type IcnsImage,
  type IcoImage,
} from '@/lib/image/icon-formats';
import { ctx2d, downscale, drawDownscaled, makeCanvas, release, toBlob } from '@/lib/image-kit/canvas';
import { roundedRectPath } from '@/lib/image-kit/shapes';
import { CheckField, ColorInput, RangeField } from '@/lib/image-kit/ui';
import {
  ICO_SIZES,
  icnsPlan,
  icnsPx,
  icoPlan,
  iconLayout,
  nativeIconSize,
  pngPlan,
  renderSizes,
  sanitizeOptions,
  upscaledSizes,
  type Fit,
  type IconOptions,
  type IcoSize,
} from './logic';

const ACCEPT: FileKind[] = ['png', 'jpeg', 'webp', 'svg', 'gif', 'bmp', 'avif'];
/** Cỡ xem trước ở kích thước thật trên nền sáng/tối. */
const PREVIEW_SIZES = [16, 24, 32, 48, 64, 128] as const;
/** SVG được vẽ lại ít nhất ở cỡ này (cạnh dùng để dựng icon) để cỡ 1024 px vẫn nét. */
const SVG_RASTER = 1024;

const T = {
  vi: {
    drop: 'Thả một hoặc nhiều ảnh (PNG, JPG, WebP, SVG) vào đây',
    add: 'Thêm ảnh',
    reading: 'Đang đọc ảnh…',
    files: 'Ảnh đã chọn ({n})',
    clear: 'Bỏ tất cả',
    vector: 'SVG (vector)',
    upscaleTag: 'phóng to cỡ {sizes} px',
    previewOf: 'Xem trước ảnh',
    preview: 'Xem trước',
    big: 'Icon 256 px',
    light: 'Trên nền sáng',
    dark: 'Trên nền tối',
    previewAlt: 'Icon {s} px trên nền {bg}',
    lightBg: 'sáng',
    darkBg: 'tối',
    fit: 'Cách đặt ảnh vào ô vuông',
    cover: 'Cắt vuông',
    containClear: 'Giữ nguyên, thêm nền trong suốt',
    containColor: 'Giữ nguyên, thêm nền màu',
    fitHint: 'Cắt vuông lấy phần giữa ảnh. Giữ nguyên không cắt mất phần nào của ảnh.',
    padding: 'Khoảng đệm',
    radius: 'Bo góc',
    radiusHint: 'Bo góc nền (khi có màu nền) hoặc bo góc chính ảnh. 50% = hình tròn.',
    background: 'Nền',
    transparent: 'Trong suốt',
    color: 'Màu',
    bgColor: 'Màu nền',
    formats: 'Định dạng xuất',
    ico: 'ICO (Windows)',
    icns: 'ICNS (Mac)',
    png: 'PNG từng cỡ (ZIP)',
    sizes: 'Các cỡ (px)',
    sizesHint:
      'Windows dùng 16, 24, 32, 48 cho thanh tác vụ, menu, cửa sổ; 256 cho chế độ xem biểu tượng lớn. Nên giữ đủ.',
    allPng: 'Lưu tất cả dạng PNG (file nhỏ hơn)',
    allPngHint:
      'Mặc định cỡ 256 lưu PNG, cỡ nhỏ lưu bitmap 32 bit: tương thích tốt nhất với Windows và phần mềm cũ.',
    icnsHint:
      'ICNS gồm các cỡ 16 đến 1024 px (cả bản Retina @2x). Cỡ lớn hơn ảnh gốc được bỏ qua, luôn có tới 128 px.',
    small:
      'Có ảnh nhỏ hơn cỡ icon lớn nhất bạn chọn: các cỡ đó sẽ được phóng to nên có thể mờ. Nên dùng ảnh từ 256 px trở lên (từ 1024 px nếu tạo ICNS) hoặc file SVG.',
    icnsSkip:
      'Ảnh “{name}” nhỏ hơn 1024 px: file ICNS bỏ các cỡ {sizes} px. macOS sẽ dùng cỡ lớn nhất có sẵn.',
    jpgTip:
      'Ảnh JPG không có vùng trong suốt: nền của ảnh (thường là trắng) vẫn giữ nguyên trong icon. Chọn Cắt vuông để bỏ phần thừa hai bên, hoặc tách nền trước nếu muốn icon trong suốt.',
    pngTip: 'Vùng trong suốt của ảnh PNG được giữ nguyên trong file ICO và ICNS.',
    make: 'Tạo icon',
    progress: 'Đang tạo icon {i}/{n}…',
    done: 'Đã tạo {n} file.',
    pngInZip: '+ {n} ảnh PNG trong file ZIP',
    zipOne: '{name}-icon.zip',
    zipMany: 'icon.zip',
    private: 'Ảnh được xử lý ngay trên trình duyệt, không tải lên máy chủ.',
  },
  en: {
    drop: 'Drop one or more images (PNG, JPG, WebP, SVG) here',
    add: 'Add images',
    reading: 'Reading images…',
    files: 'Selected images ({n})',
    clear: 'Remove all',
    vector: 'SVG (vector)',
    upscaleTag: '{sizes} px upscaled',
    previewOf: 'Preview image',
    preview: 'Preview',
    big: '256 px icon',
    light: 'On a light background',
    dark: 'On a dark background',
    previewAlt: '{s} px icon on a {bg} background',
    lightBg: 'light',
    darkBg: 'dark',
    fit: 'How to fit the image into a square',
    cover: 'Crop to square',
    containClear: 'Keep whole, add transparent space',
    containColor: 'Keep whole, add background colour',
    fitHint: 'Crop to square keeps the centre of the image. Keep whole never cuts anything off.',
    padding: 'Padding',
    radius: 'Corner radius',
    radiusHint: 'Rounds the background (with a background colour) or the image itself. 50% = circle.',
    background: 'Background',
    transparent: 'Transparent',
    color: 'Colour',
    bgColor: 'Background colour',
    formats: 'Output formats',
    ico: 'ICO (Windows)',
    icns: 'ICNS (Mac)',
    png: 'PNG per size (ZIP)',
    sizes: 'Sizes (px)',
    sizesHint:
      'Windows uses 16, 24, 32 and 48 for the taskbar, menus and title bars, and 256 for large icon views. Keep them all.',
    allPng: 'Store every size as PNG (smaller file)',
    allPngHint:
      'By default 256 is stored as PNG and smaller sizes as 32-bit bitmaps, for the best compatibility with Windows and older software.',
    icnsHint:
      'ICNS contains sizes from 16 to 1024 px (including Retina @2x). Sizes larger than the source are skipped; up to 128 px is always included.',
    small:
      'Some images are smaller than the largest icon size you picked, so those sizes are upscaled and may look soft. Use images of 256 px or more (1024 px for ICNS) or SVG files.',
    icnsSkip:
      '“{name}” is smaller than 1024 px: the ICNS file skips {sizes} px. macOS uses the largest size available.',
    jpgTip:
      'JPG images have no transparency: the image background (usually white) stays in the icon. Use Crop to square to drop the side margins, or remove the background first if you need a transparent icon.',
    pngTip: 'Transparent areas of your PNG are kept in the ICO and ICNS files.',
    make: 'Create icons',
    progress: 'Creating icons {i}/{n}…',
    done: 'Created {n} files.',
    pngInZip: '+ {n} PNG images in the ZIP file',
    zipOne: '{name}-icon.zip',
    zipMany: 'icons.zip',
    private: 'Images are processed in your browser and never uploaded.',
  },
} as const;

interface Item {
  id: string;
  cf: CheckedFile;
  name: string;
  size: number;
  thumb: string;
  w: number;
  h: number;
  scalable: boolean;
}

interface OutFile {
  name: string;
  blob: Blob;
  kind: 'ico' | 'icns' | 'png';
}

/** Decode ảnh nguồn; SVG được vẽ lại đủ lớn để cỡ icon lớn nhất vẫn nét (chỉ nạp qua <img>, không chèn vào trang). */
async function decodeSource(cf: CheckedFile, fit: Fit, padding: number): Promise<ImageBitmap> {
  const b = await decodeImage(cf.file, cf.kind);
  if (cf.kind !== 'svg') return b;
  const side = fit === 'cover' ? Math.min(b.width, b.height) : Math.max(b.width, b.height);
  const need = Math.ceil(SVG_RASTER / (1 - (2 * padding) / 100));
  if (side >= need) return b;
  b.close();
  return rasterizeSvg(cf.file, need / side);
}

/** Vẽ một icon size×size: nền (tuỳ chọn), bo góc, ảnh thu nhỏ dần từng nửa cho cỡ nhỏ vẫn nét. */
function renderIcon(src: ImageBitmap, size: number, o: IconOptions): HTMLCanvasElement {
  const c = makeCanvas(size, size);
  const ctx = ctx2d(c);
  const l = iconLayout(src.width, src.height, size, o);
  if (o.background === 'color' || l.radius > 0) {
    roundedRectPath(ctx, l.tile.x, l.tile.y, l.tile.w, l.tile.h, l.radius);
    if (o.background === 'color') {
      ctx.fillStyle = o.bgColor;
      ctx.fill();
    }
    ctx.clip();
  }
  if (o.fit === 'cover') {
    ctx.beginPath();
    ctx.rect(l.clip.x, l.clip.y, l.clip.w, l.clip.h);
    ctx.clip();
  }
  drawDownscaled(ctx, src, l.draw.x, l.draw.y, l.draw.w, l.draw.h);
  return c;
}

const pngBytes = async (c: HTMLCanvasElement) =>
  new Uint8Array(await (await toBlob(c, 'image/png')).arrayBuffer());
/** Nhường luồng chính giữa các ảnh để giao diện (thanh tiến trình) kịp cập nhật. */
const yieldToUi = () => new Promise<void>((r) => setTimeout(r, 0));

/** Xem trước ở kích thước thật trên nền sáng và tối. */
function IconPreview({ src, opts, locale }: { src: ImageBitmap; opts: IconOptions; locale: 'vi' | 'en' }) {
  const L = T[locale];
  const big = useRef<HTMLCanvasElement>(null);
  const light = useRef<(HTMLCanvasElement | null)[]>([]);
  const dark = useRef<(HTMLCanvasElement | null)[]>([]);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const paint = (view: HTMLCanvasElement | null | undefined, c: HTMLCanvasElement) => {
        if (!view) return;
        view.width = c.width;
        view.height = c.height;
        const x = view.getContext('2d');
        x?.clearRect(0, 0, c.width, c.height);
        x?.drawImage(c, 0, 0);
      };
      const sizes: number[] = [256, ...PREVIEW_SIZES];
      for (const s of sizes) {
        let c: HTMLCanvasElement;
        try {
          c = renderIcon(src, s, opts);
        } catch {
          continue;
        }
        if (s === 256) paint(big.current, c);
        else {
          const i = PREVIEW_SIZES.indexOf(s as (typeof PREVIEW_SIZES)[number]);
          paint(light.current[i], c);
          paint(dark.current[i], c);
        }
        release(c);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [src, opts.fit, opts.padding, opts.radius, opts.background, opts.bgColor]);

  const strip = (refs: typeof light, cls: string, text: string, bg: string) => (
    <div>
      <p class="label">{text}</p>
      <div class={`${cls} flex flex-wrap items-end gap-4 rounded-lg p-3`}>
        {PREVIEW_SIZES.map((s, i) => (
          <figure key={s} class="flex flex-col items-center gap-1">
            <canvas
              ref={(el) => {
                refs.current[i] = el;
              }}
              width={s}
              height={s}
              role="img"
              aria-label={fmt(L.previewAlt, { s, bg })}
              style={{ width: `${s}px`, height: `${s}px` }}
            />
            <figcaption
              class={`text-xs font-semibold tabular-nums ${cls === 'checker' ? 'text-[#334155]' : 'text-[#e2e8f0]'}`}
            >
              {s}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );

  return (
    <div class="card space-y-4 p-4">
      <h2 class="text-lg font-semibold">{L.preview}</h2>
      <div class="flex flex-col items-center gap-1">
        <canvas
          ref={big}
          width={256}
          height={256}
          role="img"
          aria-label={fmt(L.previewAlt, { s: 256, bg: L.lightBg })}
          class="checker h-40 w-40 rounded-lg sm:h-64 sm:w-64"
        />
        <span class="text-muted text-xs">{L.big}</span>
      </div>
      {strip(light, 'checker', L.light, L.lightBg)}
      {strip(dark, 'checker-dark', L.dark, L.darkBg)}
    </div>
  );
}

let seq = 0;

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [opts, setStored] = useStoredOptions('image-to-ico:opts', sanitizeOptions);
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState(0);
  const [previewBmp, setPreviewBmp] = useState<ImageBitmap | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [outs, setOuts] = useState<OutFile[] | null>(null);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;
  const selectId = useId('ico-sel');
  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.thumb)), []);

  const set = (p: Partial<IconOptions>) => {
    setStored(p);
    setOuts(null);
  };
  const updateItems = (next: Item[]) => {
    setItems(next);
    setOuts(null);
    setActive((a) => Math.max(0, Math.min(a, next.length - 1)));
  };

  // Ảnh xem trước: ảnh đang chọn, thu nhỏ còn cạnh dài 1024 px (đóng khi đổi ảnh/rời trang).
  const activeItem = items[active] ?? items[0];
  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    setPreviewBmp(null);
    if (!activeItem) return;
    (async () => {
      try {
        const full = await decodeSource(activeItem.cf, 'cover', 0);
        try {
          made = await downscale(full, 1024);
        } finally {
          full.close();
        }
        if (alive) setPreviewBmp(made);
        else made.close();
      } catch {
        /* lỗi sẽ hiện khi tạo icon */
      }
    })();
    return () => {
      alive = false;
      made?.close();
    };
  }, [activeItem?.id]);

  const add = async (files: CheckedFile[]) => {
    setReading(true);
    setErrors([]);
    const ok: Item[] = [];
    const errs: string[] = [];
    const room = Math.max(0, LIMITS.maxFiles - itemsRef.current.length);
    if (files.length > room) errs.push(fmt(ui.errors.tooMany, { max: LIMITS.maxFiles }));
    for (const cf of files.slice(0, room)) {
      try {
        const b = await decodeImage(cf.file, cf.kind);
        const dims = { w: b.width, h: b.height };
        b.close();
        ok.push({
          id: `ico-${++seq}`,
          cf,
          name: cf.file.name || 'icon',
          size: cf.file.size,
          thumb: URL.createObjectURL(cf.file),
          ...dims,
          scalable: cf.kind === 'svg',
        });
      } catch (e) {
        errs.push(describeError(e, ui, cf.file.name));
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

  const native = (it: Item) => nativeIconSize(it.w, it.h, opts.fit, opts.padding, it.scalable);
  const raster = opts.ico || opts.png ? opts.sizes : [];
  const upscaled = (it: Item) => upscaledSizes(opts.icns ? [...raster, 128] : raster, native(it));

  const create = async () => {
    setBusy(true);
    setDone(0);
    setErrors([]);
    setOuts(null);
    const files: OutFile[] = [];
    const errs: string[] = [];
    const o = opts;
    for (const it of items) {
      try {
        await yieldToUi();
        const src = await decodeSource(it.cf, o.fit, o.padding);
        try {
          const nat = native(it);
          const ico = o.ico ? icoPlan(o.sizes, o.allPng) : [];
          const icns = o.icns ? icnsPlan(nat).use : [];
          const pngSet = new Set(o.png ? pngPlan(o.sizes, nat) : []);
          const icnsSizes = new Set(icns.map(icnsPx));
          const pngs = new Map<number, Uint8Array>();
          const bmps = new Map<number, Uint8Array>();
          for (const s of renderSizes(o, nat)) {
            const c = renderIcon(src, s, o);
            try {
              const entry = ico.find((e) => e.size === s);
              if (pngSet.has(s) || icnsSizes.has(s) || entry?.format === 'png')
                pngs.set(s, await pngBytes(c));
              if (entry?.format === 'bmp')
                bmps.set(s, encodeIcoBitmap(ctx2d(c).getImageData(0, 0, s, s).data, s, s));
            } finally {
              release(c);
            }
          }
          if (ico.length) {
            const images: IcoImage[] = ico.map((e) => ({
              size: e.size,
              data: (e.format === 'png' ? pngs : bmps).get(e.size)!,
            }));
            files.push({
              name: withExtension(it.name, 'ico'),
              blob: new Blob([encodeIco(images) as BlobPart], { type: 'image/x-icon' }),
              kind: 'ico',
            });
          }
          if (icns.length) {
            const images: IcnsImage[] = icns.map((type) => ({ type, png: pngs.get(icnsPx(type))! }));
            files.push({
              name: withExtension(it.name, 'icns'),
              blob: new Blob([encodeIcns(images) as BlobPart], { type: 'image/icns' }),
              kind: 'icns',
            });
          }
          for (const s of pngSet)
            files.push({
              name: withSuffix(it.name, `-${s}x${s}`, 'png'),
              blob: new Blob([pngs.get(s)! as BlobPart], { type: 'image/png' }),
              kind: 'png',
            });
        } finally {
          src.close();
        }
      } catch (e) {
        errs.push(describeError(e, ui, it.name));
      }
      setDone((d) => d + 1);
    }
    setOuts(files.length ? files : null);
    setErrors(errs);
    setBusy(false);
  };

  const zipName = () => {
    const first = items[0];
    return items.length === 1 && first
      ? fmt(L.zipOne, { name: splitExt(sanitizeFilename(first.name))[0] })
      : L.zipMany;
  };
  const downloadZip = async () => {
    if (!outs) return;
    try {
      downloadBlob(await makeZip(outs), zipName());
    } catch (e) {
      setErrors([describeError(e, ui)]);
    }
  };

  const anySmall = items.some((it) => upscaled(it).length > 0);
  const icnsSkips = opts.icns
    ? items.map((it) => ({ it, skipped: icnsPlan(native(it)).skipped })).filter((x) => x.skipped.length > 0)
    : [];
  const toggleSize = (s: IcoSize, on: boolean) => {
    const next = on ? [...opts.sizes, s] : opts.sizes.filter((x) => x !== s);
    if (next.length) set({ sizes: ICO_SIZES.filter((x) => next.includes(x)) });
  };
  const toggleFormat = (k: 'ico' | 'icns' | 'png', on: boolean) => {
    const patch: Partial<IconOptions> = {};
    patch[k] = on;
    const next = { ...opts, ...patch };
    if (next.ico || next.icns || next.png) set(patch);
  };
  const mainFiles = outs?.filter((f) => f.kind !== 'png') ?? [];
  const pngCount = (outs?.length ?? 0) - mainFiles.length;

  return (
    <div class="space-y-6">
      {variant === 'jpg-ico' && (
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>{L.jpgTip}</span>
        </p>
      )}
      {variant === 'png-ico' && (
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>{L.pngTip}</span>
        </p>
      )}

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
              const up = upscaled(it);
              return {
                id: it.id,
                name: it.name,
                size: it.size,
                thumb: it.thumb,
                meta:
                  (it.scalable ? L.vector : `${it.w} × ${it.h} px`) +
                  (up.length ? ` · ${fmt(L.upscaleTag, { sizes: up.join(', ') })}` : ''),
              };
            })}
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
        paste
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
          <div class="grid gap-4 md:grid-cols-2">
            <div class="space-y-3">
              {items.length > 1 && (
                <div>
                  <label for={selectId} class="label">
                    {L.previewOf}
                  </label>
                  <select
                    id={selectId}
                    class="field"
                    value={String(active)}
                    onChange={(e) => setActive(Number(e.currentTarget.value))}
                  >
                    {items.map((it, i) => (
                      <option key={it.id} value={String(i)}>
                        {i + 1}. {it.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {previewBmp ? (
                <IconPreview src={previewBmp} opts={opts} locale={locale} />
              ) : (
                <div class="card p-4">
                  <p class="hint" aria-live="polite">
                    {L.reading}
                  </p>
                </div>
              )}
            </div>

            <div class="card space-y-5 p-4 sm:p-5">
              <Seg<Fit>
                label={L.fit}
                value={opts.fit}
                options={[
                  { value: 'contain', label: opts.background === 'color' ? L.containColor : L.containClear },
                  { value: 'cover', label: L.cover },
                ]}
                onChange={(fit) => set({ fit })}
                hint={L.fitHint}
                disabled={busy}
              />
              <RangeField
                label={L.padding}
                value={opts.padding}
                min={0}
                max={30}
                unit="%"
                onChange={(padding) => set({ padding })}
                disabled={busy}
              />
              <RangeField
                label={L.radius}
                value={opts.radius}
                min={0}
                max={50}
                unit="%"
                onChange={(radius) => set({ radius })}
                hint={L.radiusHint}
                disabled={busy}
              />
              <div class="flex flex-wrap items-end gap-4">
                <Seg<'transparent' | 'color'>
                  label={L.background}
                  value={opts.background}
                  options={[
                    { value: 'transparent', label: L.transparent },
                    { value: 'color', label: L.color },
                  ]}
                  onChange={(background) => set({ background })}
                  disabled={busy}
                />
                {opts.background === 'color' && (
                  <ColorInput
                    label={L.bgColor}
                    value={opts.bgColor}
                    onChange={(bgColor) => set({ bgColor })}
                    disabled={busy}
                  />
                )}
              </div>

              <fieldset class="space-y-1">
                <legend class="label">{L.formats}</legend>
                <CheckField
                  label={L.ico}
                  checked={opts.ico}
                  onChange={(v) => toggleFormat('ico', v)}
                  disabled={busy}
                />
                <CheckField
                  label={L.icns}
                  checked={opts.icns}
                  onChange={(v) => toggleFormat('icns', v)}
                  disabled={busy}
                />
                <CheckField
                  label={L.png}
                  checked={opts.png}
                  onChange={(v) => toggleFormat('png', v)}
                  disabled={busy}
                />
                {opts.icns && <p class="hint">{L.icnsHint}</p>}
              </fieldset>

              {(opts.ico || opts.png) && (
                <fieldset>
                  <legend class="label">{L.sizes}</legend>
                  <div class="seg">
                    {ICO_SIZES.map((s) => (
                      <label key={s}>
                        <input
                          type="checkbox"
                          checked={opts.sizes.includes(s)}
                          disabled={busy}
                          onChange={(e) => toggleSize(s, e.currentTarget.checked)}
                        />
                        {s}
                      </label>
                    ))}
                  </div>
                  <p class="hint mt-1">{L.sizesHint}</p>
                </fieldset>
              )}
              {opts.ico && (
                <div>
                  <CheckField
                    label={L.allPng}
                    checked={opts.allPng}
                    onChange={(allPng) => set({ allPng })}
                    disabled={busy}
                  />
                  <p class="hint">{L.allPngHint}</p>
                </div>
              )}
            </div>
          </div>

          {anySmall && (
            <p class="alert-warning">
              <Icon name="alert" class="mt-0.5 shrink-0" />
              <span>{L.small}</span>
            </p>
          )}
          {icnsSkips.slice(0, 3).map(({ it, skipped }) => (
            <p key={it.id} class="hint">
              {fmt(L.icnsSkip, { name: it.name, sizes: [...new Set(skipped.map(icnsPx))].join(', ') })}
            </p>
          ))}

          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn-primary" onClick={create} disabled={busy || reading}>
              <Icon name="image" />
              {busy ? ui.processing : L.make}
            </button>
          </div>
          {busy && (
            <ProgressBar
              value={items.length ? done / items.length : undefined}
              label={fmt(L.progress, { i: Math.min(done + 1, items.length), n: items.length })}
            />
          )}

          <div aria-live="polite">
            {outs && (
              <div class="card space-y-3 p-4">
                <p class="alert-success">
                  <Icon name="check" class="mt-0.5 shrink-0" />
                  <span>{fmt(L.done, { n: outs.length })}</span>
                </p>
                {outs.length === 1 && outs[0] ? (
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="min-w-0 truncate text-sm" title={outs[0].name}>
                      {outs[0].name} · {formatBytes(outs[0].blob.size, locale)}
                    </span>
                    <DownloadButton blob={outs[0].blob} filename={outs[0].name} locale={locale} />
                  </div>
                ) : (
                  <>
                    <button type="button" class="btn-primary" onClick={downloadZip}>
                      <Icon name="download" />
                      {ui.downloadAll}
                    </button>
                    {mainFiles.length > 0 && (
                      <ul class="space-y-2">
                        {mainFiles.map((f, i) => (
                          <li key={i} class="flex flex-wrap items-center justify-between gap-2">
                            <span class="min-w-0 truncate text-sm" title={f.name}>
                              {f.name} · {formatBytes(f.blob.size, locale)}
                            </span>
                            <DownloadButton
                              blob={f.blob}
                              filename={f.name}
                              locale={locale}
                              variant="secondary"
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                    {pngCount > 0 && <p class="hint">{fmt(L.pngInZip, { n: pngCount })}</p>}
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}
      <p class="hint">{L.private}</p>
    </div>
  );
}
