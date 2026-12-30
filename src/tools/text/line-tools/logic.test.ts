import { describe, expect, it } from 'vitest';
import { addAffix, joinLines, splitToLines, unescapeSep, type AffixOptions, type JoinOptions } from './logic';

const affix: AffixOptions = { prefix: '', suffix: '', skipEmpty: true, number: false, numberFormat: '{n}. ', start: 1, pad: false };
const join: JoinOptions = { separator: ', ', quote: 'none', escapeQuotes: true, trim: true, skipEmpty: true, open: '', close: '' };

describe('line-tools', () => {
  it('tiền tố, hậu tố, bỏ qua dòng trống', () => {
    expect(addAffix('a\n\nb', { ...affix, prefix: '- ', suffix: ';' })).toBe('- a;\n\n- b;');
    expect(addAffix('a\n\nb', { ...affix, prefix: '>', skipEmpty: false })).toBe('>a\n>\n>b');
  });
  it('đánh số có định dạng, số bắt đầu, thêm số 0', () => {
    const t = Array.from({ length: 10 }, (_, i) => `x${i}`).join('\n');
    const r = addAffix(t, { ...affix, number: true, pad: true }).split('\n');
    expect(r[0]).toBe('01. x0');
    expect(r[9]).toBe('10. x9');
    expect(addAffix('a\nb', { ...affix, number: true, numberFormat: '[{n}] ', start: 5 })).toBe('[5] a\n[6] b');
    expect(addAffix('a', { ...affix, number: true, numberFormat: ') ' })).toBe('1) a');
  });
  it('nối dòng kiểu SQL IN, escape nháy', () => {
    expect(joinLines(" An \nO'Brien\n\nBình", { ...join, quote: 'single', open: '(', close: ')' })).toBe(
      "('An', 'O''Brien', 'Bình')",
    );
    expect(joinLines('a\nb', { ...join, separator: '\\t' })).toBe('a\tb');
    expect(joinLines('a"b', { ...join, quote: 'double', escapeQuotes: false })).toBe('"a"b"');
  });
  it('tách thành dòng', () => {
    expect(splitToLines('a, b,,c ', { separator: ',', trim: true, skipEmpty: true })).toBe('a\nb\nc');
    expect(splitToLines('a\tb', { separator: '\\t', trim: false, skipEmpty: false })).toBe('a\nb');
    expect(unescapeSep('\\\\n')).toBe('\\n');
  });
});
