import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PDFArray, PDFDocument, PDFName, degrees } from '@cantoo/pdf-lib';
import { runKitOp } from '@/lib/pdf-kit/ops';
import {
  arrowHead,
  bbox,
  compactImageRefs,
  countByPage,
  effectiveBox,
  histInit,
  histReduce,
  HISTORY_MAX,
  imageOrigin,
  moveObj,
  normRect,
  pageGeom,
  placeImage,
  rectToPdf,
  resizeBox,
  sanitizeObjects,
  simplify,
  smoothPath,
  textLineOrigin,
  toPdf,
  type EditObj,
  type History,
} from './logic';

const BOX = { x: 10, y: 20, width: 200, height: 300 };
const near = (a: { x: number; y: number }, x: number, y: number) => {
  expect(a.x).toBeCloseTo(x, 6);
  expect(a.y).toBeCloseTo(y, 6);
};

describe('sửa PDF — toạ độ', () => {
  it('vùng hiển thị = CropBox ∩ MediaBox', () => {
    const media = { x: 0, y: 0, width: 600, height: 800 };
    expect(effectiveBox(media, { x: 50, y: 60, width: 100, height: 200 })).toEqual({ x: 50, y: 60, width: 100, height: 200 });
    expect(effectiveBox(media, { x: 500, y: -100, width: 300, height: 300 })).toEqual({ x: 500, y: 0, width: 100, height: 200 });
    expect(effectiveBox(media, { x: 900, y: 900, width: 10, height: 10 })).toEqual(media);
    expect(effectiveBox(media, null)).toEqual(media);
  });

  it('không xoay, CropBox lệch gốc', () => {
    const g = pageGeom(BOX, 0);
    expect([g.w, g.h]).toEqual([200, 300]);
    near(toPdf(g, 0, 0), 10, 320);
    near(toPdf(g, 200, 300), 210, 20);
    near(toPdf(g, 50, 100), 60, 220);
  });

  it('xoay 90°: góc trên-trái nhìn thấy = gốc dưới-trái của trang', () => {
    const g = pageGeom(BOX, 90);
    expect([g.w, g.h]).toEqual([300, 200]);
    near(toPdf(g, 0, 0), 10, 20);
    near(toPdf(g, 300, 0), 10, 320);
    near(toPdf(g, 0, 200), 210, 20);
    near(toPdf(g, 300, 200), 210, 320);
  });

  it('xoay 180°', () => {
    const g = pageGeom(BOX, 180);
    expect([g.w, g.h]).toEqual([200, 300]);
    near(toPdf(g, 0, 0), 210, 20);
    near(toPdf(g, 200, 300), 10, 320);
  });

  it('xoay 270° (và -90°)', () => {
    for (const r of [270, -90]) {
      const g = pageGeom(BOX, r);
      expect([g.w, g.h]).toEqual([300, 200]);
      near(toPdf(g, 0, 0), 210, 320);
      near(toPdf(g, 300, 200), 10, 20);
      near(toPdf(g, 0, 200), 10, 320);
    }
  });

  it('4 góc hiển thị luôn rơi đúng 4 góc hộp trang', () => {
    const corners = new Set(['10,20', '210,20', '10,320', '210,320']);
    for (const r of [0, 90, 180, 270]) {
      const g = pageGeom(BOX, r);
      const got = new Set(
        [
          [0, 0],
          [g.w, 0],
          [0, g.h],
          [g.w, g.h],
        ].map(([x, y]) => {
          const p = toPdf(g, x!, y!);
          return `${Math.round(p.x)},${Math.round(p.y)}`;
        }),
      );
      expect(got).toEqual(corners);
    }
  });

  it('hình chữ nhật đổi sang user space vẫn thẳng trục, đúng kích thước', () => {
    const r = { x: 30, y: 40, w: 50, h: 20 };
    expect(rectToPdf(pageGeom(BOX, 0), r)).toEqual({ x: 40, y: 260, width: 50, height: 20 });
    // Xoay 90: rộng/cao đổi chỗ trong user space
    const g90 = rectToPdf(pageGeom(BOX, 90), r);
    expect([g90.width, g90.height]).toEqual([20, 50]);
    expect([g90.x, g90.y]).toEqual([50, 50]);
    const g270 = rectToPdf(pageGeom(BOX, 270), r);
    expect([g270.width, g270.height]).toEqual([20, 50]);
    expect([g270.x, g270.y]).toEqual([150, 240]);
  });

  it('gốc dòng chữ và gốc ảnh', () => {
    const g = pageGeom(BOX, 0);
    // y = 100 + 0.95·10 + 1·1.25·10 = 122 → v = 300 − 122 = 178
    near(textLineOrigin(g, 50, 100, 10, 1), 60, 198);
    near(imageOrigin(g, { x: 50, y: 100, w: 40, h: 30 }), 60, 20 + 300 - 130);
    // Xoay 90: gốc ảnh (góc dưới-trái nhìn thấy) ở (x = W − v, y = u)
    const g90 = pageGeom(BOX, 90);
    near(imageOrigin(g90, { x: 50, y: 100, w: 40, h: 30 }), 10 + 200 - (200 - 130), 20 + 50);
  });

  it('chuẩn hoá hình chữ nhật kéo chuột', () => {
    expect(normRect(50, 60, 10, 20)).toEqual({ x: 10, y: 20, w: 40, h: 40 });
  });
});

