import { describe, expect, it } from 'vitest';
import { DONATE, groupDigits } from './donate';
import { BANKS_VN as BANKS } from './banks-vn';
import { buildVietQrPayload, parseTlv, verifyCrc } from '@/lib/vn/vietqr';

describe('thông tin ủng hộ', () => {
  it('BIN khớp ngân hàng trong danh sách', () => {
    expect(BANKS.find((b) => b.bin === DONATE.bin)?.short).toBe(DONATE.bank);
  });
  it('tạo được VietQR hợp lệ cho mọi mức gợi ý', () => {
    for (const amount of DONATE.amounts) {
      const p = buildVietQrPayload({
        bin: DONATE.bin,
        accountNumber: DONATE.account,
        amount,
        message: DONATE.message,
      });
      expect(verifyCrc(p)).toBe(true);
      expect(p).toContain(DONATE.account);
      const tags = parseTlv(p).map((t) => t.id);
      expect(tags.includes('54')).toBe(amount != null);
    }
  });
  it('nhóm số tài khoản 4 chữ số', () => {
    expect(groupDigits('19037038735014')).toBe('1903 7038 7350 14');
  });
});
