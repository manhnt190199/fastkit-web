import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { BatchImageTool } from '@/lib/image/BatchImageTool';
import { QualityField, Seg, useStoredOptions } from '@/lib/image/controls';
import { Icon } from '@/ui/Icon';
import { heicPlan, sanitizeOptions, variantFormat, type HeicFormat, type HeicOptions } from './logic';

const T = {
  vi: {
    drop: 'Kéo thả ảnh HEIC vào đây',
    start: 'Chuyển sang {fmt}',
    zip: 'anh-heic-da-chuyen.zip',
    format: 'Định dạng đầu ra',
    jpgHint: 'JPG mở được ở mọi nơi, dung lượng nhỏ — phù hợp gửi Zalo, email, nộp hồ sơ.',
    pngHint: 'PNG không nén mất dữ liệu nhưng file lớn hơn JPG nhiều lần.',
    info: 'Safari (iPhone, Mac) tự đọc được HEIC. Trên Chrome, Edge, Firefox, FastKit sẽ tải bộ giải mã HEIC (khoảng 3 MB, chỉ tải một lần) — việc giải mã vẫn chạy ngay trên máy bạn, ảnh không được gửi đi đâu.',
    busy: 'Ảnh đầu tiên có thể mất vài giây nếu cần tải bộ giải mã HEIC.',
  },
  en: {
    drop: 'Drop HEIC photos here',
    start: 'Convert to {fmt}',
    zip: 'converted-heic.zip',
    format: 'Output format',
    jpgHint: 'JPG opens everywhere and stays small — ideal for email, chat apps and online forms.',
    pngHint: 'PNG is lossless but files are several times bigger than JPG.',
    info: "Safari (iPhone, Mac) reads HEIC natively. In Chrome, Edge and Firefox, FastKit loads a HEIC decoder (about 3 MB, downloaded once) — decoding still happens on your device and your photos aren't sent anywhere.",
    busy: 'The first photo may take a few seconds if the HEIC decoder needs to load.',
  },
} as const;

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const [stored, setStored] = useStoredOptions('heic-to-jpg:opts', sanitizeOptions);
  // Trang biến thể /heic-sang-png: chọn sẵn PNG, không ghi đè lựa chọn đã lưu của trang chính.
  const [variantFmt, setVariantFmt] = useState<HeicFormat | undefined>(() => variantFormat(variant));
  const opts: HeicOptions = variantFmt ? { ...stored, format: variantFmt } : stored;
  const set = (p: Partial<HeicOptions>) => {
    const { format: f, ...rest } = p;
    if (variantFmt && f) {
      setVariantFmt(f);
      if (Object.keys(rest).length) setStored(rest);
    } else setStored(p);
  };
  return (
    <div class="space-y-4">
      <p class="alert-info">
        <Icon name="info" class="mt-0.5 shrink-0" />
        <span>{L.info}</span>
      </p>
      <BatchImageTool
        locale={locale}
        toolId={toolId}
        accept={['heic']}
        dropTitle={L.drop}
        startLabel={L.start.replace('{fmt}', opts.format === 'png' ? 'PNG' : 'JPG')}
        zipName={L.zip}
        busyHint={L.busy}
        plan={(src) => heicPlan(src, opts)}
      >
        <Seg<HeicFormat>
          label={L.format}
          value={opts.format}
          options={[
            { value: 'jpeg', label: 'JPG' },
            { value: 'png', label: 'PNG' },
          ]}
          onChange={(format) => set({ format })}
          hint={opts.format === 'png' ? L.pngHint : L.jpgHint}
        />
        {opts.format === 'jpeg' && (
          <QualityField locale={locale} value={opts.quality} onChange={(quality) => set({ quality })} />
        )}
      </BatchImageTool>
    </div>
  );
}
