import { describe, expect, it } from 'vitest';
import { COPY_AUDIO, COPY_VIDEO, DEFAULTS, PREFER_AUDIO, PREFER_VIDEO, isFastPath, planTrack, sanitize, videoMustTranscode, videoPreference } from './logic';

describe('video-converter logic', () => {
  it('sanitize', () => {
    expect(sanitize(null)).toEqual(DEFAULTS);
    expect(sanitize({ format: 'webm', res: 720, quality: 'low', compat: true })).toEqual({
      format: 'webm',
      res: 720,
      quality: 'low',
      compat: true,
    });
    expect(sanitize({ format: 'avi', res: 360, quality: 'ultra' })).toEqual(DEFAULTS);
  });

  it('iPhone MOV (HEVC + AAC) → MP4 is a remux', () => {
    const o = { ...DEFAULTS, format: 'mp4' as const };
    const v = planTrack('hevc', COPY_VIDEO.mp4, PREFER_VIDEO.mp4, [], videoMustTranscode('hevc', 1920, 1080, o));
    const a = planTrack('aac', COPY_AUDIO.mp4, ['aac'], [], false);
    expect(v).toEqual({ action: 'copy' });
    expect(isFastPath(v, a)).toBe(true);
  });

  it('WebM (VP9 + Opus) → MP4 re-encodes video to H.264 when possible', () => {
    const v = planTrack('vp9', COPY_VIDEO.mp4, PREFER_VIDEO.mp4, ['avc', 'vp9'], false, true);
    expect(v).toEqual({ action: 'transcode', codec: 'avc' });
    // Opus → AAC để MP4 phát được ở mọi nơi; không có AAC thì MP3 (LAME); không có gì thì chép thẳng.
    expect(planTrack('opus', COPY_AUDIO.mp4, PREFER_AUDIO.mp4, ['aac'], false, true)).toEqual({ action: 'transcode', codec: 'aac' });
    expect(planTrack('opus', COPY_AUDIO.mp4, PREFER_AUDIO.mp4, ['mp3'], false, true)).toEqual({ action: 'transcode', codec: 'mp3' });
    const a = planTrack('opus', COPY_AUDIO.mp4, PREFER_AUDIO.mp4, [], false, true);
    expect(a).toEqual({ action: 'copy' });
    expect(isFastPath(v, a)).toBe(false);
  });

  it('falls back to copying when no encoder exists but the container accepts the codec', () => {
    expect(planTrack('vp9', COPY_VIDEO.mp4, PREFER_VIDEO.mp4, [], false, true)).toEqual({ action: 'copy' });
    expect(planTrack('vp9', COPY_VIDEO.mp4, PREFER_VIDEO.mp4, [], true, true)).toEqual({ action: 'fail' });
    expect(planTrack('vorbis', COPY_AUDIO.mp4, ['aac'], [], false)).toEqual({ action: 'fail' });
  });

  it('downscale and compat force transcoding', () => {
    const o = { ...DEFAULTS, res: 720 };
    expect(videoMustTranscode('avc', 1920, 1080, o)).toBe(true);
    expect(videoMustTranscode('avc', 1280, 720, o)).toBe(false);
    expect(videoMustTranscode('hevc', 1280, 720, { ...DEFAULTS, compat: true })).toBe(true);
    expect(videoMustTranscode('avc', 1280, 720, { ...DEFAULTS, compat: true })).toBe(false);
    expect(videoMustTranscode('vp9', 1280, 720, { ...DEFAULTS, format: 'webm', compat: true })).toBe(false);
    expect(videoPreference({ ...DEFAULTS, compat: true })).toEqual(['avc']);
    expect(videoPreference({ ...DEFAULTS, format: 'webm', compat: true })).toEqual(PREFER_VIDEO.webm);
  });

  it('H.264 source → WebM must transcode to VP9', () => {
    expect(planTrack('avc', COPY_VIDEO.webm, PREFER_VIDEO.webm, ['vp9', 'vp8'], false, false)).toEqual({
      action: 'transcode',
      codec: 'vp9',
    });
  });
});
