import { useState } from 'preact/hooks';
import { fmt } from '@/i18n';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { BatchImageTool } from '@/lib/image/BatchImageTool';
import { ColorField, QualityField, Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { rasterizeSvg } from '@/lib/image/svg';
import {
  convertPlan,
  sanitizeOptions,
  SVG_SCALES,
  variantFormat,
  type ConvertFormat,
  type ConvertOptions,
} from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'svg'];

const T = {
  vi: {
    start: 'Chuyển đổi',
    zip: 'anh-da-chuyen.zip',
    format: 'Chuyển sang',
    bg: 'Màu nền cho vùng trong suốt',
    bgHint: 'JPG không hỗ trợ nền trong suốt nên vùng trong suốt sẽ được tô màu này.',
    pngHint: 'PNG giữ nguyên chất lượng và nền trong suốt, nhưng file thường lớn hơn JPG/WebP.',
    webpOff: 'Trình duyệt này không xuất được WebP. Hãy dùng Chrome, Edge hoặc Firefox bản mới.',
    svgScale: 'Độ phân giải khi chuyển SVG',
    svgHint:
      'SVG là ảnh vector: chọn 2× hoặc 3× để ảnh xuất ra sắc nét hơn. SVG được vẽ qua thẻ ảnh nên mọi đoạn mã (script) bên trong không được chạy.',
    gifNote: 'Ảnh GIF động chỉ lấy khung hình đầu tiên.',
    dropFrom: 'Thả ảnh {from} vào đây (nhận cả JPG, PNG, WebP, AVIF, GIF, BMP, SVG)',
  },
  en: {
    start: 'Convert',
    zip: 'converted-images.zip',
    format: 'Convert to',
    bg: 'Background for transparent areas',
    bgHint: "JPG doesn't support transparency, so transparent areas are filled with this color.",
    pngHint: 'PNG keeps full quality and transparency, but files are usually bigger than JPG/WebP.',
    webpOff: "This browser can't export WebP. Try a recent Chrome, Edge or Firefox.",
    svgScale: 'SVG output resolution',
    svgHint:
      'SVG is a vector format: pick 2× or 3× for a sharper image. SVGs are drawn as plain images, so any scripts inside them never run.',
    gifNote: 'Only the first frame of an animated GIF is converted.',
    dropFrom: 'Drop {from} images here (JPG, PNG, WebP, AVIF, GIF, BMP and SVG also work)',
  },
} as const;

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const webpOk = useWebpSupport();
  const [stored, setStored] = useStoredOptions('convert-image:opts', sanitizeOptions);
  // Trang biến thể (VD /webp-sang-png): chọn sẵn định dạng đầu ra. Đổi định dạng ở đây không ghi đè
  // lựa chọn đã lưu của trang chính; các tuỳ chọn khác (chất lượng, màu nền…) vẫn dùng chung.
  const [variantFmt, setVariantFmt] = useState<ConvertFormat | undefined>(() => variantFormat(variant));
  const opts: ConvertOptions = variantFmt ? { ...stored, format: variantFmt } : stored;
  const set = (p: Partial<ConvertOptions>) => {
    const { format: f, ...rest } = p;
    if (variantFmt && f) {
      setVariantFmt(f);
      if (Object.keys(rest).length) setStored(rest);
    } else setStored(p);
  };
  const from = variant?.split('-')[0];
  const [hasSvg, setHasSvg] = useState(false);
  const format: ConvertFormat = opts.format === 'webp' && webpOk === false ? 'jpeg' : opts.format;

  return (
    <BatchImageTool
      locale={locale}
      toolId={toolId}
      accept={ACCEPT}
      startLabel={L.start}
      dropTitle={from ? fmt(L.dropFrom, { from: from.toUpperCase() }) : undefined}
      zipName={L.zip}
      onFilesChange={(files) => setHasSvg(files.some((f) => f.kind === 'svg'))}
      plan={(src) => convertPlan(src, { ...opts, format }, '')}
      // SVG phóng to: vẽ lại vector ở độ phân giải cao (vẫn chỉ qua <img>, xem lib/image/svg.ts).
      decode={(f) =>
        f.kind === 'svg' && opts.svgScale > 1 ? () => rasterizeSvg(f.file, opts.svgScale) : null
      }
      notice={(kinds) => (kinds.includes('gif') ? <p class="alert-info">{L.gifNote}</p> : null)}
    >
      <Seg<ConvertFormat>
        label={L.format}
        value={format}
        options={[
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
        hint={webpOk === false ? L.webpOff : format === 'png' ? L.pngHint : undefined}
      />
      {format !== 'png' && (
        <QualityField locale={locale} value={opts.quality} onChange={(quality) => set({ quality })} />
      )}
      {format === 'jpeg' && (
        <ColorField
          label={L.bg}
          value={opts.background}
          onChange={(background) => set({ background })}
          hint={L.bgHint}
        />
      )}
      {hasSvg && (
        <Seg<number>
          label={L.svgScale}
          value={opts.svgScale}
          options={SVG_SCALES.map((s) => ({ value: s, label: `${s}×` }))}
          onChange={(svgScale) => set({ svgScale })}
          hint={L.svgHint}
        />
      )}
    </BatchImageTool>
  );
}
