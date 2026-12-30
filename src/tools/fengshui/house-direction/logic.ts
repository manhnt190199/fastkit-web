import { DIRECTIONS, type Direction, type Star } from '@/lib/fengshui/kua';

/** Độ la bàn (0 = Bắc, theo chiều kim đồng hồ) → 1 trong 8 hướng, mỗi hướng ±22,5° quanh tâm (337,5–22,5 là Bắc). */
export function degToDirection(deg: number): Direction {
  const d = ((deg % 360) + 360) % 360;
  return DIRECTIONS[Math.floor(((d + 22.5) % 360) / 45)]!;
}

/** Đọc chuỗi độ người dùng nhập ("135", "112,5"); null nếu không hợp lệ. */
export function parseDeg(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return n >= 0 && n < 360 ? n : null;
}

/** Ý nghĩa và cách dùng từng sao (tự viết, theo quan niệm bát trạch phổ biến). */
export const STAR_INFO: Record<Star, { meaning: string; use: string }> = {
  sinhKhi: {
    meaning: 'Được xem là hướng tốt nhất: vượng khí, tài lộc, năng động.',
    use: 'Cửa chính, hướng ngồi nhìn ra của bàn làm việc, quầy thu ngân.',
  },
  thienY: {
    meaning: 'Sức khoẻ, được quý nhân giúp đỡ.',
    use: 'Hướng giường ngủ, phòng người lớn tuổi hoặc người cần dưỡng sức.',
  },
  dienNien: {
    meaning: 'Hoà thuận, bền vững trong hôn nhân và các mối quan hệ.',
    use: 'Phòng ngủ vợ chồng, phòng khách, nơi tiếp khách.',
  },
  phucVi: {
    meaning: 'Bình yên, ổn định, giúp tinh thần sáng suốt.',
    use: 'Bàn thờ, bàn học, góc đọc sách, thiền.',
  },
  tuyetMenh: {
    meaning: 'Được xem là hướng xấu nhất theo bát trạch.',
    use: 'Nhà vệ sinh, kho; có thể đặt bếp ở phương này nhưng quay miệng bếp về hướng tốt ("tọa hung hướng cát").',
  },
  nguQuy: {
    meaning: 'Xấu: dễ thị phi, hao tán, bất an.',
    use: 'Nhà vệ sinh, kho, vị trí đặt bếp theo nguyên tắc "tọa hung hướng cát".',
  },
  lucSat: {
    meaning: 'Xấu: dễ bất hoà, tranh cãi.',
    use: 'Nhà vệ sinh, kho, phòng giặt.',
  },
  hoaHai: {
    meaning: 'Xấu nhẹ nhất trong bốn hướng xấu: dễ vướng rắc rối nhỏ.',
    use: 'Nhà vệ sinh, kho, chỗ để xe.',
  },
};
