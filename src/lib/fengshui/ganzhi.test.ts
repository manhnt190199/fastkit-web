import { describe, expect, it } from 'vitest';
// @ts-expect-error — thư viện chỉ dùng làm chuẩn đối chiếu trong test, không có kiểu.
import { LunarUtil } from 'lunar-javascript';
import {
  CAN,
  CHI,
  canRelation,
  chiRelation,
  colorsFor,
  cycleIndex,
  elementRelation,
  napAm,
  tamHopGroup,
  tuHanhXungGroup,
  yearPillar,
  type Element,
} from './ganzhi';
import { BAD_STARS, GOOD_STARS, eightMansions, kuaNumber, sameGroup, starOfDirection, trigramByKua } from './kua';

const ZH_GAN = '甲乙丙丁戊己庚辛壬癸';
const ZH_ZHI = '子丑寅卯辰巳午未申酉戌亥';
const ZH_EL: Record<string, Element> = { 金: 'kim', 木: 'moc', 水: 'thuy', 火: 'hoa', 土: 'tho' };

describe('can chi năm', () => {
  it.each([
    [1984, 'Giáp Tý'],
    [1990, 'Canh Ngọ'],
    [2000, 'Canh Thìn'],
    [2024, 'Giáp Thìn'],
    [2026, 'Bính Ngọ'],
    [1975, 'Ất Mão'],
  ])('%i là %s', (y, name) => expect(yearPillar(y).name).toBe(name));

  it('vị trí hoa giáp khớp với can, chi', () => {
    for (let y = 1900; y < 1960; y++) {
      const p = yearPillar(y);
      expect(cycleIndex(p.can, p.chi)).toBe(p.cycle);
    }
  });
});

describe('nạp âm', () => {
  it.each([
    [1984, 'Hải Trung Kim'],
    [1990, 'Lộ Bàng Thổ'],
    [1991, 'Lộ Bàng Thổ'],
    [2000, 'Bạch Lạp Kim'],
    [1986, 'Lô Trung Hỏa'],
    [1995, 'Sơn Đầu Hỏa'],
    [2024, 'Phúc Đăng Hỏa'],
    [2026, 'Thiên Hà Thủy'],
    [2043, 'Đại Hải Thủy'],
  ])('%i: %s', (y, name) => expect(napAm(y).name).toBe(name));

  it('hành nạp âm khớp lunar-javascript cho đủ 60 năm hoa giáp', () => {
    for (let y = 1984; y < 2044; y++) {
      const p = yearPillar(y);
      const zh = LunarUtil.NAYIN[ZH_GAN[p.can]! + ZH_ZHI[p.chi]!] as string;
      expect(napAm(y).element, `${y} ${p.name}`).toBe(ZH_EL[zh.slice(-1)]);
    }
  });
});

describe('ngũ hành', () => {
  it('sinh khắc', () => {
    expect(elementRelation('moc', 'hoa')).toBe('aGeneratesB');
    expect(elementRelation('hoa', 'moc')).toBe('bGeneratesA');
    expect(elementRelation('kim', 'moc')).toBe('aControlsB');
    expect(elementRelation('moc', 'kim')).toBe('bControlsA');
    expect(elementRelation('tho', 'tho')).toBe('same');
  });
  it('màu hợp mệnh Kim: Thổ (sinh) và Kim; tránh Hỏa', () => {
    const c = colorsFor('kim');
    expect(c.good.map((x) => x.element)).toEqual(['tho', 'kim']);
    expect(c.avoid.element).toBe('hoa');
  });
});

