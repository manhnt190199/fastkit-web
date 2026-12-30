/** Logic thuần của công cụ đổi định dạng file nén (có test). */
import type { FileKind } from '@/tools/registry';
import { stripArchiveExt } from '@/lib/archive/names';

export type OutFormat = 'zip' | 'tgz';

/** Định dạng đích mặc định: biến thể "rar-zip"/"7z-zip" → ZIP; đầu vào ZIP → TAR.GZ; còn lại → ZIP. */
export function defaultOutput(variant: string | undefined, kind: FileKind | null): OutFormat {
  if (variant && variant.endsWith('-zip')) return 'zip';
  return kind === 'zip' ? 'tgz' : 'zip';
}

export function outputName(inputName: string, format: OutFormat): string {
  return `${stripArchiveExt(inputName)}.${format === 'zip' ? 'zip' : 'tar.gz'}`;
}

export const LEVELS = [
  { value: 1, key: 'fast' },
  { value: 6, key: 'normal' },
  { value: 9, key: 'max' },
] as const;
