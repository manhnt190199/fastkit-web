/**
 * Hiển thị kết quả diff: song song (2 cột, mobile 1 cột) hoặc gộp (inline).
 * - Thêm: nền xanh + ký hiệu "+" + gạch chân phần đổi; Xoá: nền đỏ + "−" + gạch ngang → không chỉ dựa vào màu.
 * - Văn bản người dùng CHỈ đi vào text node (Preact tự escape) → "<script>" hiển thị đúng như chữ.
 * - Đoạn dài giống nhau được thu gọn (bấm để mở); số dòng hiển thị tăng dần để không treo trang.
 */
import { useMemo, useState } from 'preact/hooks';
import type { Locale } from '@/tools/registry';
import type { DiffLine, DiffResult, DiffRow, Seg } from '@/lib/text/diff';
import { fmt } from '@/i18n/fmt';
import { formatNumber } from '@/lib/format';

export type ViewMode = 'split' | 'inline';

const T = {
  vi: {
    added: 'Thêm',
    removed: 'Xoá',
    unchanged: 'Không đổi',
    showSame: 'Hiện {n} dòng giống nhau',
    more: 'Hiện thêm {n} dòng',
    original: 'Văn bản gốc',
    changed: 'Văn bản mới',
    lineA: 'Dòng gốc {n}',
    lineB: 'Dòng mới {n}',
  },
  en: {
    added: 'Added',
    removed: 'Removed',
    unchanged: 'Unchanged',
    showSame: 'Show {n} unchanged lines',
    more: 'Show {n} more lines',
    original: 'Original text',
    changed: 'Changed text',
    lineA: 'Original line {n}',
    lineB: 'Changed line {n}',
  },
} as const;

/** Số dòng ngữ cảnh giữ lại quanh thay đổi khi thu gọn đoạn giống nhau. */
const CONTEXT = 3;
const PAGE = 1500;

type Item = { t: 'row'; row: DiffRow } | { t: 'gap'; id: number; rows: DiffRow[] };

/** Gom các đoạn "equal" dài thành khối thu gọn. Thuần, xuất ra để test. */
export function buildItems(rows: DiffRow[], expanded: Set<number>): Item[] {
  const items: Item[] = [];
  let i = 0;
  while (i < rows.length) {
    if (rows[i]!.kind !== 'equal') {
      items.push({ t: 'row', row: rows[i]! });
      i++;
      continue;
    }
    let j = i;
    while (j < rows.length && rows[j]!.kind === 'equal') j++;
    const head = i === 0 ? 0 : CONTEXT;
    const tail = j === rows.length ? 0 : CONTEXT;
    const hidden = j - i - head - tail;
    if (hidden >= 4 && !expanded.has(i)) {
      for (let k = i; k < i + head; k++) items.push({ t: 'row', row: rows[k]! });
      items.push({ t: 'gap', id: i, rows: rows.slice(i + head, j - tail) });
      for (let k = j - tail; k < j; k++) items.push({ t: 'row', row: rows[k]! });
    } else {
      for (let k = i; k < j; k++) items.push({ t: 'row', row: rows[k]! });
    }
    i = j;
  }
  return items;
}

function Segs({ segs, kind }: { segs: Seg[]; kind: 'add' | 'del' }) {
  return (
    <>
      {segs.map((s, i) =>
        !s.c ? (
          s.t
        ) : kind === 'add' ? (
          <ins key={i} class="bg-success/20 rounded-sm underline decoration-2 underline-offset-2">
            {s.t}
          </ins>
        ) : (
          <del key={i} class="bg-error/20 rounded-sm line-through">
            {s.t}
          </del>
        ),
      )}
    </>
  );
}

type Side = 'a' | 'b';

