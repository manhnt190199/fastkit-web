/** Khối chữ đặt trên trang (Thêm chữ vào PDF, ngày ký trong Ký tên PDF): hiển thị xem trước + bảng chỉnh sửa. */
import type { Locale } from '@/tools/registry';
import { Icon } from '@/ui/Icon';
import { LINE_HEIGHT, TEXT_MAX_CHARS } from '@/tools/pdf/add-text-pdf/logic';
import type { PlacedItem } from './PagePlacer';
import type { StampText } from './tasks';
import { ColorField, NumberField } from './ui';
import { KIT_T } from './strings';

export interface TextItem extends PlacedItem {
  kind: 'text';
  text: string;
  size: number;
  color: string;
  bold: boolean;
}

/** Hiển thị khối chữ trên ảnh trang: cỡ chữ quy đổi pt → px, cùng font Nunito và khoảng cách dòng với PDF. */
export function TextItemView({ item, ptToPx }: { item: TextItem; ptToPx: number }) {
  return (
    <span
      class="block whitespace-pre"
      style={{ fontSize: `${Math.max(1, item.size * ptToPx)}px`, lineHeight: LINE_HEIGHT, color: item.color, fontWeight: item.bold ? 700 : 400 }}
    >
      {item.text || ' '}
    </span>
  );
}

const T = {
  vi: { text: 'Nội dung', multiline: 'Nhấn Enter để xuống dòng.', move: 'Kéo khối chữ trên trang để di chuyển, hoặc dùng phím mũi tên.' },
  en: { text: 'Text', multiline: 'Press Enter for a new line.', move: 'Drag the text on the page to move it, or use the arrow keys.' },
} as const;

export function TextItemPanel(props: { locale: Locale; item: TextItem; onChange: (patch: Partial<TextItem>) => void; onRemove: () => void }) {
  const K = KIT_T[props.locale];
  const L = T[props.locale];
  const { item } = props;
  return (
    <div class="card space-y-3 p-3">
      <div>
        <label class="label" for="ti-text">
          {L.text}
        </label>
        <textarea
          id="ti-text"
          class="field min-h-20 font-sans"
          maxLength={TEXT_MAX_CHARS}
          value={item.text}
          onInput={(e) => props.onChange({ text: e.currentTarget.value })}
          aria-describedby="ti-hint"
        />
        <p id="ti-hint" class="hint">
          {L.multiline} {L.move}
        </p>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <NumberField id="ti-size" label={K.fontSize} value={item.size} min={4} max={200} onChange={(size) => props.onChange({ size })} />
        <ColorField id="ti-color" label={K.color} value={item.color} onChange={(color) => props.onChange({ color })} />
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label class="check">
          <input type="checkbox" checked={item.bold} onChange={(e) => props.onChange({ bold: e.currentTarget.checked })} />
          <span>{K.bold}</span>
        </label>
        <button type="button" class="btn-ghost btn-sm text-error" onClick={props.onRemove}>
          <Icon name="trash" size={18} />
          {K.remove}
        </button>
      </div>
    </div>
  );
}

export const toStampText = (t: TextItem): StampText => ({
  page: t.page,
  x: t.x,
  y: t.y,
  text: t.text,
  size: t.size,
  color: t.color,
  bold: t.bold,
});
