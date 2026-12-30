/**
 * PDF sang EPUB — phần thuần (test được trong Node). Dùng lại bộ dựng dòng/đoạn/tiêu đề của PDF sang Word
 * (../pdf-to-word/logic.ts), rồi:
 * - bỏ đầu trang/chân trang lặp lại và số trang (sách đọc lại theo dòng chảy, không cần chúng),
 * - nối đoạn văn bị ngắt giữa hai trang,
 * - chia chương theo tiêu đề (cỡ chữ lớn) hoặc theo mỗi N trang,
 * - trang không có lớp chữ (scan) → ảnh JPEG của trang (công cụ không có OCR).
 */
import type { DocxRun } from '@/lib/ooxml/docx';
import type { Block, HeadingLevel, Inline } from '@/lib/epub/model';
import type { EpubImage } from '@/lib/epub/write';
import {
  bodySize,
  buildLines,
  buildParagraphs,
  estimateMargins,
  paragraphRuns,
  type Bounds,
  type PageInput,
  type WordLine,
} from '../pdf-to-word/logic';

export interface EpubBuildOptions {
  split: 'headings' | 'pages';
  pagesPerChapter: number;
  stripHeaders: boolean;
  labels: {
    /** Tên phần đứng trước tiêu đề đầu tiên. */
    start: string;
    /** Tên chương khi chia theo trang. */
    pages: (from: number, to: number) => string;
    /** Chú thích ảnh trang scan. */
    page: (n: number) => string;
  };
}

export interface EpubBuild {
  chapters: { title: string; blocks: Block[] }[];
  images: EpubImage[];
  /** Trang (từ 1) không có lớp chữ. */
  scanned: number[];
}

// ───────────────────────────── Đầu trang / chân trang ─────────────────────────────

const PAGE_NUM =
  /^[\s\-–—(|[]*(?:(?:page|trang|tr\.|p\.)\s*)?(\d{1,4}|[ivxlcdm]{1,15})(?:\s*(?:\/|of|trên)\s*\d{1,4})?[\s\-–—)|\]]*$/i;
/** Số La Mã viết đúng dạng trừ chuẩn (iv, ix, xl, xc, cd, cm): "civil", "did", "vivid", "lid", "im" không phải số. */
const ROMAN = /^m{0,3}(?:cm|cd|d?c{0,3})(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})$/;
const ROMAN_DIGIT: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };

/**
 * Giá trị số trang nếu cả dòng chỉ là số trang ("12", "- 12 -", "Trang 3", "Page 4 of 10", "iv", "XIV", "3 / 20"),
 * ngược lại null. Số La Mã phải đúng dạng chuẩn và cùng kiểu chữ (toàn thường hoặc toàn hoa: "Mi" không phải số).
 */
export function pageNumberValue(s: string): number | null {
  const m = PAGE_NUM.exec(s.trim());
  if (!m) return null;
  const t = m[1]!;
  if (/^\d+$/.test(t)) return Number(t);
  if (t !== t.toLowerCase() && t !== t.toUpperCase()) return null;
  const r = t.toLowerCase();
  if (!ROMAN.test(r)) return null;
  let v = 0;
  for (let i = 0; i < r.length; i++) {
    const a = ROMAN_DIGIT[r[i]!]!;
    v += a < (ROMAN_DIGIT[r[i + 1] ?? ''] ?? 0) ? -a : a;
  }
  return v;
}

/** Dòng có dạng số trang (chỉ xét hình thức; stripRunning còn xét giá trị, cỡ chữ và tính liên tiếp giữa các trang). */
export const isPageNumber = (s: string) => pageNumberValue(s) !== null;

const runningKey = (s: string) =>
  s
    .toLowerCase()
    .replace(/\d+/g, '#')
    .replace(/\s+/g, ' ')
    .trim();

/** Số trang liên tiếp được tìm trong phạm vi ± bấy nhiêu trang (bỏ qua được vài trang scan/không đánh số xen giữa). */
const SEQ_REACH = 3;

/**
 * Bỏ đầu trang/chân trang trong 12% trên/dưới của trang (chỉ xét 2 dòng trên cùng và 2 dòng dưới cùng):
 * - số trang: dòng có dạng số trang, giá trị ≤ số trang của tài liệu, và — nếu tài liệu có số trang đánh liên tiếp —
 *   phải nằm trong dãy liên tiếp đó (trang lân cận có số chênh đúng bằng khoảng cách trang);
 * - dòng khác có nội dung (bỏ qua chữ số) lặp lại trên ≥ 30% số trang (ít nhất 3 trang).
 * Không bao giờ bỏ dòng có cỡ chữ lớn hơn rõ rệt so với thân bài (tiêu đề như "1945", "XIV").
 */
