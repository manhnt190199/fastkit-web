/** Sách EPUB (mô hình ./model.ts) → văn bản thuần, có dòng phân cách giữa các chương. Hàm thuần. */
import type { Block, EpubBook } from './model';
import { runsText } from './model';

export interface TextOptions {
  /** Dòng trống giữa các đoạn (false → mỗi đoạn một dòng, bỏ mọi dòng trống). */
  blankLines: boolean;
  /** Thêm dòng phân cách + tên chương trước mỗi chương. */
  separators: boolean;
}

export const SEPARATOR = '='.repeat(40);

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();

function blockText(b: Block): string | null {
  switch (b.k) {
    case 'h':
      return oneLine(runsText(b.runs).replace(/\t/g, ' '));
    case 'hr':
      return '* * *';
    case 'img':
      return null;
    case 'p': {
      const raw = runsText(b.runs);
      let text = b.pre
        ? raw
        : raw
            .split('\n')
            .map((l) => l.replace(/ +/g, ' ').trim())
            .join('\n');
      if (b.list) {
        const pad = '  '.repeat(Math.max(0, b.list.depth - 1));
        const head = b.list.marker ? `${b.list.marker} ` : '  ';
        text = text
          .split('\n')
          .map((l, i) => (i === 0 ? pad + head : pad + ' '.repeat(head.length)) + l)
          .join('\n');
      }
      if (b.quote) {
        const q = '    '.repeat(Math.min(4, b.quote));
        text = text
          .split('\n')
          .map((l) => q + l)
          .join('\n');
      }
      return text.trim() ? text.replace(/\s+$/, '') : null;
    }
  }
}

export function bookToText(book: Pick<EpubBook, 'title' | 'author' | 'chapters'>, opts: TextOptions): string {
  const parts: string[] = [];
  const head = [oneLine(book.title), oneLine(book.author)].filter(Boolean);
  if (head.length) parts.push(head.join('\n'));
  for (const ch of book.chapters) {
    let blocks = ch.blocks;
    const paras = blocks.map(blockText).filter((t): t is string => t !== null);
    if (!paras.some((t) => t !== '* * *')) continue; // chương không có chữ (VD trang bìa chỉ có ảnh)
    if (opts.separators) {
      const title = ch.title ? oneLine(ch.title) : '';
      // Tên chương trùng tiêu đề đầu chương → không lặp lại
      const first = blocks[0];
      if (title && first?.k === 'h' && oneLine(runsText(first.runs)) === title) blocks = blocks.slice(1);
      parts.push(title ? `${SEPARATOR}\n${title}\n${SEPARATOR}` : SEPARATOR);
    }
    for (const t of blocks.map(blockText)) if (t !== null) parts.push(t);
  }
  let text = parts.join(opts.blankLines ? '\n\n' : '\n');
  if (!opts.blankLines) text = text.replace(/\n[ \t]*\n+/g, '\n');
  return text.replace(/\s+$/, '') + '\n';
}
