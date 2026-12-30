/**
 * Chuẩn hoá chuỗi để tìm kiếm không dấu: "Nén Ảnh" → "nen anh", "Đổi" → "doi".
 */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
