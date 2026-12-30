import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { OutputBox, TextInput } from '@/lib/text/ui';
import { usePersisted } from '@/lib/textdev-kit/persist';
import { looksLikeMorse, morseToText, schedule, textToMorse, unitSeconds } from './logic';

const T = {
  vi: {
    direction: 'Chiều chuyển đổi',
    auto: 'Tự nhận biết',
    toMorse: 'Chữ → Morse',
    toText: 'Morse → Chữ',
    inputText: 'Văn bản hoặc mã Morse',
    placeholderText: 'Nhập chữ (VD: SOS) hoặc mã Morse (VD: ... --- ...)',
    detectedMorse: 'Đang hiểu đầu vào là mã Morse → dịch ra chữ.',
    detectedText: 'Đang hiểu đầu vào là chữ → dịch sang Morse.',
    outMorse: 'Mã Morse',
    outText: 'Chữ đã giải mã',
    accents:
      'Mã Morse quốc tế không có chữ cái có dấu, nên tiếng Việt đã được bỏ dấu trước khi dịch (VD: “Việt” → “VIET”, “đ” → “D”).',
    unknownChars: 'Bỏ qua ký tự không có trong bảng Morse: {list}',
    unknownCodes: 'Không nhận ra mã: {list} (hiển thị là �).',
    sound: 'Phát âm thanh',
    play: 'Phát',
    stop: 'Dừng',
    wpm: 'Tốc độ: {n} từ/phút',
    freq: 'Cao độ: {n} Hz',
    noAudio: 'Trình duyệt không hỗ trợ phát âm thanh (Web Audio).',
    swap: 'Dùng kết quả làm đầu vào',
    file: 'ma-morse.txt',
    fileText: 'giai-ma-morse.txt',
    tip: 'Chữ cách nhau một dấu cách, từ cách nhau bằng “/”. Chấm “.”, gạch “-” (cũng nhận •, −, _).',
  },
  en: {
    direction: 'Direction',
    auto: 'Auto-detect',
    toMorse: 'Text → Morse',
    toText: 'Morse → Text',
    inputText: 'Text or Morse code',
    placeholderText: 'Type text (e.g. SOS) or Morse code (e.g. ... --- ...)',
    detectedMorse: 'Input looks like Morse code → translating to text.',
    detectedText: 'Input looks like text → translating to Morse.',
    outMorse: 'Morse code',
    outText: 'Decoded text',
    accents:
      'International Morse has no accented letters, so accents were removed before translating (e.g. “é” → “E”, “đ” → “D”).',
    unknownChars: 'Skipped characters that have no Morse code: {list}',
    unknownCodes: 'Unknown codes: {list} (shown as �).',
    sound: 'Play sound',
    play: 'Play',
    stop: 'Stop',
    wpm: 'Speed: {n} WPM',
    freq: 'Pitch: {n} Hz',
    noAudio: 'Your browser cannot play audio (Web Audio is not supported).',
    swap: 'Use result as input',
    file: 'morse-code.txt',
    fileText: 'decoded-morse.txt',
    tip: 'Letters are separated by a space and words by “/”. Use “.” for dots and “-” for dashes (•, − and _ work too).',
  },
} as const;

