import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Download, Plus } from 'lucide-react';
import { useApp } from '../AppState';
import { CATEGORY_LABEL, addDays } from '../labels';
import type { MarketCategory, Order, StockItem } from '../types';
import {
  Button, Card, Chips, Empty, ErrorNote, Field, Initials, Screen, SectionTitle, Stepper, Tabs, Toggle, TopBar, inputClass,
} from '../ui';

function daysLeft(s: StockItem) {
  return s.dailyUse ? Math.floor(s.quantity / s.dailyUse) : null;
}

export function Stock() {
  const { db, t, lang } = useApp();
  const [tab, setTab] = useState<'supply' | 'produce'>('supply');
  const items = db.stock.filter((s) => s.category === tab);
  const runningOut = db.stock.filter((s) => s.category === 'supply' && (daysLeft(s) ?? 99) <= 5);

  return (
    <Screen footer={<div className="grid grid-cols-2 gap-3">
      <Link to="/app/farm/record?type=feeding" className="flex h-14 items-center justify-center rounded-2xl border border-line bg-white font-semibold">{t('Record use')}</Link>
      <Link to={`/app/farm/stock/new?category=${tab}`} className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{t('Add stock')}</Link>
    </div>}>
      <TopBar title={t('Stock')} back="/app/farm" />
      <Tabs value={tab} onChange={setTab} options={[{ value: 'supply', label: t('Supplies') }, { value: 'produce', label: t('Produce') }]} />
      {tab === 'supply' && runningOut.length > 0 && (
        <div className="flex items-center gap-3 rounded-2xl bg-alarm-soft px-4 py-3 text-sm text-alarm-ink">
          <AlertTriangle size={18} />
          <span className="flex-1">{t('{n} items run out within 5 days at current use.', { n: runningOut.length })}</span>
          <Link to="/app/farm/stock/new?category=supply" className="font-semibold">{t('Reorder')}</Link>
        </div>
      )}
      {items.length === 0 ? <Empty>{t('Nothing here yet.')}</Empty> : (
        <Card className="flex flex-col">
          {items.map((s) => {
            const left = daysLeft(s);
            const pct = Math.min(100, Math.round((s.quantity / Math.max(1, s.capacity)) * 100));
            const tone = left !== null && left <= 5 ? 'bg-alarm' : left !== null && left <= 10 ? 'bg-harvest' : 'bg-leaf';
            const ink = left !== null && left <= 5 ? 'text-alarm' : left !== null && left <= 10 ? 'text-harvest-deep' : 'text-leaf';
            return (
              <div key={s.id} className="flex flex-col gap-2 border-b border-line-soft px-3.5 py-3 last:border-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[15px] font-semibold">{s.name}</span>
                  <span className="text-sm font-semibold">{s.quantity.toLocaleString(lang)} {s.unit}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-line-soft"><div className={`h-full ${tone}`} style={{ width: `${pct}%` }} /></div>
                <div className="flex justify-between text-xs">
                  <span className="text-ink-muted">{s.dailyUse ? t('Uses {n} {unit} a day', { n: s.dailyUse, unit: s.unit }) : s.note}</span>
                  <span className={`font-medium ${ink}`}>{left !== null ? t('{n} days left', { n: left }) : s.category === 'produce' ? t('ready now') : t('enough')}</span>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

export function AddStock() {
  const { db, t, settings, saveStock, addRecord } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const start = (params.get('category') as StockItem['category']) || 'supply';
  const [category, setCategory] = useState<StockItem['category']>(start);
  const options = db.stock.filter((s) => s.category === category);
  const [itemId, setItemId] = useState<string>(options[0]?.id ?? 'new');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('bags');
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState('');
  const [daily, setDaily] = useState('');
  const [supplier, setSupplier] = useState('');
  const item = db.stock.find((s) => s.id === itemId);

  async function save() {
    const n = parseFloat(qty) || 0;
    const use = parseFloat(daily);
    const next = item
      ? { ...item, quantity: item.quantity + n, capacity: Math.max(item.capacity, item.quantity + n), dailyUse: Number.isFinite(use) ? use : item.dailyUse }
      : { category, name: name.trim(), unit: unit.trim() || 'units', quantity: n, capacity: Math.max(n, 1), dailyUse: Number.isFinite(use) ? use : undefined };
    await saveStock(next);
    const price = parseFloat(cost) || 0;
    if (price > 0) {
      await addRecord({ type: 'purchase', date: new Date().toISOString(), title: `${next.name}, ${n} ${next.unit}`, detail: supplier.trim() ? `${t('Supplier')}: ${supplier.trim()}` : '', cost: price });
    }
    navigate('/app/farm/stock');
  }

  return (
    <Screen footer={<Button onClick={save} disabled={!qty || (!item && !name.trim())}>{t('Save stock')}</Button>}>
      <TopBar title={t('Add stock')} back="/app/farm/stock" />
      <ErrorNote />
      <Chips value={category} onChange={(c) => { setCategory(c); setItemId(db.stock.find((s) => s.category === c)?.id ?? 'new'); }} options={[{ value: 'supply' as const, label: t('Supplies') }, { value: 'produce' as const, label: t('Produce') }]} />
      <Field label={t('Item')}>
        <select className={inputClass} value={itemId} onChange={(e) => setItemId(e.target.value)}>
          {options.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.quantity} {s.unit})</option>)}
          <option value="new">{t('Something new…')}</option>
        </select>
      </Field>
      {!item && (
        <div className="grid grid-cols-[1fr_110px] gap-3">
          <Field label={t('Name')}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label={t('Unit')}><input className={inputClass} value={unit} onChange={(e) => setUnit(e.target.value)} /></Field>
        </div>
      )}
      <Field label={t('Quantity added ({unit})', { unit: item?.unit ?? unit })}><input inputMode="decimal" className={inputClass} value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
      {category === 'supply' && (
        <>
          <Field label={t('Used per day ({unit})', { unit: item?.unit ?? unit })} hint={t('iFarm warns you before it runs out.')}><input inputMode="decimal" className={inputClass} value={daily} placeholder={item?.dailyUse ? String(item.dailyUse) : ''} onChange={(e) => setDaily(e.target.value)} /></Field>
          <Field label={t('Supplier')}><input className={inputClass} value={supplier} onChange={(e) => setSupplier(e.target.value)} /></Field>
        </>
      )}
      <Field label={t('Total cost (goes into Money)')}>
        <div className="flex items-center gap-2"><input inputMode="decimal" className={inputClass} value={cost} placeholder="0" onChange={(e) => setCost(e.target.value)} /><span className="text-sm font-semibold text-ink-muted">{settings.currency === 'XAF' ? 'FCFA' : settings.currency}</span></div>
      </Field>
    </Screen>
  );
}

const SELL_CATEGORIES: MarketCategory[] = ['poultry', 'eggs', 'rabbit', 'livestock', 'fish', 'produce', 'other'];

function guessCategory(name: string): MarketCategory {
  const n = name.toLowerCase();
  if (/egg/.test(n)) return 'eggs';
  if (/broiler|chicken|hen|duck|turkey|chick|poultry|fowl/.test(n)) return 'poultry';
  if (/rabbit|lapin/.test(n)) return 'rabbit';
  if (/fish|tilapia|catfish/.test(n)) return 'fish';
  if (/goat|sheep|cow|cattle|pig|guinea/.test(n)) return 'livestock';
  if (/manure|compost/.test(n)) return 'other';
  return 'produce';
}

export function Sell() {
  const { db, t, fmt, settings, publishListing, setListingActive, plan } = useApp();
  const navigate = useNavigate();
  const produce = db.stock.filter((s) => s.category === 'produce' && s.quantity > 0);
  const mine = db.listings.filter((l) => l.farmId === db.farm?.id);
  const [pick, setPick] = useState<string>(produce[0]?.id ?? 'other');
  const item = produce.find((p) => p.id === pick);
  const [customName, setCustomName] = useState('');
  const [customUnit, setCustomUnit] = useState('');
  const [qty, setQty] = useState(Math.min(20, item?.quantity ?? 1));
  const previous = mine.find((l) => l.stockItemId === pick);
  const [price, setPrice] = useState(previous ? String(previous.price) : '');
  const [category, setCategory] = useState<MarketCategory>(guessCategory(item?.name ?? ''));
  const [pickup, setPickup] = useState(true);
  const [delivery, setDelivery] = useState(true);
  const [fee, setFee] = useState('1000');
  const [description, setDescription] = useState('');

  const name = item?.name ?? customName;
  const unitWord = item ? item.unit.replace(/s$/, '') : customUnit || 'unit';
  const others = db.listings.filter((l) => l.farmId !== db.farm?.id && l.currency === settings.currency && l.category === category);
  const hint = others.length
    ? t('Other farms list {category} at {min} to {max} per unit right now.', { category: t(CATEGORY_LABEL[category]).toLowerCase(), min: fmt.money(Math.min(...others.map((o) => o.price))), max: fmt.money(Math.max(...others.map((o) => o.price))) })
    : '';
  const p = parseFloat(price) || 0;

  function choose(id: string) {
    setPick(id);
    const it = produce.find((x) => x.id === id);
    setQty(Math.min(qty, it?.quantity ?? 999));
    setCategory(guessCategory(it?.name ?? customName));
    const prev = mine.find((l) => l.stockItemId === id);
    if (prev) setPrice(String(prev.price));
  }

  async function publish() {
    const result = await publishListing({
      stockItemId: item?.id, name: name.trim(), category, unit: unitWord, price: p, quantity: qty, pickup, delivery,
      deliveryFee: delivery ? parseFloat(fee) || 0 : 0, description: description.trim(),
    });
    if (result === 'limit') navigate(`/app/plans/limit?item=${encodeURIComponent(name.trim())}`);
    else navigate('/app/farm');
  }

  const active = mine.filter((l) => l.active);

  return (
    <Screen nav="farm" footer={
      <div className="flex items-center gap-4">
        <div className="flex flex-1 flex-col"><span className="text-xs text-ink-muted">{t('You’ll earn')}</span><span className="font-display text-xl font-bold">{fmt.money(p * qty)}</span></div>
        <Button className="w-auto flex-[1.4]" onClick={publish} disabled={!name.trim() || p <= 0 || qty <= 0 || (!pickup && !delivery)}>{t('Publish to market')}</Button>
      </div>
    }>
      <TopBar title={t('New listing')} />
      <ErrorNote />
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('What are you selling?')}</SectionTitle>
        <Card className="flex flex-col">
          {produce.map((s) => (
            <label key={s.id} className="flex cursor-pointer items-center gap-3 border-b border-line-soft px-3.5 py-3 last:border-0">
              <input type="radio" name="product" checked={pick === s.id} onChange={() => choose(s.id)} className="h-5 w-5 accent-forest" />
              <span className="flex flex-1 flex-col"><span className="text-[15px] font-semibold">{s.name}</span><span className="text-xs text-ink-muted">{s.quantity} {s.unit} · {s.note ?? t('in stock')}</span></span>
            </label>
          ))}
          <label className="flex cursor-pointer items-center gap-3 px-3.5 py-3">
            <input type="radio" name="product" checked={pick === 'other'} onChange={() => choose('other')} className="h-5 w-5 accent-forest" />
            <span className="text-[15px] font-semibold">{t('Something else')}</span>
          </label>
        </Card>
        {pick === 'other' && (
          <div className="grid grid-cols-[1fr_110px] gap-3">
            <Field label={t('Product name')}><input className={inputClass} value={customName} onChange={(e) => { setCustomName(e.target.value); setCategory(guessCategory(e.target.value)); }} /></Field>
            <Field label={t('Sold per')}><input className={inputClass} value={customUnit} placeholder="kg" onChange={(e) => setCustomUnit(e.target.value)} /></Field>
          </div>
        )}
      </section>
      <Field label={t('Market section')}>
        <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as MarketCategory)}>
          {SELL_CATEGORIES.map((c) => <option key={c} value={c}>{t(CATEGORY_LABEL[c])}</option>)}
        </select>
      </Field>
      <div className="flex items-end justify-between gap-4">
        <Field label={t('Quantity')}><Stepper value={qty} onChange={setQty} max={item?.quantity ?? 9999} /></Field>
        <Field label={t('Price per {unit}', { unit: unitWord })}>
          <div className="flex items-center gap-2"><input inputMode="decimal" className={`${inputClass} w-32`} value={price} onChange={(e) => setPrice(e.target.value)} /><span className="text-sm font-semibold text-ink-muted">{settings.currency === 'XAF' ? 'FCFA' : settings.currency}</span></div>
        </Field>
      </div>
      {hint && <p className="-mt-2 text-xs text-ink-muted">{hint}</p>}
      <section className="flex flex-col gap-3">
        <SectionTitle>{t('How buyers get it')}</SectionTitle>
        <Card className="flex flex-col gap-4 p-4">
          <Toggle on={pickup} onChange={setPickup} label={t('Farm pickup')} meta={db.farm?.pickupNote || db.farm?.location} />
          <Toggle on={delivery} onChange={setDelivery} label={t('Delivery')} />
          {delivery && <Field label={t('Delivery fee')}><input inputMode="decimal" className={inputClass} value={fee} onChange={(e) => setFee(e.target.value)} /></Field>}
        </Card>
      </section>
      <Field label={t('Description')}><textarea rows={3} className={`${inputClass} h-auto py-3`} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('What buyers should know: size, breed, feed, freshness.')} /></Field>

      <section className="flex flex-col gap-2.5">
        <SectionTitle right={<span className="text-[13px] text-ink-muted">{plan.limits.listings === Infinity ? t('{n} for sale', { n: active.length }) : t('{n} of {max} for sale', { n: active.length, max: plan.limits.listings })}</span>}>{t('On the market now')}</SectionTitle>
        {mine.length === 0 ? <Empty>{t('Nothing listed yet.')}</Empty> : (
          <Card className="flex flex-col px-3.5">
            {mine.map((l) => (
              <div key={l.id} className="border-b border-line-soft py-3 last:border-0">
                <Toggle on={l.active} onChange={(v) => setListingActive(l.id, v)} label={l.name} meta={`${l.quantity} · ${fmt.money(l.price, l.currency)} / ${l.unit}`} />
              </div>
            ))}
          </Card>
        )}
      </section>
    </Screen>
  );
}

export function FarmOrders() {
  const { db, t, fmt, setOrderStatus } = useApp();
  const [tab, setTab] = useState<0 | 1 | 2>(0);
  const mine = db.orders.filter((o) => o.farmId === db.farm?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const groups: Order[][] = [
    mine.filter((o) => o.status === 'placed'),
    mine.filter((o) => o.status === 'confirmed' || o.status === 'ready'),
    mine.filter((o) => o.status === 'received' || o.status === 'declined'),
  ];
  const payLine = (o: Order) =>
    o.paymentStatus === 'paid' ? t('Paid · {method}', { method: t(o.payMethod === 'momo' ? 'Mobile money' : o.payMethod === 'cash' ? 'cash' : o.payMethod) })
      : o.paymentStatus === 'pay_on_collection' ? t('Pay on collection') : t('Payment pending');

  return (
    <Screen>
      <TopBar title={t('Orders')} back="/app/farm" />
      <Tabs value={tab} onChange={setTab} options={[
        { value: 0 as const, label: `${t('New')} (${groups[0].length})` },
        { value: 1 as const, label: `${t('To hand over')} (${groups[1].length})` },
        { value: 2 as const, label: `${t('Done')} (${groups[2].length})` },
      ]} />
      {groups[tab].length === 0 ? <Empty>{t('Nothing here right now.')}</Empty> : groups[tab].map((o) => (
        <Card key={o.id} className="flex flex-col gap-3 p-4">
          <div className="flex items-center gap-3">
            <Initials name={o.buyerName} />
            <div className="flex flex-1 flex-col"><span className="text-[15px] font-semibold">{o.buyerName}</span><span className="text-xs text-ink-muted">{fmt.short(o.createdAt)} {fmt.time(o.createdAt)} · #{o.code}</span></div>
            <span className="font-semibold">{fmt.money(o.total, o.currency)}</span>
          </div>
          <div className="whitespace-pre-line text-sm">{o.lines.map((l) => `${l.qty} × ${l.name}`).join('\n')}</div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-[10px] bg-forest-soft px-2.5 py-1 font-medium text-forest">{payLine(o)}</span>
            <span className="rounded-[10px] bg-harvest-soft px-2.5 py-1 font-medium text-harvest-ink">{o.fulfilment === 'pickup' ? t('Pickup') : t('Delivery')}{o.status === 'ready' ? ` · ${t('ready')}` : ''}</span>
            {o.status === 'declined' && <span className="rounded-[10px] bg-alarm-soft px-2.5 py-1 font-medium text-alarm">{t('Declined')}</span>}
            {o.rating && <span className="rounded-[10px] bg-sky-soft px-2.5 py-1 font-medium text-sky-ink">★ {o.rating}</span>}
          </div>
          {o.status === 'placed' && (
            <div className="grid grid-cols-2 gap-3">
              <Button variant="danger" onClick={() => setOrderStatus(o, 'declined')}>{t('Decline')}</Button>
              <Button onClick={() => setOrderStatus(o, 'confirmed')}>{t('Accept')}</Button>
            </div>
          )}
          {o.status === 'confirmed' && (
            <div className="grid grid-cols-2 gap-3">
              <Button variant="ghost" onClick={() => setOrderStatus(o, 'ready')}>{o.fulfilment === 'pickup' ? t('Ready for pickup') : t('Out for delivery')}</Button>
              <Button onClick={() => setOrderStatus(o, 'received')}>{t('Handed over')}</Button>
            </div>
          )}
          {o.status === 'ready' && <Button onClick={() => setOrderStatus(o, 'received')}>{t('Mark as handed over')}</Button>}
        </Card>
      ))}
    </Screen>
  );
}

type Period = 'week' | 'month' | 'year';

export function Money() {
  const { db, t, fmt, lang, plan } = useApp();
  const navigate = useNavigate();
  const [period, setPeriod] = useState<Period>('month');
  const now = new Date();
  const from = period === 'week' ? new Date(addDays(-7)) : period === 'month' ? new Date(now.getFullYear(), now.getMonth(), 1) : new Date(now.getFullYear(), 0, 1);

  const tx = useMemo(() => {
    const sales = db.orders
      .filter((o) => o.farmId === db.farm?.id && o.status !== 'declined' && o.status !== 'placed')
      .map((o) => ({ id: o.id, date: o.createdAt, what: t('Order from {name}', { name: o.buyerName }), meta: `#${o.code}`, amount: o.subtotal, lines: o.lines }));
    const costs = db.records.filter((r) => r.cost > 0).map((r) => ({ id: r.id, date: r.date, what: r.title, meta: r.detail, amount: -r.cost, lines: [] as Order['lines'] }));
    return [...sales, ...costs].sort((a, b) => b.date.localeCompare(a.date));
  }, [db, t]);

  const inPeriod = tx.filter((x) => new Date(x.date) >= from);
  const income = inPeriod.filter((x) => x.amount > 0).reduce((s, x) => s + x.amount, 0);
  const costs = -inPeriod.filter((x) => x.amount < 0).reduce((s, x) => s + x.amount, 0);

  const months = Array.from({ length: 6 }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - 4 + i, 1);
    const inM = tx.filter((x) => new Date(x.date) >= start && new Date(x.date) < end);
    return {
      label: new Intl.DateTimeFormat(lang, { month: 'short' }).format(start),
      inc: inM.filter((x) => x.amount > 0).reduce((s, x) => s + x.amount, 0),
      cost: -inM.filter((x) => x.amount < 0).reduce((s, x) => s + x.amount, 0),
    };
  });
  const peak = Math.max(1, ...months.map((m) => Math.max(m.inc, m.cost)));

  const byProduct = new Map<string, number>();
  inPeriod.forEach((x) => x.lines.forEach((l) => byProduct.set(l.name, (byProduct.get(l.name) ?? 0) + l.price * l.qty)));
  const sources = [...byProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

  function exportCsv() {
    if (!plan.limits.reports) {
      navigate('/app/plans');
      return;
    }
    const rows = [['Date', 'What', 'Detail', 'Amount'], ...tx.map((x) => [x.date.slice(0, 10), x.what, x.meta, String(x.amount)])];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `ifarm-money-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Screen nav="farm">
      <TopBar title={t('Money')} right={<button type="button" onClick={exportCsv} className="flex items-center gap-1.5 text-sm font-semibold text-forest"><Download size={16} />{plan.limits.reports ? t('Export') : t('Export (Pro)')}</button>} />
      <Tabs value={period} onChange={setPeriod} options={[{ value: 'week' as const, label: t('Week') }, { value: 'month' as const, label: t('Month') }, { value: 'year' as const, label: t('Year') }]} />
      <div className="grid grid-cols-3 gap-2.5">
        <Card className="flex flex-col gap-0.5 p-3"><span className="text-xs text-ink-muted">{t('Income')}</span><span className="text-sm font-semibold text-forest">{fmt.money(income)}</span></Card>
        <Card className="flex flex-col gap-0.5 p-3"><span className="text-xs text-ink-muted">{t('Costs')}</span><span className="text-sm font-semibold text-harvest-deep">{fmt.money(costs)}</span></Card>
        <Card className="flex flex-col gap-0.5 bg-forest p-3 text-white"><span className="text-xs text-forest-mist">{t('Profit')}</span><span className="text-sm font-semibold">{fmt.money(income - costs)}</span></Card>
      </div>
      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between text-xs text-ink-muted">
          <span>{t('Last 6 months')}</span>
          <span className="flex gap-3"><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-forest" />{t('Income')}</span><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-harvest" />{t('Costs')}</span></span>
        </div>
        <div className="flex h-28 items-end justify-between gap-2">
          {months.map((m) => (
            <div key={m.label} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-24 items-end gap-0.5">
                <div className="w-2.5 rounded-sm bg-forest" style={{ height: `${Math.round((m.inc / peak) * 96)}px` }} />
                <div className="w-2.5 rounded-sm bg-harvest" style={{ height: `${Math.round((m.cost / peak) * 96)}px` }} />
              </div>
              <span className="text-[11px] text-ink-muted">{m.label}</span>
            </div>
          ))}
        </div>
      </Card>
      {sources.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <SectionTitle>{t('Where money comes from')}</SectionTitle>
          <Card className="flex flex-col">
            {sources.map(([name, amt]) => (
              <div key={name} className="flex justify-between border-b border-line-soft px-3.5 py-3 text-sm last:border-0"><span>{name}</span><span className="font-semibold">{Math.round((amt / Math.max(1, income)) * 100)}%</span></div>
            ))}
          </Card>
        </section>
      )}
      <section className="flex flex-col gap-2.5">
        <SectionTitle right={<Link to="/app/farm/stock/new" className="flex items-center gap-1 text-[13px] font-semibold text-forest"><Plus size={14} />{t('Add a cost')}</Link>}>{t('Recent')}</SectionTitle>
        {tx.length === 0 ? <Empty>{t('No money in or out yet.')}</Empty> : (
          <Card className="flex flex-col">
            {tx.slice(0, 8).map((x) => (
              <div key={x.id} className="flex items-center gap-3 border-b border-line-soft px-3.5 py-3 last:border-0">
                <span className="flex flex-1 flex-col"><span className="text-sm font-semibold">{x.what}</span><span className="text-xs text-ink-muted">{[x.meta, fmt.short(x.date)].filter(Boolean).join(' · ')}</span></span>
                <span className={`text-sm font-semibold ${x.amount > 0 ? 'text-forest' : 'text-harvest-deep'}`}>{x.amount > 0 ? '+' : '−'}{fmt.money(Math.abs(x.amount))}</span>
              </div>
            ))}
          </Card>
        )}
      </section>
    </Screen>
  );
}
