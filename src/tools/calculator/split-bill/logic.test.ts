import { describe, expect, it } from 'vitest';
import { allocate, settle, splitBill } from './logic';

const base = { items: [], servicePct: 0, vatPct: 0, step: 1 };

describe('allocate', () => {
  it('tổng đúng bằng số đơn vị, phần dư cho người đứng trước', () => {
    expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocate(10, [1, 2, 2])).toEqual([2, 4, 4]);
    expect(allocate(0, [1, 1])).toEqual([0, 0]);
    expect(allocate(5, [0, 0])).toEqual([0, 0]);
  });
});

describe('chia đều', () => {
  it('1.000.000 đ cho 3 người → 333.334 + 333.333 + 333.333', () => {
    const r = splitBill({ ...base, people: 3, mode: 'equal', amount: 1_000_000 });
    expect(r.shares).toEqual([333_334, 333_333, 333_333]);
    expect(r.shares.reduce((a, b) => a + b, 0)).toBe(1_000_000);
  });
  it('phí phục vụ 5% rồi VAT 8% trên (món + phí)', () => {
    const r = splitBill({ ...base, people: 4, mode: 'equal', amount: 1_000_000, servicePct: 5, vatPct: 8 });
    expect(r.service).toBe(50_000);
    expect(r.vat).toBe(84_000);
    expect(r.total).toBe(1_134_000);
    expect(r.shares).toEqual([283_500, 283_500, 283_500, 283_500]);
  });
  it('làm tròn 1.000 đ: tổng làm tròn, phần mỗi người là bội số 1.000', () => {
    const r = splitBill({ ...base, people: 3, mode: 'equal', amount: 1_000_000, step: 1000 });
    expect(r.roundedTotal).toBe(1_000_000);
    expect(r.shares).toEqual([334_000, 333_000, 333_000]);
    const r2 = splitBill({ ...base, people: 3, mode: 'equal', amount: 1_000_600, step: 1000 });
    expect(r2.roundedTotal).toBe(1_001_000);
    expect(r2.shares.every((x) => x % 1000 === 0)).toBe(true);
    expect(r2.shares.reduce((a, b) => a + b, 0)).toBe(1_001_000);
  });
});

describe('chia theo món', () => {
  it('món riêng + món chung; phí, thuế phân bổ theo tỷ lệ', () => {
    const r = splitBill({
      ...base,
      people: 3,
      mode: 'items',
      amount: 0,
      items: [
        { name: 'Lẩu', amount: 300_000, sharedBy: [] }, // 100k mỗi người
        { name: 'Bia', amount: 120_000, sharedBy: [0, 1] }, // 60k cho A, B
        { name: 'Nước cam', amount: 40_000, sharedBy: [2] },
      ],
      vatPct: 10,
    });
    expect(r.base).toEqual([160_000, 160_000, 140_000]);
    expect(r.subtotal).toBe(460_000);
    expect(r.total).toBe(506_000);
    expect(r.shares).toEqual([176_000, 176_000, 154_000]);
  });
  it('bỏ qua món có số tiền không hợp lệ hoặc người không tồn tại', () => {
    const r = splitBill({
      ...base,
      people: 2,
      mode: 'items',
      amount: 0,
      items: [
        { name: 'x', amount: -5, sharedBy: [] },
        { name: 'y', amount: 100, sharedBy: [5] },
      ],
    });
    expect(r.shares).toEqual([0, 0]);
  });
});

describe('settle — chuyển khoản tối thiểu', () => {
  const total = (t: { amount: number }[]) => t.reduce((s, x) => s + x.amount, 0);
  it('một người trả hết: mọi người chuyển cho người đó', () => {
    // A trả 900k, mỗi người phần 300k
    const t = settle([600_000, -300_000, -300_000]);
    expect(t).toEqual([
      { from: 1, to: 0, amount: 300_000 },
      { from: 2, to: 0, amount: 300_000 },
    ]);
  });
  it('ưu tiên cặp khớp nhau: 2 lần chuyển thay vì 3', () => {
    // A +100, B +50, C −50, D −100
    const t = settle([100, 50, -50, -100]);
    expect(t).toHaveLength(2);
    expect(t).toContainEqual({ from: 3, to: 0, amount: 100 });
    expect(t).toContainEqual({ from: 2, to: 1, amount: 50 });
  });
  it('số lần chuyển ≤ n − 1 và cân bằng số dư', () => {
    const bal = [250_000, -70_000, -90_000, 10_000, -100_000];
    const t = settle(bal);
    expect(t.length).toBeLessThanOrEqual(4);
    const after = [...bal];
    for (const x of t) {
      after[x.from]! += x.amount;
      after[x.to]! -= x.amount;
    }
    expect(after.every((b) => b === 0)).toBe(true);
    expect(total(t)).toBe(260_000);
  });
  it('làm tròn 1.000 đ và bỏ qua lệch nhỏ', () => {
    const t = settle([666_667, -333_333, -333_334], 1000);
    expect(t).toEqual([
      { from: 2, to: 0, amount: 333_000 },
      { from: 1, to: 0, amount: 333_000 },
    ]);
    expect(settle([300, -300], 1000)).toEqual([]);
  });
  it('mọi người đã trả đủ → không cần chuyển', () => expect(settle([0, 0, 0])).toEqual([]));
});
