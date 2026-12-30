/** Bảng thuộc tính của Sửa PDF: chỉnh đối tượng đang chọn, hoặc kiểu mặc định của công cụ đang dùng. */
import type { Ref } from 'preact';
import type { Locale } from '@/tools/registry';
import { Icon } from '@/ui/Icon';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { ColorField, NumberField, RangeField } from '@/lib/pdf-kit/ui';
import { TEXT_MAX_CHARS, type EditObj, type ToolKind } from './logic';
import type { Style } from './Surface';

const T = {
  vi: {
    props: 'Thuộc tính',
    defaults: 'Kiểu cho đối tượng mới',
    text: 'Nội dung chữ',
    textHint: 'Nhấn Enter để xuống dòng. Kéo chấm tròn ở góc để phóng to/thu nhỏ chữ.',
    stroke: 'Màu nét',
    border: 'Màu viền',
    width: 'Độ dày nét',
    borderWidth: 'Độ dày viền (0 = không viền)',
    fillOn: 'Tô nền',
    fill: 'Màu nền',
    cover: 'Ô trắng che nội dung cũ',
    coverHint: 'Vẽ ô chữ nhật nền trắng, không viền đè lên chữ cũ, rồi thêm chữ mới lên trên.',
    hl: 'Màu tô sáng',
    image: 'Kéo ảnh để di chuyển, kéo chấm tròn ở góc để đổi cỡ (giữ tỉ lệ; giữ Shift để kéo tự do).',
    pen: 'Kéo nét vẽ để di chuyển.',
    line: 'Kéo hai đầu mút để đổi hướng, độ dài. Giữ Shift khi vẽ để thẳng góc 45°.',
    del: 'Xoá đối tượng',
    selectHint: 'Bấm vào một đối tượng đã thêm để chọn, kéo để di chuyển. Phím Delete để xoá, phím mũi tên để dịch từng chút.',
  },
  en: {
    props: 'Properties',
    defaults: 'Style for new objects',
    text: 'Text',
    textHint: 'Press Enter for a new line. Drag the corner dot to make the text bigger or smaller.',
    stroke: 'Stroke color',
    border: 'Border color',
    width: 'Stroke width',
    borderWidth: 'Border width (0 = none)',
    fillOn: 'Fill',
    fill: 'Fill color',
    cover: 'White box to cover old content',
    coverHint: 'Draw a white, borderless rectangle over old text, then add new text on top.',
    hl: 'Highlight color',
    image: 'Drag the image to move it; drag a corner dot to resize (keeps proportions; hold Shift to resize freely).',
    pen: 'Drag the drawing to move it.',
    line: 'Drag either end to change direction or length. Hold Shift while drawing to snap to 45°.',
    del: 'Delete object',
    selectHint: 'Click an object you added to select it, drag to move. Press Delete to remove, arrow keys to nudge.',
  },
} as const;

export const PANEL_T = T;

interface Props {
  locale: Locale;
  tool: ToolKind;
  obj: EditObj | null;
  style: Style;
  textRef: Ref<HTMLTextAreaElement>;
  disabled?: boolean;
  /** Sửa đối tượng đang chọn; `field` dùng để gộp nhiều lần sửa liên tiếp thành một bước hoàn tác. */
  onChange: (patch: Partial<EditObj>, field: string) => void;
  onStyle: (patch: Partial<Style>) => void;
  onDelete: () => void;
}

