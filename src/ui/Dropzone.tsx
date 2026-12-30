/**
 * Vùng kéo-thả file dùng chung cho mọi công cụ xử lý file.
 * - Kiểm tra số lượng, dung lượng, loại file bằng MAGIC BYTES, số pixel ảnh (đọc header).
 * - Hỗ trợ: kéo thả, bấm chọn, bàn phím (là một <button>), dán ảnh từ clipboard (tuỳ chọn),
 *   nhận file chuyển từ trang chủ (handoff qua IndexedDB, không qua mạng).
 * - Ghi tên + ảnh thu nhỏ vào lịch sử "Gần đây" trên trình duyệt (tắt được; không gửi đi đâu).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { FileKind, Locale } from '@/tools/registry';
import { LIMITS } from '@/config/limits';
import { validateAnyFiles, validateFiles, type AnyFile, type CheckedFile } from '@/lib/security/validate-files';
import { acceptAttr, KIND_LABEL } from '@/lib/security/magic-bytes';
import { formatBytes } from '@/lib/format';
import { takeHandoff } from '@/lib/handoff';
import { recordFiles } from '@/lib/file-history';
import { t, fmt } from '@/i18n';
import { Icon } from './Icon';
import { ErrorMessage } from './ErrorMessage';

export interface DropzoneProps {
  locale: Locale;
  accept: FileKind[];
  onFiles: (files: CheckedFile[]) => void;
  multiple?: boolean;
  maxFiles?: number;
  maxFileBytes?: number;
  /** Tổng dung lượng tối đa mỗi lần; mặc định max(LIMITS.maxTotalBytes, maxFileBytes) để một file lớn được phép vẫn qua. */
  maxTotalBytes?: number;
  /** Nhận file chuyển từ trang chủ cho công cụ này. */
  toolId?: string;
  /** Cho phép dán ảnh từ clipboard. */
  paste?: boolean;
  /** Dạng thu gọn (một nút "Thêm file") khi đã có file. */
  compact?: boolean;
  /** Tiêu đề thay thế. */
  title?: string;
  disabled?: boolean;
}

/**
 * Biến thể nhận MỌI loại file (VD nén ZIP): không kiểm tra magic bytes nhưng vẫn giới hạn số file, dung lượng
 * từng file và tổng dung lượng (LIMITS). Không ghi lịch sử "Gần đây", không nhận file chuyển từ trang chủ.
 */
export interface AnyFileDropzoneProps {
  locale: Locale;
  onFiles: (files: AnyFile[]) => void;
  multiple?: boolean;
  maxFiles?: number;
  maxFileBytes?: number;
  /** Tổng dung lượng tối đa (mặc định max(LIMITS.maxTotalBytes, maxFileBytes)) — VD phần còn lại khi thêm file nhiều lần. */
  maxTotalBytes?: number;
  /** Dòng "Hỗ trợ: …" (VD "mọi loại file"). */
  typesLabel: string;
  compact?: boolean;
  title?: string;
  disabled?: boolean;
}

interface ViewProps<T> {
  locale: Locale;
  validate: (files: File[], maxFiles: number, maxFileBytes: number) => Promise<{ ok: T[]; errors: string[] }>;
  onAccepted: (files: T[]) => void;
  typesText: string;
  acceptAttr?: string;
  multiple: boolean;
  maxFiles: number;
  maxFileBytes: number;
  toolId?: string;
  paste: boolean;
  compact: boolean;
  title?: string;
  disabled?: boolean;
}

export function Dropzone(props: DropzoneProps) {
  const { locale, accept, onFiles, multiple = false, toolId, paste = false, compact = false, disabled } = props;
  const maxFiles = multiple ? (props.maxFiles ?? LIMITS.maxFiles) : 1;
  const maxFileBytes = props.maxFileBytes ?? LIMITS.maxFileBytes;
  const ui = t(locale).ui;
  return (
    <DropzoneView<CheckedFile>
      locale={locale}
      validate={(list, max, maxBytes) =>
        validateFiles(
          list,
          {
            accept,
            locale,
            maxFiles: max,
            maxFileBytes: maxBytes,
            maxTotalBytes: props.maxTotalBytes ?? Math.max(LIMITS.maxTotalBytes, maxBytes),
          },
          ui,
        )
      }
      onAccepted={(ok) => {
        onFiles(ok);
        // Lịch sử "Gần đây": chỉ tên/dung lượng/ảnh thu nhỏ, lưu trên trình duyệt này (xem lib/file-history).
        if (toolId) void recordFiles(toolId, ok);
      }}
      typesText={[...new Set(accept.map((k) => KIND_LABEL[k]))].join(', ')}
      acceptAttr={acceptAttr(accept)}
      multiple={multiple}
      maxFiles={maxFiles}
      maxFileBytes={maxFileBytes}
      toolId={toolId}
      paste={paste}
      compact={compact}
      title={props.title}
      disabled={disabled}
    />
  );
}

