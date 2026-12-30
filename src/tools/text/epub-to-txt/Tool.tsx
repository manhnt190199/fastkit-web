/**
 * EPUB sang TXT: đọc sách bằng src/lib/epub (DOMParser, không chèn nội dung sách vào trang), ghép chữ theo chương
 * (src/lib/epub/text.ts). Xem trước, sao chép, tải .txt (UTF-8). Tuỳ chọn giữ/bỏ dòng trống và dòng phân cách chương.
 */
import { useMemo } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { withExtension } from '@/lib/security/filename';
import { downloadText } from '@/lib/download';
import { formatNumber } from '@/lib/format';
import { fmt } from '@/i18n';
import { useStoredOpts, bool } from '@/lib/pdf-kit/useStoredOpts';
import { EpubDrop, EpubFileBar, EPUB_T, useEpubFile } from '@/lib/epub/ui';
import { bookToText } from '@/lib/epub/text';

const T = {
  vi: {
    dropTitle: 'Kéo thả file EPUB cần lấy chữ vào đây',
    blankLines: 'Giữ dòng trống giữa các đoạn',
    separators: 'Thêm dòng phân cách và tên chương trước mỗi chương',
    result: 'Văn bản',
    stats: '{chars} ký tự · {words} từ · {lines} dòng',
    previewCut: 'Khung xem trước chỉ hiện {shown} ký tự đầu; nút Sao chép và Tải về luôn lấy đủ toàn bộ.',
    download: 'Tải file .txt',
    noText: 'Sách này không có chữ (có thể chỉ gồm hình ảnh, VD truyện tranh, sách tranh).',
    note: 'Chỉ lấy chữ: hình ảnh, định dạng (đậm, nghiêng, màu) và bố cục bảng không được giữ. Danh sách có ký hiệu “•” hoặc số thứ tự, ô bảng cách nhau bằng dấu tab.',
  },
  en: {
    dropTitle: 'Drop the EPUB file to extract text from here',
    blankLines: 'Keep blank lines between paragraphs',
    separators: 'Add a separator line and the chapter title before each chapter',
    result: 'Text',
    stats: '{chars} characters · {words} words · {lines} lines',
    previewCut: 'The preview shows the first {shown} characters; Copy and Download always include the full text.',
    download: 'Download .txt',
    noText: 'This book has no text (it may contain only images, such as comics or picture books).',
    note: 'Only the text is extracted: images, formatting (bold, italic, colors) and table layouts are not kept. List items keep their “•” or number, table cells are separated by tabs.',
  },
} as const;

interface Opts {
  blankLines: boolean;
  separators: boolean;
}

/** Giới hạn ký tự hiển thị trong ô xem trước (textarea quá dài làm trình duyệt chậm). */
const PREVIEW_CHARS = 200_000;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const { epub, progress, error, open, clear } = useEpubFile(locale, false);
  const [o, set] = useStoredOpts<Opts>('epub-to-txt:opts', (v) => ({
    blankLines: bool(v.blankLines, true),
    separators: bool(v.separators, true),
  }));

  const text = useMemo(() => (epub ? bookToText(epub.book, o) : ''), [epub, o.blankLines, o.separators]);
  const stats = useMemo(() => {
    const words = text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
    return { chars: text.length, words, lines: text ? text.split('\n').length - 1 : 0 };
  }, [text]);

  if (!epub) return <EpubDrop locale={locale} toolId={toolId} title={L.dropTitle} progress={progress} error={error} onFiles={open} />;

  const hasText = epub.book.chapters.some((c) => c.blocks.some((b) => b.k === 'p' || b.k === 'h'));
  const preview = text.length > PREVIEW_CHARS ? `${text.slice(0, PREVIEW_CHARS)}…` : text;
  const name = withExtension(epub.file.name, 'txt');

  return (
    <div class="space-y-5">
      <EpubFileBar locale={locale} epub={epub} onChange={clear} />
      {!hasText ? (
        <div class="alert-warning">
          <Icon name="alert" class="mt-0.5 shrink-0" />
          <p>{L.noText}</p>
        </div>
      ) : (
        <>
          <div class="space-y-2">
            <label class="check">
              <input type="checkbox" checked={o.blankLines} onChange={(e) => set({ blankLines: e.currentTarget.checked })} />
              <span>{L.blankLines}</span>
            </label>
            <label class="check">
              <input type="checkbox" checked={o.separators} onChange={(e) => set({ separators: e.currentTarget.checked })} />
              <span>{L.separators}</span>
            </label>
          </div>
          <div class="space-y-2">
            <label class="label" for="e2t-out">
              {L.result}
            </label>
            <textarea id="e2t-out" class="field min-h-80" readOnly value={preview} spellcheck={false} aria-describedby="e2t-stats" />
            <p id="e2t-stats" class="hint">
              {fmt(L.stats, {
                chars: formatNumber(stats.chars, locale),
                words: formatNumber(stats.words, locale),
                lines: formatNumber(stats.lines, locale),
              })}
            </p>
            {text.length > PREVIEW_CHARS && <p class="hint">{fmt(L.previewCut, { shown: formatNumber(PREVIEW_CHARS, locale) })}</p>}
          </div>
          <div class="flex flex-wrap gap-2">
            <CopyButton text={text} locale={locale} class="btn-primary" />
            <button type="button" class="btn-secondary" onClick={() => downloadText(text, name)}>
              <Icon name="download" />
              {L.download}
            </button>
          </div>
          <p class="hint">{L.note}</p>
        </>
      )}
      <p class="hint">{EPUB_T[locale].privacy}</p>
    </div>
  );
}
