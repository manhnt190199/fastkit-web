import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { BatchImageTool } from '@/lib/image/BatchImageTool';
import { QualityField, Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { compressPlan, MAX_EDGES, PRESETS, sanitizeOptions, type CompressFormat } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    start: 'Nén ảnh',
    suffix: '-nen',
    zip: 'anh-da-nen.zip',
    preset: 'Mức nén',
    presets: { light: 'Nhẹ', balanced: 'Cân bằng', strong: 'Mạnh' },
    maxEdge: 'Giới hạn cạnh dài',
    noLimit: 'Không giới hạn',
    edgeHint:
      'Thu nhỏ ảnh lớn (VD ảnh điện thoại 4000 px) giúp giảm dung lượng nhiều nhất. Ảnh nhỏ hơn giữ nguyên.',
    format: 'Định dạng đầu ra',
    keep: 'Giữ nguyên',
    webpOff: 'Trình duyệt này không xuất được WebP — hãy dùng JPG hoặc Chrome/Edge/Firefox bản mới.',
    jpgHint: 'JPG không có nền trong suốt: vùng trong suốt sẽ thành màu trắng.',
    pngNote:
      'PNG là định dạng nén không mất dữ liệu nên nén lại thường không nhỏ hơn bao nhiêu (thanh chất lượng không áp dụng cho PNG). Muốn giảm mạnh, hãy chọn WebP, hoặc JPG nếu ảnh không cần nền trong suốt. Nếu bản mới không nhỏ hơn, FastKit giữ nguyên bản gốc.',
    gifNote: 'Ảnh GIF chỉ lấy khung hình đầu tiên (ảnh động sẽ thành ảnh tĩnh).',
  },
  en: {
    start: 'Compress images',
    suffix: '-compressed',
    zip: 'compressed-images.zip',
    preset: 'Compression level',
    presets: { light: 'Light', balanced: 'Balanced', strong: 'Strong' },
    maxEdge: 'Limit the long edge',
    noLimit: 'No limit',
    edgeHint:
      'Scaling down big photos (e.g. 4000 px phone shots) saves the most space. Smaller images are left as is.',
    format: 'Output format',
    keep: 'Same as input',
    webpOff: "This browser can't export WebP — use JPG, or a recent Chrome, Edge or Firefox.",
    jpgHint: 'JPG has no transparency: transparent areas become white.',
    pngNote:
      "PNG is lossless, so re-compressing it rarely makes it much smaller (the quality slider doesn't apply to PNG). For a big reduction choose WebP, or JPG if you don't need transparency. If the new file isn't smaller, FastKit keeps the original.",
    gifNote: 'Only the first frame of a GIF is kept (animations become still images).',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const webpOk = useWebpSupport();
  const [opts, set] = useStoredOptions('compress-image:opts', sanitizeOptions);
  const format: CompressFormat = opts.format === 'webp' && webpOk === false ? 'keep' : opts.format;
  const preset = PRESETS.find((p) => Math.abs(p.quality - opts.quality) < 0.001)?.id ?? '';

  return (
    <BatchImageTool
      locale={locale}
      toolId={toolId}
      accept={ACCEPT}
      startLabel={L.start}
      zipName={L.zip}
      plan={(src) => compressPlan(src, { ...opts, format }, webpOk !== false, L.suffix)}
      notice={(kinds) => (
        <>
          {format === 'keep' && kinds.includes('png') && <p class="alert-info">{L.pngNote}</p>}
          {kinds.includes('gif') && <p class="alert-info">{L.gifNote}</p>}
        </>
      )}
    >
      <Seg<string>
        label={L.preset}
        value={preset}
        options={PRESETS.map((p) => ({
          value: p.id,
          label: `${L.presets[p.id]} · ${Math.round(p.quality * 100)}%`,
        }))}
        onChange={(id) => set({ quality: PRESETS.find((p) => p.id === id)?.quality ?? 0.8 })}
      />
      <QualityField locale={locale} value={opts.quality} onChange={(quality) => set({ quality })} />
      <Seg<number>
        label={L.maxEdge}
        value={opts.maxEdge}
        options={MAX_EDGES.map((v) => ({ value: v, label: v ? `${v} px` : L.noLimit }))}
        onChange={(maxEdge) => set({ maxEdge })}
        hint={L.edgeHint}
      />
      <Seg<CompressFormat>
        label={L.format}
        value={format}
        options={[
          { value: 'keep', label: L.keep },
          { value: 'jpeg', label: 'JPG' },
          {
            value: 'webp',
            label: 'WebP',
            disabled: webpOk === false,
            title: webpOk === false ? L.webpOff : undefined,
          },
        ]}
        onChange={(f) => set({ format: f })}
        hint={webpOk === false ? L.webpOff : format === 'jpeg' ? L.jpgHint : undefined}
      />
    </BatchImageTool>
  );
}
