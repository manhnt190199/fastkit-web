/**
 * Danh sách ngân hàng / ví điện tử tham gia chuyển khoản nhanh NAPAS 247 qua mã VietQR.
 * BIN (Bank Identification Number) 6 chữ số do NAPAS cấp — đặt vào tag 38 → 01 → 00 của mã QR.
 *
 * Nguồn đối chiếu: danh sách ngân hàng công bố trên vietqr.net (tra cứu tháng 12/2026).
 * KHÔNG dùng logo ngân hàng (bản quyền thương hiệu). Khi ngân hàng đổi tên/sáp nhập: giữ BIN,
 * cập nhật tên và ghi tên cũ vào `aka` để người dùng vẫn tìm được.
 */

export interface BankInfo {
  /** BIN 6 chữ số. */
  bin: string;
  /** Tên viết tắt thông dụng. */
  short: string;
  /** Tên đầy đủ. */
  name: string;
  /** Tên gọi khác / tên cũ (phục vụ tìm kiếm). */
  aka?: string[];
}

export const BANKS_VN: BankInfo[] = [
  { bin: '970436', short: 'Vietcombank', name: 'Ngân hàng TMCP Ngoại thương Việt Nam', aka: ['VCB'] },
  { bin: '970415', short: 'VietinBank', name: 'Ngân hàng TMCP Công thương Việt Nam', aka: ['CTG', 'ICB'] },
  { bin: '970418', short: 'BIDV', name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam' },
  { bin: '970405', short: 'Agribank', name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam', aka: ['VBA'] },
  { bin: '970422', short: 'MB', name: 'Ngân hàng TMCP Quân đội', aka: ['MBBank', 'MB Bank'] },
  { bin: '970407', short: 'Techcombank', name: 'Ngân hàng TMCP Kỹ thương Việt Nam', aka: ['TCB'] },
  { bin: '970416', short: 'ACB', name: 'Ngân hàng TMCP Á Châu' },
  { bin: '970432', short: 'VPBank', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng', aka: ['VPB'] },
  { bin: '970423', short: 'TPBank', name: 'Ngân hàng TMCP Tiên Phong', aka: ['TPB'] },
  { bin: '970403', short: 'Sacombank', name: 'Ngân hàng TMCP Sài Gòn Thương Tín', aka: ['STB'] },
  { bin: '970437', short: 'HDBank', name: 'Ngân hàng TMCP Phát triển Thành phố Hồ Chí Minh', aka: ['HDB'] },
  { bin: '970441', short: 'VIB', name: 'Ngân hàng TMCP Quốc tế Việt Nam' },
  { bin: '970443', short: 'SHB', name: 'Ngân hàng TMCP Sài Gòn – Hà Nội' },
  { bin: '970431', short: 'Eximbank', name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam', aka: ['EIB'] },
  { bin: '970426', short: 'MSB', name: 'Ngân hàng TMCP Hàng Hải Việt Nam', aka: ['Maritime Bank'] },
  { bin: '970448', short: 'OCB', name: 'Ngân hàng TMCP Phương Đông' },
  { bin: '970440', short: 'SeABank', name: 'Ngân hàng TMCP Đông Nam Á' },
  { bin: '970449', short: 'LPBank', name: 'Ngân hàng TMCP Lộc Phát Việt Nam', aka: ['LienVietPostBank', 'LPB'] },
  { bin: '970454', short: 'Bản Việt', name: 'Ngân hàng TMCP Bản Việt', aka: ['VietCapitalBank', 'BVBank', 'VCCB'] },
  { bin: '970429', short: 'SCB', name: 'Ngân hàng TMCP Sài Gòn' },
  { bin: '970400', short: 'Saigonbank', name: 'Ngân hàng TMCP Sài Gòn Công Thương', aka: ['SGB'] },
  { bin: '970409', short: 'Bac A Bank', name: 'Ngân hàng TMCP Bắc Á', aka: ['BAB'] },
  { bin: '970412', short: 'PVcomBank', name: 'Ngân hàng TMCP Đại Chúng Việt Nam', aka: ['PVCB'] },
  { bin: '970419', short: 'NCB', name: 'Ngân hàng TMCP Quốc Dân' },
  { bin: '970425', short: 'ABBANK', name: 'Ngân hàng TMCP An Bình', aka: ['ABB'] },
  { bin: '970427', short: 'VietABank', name: 'Ngân hàng TMCP Việt Á', aka: ['VAB'] },
  { bin: '970428', short: 'Nam A Bank', name: 'Ngân hàng TMCP Nam Á', aka: ['NAB'] },
  { bin: '970430', short: 'PGBank', name: 'Ngân hàng TMCP Thịnh vượng và Phát triển', aka: ['PGB'] },
  { bin: '970433', short: 'Vietbank', name: 'Ngân hàng TMCP Việt Nam Thương Tín' },
  { bin: '970438', short: 'BAOVIET Bank', name: 'Ngân hàng TMCP Bảo Việt', aka: ['BVB'] },
  { bin: '970452', short: 'KienlongBank', name: 'Ngân hàng TMCP Kiên Long', aka: ['KLB'] },
  { bin: '970446', short: 'Co-opBank', name: 'Ngân hàng Hợp tác xã Việt Nam', aka: ['COOPBANK'] },
  { bin: '970414', short: 'MBV', name: 'Ngân hàng TNHH MTV Việt Nam Hiện Đại', aka: ['OceanBank'] },
  { bin: '970406', short: 'Vikki Bank', name: 'Ngân hàng TNHH MTV Số Vikki', aka: ['DongA Bank', 'Đông Á'] },
  { bin: '970444', short: 'VCBNeo', name: 'Ngân hàng TNHH MTV Ngoại thương Công nghệ số (Vietcombank Neo)', aka: ['CBBank', 'Ngân hàng Xây dựng'] },
  { bin: '970408', short: 'GPBank', name: 'Ngân hàng TM TNHH MTV Dầu Khí Toàn Cầu' },
  { bin: '546034', short: 'CAKE', name: 'Ngân hàng số CAKE by VPBank' },
  { bin: '546035', short: 'Ubank', name: 'Ngân hàng số Ubank by VPBank' },
  { bin: '963388', short: 'Timo', name: 'Ngân hàng số Timo by Bản Việt' },
  { bin: '963326', short: 'TNEX', name: 'Ngân hàng số TNEX by MSB' },
  { bin: '971133', short: 'PVcomBank Pay', name: 'Ngân hàng số PVcomBank Pay' },
  { bin: '971005', short: 'Viettel Money', name: 'Tổng Công ty Dịch vụ số Viettel' },
  { bin: '971011', short: 'VNPT Money', name: 'Trung tâm Dịch vụ tài chính số VNPT (VNPT Fintech)' },
  { bin: '971025', short: 'MoMo', name: 'Ví điện tử MoMo (CTCP Dịch vụ Di động Trực tuyến)' },
  { bin: '971101', short: 'ZaloPay', name: 'Ví điện tử ZaloPay' },
  { bin: '971032', short: 'MobiFone Money', name: 'Trung tâm Dịch vụ số MobiFone', aka: ['MVAS'] },
  { bin: '970424', short: 'Shinhan Bank', name: 'Ngân hàng TNHH MTV Shinhan Việt Nam', aka: ['SHBVN'] },
  { bin: '970457', short: 'Woori Bank', name: 'Ngân hàng TNHH MTV Woori Việt Nam' },
  { bin: '970458', short: 'UOB', name: 'Ngân hàng United Overseas (Việt Nam)' },
  { bin: '970434', short: 'Indovina', name: 'Ngân hàng TNHH Indovina', aka: ['IVB'] },
  { bin: '970421', short: 'VRB', name: 'Ngân hàng Liên doanh Việt – Nga' },
  { bin: '970439', short: 'Public Bank', name: 'Ngân hàng TNHH MTV Public Việt Nam' },
  { bin: '970442', short: 'Hong Leong', name: 'Ngân hàng TNHH MTV Hong Leong Việt Nam' },
  { bin: '970410', short: 'Standard Chartered', name: 'Ngân hàng TNHH MTV Standard Chartered Việt Nam' },
  { bin: '458761', short: 'HSBC', name: 'Ngân hàng TNHH MTV HSBC (Việt Nam)' },
  { bin: '422589', short: 'CIMB', name: 'Ngân hàng TNHH MTV CIMB Việt Nam' },
  { bin: '668888', short: 'KBank', name: 'Ngân hàng Kasikornbank – Chi nhánh TP. Hồ Chí Minh' },
  { bin: '533948', short: 'Citibank', name: 'Ngân hàng Citibank Việt Nam' },
  { bin: '796500', short: 'DBS', name: 'Ngân hàng DBS – Chi nhánh TP. Hồ Chí Minh' },
  { bin: '970462', short: 'Kookmin HN', name: 'Ngân hàng Kookmin – Chi nhánh Hà Nội' },
  { bin: '970463', short: 'Kookmin HCM', name: 'Ngân hàng Kookmin – Chi nhánh TP. Hồ Chí Minh' },
  { bin: '801011', short: 'Nonghyup', name: 'Ngân hàng Nonghyup – Chi nhánh Hà Nội' },
  { bin: '970455', short: 'IBK HN', name: 'Ngân hàng Công nghiệp Hàn Quốc – Chi nhánh Hà Nội' },
  { bin: '970456', short: 'IBK HCM', name: 'Ngân hàng Công nghiệp Hàn Quốc – Chi nhánh TP. Hồ Chí Minh' },
  { bin: '999888', short: 'VBSP', name: 'Ngân hàng Chính sách Xã hội Việt Nam' },
];

export function findBankByBin(bin: string): BankInfo | undefined {
  return BANKS_VN.find((b) => b.bin === bin);
}
