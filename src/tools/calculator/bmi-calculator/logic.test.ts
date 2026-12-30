import { describe, expect, it } from 'vitest';
import { bmi, classify, evaluate, healthyRange } from './logic';

describe('BMI', () => {
  it('công thức', () => {
    expect(bmi(65, 170)).toBeCloseTo(22.491, 3);
    expect(bmi(64, 160)).toBeCloseTo(25, 10);
  });
  it('ngưỡng châu Á', () => {
    expect(classify(17.3, 'asia').id).toBe('under');
    expect(classify(18.5, 'asia').id).toBe('normal');
    expect(classify(22.94, 'asia').id).toBe('normal');
    expect(classify(22.96, 'asia').id).toBe('over'); // làm tròn 23,0
    expect(classify(24.9, 'asia').id).toBe('over');
    expect(classify(25, 'asia').id).toBe('obese1');
    expect(classify(31, 'asia').id).toBe('obese2');
  });
  it('ngưỡng WHO', () => {
    expect(classify(15.9, 'who').id).toBe('thin3');
    expect(classify(16.5, 'who').id).toBe('thin2');
    expect(classify(18.4, 'who').id).toBe('thin1');
    expect(classify(24.9, 'who').id).toBe('normal');
    expect(classify(25, 'who').id).toBe('over');
    expect(classify(34.9, 'who').id).toBe('obese1');
    expect(classify(39.9, 'who').id).toBe('obese2');
    expect(classify(45, 'who').id).toBe('obese3');
  });
  it('khoảng cân nặng bình thường', () => {
    expect(healthyRange(170, 'asia')).toEqual([53.5, 66.2]);
    expect(healthyRange(170, 'who')).toEqual([53.5, 72]);
  });
  it('đánh giá đầy đủ', () => {
    expect(evaluate(72, 170, 'asia')).toMatchObject({ ok: true, bmi: 24.9, band: { id: 'over' }, delta: 5.8 });
    expect(evaluate(72, 170, 'who')).toMatchObject({ ok: true, band: { id: 'normal' }, delta: 0 });
    expect(evaluate(50, 170, 'asia')).toMatchObject({ ok: true, bmi: 17.3, delta: -3.5 });
    expect(evaluate(60, 30, 'asia')).toEqual({ ok: false, errors: ['height'] });
    expect(evaluate(0, 170, 'asia')).toEqual({ ok: false, errors: ['weight'] });
  });
});
