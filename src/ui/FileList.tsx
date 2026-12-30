/**
 * Danh sách file đã chọn, có nút lên/xuống (sắp xếp bằng bàn phím được) và xoá.
 * Dùng cho Ghép PDF, Ảnh → PDF, xử lý ảnh hàng loạt.
 */
import type { Locale } from '@/tools/registry';
import { formatBytes } from '@/lib/format';
import { t } from '@/i18n';
import { Icon } from './Icon';

export interface FileItem {
  id: string;
  name: string;
  size: number;
  /** URL ảnh xem trước (object URL) nếu có. */
  thumb?: string;
  /** Dòng phụ: số trang, kích thước ảnh… */
  meta?: string;
}

interface Props {
  items: FileItem[];
  locale: Locale;
  onMove?: (from: number, to: number) => void;
  onRemove?: (index: number) => void;
}

export function FileList({ items, locale, onMove, onRemove }: Props) {
  const ui = t(locale).ui;
  return (
    <ol class="space-y-2">
      {items.map((it, i) => (
        <li key={it.id} class="card flex items-center gap-3 p-2 pr-1">
          <span class="text-muted w-6 shrink-0 text-center text-sm font-semibold">{i + 1}</span>
          {it.thumb ? (
            <img src={it.thumb} alt="" width={48} height={48} class="h-12 w-12 shrink-0 rounded-lg object-cover" />
          ) : (
            <span class="tone-pdf flex h-12 w-12 shrink-0 items-center justify-center rounded-lg">
              <Icon name="file" />
            </span>
          )}
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold" title={it.name}>
              {it.name}
            </p>
            <p class="text-muted text-sm">
              {formatBytes(it.size, locale)}
              {it.meta ? ` · ${it.meta}` : ''}
            </p>
          </div>
          {onMove && (
            <>
              <button
                type="button"
                class="btn-icon"
                disabled={i === 0}
                onClick={() => onMove(i, i - 1)}
                aria-label={`${ui.moveUp}: ${it.name}`}
              >
                <Icon name="arrow-up" />
              </button>
              <button
                type="button"
                class="btn-icon"
                disabled={i === items.length - 1}
                onClick={() => onMove(i, i + 1)}
                aria-label={`${ui.moveDown}: ${it.name}`}
              >
                <Icon name="arrow-down" />
              </button>
            </>
          )}
          {onRemove && (
            <button type="button" class="btn-icon" onClick={() => onRemove(i)} aria-label={`${ui.remove}: ${it.name}`}>
              <Icon name="x" />
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}

/** Di chuyển phần tử trong mảng (trả mảng mới). */
export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  const out = arr.slice();
  const [x] = out.splice(from, 1);
  if (x !== undefined) out.splice(Math.max(0, Math.min(out.length, to)), 0, x);
  return out;
}
