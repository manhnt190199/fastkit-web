import { describe, expect, it } from 'vitest';
import { encode } from 'uqr';
import { modulesToPath } from '@/tools/vietnam/vietqr/render';
import {
  buildMailto,
  buildSms,
  buildTel,
  buildVCard,
  buildWifi,
  cleanPhone,
  contrastRatio,
  escapeVCard,
  escapeWifi,
  isEmail,
  isInverted,
  normalizeUrl,
  qrSvg,
  utf8Length,
} from './logic';

describe('URL', () => {
  it('tự thêm https:// khi thiếu giao thức', () => {
    expect(normalizeUrl('example.com/abc')).toEqual({ value: 'https://example.com/abc', added: true });
    expect(normalizeUrl('  https://example.com  ')).toEqual({ value: 'https://example.com', added: false });
    expect(normalizeUrl('http://example.com')).toEqual({ value: 'http://example.com', added: false });
    expect(normalizeUrl('localhost:3000/x').value).toBe('https://localhost:3000/x');
    expect(normalizeUrl('mailto:a@example.com').added).toBe(false);
    expect(normalizeUrl('').value).toBe('');
  });
});

describe('Wi-Fi', () => {
  it('escape \\ ; , : "', () => {
    expect(escapeWifi('a;b,c:d"e\\f')).toBe('a\\;b\\,c\\:d\\"e\\\\f');
  });
  it('WPA, ẩn mạng', () => {
    expect(buildWifi({ ssid: 'Nhà Tôi', password: 'p;ss', auth: 'WPA', hidden: true })).toBe(
      'WIFI:T:WPA;S:Nhà Tôi;P:p\\;ss;H:true;;',
    );
  });
  it('không mật khẩu thì bỏ P', () => {
    expect(buildWifi({ ssid: 'Cafe', password: 'x', auth: 'nopass', hidden: false })).toBe('WIFI:T:nopass;S:Cafe;;');
  });
  it('WEP', () => {
    expect(buildWifi({ ssid: 'A', password: '12345', auth: 'WEP', hidden: false })).toBe('WIFI:T:WEP;S:A;P:12345;;');
  });
});

describe('vCard 3.0', () => {
  const base = {
    lastName: 'Nguyễn',
    firstName: 'Văn An',
    org: 'Công ty A, B',
    title: '',
    mobile: '0912 345 678',
    workPhone: '',
    email: 'an@example.com',
    website: 'example.com',
    address: '12 Lê Lợi; Q.1\nTP.HCM',
    note: '',
  };
  it('escape và CRLF', () => {
    expect(escapeVCard('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
    const v = buildVCard(base);
    expect(v.split('\r\n')).toEqual([
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Nguyễn;Văn An;;;',
      'FN:Nguyễn Văn An',
      'ORG:Công ty A\\, B',
      'TEL;TYPE=CELL:0912345678',
      'EMAIL;TYPE=INTERNET:an@example.com',
      'URL:https://example.com',
      'ADR;TYPE=WORK:;;12 Lê Lợi\\; Q.1\\nTP.HCM;;;;',
      'END:VCARD',
    ]);
    expect(v).not.toMatch(/[^\r]\n/);
  });
  it('thứ tự tên kiểu phương Tây', () => {
    expect(buildVCard({ ...base, lastName: 'Smith', firstName: 'John' }, false)).toContain('FN:John Smith');
  });
});

describe('email / SMS / điện thoại', () => {
  it('mailto mã hoá tiêu đề và nội dung', () => {
    expect(buildMailto('a@example.com', 'Báo giá & hợp đồng', 'Dòng 1\nDòng 2')).toBe(
      'mailto:a@example.com?subject=B%C3%A1o%20gi%C3%A1%20%26%20h%E1%BB%A3p%20%C4%91%E1%BB%93ng&body=D%C3%B2ng%201%0D%0AD%C3%B2ng%202',
    );
    expect(buildMailto('a@example.com', '', '')).toBe('mailto:a@example.com');
  });
  it('email hợp lệ', () => {
    expect(isEmail('a.b@example.com')).toBe(true);
    expect(isEmail('a@b')).toBe(false);
    expect(isEmail('a b@example.com')).toBe(false);
  });
  it('số điện thoại', () => {
    expect(cleanPhone(' +84 (912) 345-678 ')).toBe('+84912345678');
    expect(cleanPhone('09+12')).toBe('0912');
    expect(buildTel('0912.345.678')).toBe('tel:0912345678');
    expect(buildSms('0912 345 678', 'Xin chào')).toBe('SMSTO:0912345678:Xin chào');
  });
});

describe('màu, SVG', () => {
  it('tương phản', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#888888')).toBeLessThan(1.5);
    expect(isInverted('#ffffff', '#000000')).toBe(true);
    expect(isInverted('#1e3a8a', '#ffffff')).toBe(false);
  });
  it('utf8Length', () => {
    expect(utf8Length('abc')).toBe(3);
    expect(utf8Length('ệ')).toBe(3);
  });
  it('SVG từ ma trận uqr, màu lạ bị thay bằng mặc định', () => {
    const qr = encode('https://example.com', { ecc: 'M', border: 4 });
    const svg = qrSvg(modulesToPath(qr.data), qr.size, 256, '#112233', 'red"/><script>');
    expect(svg).toContain('fill="#112233"');
    expect(svg).toContain('fill="#ffffff"');
    expect(svg).not.toContain('script');
    expect(svg).toContain(`viewBox="0 0 ${qr.size} ${qr.size}"`);
  });
});
