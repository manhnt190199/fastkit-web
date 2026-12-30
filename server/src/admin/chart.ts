/** Biểu đồ SVG vẽ sẵn phía server (không JavaScript). */
import { html, raw, type SafeHtml } from './html.ts';

export interface DayPoint {
  day: string; // YYYY-MM-DD
  a: number; // cột
  b: number; // đường
}

const nf = new Intl.NumberFormat('vi-VN');

/** Cột = a (VD lượt xem), đường = b (VD khách). */
export function barLineChart(points: DayPoint[], labels: { a: string; b: string }): SafeHtml {
  const W = 760;
  const H = 220;
  const P = { l: 40, r: 8, t: 10, b: 24 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  const max = Math.max(1, ...points.map((p) => Math.max(p.a, p.b)));
  const nice = (() => {
    const pow = 10 ** Math.floor(Math.log10(max));
    const m = max / pow;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * pow;
  })();
  const n = Math.max(1, points.length);
  const step = iw / n;
  const bw = Math.max(2, step * 0.7);
  const y = (v: number) => P.t + ih - (v / nice) * ih;
  const parts: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const v = (nice / 4) * i;
    const yy = y(v).toFixed(1);
    parts.push(`<line class="ax" x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}"/>`);
    parts.push(`<text x="${P.l - 6}" y="${(+yy + 4).toFixed(1)}" text-anchor="end">${nf.format(Math.round(v))}</text>`);
  }
  const every = Math.ceil(n / 10);
  points.forEach((p, i) => {
    const x = P.l + i * step + (step - bw) / 2;
    const h = (p.a / nice) * ih;
    // Ngày chỉ là chuỗi số đã kiểm tra dạng YYYY-MM-DD → an toàn khi ghép.
    const d = /^\d{4}-\d{2}-\d{2}$/.test(p.day) ? p.day : '';
    parts.push(
      `<rect class="b" x="${x.toFixed(1)}" y="${(P.t + ih - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, h).toFixed(1)}"><title>${d}: ${nf.format(p.a)} / ${nf.format(p.b)}</title></rect>`,
    );
    if (i % every === 0) parts.push(`<text x="${(x + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${d.slice(8, 10)}/${d.slice(5, 7)}</text>`);
  });
  const line = points.map((p, i) => `${(P.l + i * step + step / 2).toFixed(1)},${y(p.b).toFixed(1)}`).join(' ');
  parts.push(`<polyline class="ln" points="${line}"/>`);
  return html`<div class="chart">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${labels.a} và ${labels.b} theo ngày">${raw(parts.join(''))}</svg>
    <div class="legend"><span><i class="l1"></i>${labels.a}</span><span><i class="l2"></i>${labels.b}</span></div>
  </div>`;
}

/** Thanh tỉ lệ dưới mỗi dòng bảng (SVG, không cần style nội tuyến). */
export function ratioBar(v: number, max: number): SafeHtml {
  const pct = max > 0 ? Math.max(1, Math.round((v / max) * 100)) : 0;
  return raw(
    `<svg class="meter" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="${pct}" height="8" rx="2"/></svg>`,
  );
}

/** Biểu đồ nhỏ trong thẻ KPI (vùng + đường). `bad` = tô đỏ (VD số lỗi). */
export function sparkline(values: number[], bad = false): SafeHtml {
  if (values.length < 2) return raw('');
  const W = 120;
  const H = 34;
  const max = Math.max(1, ...values);
  const step = W / (values.length - 1);
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(H - 2 - (Math.max(0, v) / max) * (H - 4)).toFixed(1)}`);
  return raw(
    `<svg class="spark${bad ? ' bad' : ''}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="M0,${H} L${pts.join(' L')} L${W},${H} Z"/><path class="l" d="M${pts.join(' L')}"/></svg>`,
  );
}

