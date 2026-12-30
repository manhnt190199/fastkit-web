/**
 * Xuất báo giá / phiếu thu ra PDF khổ A4 bằng pdf-lib, nhúng font Nunito (đủ dấu tiếng Việt). Không subset: @pdf-lib/fontkit 1.1.1 lỗi khi subset Nunito ("reading pos").
 * Font tải cùng origin từ /fonts/pdf/. Module này chỉ được nạp động khi người dùng bấm "Tải PDF".
 */
import { PDFDocument, rgb, type PDFFont, type PDFPage, type PDFImage } from '@cantoo/pdf-lib';
import { savePdf } from '@/lib/pdf/pdflib';
import { fmt } from '@/i18n/fmt';
import { fmtNum, type Loc } from '@/lib/calc-kit/number';
import { amountInWords, docLabels, formatDocDate, wrapText, type QuoteDoc, type Totals } from './logic';

export interface LogoImage {
  /** PNG đã chuẩn hoá (vẽ lại qua canvas). */
  bytes: Uint8Array;
  width: number;
  height: number;
}

const A4: [number, number] = [595.28, 841.89];
const M = 40;
const CW = A4[0] - M * 2;
const BOTTOM = 56;
const INK = rgb(0.1, 0.08, 0.06);
const MUTED = rgb(0.4, 0.36, 0.33);
const LINE = rgb(0.75, 0.72, 0.7);
const HEAD_BG = rgb(0.95, 0.94, 0.93);

let fontCache: Promise<[ArrayBuffer, ArrayBuffer]> | null = null;
function loadFonts(): Promise<[ArrayBuffer, ArrayBuffer]> {
  const get = (f: string) =>
    fetch(`/fonts/pdf/${f}`).then((r) => {
      if (!r.ok) throw new Error(`font ${r.status}`);
      return r.arrayBuffer();
    });
  fontCache ??= Promise.all([get('Nunito_400Regular.ttf'), get('Nunito_700Bold.ttf')]).catch((e) => {
    fontCache = null;
    throw e;
  });
  return fontCache;
}

/** Bỏ ký tự điều khiển (trừ xuống dòng) để font không vẽ ô lỗi. */
const clean = (s: string) =>
  Array.from(s, (ch) => {
    const c = ch.charCodeAt(0);
    return (c < 32 && c !== 10) || c === 127 ? ' ' : ch;
  }).join('');

