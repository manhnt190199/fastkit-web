/**
 * Vẽ ma trận QR (từ uqr) ra đường path SVG và ra canvas (ảnh PNG kèm chữ).
 * Không dùng innerHTML: SVG được dựng bằng phần tử Preact, canvas vẽ trực tiếp.
 */

/** Gộp các ô đen liên tiếp trên mỗi hàng thành hình chữ nhật → path ngắn gọn. */
export function modulesToPath(data: boolean[][]): string {
  let d = '';
  data.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x++;
        continue;
      }
      let len = 1;
      while (x + len < row.length && row[x + len]) len++;
      d += `M${x} ${y}h${len}v1h-${len}z`;
      x += len;
    }
  });
  return d;
}

export interface CardText {
  bank: string;
  account: string;
  holder?: string;
  amount?: string;
  message?: string;
}

/** Cắt chuỗi cho vừa chiều rộng (thêm "…"). */
function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) s = s.slice(0, -1);
  return `${s}…`;
}

const FONT = 'Nunito, ui-sans-serif, system-ui, sans-serif';

/** Vẽ ảnh QR + thông tin chuyển khoản lên canvas mới (nền trắng để in và quét dễ). */
export async function renderCard(data: boolean[][], text: CardText): Promise<HTMLCanvasElement> {
  const W = 720;
  const pad = 48;
  const qrPx = W - pad * 2;
  const scale = qrPx / data.length;
  const lines: { t: string; font: string }[] = [
    { t: text.bank, font: `600 30px ${FONT}` },
    { t: text.account, font: `800 40px ${FONT}` },
  ];
  if (text.holder) lines.push({ t: text.holder, font: `600 30px ${FONT}` });
  if (text.amount) lines.push({ t: text.amount, font: `600 30px ${FONT}` });
  if (text.message) lines.push({ t: text.message, font: `400 26px ${FONT}` });
  const lineH = 50;
  const H = pad + qrPx + 24 + lines.length * lineH + pad;

  // Chờ font tự host sẵn sàng (nếu trình duyệt hỗ trợ), tránh chữ tiếng Việt bị vẽ bằng font dự phòng.
  try {
    await Promise.all(lines.map((l) => document.fonts?.load(l.font, l.t)));
  } catch {
    /* dùng font dự phòng */
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Object.assign(new Error('canvas'), { code: 'unsupported' });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000000';
  data.forEach((row, y) =>
    row.forEach((on, x) => {
      // Làm tròn biên để không có khe trắng mảnh giữa các ô.
      if (on) {
        const x0 = Math.round(pad + x * scale);
        const y0 = Math.round(pad + y * scale);
        ctx.fillRect(x0, y0, Math.round(pad + (x + 1) * scale) - x0, Math.round(pad + (y + 1) * scale) - y0);
      }
    }),
  );
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#231710';
  lines.forEach((l, i) => {
    ctx.font = l.font;
    ctx.fillText(fit(ctx, l.t, W - pad * 2), W / 2, pad + qrPx + 24 + lineH * i + lineH / 2);
  });
  return canvas;
}
