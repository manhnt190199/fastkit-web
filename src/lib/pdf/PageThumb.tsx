/** Ô ảnh thu nhỏ một trang PDF (khung cố định tỉ lệ, ảnh chưa có thì hiện khung chờ). */
import type { ComponentChildren } from 'preact';

const ROTATE_CLASS: Record<number, string> = { 0: '', 90: 'rotate-90', 180: 'rotate-180', 270: '-rotate-90' };

interface Props {
  url?: string;
  label: string;
  /** Góc xoay hiển thị thêm (0/90/180/270), dùng cho công cụ Xoay trang. */
  rotation?: number;
  dim?: boolean;
  children?: ComponentChildren;
}

export function PageThumb({ url, label, rotation = 0, dim, children }: Props) {
  return (
    <div class={`bg-surface-2 relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg ${dim ? 'opacity-40' : ''}`}>
      {url ? (
        <img
          src={url}
          alt={label}
          loading="lazy"
          decoding="async"
          class={`max-h-full max-w-full bg-white object-contain shadow-sm transition-transform duration-200 ${
            rotation % 180 !== 0 ? 'scale-75' : ''
          } ${ROTATE_CLASS[rotation] ?? ''}`}
        />
      ) : (
        <span class="text-muted text-xs" aria-hidden="true">
          …
        </span>
      )}
      {children}
    </div>
  );
}
