import { useEffect, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { formatBytes } from '@/lib/format';
import { downloadText } from '@/lib/download';
import { sanitizeFilename, splitExt } from '@/lib/security/filename';
import { Seg, useId } from '@/lib/image/controls';
import { base64Length, MIME_OF, sizeLevel, snippets, toBase64, type SnippetKind } from './logic';

const ACCEPT: FileKind[] = ['png', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'avif'];
const MAX_BYTES = 5 * 1024 * 1024;
const SHOW_CHARS = 20_000;

const T = {
  vi: {
    drop: 'Thả ảnh cần chuyển sang Base64 (tối đa 5 MB)',
    reading: 'Đang đọc ảnh…',
    kind: 'Dạng đầu ra',
    kinds: { dataUrl: 'Data URL', base64: 'Base64 thuần', css: 'CSS background', img: 'Thẻ <img>', markdown: 'Markdown' } as Record<SnippetKind, string>,
    output: 'Kết quả',
    info: '{name} · {w} × {h} px · {size} → {b64} ký tự Base64',
    copy: 'Sao chép',
    download: 'Tải về .txt',
    other: 'Chọn ảnh khác',
    truncated: 'Ô trên chỉ hiển thị {n} ký tự đầu cho nhẹ trang. Nút Sao chép và Tải về luôn lấy đủ toàn bộ.',
    warn: 'Base64 dài hơn file gốc khoảng 33%. Với ảnh trên 10 KB, nên dùng file ảnh bình thường thay vì nhúng.',
    big: 'Ảnh khá lớn: nhúng Base64 sẽ làm HTML/CSS nặng và trình duyệt không lưu đệm ảnh riêng được. Hãy cân nhắc nén ảnh trước.',
    preview: 'Ảnh {name}',
  },
  en: {
    drop: 'Drop an image to convert to Base64 (up to 5 MB)',
    reading: 'Reading image…',
    kind: 'Output',
    kinds: { dataUrl: 'Data URL', base64: 'Raw Base64', css: 'CSS background', img: '<img> tag', markdown: 'Markdown' } as Record<SnippetKind, string>,
    output: 'Result',
    info: '{name} · {w} × {h} px · {size} → {b64} Base64 characters',
    copy: 'Copy',
    download: 'Download .txt',
    other: 'Choose another image',
    truncated: 'The box shows only the first {n} characters to keep the page light. Copy and Download always use the full text.',
    warn: 'Base64 is about 33% larger than the file. For images over 10 KB, a regular image file is usually better than embedding.',
    big: 'This image is fairly large: embedding it makes your HTML/CSS heavy and it cannot be cached separately. Consider compressing it first.',
    preview: 'Image {name}',
  },
} as const;

interface Loaded {
  cf: CheckedFile;
  b64: string;
  url: string;
  w: number;
  h: number;
}

function imageSize(url: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve({ w: im.naturalWidth, h: im.naturalHeight });
    im.onerror = () => resolve({ w: 0, h: 0 });
    im.src = url;
  });
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [data, setData] = useState<Loaded | null>(null);
  const [kind, setKind] = useState<SnippetKind>('dataUrl');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const areaId = useId('b64');

  useEffect(() => () => data && URL.revokeObjectURL(data.url), [data]);

  const open = async (files: CheckedFile[]) => {
    const cf = files[0];
    if (!cf) return;
    setBusy(true);
    setError(null);
    try {
      const bytes = new Uint8Array(await cf.file.arrayBuffer());
      const b64 = toBase64(bytes);
      // SVG/ảnh chỉ hiển thị qua <img> (script trong SVG không chạy ở ngữ cảnh này)
      const url = URL.createObjectURL(cf.file);
      const { w, h } = cf.width && cf.height ? { w: cf.width, h: cf.height } : await imageSize(url);
      setData({ cf, b64, url, w, h });
    } catch (e) {
      setError(describeError(e, ui, cf.file.name));
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <div class="space-y-3">
        <Dropzone locale={locale} accept={ACCEPT} onFiles={open} toolId={toolId} paste maxFileBytes={MAX_BYTES} title={L.drop} disabled={busy} />
        {busy && <p class="hint">{L.reading}</p>}
        <ErrorMessage messages={error} />
      </div>
    );
  }

  const [base] = splitExt(sanitizeFilename(data.cf.file.name || 'image'));
  const all = snippets(data.b64, MIME_OF[data.cf.kind], { width: data.w || undefined, height: data.h || undefined, alt: base });
  const text = all[kind];
  const shown = text.length > SHOW_CHARS ? `${text.slice(0, SHOW_CHARS)}…` : text;
  const level = sizeLevel(data.cf.file.size);

  return (
    <div class="space-y-6">
      <div class="card flex flex-wrap items-center gap-4 p-4">
        <img
          src={data.url}
          alt={fmt(L.preview, { name: data.cf.file.name })}
          width={data.w || 96}
          height={data.h || 96}
          class="checker h-24 w-24 shrink-0 rounded-lg object-contain"
        />
        <p class="text-muted min-w-0 flex-1 text-sm break-words">
          {fmt(L.info, {
            name: data.cf.file.name,
            w: data.w || '?',
            h: data.h || '?',
            size: formatBytes(data.cf.file.size, locale),
            b64: new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US').format(base64Length(data.cf.file.size)),
          })}
        </p>
      </div>
      {level !== 'ok' && <p class={level === 'big' ? 'alert-warning' : 'alert-info'}>{level === 'big' ? L.big : L.warn}</p>}
      <div class="card space-y-4 p-4 sm:p-5">
        <Seg<SnippetKind>
          label={L.kind}
          value={kind}
          options={(Object.keys(L.kinds) as SnippetKind[]).map((k) => ({ value: k, label: L.kinds[k] }))}
          onChange={setKind}
        />
        <div>
          <label for={areaId} class="label">
            {L.output}
          </label>
          <textarea id={areaId} class="field break-all" readOnly rows={8} value={shown} onFocus={(e) => e.currentTarget.select()} />
          {text.length > SHOW_CHARS && <p class="hint mt-1">{fmt(L.truncated, { n: SHOW_CHARS })}</p>}
        </div>
        <div class="flex flex-wrap gap-2">
          <CopyButton text={text} locale={locale} class="btn-primary" label={L.copy} />
          <button type="button" class="btn-secondary" onClick={() => downloadText(text, `${base}-${kind}.txt`)}>
            <Icon name="download" />
            {L.download}
          </button>
          <button type="button" class="btn-ghost" onClick={() => setData(null)}>
            {L.other}
          </button>
        </div>
      </div>
    </div>
  );
}
