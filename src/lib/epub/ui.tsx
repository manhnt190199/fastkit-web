/**
 * Phần giao diện dùng chung cho công cụ nhận MỘT file EPUB (EPUB → PDF, EPUB → TXT): khung thả file, đọc sách
 * (DOMParser trên luồng chính, nhường giao diện giữa các chương), thanh thông tin sách.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Locale } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { yieldToUI } from '@/lib/pdf/pdfjs';
import { browserParse } from './dom';
import { readEpub } from './read';
import { describeEpubError } from './errors';
import type { EpubBook } from './model';

export const EPUB_T = {
  vi: {
    reading: 'Đang đọc sách… {pct}%',
    changeFile: 'Chọn file khác',
    chapters: '{count} chương',
    by: 'của {author}',
    privacy: 'Sách được xử lý ngay trong trình duyệt, không tải lên máy chủ.',
  },
  en: {
    reading: 'Reading the book… {pct}%',
    changeFile: 'Choose another file',
    chapters: '{count} chapters',
    by: 'by {author}',
    privacy: 'The book is processed in your browser and never uploaded.',
  },
} as const;

export interface OpenedEpub {
  file: File;
  book: EpubBook;
}

/** Mở một file EPUB. `images`: giữ bytes ảnh (cần cho EPUB → PDF). */
export function useEpubFile(locale: Locale, images: boolean) {
  const [epub, setEpub] = useState<OpenedEpub | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const token = useRef(0);
  useEffect(
    () => () => {
      token.current++;
    },
    [],
  );

  const open = async (files: CheckedFile[]) => {
    const f = files[0];
    if (!f) return;
    const my = ++token.current;
    setEpub(null);
    setError(null);
    setProgress(0);
    try {
      const bytes = new Uint8Array(await f.file.arrayBuffer());
      let last = 0;
      const book = await readEpub(bytes, browserParse, {
        images,
        onProgress: async (v) => {
          if (my !== token.current) throw new Error('cancelled');
          // Nhường giao diện khoảng mỗi 5% (sách nhiều chương nhỏ không bị chậm vì setTimeout)
          if (v - last >= 0.05 || v === 1) {
            last = v;
            setProgress(v);
            await yieldToUI();
          }
        },
      });
      if (my === token.current) setEpub({ file: f.file, book });
    } catch (e) {
      if (my === token.current) setError(describeEpubError(e, locale, f.file.name));
    } finally {
      if (my === token.current) setProgress(null);
    }
  };

  const clear = () => {
    token.current++;
    setEpub(null);
    setError(null);
    setProgress(null);
  };

  return { epub, progress, error, open, clear };
}

export function EpubDrop(props: {
  locale: Locale;
  toolId: string;
  title: string;
  progress: number | null;
  error: string | null;
  onFiles: (files: CheckedFile[]) => void;
}) {
  const L = EPUB_T[props.locale];
  return (
    <div class="space-y-4">
      <Dropzone
        locale={props.locale}
        accept={['epub']}
        toolId={props.toolId}
        onFiles={props.onFiles}
        title={props.title}
        disabled={props.progress !== null}
      />
      {props.progress !== null && (
        <ProgressBar value={props.progress} label={fmt(L.reading, { pct: Math.round(props.progress * 100) })} />
      )}
      <ErrorMessage messages={props.error} />
      <p class="hint">{L.privacy}</p>
    </div>
  );
}

export function EpubFileBar({
  locale,
  epub,
  onChange,
  disabled,
}: {
  locale: Locale;
  epub: OpenedEpub;
  onChange: () => void;
  disabled?: boolean;
}) {
  const L = EPUB_T[locale];
  const { book, file } = epub;
  const chapters = book.chapters.filter((c) => c.blocks.length).length;
  return (
    <div class="card flex items-center gap-3 p-3">
      <span class="tone-pdf flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
        <Icon name="dc-epub-pdf" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold" title={book.title || file.name}>
          {book.title || file.name}
        </p>
        <p class="text-muted truncate text-sm">
          {[book.author ? fmt(L.by, { author: book.author }) : '', fmt(L.chapters, { count: chapters }), formatBytes(file.size, locale)]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      <button type="button" class="btn-ghost btn-sm shrink-0" onClick={onChange} disabled={disabled}>
        {L.changeFile}
      </button>
    </div>
  );
}
