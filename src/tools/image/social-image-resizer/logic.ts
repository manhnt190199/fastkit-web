/**
 * Đổi cỡ ảnh cho mạng xã hội: danh sách kích thước tham khảo + toán "vừa khung" (contain) và "lấp đầy" (cover
 * có điểm lấy nét kéo được). Kích thước các nền tảng có thể thay đổi theo thời gian; đây là cỡ phổ biến để tham khảo.
 */

export interface Preset {
  id: string;
  platform: string;
  name: { vi: string; en: string };
  w: number;
  h: number;
}

export const PRESETS: Preset[] = [
  { id: 'fb-post', platform: 'Facebook', name: { vi: 'Ảnh bài viết / chia sẻ link', en: 'Post / link share' }, w: 1200, h: 630 },
  { id: 'fb-cover', platform: 'Facebook', name: { vi: 'Ảnh bìa', en: 'Cover photo' }, w: 1640, h: 624 },
  { id: 'fb-avatar', platform: 'Facebook', name: { vi: 'Ảnh đại diện', en: 'Profile picture' }, w: 720, h: 720 },
  { id: 'ig-square', platform: 'Instagram', name: { vi: 'Bài vuông 1:1', en: 'Square post 1:1' }, w: 1080, h: 1080 },
  { id: 'ig-portrait', platform: 'Instagram', name: { vi: 'Bài dọc 4:5', en: 'Portrait post 4:5' }, w: 1080, h: 1350 },
  { id: 'ig-story', platform: 'Instagram', name: { vi: 'Story / Reels 9:16', en: 'Story / Reels 9:16' }, w: 1080, h: 1920 },
  { id: 'yt-thumb', platform: 'YouTube', name: { vi: 'Ảnh thumbnail', en: 'Thumbnail' }, w: 1280, h: 720 },
  { id: 'yt-banner', platform: 'YouTube', name: { vi: 'Ảnh bìa kênh', en: 'Channel banner' }, w: 2560, h: 1440 },
  { id: 'tiktok', platform: 'TikTok', name: { vi: 'Ảnh/video dọc 9:16', en: 'Vertical 9:16' }, w: 1080, h: 1920 },
  { id: 'li-post', platform: 'LinkedIn', name: { vi: 'Ảnh bài viết', en: 'Post image' }, w: 1200, h: 627 },
  { id: 'li-cover', platform: 'LinkedIn', name: { vi: 'Ảnh bìa cá nhân', en: 'Profile background' }, w: 1584, h: 396 },
  { id: 'x-post', platform: 'X', name: { vi: 'Ảnh bài đăng 16:9', en: 'Post image 16:9' }, w: 1600, h: 900 },
  { id: 'x-header', platform: 'X', name: { vi: 'Ảnh bìa 3:1', en: 'Header 3:1' }, w: 1500, h: 500 },
  { id: 'zalo-cover', platform: 'Zalo', name: { vi: 'Ảnh bìa 16:9', en: 'Cover 16:9' }, w: 1280, h: 720 },
];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** "Vừa khung": ảnh nguồn thu/phóng để nằm trọn trong khung đích, căn giữa. */
export function containRect(sw: number, sh: number, dw: number, dh: number): Rect {
  const k = Math.min(dw / sw, dh / sh);
  const w = sw * k;
  const h = sh * k;
  return { x: (dw - w) / 2, y: (dh - h) / 2, w, h };
}

/**
 * "Lấp đầy": vùng cắt trên ảnh nguồn có tỉ lệ bằng khung đích, lớn nhất có thể, tâm đặt gần điểm (fx, fy)
 * (0..1) nhất mà không ra ngoài ảnh.
 */
export function coverCrop(sw: number, sh: number, dw: number, dh: number, fx = 0.5, fy = 0.5): Rect {
  const target = dw / dh;
  let w = sw;
  let h = sw / target;
  if (h > sh) {
    h = sh;
    w = sh * target;
  }
  const x = Math.min(sw - w, Math.max(0, fx * sw - w / 2));
  const y = Math.min(sh - h, Math.max(0, fy * sh - h / 2));
  return { x, y, w, h };
}

/** Kéo ảnh trong khung (chế độ lấp đầy): đổi điểm lấy nét theo quãng kéo trên màn hình. */
export function dragFocus(
  dxView: number,
  dyView: number,
  viewW: number,
  crop: Rect,
  sw: number,
  sh: number,
): { x: number; y: number } {
  const k = crop.w / viewW; // px nguồn trên mỗi px màn hình
  // Tính từ tâm vùng cắt hợp lệ hiện tại (không phải điểm lấy nét cũ) → không bị "kẹt" khi đã chạm mép
  const cx = (crop.x + crop.w / 2 - dxView * k) / sw;
  const cy = (crop.y + crop.h / 2 - dyView * k) / sh;
  return { x: Math.min(1, Math.max(0, cx)), y: Math.min(1, Math.max(0, cy)) };
}

/** Kích thước tuỳ chỉnh hợp lệ (16..8000). */
export const clampSize = (v: number) => Math.max(16, Math.min(8000, Math.round(v) || 16));
