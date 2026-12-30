import { describe, expect, it } from 'vitest';
import { looksLikeMorse, morseToText, schedule, textToMorse, unitSeconds } from './logic';

describe('morse-code', () => {
  it('chữ → Morse', () => {
    expect(textToMorse('SOS').morse).toBe('... --- ...');
    expect(textToMorse('hello world').morse).toBe('.... . .-.. .-.. --- / .-- --- .-. .-.. -..');
    expect(textToMorse('a1?').morse).toBe('.- .---- ..--..');
  });
  it('tiếng Việt: bỏ dấu và báo lại', () => {
    const r = textToMorse('Việt Nam');
    expect(r.hadAccents).toBe(true);
    expect(r.morse).toBe(textToMorse('Viet Nam').morse);
    expect(textToMorse('đi').morse).toBe('-.. ..');
    expect(textToMorse('Nam').hadAccents).toBe(false);
  });
  it('báo ký tự không có trong bảng', () => {
    expect(textToMorse('a#b').unknown).toEqual(['#']);
  });
  it('Morse → chữ, khứ hồi', () => {
    expect(morseToText('... --- ...').text).toBe('SOS');
    expect(morseToText('.... .. / -... .- -.--').text).toBe('HI BAY');
    expect(morseToText('•••  −−−').text).toBe('SO');
    const s = 'THE QUICK BROWN FOX 1234567890 .,?!';
    expect(morseToText(textToMorse(s).morse).text).toBe(s.replace('.,?!', '.,?!'));
    expect(morseToText('...... .-').unknown).toEqual(['......']);
  });
  it('nhận biết Morse', () => {
    expect(looksLikeMorse('... --- ...')).toBe(true);
    expect(looksLikeMorse('SOS')).toBe(false);
    expect(looksLikeMorse('/ /')).toBe(false);
  });
  it('lịch phát âm thanh theo đơn vị chuẩn', () => {
    // E = 1, khoảng cách chữ 3, T = 3 → tổng 7
    expect(schedule('. -')).toEqual({ tones: [{ start: 0, length: 1 }, { start: 4, length: 3 }], total: 7 });
    // từ cách nhau 7 đơn vị
    expect(schedule('. / .').tones[1]!.start).toBe(8);
    expect(unitSeconds(20)).toBeCloseTo(0.06);
  });
});
