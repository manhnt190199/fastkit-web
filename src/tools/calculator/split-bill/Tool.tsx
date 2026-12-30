import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { fmtMoney, parseNum } from '@/lib/calc-kit/number';
import { Note, NumberField, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import { settle, splitBill } from './logic';

const T = {
  vi: {
    people: 'Thành viên',
    personN: 'Người {n}',
    nameOf: 'Tên người {n}',
    addPerson: 'Thêm người',
    remove: 'Xoá {name}',
    mode: 'Cách chia',
    equal: 'Chia đều',
    byItem: 'Theo món',
    amount: 'Tổng tiền món (chưa phí, thuế)',
    items: 'Danh sách món',
    itemName: 'Tên món',
    itemAmount: 'Giá tiền',
    itemN: 'Món {n}',
    sharedBy: 'Ai dùng món này? (không chọn ai = cả nhóm)',
    addItem: 'Thêm món',
    removeItem: 'Xoá món {n}',
    service: 'Phí phục vụ / tip',
    vat: 'VAT',
    round: 'Làm tròn phần mỗi người tới 1.000 đ',
    payers: 'Ai đã trả tiền?',
    onePayer: 'Một người trả hết',
    manyPayers: 'Nhiều người cùng trả',
    payer: 'Người trả',
    paidBy: '{name} đã trả',
    errPeople: 'Cần ít nhất 2 người.',
    errPaid: 'Tổng tiền đã trả ({p}) khác tổng hoá đơn ({t}) — chênh {d}.',
    summary: 'Hoá đơn',
    subtotal: 'Tiền món',
    serviceAmt: 'Phí phục vụ ({r}%)',
    vatAmt: 'VAT ({r}%)',
    total: 'Tổng hoá đơn',
    rounded: 'Tổng sau làm tròn',
    perPerson: 'Mỗi người',
    shares: 'Phần của từng người',
    cName: 'Người',
    cShare: 'Phải trả',
    cPaid: 'Đã trả',
    cBalance: 'Còn lại',
    settle: 'Chuyển khoản để cân bằng',
    transfer: '{from} chuyển cho {to}',
    noTransfer: 'Không cần chuyển khoản — mọi người đã trả đúng phần của mình.',
    copy: 'Sao chép kết quả',
    textHead: 'Chia tiền: tổng {t}',
    textShare: '- {name}: {v}',
    textTransfer: '→ {from} chuyển {to}: {v}',
    qr: 'Cần mã QR để nhận tiền? Dùng',
    qrLink: 'Tạo mã QR chuyển khoản',
    disclaimer: 'Phí phục vụ tính trên tiền món; VAT tính trên tiền món + phí phục vụ. Kết quả để tham khảo, hãy đối chiếu với hoá đơn thực tế.',
  },
  en: {
    people: 'People',
    personN: 'Person {n}',
    nameOf: 'Name of person {n}',
    addPerson: 'Add person',
    remove: 'Remove {name}',
    mode: 'Split method',
    equal: 'Equally',
    byItem: 'By item',
    amount: 'Bill amount (before service and tax)',
    items: 'Items',
    itemName: 'Item',
    itemAmount: 'Price',
    itemN: 'Item {n}',
    sharedBy: 'Who shared this item? (none selected = everyone)',
    addItem: 'Add item',
    removeItem: 'Remove item {n}',
    service: 'Service charge / tip',
    vat: 'Tax / VAT',
    round: 'Round each share to 1,000',
    payers: 'Who paid?',
    onePayer: 'One person paid',
    manyPayers: 'Several people paid',
    payer: 'Payer',
    paidBy: '{name} paid',
    errPeople: 'Add at least 2 people.',
    errPaid: 'Total paid ({p}) differs from the bill ({t}) by {d}.',
    summary: 'Bill',
    subtotal: 'Items',
    serviceAmt: 'Service ({r}%)',
    vatAmt: 'Tax ({r}%)',
    total: 'Bill total',
    rounded: 'Total after rounding',
    perPerson: 'Each person',
    shares: 'Each person’s share',
    cName: 'Person',
    cShare: 'Share',
    cPaid: 'Paid',
    cBalance: 'Balance',
    settle: 'Transfers to settle up',
    transfer: '{from} pays {to}',
    noTransfer: 'No transfers needed — everyone paid their share.',
    copy: 'Copy result',
    textHead: 'Bill split: total {t}',
    textShare: '- {name}: {v}',
    textTransfer: '→ {from} pays {to}: {v}',
    qr: 'Need a QR code to receive money in Vietnam? Use the',
    qrLink: 'VietQR generator',
    disclaimer: 'Service is charged on the items; tax on items + service. For reference only — check against the actual bill.',
  },
} as const;

interface ItemState {
  name: string;
  amount: string;
  sharedBy: number[];
}
interface State {
  names: string[];
  mode: 'equal' | 'items';
  amount: string;
  items: ItemState[];
  service: string;
  vat: string;
  round: boolean;
  payMode: 'one' | 'many';
  payer: number;
  paid: string[];
}

const MAX_PEOPLE = 30;
const MAX_ITEMS = 100;

const INIT: State = {
  names: ['', '', ''],
  mode: 'equal',
  amount: '1.200.000',
  items: [
    { name: '', amount: '', sharedBy: [] },
    { name: '', amount: '', sharedBy: [] },
  ],
  service: '0',
  vat: '0',
  round: false,
  payMode: 'one',
  payer: 0,
  paid: ['', '', ''],
};

function sanitize(raw: unknown, init: State): State {
  const v = { ...init, ...(raw as Partial<State>) };
  const strs = (a: unknown, d: string[]) => (Array.isArray(a) && a.every((x) => typeof x === 'string') ? (a as string[]) : d);
  const names = strs(v.names, init.names).slice(0, MAX_PEOPLE);
  if (names.length < 1) return init;
  const n = names.length;
  const paid = strs(v.paid, []).slice(0, n);
  while (paid.length < n) paid.push('');
  const items = Array.isArray(v.items)
    ? (v.items as unknown[]).slice(0, MAX_ITEMS).map((x) => {
        const it = (x ?? {}) as Partial<ItemState>;
        return {
          name: typeof it.name === 'string' ? it.name : '',
          amount: typeof it.amount === 'string' ? it.amount : '',
          sharedBy: Array.isArray(it.sharedBy) ? it.sharedBy.filter((k) => Number.isInteger(k) && k >= 0 && k < n) : [],
        };
      })
    : init.items;
  return {
    names,
    mode: v.mode === 'items' ? 'items' : 'equal',
    amount: typeof v.amount === 'string' ? v.amount : init.amount,
    items,
    service: typeof v.service === 'string' ? v.service : '0',
    vat: typeof v.vat === 'string' ? v.vat : '0',
    round: v.round === true,
    payMode: v.payMode === 'many' ? 'many' : 'one',
    payer: Number.isInteger(v.payer) && v.payer >= 0 && v.payer < n ? v.payer : 0,
    paid,
  };
}

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [st, setSt] = useStored<State>('split-bill:v1', INIT, sanitize);
  const set = <K extends keyof State>(k: K, v: State[K]) => setSt((p) => ({ ...p, [k]: v }));
  const money = (n: number) => fmtMoney(n, locale);
  const cur = locale === 'vi' ? 'đ' : '';
  const n = st.names.length;
  const nameOf = (i: number) => st.names[i]?.trim() || fmt(s.personN, { n: i + 1 });

  const addPerson = () =>
    setSt((p) => (p.names.length >= MAX_PEOPLE ? p : { ...p, names: [...p.names, ''], paid: [...p.paid, ''] }));
  const removePerson = (i: number) =>
    setSt((p) => ({
      ...p,
      names: p.names.filter((_, k) => k !== i),
      paid: p.paid.filter((_, k) => k !== i),
      payer: p.payer === i ? 0 : p.payer > i ? p.payer - 1 : p.payer,
      items: p.items.map((it) => ({ ...it, sharedBy: it.sharedBy.filter((k) => k !== i).map((k) => (k > i ? k - 1 : k)) })),
    }));
  const setItem = (i: number, patch: Partial<ItemState>) =>
    setSt((p) => ({ ...p, items: p.items.map((it, k) => (k === i ? { ...it, ...patch } : it)) }));

  // ── Tính ──
  const amount = parseNum(st.amount, locale);
  const service = parseNum(st.service || '0', locale);
  const vat = parseNum(st.vat || '0', locale);
  const pctOk = (x: number | null) => x != null && x >= 0 && x <= 100;
  const items = st.items.map((it) => ({ name: it.name, amount: parseNum(it.amount, locale) ?? 0, sharedBy: it.sharedBy }));
  const ready =
    n >= 2 &&
    pctOk(service) &&
    pctOk(vat) &&
    (st.mode === 'equal' ? amount != null && amount > 0 && amount <= 1e12 : items.some((it) => it.amount > 0));
  const res = ready
    ? splitBill({
        people: n,
        mode: st.mode,
        amount: amount ?? 0,
        items,
        servicePct: service!,
        vatPct: vat!,
        step: st.round ? 1000 : 1,
      })
    : null;

  const paid = res
    ? st.payMode === 'one'
      ? st.names.map((_, i) => (i === st.payer ? res.roundedTotal : 0))
      : st.paid.map((p) => parseNum(p, locale) ?? 0)
    : [];
  const paidSum = paid.reduce((a, b) => a + b, 0);
  const balances = res ? res.shares.map((sh, i) => (paid[i] ?? 0) - sh) : [];
  const transfers = res ? settle(balances, st.round ? 1000 : 1) : [];
  const paidDiff = res ? paidSum - res.roundedTotal : 0;

  const text = res
    ? [
        fmt(s.textHead, { t: money(res.roundedTotal) }),
        ...res.shares.map((v, i) => fmt(s.textShare, { name: nameOf(i), v: money(v) })),
        ...transfers.map((t) => fmt(s.textTransfer, { from: nameOf(t.from), to: nameOf(t.to), v: money(t.amount) })),
      ].join('\n')
    : '';

  return (
    <div class="space-y-5">
      <fieldset class="card space-y-3 p-4">
        <legend class="sr-only">{s.people}</legend>
        <h2 class="text-base font-semibold">{s.people}</h2>
        <ul class="grid gap-2 sm:grid-cols-2">
          {st.names.map((name, i) => (
            <li key={i} class="flex items-center gap-2">
              <input
                class="field"
                type="text"
                maxLength={40}
                autoComplete="off"
                aria-label={fmt(s.nameOf, { n: i + 1 })}
                placeholder={fmt(s.personN, { n: i + 1 })}
                value={name}
                onInput={(e) => {
                  const v = e.currentTarget.value;
                  setSt((p) => ({ ...p, names: p.names.map((x, k) => (k === i ? v : x)) }));
                }}
              />
              <button
                type="button"
                class="btn-icon"
                disabled={n <= 2}
                aria-label={fmt(s.remove, { name: nameOf(i) })}
                onClick={() => removePerson(i)}
              >
                <Icon name="x" />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" class="btn-secondary btn-sm" disabled={n >= MAX_PEOPLE} onClick={addPerson}>
          <Icon name="plus" />
          {s.addPerson}
        </button>
        {n < 2 && <p class="text-error text-sm">{s.errPeople}</p>}
      </fieldset>

      <Seg
        label={s.mode}
        value={st.mode}
        onChange={(v) => set('mode', v)}
        options={[
          { value: 'equal', label: s.equal },
          { value: 'items', label: s.byItem },
        ]}
      />

      {st.mode === 'equal' ? (
        <NumberField
          class="sm:max-w-sm"
          id="sb-amount"
          label={s.amount}
          value={st.amount}
          onValue={(v) => set('amount', v)}
          locale={locale}
          suffix={cur}
        />
      ) : (
        <section class="space-y-3">
          <h2 class="text-base font-semibold">{s.items}</h2>
          {st.items.map((it, i) => (
            <div key={i} class="card space-y-2 p-3">
              <div class="flex flex-wrap items-end gap-2">
                <div class="min-w-40 flex-1">
                  <label class="label" for={`sb-in-${i}`}>
                    {s.itemName}
                  </label>
                  <input
                    id={`sb-in-${i}`}
                    class="field"
                    type="text"
                    maxLength={60}
                    autoComplete="off"
                    placeholder={fmt(s.itemN, { n: i + 1 })}
                    value={it.name}
                    onInput={(e) => setItem(i, { name: e.currentTarget.value })}
                  />
                </div>
                <NumberField
                  class="w-44"
                  id={`sb-ia-${i}`}
                  label={s.itemAmount}
                  value={it.amount}
                  onValue={(v) => setItem(i, { amount: v })}
                  locale={locale}
                  suffix={cur}
                />
                <button
                  type="button"
                  class="btn-icon"
                  aria-label={fmt(s.removeItem, { n: i + 1 })}
                  onClick={() => setSt((p) => ({ ...p, items: p.items.filter((_, k) => k !== i) }))}
                >
                  <Icon name="trash" />
                </button>
              </div>
              <fieldset>
                <legend class="hint">{s.sharedBy}</legend>
                <div class="flex flex-wrap gap-x-4">
                  {st.names.map((_, k) => (
                    <label key={k} class="check text-sm">
                      <input
                        type="checkbox"
                        checked={it.sharedBy.includes(k)}
                        onChange={(e) =>
                          setItem(i, {
                            sharedBy: e.currentTarget.checked
                              ? [...it.sharedBy, k].sort((a, b) => a - b)
                              : it.sharedBy.filter((x) => x !== k),
                          })
                        }
                      />
                      {nameOf(k)}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          ))}
          <button
            type="button"
            class="btn-secondary btn-sm"
            disabled={st.items.length >= MAX_ITEMS}
            onClick={() => setSt((p) => ({ ...p, items: [...p.items, { name: '', amount: '', sharedBy: [] }] }))}
          >
            <Icon name="plus" />
            {s.addItem}
          </button>
        </section>
      )}

      <div class="grid gap-4 sm:grid-cols-3">
        <NumberField
          id="sb-service"
          label={s.service}
          value={st.service}
          onValue={(v) => set('service', v)}
          locale={locale}
          suffix="%"
          error={service != null && !pctOk(service) ? '0–100%' : null}
        />
        <NumberField
          id="sb-vat"
          label={s.vat}
          value={st.vat}
          onValue={(v) => set('vat', v)}
          locale={locale}
          suffix="%"
          error={vat != null && !pctOk(vat) ? '0–100%' : null}
        />
        <label class="check self-end">
          <input type="checkbox" checked={st.round} onChange={(e) => set('round', e.currentTarget.checked)} />
          {s.round}
        </label>
      </div>

      <fieldset class="space-y-3">
        <legend class="label">{s.payers}</legend>
        <Seg
          label={s.payers}
          value={st.payMode}
          onChange={(v) => set('payMode', v)}
          options={[
            { value: 'one', label: s.onePayer },
            { value: 'many', label: s.manyPayers },
          ]}
        />
        {st.payMode === 'one' ? (
          <div class="sm:max-w-sm">
            <label class="label" for="sb-payer">
              {s.payer}
            </label>
            <select id="sb-payer" class="field" value={st.payer} onChange={(e) => set('payer', Number(e.currentTarget.value))}>
              {st.names.map((_, i) => (
                <option key={i} value={i}>
                  {nameOf(i)}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div class="grid gap-3 sm:grid-cols-3">
            {st.names.map((_, i) => (
              <NumberField
                key={i}
                id={`sb-paid-${i}`}
                label={fmt(s.paidBy, { name: nameOf(i) })}
                value={st.paid[i] ?? ''}
                onValue={(v) => setSt((p) => ({ ...p, paid: p.paid.map((x, k) => (k === i ? v : x)) }))}
                locale={locale}
                suffix={cur}
              />
            ))}
          </div>
        )}
      </fieldset>

      {res && (
        <div class="space-y-5" aria-live="polite">
          <ResultTable title={s.summary}>
            <ResultRow label={s.subtotal} value={money(res.subtotal)} />
            {res.service > 0 && <ResultRow label={fmt(s.serviceAmt, { r: service! })} value={money(res.service)} />}
            {res.vat > 0 && <ResultRow label={fmt(s.vatAmt, { r: vat! })} value={money(res.vat)} />}
            <ResultRow label={s.total} value={money(res.total)} strong />
            {res.roundedTotal !== res.total && <ResultRow label={s.rounded} value={money(res.roundedTotal)} muted />}
            {st.mode === 'equal' && res.shares.every((x) => x === res.shares[0]) && (
              <ResultRow label={s.perPerson} value={money(res.shares[0] ?? 0)} highlight />
            )}
          </ResultTable>

          <section class="card overflow-x-auto p-4">
            <h2 class="mb-2 text-lg font-semibold">{s.shares}</h2>
            <table class="w-full min-w-[26rem] text-sm">
              <thead>
                <tr class="text-muted text-right">
                  <th scope="col" class="px-2 py-1 text-left">{s.cName}</th>
                  <th scope="col" class="px-2 py-1">{s.cShare}</th>
                  <th scope="col" class="px-2 py-1">{s.cPaid}</th>
                  <th scope="col" class="px-2 py-1">{s.cBalance}</th>
                </tr>
              </thead>
              <tbody class="divide-line divide-y">
                {res.shares.map((v, i) => (
                  <tr key={i} class="text-right">
                    <th scope="row" class="px-2 py-1 text-left font-normal">{nameOf(i)}</th>
                    <td class="px-2 py-1 font-mono font-semibold">{money(v)}</td>
                    <td class="px-2 py-1 font-mono">{money(paid[i] ?? 0)}</td>
                    <td class={`px-2 py-1 font-mono ${balances[i]! < 0 ? 'text-error' : balances[i]! > 0 ? 'text-success' : ''}`}>
                      {balances[i]! > 0 ? '+' : ''}
                      {money(balances[i]!)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {Math.abs(paidDiff) >= (st.round ? 1000 : 1) && (
            <Note kind="warning">
              {fmt(s.errPaid, { p: money(paidSum), t: money(res.roundedTotal), d: money(Math.abs(paidDiff)) })}
            </Note>
          )}

          <section class="card space-y-3 p-4">
            <h2 class="text-lg font-semibold">{s.settle}</h2>
            {transfers.length ? (
              <ul class="space-y-2">
                {transfers.map((t, i) => (
                  <li key={i} class="bg-surface-2 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2">
                    <span>{fmt(s.transfer, { from: nameOf(t.from), to: nameOf(t.to) })}</span>
                    <strong class="font-mono">{money(t.amount)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p class="hint">{s.noTransfer}</p>
            )}
            <CopyButton text={text} locale={locale} class="btn-secondary btn-sm" label={s.copy} />
            <p class="hint">
              {s.qr} <a href={locale === 'vi' ? '/tao-ma-qr-chuyen-khoan' : '/en/vietqr-generator'}>{s.qrLink}</a>.
            </p>
          </section>
        </div>
      )}

      <Note>{s.disclaimer}</Note>
    </div>
  );
}
