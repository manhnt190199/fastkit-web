import { describe, expect, it } from 'vitest';
import { boundsOf, dxfNum, flattenPath, mmScale, quadSteps, writeDxf, type Pt } from './dxf';
import { dxfTraceParams, outlineSvg, sanitizeOptions } from './logic';
import { traceLayers } from '../image-to-svg/trace';
import { BLACK, WHITE, binarize } from '../image-to-svg/logic';

/** Đọc DXF thành cặp (mã nhóm, giá trị). */
function pairs(text: string): [number, string][] {
  const lines = text.split('\r\n');
  if (lines[lines.length - 1] === '') lines.pop();
  expect(lines.length % 2).toBe(0);
  const out: [number, string][] = [];
  for (let i = 0; i < lines.length; i += 2) out.push([Number(lines[i]!.trim()), lines[i + 1]!]);
  return out;
}

/** Giá trị đứng sau biến header `name` với mã nhóm `code`. */
function header(p: [number, string][], name: string, code: number): string | undefined {
  const i = p.findIndex(([c, v]) => c === 9 && v === name);
  return p.slice(i + 1).find(([c]) => c === code)?.[1];
}

const square: Pt[] = [
  [10, 10],
  [30, 10],
  [30, 20],
  [10, 20],
];

describe('số và đường cong', () => {
  it('định dạng số DXF: tối đa 4 chữ số thập phân, không dạng mũ, không -0', () => {
    expect(dxfNum(1)).toBe('1');
    expect(dxfNum(100)).toBe('100');
    expect(dxfNum(1.23456)).toBe('1.2346');
    expect(dxfNum(-0.00001)).toBe('0');
    expect(dxfNum(1e-7)).toBe('0');
    expect(dxfNum(123456789.5)).toBe('123456789.5');
    expect(dxfNum(NaN)).toBe('0');
  });
  it('số đoạn xấp xỉ cong bậc 2 tăng theo độ cong, có giới hạn', () => {
    expect(quadSteps(0, 0, 5, 0, 10, 0, 0.02)).toBe(1); // thẳng hàng
    const a = quadSteps(0, 0, 5, 5, 10, 0, 0.1);
    const b = quadSteps(0, 0, 5, 50, 10, 0, 0.1);
    expect(b).toBeGreaterThan(a);
    expect(quadSteps(0, 0, 5, 1e9, 10, 0, 0.01)).toBe(64);
  });
  it('làm phẳng đường viền: qua đúng điểm đầu/cuối, sai số trong giới hạn, không lặp điểm đầu', () => {
    const pts = flattenPath(
      [
        { type: 'L', x1: 0, y1: 0, x2: 10, y2: 0 },
        { type: 'Q', x1: 10, y1: 0, x2: 10, y2: 10, x3: 0, y3: 10 },
        { type: 'L', x1: 0, y1: 10, x2: 0, y2: 0 },
      ],
      0.05,
    );
    expect(pts[0]).toEqual([0, 0]);
    expect(pts).toContainEqual([10, 0]);
    expect(pts).toContainEqual([0, 10]);
    expect(pts[pts.length - 1]).toEqual([0, 10]); // điểm cuối (0,0) trùng điểm đầu → bỏ
    // Điểm giữa đường cong (t = 0.5) = (7.5, 7.5) phải nằm sát polyline
    const near = pts.some(([x, y]) => Math.hypot(x - 7.5, y - 7.5) < 0.6);
    expect(near).toBe(true);
    expect(pts.length).toBeGreaterThan(4);
  });
});

