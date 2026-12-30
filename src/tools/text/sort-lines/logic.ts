/** Sắp xếp dòng: thứ tự chữ cái tiếng Việt (Intl.Collator 'vi'), số tự nhiên, độ dài, đảo ngược, trộn ngẫu nhiên. */
import { randomInt } from '@/lib/random';

export type SortMode = 'alpha' | 'natural' | 'length' | 'reverse' | 'shuffle';
export const SORT_MODES: SortMode[] = ['alpha', 'natural', 'length', 'reverse', 'shuffle'];

export interface SortOptions {
  mode: SortMode;
  /** Giảm dần (Z→A, dài → ngắn). Không áp dụng cho reverse/shuffle. */
  desc: boolean;
  /** Không phân biệt hoa thường (khi so sánh và khi lọc trùng). */
  ignoreCase: boolean;
  removeDuplicates: boolean;
  removeEmpty: boolean;
  /** Bỏ khoảng trắng đầu/cuối mỗi dòng. */
  trim: boolean;
}

export const DEFAULT_SORT: SortOptions = {
  mode: 'alpha',
  desc: false,
  ignoreCase: true,
  removeDuplicates: false,
  removeEmpty: true,
  trim: true,
};

export function makeCollator(o: Pick<SortOptions, 'mode' | 'ignoreCase'>): Intl.Collator {
  return new Intl.Collator('vi', {
    numeric: o.mode === 'natural',
    // 'accent': a ≠ á nhưng a = A; 'variant': phân biệt cả hoa thường.
    sensitivity: o.ignoreCase ? 'accent' : 'variant',
    caseFirst: 'upper',
  });
}

/** Fisher–Yates với số ngẫu nhiên mật mã. */
export function shuffle<T>(arr: T[], rnd: (max: number) => number = randomInt): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export interface SortResult {
  text: string;
  lines: number;
  removedDuplicates: number;
  removedEmpty: number;
}

export function sortLines(text: string, o: SortOptions, rnd?: (max: number) => number): SortResult {
  let lines = text.split(/\r\n|\r|\n/);
  if (text === '') lines = [];
  if (o.trim) lines = lines.map((l) => l.trim());
  let removedEmpty = 0;
  if (o.removeEmpty) {
    const n = lines.length;
    lines = lines.filter((l) => l.trim() !== '');
    removedEmpty = n - lines.length;
  }
  let removedDuplicates = 0;
  if (o.removeDuplicates) {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const l of lines) {
      const k = o.ignoreCase ? l.toLocaleLowerCase('vi') : l;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(l);
    }
    removedDuplicates = lines.length - out.length;
    lines = out;
  }
  const col = makeCollator(o);
  const dir = o.desc ? -1 : 1;
  switch (o.mode) {
    case 'alpha':
    case 'natural':
      lines.sort((a, b) => dir * col.compare(a, b));
      break;
    case 'length':
      lines.sort((a, b) => dir * ([...a].length - [...b].length) || col.compare(a, b));
      break;
    case 'reverse':
      lines.reverse();
      break;
    case 'shuffle':
      lines = shuffle(lines, rnd);
      break;
  }
  return { text: lines.join('\n'), lines: lines.length, removedDuplicates, removedEmpty };
}