/** Một ô dòng: số dòng | ký hiệu | nội dung. */
function Line({
  line,
  kind,
  side,
  locale,
  extraClass = '',
}: {
  line?: DiffLine;
  kind: 'equal' | 'add' | 'del' | 'empty';
  side: Side;
  locale: Locale;
  extraClass?: string;
}) {
  const L = T[locale];
  const bg =
    kind === 'add'
      ? 'bg-success-soft'
      : kind === 'del'
        ? 'bg-error-soft'
        : kind === 'empty'
          ? 'bg-surface-2'
          : '';
  const mark = kind === 'add' ? '+' : kind === 'del' ? '−' : '';
  const sr = kind === 'add' ? `${L.added}: ` : kind === 'del' ? `${L.removed}: ` : '';
  return (
    <div class={`flex min-h-7 min-w-0 ${bg} ${extraClass}`}>
      <span
        class="text-muted w-12 shrink-0 px-2 text-right select-none"
        aria-label={line ? fmt(side === 'a' ? L.lineA : L.lineB, { n: line.no }) : undefined}
      >
        {line?.no ?? ''}
      </span>
      <span
        class={`w-5 shrink-0 text-center font-bold select-none ${kind === 'add' ? 'text-success' : kind === 'del' ? 'text-error' : ''}`}
        aria-hidden="true"
      >
        {mark}
      </span>
      <span class="min-w-0 flex-1 pr-2 whitespace-pre-wrap wrap-anywhere">
        {sr && <span class="sr-only">{sr}</span>}
        {line ? line.segs ? <Segs segs={line.segs} kind={kind === 'add' ? 'add' : 'del'} /> : line.text : ''}
      </span>
    </div>
  );
}

function SplitRow({ row, locale }: { row: DiffRow; locale: Locale }) {
  const a: 'equal' | 'del' | 'empty' = row.kind === 'equal' ? 'equal' : row.a ? 'del' : 'empty';
  const b: 'equal' | 'add' | 'empty' = row.kind === 'equal' ? 'equal' : row.b ? 'add' : 'empty';
  // Mobile (1 cột): ẩn ô trống và ô bên phải của dòng giống nhau để không lặp.
  return (
    <div class="grid grid-cols-1 md:grid-cols-2 md:divide-x md:divide-line">
      <Line
        line={row.a}
        kind={a}
        side="a"
        locale={locale}
        extraClass={a === 'empty' ? 'hidden md:flex' : ''}
      />
      <Line
        line={row.b}
        kind={b}
        side="b"
        locale={locale}
        extraClass={b === 'empty' || b === 'equal' ? 'hidden md:flex' : ''}
      />
    </div>
  );
}

function InlineRow({ row, locale }: { row: DiffRow; locale: Locale }) {
  if (row.kind === 'equal') return <Line line={row.b} kind="equal" side="b" locale={locale} />;
  return (
    <>
      {row.a && <Line line={row.a} kind="del" side="a" locale={locale} />}
      {row.b && <Line line={row.b} kind="add" side="b" locale={locale} />}
    </>
  );
}

export function DiffView({ result, mode, locale }: { result: DiffResult; mode: ViewMode; locale: Locale }) {
  const L = T[locale];
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const [limit, setLimit] = useState(PAGE);
  const items = useMemo(() => buildItems(result.rows, expanded), [result, expanded]);
  const shown = items.slice(0, limit);
  const Row = mode === 'split' ? SplitRow : InlineRow;

  return (
    <div class="card overflow-hidden font-mono text-sm leading-7">
      {mode === 'split' && (
        <div class="border-line bg-surface-2 hidden border-b font-sans font-semibold md:grid md:grid-cols-2">
          <p class="px-3 py-1">{L.original}</p>
          <p class="px-3 py-1">{L.changed}</p>
        </div>
      )}
      <div class="divide-line divide-y">
        {shown.map((it) =>
          it.t === 'row' ? (
            <Row key={`${it.row.a?.no ?? '-'}:${it.row.b?.no ?? '-'}`} row={it.row} locale={locale} />
          ) : (
            <div key={`gap${it.id}`} class="bg-surface-2 px-2 py-1">
              <button
                type="button"
                class="btn-ghost btn-sm w-full font-sans"
                onClick={() => setExpanded((s) => new Set(s).add(it.id))}
              >
                {fmt(L.showSame, { n: formatNumber(it.rows.length, locale) })}
              </button>
            </div>
          ),
        )}
      </div>
      {items.length > limit && (
        <div class="border-line border-t p-2">
          <button
            type="button"
            class="btn-secondary w-full font-sans"
            onClick={() => setLimit((l) => l + PAGE)}
          >
            {fmt(L.more, { n: formatNumber(Math.min(PAGE, items.length - limit), locale) })}
          </button>
        </div>
      )}
    </div>
  );
}
