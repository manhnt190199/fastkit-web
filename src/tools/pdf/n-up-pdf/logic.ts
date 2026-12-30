/** In nhiều trang trên một tờ (N-up) — tính lưới và vị trí (hàm thuần, đơn vị point). */
import type { NupOpts } from '@/lib/pdf-kit/tasks';

export const PER_SHEET: NupOpts['perSheet'][] = [2, 4, 6, 8, 9];

/** Số cột × số hàng theo số trang mỗi tờ và hướng tờ giấy. */
export function nupGrid(n: NupOpts['perSheet'], landscape: boolean): { cols: number; rows: number } {
  switch (n) {
    case 2:
      return landscape ? { cols: 2, rows: 1 } : { cols: 1, rows: 2 };
    case 4:
      return { cols: 2, rows: 2 };
    case 6:
      return landscape ? { cols: 3, rows: 2 } : { cols: 2, rows: 3 };
    case 8:
      return landscape ? { cols: 4, rows: 2 } : { cols: 2, rows: 4 };
    case 9:
      return { cols: 3, rows: 3 };
  }
}

export interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Các ô trên tờ theo thứ tự đọc: `row` = trái→phải rồi xuống dòng (chữ Z), `column` = trên→dưới rồi sang cột (chữ N).
 * Toạ độ PDF (gốc dưới-trái), ô đầu tiên ở góc trên-trái.
 */
export function nupCells(
  sheetW: number,
  sheetH: number,
  cols: number,
  rows: number,
  margin: number,
  gap: number,
  order: NupOpts['order'],
): Cell[] {
  const w = Math.max(1, (sheetW - 2 * margin - (cols - 1) * gap) / cols);
  const h = Math.max(1, (sheetH - 2 * margin - (rows - 1) * gap) / rows);
  const cells: Cell[] = [];
  const at = (c: number, r: number): Cell => ({ x: margin + c * (w + gap), y: sheetH - margin - (r + 1) * h - r * gap, w, h });
  if (order === 'row') {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push(at(c, r));
  } else {
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) cells.push(at(c, r));
  }
  return cells;
}

/** Thu/phóng một trang w×h vừa ô, căn giữa. */
export function fitInCell(cell: Cell, w: number, h: number): { x: number; y: number; scale: number } {
  const scale = Math.min(cell.w / w, cell.h / h);
  return { x: cell.x + (cell.w - w * scale) / 2, y: cell.y + (cell.h - h * scale) / 2, scale };
}

/** Hướng tờ giấy tự động: chọn hướng cho trang mẫu được phóng to nhất. */
export function autoLandscape(n: NupOpts['perSheet'], paperW: number, paperH: number, pageW: number, pageH: number): boolean {
  const scaleFor = (landscape: boolean) => {
    const sw = landscape ? Math.max(paperW, paperH) : Math.min(paperW, paperH);
    const sh = landscape ? Math.min(paperW, paperH) : Math.max(paperW, paperH);
    const { cols, rows } = nupGrid(n, landscape);
    return Math.min(sw / cols / pageW, sh / rows / pageH);
  };
  return scaleFor(true) > scaleFor(false) + 1e-9;
}

export const sheetCount = (pages: number, perSheet: number) => Math.ceil(pages / perSheet);
