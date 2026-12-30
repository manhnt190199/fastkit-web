/** Công cụ nhóm "calc" — bảng nạp component (gộp vào LOADERS trong ../loaders.ts). */
import type { Loader } from '../loaders';

export const LOADERS_CALC: Record<string, Loader> = {
  'percentage-calculator': () => import('../calculator/percentage-calculator/Tool'),
  'loan-calculator': () => import('../calculator/loan-calculator/Tool'),
  'savings-calculator': () => import('../calculator/savings-calculator/Tool'),
  'vat-calculator': () => import('../calculator/vat-calculator/Tool'),
  'discount-calculator': () => import('../calculator/discount-calculator/Tool'),
  'profit-calculator': () => import('../calculator/profit-calculator/Tool'),
  'age-calculator': () => import('../calculator/age-calculator/Tool'),
  'date-calculator': () => import('../calculator/date-calculator/Tool'),
  'unit-converter': () => import('../calculator/unit-converter/Tool'),
  'bmi-calculator': () => import('../calculator/bmi-calculator/Tool'),
  'gpa-calculator': () => import('../calculator/gpa-calculator/Tool'),
  'electricity-bill': () => import('../calculator/electricity-bill/Tool'),
  'split-bill': () => import('../calculator/split-bill/Tool'),
  'quote-generator': () => import('../calculator/quote-generator/Tool'),
  'qr-code-generator': () => import('../calculator/qr-code-generator/Tool'),
  'barcode-generator': () => import('../calculator/barcode-generator/Tool'),
  'random-picker': () => import('../calculator/random-picker/Tool'),
  'stopwatch-timer': () => import('../calculator/stopwatch-timer/Tool'),
};
