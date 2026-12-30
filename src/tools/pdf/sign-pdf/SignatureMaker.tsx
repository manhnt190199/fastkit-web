/**
 * Tạo chữ ký: vẽ (canvas, nét mượt bằng đường cong bậc hai qua điểm giữa), gõ tên (font Nunito nghiêng),
 * hoặc tải ảnh lên (xoá nền trắng theo ngưỡng, cắt sát). Kết quả: PNG nền trong suốt.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Locale } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { canvasToPng, imageFileToPng, trimCanvas, type PngImage } from '@/lib/pdf-kit/image';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { RangeField, Seg } from '@/lib/pdf-kit/ui';
import { mid } from './logic';

const T = {
  vi: {
    mode: 'Cách tạo chữ ký',
    modes: { draw: 'Vẽ tay', type: 'Gõ tên', upload: 'Tải ảnh lên' },
    drawHint: 'Ký bằng chuột, bút cảm ứng hoặc ngón tay trong khung dưới đây.',
    canvas: 'Khung vẽ chữ ký',
    clear: 'Vẽ lại',
    ink: 'Màu mực',
    inks: { '#111827': 'Đen', '#1d4ed8': 'Xanh', '#b91c1c': 'Đỏ' },
    width: 'Độ dày nét',
    name: 'Họ tên',
    namePh: 'VD: Nguyễn Văn An',
    style: 'Kiểu chữ',
    styles: { italic: 'Nghiêng', bold: 'Đậm nghiêng', plain: 'Thường' },
    upload: 'Chọn ảnh chữ ký (chụp chữ ký trên giấy trắng)',
    threshold: 'Ngưỡng xoá nền trắng',
    thresholdHint: 'Kéo sang phải nếu nét chữ ký bị mất, sang trái nếu nền vẫn còn vệt xám.',
    use: 'Dùng chữ ký này',
    empty: 'Chưa có nét nào để tạo chữ ký.',
  },
  en: {
    mode: 'Create signature by',
    modes: { draw: 'Drawing', type: 'Typing', upload: 'Uploading' },
    drawHint: 'Sign with a mouse, stylus or finger in the box below.',
    canvas: 'Signature drawing area',
    clear: 'Clear',
    ink: 'Ink color',
    inks: { '#111827': 'Black', '#1d4ed8': 'Blue', '#b91c1c': 'Red' },
    width: 'Pen width',
    name: 'Your name',
    namePh: 'e.g. Jane Smith',
    style: 'Style',
    styles: { italic: 'Italic', bold: 'Bold italic', plain: 'Regular' },
    upload: 'Choose a signature image (signed on white paper)',
    threshold: 'White removal threshold',
    thresholdHint: 'Move right if strokes disappear, left if grey background remains.',
    use: 'Use this signature',
    empty: 'Nothing to make a signature from yet.',
  },
} as const;

type Mode = 'draw' | 'type' | 'upload';
type Pt = { x: number; y: number };
const INKS = ['#111827', '#1d4ed8', '#b91c1c'] as const;

export function SignatureMaker({ locale, toolId, onCreate }: { locale: Locale; toolId: string; onCreate: (img: PngImage) => void }) {
  const L = T[locale];
  const K = KIT_T[locale];
  const [mode, setMode] = useState<Mode>('draw');
  const [ink, setInk] = useState<string>(INKS[0]);
  const [pen, setPen] = useState(3);
  const [name, setName] = useState('');
  const [style, setStyle] = useState<'italic' | 'bold' | 'plain'>('italic');
  const [upload, setUpload] = useState<File | null>(null);
  const [threshold, setThreshold] = useState(200);
  const [preview, setPreview] = useState<PngImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Pt[][]>([]);
  const current = useRef<Pt[] | null>(null);
  const [hasInk, setHasInk] = useState(false);

  // Kích thước thật của canvas theo CSS × devicePixelRatio
  const setup = () => {
    const c = canvas.current;
    if (!c) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    c.width = Math.round(c.clientWidth * dpr);
    c.height = Math.round(c.clientHeight * dpr);
    redraw();
  };
  useEffect(() => {
    if (mode !== 'draw') return;
    setup();
    const ro = new ResizeObserver(setup);
    if (canvas.current) ro.observe(canvas.current);
    return () => ro.disconnect();
  }, [mode]);
  useEffect(redraw, [ink, pen]);

  function drawStroke(ctx: CanvasRenderingContext2D, s: Pt[], k: number) {
    if (!s.length) return;
    ctx.beginPath();
    ctx.moveTo(s[0]!.x * k, s[0]!.y * k);
    if (s.length === 1) {
      ctx.lineTo(s[0]!.x * k + 0.1, s[0]!.y * k + 0.1);
    } else {
      for (let i = 1; i < s.length - 1; i++) {
        const m = mid(s[i]!, s[i + 1]!);
        ctx.quadraticCurveTo(s[i]!.x * k, s[i]!.y * k, m.x * k, m.y * k);
      }
      const last = s[s.length - 1]!;
      ctx.lineTo(last.x * k, last.y * k);
    }
    ctx.stroke();
  }

  function redraw() {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const k = c.width / Math.max(1, c.clientWidth);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.strokeStyle = ink;
    ctx.lineWidth = pen * k;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of strokes.current) drawStroke(ctx, s, k);
    if (current.current) drawStroke(ctx, current.current, k);
  }

  const pos = (e: PointerEvent): Pt => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const finishDrawn = async () => {
    const c = canvas.current;
    if (!c || !hasInk) return setError(L.empty);
    const t = trimCanvas(c, Math.ceil(pen * 2));
    if (!t) return setError(L.empty);
    onCreate(await canvasToPng(t));
  };

  const finishTyped = async () => {
    const text = name.trim().normalize('NFC');
    if (!text) return setError(L.empty);
    const size = 120;
    const font = `${style === 'plain' ? 'normal' : 'italic'} ${style === 'bold' ? 700 : 400} ${size}px Nunito, sans-serif`;
    try {
      await document.fonts?.load(font, text);
    } catch {
      /* dùng font dự phòng */
    }
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d')!;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width + size);
    c.width = Math.min(4000, w);
    c.height = Math.round(size * 1.8);
    ctx.font = font;
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, size / 2, c.height / 2);
    const t = trimCanvas(c, 6);
    if (!t) return setError(L.empty);
    onCreate(await canvasToPng(t));
  };

  // Ảnh tải lên: xử lý lại khi đổi ngưỡng
  useEffect(() => {
    if (!upload) return;
    let alive = true;
    imageFileToPng(upload, { maxSide: 1600, whiteThreshold: threshold })
      .then((img) => {
        if (!alive) return URL.revokeObjectURL(img.url);
        setPreview((old) => {
          if (old) URL.revokeObjectURL(old.url);
          return img;
        });
      })
      .catch(() => alive && setError(K.errors.badImage));
    return () => {
      alive = false;
    };
  }, [upload, threshold]);

  const finishUpload = () => {
    if (!preview) return setError(L.empty);
    onCreate(preview);
    setPreview(null);
    setUpload(null);
  };

  const inkPicker = (
    <Seg
      label={L.ink}
      value={ink}
      options={INKS.map((v) => ({ value: v as string, label: L.inks[v] }))}
      onChange={setInk}
    />
  );

  return (
    <div class="space-y-4">
      <Seg
        label={L.mode}
        value={mode}
        options={(['draw', 'type', 'upload'] as const).map((m) => ({ value: m, label: L.modes[m] }))}
        onChange={(m) => {
          setMode(m);
          setError(null);
        }}
      />

      {mode === 'draw' && (
        <div class="space-y-3">
          <p class="hint">{L.drawHint}</p>
          <canvas
            ref={canvas}
            class="border-field block h-48 w-full cursor-crosshair touch-none rounded-xl border-2 border-dashed bg-white"
            aria-label={L.canvas}
            role="img"
            onPointerDown={(e) => {
              if (e.button > 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              current.current = [pos(e)];
              setError(null);
              redraw();
            }}
            onPointerMove={(e) => {
              if (!current.current) return;
              const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
              for (const ev of events.length ? events : [e]) current.current.push(pos(ev));
              redraw();
            }}
            onPointerUp={() => {
              if (current.current) strokes.current.push(current.current);
              current.current = null;
              setHasInk(strokes.current.length > 0);
              redraw();
            }}
            onPointerCancel={() => {
              current.current = null;
              redraw();
            }}
          />
          <div class="flex flex-wrap items-end gap-4">
            {inkPicker}
            <div class="w-40">
              <RangeField id="sig-pen" label={L.width} value={pen} min={1} max={8} step={0.5} display={String(pen)} onChange={setPen} />
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn-primary" onClick={finishDrawn} disabled={!hasInk}>
              <Icon name="check" />
              {L.use}
            </button>
            <button
              type="button"
              class="btn-ghost"
              onClick={() => {
                strokes.current = [];
                setHasInk(false);
                redraw();
              }}
            >
              <Icon name="refresh" />
              {L.clear}
            </button>
          </div>
        </div>
      )}

      {mode === 'type' && (
        <div class="space-y-3">
          <div>
            <label class="label" for="sig-name">
              {L.name}
            </label>
            <input
              id="sig-name"
              class="field"
              type="text"
              maxLength={80}
              placeholder={L.namePh}
              value={name}
              onInput={(e) => setName(e.currentTarget.value)}
              autoComplete="name"
            />
          </div>
          {name.trim() && (
            <p
              class={`border-field rounded-xl border-2 border-dashed bg-white px-4 py-3 text-4xl ${style === 'plain' ? '' : 'italic'} ${style === 'bold' ? 'font-bold' : 'font-normal'}`}
              style={{ color: ink }}
            >
              {name}
            </p>
          )}
          <Seg
            label={L.style}
            value={style}
            options={(['italic', 'bold', 'plain'] as const).map((s) => ({ value: s, label: L.styles[s] }))}
            onChange={setStyle}
          />
          {inkPicker}
          <button type="button" class="btn-primary" onClick={finishTyped} disabled={!name.trim()}>
            <Icon name="check" />
            {L.use}
          </button>
        </div>
      )}

      {mode === 'upload' && (
        <div class="space-y-3">
          <Dropzone
            locale={locale}
            accept={['png', 'jpeg', 'webp']}
            toolId={toolId}
            compact
            title={L.upload}
            onFiles={(files: CheckedFile[]) => {
              setError(null);
              setUpload(files[0]?.file ?? null);
            }}
          />
          {upload && (
            <>
              <div class="checker flex min-h-24 items-center justify-center rounded-xl p-3">
                {preview && <img src={preview.url} alt={L.modes.upload} class="max-h-40 max-w-full object-contain" />}
              </div>
              <RangeField
                id="sig-thr"
                label={L.threshold}
                value={threshold}
                min={120}
                max={250}
                display={String(threshold)}
                onChange={setThreshold}
              />
              <p class="hint">{L.thresholdHint}</p>
              <button type="button" class="btn-primary" onClick={finishUpload} disabled={!preview}>
                <Icon name="check" />
                {L.use}
              </button>
            </>
          )}
        </div>
      )}
      <ErrorMessage messages={error} />
    </div>
  );
}
