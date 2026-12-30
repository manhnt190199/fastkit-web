import { describe, expect, it } from 'vitest';
import {
  buildCheck,
  coupleLabel,
  coupleScore,
  hoangOc,
  isTamTai,
  kimLau,
  tamTaiChis,
  tuoiMu,
  weddingYears,
} from './age';
import { CHI, yearPillar } from './ganzhi';
import { sameGroup } from './kua';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

describe('Kim Lâu', () => {
  it('danh sách tuổi phạm 12–75 khớp bảng dân gian', () => {
    const expected = [
      12, 15, 17, 19, 21, 24, 26, 28, 30, 33, 35, 37, 39, 42, 44, 46, 48, 51, 53, 55, 57, 60, 62, 64, 66, 69,
      71, 73, 75,
    ];
    expect(range(12, 75).filter((a) => kimLau(a))).toEqual(expected);
  });
  it.each([
    [19, 'than'], // 19 mod 9 = 1
    [21, 'the'], // 21 mod 9 = 3
    [24, 'tu'], // 24 mod 9 = 6
    [26, 'lucSuc'], // 26 mod 9 = 8
  ])('tuổi %i: %s', (a, kind) => expect(kimLau(a)?.kind).toBe(kind));
  it('tuổi 27 (chia hết cho 9) không phạm', () => expect(kimLau(27)).toBeNull());
});

describe('Hoang Ốc', () => {
  it('danh sách tuổi phạm (xấu) 12–75 khớp bảng dân gian', () => {
    const expected = [
      12, 14, 15, 18, 21, 23, 24, 27, 29, 30, 32, 33, 36, 38, 39, 41, 42, 45, 47, 48, 50, 51, 54, 56, 57, 60,
      63, 65, 66, 69, 72, 74, 75,
    ];
    expect(range(12, 75).filter((a) => hoangOc(a) && !hoangOc(a)!.good)).toEqual(expected);
  });
  it.each([
    [10, 'Nhất Cát'],
    [11, 'Nhì Nghi'],
    [12, 'Tam Địa Sát'],
    [13, 'Tứ Tấn Tài'],
    [14, 'Ngũ Thọ Tử'],
    [15, 'Lục Hoang Ốc'],
    [16, 'Nhất Cát'],
    [20, 'Nhì Nghi'], // (2 − 1 + 0) mod 6 = 1
    [37, 'Tứ Tấn Tài'], // (3 − 1 + 7) mod 6 = 3
  ])('tuổi %i: %s', (a, name) => expect(hoangOc(a)?.name).toBe(name));
  it('dưới 10 tuổi không áp dụng', () => expect(hoangOc(9)).toBeNull());
});