/** Lượt xem theo giờ: cột = hôm nay (đến giờ hiện tại), đường đứt = hôm qua. */
export function hourChart(today: number[], yesterday: number[], hourNow: number, names: [string, string] = ['Hôm nay', 'Hôm qua']): SafeHtml {
  const W = 760;
  const H = 200;
  const P = { l: 40, r: 8, t: 10, b: 22 };
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  const max = Math.max(1, ...today, ...yesterday);
  const pow = 10 ** Math.floor(Math.log10(max));
  const m = max / pow;
  const nice = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * pow;
  const step = iw / 24;
  const bw = step * 0.62;
  const y = (v: number) => P.t + ih - (v / nice) * ih;
  const parts: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const v = (nice / 4) * i;
    const yy = y(v).toFixed(1);
    parts.push(`<line class="ax" x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}"/>`);
    parts.push(`<text x="${P.l - 6}" y="${(+yy + 4).toFixed(1)}" text-anchor="end">${nf.format(Math.round(v))}</text>`);
  }
  for (let h = 0; h < 24; h++) {
    const x = P.l + h * step + (step - bw) / 2;
    if (h <= hourNow) {
      const v = today[h] ?? 0;
      const bh = (v / nice) * ih;
      parts.push(
        `<rect class="b${h === hourNow ? ' now' : ''}" x="${x.toFixed(1)}" y="${(P.t + ih - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}" rx="2"><title>${h}h: ${names[0]} ${nf.format(v)} · ${names[1]} ${nf.format(yesterday[h] ?? 0)}</title></rect>`,
      );
    }
    if (h % 3 === 0) parts.push(`<text x="${(x + bw / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle">${h}h</text>`);
  }
  const line = yesterday.map((v, h) => `${(P.l + h * step + step / 2).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  parts.push(`<polyline class="ln2" points="${line}"/>`);
  return html`<div class="chart">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Lượt xem theo giờ: ${names[0]} so với ${names[1]}">${raw(parts.join(''))}</svg>
    <div class="legend"><span><i class="l1"></i>${names[0]}</span><span><i class="l3"></i>${names[1]}</span></div>
  </div>`;
}

const num1 = (v: number) => (v >= 10 ? nf.format(Math.round(v)) : v.toFixed(1).replace('.', ','));
const pctText = (v: number, total: number) => {
  const p = (v / total) * 100;
  return v > 0 && p < 1 ? '<1%' : `${Math.round(p)}%`;
};

/** Thanh chia tỉ lệ (VD thiết bị) + danh sách chú thích. */
export function splitBar(rows: { label: string; v: number }[]): SafeHtml {
  const total = rows.reduce((a, r) => a + r.v, 0);
  if (!total) return html`<p class="muted">Chưa có dữ liệu.</p>`;
  const top = rows.slice(0, 4);
  const rest = rows.slice(4).reduce((a, r) => a + r.v, 0);
  const segs = rest ? [...top, { label: 'Khác', v: rest }] : top;
  let x = 0;
  const rects = segs
    .map((s, i) => {
      const w = (s.v / total) * 100;
      const r = `<rect class="s${i}" x="${x.toFixed(2)}" width="${w.toFixed(2)}" height="10"/>`;
      x += w;
      return r;
    })
    .join('');
  return html`<svg class="stackbar" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">${raw(rects)}</svg>
    <ul class="split">${segs.map(
      (s, i) => html`<li><span class="sw s${i}"></span>${s.label}<b>${nf.format(s.v)}</b><span class="muted">${pctText(s.v, total)}</span></li>`,
    )}</ul>`;
}

/** Nhãn thay đổi so với kỳ trước. `lowerIsBetter` cho số lỗi. */
export function delta(cur: number, prev: number, lowerIsBetter = false): SafeHtml {
  if (!prev && !cur) return html`<span class="delta flat">—</span>`;
  if (!prev) return html`<span class="delta ${lowerIsBetter ? 'down' : 'up'}">mới</span>`;
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return html`<span class="delta flat">0%</span>`;
  const good = lowerIsBetter ? pct < 0 : pct > 0;
  const text = pct >= 1000 ? `×${num1(cur / prev)}` : `${Math.abs(pct)}%`;
  return html`<span class="delta ${good ? 'up' : 'down'}">${pct > 0 ? '▲' : '▼'} ${text}</span>`;
}
