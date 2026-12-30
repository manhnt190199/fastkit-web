/** Công cụ nhóm "Phong thủy" — bảng nạp component (gộp vào LOADERS trong ../loaders.ts). */
import type { Loader } from '../loaders';

export const LOADERS_FENGSHUI: Record<string, Loader> = {
  'good-day': () => import('../fengshui/good-day/Tool'),
  'auspicious-date-finder': () => import('../fengshui/auspicious-date-finder/Tool'),
  'tu-vi-chart': () => import('../fengshui/tu-vi-chart/Tool'),
  'life-element': () => import('../fengshui/life-element/Tool'),
  'house-direction': () => import('../fengshui/house-direction/Tool'),
  'house-building-age': () => import('../fengshui/house-building-age/Tool'),
  'couple-compatibility': () => import('../fengshui/couple-compatibility/Tool'),
  'license-plate': () => import('../fengshui/license-plate/Tool'),
  'phone-number-fengshui': () => import('../fengshui/phone-number-fengshui/Tool'),
  numerology: () => import('../fengshui/numerology/Tool'),
};
