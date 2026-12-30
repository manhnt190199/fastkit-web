import { describe, expect, it } from 'vitest';
import {
  channelsLabel,
  codecLabel,
  even,
  formatDuration,
  formatSampleRate,
  outputName,
  scaleToShortSide,
  variantTarget,
} from './logic';

describe('media shared logic', () => {
  it('formatDuration', () => {
    expect(formatDuration(9.5)).toBe('0:09');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(3725.4)).toBe('1:02:05');
    expect(formatDuration(null)).toBe('–');
    expect(formatDuration(Number.NaN)).toBe('–');
    expect(formatDuration(-1)).toBe('–');
  });

  it('codecLabel', () => {
    expect(codecLabel('avc')).toBe('H.264');
    expect(codecLabel('hevc')).toBe('H.265 (HEVC)');
    expect(codecLabel('pcm-s16')).toBe('PCM');
    expect(codecLabel('xyz')).toBe('XYZ');
    expect(codecLabel(null)).toBe('?');
  });

  it('sample rate and channels labels', () => {
    expect(formatSampleRate(44100, 'vi')).toBe('44,1 kHz');
    expect(formatSampleRate(44100, 'en')).toBe('44.1 kHz');
    expect(formatSampleRate(48000, 'en')).toBe('48 kHz');
    expect(channelsLabel(1, 'vi')).toBe('mono');
    expect(channelsLabel(2, 'en')).toBe('stereo');
    expect(channelsLabel(6, 'vi')).toBe('6 kênh');
  });

  it('outputName replaces the extension and sanitizes', () => {
    expect(outputName('ghi am.m4a', 'mp3')).toBe('ghi am.mp3');
    expect(outputName('../../x/clip.final.mov', 'mp4')).toBe('clip.final.mp4');
    expect(outputName('', 'gif', 'video')).toBe('video.gif');
    expect(outputName('noext', 'wav')).toBe('noext.wav');
  });

  it('variantTarget', () => {
    expect(variantTarget('m4a-mp3', ['mp3', 'wav'] as const)).toBe('mp3');
    expect(variantTarget('mp4-gif', ['mp3'] as const)).toBeNull();
    expect(variantTarget(undefined, ['mp3'] as const)).toBeNull();
  });

  it('scaleToShortSide keeps aspect, even sides, never upscales', () => {
    expect(even(7)).toBe(6);
    expect(even(1)).toBe(2);
    expect(scaleToShortSide(1920, 1080, 720)).toEqual({ w: 1280, h: 720, scaled: true });
    // Video dọc 1080×1920 → 720p theo cạnh ngắn
    expect(scaleToShortSide(1080, 1920, 720)).toEqual({ w: 720, h: 1280, scaled: true });
    expect(scaleToShortSide(1280, 720, 1080)).toEqual({ w: 1280, h: 720, scaled: false });
    expect(scaleToShortSide(1919, 1081, 0)).toEqual({ w: 1918, h: 1080, scaled: false });
    const r = scaleToShortSide(3840, 1634, 480);
    expect(r.h).toBe(480);
    expect(r.w % 2).toBe(0);
  });
});
