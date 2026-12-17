import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, Check, MapPin, Plus, Search, Star } from 'lucide-react';
import { useApp } from '../AppState';
import { CATEGORY_LABEL, CATEGORY_TINT } from '../labels';
import { PAY_METHODS, countryByIso, type PayMethodId } from '../region';
import type { Listing, MarketCategory, Order } from '../types';
import {
  BasketLink, BellLink, Button, Card, Chips, Empty, ErrorNote, Field, Initials, PhotoBox, Screen, SectionTitle, Stepper, TopBar, inputClass,
} from '../ui';

function isFresh(l: Listing) {
  return Date.now() - new Date(l.createdAt).getTime() < 36 * 3600 * 1000;
}

export function useCartLines() {
  const { cart, db } = useApp();
  return useMemo(() => cart
    .map((c) => ({ ...c, listing: db.listings.find((l) => l.id === c.listingId) }))
    .filter((c): c is { listingId: string; qty: number; listing: Listing } => Boolean(c.listing)), [cart, db.listings]);
}

export function Market() {
  const { db, t, fmt, addToCart } = useApp();
  const [cat, setCat] = useState<MarketCategory | 'all'>('all');
  const [q, setQ] = useState('');
  const lines = useCartLines();
  const listings = db.listings.filter((l) => l.active && l.quantity > 0 && l.farmId !== db.farm?.id);
  const cats = (Object.keys(CATEGORY_LABEL) as MarketCategory[]).filter((c) => listings.some((l) => l.category === c));
  const shown = listings
    .filter((l) => cat === 'all' || l.category === cat)
    .filter((l) => !q.trim() || `${l.name} ${l.farmName}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.listing.price, 0);
  const currency = lines[0]?.listing.currency;

  return (
    <Screen nav="market" footer={count > 0 ? (
      <Link to="/app/market/basket" className="flex h-14 items-center justify-between rounded-2xl bg-forest px-5 font-semibold text-white">
        <span>{t('{n} items · {total}', { n: count, total: fmt.money(total, currency) })}</span><span>{t('Checkout')}</span>
      </Link>
    ) : undefined}>
      <div className="flex items-center justify-between">
        <Link to="/app/profile" className="flex items-center gap-1.5 text-[13px] text-ink-muted"><MapPin size={14} />{t('Delivering to {place}', { place: db.profile?.location || t('your area') })} · <span className="font-semibold text-forest">{t('Change')}</span></Link>
        <div className="flex gap-2"><BellLink /><BasketLink /></div>
      </div>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[28px] font-bold tracking-tight">iFarm</h1>
        <span className="text-[15px] text-ink-muted">{t('Straight from farms near you')}</span>
      </div>
      <ErrorNote />
      <label className="flex h-12 items-center gap-2 rounded-xl border border-line bg-white px-3.5">
        <Search size={18} className="text-ink-muted" />
        <input className="flex-1 bg-transparent text-[15px] outline-none" placeholder={t('Eggs, broilers, plantain…')} value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="-mx-5 overflow-x-auto px-5">
        <Chips value={cat} onChange={setCat} options={[{ value: 'all' as const, label: t('All') }, ...cats.map((c) => ({ value: c, label: t(CATEGORY_LABEL[c]) }))]} />
      </div>
      {shown.length === 0 ? <Empty>{t('Nothing matches yet. Try another word.')}</Empty> : (
        <div className="grid grid-cols-2 gap-3">
          {shown.map((l) => (
            <Card key={l.id} className="flex flex-col overflow-hidden">
              <Link to={`/app/market/p/${l.id}`} className="relative">
                <PhotoBox label={t('[Photo]')} className="h-28 rounded-none" tint={CATEGORY_TINT[l.category]} src={l.photo} />
                {isFresh(l) && <span className="absolute left-2 top-2 rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-forest">{t('Today')}</span>}
              </Link>
              <div className="flex flex-1 flex-col gap-1 p-3">
                <Link to={`/app/market/p/${l.id}`} className="text-sm font-semibold leading-snug">{l.name}</Link>
                <span className="text-xs text-ink-muted">{l.farmName}{l.distanceKm !== undefined ? ` · ${fmt.distance(l.distanceKm)}` : ''}</span>
                <div className="mt-auto flex items-center justify-between pt-1">
                  <span className="text-sm font-semibold">{fmt.money(l.price, l.currency)}<span className="text-xs font-normal text-ink-muted"> / {l.unit}</span></span>
                  <button type="button" aria-label={t('Add {name} to basket', { name: l.name })} onClick={() => addToCart(l.id)} className="flex h-9 w-9 items-center justify-center rounded-full bg-harvest"><Plus size={18} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Screen>
  );
}

export function Product() {
  const { id } = useParams();
  const { db, t, fmt, addToCart } = useApp();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  const l = db.listings.find((x) => x.id === id);
  if (!l) return <Screen><TopBar title={t('Product')} back="/app/market" /><Empty>{t('This product is no longer on the market.')}</Empty></Screen>;
  const reviews = db.orders.filter((o) => o.farmId === l.farmId && o.review).slice(0, 3);
  const farmRating = db.orders.filter((o) => o.farmId === l.farmId && o.rating);
  const rating = farmRating.length ? (farmRating.reduce((s, o) => s + (o.rating ?? 0), 0) / farmRating.length).toFixed(1) : null;

  return (
    <Screen footer={
      <div className="flex items-center gap-3">
        <Stepper value={qty} onChange={setQty} max={l.quantity} />
        <Button className="flex-1" onClick={() => { addToCart(l.id, qty); navigate('/app/market/basket'); }}>{t('Add · {total}', { total: fmt.money(qty * l.price, l.currency) })}</Button>
      </div>
    }>
      <TopBar title="" back="/app/market" right={<BasketLink />} />
      <PhotoBox label={t('[Product photo]')} className="h-56" tint={CATEGORY_TINT[l.category]} src={l.photo} />
      <div className="flex flex-col gap-1">
        {isFresh(l) && <span className="self-start rounded-[10px] bg-forest-soft px-2.5 py-1 text-xs font-semibold text-forest">{t('Listed today')}</span>}
        <h1 className="font-display text-[26px] font-bold tracking-tight">{l.name}</h1>
        <span className="text-lg font-semibold">{fmt.money(l.price, l.currency)} <span className="text-sm font-normal text-ink-muted">{t('per {unit}', { unit: l.unit })}</span></span>
      </div>
      <Card className="flex items-center gap-3 p-3.5">
        <Initials name={l.farmName} tone="forest" />
        <div className="flex flex-1 flex-col">
          <span className="text-[15px] font-semibold">{l.farmName}</span>
          <span className="text-xs text-ink-muted">{[l.distanceKm !== undefined ? t('{d} away', { d: fmt.distance(l.distanceKm) }) : null, rating ? t('{r} rating from {n} orders', { r: rating, n: farmRating.length }) : null].filter(Boolean).join(' · ')}</span>
        </div>
        <BadgeCheck size={20} className="text-forest" />
      </Card>
      <div className="grid grid-cols-3 gap-2.5">
        <Card className="flex flex-col gap-0.5 p-3"><span className="text-xs text-ink-muted">{t('Sold per')}</span><span className="text-sm font-semibold">{l.unit}</span></Card>
        <Card className="flex flex-col gap-0.5 p-3"><span className="text-xs text-ink-muted">{t('In stock')}</span><span className="text-sm font-semibold">{l.quantity}</span></Card>
        <Card className="flex flex-col gap-0.5 p-3"><span className="text-xs text-ink-muted">{t('Get it by')}</span><span className="text-sm font-semibold">{[l.pickup && t('Pickup'), l.delivery && t('Delivery')].filter(Boolean).join(', ')}</span></Card>
      </div>
      {l.description && <p className="text-[15px] leading-relaxed">{l.description}</p>}
      {reviews.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <SectionTitle>{t('What buyers say')}</SectionTitle>
          {reviews.map((o) => (
            <Card key={o.id} className="flex flex-col gap-1 p-3.5">
              <span className="text-xs font-semibold text-ink-muted">{o.buyerName} · {t('{n} of 5', { n: o.rating ?? 5 })}</span>
              <span className="text-sm">{o.review}</span>
            </Card>
          ))}
        </section>
      )}
    </Screen>
  );
}

export function Basket() {
  const { t, fmt, setCartQty } = useApp();
  const lines = useCartLines();
  const farms = Array.from(new Set(lines.map((l) => l.listing.farmId)));
  const currency = lines[0]?.listing.currency;
  const total = lines.reduce((s, l) => s + l.qty * l.listing.price, 0);

  return (
    <Screen footer={lines.length ? (
      <div className="flex flex-col gap-3">
        <div className="flex justify-between text-sm"><span className="text-ink-muted">{t('Items')}</span><span className="font-semibold">{fmt.money(total, currency)}</span></div>
        <Link to="/app/market/checkout" className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{t('Go to checkout')}</Link>
      </div>
    ) : undefined}>
      <TopBar title={t('Basket')} back="/app/market" />
      {lines.length === 0 ? <Empty>{t('Your basket is empty.')} <Link to="/app/market" className="font-semibold text-forest">{t('Browse the market')}</Link></Empty> : (
        <>
          {farms.map((fid) => {
            const mine = lines.filter((l) => l.listing.farmId === fid);
            const l0 = mine[0].listing;
            return (
              <section key={fid} className="flex flex-col gap-2.5">
                <SectionTitle>{l0.farmName}</SectionTitle>
                <Card className="flex flex-col">
                  {mine.map((l) => (
                    <div key={l.listingId} className="flex items-center gap-3 border-b border-line-soft px-3.5 py-3 last:border-0">
                      <span className="h-12 w-12 shrink-0 rounded-xl" style={{ background: CATEGORY_TINT[l.listing.category] }} />
                      <span className="flex flex-1 flex-col"><span className="text-sm font-semibold">{l.listing.name}</span><span className="text-xs text-ink-muted">{fmt.money(l.listing.price, l.listing.currency)} / {l.listing.unit}</span></span>
                      <Stepper value={l.qty} min={0} max={l.listing.quantity} onChange={(n) => setCartQty(l.listingId, n)} />
                    </div>
                  ))}
                </Card>
              </section>
            );
          })}
          {farms.length > 1 && <p className="text-sm text-ink-muted">{t('Items from different farms become separate orders, each with its own pickup or delivery.')}</p>}
        </>
      )}
    </Screen>
  );
}

export function Checkout() {
  const { db, t, fmt, settings, placeOrders, startPayment } = useApp();
  const navigate = useNavigate();
  const lines = useCartLines();
  const canPickup = lines.every((l) => l.listing.pickup);
  const canDeliver = lines.every((l) => l.listing.delivery);
  const [mode, setMode] = useState<'pickup' | 'delivery'>(canPickup ? 'pickup' : 'delivery');
  const country = countryByIso(settings.country);
  const [pay, setPay] = useState<PayMethodId>(country.pay[0]);
  const [busy, setBusy] = useState(false);
  const farms = Array.from(new Set(lines.map((l) => l.listing.farmId)));
  const subtotal = lines.reduce((s, l) => s + l.qty * l.listing.price, 0);
  const fee = mode === 'delivery' ? farms.reduce((s, fid) => s + (lines.find((l) => l.listing.farmId === fid)?.listing.deliveryFee ?? 0), 0) : 0;
  const currency = lines[0]?.listing.currency;

  if (!lines.length) return <Screen><TopBar title={t('Checkout')} back="/app/market" /><Empty>{t('Your basket is empty.')}</Empty></Screen>;

  async function place() {
    setBusy(true);
    try {
      const orders = await placeOrders({ fulfilment: mode, payMethod: pay });
      if (pay !== 'cash' && orders.length) {
        // Test mode: open the payment screen instead of a real provider.
        const tx = await startPayment({ kind: 'order', refIds: orders.map((o) => o.id), amount: orders.reduce((s, o) => s + o.total, 0), currency: orders[0].currency, method: pay });
        navigate(`/app/pay/${tx.id}`);
        return;
      }
      navigate(orders.length === 1 ? `/app/market/orders/${orders[0].id}` : '/app/market/orders');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen footer={<Button onClick={place} disabled={busy}>{t('Place order · {total}', { total: fmt.money(subtotal + fee, currency) })}</Button>}>
      <TopBar title={t('Checkout')} back="/app/market/basket" />
      <ErrorNote />
      <Card className="flex flex-col gap-2 p-4">
        {lines.map((l) => (
          <div key={l.listingId} className="flex justify-between text-sm"><span>{l.qty} × {l.listing.name}</span><span className="font-semibold">{fmt.money(l.qty * l.listing.price, l.listing.currency)}</span></div>
        ))}
        <span className="text-xs text-ink-muted">{t('From {farms}', { farms: Array.from(new Set(lines.map((l) => l.listing.farmName))).join(', ') })}</span>
      </Card>
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('Get it by')}</SectionTitle>
        {canPickup && (
          <button type="button" onClick={() => setMode('pickup')} aria-pressed={mode === 'pickup'} className={`flex flex-col items-start rounded-2xl border bg-white px-4 py-3 text-left ${mode === 'pickup' ? 'border-forest' : 'border-line'}`}>
            <span className="text-[15px] font-semibold">{t('Farm pickup')}</span>
            <span className="text-xs text-ink-muted">{t('Free · the farm tells you when it’s ready')}</span>
          </button>
        )}
        {canDeliver && (
          <button type="button" onClick={() => setMode('delivery')} aria-pressed={mode === 'delivery'} className={`flex flex-col items-start rounded-2xl border bg-white px-4 py-3 text-left ${mode === 'delivery' ? 'border-forest' : 'border-line'}`}>
            <span className="text-[15px] font-semibold">{t('Delivery')}</span>
            <span className="text-xs text-ink-muted">{t('To {place} · {fee}', { place: db.profile?.location ?? '', fee: fmt.money(farms.reduce((s, fid) => s + (lines.find((l) => l.listing.farmId === fid)?.listing.deliveryFee ?? 0), 0), currency) })}</span>
          </button>
        )}
      </section>
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('Pay with')}</SectionTitle>
        <Card className="flex flex-col">
          {country.pay.map((m) => (
            <label key={m} className="flex cursor-pointer items-center gap-3 border-b border-line-soft px-3.5 py-3 last:border-0">
              <input type="radio" name="pay" checked={pay === m} onChange={() => setPay(m)} className="h-5 w-5 accent-forest" />
              <span className="rounded-md bg-paper px-1.5 py-0.5 text-[10px] font-bold text-ink-muted">{PAY_METHODS[m].short}</span>
              <span className="flex-1 text-[15px]">{m === 'momo' && country.momo.length ? `${t('Mobile money')} (${country.momo.join(', ')})` : t(PAY_METHODS[m].label)}</span>
            </label>
          ))}
        </Card>
        <p className="text-xs text-ink-muted">{t('Options shown depend on your country. Payments run in test mode for now, so no real money is taken.')}</p>
      </section>
    </Screen>
  );
}

const STEPS = (o: Order) => [
  { key: 'placed', title: 'Order placed' },
  { key: 'confirmed', title: 'Farmer confirmed' },
  { key: 'ready', title: o.fulfilment === 'delivery' ? 'Out for delivery' : 'Ready for pickup' },
  { key: 'received', title: 'Received' },
];

export function OrderTrack() {
  const { id } = useParams();
  const { db, t, fmt, setOrderStatus, startPayment } = useApp();
  const navigate = useNavigate();
  const o = db.orders.find((x) => x.id === id);
  if (!o) return <Screen><TopBar title={t('Your order')} back="/app/market/orders" /><Empty>{t('Order not found.')}</Empty></Screen>;
  const order = ['placed', 'confirmed', 'ready', 'received'];
  const at = order.indexOf(o.status);

  return (
    <Screen footer={
      o.status === 'received' ? (o.rating ? undefined : <Link to={`/app/market/orders/${o.id}/rate`} className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{t('Rate the farm')}</Link>)
        : o.status === 'declined' ? undefined
          : <Button variant={o.status === 'ready' ? 'primary' : 'ghost'} onClick={() => setOrderStatus(o, 'received')}>{t('I’ve received it')}</Button>
    }>
      <TopBar title={t('Your order')} back="/app/market/orders" />
      {o.buyerId === db.profile?.id && o.paymentStatus === 'pending' && o.payMethod !== 'cash' && o.status !== 'declined' && (
        <Button variant="accent" onClick={async () => { const tx = await startPayment({ kind: 'order', refIds: [o.id], amount: o.total, currency: o.currency, method: o.payMethod }); navigate(`/app/pay/${tx.id}`); }}>{t('Pay now · {total}', { total: fmt.money(o.total, o.currency) })}</Button>
      )}
      <Card className="flex flex-col gap-2 p-4">
        <div className="flex justify-between text-sm font-semibold"><span>#{o.code}</span><span>{fmt.money(o.total, o.currency)}</span></div>
        {o.lines.map((l) => <div key={l.listingId} className="flex justify-between text-sm"><span>{l.qty} × {l.name}</span><span>{fmt.money(l.qty * l.price, o.currency)}</span></div>)}
        {o.deliveryFee > 0 && <div className="flex justify-between text-sm text-ink-muted"><span>{t('Delivery')}</span><span>{fmt.money(o.deliveryFee, o.currency)}</span></div>}
        <span className="text-xs text-ink-muted">{o.farmName} · {t(PAY_METHODS[o.payMethod].label)} · {o.paymentStatus === 'paid' ? t('paid') : o.paymentStatus === 'pay_on_collection' ? t('pay on collection') : t('payment pending')}</span>
      </Card>
      {o.status === 'declined' ? (
        <p className="rounded-2xl bg-alarm-soft px-4 py-3 text-sm text-alarm-ink">{t('{farm} could not take this order. Nothing was charged.', { farm: o.farmName })}</p>
      ) : (
        <Card className="flex flex-col p-4">
          {STEPS(o).map((s, i) => {
            const done = i <= at;
            return (
              <div key={s.key} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${done ? 'border-leaf bg-leaf text-white' : 'border-line-strong bg-white'}`}>{done && <Check size={14} />}</span>
                  {i < 3 && <span className={`w-0.5 flex-1 ${i < at ? 'bg-leaf' : 'bg-line'}`} style={{ minHeight: 28 }} />}
                </div>
                <div className="pb-4"><span className={`text-[15px] font-semibold ${done ? '' : 'text-ink-muted'}`}>{t(s.title)}</span></div>
              </div>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

export function MyOrders() {
  const { db, t, fmt, addToCart } = useApp();
  const navigate = useNavigate();
  const mine = db.orders.filter((o) => o.buyerId === db.profile?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = mine.filter((o) => o.status !== 'received' && o.status !== 'declined');
  const past = mine.filter((o) => o.status === 'received' || o.status === 'declined');

  function reorder(o: Order) {
    o.lines.forEach((l) => { if (db.listings.some((x) => x.id === l.listingId && x.active)) addToCart(l.listingId, l.qty); });
    navigate('/app/market/basket');
  }

  return (
    <Screen nav="market">
      <TopBar title={t('My orders')} />
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('In progress')}</SectionTitle>
        {open.length === 0 ? <Empty>{t('No orders in progress.')}</Empty> : open.map((o) => (
          <Link key={o.id} to={`/app/market/orders/${o.id}`}><Card className="flex flex-col gap-1 p-4">
            <div className="flex justify-between text-sm font-semibold"><span>#{o.code} · {o.farmName}</span><span>{fmt.money(o.total, o.currency)}</span></div>
            <span className="text-xs text-ink-muted">{t(o.status === 'placed' ? 'Waiting for the farm to confirm' : o.status === 'confirmed' ? 'Confirmed by the farm' : o.fulfilment === 'pickup' ? 'Ready for pickup' : 'Out for delivery')}</span>
            <span className="text-sm font-semibold text-forest">{t('Track order')}</span>
          </Card></Link>
        ))}
      </section>
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('Past orders')}</SectionTitle>
        {past.length === 0 ? <Empty>{t('Nothing yet.')}</Empty> : (
          <Card className="flex flex-col">
            {past.map((o) => (
              <div key={o.id} className="flex flex-col gap-1 border-b border-line-soft px-3.5 py-3 last:border-0">
                <span className="text-sm font-semibold">{o.farmName}</span>
                <span className="text-xs text-ink-muted">{o.lines.map((l) => `${l.qty} × ${l.name}`).join(', ')}</span>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-muted">{fmt.short(o.createdAt)} · {fmt.money(o.total, o.currency)}{o.status === 'declined' ? ` · ${t('declined')}` : ''}</span>
                  <span className="flex gap-4">
                    {o.status === 'received' && !o.rating && <Link to={`/app/market/orders/${o.id}/rate`} className="font-semibold text-forest">{t('Rate')}</Link>}
                    {o.rating && <span className="flex items-center gap-0.5 text-harvest-deep"><Star size={12} fill="currentColor" />{o.rating}</span>}
                    <button type="button" onClick={() => reorder(o)} className="font-semibold text-forest">{t('Reorder')}</button>
                  </span>
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>
    </Screen>
  );
}

const STAR_WORDS = ['', 'Poor', 'Not great', 'Okay', 'Good', 'Excellent'];
const TAGS = ['Fresh', 'On time', 'Good price', 'Friendly'];

export function Rate() {
  const { id } = useParams();
  const { db, t, fmt, rateOrder } = useApp();
  const o = db.orders.find((x) => x.id === id);
  const [stars, setStars] = useState(o?.rating ?? 5);
  const [tags, setTags] = useState<string[]>(o?.tags ?? []);
  const [review, setReview] = useState(o?.review ?? '');
  const [done, setDone] = useState(false);
  if (!o) return <Screen><TopBar title={t('Rate your order')} back="/app/market/orders" /><Empty>{t('Order not found.')}</Empty></Screen>;

  if (done) {
    return (
      <Screen>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-forest-soft text-forest"><Check size={28} /></span>
          <h1 className="font-display text-2xl font-bold">{t('Thank you')}</h1>
          <p className="text-[15px] text-ink-muted">{t('Your review helps other buyers and helps {farm} grow.', { farm: o.farmName })}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" onClick={() => setDone(false)}>{t('Edit review')}</Button>
          <Link to="/app/market/orders" className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{t('Back to orders')}</Link>
        </div>
      </Screen>
    );
  }

  return (
    <Screen footer={<Button onClick={async () => { await rateOrder(o, stars, tags, review.trim()); setDone(true); }}>{t('Send review')}</Button>}>
      <TopBar title={t('Rate your order')} back={`/app/market/orders/${o.id}`} />
      <Card className="flex items-center gap-3 p-3.5">
        <Initials name={o.farmName} tone="forest" />
        <div className="flex flex-col"><span className="text-[15px] font-semibold">{o.farmName}</span><span className="text-xs text-ink-muted">{o.lines.map((l) => `${l.qty} × ${l.name}`).join(', ')} · {fmt.short(o.createdAt)} · {fmt.money(o.total, o.currency)}</span></div>
      </Card>
      <section className="flex flex-col items-center gap-2">
        <SectionTitle>{t('How was it?')}</SectionTitle>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={t('{n} of 5', { n })} onClick={() => setStars(n)}>
              <Star size={36} className={n <= stars ? 'text-harvest' : 'text-ink-faint'} fill={n <= stars ? 'currentColor' : 'none'} />
            </button>
          ))}
        </div>
        <span className="text-sm font-semibold">{t(STAR_WORDS[stars])}</span>
      </section>
      <Field label={t('What went well?')}>
        <div className="flex flex-wrap gap-2">
          {TAGS.map((tag) => {
            const on = tags.includes(tag);
            return <button key={tag} type="button" aria-pressed={on} onClick={() => setTags(on ? tags.filter((x) => x !== tag) : [...tags, tag])} className={`h-10 rounded-full border px-4 text-sm font-medium ${on ? 'border-forest bg-forest text-white' : 'border-line bg-white'}`}>{t(tag)}</button>;
          })}
        </div>
      </Field>
      <Field label={t('Write a review (optional)')}><textarea rows={4} className={`${inputClass} h-auto py-3`} value={review} onChange={(e) => setReview(e.target.value)} /></Field>
    </Screen>
  );
}
