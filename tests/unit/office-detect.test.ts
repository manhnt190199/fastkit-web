import { describe, expect, it } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { detectOffice, sniffFile } from '@/lib/security/magic-bytes';

const zip = (names: string[]) => zipSync(Object.fromEntries(names.map((n) => [n, strToU8('<x/>')])));
const utf16 = (s: string) => new Uint8Array(new Uint16Array([...s].map((c) => c.charCodeAt(0))).buffer);
const OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const ole = (stream: string) => {
  const b = new Uint8Array(4096);
  b.set(OLE);
  b.set(utf16(stream + '\0'), 1024);
  return b;
};

describe('nhận dạng file Office bằng nội dung, không theo đuôi', () => {
  it('docx / xlsx / pptx (ZIP)', async () => {
    const d = zip(['[Content_Types].xml', 'word/document.xml']);
    const x = zip(['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']);
    const p = zip(['[Content_Types].xml', 'ppt/presentation.xml', 'ppt/slides/slide1.xml']);
    expect(detectOffice(d, d)).toBe('docx');
    expect(detectOffice(x, x)).toBe('xlsx');
    expect(detectOffice(p, p)).toBe('pptx');
    expect(await sniffFile(new Blob([d]))).toBe('docx');
    expect(await sniffFile(new Blob([p]))).toBe('pptx');
  });

  it('ZIP thường → "zip" (không phải Office); ZIP lẫn nhiều loại Office → không nhận', async () => {
    expect(await sniffFile(new Blob([zip(['a.txt'])]))).toBe('zip');
    const mixed = zip(['word/document.xml', 'xl/workbook.xml']);
    expect(detectOffice(mixed, mixed)).toBeNull();
  });

  it('doc / xls / ppt (OLE)', async () => {
    expect(await sniffFile(new Blob([ole('WordDocument')]))).toBe('doc');
    expect(await sniffFile(new Blob([ole('Workbook')]))).toBe('xls');
    expect(await sniffFile(new Blob([ole('PowerPoint Document')]))).toBe('ppt');
    expect(await sniffFile(new Blob([ole('Khac')]))).toBeNull();
  });

  it('file lớn: chỉ đọc đầu + cuối, vẫn thấy danh mục ZIP ở cuối', async () => {
    const big = zipSync({ 'word/media/a.bin': new Uint8Array(900_000).map((_, i) => (i * 7919) & 255), 'word/document.xml': strToU8('<x/>') }, { level: 0 });
    expect(big.length).toBeGreaterThan(600_000);
    expect(await sniffFile(new Blob([big]))).toBe('docx');
  });
});