describe('sửa PDF — hình học', () => {
  it('đầu mũi tên', () => {
    const a = arrowHead(0, 0, 100, 0, 2)!;
    near(a.tip, 100, 0);
    near(a.base, 92, 0);
    near(a.left, 92, 4.4);
    near(a.right, 92, -4.4);
    // Nét dày → đầu to hơn; đoạn ngắn → đầu không dài quá 60% đoạn
    expect(arrowHead(0, 0, 0, 100, 5)!.base.y).toBeCloseTo(80, 6);
    expect(arrowHead(0, 0, 10, 0, 5)!.base.x).toBeCloseTo(4, 6);
    expect(arrowHead(5, 5, 5, 5, 2)).toBeNull();
  });

  it('rút gọn nét vẽ tay', () => {
    const line = Array.from({ length: 50 }, (_, i) => ({ x: i, y: 2 * i }));
    expect(simplify(line, 0.5)).toEqual([line[0], line[49]]);
    const zig = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 20, y: 0 },
      { x: 30, y: 10 },
    ];
    expect(simplify(zig, 0.5)).toEqual(zig);
    expect(simplify(zig, 20)).toEqual([zig[0], zig[3]]);
    // Điểm trùng và điểm không hợp lệ bị bỏ
    expect(simplify([{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: NaN, y: 0 }], 0.5)).toEqual([{ x: 1, y: 1 }]);
    // Nhiễu nhỏ dưới ngưỡng bị làm phẳng
    const noisy = Array.from({ length: 100 }, (_, i) => ({ x: i, y: i % 2 ? 0.1 : -0.1 }));
    expect(simplify(noisy, 0.5).length).toBe(2);
  });

  it('đường SVG mượt', () => {
    expect(smoothPath([])).toBe('');
    expect(smoothPath([{ x: 1, y: 2 }])).toBe('M1 2L1.01 2');
    expect(smoothPath([{ x: 0, y: 0 }, { x: 10, y: -5 }])).toBe('M0 0L10 -5');
    expect(smoothPath([{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 0 }])).toBe('M0 0Q10 10 15 5L20 0');
  });

  it('đổi cỡ bằng góc', () => {
    const o = { x: 10, y: 10, w: 100, h: 50 };
    expect(resizeBox(o, 'se', 20, 10, false)).toEqual({ x: 10, y: 10, w: 120, h: 60 });
    expect(resizeBox(o, 'nw', 20, 10, false)).toEqual({ x: 30, y: 20, w: 80, h: 40 });
    expect(resizeBox(o, 'ne', -200, 0, false, 2)).toEqual({ x: 10, y: 10, w: 2, h: 50 });
    // Giữ tỉ lệ 2:1
    const k = resizeBox(o, 'se', 100, 0, true);
    expect([k.w, k.h]).toEqual([200, 100]);
    const k2 = resizeBox(o, 'nw', 0, 25, true);
    expect([k2.x, k2.y, k2.w, k2.h]).toEqual([60, 35, 50, 25]);
  });

  it('di chuyển đối tượng và khung bao', () => {
    const pen: EditObj = { id: 1, page: 0, type: 'pen', pts: [0, 0, 10, 5, 20, 0], color: '#000000', width: 2 };
    expect(moveObj(pen, 5, 1)).toMatchObject({ pts: [5, 1, 15, 6, 25, 1] });
    expect(bbox(pen)).toEqual({ x: 0, y: 0, w: 20, h: 5 });
    const line: EditObj = { id: 2, page: 0, type: 'arrow', x1: 10, y1: 50, x2: 0, y2: 0, color: '#000000', width: 2 };
    expect(moveObj(line, 1, 2)).toMatchObject({ x1: 11, y1: 52, x2: 1, y2: 2 });
    expect(bbox(line)).toEqual({ x: 0, y: 0, w: 10, h: 50 });
    const text: EditObj = { id: 3, page: 0, type: 'text', x: 5, y: 5, text: 'a\nb', size: 10, color: '#000000', bold: false };
    expect(bbox(text, 30)).toEqual({ x: 5, y: 5, w: 30, h: 25 });
  });

  it('chèn ảnh giữ tỉ lệ, nằm trong trang', () => {
    const r = placeImage(1000, 500, 600, 800);
    expect(r.w / r.h).toBeCloseTo(2, 6);
    expect(r.w).toBeCloseTo(240, 6);
    expect(r.x).toBeCloseTo(180, 6);
    const c = placeImage(100, 100, 600, 800, { x: 590, y: 5 });
    expect(c.x + c.w).toBeLessThanOrEqual(600);
    expect(c.y).toBe(0);
  });
});

