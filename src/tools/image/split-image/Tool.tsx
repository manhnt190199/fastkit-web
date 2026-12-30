import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { EXT_FOR } from '@/lib/image/decode';
import { QualityField, Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { downloadBlob } from '@/lib/download';
import { makeZip } from '@/lib/zip';
import { sanitizeFilename, splitExt } from '@/lib/security/filename';
import { ctx2d, downscale, makeCanvas, release, resolveType, toBlob, type OutFmt } from '@/lib/image-kit/canvas';
import { CheckField, ImagePicker, NumberField, OtherImageButton, PreviewCanvas, useSingleImage } from '@/lib/image-kit/ui';
import { MAX_SPLIT, PRESETS, squareTilesCrop, tileName, tileRects, type Tile } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic'];

const T = {
  vi: {
    preset: 'Mẫu lưới (cột × hàng)',
    custom: 'Tuỳ chỉnh',
    cols: 'Số cột',
    rows: 'Số hàng',
    square: 'Cắt bớt mép để mỗi ô là hình vuông (hợp với lưới Instagram)',
    format: 'Định dạng',
    keep: 'Giữ nguyên',
    split: 'Chia ảnh',
    progress: 'Đang cắt ô {i}/{n}',
    preview: 'Xem trước đường chia lưới',
    tiles: '{n} ô · mỗi ô khoảng {w} × {h} px',
    zip: 'Tải tất cả (.zip)',
    done: 'Đã chia thành {n} ảnh. Tên file ghi rõ hàng và cột.',
    tileAlt: 'Hàng {r}, cột {c}',
    words: { row: 'hang', col: 'cot' },
    igNote: 'Mẹo Instagram: bài đăng mới nhất hiện ở góc trên trái, nên hãy đăng ô cuối cùng (hàng dưới, cột phải) trước.',
  },
  en: {
    preset: 'Grid preset (columns × rows)',
    custom: 'Custom',
    cols: 'Columns',
    rows: 'Rows',
    square: 'Trim the edges so every tile is square (good for an Instagram grid)',
    format: 'Format',
    keep: 'Same as input',
    split: 'Split image',
    progress: 'Cutting tile {i}/{n}',
    preview: 'Grid preview',
    tiles: '{n} tiles · each about {w} × {h} px',
    zip: 'Download all (.zip)',
    done: 'Split into {n} images. File names include the row and column.',
    tileAlt: 'Row {r}, column {c}',
    words: { row: 'r', col: 'c' },
    igNote: 'Instagram tip: the newest post appears top-left, so upload the last tile (bottom row, right column) first.',
  },
} as const;

interface Opts {
  rows: number;
  cols: number;
  square: boolean;
  format: OutFmt;
  quality: number;
}
const sanitize = (v: unknown): Opts => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Opts>;
  const n = (x: unknown, d: number) => {
    const k = Math.round(Number(x));
    return Number.isFinite(k) && k >= 1 && k <= MAX_SPLIT ? k : d;
  };
  return {
    rows: n(o.rows, 1),
    cols: n(o.cols, 3),
    square: o.square === true,
    format: (['keep', 'png', 'jpeg', 'webp'] as const).includes(o.format as OutFmt) ? (o.format as OutFmt) : 'keep',
    quality: typeof o.quality === 'number' && o.quality >= 0.1 && o.quality <= 1 ? o.quality : 0.92,
  };
};

interface Piece {
  tile: Tile;
  blob: Blob;
  url: string;
  name: string;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport() !== false;
  const img = useSingleImage(locale);
  const [opts, set] = useStoredOptions('split-image:opts', sanitize);
  const [small, setSmall] = useState<ImageBitmap | null>(null);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [progress, setProgress] = useState(0);
  const [zipping, setZipping] = useState(false);
  const urls = useRef<string[]>([]);

