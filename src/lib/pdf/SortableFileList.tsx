/**
 * Danh sách file sắp xếp được: giống `FileList` (src/ui/FileList.tsx) — nút lên/xuống/xoá cho bàn phím —
 * cộng thêm tay nắm kéo-thả (chuột + cảm ứng). Dùng cho Ghép PDF và Ảnh → PDF.
 */
import type { Locale } from '@/tools/registry';
import type { FileItem } from '@/ui/FileList';
import { formatBytes } from '@/lib/format';
import { t } from '@/i18n';
import { Icon } from '@/ui/Icon';
import { useSortable } from './sortable';
import { PDF_T } from './strings';

interface Props {
  items: FileItem[];
  locale: Locale;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  disabled?: boolean;
}

export function SortableFileList({ items, locale, onMove, onRemove, disabled }: Props) {
  const ui = t(locale).ui;
  const P = PDF_T[locale];
  const { drag, handleProps, itemProps } = useSortable(onMove, 'files');
  return (
    <ol class="space-y-2">
      {items.map((it, i) => {
        const dragging = drag?.from === i;
        const target = drag && drag.over === i && drag.from !== i;
        return (
          <li
            key={it.id}
            {...itemProps(i)}
            class={`card relative flex items-center gap-2 p-2 pr-1 ${dragging ? 'shadow-lg opacity-90' : ''} ${
              target ? 'ring-primary ring-2' : ''
            }`}
          >
            {!disabled && (
              <span
                {...handleProps(i)}
                class="text-muted flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center select-none active:cursor-grabbing"
                title={P.dragHandle}
                aria-hidden="true"
              >
                <Icon name="reorder" size={18} />
              </span>
            )}
            <span class="text-muted hidden w-6 shrink-0 text-center text-sm font-semibold sm:block">{i + 1}</span>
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
            <div class="flex shrink-0 flex-wrap justify-end">
              <button
                type="button"
                class="btn-icon"
                disabled={disabled || i === 0}
                onClick={() => onMove(i, i - 1)}
                aria-label={`${ui.moveUp}: ${it.name}`}
              >
                <Icon name="arrow-up" />
              </button>
              <button
                type="button"
                class="btn-icon"
                disabled={disabled || i === items.length - 1}
                onClick={() => onMove(i, i + 1)}
                aria-label={`${ui.moveDown}: ${it.name}`}
              >
                <Icon name="arrow-down" />
              </button>
              <button
                type="button"
                class="btn-icon"
                disabled={disabled}
                onClick={() => onRemove(i)}
                aria-label={`${ui.remove}: ${it.name}`}
              >
                <Icon name="x" />
              </button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
