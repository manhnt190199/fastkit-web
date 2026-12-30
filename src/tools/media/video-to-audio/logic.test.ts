import { describe, expect, it } from 'vitest';
import { DEFAULTS, estimateBytes, planExtract, sanitize } from './logic';

describe('video-to-audio logic', () => {
  it('sanitize', () => {
    expect(sanitize(undefined)).toEqual(DEFAULTS);
    expect(sanitize({ format: 'm4a', bitrate: 256 })).toEqual({ format: 'm4a', bitrate: 256 });
    expect(sanitize({ format: 'ogg', bitrate: 100 })).toEqual(DEFAULTS);
  });

  it('copies AAC into M4A (fast path)', () => {
    const p = planExtract({ codec: 'aac', channels: 2, sampleRate: 48000 }, { format: 'm4a', bitrate: 192 });
    expect(p.copy).toBe(true);
    expect(estimateBytes(p, 60)).toBeNull();
  });

  it('re-encodes Opus to M4A and caps AAC bitrate', () => {
    const p = planExtract({ codec: 'opus', channels: 2, sampleRate: 48000 }, { format: 'm4a', bitrate: 320 });
    expect(p).toMatchObject({ copy: false, codec: 'aac', bitrate: 256_000 });
  });

  it('MP3 from 5.1 AAC downmixes to stereo, odd sample rates are fixed', () => {
    const p = planExtract({ codec: 'aac', channels: 6, sampleRate: 96000 }, { format: 'mp3', bitrate: 192 });
    expect(p).toMatchObject({ copy: false, codec: 'mp3', numberOfChannels: 2, sampleRate: 48000, bitrate: 192_000 });
  });

  it('WAV estimate uses PCM 16-bit size', () => {
    const p = planExtract({ codec: 'aac', channels: 2, sampleRate: 48000 }, { format: 'wav', bitrate: 192 });
    expect(p.bitrate).toBeUndefined();
    expect(estimateBytes(p, 10)).toBe(10 * 48000 * 2 * 2);
    const m = planExtract({ codec: 'aac', channels: 2, sampleRate: 44100 }, { format: 'mp3', bitrate: 128 });
    expect(estimateBytes(m, 8)).toBe(128_000);
    expect(estimateBytes(m, null)).toBeNull();
  });
});
