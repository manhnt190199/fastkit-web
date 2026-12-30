/**
 * Ô nhập ngày luôn hiển thị dd/mm/yyyy (kèm giờ HH:mm nếu cần), có nút mở lịch của trình duyệt.
 * Thay cho <input type="date">: ô gốc hiển thị theo ngôn ngữ máy (thường mm/dd/yyyy) và không đổi được.
 * Giá trị vào/ra là ISO ("yyyy-mm-dd" hoặc "yyyy-mm-ddTHH:mm[:ss]"); chưa nhập xong / sai → onValue('').
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './Icon';
import { autoSeparate, inRange, isoToText, textToIso, type TimePart } from './date-text';

interface Props {
  id: string;
  value: string;
  onValue: (iso: string) => void;
  /** Ngôn ngữ của thông báo lỗi. */
  locale?: 'vi' | 'en';
  time?: TimePart;
  /** Giới hạn ISO "yyyy-mm-dd". */
  min?: string;
  max?: string;
  /** Class thêm cho ô chữ (VD "w-auto"). */
  class?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
}

const MSG = {
  vi: {
    invalid: 'Ngày không hợp lệ. Nhập theo dạng {f}.',
    range: 'Chọn ngày từ {a} đến {b}.',
    pick: 'Mở lịch chọn ngày',
  },
  en: {
    invalid: 'Invalid date. Use the format {f}.',
    range: 'Choose a date from {a} to {b}.',
    pick: 'Open calendar',
  },
};

const FORMAT: Record<TimePart, string> = {
  none: 'dd/mm/yyyy',
  minute: 'dd/mm/yyyy hh:mm',
  second: 'dd/mm/yyyy hh:mm:ss',
};


export function DateField(p: Props) {
  const time = p.time ?? 'none';
  const t = MSG[p.locale ?? 'vi'];
  const [text, setText] = useState(() => isoToText(p.value, time));
  const [touched, setTouched] = useState(false);
  /** Giá trị gần nhất do chính ô này phát ra — để không ghi đè chữ đang gõ dở. */
  const emitted = useRef(p.value);
  const native = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (p.value !== emitted.current) {
      emitted.current = p.value;
      setText(isoToText(p.value, time));
    }
  }, [p.value, time]);

  const emit = (iso: string) => {
    emitted.current = iso;
    if (iso !== p.value) p.onValue(iso);
  };

  const parse = (s: string): { iso: string | null; error: string | null } => {
    if (!s.trim()) return { iso: null, error: null };
    const iso = textToIso(s, time);
    if (!iso) return { iso: null, error: t.invalid.replace('{f}', FORMAT[time]) };
    if (!inRange(iso, p.min, p.max))
      return {
        iso: null,
        error: t.range
          .replace('{a}', isoToText(p.min ?? '', 'none') || '…')
          .replace('{b}', isoToText(p.max ?? '', 'none') || '…'),
      };
    return { iso, error: null };
  };

  const onText = (s: string) => {
    setText(s);
    emit(parse(s).iso ?? '');
  };

  const { error } = parse(text);
  // Chỉ báo lỗi khi đã rời ô hoặc đã gõ đủ độ dài (tránh báo lỗi khi đang gõ dở).
  const showError = !!error && (touched || text.trim().length >= 10);
  const errId = `${p.id}-err`;
  const describedBy = [p['aria-describedby'], showError ? errId : ''].filter(Boolean).join(' ') || undefined;
  const nativeType = time === 'none' ? 'date' : 'datetime-local';

  return (
    <div class="min-w-0">
      <div class="flex items-center gap-1.5">
        <input
          id={p.id}
          class={`field tabular-nums ${p.class ?? ''}`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellcheck={false}
          placeholder={FORMAT[time]}
          size={time === 'none' ? 12 : time === 'minute' ? 18 : 21}
          maxLength={time === 'none' ? 12 : 22}
          value={text}
          aria-invalid={
            showError || p['aria-invalid'] === true || p['aria-invalid'] === 'true' ? 'true' : undefined
          }
          aria-describedby={describedBy}
          onInput={(e) => {
            const el = e.currentTarget;
            let v = el.value;
            // Vừa gõ thêm ở cuối ô → tự chèn "/" (và " ", ":" cho giờ) vì bàn phím số điện thoại không có các phím này.
            const typing = (e as InputEvent).inputType?.startsWith('insert') && el.selectionStart === v.length;
            if (typing) {
              const f = autoSeparate(v, time);
              if (f !== v && f.length <= el.maxLength) {
                v = f;
                el.value = f;
              }
            }
            onText(v);
          }}
          onBlur={() => {
            setTouched(true);
            const r = parse(text);
            if (r.iso) setText(isoToText(r.iso, time));
          }}
        />
        {/*
          Nút lịch = chính ô ngày gốc của trình duyệt, trong suốt, phủ lên biểu tượng. Chạm vào là chạm thẳng vào
          ô gốc → iPhone/Android mở bánh xe chọn ngày (iOS không hỗ trợ showPicker() trên ô ẩn). Máy tính: gọi
          showPicker() khi bấm. Giá trị đọc ra là ISO nên không phụ thuộc ngôn ngữ máy.
        */}
        <span class="text-muted hover:text-ink focus-within:ring-primary relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md focus-within:ring-2">
          <Icon name="calendar" size={20} />
          <input
            ref={native}
            type={nativeType}
            aria-label={t.pick}
            title={t.pick}
            class="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0"
            min={p.min}
            max={p.max}
            step={time === 'second' ? 1 : undefined}
            value={p.value}
            onClick={(e) => {
              try {
                (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
              } catch {
                /* iOS hoặc trình duyệt chặn — chạm vào ô gốc tự mở bảng chọn */
              }
            }}
            onChange={(e) => {
              const v = e.currentTarget.value;
              if (!v) return;
              const iso =
                time === 'none'
                  ? v.slice(0, 10)
                  : v.length === 16 && time === 'second'
                    ? `${v}:00`
                    : v.slice(0, time === 'second' ? 19 : 16);
              setText(isoToText(iso, time));
              setTouched(false);
              emit(iso);
            }}
          />
        </span>
      </div>
      {showError && (
        <p id={errId} class="text-error mt-1 text-sm" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
