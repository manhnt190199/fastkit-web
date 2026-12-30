/**
 * YAML ↔ JSON bằng thư viện `yaml` (chỉ phân tích dữ liệu, không thực thi tag tuỳ ý).
 * Lỗi trả về kèm dòng/cột. Giới hạn số alias để chống "billion laughs".
 */
import { parseAllDocuments, stringify, YAMLError } from 'yaml';
import { JsonSyntaxError, lineCol, parseJson } from '@/tools/developer/json-formatter/logic';

export class YamlJsonError extends Error {
  constructor(
    public kind: 'yaml' | 'json' | 'empty',
    public code: string,
    public line: number,
    public col: number,
    public detail: string,
  ) {
    super(detail || code);
  }
}

export interface YamlToJsonResult {
  json: string;
  /** Số tài liệu YAML (phân cách bằng ---). Nhiều hơn 1 → kết quả là mảng. */
  docs: number;
  warnings: string[];
}

export function yamlToJson(src: string, indent: number): YamlToJsonResult {
  if (!src.trim()) throw new YamlJsonError('empty', 'empty', 0, 0, '');
  const docs = parseAllDocuments(src, { prettyErrors: true, uniqueKeys: true, merge: true });
  const list = [...docs];
  const warnings: string[] = [];
  for (const d of list) {
    const e = d.errors[0];
    if (e) throw fromYamlError(e);
    for (const w of d.warnings) warnings.push(w.message.split('\n')[0]!);
  }
  let values: unknown[];
  try {
    values = list.map((d) => d.toJS({ maxAliasCount: 100 }) as unknown);
  } catch (e) {
    if (e instanceof YAMLError) throw fromYamlError(e);
    throw new YamlJsonError('yaml', 'ALIAS', 0, 0, (e as Error).message);
  }
  // Không có tài liệu (chỉ chú thích) → null; một tài liệu → giá trị; nhiều → mảng.
  const value = values.length === 0 ? null : values.length === 1 ? values[0] : values;
  const json = JSON.stringify(value === undefined ? null : value, jsonReplacer, indent || undefined) ?? 'null';
  return { json, docs: values.length, warnings };
}

/** Giá trị YAML không có trong JSON: ngày giờ → ISO, Map/Set → đối tượng/mảng, số vô cực → null. */
function jsonReplacer(_k: string, v: unknown): unknown {
  if (v instanceof Map) return Object.fromEntries([...v.entries()].map(([k, x]) => [String(k), x]));
  if (v instanceof Set) return [...v];
  if (typeof v === 'bigint') return v.toString();
  return v;
}

function fromYamlError(e: YAMLError): YamlJsonError {
  const pos = e.linePos?.[0];
  const first = e.message.split('\n')[0]!.replace(/ at line \d+, column \d+:?$/, '');
  return new YamlJsonError('yaml', e.code, pos?.line ?? 0, pos?.col ?? 0, first);
}

export function jsonToYaml(src: string, indent: number): string {
  if (!src.trim()) throw new YamlJsonError('empty', 'empty', 0, 0, '');
  let value: unknown;
  try {
    value = JSON.parse(src) as unknown;
  } catch {
    try {
      parseJson(src);
    } catch (e) {
      if (e instanceof JsonSyntaxError) {
        const lc = lineCol(src, e.pos);
        throw new YamlJsonError('json', e.code, lc.line, lc.col, '');
      }
    }
    throw new YamlJsonError('json', '', 0, 0, '');
  }
  return stringify(value, { indent: Math.min(8, Math.max(2, indent)), lineWidth: 0, aliasDuplicateObjects: false });
}

/** Gợi ý tiếng Việt cho các mã lỗi YAML thường gặp. */
export const YAML_HINTS: Record<string, { vi: string; en: string }> = {
  BAD_INDENT: { vi: 'Thụt lề không đúng — các khoá cùng cấp phải thẳng cột.', en: 'Bad indentation — sibling keys must line up.' },
  TAB_AS_INDENT: { vi: 'YAML không cho thụt lề bằng Tab, hãy dùng dấu cách.', en: 'YAML does not allow tabs for indentation; use spaces.' },
  DUPLICATE_KEY: { vi: 'Khoá bị lặp lại trong cùng một đối tượng.', en: 'A key appears twice in the same mapping.' },
  MISSING_CHAR: { vi: 'Thiếu ký tự (thường là dấu đóng nháy, ] hoặc }).', en: 'A character is missing (often a closing quote, ] or }).' },
  MULTILINE_IMPLICIT_KEY: {
    vi: 'Khoá không được kéo dài nhiều dòng — có thể thiếu dấu “:” hoặc thụt lề sai.',
    en: 'Implicit keys cannot span lines — a “:” may be missing or the indentation is off.',
  },
  BLOCK_AS_IMPLICIT_KEY: {
    vi: 'Thụt lề sai: khoá đã có giá trị trên cùng dòng thì không thể có khoá con thụt vào bên dưới.',
    en: 'Bad nesting: a key that already has a value on its line cannot have indented child keys.',
  },
  UNEXPECTED_TOKEN: { vi: 'Gặp ký tự không mong đợi.', en: 'Unexpected token.' },
  BAD_SCALAR_START: {
    vi: 'Giá trị bắt đầu bằng ký tự đặc biệt (như @ hoặc `) — hãy đặt trong dấu nháy.',
    en: 'A value starts with a reserved character (like @ or `) — wrap it in quotes.',
  },
  ALIAS: { vi: 'Alias (*ten) không hợp lệ hoặc được dùng quá nhiều lần.', en: 'Invalid alias (*name) or too many alias expansions.' },
  BAD_ALIAS: { vi: 'Alias (*ten) không trỏ tới anchor (&ten) nào.', en: 'Alias (*name) does not refer to any anchor (&name).' },
};