export function stripRunning(pages: readonly { heightPt: number; lines: WordLine[] }[]): WordLine[][] {
  const zone = (p: { heightPt: number }, l: WordLine): 'top' | 'bottom' | null =>
    l.y - l.size < p.heightPt * 0.12 ? 'top' : l.y > p.heightPt * 0.88 ? 'bottom' : null;
  const allLines = pages.flatMap((p) => p.lines);
  const body = allLines.length ? bodySize(allLines) : 0;
  const big = (l: WordLine) => body > 0 && l.size > body * 1.2;
  const edgeLines = (p: { heightPt: number; lines: WordLine[] }) => {
    const flat = p.lines.filter((l) => !l.rotated);
    if (!flat.length) return [];
    const byY = [...flat].sort((a, b) => a.y - b.y);
    const picks = new Set([byY[0]!, byY[1], byY[byY.length - 1]!, byY[byY.length - 2]].filter((l): l is WordLine => !!l));
    return [...picks].filter((l) => zone(p, l) && !big(l));
  };
  const edges = pages.map(edgeLines);

  // Số trang: ứng viên theo hình thức + giá trị, rồi ưu tiên các dòng tạo thành dãy liên tiếp giữa các trang.
  const nums = edges.map((ls) =>
    ls.flatMap((l) => {
      const v = pageNumberValue(l.text);
      return v !== null && v <= pages.length ? [{ l, v }] : [];
    }),
  );
  const inSeq = (i: number, v: number) => {
    for (let d = -SEQ_REACH; d <= SEQ_REACH; d++) if (d && nums[i + d]?.some((c) => c.v - v === d)) return true;
    return false;
  };
  const seq = nums.map((cs, i) => cs.map((c) => inSeq(i, c.v)));
  const haveSeq = seq.some((xs) => xs.includes(true));
  const pageNums = new Set<WordLine>();
  nums.forEach((cs, i) => cs.forEach((c, k) => (!haveSeq || seq[i]![k]) && pageNums.add(c.l)));

  // Đầu/chân trang lặp lại (không áp cho dòng dạng số trang: chúng chỉ được xử lý theo quy tắc số trang ở trên).
  const repeatable = (l: WordLine) => pageNumberValue(l.text) === null;
  const count = new Map<string, number>();
  pages.forEach((p, i) => {
    for (const k of new Set(edges[i]!.filter(repeatable).map((l) => `${zone(p, l)}|${runningKey(l.text)}`)))
      count.set(k, (count.get(k) ?? 0) + 1);
  });
  const textPages = pages.filter((p) => p.lines.length).length;
  const min = Math.max(3, Math.ceil(textPages * 0.3));
  return pages.map((p, i) => {
    const drop = new Set(
      edges[i]!.filter(
        (l) =>
          pageNums.has(l) ||
          (repeatable(l) && textPages >= 3 && (count.get(`${zone(p, l)}|${runningKey(l.text)}`) ?? 0) >= min),
      ),
    );
    return p.lines.filter((l) => !drop.has(l));
  });
}

// ───────────────────────────── Dựng khối ─────────────────────────────

const toInline = (runs: readonly DocxRun[]): Inline[] =>
  runs
    .filter((r) => r.text)
    .map((r) => {
      const x: Inline = { text: r.text.replace(/\t/g, ' ') };
      if (r.bold) x.bold = true;
      if (r.italic) x.italic = true;
      return x;
    });

const plain = (runs: readonly Inline[]) =>
  runs
    .map((r) => r.text)
    .join('')
    .replace(/\s+/g, ' ')
    .trim();

