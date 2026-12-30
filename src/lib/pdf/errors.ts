/** Lỗi PDF có mã — dùng chung cho main thread và worker (không phụ thuộc thư viện nặng). */
export type PdfErrorCode = 'encrypted' | 'tooManyPages' | 'decode' | 'empty' | 'memory';

export class PdfError extends Error {
  constructor(
    public code: PdfErrorCode,
    message: string = code,
  ) {
    super(message);
  }
}
