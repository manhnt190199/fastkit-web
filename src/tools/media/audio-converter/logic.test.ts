import { describe, expect, it } from 'vitest';
import { clampBitrate, pickChannels, pickSampleRate, planAudio, sanitize, DEFAULTS } from './logic';

describe('audio-converter logic', () => {
  it('sanitize falls back to defaults and clamps bitrate', () => {
    expect(sanitize(null)).toEqual(DEFAULTS);
    expect(sanitize({ format: 'exe', bitrate: 'x' })).toEqual(DEFAULTS);
    expect(sanitize({ format: 'ogg', bitrate: 320 }).bitrate).toBe(256);
    expect(sanitize({ format: 'mp3', bitrate: 200, mono: true, sampleRate: 44100 })).toEqual({
      format: 'mp3',
      bitrate: 192,
      mono: true,
      sampleRate: 44100,
    });
    expect(sanitize({ sampleRate: 96000 }).sampleRate).toBe(0);
  });

  it('clampBitrate picks the nearest allowed value', () => {
    expect(clampBitrate('mp3', 330)).toBe(320);
    expect(clampBitrate('m4a', 320)).toBe(256);
    expect(clampBitrate('ogg', 10)).toBe(64);
    expect(clampBitrate('wav', 999)).toBe(999);
  });

  it('pickSampleRate respects encoder constraints', () => {
    expect(pickSampleRate('ogg', 44100, 0)).toBe(48000);
    expect(pickSampleRate('mp3', 96000, 0)).toBe(48000);
    expect(pickSampleRate('mp3', 44100, 0)).toBe(44100);
    expect(pickSampleRate('mp3', 44100, 48000)).toBe(48000);
    expect(pickSampleRate('m4a', 37800, 0)).toBe(44100);
    expect(pickSampleRate('wav', 96000, 0)).toBe(96000);
    expect(pickSampleRate('wav', 0, 0)).toBe(48000);
  });

  it('pickChannels', () => {
    expect(pickChannels('mp3', 6, false)).toBe(2);
    expect(pickChannels('wav', 6, false)).toBe(6);
    expect(pickChannels('flac', 2, true)).toBe(1);
    expect(pickChannels('ogg', 0, false)).toBe(2);
  });

  it('planAudio copies AAC from .aac into M4A without re-encoding', () => {
    const p = planAudio({ kind: 'aac', codec: 'aac', channels: 2, sampleRate: 44100 }, { ...DEFAULTS, format: 'm4a' });
    expect(p.copy).toBe(true);
    expect(p.codec).toBe('aac');
  });

  it('planAudio re-encodes same-format conversions and option changes', () => {
    const base = { kind: 'mp3' as const, codec: 'mp3', channels: 2, sampleRate: 44100 };
    expect(planAudio(base, { ...DEFAULTS, format: 'mp3', bitrate: 128 })).toMatchObject({ copy: false, bitrate: 128_000 });
    // MP3 trong WebM? (không có) — Opus trong WebM → OGG: chép thẳng
    expect(planAudio({ kind: 'webm', codec: 'opus', channels: 2, sampleRate: 48000 }, { ...DEFAULTS, format: 'ogg' }).copy).toBe(true);
    // Mono → phải mã hoá lại
    expect(planAudio({ kind: 'webm', codec: 'opus', channels: 2, sampleRate: 48000 }, { ...DEFAULTS, format: 'ogg', mono: true }).copy).toBe(false);
    // M4A → MP3
    const m = planAudio({ kind: 'm4a', codec: 'aac', channels: 2, sampleRate: 44100 }, { ...DEFAULTS, format: 'mp3', bitrate: 192 });
    expect(m).toEqual({ codec: 'mp3', numberOfChannels: 2, sampleRate: 44100, bitrate: 192_000, copy: false });
    // WAV: không có bitrate
    expect(planAudio(base, { ...DEFAULTS, format: 'wav' }).bitrate).toBeUndefined();
  });
});
