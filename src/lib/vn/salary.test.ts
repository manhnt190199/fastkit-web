import { describe, expect, it } from 'vitest';
import { grossToNet, netToGross, progressiveTax, type SalaryInput } from './salary';
import { SALARY_PARAM_SETS, paramsForDate } from '@/config/salary-vn';

const P2024 = SALARY_PARAM_SETS.find((p) => p.id === '2024-07')!;
const P2026A = SALARY_PARAM_SETS.find((p) => p.id === '2026-01')!;
const P2026B = SALARY_PARAM_SETS.find((p) => p.id === '2026-07')!;
const base: SalaryInput = { dependents: 0, region: 1, insuranceSalary: null };
const round = (x: number) => Math.round(x);

describe('chọn bộ tham số theo ngày', () => {
  it('đúng mốc hiệu lực', () => {
    expect(paramsForDate('2025-06-15').id).toBe('2024-07');
    expect(paramsForDate('2025-12-31').id).toBe('2024-07');
    expect(paramsForDate('2026-01-01').id).toBe('2026-01');
    expect(paramsForDate('2026-06-30').id).toBe('2026-01');
    expect(paramsForDate('2026-07-01').id).toBe('2026-07');
    expect(paramsForDate('2026-12-04').id).toBe('2026-07');
    expect(paramsForDate('2020-01-01').id).toBe('2024-07');
  });
  it('mỗi bộ có nguồn và biểu thuế tăng dần', () => {
    for (const p of SALARY_PARAM_SETS) {
      expect(p.sources.length).toBeGreaterThan(0);
      expect(p.brackets.at(-1)!.upTo).toBeNull();
      for (let i = 1; i < p.brackets.length - 1; i++) expect(p.brackets[i]!.upTo!).toBeGreaterThan(p.brackets[i - 1]!.upTo!);
    }
  });
});

describe('Gross → Net (tính tay)', () => {
  it('30.000.000, 0 NPT, vùng I, bộ từ 01/07/2026', () => {
    const r = grossToNet(30_000_000, base, P2026B);
    expect(round(r.si)).toBe(2_400_000);
    expect(round(r.hi)).toBe(450_000);
    expect(round(r.ui)).toBe(300_000);
    expect(round(r.preTax)).toBe(26_850_000);
    expect(round(r.taxable)).toBe(11_350_000);
    expect(round(r.tax)).toBe(635_000); // 10tr × 5% + 1,35tr × 10%
    expect(round(r.net)).toBe(26_215_000);
    expect(round(r.employer.total)).toBe(6_450_000); // 21,5%
    expect(round(r.employer.cost)).toBe(36_450_000);
  });
  it('cùng mức lương với bộ 01/01/2026 cho kết quả như nhau (chưa chạm trần)', () =>
    expect(round(grossToNet(30_000_000, base, P2026A).net)).toBe(26_215_000));
  it('30.000.000 với bộ 2024–2025 (biểu 7 bậc, giảm trừ 11tr)', () => {
    const r = grossToNet(30_000_000, base, P2024);
    expect(round(r.taxable)).toBe(15_850_000);
    expect(round(r.tax)).toBe(1_627_500); // 250k + 500k + 5,85tr × 15%
    expect(round(r.net)).toBe(25_222_500);
  });
  it('100.000.000 chạm trần BHXH/BHYT (bộ 07/2026)', () => {
    const r = grossToNet(100_000_000, base, P2026B);
    expect(r.siBase).toBe(50_600_000);
    expect(round(r.si)).toBe(4_048_000);
    expect(round(r.hi)).toBe(759_000);
    expect(round(r.ui)).toBe(1_000_000);
    expect(round(r.tax)).toBe(14_107_900);
    expect(round(r.net)).toBe(80_085_100);
  });
  it('trần BHTN theo vùng (vùng IV: 20 × 3.700.000)', () => {
    const r = grossToNet(120_000_000, { ...base, region: 4 }, P2026B);
    expect(r.uiBase).toBe(74_000_000);
    expect(round(r.ui)).toBe(740_000);
  });
  it('người phụ thuộc và lương đóng BH khác lương thực tế', () => {
    const r = grossToNet(25_000_000, { dependents: 2, region: 2, insuranceSalary: 10_000_000 }, P2026B);
    expect(round(r.insuranceTotal)).toBe(1_050_000);
    expect(r.deductionTotal).toBe(15_500_000 + 2 * 6_200_000);
    expect(round(r.taxable)).toBe(0);
    expect(round(r.net)).toBe(23_950_000);
  });
  it('lương thấp không phải nộp thuế', () => expect(grossToNet(15_000_000, base, P2026B).tax).toBe(0));
  it('thuế từng bậc cộng lại bằng tổng thuế', () => {
    const { tax, lines } = progressiveTax(150_000_000, P2026B);
    expect(lines.reduce((s, l) => s + l.tax, 0)).toBeCloseTo(tax, 6);
    expect(tax).toBe(500_000 + 2_000_000 + 6_000_000 + 12_000_000 + 17_500_000);
  });
});

describe('Net → Gross', () => {
  it('26.215.000 → 30.000.000', () => expect(round(netToGross(26_215_000, base, P2026B)!.gross)).toBe(30_000_000));
  it('vòng tròn Gross → Net (làm tròn đồng) → Gross, sai số ≤ 1 đồng', () => {
    let seed = 7;
    const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const sets = [P2024, P2026A, P2026B];
    for (let i = 0; i < 400; i++) {
      const gross = Math.round(3_000_000 + rand() * 297_000_000);
      const input: SalaryInput = {
        dependents: Math.floor(rand() * 4),
        region: (1 + Math.floor(rand() * 4)) as 1 | 2 | 3 | 4,
        insuranceSalary: rand() < 0.3 ? Math.round(5_000_000 + rand() * 20_000_000) : null,
      };
      const p = sets[i % 3]!;
      const net = Math.round(grossToNet(gross, input, p).net);
      const back = netToGross(net, input, p)!;
      expect(Math.abs(Math.round(back.gross) - gross)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.net - net)).toBeLessThan(0.001);
    }
  });
  it('Net = 0 → Gross = 0', () => expect(round(netToGross(0, base, P2026B)!.gross)).toBe(0));
  it('đầu vào không hợp lệ', () => expect(netToGross(-1, base, P2026B)).toBeNull());
});
