/** Nhận dạng magic bytes cho âm thanh, video, file nén, font, EPUB (đợt công cụ 2026-12-09). */
import { describe, expect, it } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { detectKind, sniffFile } from '@/lib/security/magic-bytes';

const bytes = (...parts: (number[] | string)[]) => {
  const out: number[] = [];
  for (const p of parts) out.push(...(typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p));
  const b = new Uint8Array(512);
  b.set(out.slice(0, 512));
  return b;
};
const ftyp = (major: string, ...compat: string[]) => {
  const size = 16 + compat.length * 4;
  return bytes([0, 0, 0, size], 'ftyp', major, [0, 0, 0, 0], compat.join(''));
};

describe('magic bytes: âm thanh / video', () => {
  it('MP4, M4A, MOV theo brand ftyp', () => {
    expect(detectKind(ftyp('isom', 'isom', 'iso2', 'avc1', 'mp41'))).toBe('mp4');
    expect(detectKind(ftyp('mp42', 'mp42', 'isom'))).toBe('mp4');
    expect(detectKind(ftyp('M4A ', 'M4A ', 'mp42', 'isom'))).toBe('m4a');
    expect(detectKind(ftyp('qt  ', 'qt  '))).toBe('mov');
    expect(detectKind(bytes([0, 0, 0, 8], 'wide'))).toBe('mov');
    // AVIF/HEIC vẫn là ảnh
    expect(detectKind(ftyp('avif', 'avif', 'mif1', 'miaf'))).toBe('avif');
    expect(detectKind(ftyp('heic', 'mif1', 'heic'))).toBe('heic');
  });
  it('WAV, FLAC, MP3 (ID3 và khung MPEG), AAC ADTS', () => {
    expect(detectKind(bytes('RIFF', [0, 0, 0, 0], 'WAVE'))).toBe('wav');
    expect(detectKind(bytes('RIFF', [0, 0, 0, 0], 'WEBP'))).toBe('webp');
    expect(detectKind(bytes('fLaC'))).toBe('flac');
    expect(detectKind(bytes('ID3', [4, 0]))).toBe('mp3');
    expect(detectKind(bytes([0xff, 0xfb, 0x90, 0x64]))).toBe('mp3');
    expect(detectKind(bytes([0xff, 0xf1, 0x50, 0x80]))).toBe('aac');
    expect(detectKind(bytes([0xff, 0xff, 0xff, 0xff]))).toBeNull();
  });
  it('Ogg: Opus và Vorbis', () => {
    expect(detectKind(bytes('OggS', [0, 2], new Array(22).fill(0), 'OpusHead'))).toBe('opus');
    expect(detectKind(bytes('OggS', [0, 2], new Array(22).fill(0), [1], 'vorbis'))).toBe('ogg');
    expect(detectKind(bytes('OggS', [0, 2], new Array(22).fill(0), [0x80], 'theora'))).toBeNull();
  });
  it('WebM và MKV theo DocType EBML', () => {
    expect(detectKind(bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82, 0x84], 'webm'))).toBe('webm');
    expect(detectKind(bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82, 0x88], 'matroska'))).toBe('mkv');
  });
});

describe('magic bytes: file nén, font', () => {
  it('RAR, 7Z, GZ, BZ2, XZ, TAR', () => {
    expect(detectKind(bytes('Rar!', [0x1a, 0x07, 0x01, 0x00]))).toBe('rar');
    expect(detectKind(bytes('Rar!', [0x1a, 0x07, 0x00]))).toBe('rar');
    expect(detectKind(bytes([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]))).toBe('7z');
    expect(detectKind(bytes([0x1f, 0x8b, 0x08]))).toBe('gz');
    expect(detectKind(bytes('BZh9'))).toBe('bz2');
    expect(detectKind(bytes([0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00]))).toBe('xz');
    expect(detectKind(bytes('file.txt', new Array(249).fill(0), 'ustar'))).toBe('tar');
  });
  it('TTF, OTF, WOFF, WOFF2', () => {
    expect(detectKind(bytes([0, 1, 0, 0, 0, 14]))).toBe('ttf');
    expect(detectKind(bytes('OTTO', [0, 12]))).toBe('otf');
    expect(detectKind(bytes('wOFF'))).toBe('woff');
    expect(detectKind(bytes('wOF2'))).toBe('woff2');
  });
});

describe('sniffFile: ZIP thường, EPUB, Office', () => {
  it('phân biệt zip / epub / docx', async () => {
    const plain = zipSync({ 'a.txt': strToU8('xin chào') });
    expect(await sniffFile(new Blob([plain]))).toBe('zip');
    const epub = zipSync({
      mimetype: [strToU8('application/epub+zip'), { level: 0 }],
      'META-INF/container.xml': strToU8('<container/>'),
    });
    expect(await sniffFile(new Blob([epub]))).toBe('epub');
    const docx = zipSync({ '[Content_Types].xml': strToU8('<Types/>'), 'word/document.xml': strToU8('<w:document/>') });
    expect(await sniffFile(new Blob([docx]))).toBe('docx');
  });
});
