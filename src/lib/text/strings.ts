/** Chuỗi giao diện dùng chung cho nhóm công cụ văn bản (src/lib/text/ui.tsx). */
import type { Locale } from '@/tools/registry';

const S = {
  vi: {
    openFile: 'Mở file .txt',
    chars: '{n} ký tự',
    fileEmpty: 'File rỗng, không có nội dung.',
    fileTooLarge: 'File quá lớn ({size}). Giới hạn là {max}.',
    fileBinary: '“{name}” không phải file văn bản thuần. Hãy chọn file .txt.',
    fileTooLong: 'Văn bản trong file quá dài (tối đa {max} ký tự).',
    fileRead: 'Không đọc được file. Hãy thử lại.',
    tooLong: 'Đã đạt giới hạn {max} ký tự — phần dán thêm sẽ bị cắt bớt.',
    manual: 'Văn bản lớn nên kết quả không tự cập nhật khi gõ. Bấm “Xử lý” khi đã nhập xong.',
    process: 'Xử lý',
    downloadAs: 'Tải về {ext}',
    input: 'Văn bản',
    output: 'Kết quả',
    placeholder: 'Nhập hoặc dán văn bản vào đây…',
  },
  en: {
    openFile: 'Open .txt file',
    chars: '{n} characters',
    fileEmpty: 'The file is empty.',
    fileTooLarge: 'The file is too large ({size}). The limit is {max}.',
    fileBinary: '“{name}” is not a plain text file. Please choose a .txt file.',
    fileTooLong: 'The text in this file is too long (max {max} characters).',
    fileRead: 'Could not read the file. Please try again.',
    tooLong: 'You have reached the {max}-character limit — anything beyond it is cut off.',
    manual: 'This text is large, so results no longer update as you type. Press “Process” when you are done.',
    process: 'Process',
    downloadAs: 'Download {ext}',
    input: 'Text',
    output: 'Result',
    placeholder: 'Type or paste your text here…',
  },
} as const;

export type TextStrings = Record<keyof (typeof S)['vi'], string>;

export function textStrings(locale: Locale): TextStrings {
  return S[locale];
}