export function AnyFileDropzone(props: AnyFileDropzoneProps) {
  const { locale, onFiles, multiple = false, compact = false, disabled } = props;
  const maxFiles = multiple ? (props.maxFiles ?? LIMITS.maxFiles) : 1;
  const maxFileBytes = props.maxFileBytes ?? LIMITS.maxFileBytes;
  const ui = t(locale).ui;
  return (
    <DropzoneView<AnyFile>
      locale={locale}
      validate={(list, max, maxBytes) =>
        validateAnyFiles(
          list,
          {
            locale,
            maxFiles: max,
            maxFileBytes: maxBytes,
            maxTotalBytes: props.maxTotalBytes ?? Math.max(LIMITS.maxTotalBytes, maxBytes),
          },
          ui,
        )
      }
      onAccepted={onFiles}
      typesText={props.typesLabel}
      multiple={multiple}
      maxFiles={maxFiles}
      maxFileBytes={maxFileBytes}
      paste={false}
      compact={compact}
      title={props.title}
      disabled={disabled}
    />
  );
}

function DropzoneView<T>(props: ViewProps<T>) {
  const { locale, validate, onAccepted, multiple, maxFiles, maxFileBytes, toolId, paste, compact, disabled } = props;
  const ui = t(locale).ui;
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const depth = useRef(0);

  const handle = async (list: File[]) => {
    if (!list.length || disabled) return;
    setBusy(true);
    try {
      const res = await validate(list, maxFiles, maxFileBytes);
      setErrors(res.errors);
      if (res.ok.length) onAccepted(res.ok);
    } finally {
      setBusy(false);
    }
  };

  // File chuyển từ trang chủ
  useEffect(() => {
    if (!toolId) return;
    let alive = true;
    takeHandoff(toolId).then((files) => {
      if (alive && files.length) void handle(files);
    });
    return () => {
      alive = false;
    };
    // Chỉ chạy một lần khi mount (handle dùng state mới nhất qua closure là đủ).
  }, [toolId]);

  // Dán ảnh từ clipboard
  useEffect(() => {
    if (!paste) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length) {
        e.preventDefault();
        handle(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const types = props.typesText;
  const open = () => input.current?.click();

  const dragProps = {
    onDragEnter: (e: DragEvent) => {
      e.preventDefault();
      depth.current++;
      setOver(true);
    },
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    },
    onDragLeave: () => {
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setOver(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      handle(Array.from(e.dataTransfer?.files ?? []));
    },
  };

  const fileInput = (
    <input
      ref={input}
      type="file"
      class="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      accept={props.acceptAttr}
      multiple={multiple}
      onChange={(e) => {
        const el = e.currentTarget;
        const files = Array.from(el.files ?? []);
        el.value = ''; // cho phép chọn lại cùng file
        handle(files);
      }}
    />
  );

  if (compact) {
    return (
      <div class="space-y-2" {...dragProps}>
        <button type="button" class="btn-secondary" onClick={open} disabled={busy || disabled}>
          <Icon name="plus" />
          {props.title ?? ui.dropButton}
        </button>
        {fileInput}
        <ErrorMessage messages={errors} />
      </div>
    );
  }

  return (
    <div class="space-y-3">
      <div
        {...dragProps}
        data-over={over ? '' : undefined}
        class="drop-area relative flex flex-col items-center justify-center gap-3 px-4 py-10 text-center sm:py-14"
      >
        <span class="bg-primary-soft text-primary ring-primary/15 flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ring-inset">
          <Icon name="upload" size={26} />
        </span>
        <p class="text-lg font-semibold">{over ? ui.dropActive : (props.title ?? ui.dropTitle)}</p>
        <p class="text-muted -mt-1 text-sm">{ui.dropOr}</p>
        <button type="button" class="btn-primary btn-lg" onClick={open} disabled={busy || disabled}>
          {busy ? ui.processing : ui.dropButton}
        </button>
        {fileInput}
        <p class="hint">
          {fmt(ui.dropAccepts, { types })} ·{' '}
          {fmt(ui.dropLimits, { maxFiles, maxSize: formatBytes(maxFileBytes, locale) })}
        </p>
        {paste && <p class="hint hidden sm:block">{ui.dropPaste}</p>}
      </div>
      <ErrorMessage messages={errors} />
    </div>
  );
}