const SENTENCE_END = /[.!?:;…"”»)\]]\s*$/u;

/** Đoạn cuối trang trước chưa hết câu và đoạn đầu trang sau bắt đầu bằng chữ thường → cùng một đoạn. */
function continues(prev: Inline[], next: Inline[]): boolean {
  const a = plain(prev);
  const b = plain(next);
  return !!a && !!b && !SENTENCE_END.test(a) && /^\p{Ll}/u.test(b);
}

function joinRuns(prev: Inline[], next: Inline[]): void {
  const last = prev[prev.length - 1]!;
  if (/\p{Ll}-$/u.test(last.text)) last.text = last.text.slice(0, -1);
  else if (!/\s$/.test(last.text)) last.text += ' ';
  for (const r of next) {
    const l = prev[prev.length - 1]!;
    if (!!l.bold === !!r.bold && !!l.italic === !!r.italic) l.text += r.text;
    else prev.push({ ...r });
  }
}

interface Placed {
  block: Block;
  /** Trang (từ 0) chứa phần đầu của khối. */
  page: number;
}

const pad3 = (n: number) => String(n).padStart(3, '0');

export function buildEpubContent(pages: readonly PageInput[], opts: EpubBuildOptions): EpubBuild {
  const lined = pages.map((p) => ({
    ...p,
    lines: p.kind === 'text' ? buildLines(p.pieces).filter((l) => !l.rotated && l.text.trim()) : [],
  }));
  const kept = opts.stripHeaders ? stripRunning(lined) : lined.map((p) => p.lines);
  const analyzed = lined.map((p, i) => ({ ...p, lines: kept[i]! }));
  const body = bodySize(analyzed.flatMap((p) => p.lines));
  const margins = estimateMargins(analyzed.filter((p) => p.kind === 'text'));

  const placed: Placed[] = [];
  const images: EpubImage[] = [];
  const scanned: number[] = [];
  analyzed.forEach((pg, idx) => {
    if (pg.kind === 'image') {
      scanned.push(idx + 1);
      const name = `page-${pad3(idx + 1)}.jpg`;
      images.push({ name, data: pg.data, mime: 'image/jpeg' });
      placed.push({ block: { k: 'img', src: name, alt: opts.labels.page(idx + 1) }, page: idx });
      return;
    }
    if (!pg.lines.length) {
      // Trang không có chữ nào (scan, khi không chèn ảnh trang) — khác trang chỉ có số trang đã bị bỏ
      const src = pages[idx];
      if (src?.kind === 'text' && !src.pieces.some((x) => x.str.trim())) scanned.push(idx + 1);
      return;
    }
    const bounds: Bounds = {
      left: Math.min(margins.left, ...pg.lines.map((l) => l.x0)),
      right: Math.max(pg.widthPt - margins.right, ...pg.lines.map((l) => l.x1)),
    };
    const paras = buildParagraphs(pg.lines, bounds, body);
    paras.forEach((p, pi) => {
      const runs = toInline(paragraphRuns(p));
      if (!plain(runs)) return;
      if (p.level) {
        placed.push({ block: { k: 'h', level: p.level as HeadingLevel, runs: [{ text: plain(runs) }] }, page: idx });
        return;
      }
      const prev = placed[placed.length - 1];
      if (pi === 0 && prev && prev.page < idx && prev.block.k === 'p' && continues(prev.block.runs, runs)) {
        joinRuns(prev.block.runs, runs);
        return;
      }
      placed.push({ block: { k: 'p', runs }, page: idx });
    });
  });

  // ── Chia chương ──
  const chapters: EpubBuild['chapters'] = [];
  const headingCount = (lv: number) => placed.filter((p) => p.block.k === 'h' && p.block.level <= lv).length;
  let splitLevel = 0;
  if (opts.split === 'headings') {
    for (const lv of [1, 2, 3]) {
      const n = headingCount(lv);
      if (n >= 2 && n <= 500) {
        splitLevel = lv;
        break;
      }
    }
  }
  if (splitLevel) {
    let cur: { title: string; blocks: Block[] } | null = null;
    for (const p of placed) {
      const b = p.block;
      if (b.k === 'h' && b.level <= splitLevel) {
        cur = { title: plain(b.runs).slice(0, 150), blocks: [] };
        chapters.push(cur);
      } else if (!cur) {
        cur = { title: opts.labels.start, blocks: [] };
        chapters.push(cur);
      }
      cur.blocks.push(b);
    }
  } else {
    const n = Math.max(1, Math.floor(opts.pagesPerChapter));
    const total = pages.length;
    for (let from = 0; from < total; from += n) {
      const to = Math.min(total, from + n);
      const blocks = placed.filter((p) => p.page >= from && p.page < to).map((p) => p.block);
      if (blocks.length) chapters.push({ title: opts.labels.pages(from + 1, to), blocks });
    }
  }
  return { chapters, images, scanned };
}
