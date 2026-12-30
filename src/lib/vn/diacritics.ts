/**
 * Bỏ dấu tiếng Việt (và dấu Latin nói chung).
 * Hỗ trợ cả Unicode dựng sẵn (NFC) lẫn tổ hợp (NFD): chuẩn hoá NFD → bỏ dấu kết hợp
 * (U+0300–U+036F) → đ/Đ → d/D → chuẩn hoá NFC lại (để chữ Hàn, chữ Nhật… đã bị tách
 * khi NFD được ghép lại nguyên vẹn).
 */

export type CaseMode = 'keep' | 'lower' | 'upper';

/** 134 ký tự có dấu tiếng Việt (67 thường + 67 hoa) — dùng cho test và tham chiếu. */
export const VI_LOWER_ACCENTED =
  'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ';
export const VI_UPPER_ACCENTED = VI_LOWER_ACCENTED.toUpperCase();

const COMBINING = /[̀-ͯ]/g;

export function removeAccents(text: string, caseMode: CaseMode = 'keep'): string {
  let s = text
    .normalize('NFD')
    .replace(COMBINING, '')
    .replace(/đ/g, 'd')
    .replace(/[ĐÐ]/g, 'D') // Ð (U+00D0, chữ Eth) hay bị gõ nhầm thay cho Đ
    .normalize('NFC');
  if (caseMode === 'lower') s = s.toLowerCase();
  else if (caseMode === 'upper') s = s.toUpperCase();
  return s;
}

/** Văn bản có chứa chữ cái tiếng Việt có dấu không? */
export function hasVietnameseAccents(text: string): boolean {
  return /[̀-ͯđĐăĂơƠưƯâÂêÊôÔÀ-ÃÈ-ÊÌÍÒ-ÕÙÚÝà-ãè-êìíò-õùúýĨĩŨũẠ-ỹ]/.test(
    text,
  );
}