describe('ghi DXF', () => {
  it('cấu trúc R12: HEADER (đơn vị mm, khung bao) + ENTITIES + EOF', () => {
    const { text } = writeDxf([square], { by: 'width', mm: 100 });
    const p = pairs(text);
    expect(p[0]).toEqual([0, 'SECTION']);
    expect(p[1]).toEqual([2, 'HEADER']);
    expect(header(p, '$ACADVER', 1)).toBe('AC1009');
    expect(header(p, '$INSUNITS', 70)).toBe('4');
    expect(header(p, '$EXTMIN', 10)).toBe('0');
    expect(header(p, '$EXTMAX', 10)).toBe('100');
    expect(header(p, '$EXTMAX', 20)).toBe('50');
    expect(p.filter(([c, v]) => c === 0 && v === 'SECTION')).toHaveLength(2);
    expect(p.filter(([c, v]) => c === 0 && v === 'ENDSEC')).toHaveLength(2);
    expect(p[p.length - 1]).toEqual([0, 'EOF']);
    expect(text.endsWith('EOF\r\n')).toBe(true);
  });

  it('POLYLINE khép kín, đủ VERTEX, có SEQEND', () => {
    const { text, count } = writeDxf([square, square.map(([x, y]) => [x + 50, y] as Pt)], { by: 'width', mm: 70 });
    expect(count).toBe(2);
    const p = pairs(text);
    const polys = p.flatMap(([c, v], i) => (c === 0 && v === 'POLYLINE' ? [i] : []));
    expect(polys).toHaveLength(2);
    // 70 = 1 (khép kín) và 66 = 1 (có đỉnh theo sau) trong phần đầu của POLYLINE
    const head = p.slice(polys[0]! + 1, polys[0]! + 8);
    expect(head).toContainEqual([70, '1']);
    expect(head).toContainEqual([66, '1']);
    expect(p.filter(([c, v]) => c === 0 && v === 'VERTEX')).toHaveLength(8);
    expect(p.filter(([c, v]) => c === 0 && v === 'SEQEND')).toHaveLength(2);
  });

  it('lật trục Y, gốc ở góc dưới-trái phần hình, đổi đúng sang mm', () => {
    const { text, widthMm, heightMm } = writeDxf([square], { by: 'width', mm: 100 });
    expect(widthMm).toBe(100);
    expect(heightMm).toBe(50);
    const p = pairs(text);
    const verts: [number, number][] = [];
    p.forEach(([c, v], i) => {
      if (c === 0 && v === 'VERTEX') {
        const x = p.slice(i + 1).find(([cc]) => cc === 10)![1];
        const y = p.slice(i + 1).find(([cc]) => cc === 20)![1];
        verts.push([Number(x), Number(y)]);
      }
    });
    // (10,10) là góc TRÊN-trái trong ảnh → (0, 50) trong DXF; (10,20) là góc dưới-trái → (0, 0)
    expect(verts).toEqual([
      [0, 50],
      [100, 50],
      [100, 0],
      [0, 0],
    ]);
  });

  it('đặt theo chiều cao', () => {
    const r = writeDxf([square], { by: 'height', mm: 25 });
    expect(r.heightMm).toBe(25);
    expect(r.widthMm).toBe(50);
    expect(mmScale(boundsOf([square])!, { by: 'height', mm: 25 })).toBe(2.5);
  });

  it('bỏ đường dưới 3 điểm; không có đường nào vẫn ra file hợp lệ', () => {
    const r = writeDxf(
      [
        [
          [0, 0],
          [1, 1],
        ],
      ],
      { by: 'width', mm: 10 },
    );
    expect(r.count).toBe(0);
    const p = pairs(r.text);
    expect(p[p.length - 1]).toEqual([0, 'EOF']);
    expect(p.some(([c, v]) => c === 0 && v === 'POLYLINE')).toBe(false);
  });
});

describe('ảnh → đường viền → DXF', () => {
  it('chữ "O" (vòng có lỗ) → 2 đường viền khép kín; kích thước đúng mm', () => {
    const w = 60;
    const h = 60;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const r = Math.hypot(x - 30, y - 30);
        const v = r < 25 && r > 12 ? 20 : 235;
        data.set([v, v, v, 255], (y * w + x) * 4);
      }
    binarize(data, 128);
    const opts = sanitizeOptions({});
    const traced = traceLayers({ width: w, height: h, data }, [BLACK, WHITE], dxfTraceParams(opts), (k) => k === 0);
    const paths = traced.layers[0]!.paths;
    expect(paths).toHaveLength(2);
    const dxf = writeDxf(
      paths.map((p) => flattenPath(p)),
      { by: 'width', mm: 50 },
    );
    expect(dxf.count).toBe(2);
    expect(dxf.widthMm).toBeCloseTo(50, 6);
    expect(dxf.heightMm).toBeGreaterThan(45);
    expect(dxf.heightMm).toBeLessThan(55);
    expect(outlineSvg(paths, w, h, w, h)).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  });

  it('tuỳ chọn hỏng → mặc định an toàn', () => {
    expect(sanitizeOptions({ threshold: 'x', sizeMm: -5, sizeBy: 'depth', invert: 'yes' })).toEqual({
      threshold: 128,
      invert: false,
      despeckle: 3,
      smoothing: 2,
      sizeBy: 'width',
      sizeMm: 1,
    });
  });
});
