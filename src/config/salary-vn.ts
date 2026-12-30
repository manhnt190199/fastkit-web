/**
 * THAM SỐ TÍNH LƯƠNG GROSS ↔ NET (Việt Nam) — mỗi bộ tham số có ngày hiệu lực và văn bản nguồn.
 *
 * Cập nhật khi có văn bản mới: THÊM một bộ mới (không sửa bộ cũ) với `effectiveFrom` mới.
 * Công cụ mặc định chọn bộ có `effectiveFrom` lớn nhất nhưng ≤ ngày hôm nay.
 * `verified: false` → giao diện hiện chú thích "chưa đối chiếu đầy đủ văn bản gốc".
 *
 * Giả định chung: người lao động cư trú, hợp đồng lao động từ 3 tháng trở lên, toàn bộ thu nhập
 * là thu nhập chịu thuế (không có khoản phụ cấp được miễn thuế), không tính đoàn phí công đoàn.
 *
 * Tra cứu, đối chiếu lần cuối: 12/2026. THÔNG TIN CẦN ĐƯỢC KIỂM CHỨNG LẠI TRƯỚC KHI ÁP DỤNG CHÍNH THỨC.
 */

export interface TaxBracket {
  /** Cận trên của bậc (đồng/tháng, thu nhập tính thuế); null = không giới hạn. */
  upTo: number | null;
  /** Thuế suất (0.05 = 5%). */
  rate: number;
}

export interface LegalSource {
  /** Số hiệu văn bản + nội dung liên quan. */
  doc: string;
  /** Link tra cứu (chỉ domain trong scripts/allowed-hosts.json). */
  url: string;
}

export interface SalaryParams {
  id: string;
  /** Ngày bắt đầu áp dụng (YYYY-MM-DD). */
  effectiveFrom: string;
  /** Ngày cuối cùng áp dụng (YYYY-MM-DD) — chỉ để hiển thị; null = đang áp dụng. */
  effectiveTo: string | null;
  label: { vi: string; en: string };
  verified: boolean;
  /** Giảm trừ gia cảnh (đồng/tháng). */
  personalDeduction: number;
  dependentDeduction: number;
  /** Biểu thuế luỹ tiến từng phần theo tháng. */
  brackets: TaxBracket[];
  /** Mức lương cơ sở (trần BHXH, BHYT = 20 lần). */
  baseSalary: number;
  /** Lương tối thiểu vùng I–IV (trần BHTN = 20 lần mức của vùng). */
  regionalMinimum: [number, number, number, number];
  /** Bội số tính trần lương đóng bảo hiểm. */
  capMultiplier: number;
  /** Tỷ lệ đóng của người lao động. */
  employee: { si: number; hi: number; ui: number };
  /** Tỷ lệ đóng của người sử dụng lao động; `oa` = BH tai nạn lao động – bệnh nghề nghiệp. */
  employer: { si: number; oa: number; hi: number; ui: number };
  sources: LegalSource[];
  notes?: { vi: string; en: string };
}

const M = 1_000_000;

/** Biểu thuế 7 bậc — Luật Thuế TNCN 2007, sửa đổi 2012 (Luật 26/2012/QH13). */
const BRACKETS_7: TaxBracket[] = [
  { upTo: 5 * M, rate: 0.05 },
  { upTo: 10 * M, rate: 0.1 },
  { upTo: 18 * M, rate: 0.15 },
  { upTo: 32 * M, rate: 0.2 },
  { upTo: 52 * M, rate: 0.25 },
  { upTo: 80 * M, rate: 0.3 },
  { upTo: null, rate: 0.35 },
];

/** Biểu thuế 5 bậc — Điều 9 Luật Thuế TNCN số 109/2025/QH15 (áp dụng từ kỳ tính thuế 2026). */
const BRACKETS_5: TaxBracket[] = [
  { upTo: 10 * M, rate: 0.05 },
  { upTo: 30 * M, rate: 0.1 },
  { upTo: 60 * M, rate: 0.2 },
  { upTo: 100 * M, rate: 0.3 },
  { upTo: null, rate: 0.35 },
];

/** Tỷ lệ bảo hiểm bắt buộc (không đổi trong giai đoạn 2024–2026). */
const EMPLOYEE_RATES = { si: 0.08, hi: 0.015, ui: 0.01 };
const EMPLOYER_RATES = { si: 0.17, oa: 0.005, hi: 0.03, ui: 0.01 };

