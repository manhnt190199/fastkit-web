import { describe, expect, it } from 'vitest';
import { DEFAULTS, GifStream, MAX_FRAMES, clampClip, frameDelayMs, frameTimes, gifDims, maxDurationFor, sanitize } from './logic';

describe('video-to-gif logic', () => {
  it('maxDurationFor caps total frames', () => {
    expect(maxDurationFor(5)).toBe(30);
    expect(maxDurationFor(10)).toBe(30);
    expect(maxDurationFor(15)).toBe(20);
    expect(maxDurationFor(20)).toBe(15);
    for (const f of [5, 8, 10, 12, 15, 20]) expect(maxDurationFor(f) * f).toBeLessThanOrEqual(MAX_FRAMES);
  });

  it('sanitize', () => {
    expect(sanitize(null)).toEqual(DEFAULTS);
    expect(sanitize({ fps: 20, width: 720, duration: 60 })).toEqual({ fps: 20, width: 720, duration: 15 });
    expect(sanitize({ fps: 7, width: 1000, duration: 0 })).toEqual({ fps: 10, width: 480, duration: 0.5 });
  });

  it('clampClip keeps the clip inside the video', () => {
    expect(clampClip(2, 5, 10, 60)).toEqual({ start: 2, duration: 5 });
    expect(clampClip(58, 5, 10, 60)).toEqual({ start: 58, duration: 2 });
    expect(clampClip(100, 5, 10, 60)).toEqual({ start: 59.5, duration: 0.5 });
    expect(clampClip(-3, 50, 20, null)).toEqual({ start: 0, duration: 15 });
    expect(clampClip(0, 5, 10, 0.3)).toEqual({ start: 0, duration: 0.3 });
  });

  it('frameTimes', () => {
    expect(frameTimes(1, 0.5, 10)).toEqual([1, 1.1, 1.2, 1.3, 1.4]);
    expect(frameTimes(0, 100, 20)).toHaveLength(MAX_FRAMES);
    expect(frameTimes(0, 0.01, 5)).toEqual([0]);
  });

  it('gifDims never upscales and keeps aspect', () => {
    expect(gifDims(1920, 1080, 480)).toEqual({ w: 480, h: 270 });
    expect(gifDims(320, 240, 640)).toEqual({ w: 320, h: 240 });
    expect(gifDims(1080, 1920, 240)).toEqual({ w: 240, h: 427 });
    expect(gifDims(0, 0, 320)).toEqual({ w: 320, h: 180 });
  });

  it('frameDelayMs rounds to GIF centiseconds', () => {
    expect(frameDelayMs(10)).toBe(100);
    expect(frameDelayMs(15)).toBe(70);
    expect(frameDelayMs(20)).toBe(50);
    expect(frameDelayMs(5)).toBe(200);
  });

  it('GifStream encodes frames into a valid GIF', () => {
    const w = 4;
    const h = 3;
    const s = new GifStream(w, h, 100);
    const red = new Uint8Array(w * h * 4).map((_, i) => (i % 4 === 0 || i % 4 === 3 ? 255 : 0));
    const blue = new Uint8Array(w * h * 4).map((_, i) => (i % 4 === 2 || i % 4 === 3 ? 255 : 0));
    s.addFrame(red);
    s.addFrame(blue);
    expect(s.frames).toBe(2);
    const out = s.finish();
    expect(String.fromCharCode(...out.subarray(0, 6))).toBe('GIF89a');
    expect(out[out.length - 1]).toBe(0x3b);
    expect(() => s.addFrame(new Uint8Array(3))).toThrow();
    expect(() => new GifStream(2, 2, 100).finish()).toThrow();
  });
});