  const freePieces = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
    setPieces([]);
  };
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    setSmall(null);
    if (!img.bmp) return;
    downscale(img.bmp, 900).then((b) => {
      made = b;
      if (alive) setSmall(b);
      else b.close();
    });
    return () => {
      alive = false;
      made?.close();
    };
  }, [img.bmp]);

  const change = (p: Partial<Opts>) => {
    set(p);
    freePieces();
  };

  const area = (W: number, H: number) => (opts.square ? squareTilesCrop(W, H, opts.rows, opts.cols) : { x: 0, y: 0, w: W, h: H });

  const renderPreview = () => {
    if (!small) return null;
    const c = makeCanvas(small.width, small.height);
    const ctx = ctx2d(c);
    ctx.drawImage(small, 0, 0);
    const a = area(small.width, small.height);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    // Làm tối phần bị cắt bỏ
    ctx.fillRect(0, 0, c.width, a.y);
    ctx.fillRect(0, a.y + a.h, c.width, c.height - a.y - a.h);
    ctx.fillRect(0, a.y, a.x, a.h);
    ctx.fillRect(a.x + a.w, a.y, c.width - a.x - a.w, a.h);
    const lw = Math.max(1, c.width / 400);
    for (const tile of tileRects(a, opts.rows, opts.cols)) {
      ctx.lineWidth = lw * 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.strokeRect(tile.x, tile.y, tile.w, tile.h);
      ctx.lineWidth = lw;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(tile.x, tile.y, tile.w, tile.h);
    }
    return c;
  };

  const split = async () => {
    const bmp = img.bmp;
    const f = img.file;
    if (!bmp || !f) return;
    img.setBusy(true);
    img.setError(null);
    freePieces();
    setProgress(0);
    const type = resolveType(opts.format, f.kind, webpOk);
    const ext = EXT_FOR[type];
    const [base] = splitExt(sanitizeFilename(f.file.name || 'image'));
    const tiles = tileRects(area(bmp.width, bmp.height), opts.rows, opts.cols);
    const out: Piece[] = [];
    try {
      for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i]!;
        const c = makeCanvas(tile.w, tile.h);
        try {
          const ctx = ctx2d(c);
          if (type === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, tile.w, tile.h);
          }
          ctx.drawImage(bmp, tile.x, tile.y, tile.w, tile.h, 0, 0, tile.w, tile.h);
          const blob = await toBlob(c, type, opts.quality);
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          out.push({ tile, blob, url, name: tileName(base, tile, opts.rows, opts.cols, ext, L.words) });
        } finally {
          release(c);
        }
        setProgress((i + 1) / tiles.length);
      }
      setPieces(out);
    } catch (e) {
      img.setError(describeError(e, ui, f.file.name));
    } finally {
      img.setBusy(false);
    }
  };

  const zipAll = async () => {
    if (!pieces.length || !img.file) return;
    setZipping(true);
    try {
      const [base] = splitExt(sanitizeFilename(img.file.file.name || 'image'));
      downloadBlob(await makeZip(pieces.map((p) => ({ name: p.name, blob: p.blob }))), `${base}_${opts.cols}x${opts.rows}.zip`);
    } catch (e) {
      img.setError(describeError(e, ui));
    } finally {
      setZipping(false);
    }
  };

  if (!img.bmp) {
    return (
      <ImagePicker locale={locale} toolId={toolId} accept={ACCEPT} busy={img.busy} error={img.error} onFiles={(f) => (freePieces(), void img.open(f))} />
    );
  }

  const a = area(img.bmp.width, img.bmp.height);
  const presetId = PRESETS.find((p) => p.cols === opts.cols && p.rows === opts.rows)?.id ?? 'custom';

  return (
    <div class="space-y-6">
      <div class="card space-y-3 p-3 sm:p-4">
        {small && <PreviewCanvas label={L.preview} deps={[small, opts.rows, opts.cols, opts.square]} render={renderPreview} maxHeight={460} checker={false} />}
        <p class="text-muted text-center text-sm">
          {fmt(L.tiles, { n: opts.rows * opts.cols, w: Math.round(a.w / opts.cols), h: Math.round(a.h / opts.rows) })}
        </p>
      </div>
      <div class="card space-y-5 p-4 sm:p-5">
        <Seg<string>
          label={L.preset}
          value={presetId}
          options={[
            ...PRESETS.map((p) => ({ value: p.id, label: `${p.cols}×${p.rows}` })),
            { value: 'custom', label: L.custom },
          ]}
          onChange={(id) => {
            const p = PRESETS.find((x) => x.id === id);
            if (p) change({ cols: p.cols, rows: p.rows });
          }}
        />
        <div class="grid grid-cols-2 gap-3 sm:max-w-sm">
          <NumberField label={L.cols} value={opts.cols} min={1} max={MAX_SPLIT} onCommit={(cols) => change({ cols })} />
          <NumberField label={L.rows} value={opts.rows} min={1} max={MAX_SPLIT} onCommit={(rows) => change({ rows })} />
        </div>
        <CheckField label={L.square} checked={opts.square} onChange={(square) => change({ square })} />
        <Seg<OutFmt>
          label={L.format}
          value={opts.format}
          options={[
            { value: 'keep', label: L.keep },
            { value: 'jpeg', label: 'JPG' },
            { value: 'png', label: 'PNG' },
            { value: 'webp', label: 'WebP', disabled: !webpOk },
          ]}
          onChange={(format) => change({ format })}
        />
        {opts.format !== 'png' && <QualityField locale={locale} value={opts.quality} onChange={(quality) => change({ quality })} />}
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={split} disabled={img.busy}>
          <Icon name="grid" />
          {img.busy ? ui.processing : L.split}
        </button>
        <OtherImageButton locale={locale} onClick={() => (freePieces(), img.reset())} disabled={img.busy} />
      </div>
      {img.busy && <ProgressBar value={progress} label={fmt(L.progress, { i: Math.round(progress * opts.rows * opts.cols), n: opts.rows * opts.cols })} />}
      <ErrorMessage messages={img.error} />
      <div aria-live="polite">
        {pieces.length > 0 && (
          <div class="card space-y-4 p-4">
            <p class="alert-success">
              <Icon name="check" class="mt-0.5 shrink-0" />
              <span>{fmt(L.done, { n: pieces.length })}</span>
            </p>
            <ul class="grid gap-1" style={{ gridTemplateColumns: `repeat(${opts.cols}, minmax(0, 1fr))` }}>
              {pieces.map((p) => (
                <li key={p.name}>
                  <button
                    type="button"
                    class="block w-full rounded focus-visible:outline-2"
                    title={p.name}
                    aria-label={`${ui.download}: ${p.name}`}
                    onClick={() => downloadBlob(p.blob, p.name)}
                  >
                    <img src={p.url} alt={fmt(L.tileAlt, { r: p.tile.row, c: p.tile.col })} width={p.tile.w} height={p.tile.h} class="h-auto w-full rounded" />
                  </button>
                </li>
              ))}
            </ul>
            {opts.rows * opts.cols > 1 && <p class="hint">{L.igNote}</p>}
            <div class="flex flex-wrap gap-2">
              <button type="button" class="btn-primary" onClick={zipAll} disabled={zipping}>
                <Icon name="download" />
                {L.zip}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