describe('sửa PDF — hoàn tác / làm lại', () => {
  const step = (h: History<number[]>, next: number[], key?: string) => histReduce(h, { type: 'apply', next, key });

  it('apply, undo, redo', () => {
    let h = histInit<number[]>([]);
    h = step(h, [1]);
    h = step(h, [1, 2]);
    expect(h.past.length).toBe(2);
    h = histReduce(h, { type: 'undo' });
    expect(h.present).toEqual([1]);
    h = histReduce(h, { type: 'undo' });
    expect(h.present).toEqual([]);
    h = histReduce(h, { type: 'undo' });
    expect(h.present).toEqual([]);
    h = histReduce(h, { type: 'redo' });
    h = histReduce(h, { type: 'redo' });
    expect(h.present).toEqual([1, 2]);
    expect(histReduce(h, { type: 'redo' })).toBe(h);
    // Thao tác mới xoá nhánh "làm lại"
    h = histReduce(h, { type: 'undo' });
    h = step(h, [9]);
    expect(h.future).toEqual([]);
    expect(h.past).toEqual([[], [1]]);
  });

  it('gộp các lần sửa cùng khoá (gõ chữ) thành một bước', () => {
    let h = histInit<number[]>([0]);
    h = step(h, [1], 'text:1');
    h = step(h, [2], 'text:1');
    h = step(h, [3], 'text:1');
    expect(h.past).toEqual([[0]]);
    h = step(h, [4], 'color:1');
    expect(h.past).toEqual([[0], [3]]);
    // Sau khi hoàn tác, gõ tiếp là bước mới
    h = histReduce(h, { type: 'undo' });
    h = step(h, [5], 'color:1');
    expect(h.past).toEqual([[0], [3]]);
  });

  it('kéo thả: preview không ghi lịch sử, commit ghi trạng thái trước khi kéo', () => {
    const base = [1];
    let h = histInit<number[]>(base);
    h = histReduce(h, { type: 'preview', next: [2] });
    h = histReduce(h, { type: 'preview', next: [3] });
    expect(h.past).toEqual([]);
    const last = [4];
    h = histReduce(h, { type: 'commit', base, next: last });
    expect(h.past).toEqual([[1]]);
    expect(h.present).toBe(last);
    h = histReduce(h, { type: 'undo' });
    expect(h.present).toBe(base);
    // Không đổi gì → không ghi
    const same = histReduce(histInit(base), { type: 'commit', base, next: base });
    expect(same.past).toEqual([]);
  });

  it('giới hạn độ dài lịch sử', () => {
    let h = histInit<number[]>([]);
    for (let i = 0; i < HISTORY_MAX + 30; i++) h = step(h, [i]);
    expect(h.past.length).toBe(HISTORY_MAX);
    expect(h.present).toEqual([HISTORY_MAX + 29]);
  });
});

