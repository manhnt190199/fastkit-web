/**
 * Tạo chuỗi dữ liệu (payload) mã QR chuyển khoản theo chuẩn VietQR của NAPAS
 * (dựa trên EMVCo Merchant-Presented Mode). Mỗi trường là TLV: ID (2 số) + độ dài (2 số) + giá trị.
 *
 *  00 Payload Format Indicator = "01"
 *  01 Point of Initiation      = "11" (QR tĩnh, không kèm số tiền) | "12" (QR động, có số tiền)
 *  38 Merchant Account Info:
 *       00 GUID          = "A000000727" (NAPAS)
 *       01 Beneficiary:  00 = BIN ngân hàng (6 số), 01 = số tài khoản / số thẻ
 *       02 Service code  = "QRIBFTTA" (chuyển tới tài khoản) | "QRIBFTTC" (chuyển tới thẻ)
 *  53 Transaction Currency     = "704" (VND, ISO 4217)
 *  54 Transaction Amount       = số tiền (không bắt buộc)
 *  58 Country Code             = "VN"
 *  62 Additional Data:  08 = Purpose of Transaction (nội dung chuyển khoản)
 *  63 CRC                      = CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) tính trên toàn bộ
 *                                chuỗi phía trước, kể cả "6304".
 */
import { removeAccents } from './diacritics';

export const NAPAS_GUID = 'A000000727';
export const MAX_AMOUNT = 999_999_999_999;
export const MAX_MESSAGE = 50;

/** CRC-16/CCITT-FALSE trên mã byte của chuỗi ASCII. Trả về số 0..0xFFFF. */
export function crc16ccitt(data: string): number {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= (data.charCodeAt(i) & 0xff) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

/** Một trường TLV. Giá trị phải là ASCII và dài tối đa 99 ký tự. */
export function tlv(id: string, value: string): string {
  if (!/^\d{2}$/.test(id)) throw new Error(`ID không hợp lệ: ${id}`);
  if (value.length > 99) throw new Error(`Trường ${id} dài quá 99 ký tự`);
  if (/[^\x20-\x7e]/.test(value)) throw new Error(`Trường ${id} chứa ký tự ngoài ASCII`);
  return id + String(value.length).padStart(2, '0') + value;
}

/**
 * Làm sạch nội dung chuyển khoản: bỏ dấu tiếng Việt, chỉ giữ chữ cái, chữ số và khoảng trắng,
 * gộp khoảng trắng, cắt còn tối đa 50 ký tự. Lý do: nhiều ứng dụng ngân hàng chỉ nhận ký tự
 * không dấu và từ chối/biến đổi ký tự đặc biệt; chuỗi QR cũng phải là ASCII để CRC tính đúng.
 */
export function sanitizeMessage(text: string): { value: string; changed: boolean; truncated: boolean } {
  const cleaned = removeAccents(text)
    .replace(/[^A-Za-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const truncated = cleaned.length > MAX_MESSAGE;
  const value = cleaned.slice(0, MAX_MESSAGE).trim();
  return { value, changed: value !== text.trim(), truncated };
}

export type VietQrError = 'bin' | 'account' | 'amount' | 'message';

export interface VietQrInput {
  bin: string;
  accountNumber: string;
  /** Số tiền (đồng), số nguyên dương; bỏ trống = QR tĩnh. */
  amount?: number | null;
  /** Nội dung đã được làm sạch (ASCII). */
  message?: string;
  /** 'account' = chuyển tới số tài khoản (QRIBFTTA), 'card' = số thẻ (QRIBFTTC). */
  service?: 'account' | 'card';
}

export function validateVietQr(input: VietQrInput): VietQrError[] {
  const errs: VietQrError[] = [];
  if (!/^\d{6}$/.test(input.bin)) errs.push('bin');
  if (input.service === 'card' ? !/^\d{16,19}$/.test(input.accountNumber) : !/^\d{6,19}$/.test(input.accountNumber))
    errs.push('account');
  if (input.amount != null && (!Number.isInteger(input.amount) || input.amount <= 0 || input.amount > MAX_AMOUNT))
    errs.push('amount');
  if (input.message && (input.message.length > MAX_MESSAGE || /[^A-Za-z0-9 ]/.test(input.message))) errs.push('message');
  return errs;
}

export function buildVietQrPayload(input: VietQrInput): string {
  const errs = validateVietQr(input);
  if (errs.length) throw new Error(`Dữ liệu không hợp lệ: ${errs.join(', ')}`);
  const hasAmount = input.amount != null;
  const beneficiary = tlv('00', input.bin) + tlv('01', input.accountNumber);
  const merchant =
    tlv('00', NAPAS_GUID) + tlv('01', beneficiary) + tlv('02', input.service === 'card' ? 'QRIBFTTC' : 'QRIBFTTA');
  let s =
    tlv('00', '01') +
    tlv('01', hasAmount ? '12' : '11') +
    tlv('38', merchant) +
    tlv('53', '704') +
    (hasAmount ? tlv('54', String(input.amount)) : '') +
    tlv('58', 'VN');
  if (input.message) s += tlv('62', tlv('08', input.message));
  s += '6304';
  return s + crc16ccitt(s).toString(16).toUpperCase().padStart(4, '0');
}

/** Phân tích chuỗi TLV (một cấp) — dùng để hiển thị/kiểm tra. */
export function parseTlv(s: string): { id: string; value: string }[] {
  const out: { id: string; value: string }[] = [];
  let i = 0;
  while (i < s.length) {
    const id = s.slice(i, i + 2);
    const len = Number(s.slice(i + 2, i + 4));
    if (!/^\d{2}$/.test(id) || !Number.isInteger(len) || i + 4 + len > s.length) throw new Error('TLV hỏng');
    out.push({ id, value: s.slice(i + 4, i + 4 + len) });
    i += 4 + len;
  }
  return out;
}

/** Kiểm tra CRC của một payload hoàn chỉnh. */
export function verifyCrc(payload: string): boolean {
  if (payload.length < 8 || payload.slice(-8, -4) !== '6304') return false;
  const body = payload.slice(0, -4);
  return crc16ccitt(body).toString(16).toUpperCase().padStart(4, '0') === payload.slice(-4).toUpperCase();
}
