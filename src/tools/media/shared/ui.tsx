/** Chuỗi + thành phần giao diện dùng chung cho nhóm công cụ âm thanh & video. */
import { useEffect, useState } from 'preact/hooks';
import type { Locale } from '@/tools/registry';
import { describeError } from '@/ui/errors';
import { Icon } from '@/ui/Icon';
import { t, fmt } from '@/i18n';
import { formatBytes } from '@/lib/format';
import { MediaError, type MediaInfo } from './media';
import { MEDIA_LIMITS, channelsLabel, codecLabel, formatDuration, formatSampleRate } from './logic';

export const MEDIA_T = {
  vi: {
    reading: 'Đang đọc thông tin file…',
    noVideoInfo: 'không có hình',
    noAudioInfo: 'không có âm thanh',
    privacy: 'File được xử lý ngay trên thiết bị của bạn, không tải lên máy chủ nào.',
    bigFile:
      'File lớn ({size}): kết quả được giữ trong bộ nhớ trình duyệt cho tới khi tải về. Hãy đóng bớt tab khác; trên điện thoại nên dùng file nhỏ hơn.',
    cancelled: 'Đã dừng.',
    errors: {
      unreadable: 'Không đọc được file này. File có thể bị hỏng hoặc dùng định dạng chưa được hỗ trợ.',
      noAudio: 'File này không có luồng âm thanh nào để xử lý.',
      noVideo: 'File này không có luồng video nào để xử lý.',
      undecodable:
        'Trình duyệt này không giải mã được codec {codec} trong file. Hãy thử Chrome hoặc Edge bản mới trên máy tính, hoặc đổi file sang định dạng phổ biến hơn.',
      undecodableNoCodec:
        'Trình duyệt này không giải mã được dữ liệu trong file. Hãy thử Chrome hoặc Edge bản mới trên máy tính.',
      noEncoder:
        'Trình duyệt này chưa có bộ mã hoá {codec}. Hãy chọn định dạng khác, hoặc dùng Chrome, Edge, Firefox hay Safari bản mới.',
      noEncoderNoCodec:
        'Trình duyệt này chưa có bộ mã hoá cho định dạng đã chọn. Hãy chọn định dạng khác, hoặc dùng Chrome, Edge, Firefox hay Safari bản mới.',
      webcodecs:
        'Trình duyệt này chưa hỗ trợ xử lý âm thanh/video (WebCodecs). Hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới.',
    },
  },
  en: {
    reading: 'Reading file info…',
    noVideoInfo: 'no video',
    noAudioInfo: 'no audio',
    privacy: 'Files are processed on your device and never uploaded to any server.',
    bigFile:
      'Large file ({size}): the result is kept in browser memory until you download it. Close other tabs; on a phone, smaller files work better.',
    cancelled: 'Stopped.',
    errors: {
      unreadable: "This file can't be read. It may be damaged or use a format that isn't supported.",
      noAudio: 'This file has no audio stream to process.',
      noVideo: 'This file has no video stream to process.',
      undecodable:
        "This browser can't decode the {codec} codec in this file. Try a recent Chrome or Edge on a computer, or convert the file to a more common format first.",
      undecodableNoCodec: "This browser can't decode the data in this file. Try a recent Chrome or Edge on a computer.",
      noEncoder:
        "This browser has no {codec} encoder. Pick another format, or use a recent Chrome, Edge, Firefox or Safari.",
      noEncoderNoCodec:
        "This browser has no encoder for the selected format. Pick another format, or use a recent Chrome, Edge, Firefox or Safari.",
      webcodecs:
        "This browser doesn't support audio/video processing (WebCodecs). Use a recent Chrome, Edge, Firefox or Safari.",
    },
  },
} as const;

/** Thông báo lỗi dễ hiểu cho người dùng (null khi người dùng tự huỷ). */
export function describeMediaError(e: unknown, locale: Locale, name = ''): string | null {
  const E = MEDIA_T[locale].errors;
  if (e instanceof MediaError) {
    switch (e.code) {
      case 'aborted':
        return null;
      case 'undecodable':
        return e.detail && e.detail !== '?' ? fmt(E.undecodable, { codec: e.detail }) : E.undecodableNoCodec;
      case 'noEncoder':
        return e.detail ? fmt(E.noEncoder, { codec: e.detail }) : E.noEncoderNoCodec;
      default:
        return E[e.code];
    }
  }
  const msg = String((e as { message?: string })?.message ?? '');
  // Lỗi WebCodecs khi giải mã/mã hoá (EncodingError, NotSupportedError…)
  if (/NotSupported|not supported|unsupported config/i.test(msg)) return E.noEncoderNoCodec;
  if (/Decoding error|decode/i.test(msg)) return E.undecodableNoCodec;
  return describeError(e, t(locale).ui, name);
}

/** Dòng mô tả ngắn: "3:25 · H.264 1920×1080 · AAC stereo 48 kHz". */
export function mediaSummary(info: MediaInfo, locale: Locale, opts: { video?: boolean } = {}): string {
  const L = MEDIA_T[locale];
  const parts: string[] = [];
  if (info.duration != null) parts.push(formatDuration(info.duration));
  if (opts.video !== false) {
    if (info.video) parts.push(`${codecLabel(info.video.codec)} ${info.video.width}×${info.video.height}`);
    else if (opts.video) parts.push(L.noVideoInfo);
  }
  if (info.audio)
    parts.push(
      `${codecLabel(info.audio.codec)} ${channelsLabel(info.audio.channels, locale)} ${formatSampleRate(info.audio.sampleRate, locale)}`,
    );
  else parts.push(L.noAudioInfo);
  return parts.join(' · ');
}

/** Thẻ thông tin file media đang mở. */
export function MediaInfoCard(props: {
  locale: Locale;
  name: string;
  size: number;
  info: MediaInfo | null;
  loading?: boolean;
  onRemove?: () => void;
  removeLabel?: string;
}) {
  const { locale, info } = props;
  const L = MEDIA_T[locale];
  return (
    <div class="card flex items-center gap-3 p-3">
      <span class="bg-primary-soft text-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-lg">
        <Icon name={info?.video ? 'md-video' : 'md-audio'} />
      </span>
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold" title={props.name}>
          {props.name}
        </p>
        <p class="text-muted text-sm">
          {formatBytes(props.size, locale)}
          {info ? ` · ${info.container} · ${mediaSummary(info, locale, { video: true })}` : props.loading ? ` · ${L.reading}` : ''}
        </p>
      </div>
      {props.onRemove && (
        <button type="button" class="btn-icon" onClick={props.onRemove} aria-label={`${props.removeLabel ?? t(locale).ui.remove}: ${props.name}`}>
          <Icon name="x" />
        </button>
      )}
    </div>
  );
}

/** Cảnh báo bộ nhớ cho file lớn. */
export function BigFileNote({ size, locale }: { size: number; locale: Locale }) {
  if (size < MEDIA_LIMITS.warnBytes) return null;
  return (
    <p class="alert-warning">
      <Icon name="alert" class="mt-0.5 shrink-0" />
      <span>{fmt(MEDIA_T[locale].bigFile, { size: formatBytes(size, locale) })}</span>
    </p>
  );
}

/** Object URL cho một Blob (xem trước <audio>/<video>), tự thu hồi khi đổi Blob hoặc rời trang. */
export function useObjectUrl(blob: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}
