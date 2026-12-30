/** Góc xoay trang PDF hợp lệ. */
export type Angle = 0 | 90 | 180 | 270;

/**
 * Chuẩn hoá góc bất kỳ về 0/90/180/270 (làm tròn tới bội số 90 gần nhất, xử lý số âm).
 * VD: -90 → 270, 450 → 90, 360 → 0.
 */
export function normalizeAngle(deg: number): Angle {
  if (!Number.isFinite(deg)) return 0;
  const q = Math.round(deg / 90);
  return ((((q % 4) + 4) % 4) * 90) as Angle;
}

/** Cộng dồn góc hiện có của trang với góc xoay thêm. */
export function addRotation(current: number, delta: number): Angle {
  return normalizeAngle(normalizeAngle(current) + normalizeAngle(delta));
}
