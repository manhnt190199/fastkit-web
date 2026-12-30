/**
 * Đọc file .txt người dùng chọn. File văn bản không có magic bytes nên không đi qua Dropzone;
 * thay vào đó kiểm tra: dung lượng, BOM (UTF-8/UTF-16), và từ chối file nhị phân (nhiều byte NUL).
 */

/** Dung lượng tối đa của file .txt mở vào công cụ văn bản. */
export const MAX_TEXT_FILE_BYTES = 10 * 1024 * 1024;

export type DecodeResult = { ok: true; text: string } | { ok: false; reason: 'binary' };

/**
 * Giải mã byte của file văn bản. Có BOM UTF-16 → giải mã UTF-16; ngược lại UTF-8 (không fatal,
 * byte lỗi thành U+FFFD). Nếu trong 64 KB đầu có > 1% byte NUL (hoặc > 8 byte) → coi là file nhị phân.
 */
export function decodeTextBytes(bytes: Uint8Array): DecodeResult {
  if (bytes.length >= 2) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe)
      return { ok: true, text: new TextDecoder('utf-16le').decode(bytes) };
    if (bytes[0] === 0xfe && bytes[1] === 0xff)
      return { ok: true, text: new TextDecoder('utf-16be').decode(bytes) };
  }
  const head = bytes.subarray(0, 64 * 1024);
  let nul = 0;
  for (let i = 0; i < head.length; i++) if (head[i] === 0) nul++;
  if (nul > 8 || (head.length > 0 && nul / head.length > 0.01)) return { ok: false, reason: 'binary' };
  // TextDecoder mặc định tự bỏ BOM UTF-8 ở đầu.
  return { ok: true, text: new TextDecoder('utf-8').decode(bytes) };
}

export type ReadTextError = { code: 'empty' | 'tooLarge' | 'binary' | 'tooLong' | 'read'; size?: number };

/** Đọc File → chuỗi, hoặc ném ReadTextError. */
export async function readTextFile(file: File, maxChars: number): Promise<string> {
  if (file.size === 0) throw { code: 'empty' } satisfies ReadTextError;
  if (file.size > MAX_TEXT_FILE_BYTES) throw { code: 'tooLarge', size: file.size } satisfies ReadTextError;
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    throw { code: 'read' } satisfies ReadTextError;
  }
  const r = decodeTextBytes(bytes);
  if (!r.ok) throw { code: 'binary' } satisfies ReadTextError;
  if (r.text.length > maxChars) throw { code: 'tooLong' } satisfies ReadTextError;
  return r.text;
}
