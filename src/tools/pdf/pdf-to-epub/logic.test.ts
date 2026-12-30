import { describe, expect, it } from 'vitest';
import { DOMParser } from '@xmldom/xmldom';
import { buildEpub } from '@/lib/epub/write';
import { readEpub, type ParseFn, type XDoc } from '@/lib/epub/read';
import type { PageInput, WordPiece } from '../pdf-to-word/logic';
import { buildEpubContent, isPageNumber, pageNumberValue, type EpubBuildOptions } from './logic';

const W = 595;
const H = 842;
const piece = (str: string, y: number, size = 10, x = 72, w?: number): WordPiece => ({ str, x, y, w: w ?? str.length * size * 0.5, size });
/** Dòng thân bài kín chiều rộng (để được ghép thành đoạn). */
const bodyLine = (str: string, y: number) => piece(str, y, 10, 72, 451);

const OPTS: EpubBuildOptions = {
  split: 'headings',
  pagesPerChapter: 2,
  stripHeaders: true,
  labels: { start: 'Mở đầu', pages: (a, b) => `Trang ${a}–${b}`, page: (n) => `Trang ${n}` },
};

function textPage(lines: WordPiece[], n: number): PageInput {
  return {
    kind: 'text',
    widthPt: W,
    heightPt: H,
    pieces: [piece('Tên sách - đầu trang', 40, 9, 200), ...lines, piece(String(n), 805, 9, 290)],
  };
}

const pages: PageInput[] = [
  textPage(
    [
      piece('Lời nói đầu ngắn.', 90, 10),
      piece('Chương Một', 130, 20),
      bodyLine('Đây là dòng đầu tiên của đoạn văn thứ nhất trong chương một và nó khá dài', 160),
      bodyLine('dòng thứ hai của đoạn văn vẫn tiếp tục và chưa kết thúc ở cuối trang nên', 174),
    ],
    1,
  ),
  textPage(
    [
      bodyLine('tiếp tục sang trang sau rồi mới kết thúc câu ở đây một cách hoàn chỉnh.', 100),
      piece('Chương Hai', 140, 20),
      bodyLine('Nội dung chương hai bắt đầu ở đây với một câu đầy đủ và kết thúc rõ ràng.', 170),
    ],
    2,
  ),
  textPage([bodyLine('Trang ba có thêm nội dung cho chương hai, cũng là một câu hoàn chỉnh.', 100)], 3),
  { kind: 'image', widthPt: W, heightPt: H, data: new Uint8Array([0xff, 0xd8, 0xff]), widthPx: 10, heightPx: 14 },
];