export async function buildQuotePdf(doc: QuoteDoc, totals: Totals, locale: Loc, logo?: LogoImage | null): Promise<Uint8Array> {
  const L = docLabels(doc.type, locale);
  const [regBytes, boldBytes] = await loadFonts();
  const fkMod = await import('@pdf-lib/fontkit');
  const fontkit = ((fkMod as unknown as { default?: unknown }).default ?? fkMod) as Parameters<PDFDocument['registerFontkit']>[0];

  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(regBytes, { subset: false });
  const bold = await pdf.embedFont(boldBytes, { subset: false });
  pdf.setTitle(`${L.title}${doc.number ? ` ${doc.number}` : ''}`);
  pdf.setCreator('FastKit');
  pdf.setProducer('FastKit');

  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let y = 0;
  const newPage = () => {
    page = pdf.addPage(A4);
    pages.push(page);
    y = A4[1] - M;
  };
  newPage();

  const width = (t: string, f: PDFFont, size: number) => f.widthOfTextAtSize(t, size);
  const text = (t: string, x: number, yy: number, o: { f?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; align?: 'left' | 'right' | 'center' } = {}) => {
    const f = o.f ?? font;
    const size = o.size ?? 9.5;
    const s = clean(t);
    let xx = x;
    if (o.align === 'right') xx = x - width(s, f, size);
    else if (o.align === 'center') xx = x - width(s, f, size) / 2;
    page.drawText(s, { x: xx, y: yy, size, font: f, color: o.color ?? INK });
  };
  const wrap = (t: string, maxW: number, f: PDFFont, size: number) => wrapText(clean(t), maxW, (s) => width(s, f, size));
  const ensure = (h: number) => {
    if (y - h < BOTTOM) newPage();
  };
  /** Đoạn văn ngắt dòng, tự sang trang. */
  const paragraph = (t: string, o: { size?: number; f?: PDFFont; color?: ReturnType<typeof rgb>; x?: number; w?: number; lh?: number } = {}) => {
    const size = o.size ?? 9.5;
    const lh = o.lh ?? size * 1.35;
    for (const line of wrap(t, o.w ?? CW, o.f ?? font, size)) {
      ensure(lh);
      y -= lh;
      text(line, o.x ?? M, y + lh * 0.25, { size, f: o.f, color: o.color });
    }
  };

  // ── Phần đầu: logo + bên bán ──
  let logoImg: PDFImage | null = null;
  let logoW = 0;
  let logoH = 0;
  if (logo) {
    logoImg = await pdf.embedPng(logo.bytes);
    const k = Math.min(110 / logo.width, 60 / logo.height, 1);
    logoW = logo.width * k;
    logoH = logo.height * k;
    page.drawImage(logoImg, { x: M, y: y - logoH, width: logoW, height: logoH });
  }
  const sx = logoImg ? M + logoW + 14 : M;
  const sw = CW - (sx - M);
  const yTop = y;
  const s = doc.seller;
  const sellerLines: { t: string; f: PDFFont; size: number }[] = [];
  if (s.name.trim()) for (const l of wrap(s.name.trim(), sw, bold, 12.5)) sellerLines.push({ t: l, f: bold, size: 12.5 });
  const info = (label: string, v: string) => {
    if (v.trim()) for (const l of wrap(`${label}: ${v.trim()}`, sw, font, 9)) sellerLines.push({ t: l, f: font, size: 9 });
  };
  info(L.address, s.address);
  info(L.phone, [s.phone.trim(), s.email.trim()].filter(Boolean).join(' · '));
  info(L.taxId, s.taxId);
  info(L.bank, s.bank);
  for (const l of sellerLines) {
    y -= l.size * 1.35;
    text(l.t, sx, y + l.size * 0.3, { f: l.f, size: l.size, color: l.f === bold ? INK : MUTED });
  }
  y = Math.min(y, yTop - logoH) - 18;
  page.drawLine({ start: { x: M, y: y + 8 }, end: { x: M + CW, y: y + 8 }, thickness: 0.6, color: LINE });

  // ── Tiêu đề ──
  y -= 20;
  text(L.title, A4[0] / 2, y, { f: bold, size: 18, align: 'center' });
  const meta = [doc.number.trim() ? `${L.number}: ${doc.number.trim()}` : '', formatDocDate(doc.date, locale)].filter(Boolean).join('   ·   ');
  if (meta) {
    y -= 16;
    text(meta, A4[0] / 2, y, { size: 9.5, color: MUTED, align: 'center' });
  }
  y -= 14;

  // ── Bên mua ──
  const b = doc.buyer;
  if (b.name.trim() || b.address.trim() || b.phone.trim() || b.email.trim() || b.taxId.trim()) {
    y -= 14;
    const head = `${L.buyer}: `;
    text(head, M, y, { f: bold, size: 10 });
    const hw = width(head, bold, 10);
    const nameLines = wrap(b.name.trim(), CW - hw, bold, 10);
    nameLines.forEach((l, i) => {
      if (i) y -= 13.5;
      text(l, M + hw, y, { f: bold, size: 10 });
    });
    const bl = [
      b.address.trim() && `${L.address}: ${b.address.trim()}`,
      [b.phone.trim(), b.email.trim()].filter(Boolean).join(' · ') && `${L.phone}: ${[b.phone.trim(), b.email.trim()].filter(Boolean).join(' · ')}`,
      b.taxId.trim() && `${L.taxId}: ${b.taxId.trim()}`,
    ].filter(Boolean) as string[];
    y -= 4;
    for (const l of bl) paragraph(l, { size: 9 });
    y -= 6;
  }

  // ── Bảng hàng hoá ──
  const hasDisc = totals.lines.some((l) => l.discountPct > 0);
  type Col = { key: keyof typeof L.cols; w: number; align: 'left' | 'right' | 'center' };
  const fixed: Col[] = [
    { key: 'no', w: 26, align: 'center' },
    { key: 'name', w: 0, align: 'left' },
    { key: 'unit', w: 40, align: 'center' },
    { key: 'qty', w: 40, align: 'right' },
    { key: 'price', w: 74, align: 'right' },
    ...(hasDisc ? [{ key: 'disc' as const, w: 38, align: 'right' as const }] : []),
    { key: 'amount', w: 84, align: 'right' },
  ];
  fixed[1]!.w = CW - fixed.reduce((a, c) => a + c.w, 0);
  const colX: number[] = [];
  fixed.reduce((x, c) => (colX.push(x), x + c.w), M);
  const PADX = 4;
  const SIZE = 9;
  const LH = 12;
  const cellX = (i: number) => {
    const c = fixed[i]!;
    const x0 = colX[i]!;
    return c.align === 'left' ? x0 + PADX : c.align === 'right' ? x0 + c.w - PADX : x0 + c.w / 2;
  };
  const drawHeader = () => {
    const h = 20;
    page.drawRectangle({ x: M, y: y - h, width: CW, height: h, color: HEAD_BG, borderColor: LINE, borderWidth: 0.6 });
    fixed.forEach((c, i) => text(L.cols[c.key], cellX(i), y - 13.5, { f: bold, size: 8.5, align: c.align }));
    y -= h;
  };
  ensure(60);
  y -= 4;
  drawHeader();
  for (const l of totals.lines) {
    const nameLines = wrap(l.name || '—', fixed[1]!.w - PADX * 2, font, SIZE);
    const unitLines = wrap(l.unit, fixed[2]!.w - PADX * 2, font, SIZE);
    const rowH = Math.max(nameLines.length, unitLines.length, 1) * LH + 8;
    if (y - rowH < BOTTOM) {
      newPage();
      drawHeader();
    }
    const vals: Record<string, string> = {
      no: String(l.index),
      qty: fmtNum(l.qty, locale, 3),
      price: fmtNum(l.price, locale, 2),
      disc: l.discountPct ? fmtNum(l.discountPct, locale, 2) : '',
      amount: fmtNum(l.amount, locale, 0),
    };
    fixed.forEach((c, i) => {
      const lines = c.key === 'name' ? nameLines : c.key === 'unit' ? unitLines : [vals[c.key] ?? ''];
      lines.forEach((t, k) => text(t, cellX(i), y - 4 - LH * (k + 1) + 3, { size: SIZE, align: c.align }));
    });
    page.drawLine({ start: { x: M, y: y - rowH }, end: { x: M + CW, y: y - rowH }, thickness: 0.4, color: LINE });
    y -= rowH;
  }

  // ── Tổng tiền ──
  const rows: { label: string; value: string; strong?: boolean }[] = [];
  if (hasDisc) {
    rows.push({ label: L.grossTotal, value: fmtNum(totals.grossTotal, locale, 0) });
    rows.push({ label: L.discountTotal, value: `-${fmtNum(totals.discountTotal, locale, 0)}` });
  }
  rows.push({ label: L.subtotal, value: fmtNum(totals.subtotal, locale, 0) });
  if (totals.vatRate != null) rows.push({ label: fmt(L.vat, { r: fmtNum(totals.vatRate, locale, 2) }), value: fmtNum(totals.vat, locale, 0) });
  rows.push({ label: L.total, value: fmtNum(totals.total, locale, 0), strong: true });
  ensure(rows.length * 16 + 10);
  y -= 6;
  for (const r of rows) {
    y -= 16;
    const f = r.strong ? bold : font;
    const size = r.strong ? 11 : 9.5;
    text(r.label, M + CW - 120, y, { f, size, align: 'right' });
    text(r.value, M + CW - PADX, y, { f, size, align: 'right' });
  }
  y -= 6;
  if (totals.vatRate == null) paragraph(L.noVat, { size: 9, color: MUTED });
  if (locale === 'vi') paragraph(`${L.words}: ${amountInWords(totals.total)}.`, { size: 9.5, f: bold });
  paragraph(L.currency, { size: 8.5, color: MUTED });
  if (doc.type === 'quote' && /^\d{1,4}$/.test(doc.validDays.trim()) && Number(doc.validDays) > 0) {
    paragraph(fmt(L.valid, { n: Number(doc.validDays) }), { size: 9 });
  }
  if (doc.notes.trim()) {
    y -= 6;
    paragraph(`${L.notes}:`, { size: 9.5, f: bold });
    paragraph(doc.notes.trim(), { size: 9 });
  }

  // ── Chữ ký ──
  ensure(100);
  y -= 26;
  const colW = CW / 2;
  L.sign.forEach((label, i) => {
    const cx = M + colW * i + colW / 2;
    text(label, cx, y, { f: bold, size: 10, align: 'center' });
    text(L.signHint, cx, y - 13, { size: 8.5, color: MUTED, align: 'center' });
  });
  y -= 90;

  // ── Chân trang ──
  pages.forEach((p, i) => {
    page = p;
    page.drawLine({ start: { x: M, y: 40 }, end: { x: M + CW, y: 40 }, thickness: 0.4, color: LINE });
    text(L.disclaimer, M, 28, { size: 7.5, color: MUTED });
    text(fmt(L.page, { i: i + 1, n: pages.length }), M + CW, 28, { size: 7.5, color: MUTED, align: 'right' });
  });

  return savePdf(pdf);
}