export function Panel(props: Props) {
  const L = T[props.locale];
  const K = KIT_T[props.locale];
  const { obj, style, tool } = props;
  /** Đổi thuộc tính: có đối tượng đang chọn → sửa nó (và nhớ làm mặc định); không → chỉ đổi mặc định. */
  const both = (objPatch: Partial<EditObj>, stylePatch: Partial<Style>, field: string) => {
    if (obj) props.onChange(objPatch, field);
    props.onStyle(stylePatch);
  };
  const kind = obj ? obj.type : tool;

  const strokeFields = (color: string, width: number, min: number, isRect: boolean) => (
    <>
      <ColorField
        id="ep-stroke"
        label={isRect ? L.border : L.stroke}
        value={color}
        onChange={(v) => both(isRect ? { stroke: v } : { color: v }, { color: v }, 'stroke')}
      />
      <RangeField
        id="ep-width"
        label={isRect ? L.borderWidth : L.width}
        value={width}
        min={min}
        max={20}
        step={0.5}
        display={`${width} pt`}
        onChange={(v) => both(isRect ? { strokeWidth: v } : { width: v }, isRect ? { rectWidth: v } : { width: v }, 'width')}
      />
    </>
  );

  let body;
  if (kind === 'text') {
    const t = obj?.type === 'text' ? obj : null;
    body = (
      <>
        {t && (
          <div>
            <label class="label" for="ep-text">
              {L.text}
            </label>
            <textarea
              id="ep-text"
              ref={props.textRef}
              class="field min-h-24 font-sans"
              maxLength={TEXT_MAX_CHARS}
              value={t.text}
              disabled={props.disabled}
              onInput={(e) => props.onChange({ text: e.currentTarget.value }, 'text')}
              aria-describedby="ep-text-hint"
            />
            <p id="ep-text-hint" class="hint mt-1">
              {L.textHint}
            </p>
          </div>
        )}
        <div class="grid grid-cols-2 gap-3">
          <NumberField
            id="ep-size"
            label={K.fontSize}
            value={t?.size ?? style.textSize}
            min={4}
            max={200}
            step={0.5}
            onChange={(v) => both({ size: v }, { textSize: v }, 'size')}
          />
          <ColorField id="ep-tcolor" label={K.color} value={t?.color ?? style.textColor} onChange={(v) => both({ color: v }, { textColor: v }, 'tcolor')} />
        </div>
        <label class="check">
          <input
            type="checkbox"
            checked={t?.bold ?? style.bold}
            onChange={(e) => both({ bold: e.currentTarget.checked }, { bold: e.currentTarget.checked }, 'bold')}
          />
          <span>{K.bold}</span>
        </label>
      </>
    );
  } else if (kind === 'rect') {
    const r = obj?.type === 'rect' ? obj : null;
    const fillOn = r ? r.fill != null : style.fillOn;
    const fill = r?.fill ?? style.fill;
    body = (
      <>
        {strokeFields(r?.stroke ?? style.color, r?.strokeWidth ?? style.rectWidth, 0, true)}
        <label class="check">
          <input
            type="checkbox"
            checked={fillOn}
            onChange={(e) => {
              const on = e.currentTarget.checked;
              // Bỏ nền mà không có viền → hình biến mất; tự thêm viền mảnh
              both(on ? { fill } : { fill: null, ...(r && r.strokeWidth <= 0 ? { strokeWidth: 1 } : {}) }, { fillOn: on }, 'fill');
            }}
          />
          <span>{L.fillOn}</span>
        </label>
        {fillOn && <ColorField id="ep-fill" label={L.fill} value={fill} onChange={(v) => both({ fill: v }, { fill: v, fillOn: true }, 'fillc')} />}
        <div>
          <button
            type="button"
            class="btn-secondary btn-sm"
            onClick={() => both({ fill: '#ffffff', strokeWidth: 0 }, { fill: '#ffffff', fillOn: true, rectWidth: 0 }, 'cover')}
          >
            {L.cover}
          </button>
          <p class="hint mt-1">{L.coverHint}</p>
        </div>
      </>
    );
  } else if (kind === 'line' || kind === 'arrow' || kind === 'pen') {
    const s = obj && (obj.type === 'line' || obj.type === 'arrow' || obj.type === 'pen') ? obj : null;
    body = (
      <>
        {strokeFields(s?.color ?? style.color, s?.width ?? style.width, 0.5, false)}
        {obj && <p class="hint">{kind === 'pen' ? L.pen : L.line}</p>}
      </>
    );
  } else if (kind === 'highlight') {
    const h = obj?.type === 'highlight' ? obj : null;
    body = <ColorField id="ep-hl" label={L.hl} value={h?.color ?? style.hl} onChange={(v) => both({ color: v }, { hl: v }, 'hl')} />;
  } else if (kind === 'image') {
    body = <p class="hint">{L.image}</p>;
  } else {
    body = <p class="hint">{L.selectHint}</p>;
  }

  return (
    <div class="card space-y-3 p-3">
      <h3 class="font-bold">{obj ? L.props : kind === 'select' ? L.props : L.defaults}</h3>
      {body}
      {obj && (
        <button type="button" class="btn-ghost btn-sm text-error" onClick={props.onDelete} disabled={props.disabled}>
          <Icon name="trash" size={18} />
          {L.del}
        </button>
      )}
    </div>
  );
}
