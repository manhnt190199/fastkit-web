import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PDFDocument, degrees } from '@cantoo/pdf-lib';
import { runKitOp } from './ops';
import type { KitTask } from './tasks';

const font = () => {
  const b = readFileSync('public/fonts/pdf/Nunito_400Regular.ttf');
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

async function makePdf(n: number, size: [number, number] = [595, 842], rotate = 0): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < n; i++) {
    const p = doc.addPage(size);
    if (rotate) p.setRotation(degrees(rotate));
  }
  doc.setTitle('Tài liệu gốc');
  doc.setAuthor('Người viết');
  const b = await doc.save();
  return b.slice().buffer as ArrayBuffer;
}

const run = (task: KitTask) => runKitOp(task, () => undefined);
const load = (buf: ArrayBuffer, password?: string) => PDFDocument.load(buf, password === undefined ? {} : { password });
const latin1 = (buf: ArrayBuffer) => new TextDecoder('latin1').decode(new Uint8Array(buf));

describe('pdf-kit ops', () => {
  it('watermark chữ tiếng Việt, chỉ trang được chọn, nhúng font subset', async () => {
    const res = await run({
      op: 'watermark',
      file: await makePdf(3),
      pages: [0, 2, 99],
      fonts: { regular: font() },
      opts: {
        kind: 'text',
        text: 'BẢN SAO – Không lưu hành',
        fontSize: 48,
        bold: false,
        color: '#ff0000',
        imageScale: 0.5,
        layout: 'tiled',
        opacity: 0.3,
        rotation: 30,
      },
    });
    expect(res.touched).toBe(2);
    expect(res.pages).toBe(3);
    // Font được subset → file nhỏ hơn nhiều so với font gốc ~130 KB
    expect(res.pdfs[0]!.byteLength).toBeLessThan(60_000);
    expect((await load(res.pdfs[0]!)).getPageCount()).toBe(3);
  });

  it('đánh số trang bỏ qua trang bìa', async () => {
    const res = await run({
      op: 'pageNumbers',
      file: await makePdf(4, [595, 842], 90),
      pages: [0, 1, 2, 3],
      skip: 1,
      fonts: { regular: font() },
      opts: { position: 'bc', format: 'page-n-of', word: 'Trang', start: 1, fontSize: 11, marginMm: 10, color: '#000000' },
    });
    expect(res.touched).toBe(3);
  });

  it('số trang nằm đúng giữa mép dưới khi nhìn, kể cả trang có /Rotate', async () => {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    for (const rot of [0, 90, 180, 270]) {
      const res = await run({
        op: 'pageNumbers',
        file: await makePdf(1, [600, 800], rot),
        pages: [0],
        skip: 0,
        fonts: { regular: font() },
        opts: { position: 'bc', format: 'n', word: '', start: 7, fontSize: 20, marginMm: 10, color: '#000000' },
      });
      const doc = await pdfjs.getDocument({ data: new Uint8Array(res.pdfs[0]!), verbosity: 0 }).promise;
      const page = await doc.getPage(1);
      const vp = page.getViewport({ scale: 1 });
      const tc = await page.getTextContent();
      const item = tc.items.find((i) => 'str' in i && i.str === '7') as { transform: number[] } | undefined;
      expect(item, `rot ${rot}`).toBeDefined();
      const [a, b, c, d, e, f] = vp.transform as number[];
      const px = item!.transform[4]!;
      const py = item!.transform[5]!;
      const x = a! * px + c! * py + e!;
      const y = b! * px + d! * py + f!;
      // Toạ độ màn hình (gốc trên-trái): giữa theo chiều ngang, gần mép dưới
      expect(Math.abs(x + 5 - vp.width / 2), `x rot ${rot}`).toBeLessThan(12);
      expect(vp.height - y, `y rot ${rot}`).toBeGreaterThan(20);
      expect(vp.height - y, `y rot ${rot}`).toBeLessThan(40);
      await doc.loadingTask.destroy();
    }
  });

  it('đặt mật khẩu → không mở được khi thiếu mật khẩu; mở khoá bằng mật khẩu đúng', async () => {
    const enc = await run({
      op: 'protect',
      file: await makePdf(2),
      user: 'mật-khẩu-1',
      owner: '',
      perms: { print: true, copy: false, modify: false },
      algorithm: 'AES-256',
    });
    await expect(load(enc.pdfs[0]!)).rejects.toThrow();
    expect((await run({ op: 'probe', file: enc.pdfs[0]!.slice(0) })).probe).toBe('password');
    await expect(run({ op: 'unlock', file: enc.pdfs[0]!.slice(0), password: 'sai' })).rejects.toMatchObject({ code: 'wrongPassword' });
    const open = await run({ op: 'unlock', file: enc.pdfs[0]!.slice(0), password: 'mật-khẩu-1' });
    const doc = await load(open.pdfs[0]!);
    expect(doc.isEncrypted).toBe(false);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getTitle()).toBe('Tài liệu gốc');
    expect(latin1(open.pdfs[0]!)).not.toMatch(/\/Encrypt/);
  });

  it('probe: file thường và file chỉ có mật khẩu chủ', async () => {
    expect((await run({ op: 'probe', file: await makePdf(1) })).probe).toBe('none');
    const d = await PDFDocument.create();
    d.addPage();
    d.encrypt({ userPassword: '', ownerPassword: 'chu', permissions: { copying: false } });
    const b = (await d.save()).slice().buffer as ArrayBuffer;
    expect((await run({ op: 'probe', file: b.slice(0) })).probe).toBe('ownerOnly');
    // File chỉ có mật khẩu chủ: phải nhập ĐÚNG mật khẩu chủ mới gỡ được
    await expect(run({ op: 'unlock', file: b.slice(0), password: 'khac' })).rejects.toMatchObject({ code: 'wrongPassword' });
    const ok = await run({ op: 'unlock', file: b.slice(0), password: 'chu' });
    expect((await load(ok.pdfs[0]!)).isEncrypted).toBe(false);
  });

  it('đọc, sửa và xoá thông tin tài liệu', async () => {
    const file = await makePdf(1);
    const r = await run({ op: 'metaRead', file: file.slice(0) });
    expect(r.meta?.title).toBe('Tài liệu gốc');
    const w = await run({
      op: 'metaWrite',
      file: file.slice(0),
      strip: false,
      meta: { title: 'Báo cáo quý 4', author: '', subject: 'Chủ đề', keywords: 'a, b', creator: '', producer: '', created: '2026-01-02T03:04:05.000Z', modified: '' },
    });
    const d = await load(w.pdfs[0]!, undefined);
    expect(d.getTitle()).toBe('Báo cáo quý 4');
    expect(d.getAuthor()).toBeUndefined();
    expect(d.getCreationDate()?.toISOString()).toBe('2026-01-02T03:04:05.000Z');
    const s = await run({
      op: 'metaWrite',
      file: file.slice(0),
      strip: true,
      meta: { title: '', author: '', subject: '', keywords: '', creator: '', producer: '', created: '', modified: '' },
    });
    const txt = latin1(s.pdfs[0]!);
    expect(txt).not.toMatch(/\/Author|\/Title/);
  });

  it('N-up: 5 trang, 4 trang/tờ → 2 tờ A4', async () => {
    const res = await run({
      op: 'nup',
      file: await makePdf(5, [595, 842]),
      opts: { perSheet: 4, paper: 'a4', orientation: 'auto', order: 'row', marginMm: 5, gapMm: 3, border: true },
    });
    const d = await load(res.pdfs[0]!);
    expect(d.getPageCount()).toBe(2);
    expect(Math.round(d.getPage(0).getWidth())).toBe(595);
  });

  it('đổi khổ A4 → A5 (giữ hướng ngang của trang xoay)', async () => {
    const res = await run({
      op: 'resize',
      file: await makePdf(1, [595.28, 841.89], 90),
      opts: { paper: 'a5', customW: 0, customH: 0, orientation: 'auto', mode: 'fit', marginMm: 0 },
    });
    const p = (await load(res.pdfs[0]!)).getPage(0);
    // Trang có /Rotate 90 → kích thước thật là dọc A5, hiển thị ngang
    expect(Math.round(p.getWidth())).toBe(420);
    expect(Math.round(p.getHeight())).toBe(595);
  });

  it('xen kẽ 2 file, mặt sau đảo ngược', async () => {
    const res = await run({ op: 'interleave', front: await makePdf(3), back: await makePdf(3, [300, 300]), reverseBack: true });
    const d = await load(res.pdfs[0]!);
    expect(d.getPages().map((p) => Math.round(p.getWidth()))).toEqual([595, 300, 595, 300, 595, 300]);
  });

  it('thêm chữ + ảnh + tiêu đề/chân trang', async () => {
    const png = Uint8Array.from(
      atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
      (c) => c.charCodeAt(0),
    );
    const res = await run({
      op: 'stamp',
      file: await makePdf(2),
      fonts: { regular: font(), bold: font() },
      images: [png.buffer],
      imgs: [{ page: 1, img: 0, x: 0.5, y: 0.8, w: 0.2, h: 0.05 }],
      texts: [{ page: 0, x: 0.1, y: 0.1, text: 'Đã duyệt\nNgày 07/12', size: 14, color: '#0000ff', bold: true }],
      hf: { header: 'Công ty ABC', footer: 'Trang {page}/{total} – {date}', align: 'center', size: 9, color: '#333333', marginMm: 8, date: '07/12/2026' },
    });
    expect((await load(res.pdfs[0]!)).getPageCount()).toBe(2);
  });

  it('thay trang bằng ảnh (che thông tin) — các trang khác giữ nguyên', async () => {
    const jpg = readFileSync('src/lib/pdf/jpeg.test.ts').length; // chỉ để chắc chắn đọc được file trong repo
    expect(jpg).toBeGreaterThan(0);
    const png = Uint8Array.from(
      atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
      (c) => c.charCodeAt(0),
    );
    const res = await run({
      op: 'raster',
      file: await makePdf(3),
      pages: [{ index: 1, bytes: png.buffer, format: 'png', width: 200, height: 100 }],
    });
    const d = await load(res.pdfs[0]!);
    expect(d.getPages().map((p) => Math.round(p.getWidth()))).toEqual([595, 200, 595]);
    expect(d.getTitle()).toBeUndefined();
  });
});