const SRC_INSURANCE_2024: LegalSource[] = [
  {
    doc: 'Luật Bảo hiểm xã hội 2014 (58/2014/QH13) và Luật BHXH 2024 (41/2024/QH15, hiệu lực 01/07/2025): NLĐ 8% hưu trí – tử tuất; NSDLĐ 14% hưu trí – tử tuất + 3% ốm đau – thai sản; trần 20 lần lương cơ sở/mức tham chiếu',
    url: 'https://thuvienphapluat.vn/van-ban/Bao-hiem/Luat-Bao-hiem-xa-hoi-2024-557190.aspx',
  },
  {
    doc: 'Nghị định 58/2020/NĐ-CP: BH tai nạn lao động – bệnh nghề nghiệp 0,5% (NSDLĐ đóng)',
    url: 'https://thuvienphapluat.vn/van-ban/Bao-hiem/Nghi-dinh-58-2020-ND-CP-dong-bao-hiem-xa-hoi-bat-buoc-vao-Quy-bao-hiem-tai-nan-lao-dong-nghe-nghiep-443731.aspx',
  },
  {
    doc: 'Luật Bảo hiểm y tế và văn bản hướng dẫn: BHYT 4,5% (NSDLĐ 3%, NLĐ 1,5%), trần 20 lần lương cơ sở',
    url: 'https://thuvienphapluat.vn/van-ban/Bao-hiem/Luat-Bao-hiem-y-te-sua-doi-2024-505750.aspx',
  },
];