describe('sửa PDF — kiểm tra dữ liệu', () => {
  it('lọc đối tượng sai, kẹp số, sửa màu', () => {
    const out = sanitizeObjects(
      [
        { id: 1, page: 0, type: 'text', x: 1, y: 2, text: 'Xin chào', size: 999, color: 'red', bold: 'yes' },
        { id: 2, page: 5, type: 'text', x: 1, y: 2, text: 'sai trang', size: 10, color: '#000000', bold: false },
        { id: 3, page: 0, type: 'text', x: 1, y: 2, text: '   ', size: 10, color: '#000000', bold: false },
        { id: 4, page: 0, type: 'image', x: 0, y: 0, w: 10, h: 10, img: 3 },
        { id: 5, page: 1, type: 'image', x: 0, y: 0, w: 10, h: 10, img: 0 },
        { id: 6, page: 0, type: 'rect', x: 0, y: 0, w: 10, h: 10, stroke: '#ff0000', strokeWidth: 0, fill: null },
        { id: 7, page: 0, type: 'rect', x: 0, y: 0, w: 10, h: 10, stroke: '#ff0000', strokeWidth: 999, fill: 'white' },
        { id: 8, page: 0, type: 'pen', pts: [1, 2, 3], color: '#00ff00', width: 3 },
        { id: 9, page: 0, type: 'pen', pts: [1], color: '#00ff00', width: 3 },
        { id: 10, page: 0, type: 'arrow', x1: Infinity, y1: 0, x2: 5, y2: 5, color: '#123456', width: 0 },
        { id: 11, page: 0, type: 'evil', x: 0 },
        null,
        'x',
      ],
      2,
      1,
    );
    expect(out.map((o) => o.id)).toEqual([1, 5, 7, 8, 10]);
    expect(out[0]).toMatchObject({ size: 200, color: '#000000', bold: false });
    expect(out[2]).toMatchObject({ strokeWidth: 50, fill: '#ffffff' });
    expect(out[3]).toMatchObject({ pts: [1, 2] });
    expect(out[4]).toMatchObject({ x1: 0, width: 0.25 });
    expect(sanitizeObjects('nope', 1, 0)).toEqual([]);
  });

  it('gom ảnh đang dùng, đếm theo trang', () => {
    const objs: EditObj[] = [
      { id: 1, page: 0, type: 'image', x: 0, y: 0, w: 1, h: 1, img: 4 },
      { id: 2, page: 2, type: 'image', x: 0, y: 0, w: 1, h: 1, img: 1 },
      { id: 3, page: 2, type: 'image', x: 0, y: 0, w: 1, h: 1, img: 4 },
    ];
    const { order, map } = compactImageRefs(objs);
    expect(order).toEqual([4, 1]);
    expect(map.get(1)).toBe(1);
    expect([...countByPage(objs)]).toEqual([
      [0, 1],
      [2, 2],
    ]);
  });
});

// ───────────────────────────── Lưu thật bằng pdf-lib ─────────────────────────────

const ttf = (name: string) => {
  const b = readFileSync(`public/fonts/pdf/${name}`);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const PNG_1PX = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),
  (c) => c.charCodeAt(0),
);

async function makePdf(): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  const p1 = doc.addPage([600, 400]);
  p1.setRotation(degrees(90));
  p1.setCropBox(50, 40, 500, 300);
  const p2 = doc.addPage([300, 500]);
  p2.setRotation(degrees(270));
  doc.addPage([200, 200]);
  const b = await doc.save();
  return b.slice().buffer as ArrayBuffer;
}

const contentsCount = (doc: PDFDocument, i: number) => {
  const c = doc.getPage(i).node.get(PDFName.of('Contents'));
  const v = c ? doc.context.lookup(c) : undefined;
  return v instanceof PDFArray ? v.size() : v ? 1 : 0;
};

