/** Tách trang chẵn/lẻ, đảo thứ tự, xen kẽ hai file scan mặt trước/mặt sau — hàm thuần (chỉ số từ 0). */

export type OddEvenMode = 'odd' | 'even' | 'evenReverse' | 'reverse' | 'interleave';

/** Danh sách trang (0..n-1) theo chế độ. Trang lẻ = 1, 3, 5… (theo số trang người dùng thấy). */
export function selectPages(count: number, mode: Exclude<OddEvenMode, 'interleave'>): number[] {
  const all = Array.from({ length: Math.max(0, count) }, (_, i) => i);
  switch (mode) {
    case 'odd':
      return all.filter((i) => i % 2 === 0);
    case 'even':
      return all.filter((i) => i % 2 === 1);
    case 'evenReverse':
      return all.filter((i) => i % 2 === 1).reverse();
    case 'reverse':
      return all.reverse();
  }
}

export interface SourcePage {
  /** 0 = file mặt trước, 1 = file mặt sau. */
  src: 0 | 1;
  index: number;
}

/**
 * Xen kẽ: trước-1, sau-1, trước-2, sau-2… `reverseBack`: file mặt sau được scan ngược (lật cả xấp giấy)
 * nên trang cuối của file sau là mặt sau của tờ đầu tiên. Số trang lệch nhau → phần dư nối vào cuối.
 */
export function interleaveOrder(front: number, back: number, reverseBack: boolean): SourcePage[] {
  const out: SourcePage[] = [];
  const n = Math.max(front, back);
  for (let i = 0; i < n; i++) {
    if (i < front) out.push({ src: 0, index: i });
    if (i < back) out.push({ src: 1, index: reverseBack ? back - 1 - i : i });
  }
  return out;
}