export const SALARY_PARAM_SETS: SalaryParams[] = [
  {
    id: '2024-07',
    effectiveFrom: '2024-07-01',
    effectiveTo: '2025-12-31',
    label: { vi: '01/07/2024 – 31/12/2025 (biểu thuế 7 bậc)', en: 'Jul 1, 2024 – Dec 31, 2025 (7-bracket tax)' },
    verified: true,
    personalDeduction: 11 * M,
    dependentDeduction: 4_400_000,
    brackets: BRACKETS_7,
    baseSalary: 2_340_000,
    regionalMinimum: [4_960_000, 4_410_000, 3_860_000, 3_450_000],
    capMultiplier: 20,
    employee: EMPLOYEE_RATES,
    employer: EMPLOYER_RATES,
    sources: [
      {
        doc: 'Nghị quyết 954/2020/UBTVQH14: giảm trừ bản thân 11.000.000 đ, người phụ thuộc 4.400.000 đ/tháng (áp dụng từ kỳ tính thuế 2020)',
        url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Nghi-quyet-954-2020-UBTVQH14-dieu-chinh-muc-giam-tru-gia-canh-cua-thue-thu-nhap-ca-nhan-444106.aspx',
      },
      {
        doc: 'Luật Thuế TNCN 04/2007/QH12, sửa đổi bởi Luật 26/2012/QH13: biểu thuế luỹ tiến từng phần 7 bậc',
        url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Luat-thue-thu-nhap-ca-nhan-sua-doi-2012-26-2012-QH13-152719.aspx',
      },
      {
        doc: 'Nghị định 73/2024/NĐ-CP: lương cơ sở 2.340.000 đ/tháng từ 01/07/2024',
        url: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Nghi-dinh-73-2024-ND-CP-muc-luong-co-so-che-do-tien-thuong-can-bo-cong-chuc-luc-luong-vu-trang-615447.aspx',
      },
      {
        doc: 'Nghị định 74/2024/NĐ-CP: lương tối thiểu vùng 4.960.000 / 4.410.000 / 3.860.000 / 3.450.000 đ từ 01/07/2024',
        url: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Nghi-dinh-74-2024-ND-CP-muc-luong-toi-thieu-lao-dong-lam-viec-theo-hop-dong-603278.aspx',
      },
      {
        doc: 'Luật Việc làm 2013 (38/2013/QH13, áp dụng đến 31/12/2025, nay được thay bằng Luật Việc làm 2025 tại link này): BHTN NLĐ 1%, NSDLĐ 1%, trần 20 lần lương tối thiểu vùng',
        url: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Luat-Viec-lam-2025-so-74-2025-QH15-530912.aspx',
      },
      ...SRC_INSURANCE_2024,
    ],
  },
  {
    id: '2026-01',
    effectiveFrom: '2026-01-01',
    effectiveTo: '2026-06-30',
    label: { vi: '01/01/2026 – 30/06/2026 (biểu thuế 5 bậc)', en: 'Jan 1 – Jun 30, 2026 (5-bracket tax)' },
    verified: true,
    personalDeduction: 15_500_000,
    dependentDeduction: 6_200_000,
    brackets: BRACKETS_5,
    baseSalary: 2_340_000,
    regionalMinimum: [5_310_000, 4_730_000, 4_140_000, 3_700_000],
    capMultiplier: 20,
    employee: EMPLOYEE_RATES,
    employer: EMPLOYER_RATES,
    sources: [
      {
        doc: 'Nghị quyết 110/2025/UBTVQH15 (17/10/2025): giảm trừ bản thân 15.500.000 đ, người phụ thuộc 6.200.000 đ/tháng, áp dụng từ kỳ tính thuế 2026',
        url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Nghi-quyet-110-2025-UBTVQH15-muc-giam-tru-gia-canh-thue-thu-nhap-ca-nhan-665865.aspx',
      },
      {
        doc: 'Luật Thuế TNCN số 109/2025/QH15 (thông qua 10/12/2025, hiệu lực 01/07/2026; quy định về tiền lương, tiền công áp dụng từ kỳ tính thuế 2026): biểu thuế 5 bậc 5% – 10% – 20% – 30% – 35%',
        url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Law-109-2025-QH15-personal-income-tax-687756.aspx',
      },
      {
        doc: 'Nghị định 293/2025/NĐ-CP: lương tối thiểu vùng 5.310.000 / 4.730.000 / 4.140.000 / 3.700.000 đ từ 01/01/2026',
        url: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Nghi-dinh-293-2025-ND-CP-quy-dinh-muc-luong-toi-thieu-lao-dong-lam-viec-theo-hop-dong-lao-dong-665866.aspx',
      },
      {
        doc: 'Nghị định 73/2024/NĐ-CP: lương cơ sở 2.340.000 đ/tháng (áp dụng đến 30/06/2026)',
        url: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Nghi-dinh-73-2024-ND-CP-muc-luong-co-so-che-do-tien-thuong-can-bo-cong-chuc-luc-luong-vu-trang-615447.aspx',
      },
      {
        doc: 'Luật Việc làm 2025 (74/2025/QH15, hiệu lực 01/01/2026) và Nghị định 374/2025/NĐ-CP: BHTN NLĐ 1%, NSDLĐ 1%, trần 20 lần lương tối thiểu vùng',
        url: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Luat-Viec-lam-2025-so-74-2025-QH15-530912.aspx',
      },
      ...SRC_INSURANCE_2024,
    ],
  },
  {
    id: '2026-07',
    effectiveFrom: '2026-07-01',
    effectiveTo: null,
    label: { vi: 'Từ 01/07/2026 (lương cơ sở 2.530.000 đ)', en: 'From Jul 1, 2026 (base salary VND 2,530,000)' },
    verified: true,
    personalDeduction: 15_500_000,
    dependentDeduction: 6_200_000,
    brackets: BRACKETS_5,
    baseSalary: 2_530_000,
    regionalMinimum: [5_310_000, 4_730_000, 4_140_000, 3_700_000],
    capMultiplier: 20,
    employee: EMPLOYEE_RATES,
    employer: EMPLOYER_RATES,
    sources: [
      {
        doc: 'Nghị định 161/2026/NĐ-CP (ban hành 15/05/2026): lương cơ sở 2.530.000 đ/tháng từ 01/07/2026 → trần BHXH, BHYT 50.600.000 đ',
        url: 'https://thuvienphapluat.vn/lao-dong-tien-luong/muc-luong-co-so-tu-0172026-la-bao-nhieu-57176.html',
      },
      {
        doc: 'Nghị quyết 110/2025/UBTVQH15 và Luật Thuế TNCN 109/2025/QH15: giảm trừ 15.500.000 / 6.200.000 đ, biểu thuế 5 bậc',
        url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Law-109-2025-QH15-personal-income-tax-687756.aspx',
      },
      {
        doc: 'Nghị định 293/2025/NĐ-CP: lương tối thiểu vùng 5.310.000 / 4.730.000 / 4.140.000 / 3.700.000 đ',
        url: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Nghi-dinh-293-2025-ND-CP-quy-dinh-muc-luong-toi-thieu-lao-dong-lam-viec-theo-hop-dong-lao-dong-665866.aspx',
      },
      {
        doc: 'Luật Việc làm 2025 (74/2025/QH15) và Nghị định 374/2025/NĐ-CP: BHTN NLĐ 1%, NSDLĐ 1%',
        url: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Luat-Viec-lam-2025-so-74-2025-QH15-530912.aspx',
      },
      ...SRC_INSURANCE_2024,
    ],
  },
];

/** Bộ tham số đang hiệu lực tại ngày `isoDate` (YYYY-MM-DD); trước bộ đầu tiên → bộ đầu tiên. */
export function paramsForDate(isoDate: string): SalaryParams {
  let best = SALARY_PARAM_SETS[0]!;
  for (const p of SALARY_PARAM_SETS) if (p.effectiveFrom <= isoDate && p.effectiveFrom >= best.effectiveFrom) best = p;
  return best;
}
