import { describe, expect, it } from 'vitest';
import {
  HEXAGRAMS,
  XIANTIAN,
  analyzeDigits,
  divine,
  elementMatch,
  findPatterns,
  hexagramByLines,
  hexagramOf,
  nutOf,
  parseHexagramName,
  parsePhone,
  parsePlate,
  phoneCarrier,
  yinYang,
} from './numbers';
import { PLATE_PROVINCES } from './plate-codes';

const bits = (n: number) => HEXAGRAMS[n - 1]!.lines.join('');

describe('64 quẻ Văn Vương', () => {
  it('đủ 64 quẻ, 64 cặp thượng/hạ khác nhau phủ hết 8×8', () => {
    expect(HEXAGRAMS).toHaveLength(64);
    const pairs = new Set(HEXAGRAMS.map((h) => `${h.upper}/${h.lower}`));
    expect(pairs.size).toBe(64);
    for (let u = 1; u <= 8; u++) for (let l = 1; l <= 8; l++) expect(hexagramOf(u, l).upper).toBe(u);
  });

  it('bát quái Tiên thiên: hào từ dưới lên', () => {
    expect(XIANTIAN.map((t) => `${t.no}${t.name}${t.lines.join('')}`)).toEqual([
      '1Càn111',
      '2Đoài110',
      '3Ly101',
      '4Chấn100',
      '5Tốn011',
      '6Khảm010',
      '7Cấn001',
      '8Khôn000',
    ]);
  });

  it('đọc tên quẻ', () => {
    expect(parseHexagramName('Thuần Càn')).toEqual({ upper: 1, lower: 1, short: 'Càn' });
    expect(parseHexagramName('Lôi Hỏa Phong')).toEqual({ upper: 4, lower: 3, short: 'Phong' });
    expect(parseHexagramName('Phong Trạch Trung Phu')).toEqual({ upper: 5, lower: 2, short: 'Trung Phu' });
    expect(() => parseHexagramName('Thiên Thiên Gì')).toThrow();
  });

  it('nhị phân hào (dưới → trên) của vài quẻ đã biết', () => {
    expect(bits(1)).toBe('111111');
    expect(bits(2)).toBe('000000');
    expect(bits(11)).toBe('111000'); // Địa Thiên Thái: hạ Càn, thượng Khôn
    expect(bits(12)).toBe('000111');
    expect(bits(29)).toBe('010010');
    expect(bits(30)).toBe('101101');
    expect(bits(63)).toBe('101010'); // Ký Tế: hạ Ly, thượng Khảm
    expect(bits(64)).toBe('010101');
    expect(bits(3)).toBe('100010'); // Truân: hạ Chấn, thượng Khảm
    expect(bits(4)).toBe('010001'); // Mông: hạ Khảm, thượng Cấn
  });

  it('cấu trúc Văn Vương: quẻ chẵn là quẻ lẻ trước nó lộn ngược; nếu đối xứng thì đổi hết hào', () => {
    // Đây là tính chất đã biết của thứ tự Văn Vương, độc lập với bảng tên → kiểm chéo việc suy thượng/hạ từ tên.
    for (let k = 0; k < 64; k += 2) {
      const a = HEXAGRAMS[k]!.lines;
      const b = HEXAGRAMS[k + 1]!.lines;
      const rev = [...a].reverse();
      const expected = rev.join('') === a.join('') ? a.map((x) => 1 - x) : rev;
      expect(b, `${k + 1}–${k + 2}`).toEqual(expected);
    }
  });

  it('mỗi quẻ có nhãn và ý nghĩa', () => {
    for (const h of HEXAGRAMS) {
      expect(['cat', 'binh', 'hung']).toContain(h.verdict);
      expect(h.meaning.length).toBeGreaterThan(20);
    }
  });

  it('quẻ 1 động hào 1 → quẻ 44 Thiên Phong Cấu', () => {
    const l = [...HEXAGRAMS[0]!.lines];
    l[0] = 0;
    expect(hexagramByLines(l).number).toBe(44);
    expect(hexagramByLines(l).name).toBe('Thiên Phong Cấu');
  });
});