describe('PDF → EPUB', () => {
  it('nhận biết số trang', () => {
    for (const s of ['12', '- 12 -', 'Trang 3', 'Page 4 of 10', 'iv', '3 / 20']) expect(isPageNumber(s), s).toBe(true);
    for (const s of ['Chương 1', '2024 là năm', 'Mục lục']) expect(isPageNumber(s), s).toBe(false);
  });

  it('số La Mã phải đúng dạng chuẩn và cùng kiểu chữ; từ thường như "civil", "vivid", "Mi" không phải số trang', () => {
    for (const s of ['civil', 'did', 'vivid', 'im', 'Mi', 'lid', 'Civil', 'iiii', 'vv', 'ic']) expect(isPageNumber(s), s).toBe(false);
    expect(['iv', 'ix', 'XIV', 'xl', 'mcmxlv', 'Page 4 of 10', '- 12 -'].map(pageNumberValue)).toEqual([4, 9, 14, 40, 1945, 4, 12]);
  });

  it('không bỏ nội dung thật trông giống số trang: tiêu đề cỡ lớn, từ "vivid"/"mix", năm "1945" cỡ thân bài', () => {
    const doc: PageInput[] = [
      textPage([piece('1945', 60, 20), bodyLine('Năm ấy có rất nhiều sự kiện lớn diễn ra trên khắp đất nước này.', 120)], 1),
      textPage(
        [
          piece('3', 60, 10), // số ở đầu trang 2 nhưng không nằm trong dãy số trang → không phải số trang
          bodyLine('Trang hai kể tiếp câu chuyện với một câu hoàn chỉnh ở đây nhé.', 120),
          piece('vivid', 770, 10),
        ],
        2,
      ),
      textPage(
        [
          piece('mix', 70, 10),
          bodyLine('Trang ba là trang cuối cùng của tài liệu ngắn này, câu kết thúc.', 120),
          piece('1945', 780, 10),
        ],
        3,
      ),
    ];
    const r = buildEpubContent(doc, OPTS);
    const blocks = r.chapters.flatMap((c) => c.blocks);
    expect(blocks[0]).toEqual({ k: 'h', level: 1, runs: [{ text: '1945' }] }); // tiêu đề cỡ lớn được giữ
    const texts = blocks.map((b) => (b.k === 'p' || b.k === 'h' ? b.runs.map((x) => x.text).join('') : ''));
    for (const w of ['vivid', 'mix', '3']) expect(texts.some((t) => t.split(/\s+/).includes(w)), w).toBe(true);
    expect(texts.filter((t) => t.includes('1945'))).toHaveLength(2);
    // Số trang thật (1, 2 ở chân trang, dãy liên tiếp) và đầu trang lặp lại vẫn bị bỏ
    expect(texts.some((t) => /(^|\s)[12](\s|$)/.test(t))).toBe(false);
    expect(texts.join(' ')).not.toContain('đầu trang');
  });

  it('chia chương theo tiêu đề, bỏ đầu/chân trang, nối đoạn qua trang, trang scan thành ảnh', () => {
    const r = buildEpubContent(pages, OPTS);
    expect(r.chapters.map((c) => c.title)).toEqual(['Mở đầu', 'Chương Một', 'Chương Hai']);
    const all = JSON.stringify(r.chapters);
    expect(all).not.toContain('đầu trang');
    expect(r.chapters[1]!.blocks[0]).toEqual({ k: 'h', level: 1, runs: [{ text: 'Chương Một' }] });
    const p = r.chapters[1]!.blocks[1]!;
    expect(p.k).toBe('p');
    expect(p.k === 'p' && p.runs.map((x) => x.text).join('')).toBe(
      'Đây là dòng đầu tiên của đoạn văn thứ nhất trong chương một và nó khá dài dòng thứ hai của đoạn văn vẫn tiếp tục và chưa kết thúc ở cuối trang nên tiếp tục sang trang sau rồi mới kết thúc câu ở đây một cách hoàn chỉnh.',
    );
    expect(r.chapters[1]!.blocks).toHaveLength(2);
    const last = r.chapters[2]!.blocks;
    expect(last[last.length - 1]).toEqual({ k: 'img', src: 'page-004.jpg', alt: 'Trang 4' });
    expect(r.images.map((i) => i.name)).toEqual(['page-004.jpg']);
    expect(r.scanned).toEqual([4]);
  });

  it('chia theo số trang; giữ đầu trang khi tắt tuỳ chọn', () => {
    const r = buildEpubContent(pages, { ...OPTS, split: 'pages', stripHeaders: false });
    expect(r.chapters.map((c) => c.title)).toEqual(['Trang 1–2', 'Trang 3–4']);
    expect(JSON.stringify(r.chapters[0])).toContain('đầu trang');
  });
});

describe('PDF → EPUB → đọc lại', () => {
  it('file EPUB tạo ra đọc lại được bằng bộ đọc EPUB (chương, mục lục, ảnh trang scan)', async () => {
    const parse: ParseFn = (text, type) => {
      try {
        return new DOMParser({
          onError: (level, msg) => {
            if (level !== 'warning') throw new Error(msg);
          },
        }).parseFromString(text, type) as unknown as XDoc;
      } catch {
        return null;
      }
    };
    const r = buildEpubContent(pages, OPTS);
    const bytes = buildEpub({ title: 'Sách', language: 'vi', identifier: 'urn:uuid:x', chapters: r.chapters, images: r.images });
    const book = await readEpub(bytes, parse, { images: true });
    expect(book.chapters.map((c) => c.title)).toEqual(['Mở đầu', 'Chương Một', 'Chương Hai']);
    expect(book.toc).toHaveLength(3);
    expect([...book.images.keys()]).toEqual(['OEBPS/page-004.jpg']);
  });
});