describe('Tam Tai', () => {
  const names = (chi: string) => tamTaiChis(CHI.indexOf(chi)).map((i) => CHI[i]);
  it.each([
    [
      ['Thân', 'Tý', 'Thìn'],
      ['Dần', 'Mão', 'Thìn'],
    ],
    [
      ['Dần', 'Ngọ', 'Tuất'],
      ['Thân', 'Dậu', 'Tuất'],
    ],
    [
      ['Hợi', 'Mão', 'Mùi'],
      ['Tỵ', 'Ngọ', 'Mùi'],
    ],
    [
      ['Tỵ', 'Dậu', 'Sửu'],
      ['Hợi', 'Tý', 'Sửu'],
    ],
  ])('nhóm %j → %j', (group, years) => {
    for (const c of group) expect(names(c)).toEqual(years);
  });
  it('tuổi Canh Thân 1980: Tam Tai 2022 Nhâm Dần, 2023, 2024; hết vào 2025', () => {
    expect([2021, 2022, 2023, 2024, 2025].map((y) => isTamTai(1980, y))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
  });
});

describe('xem tuổi làm nhà', () => {
  it('tuổi mụ', () => expect(tuoiMu(1990, 2026)).toBe(37));
  it('1990 xem năm 2026: tuổi 37 phạm Kim Lâu Thân, Hoang Ốc Tứ Tấn Tài, không Tam Tai', () => {
    const r = buildCheck(1990, 2026);
    expect(r.pillar).toBe('Bính Ngọ');
    expect(r.kimLau?.name).toBe('Kim Lâu Thân');
    expect(r.hoangOc?.name).toBe('Tứ Tấn Tài');
    expect(r.tamTai).toBe(false);
    expect(r.ok).toBe(false);
  });
  it('1990 xem năm 2027 (tuổi 38): Hoang Ốc Ngũ Thọ Tử', () => {
    const r = buildCheck(1990, 2027);
    expect(r.kimLau).toBeNull(); // 38 mod 9 = 2
    expect(r.hoangOc?.name).toBe('Ngũ Thọ Tử'); // (3 − 1 + 8) mod 6 = 4
    expect(r.ok).toBe(false);
  });
  it('1990 xem năm 2025 (tuổi 36): Kim Lâu không, Hoang Ốc Tam Địa Sát', () => {
    const r = buildCheck(1990, 2025);
    expect(r.kimLau).toBeNull(); // 36 mod 9 = 0
    expect(r.hoangOc?.name).toBe('Tam Địa Sát'); // (3 − 1 + 6) mod 6 = 2
  });
  it('1990 xem năm 2029 (tuổi 40): không Kim Lâu, Hoang Ốc tốt nhưng gặp Tam Tai', () => {
    // 40 mod 9 = 4 → không Kim Lâu; Hoang Ốc (4 − 1 + 0) mod 6 = 3 Tứ Tấn Tài; 2029 Kỷ Dậu ∈ Thân Dậu Tuất → Tam Tai.
    const r = buildCheck(1990, 2029);
    expect(r.pillar).toBe('Kỷ Dậu');
    expect(r.kimLau).toBeNull();
    expect(r.hoangOc?.good).toBe(true);
    expect(r.tamTai).toBe(true);
    expect(r.ok).toBe(false);
  });
  it('1980 xem 2020 (tuổi 41) phạm Hoang Ốc; 2019 (tuổi 40) không phạm gì', () => {
    // 2020: 41 mod 9 = 5 → không Kim Lâu; Hoang Ốc (4 − 1 + 1) mod 6 = 4 → Ngũ Thọ Tử.
    // 2019: 40 mod 9 = 4; Hoang Ốc 3 Tứ Tấn Tài; 2019 Kỷ Hợi, tuổi Thân có Tam Tai Dần Mão Thìn → không.
    expect(buildCheck(1980, 2020).hoangOc?.name).toBe('Ngũ Thọ Tử');
    const r = buildCheck(1980, 2019);
    expect(yearPillar(2019).name).toBe('Kỷ Hợi');
    expect(r.ok).toBe(true);
  });
});

describe('xem tuổi vợ chồng', () => {
  it('chồng 1990 Canh Ngọ – vợ 1995 Ất Hợi: 7/8, rất hợp', () => {
    // Mệnh: Lộ Bàng Thổ – Sơn Đầu Hỏa: Hỏa sinh Thổ → 2.
    // Can: Canh – Ất ngũ hợp → 2.  Chi: Ngọ – Hợi không hợp không xung → 1.
    // Cung phi: chồng Khảm (1), vợ 1995 quái số (5 + 95) mod 9 = 1 → Khảm, hướng Bắc = Phục Vị của chồng → 2.
    const r = coupleScore(1990, 1995);
    expect(r.husband.napAm.name).toBe('Lộ Bàng Thổ');
    expect(r.wife.napAm.name).toBe('Sơn Đầu Hỏa');
    expect(r.menh).toEqual({ relation: 'bGeneratesA', points: 2 });
    expect(r.can).toEqual({ relation: 'hop', points: 2 });
    expect(r.chi.relation).toBe('neutral');
    expect(r.chi.points).toBe(1);
    expect(r.cungPhi.star).toBe('phucVi');
    expect(r.total).toBe(7);
    expect(r.score10).toBe(8.75);
    expect(r.label).toBe('Rất hợp');
  });
  it('chồng 1990 Canh Ngọ – vợ 1994 Giáp Tuất: 6/8, hợp', () => {
    // Mệnh: Thổ – Sơn Đầu Hỏa → 2. Can: Canh (Kim) khắc Giáp (Mộc) → 0. Chi: Ngọ – Tuất tam hợp → 2.
    // Cung phi: vợ (5 + 94) mod 9 = 0 → 9 Ly, hướng Nam = Diên Niên của Khảm → 2.
    const r = coupleScore(1990, 1994);
    expect(r.can.relation).toBe('khac');
    expect(r.chi.relation).toBe('tamHop');
    expect(r.cungPhi.star).toBe('dienNien');
    expect(r.total).toBe(6);
    expect(r.score10).toBe(7.5);
    expect(r.label).toBe('Hợp');
  });
  it('chồng 1990 Canh Ngọ – vợ 1992 Nhâm Thân: 4/8, trung bình', () => {
    // Mệnh: Thổ sinh Kiếm Phong Kim → 2 (chồng sinh vợ). Can: Canh – Nhâm (Kim sinh Thủy) → 1.
    // Chi: Ngọ – Thân → 1. Cung phi: vợ (5 + 92) mod 9 = 7 Đoài, hướng Tây = Họa Hại của Khảm → 0.
    const r = coupleScore(1990, 1992);
    expect(r.menh.relation).toBe('aGeneratesB');
    expect(r.can).toEqual({ relation: 'neutral', points: 1 });
    expect(r.chi.points).toBe(1);
    expect(r.cungPhi).toEqual({ star: 'hoaHai', good: false, points: 0 });
    expect(r.total).toBe(4);
    expect(r.label).toBe('Trung bình');
  });
  it('chồng 1984 Giáp Tý – vợ 1990 Canh Ngọ: lục xung, tứ hành xung', () => {
    // Mệnh: Hải Trung Kim – Lộ Bàng Thổ: Thổ sinh Kim → 2. Can: Giáp – Canh khắc → 0. Chi: Tý – Ngọ lục xung → 0.
    // Cung phi: chồng (1 − 84) mod 9 = 7 Đoài; vợ 1990 → 5 → Cấn (Đông Bắc) = Diên Niên của Đoài → 2.
    const r = coupleScore(1984, 1990);
    expect(r.husband.kua).toBe(7);
    expect(r.wife.kua).toBe(8);
    expect(r.chi).toEqual({ relation: 'lucXung', points: 0, tuHanhXung: true });
    expect(r.cungPhi.star).toBe('dienNien');
    expect(r.total).toBe(4);
  });
  it('chồng 1984 Giáp Tý – vợ 1989 Kỷ Tỵ: 3/8', () => {
    // Mệnh: Kim khắc Đại Lâm Mộc → 0. Can: Giáp – Kỷ hợp → 2. Chi: Tý – Tỵ → 1.
    // Cung phi: vợ (5 + 89) mod 9 = 4 Tốn (Đông Nam) = Lục Sát của Đoài → 0.
    const r = coupleScore(1984, 1989);
    expect(r.menh.relation).toBe('aControlsB');
    expect(r.cungPhi.star).toBe('lucSat');
    expect(r.total).toBe(3);
    expect(r.score10).toBe(3.75);
  });
  it('cùng tuổi Canh Ngọ: Ngọ tự hình → 2/8, ít hợp', () => {
    // Mệnh cùng Thổ → 1; can cùng Canh → 1; Ngọ – Ngọ tự hình → 0; vợ Cấn (Đông Bắc) = Ngũ Quỷ của Khảm → 0.
    const r = coupleScore(1990, 1990);
    expect(r.chi.relation).toBe('tuongHinh');
    expect(r.cungPhi.star).toBe('nguQuy');
    expect(r.total).toBe(2);
    expect(r.label).toBe('Ít hợp');
  });
  it('nhãn theo tổng điểm', () => {
    expect([0, 2, 3, 4, 5, 6, 7, 8].map(coupleLabel)).toEqual([
      'Ít hợp',
      'Ít hợp',
      'Trung bình',
      'Trung bình',
      'Hợp',
      'Hợp',
      'Rất hợp',
      'Rất hợp',
    ]);
  });
  it('điểm luôn trong 0–8 và cung phi khớp nhóm Đông/Tây tứ mệnh', () => {
    for (let h = 1960; h < 2010; h++)
      for (let w = 1960; w < 2010; w += 7) {
        const r = coupleScore(h, w);
        expect(r.total).toBeGreaterThanOrEqual(0);
        expect(r.total).toBeLessThanOrEqual(8);
        expect(r.cungPhi.good).toBe(sameGroup(r.husband.kua, r.wife.kua));
      }
  });
});

describe('năm cưới theo Kim Lâu cô dâu', () => {
  it('cô dâu 1995, từ 2026', () => {
    // Tuổi mụ 32..36: 32 mod 9 = 5, 33 → 6 (Tử), 34 → 7, 35 → 8 (Lục Súc), 36 → 0.
    const r = weddingYears(1995, 2026);
    expect(r.map((x) => x.age)).toEqual([32, 33, 34, 35, 36]);
    expect(r.map((x) => x.kimLau?.kind ?? null)).toEqual([null, 'tu', null, 'lucSuc', null]);
    expect(r[0]!.pillar).toBe('Bính Ngọ');
  });
});