describe('quan hệ địa chi và thiên can', () => {
  const ci = (n: string) => CHI.indexOf(n);
  const cn = (n: string) => CAN.indexOf(n);
  it('tam hợp, tứ hành xung', () => {
    expect(tamHopGroup(ci('Tý')).map((i) => CHI[i])).toEqual(['Tý', 'Thìn', 'Thân']);
    expect(tuHanhXungGroup(ci('Dần')).map((i) => CHI[i])).toEqual(['Dần', 'Tỵ', 'Thân', 'Hợi']);
  });
  it.each([
    ['Tý', 'Ngọ', 'lucXung'],
    ['Mão', 'Dậu', 'lucXung'],
    ['Tý', 'Sửu', 'lucHop'],
    ['Dần', 'Hợi', 'lucHop'],
    ['Tý', 'Thìn', 'tamHop'],
    ['Dần', 'Tuất', 'tamHop'],
    ['Tý', 'Mùi', 'lucHai'],
    ['Dần', 'Tỵ', 'tuongHinh'],
    ['Tỵ', 'Thân', 'lucHop'],
    ['Tý', 'Mão', 'tuongHinh'],
    ['Thìn', 'Thìn', 'tuongHinh'],
    ['Tý', 'Tý', 'same'],
    ['Tý', 'Dần', 'neutral'],
  ])('%s – %s: %s', (a, b, r) => {
    expect(chiRelation(ci(a), ci(b))).toBe(r);
    expect(chiRelation(ci(b), ci(a))).toBe(r);
  });
  it('can hợp / khắc', () => {
    expect(canRelation(cn('Giáp'), cn('Kỷ'))).toBe('hop');
    expect(canRelation(cn('Mậu'), cn('Quý'))).toBe('hop');
    expect(canRelation(cn('Giáp'), cn('Canh'))).toBe('khac');
    expect(canRelation(cn('Giáp'), cn('Bính'))).toBe('neutral');
  });
});

describe('cung phi bát trạch', () => {
  it.each([
    [1990, 'male', 1, 'Khảm'],
    [1990, 'female', 8, 'Cấn'], // quái số 5 → nữ Cấn
    [1985, 'male', 6, 'Càn'],
    [1985, 'female', 9, 'Ly'],
    [2000, 'male', 9, 'Ly'],
    [2000, 'female', 6, 'Càn'],
    [1986, 'male', 2, 'Khôn'], // quái số 5 → nam Khôn
    [1981, 'female', 8, 'Cấn'],
  ] as const)('%i %s → %i %s', (y, g, kua, name) => {
    expect(kuaNumber(y, g)).toBe(kua);
    expect(trigramByKua(kua).name).toBe(name);
  });

  const TABLE: Record<number, string[]> = {
    // Sinh Khí, Thiên Y, Diên Niên, Phục Vị, Tuyệt Mệnh, Ngũ Quỷ, Lục Sát, Họa Hại
    1: ['SE', 'E', 'S', 'N', 'SW', 'NE', 'NW', 'W'],
    2: ['NE', 'W', 'NW', 'SW', 'N', 'SE', 'S', 'E'],
    3: ['S', 'N', 'SE', 'E', 'W', 'NW', 'NE', 'SW'],
    4: ['N', 'S', 'E', 'SE', 'NE', 'SW', 'W', 'NW'],
    6: ['W', 'NE', 'SW', 'NW', 'S', 'E', 'N', 'SE'],
    7: ['NW', 'SW', 'NE', 'W', 'E', 'S', 'SE', 'N'],
    8: ['SW', 'NW', 'W', 'NE', 'SE', 'N', 'E', 'S'],
    9: ['E', 'SE', 'N', 'S', 'NW', 'W', 'SW', 'NE'],
  };
  it('8 hướng của cả 8 quẻ khớp bảng Bát trạch', () => {
    for (const [kua, dirs] of Object.entries(TABLE)) {
      const m = eightMansions(Number(kua));
      expect([...GOOD_STARS, ...BAD_STARS].map((s) => m[s])).toEqual(dirs);
    }
  });
  it('4 hướng tốt của quẻ Đông tứ mệnh đều là hướng của quẻ Đông tứ mệnh', () => {
    expect(starOfDirection(1, 'SE')).toBe('sinhKhi');
    expect(sameGroup(1, 9)).toBe(true);
    expect(sameGroup(1, 6)).toBe(false);
  });
});
