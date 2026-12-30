/** Đuôi file đã được nén sẵn (ảnh, video, nhạc, file nén, Office…): nén lại gần như không giảm, chỉ tốn thời gian. */
const ALREADY_COMPRESSED = new Set(
  (
    'jpg jpeg png gif webp avif heic heif jxl mp3 m4a aac ogg oga opus flac mp4 m4v mov webm mkv avi wmv 3gp ' +
    'zip rar 7z gz tgz bz2 tbz2 xz txz zst lz4 lzma cab jar apk ipa epub docx xlsx pptx odt ods odp ' +
    'woff woff2 pdf'
  ).split(' '),
);

export function isAlreadyCompressed(name: string): boolean {
  const dot = name.lastIndexOf('.');
  return dot > 0 && ALREADY_COMPRESSED.has(name.slice(dot + 1).toLowerCase());
}

/** Mức nén cho từng file: file đã nén sẵn → 0 (chỉ lưu). */
export const levelFor = (name: string, level: number) => (isAlreadyCompressed(name) ? 0 : level);
