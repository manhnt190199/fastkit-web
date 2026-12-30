/** Tách văn bản thành các dòng, chấp nhận mọi kiểu xuống dòng (Windows \r\n, Unix \n, Mac cũ \r). */
export function splitLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/);
}

/** Số dòng của văn bản (văn bản rỗng = 0 dòng). */
export function countLines(text: string): number {
  if (!text) return 0;
  let n = 1;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 10) n++;
    else if (c === 13) {
      n++;
      if (text.charCodeAt(i + 1) === 10) i++;
    }
  }
  return n;
}
