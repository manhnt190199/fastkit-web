/** Công cụ nhóm "textdev" — bảng nạp component (gộp vào LOADERS trong ../loaders.ts). */
import type { Loader } from '../loaders';

export const LOADERS_TEXTDEV: Record<string, Loader> = {
  'text-cleaner': () => import('../text/text-cleaner/Tool'),
  'sort-lines': () => import('../text/sort-lines/Tool'),
  'find-replace': () => import('../text/find-replace/Tool'),
  'extract-data': () => import('../text/extract-data/Tool'),
  'line-tools': () => import('../text/line-tools/Tool'),
  'lorem-ipsum': () => import('../text/lorem-ipsum/Tool'),
  'fancy-text': () => import('../text/fancy-text/Tool'),
  'sms-counter': () => import('../text/sms-counter/Tool'),
  'morse-code': () => import('../text/morse-code/Tool'),
  'roman-numerals': () => import('../text/roman-numerals/Tool'),
  'hash-generator': () => import('../developer/hash-generator/Tool'),
  'jwt-decoder': () => import('../developer/jwt-decoder/Tool'),
  'timestamp-converter': () => import('../developer/timestamp-converter/Tool'),
  'regex-tester': () => import('../developer/regex-tester/Tool'),
  'json-csv': () => import('../developer/json-csv/Tool'),
  'yaml-json': () => import('../developer/yaml-json/Tool'),
  'sql-formatter': () => import('../developer/sql-formatter/Tool'),
  'xml-formatter': () => import('../developer/xml-formatter/Tool'),
  'html-entities': () => import('../developer/html-entities/Tool'),
  'number-base': () => import('../developer/number-base/Tool'),
  'color-converter': () => import('../developer/color-converter/Tool'),
  'cron-helper': () => import('../developer/cron-helper/Tool'),
};
