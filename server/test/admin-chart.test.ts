import { describe, expect, it } from 'vitest';
import { delta, hourChart, sparkline, splitBar } from '../src/admin/chart.ts';
import { worst } from '../src/admin/health.ts';

describe('biểu đồ quản trị', () => {
  it('delta: tăng/giảm, đảo màu cho số lỗi', () => {
    expect(delta(120, 100).value).toContain('▲ 20%');
    expect(delta(120, 100).value).toContain('up');
    expect(delta(80, 100).value).toContain('▼ 20%');
    expect(delta(80, 100, true).value).toContain('up'); // ít lỗi hơn là tốt
    expect(delta(0, 0).value).toContain('flat');
    expect(delta(5, 0).value).toContain('mới');
    expect(delta(3562, 102).value).toContain('▲ ×35');
  });
  it('sparkline / hourChart / splitBar không lỗi với dữ liệu rỗng', () => {
    expect(sparkline([]).value).toBe('');
    expect(sparkline([0, 0, 0]).value).toContain('<svg');
    const h = hourChart(Array(24).fill(0), Array(24).fill(0), 5).value;
    expect(h.match(/<rect /g)?.length).toBe(6); // 0h..5h
    expect(splitBar([]).value).toContain('Chưa có dữ liệu');
    const s = splitBar([
      { label: 'A', v: 3 },
      { label: '<b>', v: 1 },
    ]).value;
    expect(s).toContain('75%');
    expect(s).toContain('&lt;b&gt;');
    expect(splitBar([{ label: 'A', v: 999 }, { label: 'B', v: 1 }]).value).toContain('&lt;1%');
  });
  it('worst: lấy mức nặng nhất, bỏ qua off', () => {
    const c = (level: 'ok' | 'warn' | 'crit' | 'off') => ({ key: '', label: '', level, value: '', hint: '' });
    expect(worst([c('ok'), c('off')])).toBe('ok');
    expect(worst([c('ok'), c('warn')])).toBe('warn');
    expect(worst([c('warn'), c('crit'), c('ok')])).toBe('crit');
  });
});
