/** Thay {key} trong chuỗi (bản không phụ thuộc registry để dùng được trong Worker/test). */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export interface AccentPart {
  text: string;
  accent: boolean;
}

/** Tách chuỗi kiểu "[Nhanh] tại chỗ" thành các đoạn; đoạn trong [ngoặc vuông] được nhấn màu. */
export function accentParts(template: string): AccentPart[] {
  return template
    .split(/(\[[^\]]*\])/)
    .filter(Boolean)
    .map((p) =>
      p.startsWith('[') && p.endsWith(']')
        ? { text: p.slice(1, -1), accent: true }
        : { text: p, accent: false },
    );
}

/** Bỏ ngoặc nhấn màu → chữ thuần (dùng cho alt, aria, meta). */
export const plainAccent = (template: string) => template.replace(/[[\]]/g, '');
