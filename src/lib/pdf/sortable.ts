/**
 * Kéo-thả sắp xếp bằng Pointer Events (chuột, bút, cảm ứng) — dùng cho danh sách file và lưới trang.
 * - Chỉ "tay nắm" (handle) bắt sự kiện, có `touch-action: none` (class `touch-none`) nên phần còn lại
 *   của trang vẫn cuộn bình thường trên điện thoại.
 * - Phần tử đang kéo đi theo con trỏ (transform qua CSSOM — CSP cho phép), vị trí thả xác định bằng
 *   `elementsFromPoint` trên các phần tử có `data-sort-index` (bỏ qua chính phần tử đang kéo).
 * - Luôn đi kèm nút di chuyển cho bàn phím (do component tự render).
 */
import { useRef, useState } from 'preact/hooks';

interface DragState {
  from: number;
  over: number;
}

const THRESHOLD = 6;
const EDGE = 64;

export function useSortable(onMove: (from: number, to: number) => void, group: string) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const st = useRef<{
    id: number;
    from: number;
    over: number;
    x: number;
    y: number;
    sy: number;
    active: boolean;
    el: HTMLElement | null;
  } | null>(null);

  const findIndex = (x: number, y: number, self: HTMLElement | null): number | null => {
    for (const el of document.elementsFromPoint(x, y)) {
      const item = (el as HTMLElement).closest?.<HTMLElement>(`[data-sort-group="${group}"]`);
      if (item && item !== self) {
        const n = Number(item.dataset.sortIndex);
        if (Number.isInteger(n)) return n;
      }
    }
    return null;
  };

  const reset = () => {
    const s = st.current;
    if (s?.el) {
      s.el.style.transform = '';
      s.el.style.zIndex = '';
    }
    st.current = null;
    setDrag(null);
  };

  const handleProps = (index: number) => ({
    'data-drag-handle': '',
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0 || st.current) return;
      const handle = e.currentTarget as HTMLElement;
      const el = handle.closest<HTMLElement>(`[data-sort-group="${group}"]`);
      handle.setPointerCapture(e.pointerId);
      st.current = { id: e.pointerId, from: index, over: index, x: e.clientX, y: e.clientY, sy: window.scrollY, active: false, el };
    },
    onPointerMove: (e: PointerEvent) => {
      const s = st.current;
      if (!s || s.id !== e.pointerId) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (!s.active) {
        if (Math.hypot(dx, dy) < THRESHOLD) return;
        s.active = true;
        if (s.el) s.el.style.zIndex = '20';
      }
      e.preventDefault();
      if (s.el) s.el.style.transform = `translate(${dx}px, ${dy + window.scrollY - s.sy}px)`;
      const over = findIndex(e.clientX, e.clientY, s.el);
      if (over != null && over !== s.over) s.over = over;
      setDrag({ from: s.from, over: s.over });
      // Tự cuộn khi kéo sát mép màn hình
      if (e.clientY < EDGE) window.scrollBy(0, -12);
      else if (e.clientY > window.innerHeight - EDGE) window.scrollBy(0, 12);
    },
    onPointerUp: (e: PointerEvent) => {
      const s = st.current;
      if (!s || s.id !== e.pointerId) return;
      const { from, over, active } = s;
      reset();
      if (active && from !== over) onMove(from, over);
    },
    onPointerCancel: () => reset(),
  });

  const itemProps = (index: number) => ({ 'data-sort-group': group, 'data-sort-index': String(index) });

  return { drag, handleProps, itemProps };
}