describe('lập quẻ Mai Hoa từ dãy số', () => {
  it('12345 (5 số: 2 đầu / 3 sau)', () => {
    // Thượng 1+2 = 3 Ly; hạ 3+4+5 = 12 mod 8 = 4 Chấn → Hỏa Lôi Phệ Hạp (21).
    // Hào động 15 mod 6 = 3 → hào trên của Chấn (100 → 101 Ly) → Thuần Ly (30).
    const d = divine('12345');
    expect([d.firstHalf, d.secondHalf]).toEqual(['12', '345']);
    expect(d.main.number).toBe(21);
    expect(d.main.name).toBe('Hỏa Lôi Phệ Hạp');
    expect(d.movingLine).toBe(3);
    expect(d.changed.number).toBe(30);
  });
  it('0912345678 (10 số: 5 / 5)', () => {
    // Thượng 0+9+1+2+3 = 15 mod 8 = 7 Cấn; hạ 4+5+6+7+8 = 30 mod 8 = 6 Khảm → Sơn Thủy Mông (4).
    // Động 45 mod 6 = 3 → Khảm 010 → 011 Tốn → Sơn Phong Cổ (18).
    const d = divine('0912345678');
    expect(d.upper.name).toBe('Cấn');
    expect(d.lower.name).toBe('Khảm');
    expect(d.main.number).toBe(4);
    expect(d.changed.number).toBe(18);
  });
  it('dư 0 → Khôn (8) và hào 6', () => {
    // 8888: thượng 8+8 = 16 mod 8 = 0 → Khôn; hạ cũng Khôn → Thuần Khôn (2). Tổng 32 mod 6 = 2 → hào 2,
    // thuộc quẻ hạ: Khôn 000 → 010 Khảm; thượng vẫn Khôn → Địa Thủy Sư (7).
    const d = divine('8888');
    expect(d.main.number).toBe(2);
    expect(d.movingLine).toBe(2);
    expect(d.changed.number).toBe(7);
    // 6 số có tổng chia hết cho 6 → hào 6 (trên cùng của quẻ thượng). 111111: thượng 3 Ly, hạ 3 Ly, Thuần Ly;
    // tổng 6 → hào 6: Ly 101 → 100 Chấn → Lôi Hỏa Phong (55).
    const e = divine('111111');
    expect(e.movingLine).toBe(6);
    expect(e.changed.number).toBe(55);
  });
});

describe('nút, âm dương, ngũ hành', () => {
  it('tổng nút', () => {
    expect(nutOf('3012345')).toEqual({ sum: 18, nut: 8 });
    expect(nutOf('12345')).toEqual({ sum: 15, nut: 5 });
    expect(nutOf('55')).toEqual({ sum: 10, nut: 10 });
  });
  it('âm dương', () => {
    expect(yinYang('0912345678')).toEqual({ odd: 5, even: 5, balance: 'balanced' });
    expect(yinYang('0988686886')).toEqual({ odd: 1, even: 9, balance: 'moreYin' });
    expect(yinYang('13579')).toEqual({ odd: 5, even: 0, balance: 'moreYang' });
    expect(yinYang('1357')).toEqual({ odd: 4, even: 0, balance: 'moreYang' });
    expect(yinYang('135')).toMatchObject({ balance: 'moreYang' });
    expect(yinYang('1234567').balance).toBe('balanced');
  });
  it('hành của nút so với mệnh', () => {
    expect(elementMatch(7, 'tho').fit).toBe('tot'); // 7 Hỏa sinh Thổ
    expect(elementMatch(5, 'tho').fit).toBe('kha'); // 5 Thổ, cùng hành
    expect(elementMatch(10, 'tho').element).toBe('tho'); // 10 nút → số 0 → Thổ
    expect(elementMatch(8, 'kim').fit).toBe('binh'); // 8 Mộc, Kim khắc Mộc
    expect(elementMatch(4, 'tho').fit).toBe('binh'); // 4 Kim, Thổ sinh Kim (sinh xuất)
    expect(elementMatch(3, 'tho').fit).toBe('kem'); // 3 Mộc khắc Thổ
  });
});

describe('mẫu số đẹp', () => {
  const keys = (s: string) => findPatterns(s).map((p) => p.key);
  it.each([
    ['30A88888', ['nguQuy']],
    ['3088888', ['nguQuy']],
    ['0901238888', ['tuQuy']],
    ['0901234666', ['tamHoa']],
    ['0901234567', ['sanhTien']],
    ['12345', ['sanhTien']],
    ['0988686886', ['ganh', 'locPhat']],
    ['0901236886', ['ganh', 'locPhat']],
    ['0901234696', ['ganh']],
    ['0901236868', ['lap', 'locPhat']],
    ['0901235566', ['kep']],
    ['0901234539', ['thanTai']],
    ['0901234579', ['thanTai']],
    ['0901234538', ['ongDia']],
    ['0901234578', ['ongDia']], // …4578: chỉ 7→8 tăng liên tiếp (2 số) → chưa đủ sảnh
    ['0905027140', []],
  ])('%s → %j', (s, expected) => {
    expect(keys(s)).toEqual(expected);
  });
  it('sảnh dài nhất tối đa 5 số', () => {
    expect(findPatterns('0123456789').find((p) => p.key === 'sanhTien')?.digits).toBe('56789');
    expect(findPatterns('0907770789').find((p) => p.key === 'sanhTien')?.digits).toBe('789');
  });
});