type Dir = 'auto' | 'toMorse' | 'toText';
const DIRS: readonly Dir[] = ['auto', 'toMorse', 'toText'];
const MAX_CHARS = 20_000;

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const [opts, set] = usePersisted('morse-code:opts', { dir: 'auto' as Dir, wpm: 15, freq: 600 }, { dir: DIRS });
  const [text, setText] = useState('');
  const [playing, setPlaying] = useState(false);
  const [audioErr, setAudioErr] = useState<string | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const decode = opts.dir === 'toText' || (opts.dir === 'auto' && looksLikeMorse(text));
  const enc = !decode && text ? textToMorse(text) : null;
  const dec = decode && text ? morseToText(text) : null;
  const output = enc ? enc.morse : dec ? dec.text : '';
  const morse = decode ? text : output;

  const stop = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    const ctx = ctxRef.current;
    ctxRef.current = null;
    if (ctx) void ctx.close().catch(() => undefined);
    setPlaying(false);
  };

  useEffect(() => stop, []);

  const play = () => {
    stop();
    setAudioErr(null);
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return setAudioErr(L.noAudio);
    const { tones, total } = schedule(morse);
    if (!tones.length) return;
    try {
      const ctx = new AC();
      ctxRef.current = ctx;
      const unit = unitSeconds(Math.min(40, Math.max(5, opts.wpm)));
      const t0 = ctx.currentTime + 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = Math.min(1200, Math.max(300, opts.freq));
      gain.gain.setValueAtTime(0, ctx.currentTime);
      const ramp = Math.min(0.005, unit / 4);
      for (const tone of tones) {
        const s = t0 + tone.start * unit;
        const e = s + tone.length * unit;
        gain.gain.setValueAtTime(0, s);
        gain.gain.linearRampToValueAtTime(0.5, s + ramp);
        gain.gain.setValueAtTime(0.5, e - ramp);
        gain.gain.linearRampToValueAtTime(0, e);
      }
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + total * unit + 0.05);
      setPlaying(true);
      timerRef.current = setTimeout(stop, (total * unit + 0.4) * 1000);
    } catch {
      stop();
      setAudioErr(L.noAudio);
    }
  };

  return (
    <div class="space-y-5">
      <div class="seg" role="group" aria-label={L.direction}>
        {DIRS.map((d) => (
          <button key={d} type="button" aria-pressed={opts.dir === d} onClick={() => set('dir', d)}>
            {L[d]}
          </button>
        ))}
      </div>
      <TextInput
        id="morse-input"
        label={L.inputText}
        value={text}
        onChange={(v) => {
          stop();
          setText(v);
        }}
        locale={locale}
        rows={6}
        maxChars={MAX_CHARS}
        placeholder={L.placeholderText}
      />
      <p class="hint">{L.tip}</p>
      <div aria-live="polite" class="space-y-2">
        {opts.dir === 'auto' && text.trim() && (
          <p class="text-sm">{decode ? L.detectedMorse : L.detectedText}</p>
        )}
        {enc?.hadAccents && <p class="alert-info">{L.accents}</p>}
        {enc && enc.unknown.length > 0 && (
          <p class="alert-warning break-all">{fmt(L.unknownChars, { list: enc.unknown.join(' ') })}</p>
        )}
        {dec && dec.unknown.length > 0 && (
          <p class="alert-warning break-all">{fmt(L.unknownCodes, { list: dec.unknown.slice(0, 20).join('  ') })}</p>
        )}
      </div>
      <OutputBox
        id="morse-output"
        label={decode ? L.outText : L.outMorse}
        value={output}
        locale={locale}
        filename={decode ? L.fileText : L.file}
        rows={6}
        extra={
          <button
            type="button"
            class="btn-ghost"
            disabled={!output}
            onClick={() => {
              stop();
              setText(output);
              if (opts.dir !== 'auto') set('dir', decode ? 'toMorse' : 'toText');
            }}
          >
            <Icon name="refresh" />
            {L.swap}
          </button>
        }
      />

      <section class="card space-y-3 p-4">
        <h2 class="text-lg font-semibold">{L.sound}</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="morse-wpm" class="label">
              {fmt(L.wpm, { n: opts.wpm })}
            </label>
            <input
              id="morse-wpm"
              type="range"
              min={5}
              max={40}
              step={1}
              class="w-full"
              value={opts.wpm}
              onInput={(e) => set('wpm', Number(e.currentTarget.value))}
            />
          </div>
          <div>
            <label for="morse-freq" class="label">
              {fmt(L.freq, { n: opts.freq })}
            </label>
            <input
              id="morse-freq"
              type="range"
              min={300}
              max={1200}
              step={10}
              class="w-full"
              value={opts.freq}
              onInput={(e) => set('freq', Number(e.currentTarget.value))}
            />
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-primary" disabled={!morse.trim() || playing} onClick={play}>
            {L.play}
          </button>
          <button type="button" class="btn-secondary" disabled={!playing} onClick={stop}>
            <Icon name="x" />
            {L.stop}
          </button>
        </div>
        <ErrorMessage messages={audioErr} />
      </section>
    </div>
  );
}