describe('sửa PDF — lưu (op "edit" của worker pdf-kit)', () => {
  it('vẽ đủ loại đối tượng, chữ tiếng Việt có dấu, trang xoay + CropBox; mở lại được', async () => {
    const file = await makePdf();
    const before = await PDFDocument.load(file);
    const objects: EditObj[] = [];
    let id = 1;
    for (const page of [0, 1, 2]) {
      objects.push(
        { id: id++, page, type: 'rect', x: 20, y: 20, w: 120, h: 40, stroke: '#ff0000', strokeWidth: 2, fill: '#ffffff' },
        { id: id++, page, type: 'text', x: 24, y: 24, text: 'Cộng hoà xã hội chủ nghĩa Việt Nam\nĐộc lập – Tự do – Hạnh phúc ✓', size: 12, color: '#1d4ed8', bold: false },
        { id: id++, page, type: 'text', x: 24, y: 80, text: 'Đậm: ă â đ ê ô ơ ư ỹ', size: 14, color: '#111827', bold: true },
        { id: id++, page, type: 'image', x: 150, y: 100, w: 30, h: 30, img: 0 },
        { id: id++, page, type: 'highlight', x: 20, y: 140, w: 100, h: 14, color: '#fde047' },
        { id: id++, page, type: 'line', x1: 10, y1: 170, x2: 150, y2: 170, color: '#000000', width: 1 },
        { id: id++, page, type: 'arrow', x1: 10, y1: 190, x2: 150, y2: 230, color: '#b91c1c', width: 3 },
        { id: id++, page, type: 'pen', pts: [10, 250, 20, 260, 30, 250, 40, 262, 50, 250], color: '#15803d', width: 2.5 },
        { id: id++, page, type: 'pen', pts: [60, 250], color: '#15803d', width: 4 },
      );
    }
    const res = await runKitOp(
      {
        op: 'edit',
        file,
        fonts: { regular: ttf('Nunito_400Regular.ttf'), bold: ttf('Nunito_700Bold.ttf') },
        images: [PNG_1PX.slice().buffer as ArrayBuffer],
        objects,
      },
      () => undefined,
    );
    expect(res.pages).toBe(4);
    expect(res.touched).toBe(3);
    // Font được subset → file nhỏ
    expect(res.pdfs[0]!.byteLength).toBeLessThan(120_000);

    const after = await PDFDocument.load(res.pdfs[0]!);
    expect(after.getPageCount()).toBe(4);
    for (let i = 0; i < 4; i++) {
      const a = before.getPage(i);
      const b = after.getPage(i);
      expect(b.getMediaBox()).toEqual(a.getMediaBox());
      expect(b.getCropBox()).toEqual(a.getCropBox());
      expect(b.getRotation().angle).toBe(a.getRotation().angle);
    }
    // Trang có sửa: nội dung gốc được bọc q…Q + thêm stream mới; trang không sửa giữ nguyên
    expect(contentsCount(after, 0)).toBeGreaterThan(contentsCount(before, 0));
    expect(contentsCount(after, 3)).toBe(contentsCount(before, 3));
  });

  it('chỉ có hình (không cần font), dữ liệu rác bị bỏ qua', async () => {
    const res = await runKitOp(
      {
        op: 'edit',
        file: await makePdf(),
        fonts: {},
        images: [],
        objects: [
          { id: 1, page: 3, type: 'rect', x: 0, y: 0, w: 50, h: 50, stroke: '#000000', strokeWidth: 0, fill: '#ffffff' },
          { id: 2, page: 99, type: 'line', x1: 0, y1: 0, x2: 1, y2: 1, color: '#000000', width: 1 },
          { id: 3, page: 0, type: 'image', x: 0, y: 0, w: 10, h: 10, img: 0 },
        ] as EditObj[],
      },
      () => undefined,
    );
    expect(res.touched).toBe(1);
    expect((await PDFDocument.load(res.pdfs[0]!)).getPageCount()).toBe(4);
  });

  it('PDF có mật khẩu → lỗi encrypted', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.encrypt({ userPassword: 'abc', ownerPassword: 'def' });
    const enc = (await doc.save()).slice().buffer as ArrayBuffer;
    await expect(runKitOp({ op: 'edit', file: enc, fonts: {}, images: [], objects: [] }, () => undefined)).rejects.toMatchObject({
      code: 'encrypted',
    });
  });
});