describe('biển số xe', () => {
  it.each([
    ['30A-123.45', '30', 'A', '12345', '30A-123.45'],
    ['29-B1 678.90', '29', 'B1', '67890', '29B1-678.90'],
    ['30k1 12345', '30', 'K1', '12345', '30K1-123.45'],
    ['51G12345', '51', 'G', '12345', '51G-123.45'],
    ['51G1 2345', '51', 'G1', '2345', '51G1-2345'],
    ['29B167890', '29', 'B1', '67890', '29B1-678.90'],
    ['30LD 1234', '30', 'LD', '1234', '30LD-1234'],
    ['  43a 1234 ', '43', 'A', '1234', '43A-1234'],
  ])('%s', (raw, province, seri, number, display) => {
    const r = parsePlate(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.plate).toMatchObject({ province, seri, number, display });
  });
  it('51G12345 viết liền có cách đọc khác', () => {
    const r = parsePlate('51G12345');
    expect(r.ok && r.plate.alternative).toBe('51G1-2345');
  });
  it('mã tỉnh và tỉnh sau sáp nhập', () => {
    const a = parsePlate('30A-123.45');
    expect(a.ok && a.plate.provinceInfo).toEqual({ name: 'Hà Nội' });
    const b = parsePlate('61A-123.45');
    expect(b.ok && b.plate.provinceInfo).toEqual({ name: 'Bình Dương', now: 'TP Hồ Chí Minh' });
    const c = parsePlate('13A-123.45');
    expect(c.ok && c.plate.provinceInfo).toBeNull();
  });
  it('bảng mã tỉnh có đủ các mã đã liệt kê', () => {
    expect(Object.keys(PLATE_PROVINCES)).toHaveLength(80); // 89 mã 11–99 trừ 9 mã không dùng bên dưới;
    for (const k of ['13', '39', '42', '44', '45', '46', '87', '91', '96'])
      expect(PLATE_PROVINCES[k]).toBeUndefined();
  });
  it('30A-123.45: toàn biển 3+0+1+2+3+4+5 = 18 → 8 nút; chỉ dãy số 15 → 5 nút', () => {
    const r = parsePlate('30A-123.45');
    if (!r.ok) throw new Error(r.error);
    expect(r.plate.allDigits).toBe('3012345');
    expect(analyzeDigits(r.plate.allDigits).nut.nut).toBe(8);
    expect(analyzeDigits(r.plate.number).nut.nut).toBe(5);
    // Hành nút 8 = Mộc; chủ 1984 Hải Trung Kim → Kim khắc Mộc → bình.
    expect(analyzeDigits(r.plate.allDigits, 'kim').element?.fit).toBe('binh');
    expect(divine(r.plate.number).main.name).toBe('Hỏa Lôi Phệ Hạp');
  });
  it.each([[''], ['ABC123'], ['30-12345'], ['30A-12'], ['30A-1234567'], ['30ABC-12345'], ['30Ă-12345']])(
    'báo lỗi: %j',
    (raw) => {
      const r = parsePlate(raw);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(10);
    },
  );
});

describe('số điện thoại', () => {
  it.each([
    ['0912 345 678', '0912345678', 'Vinaphone'],
    ['+84 98 868 6886', '0988686886', 'Viettel'],
    ['84912345678', '0912345678', 'Vinaphone'],
    ['090-123-4567', '0901234567', 'MobiFone'],
    ['(033) 456.7890', '0334567890', 'Viettel'],
    ['0921234567', '0921234567', 'Vietnamobile'],
    ['0991234567', '0991234567', 'Gmobile'],
    ['0871234567', '0871234567', 'Itelecom'],
    ['0551234567', '0551234567', 'Reddi'],
    ['0201234567', '0201234567', null],
  ])('%s', (raw, number, carrier) => {
    const r = parsePhone(raw);
    expect(r).toEqual({ ok: true, number, carrier });
  });
  it.each([[''], ['091234567'], ['09123456789'], ['1912345678'], ['09123a5678']])('báo lỗi: %j', (raw) => {
    expect(parsePhone(raw).ok).toBe(false);
  });
  it('đầu số', () => {
    expect(phoneCarrier('0861234567')).toBe('Viettel');
    expect(phoneCarrier('0761234567')).toBe('MobiFone');
    expect(phoneCarrier('0811234567')).toBe('Vinaphone');
  });
  it('0988686886: Sơn Lôi Di biến Sơn Địa Bác, 7 nút', () => {
    // Thượng 0+9+8+8+6 = 31 mod 8 = 7 Cấn; hạ 8+6+8+8+6 = 36 mod 8 = 4 Chấn → Sơn Lôi Di (27).
    // Tổng 67 mod 6 = 1 → hào 1: Chấn 100 → 000 Khôn → Sơn Địa Bác (23). 67 mod 10 = 7 nút → Hỏa.
    const d = divine('0988686886');
    expect(d.main.number).toBe(27);
    expect(d.changed.number).toBe(23);
    const a = analyzeDigits('0988686886', 'tho');
    expect(a.nut.nut).toBe(7);
    expect(a.nutElement).toBe('hoa');
    expect(a.element?.fit).toBe('tot');
  });
});
