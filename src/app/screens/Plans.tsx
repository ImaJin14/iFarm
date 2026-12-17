import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useApp } from '../AppState';
import { PLANS, PRICES_ARE_PLACEHOLDERS, UNLIMITED, planById, priceOf, type Cycle, type PlanId } from '../plans';
import { CURRENCIES, PAY_METHODS, countryByIso, type CurrencyCode, type PayMethodId } from '../region';
import { Button, Card, ErrorNote, Screen, SectionTitle, Tabs, Toggle, TopBar, inputClass } from '../ui';

function PlaceholderNote() {
  const { t } = useApp();
  if (!PRICES_ARE_PLACEHOLDERS) return null;
  return <p className="rounded-xl bg-harvest-soft px-3.5 py-2.5 text-xs text-harvest-ink">{t('Prices shown are placeholders until the real prices are set.')}</p>;
}

export function Plans() {
  const { t, fmt, plan, settings } = useApp();
  const [cycle, setCycle] = useState<Cycle>('month');
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);

  return (
    <Screen>
      <TopBar title={t('Choose a plan')} back />
      <p className="text-[15px] text-ink-muted">{t('Start free. Upgrade when your farm grows. Change or cancel any time.')}</p>
      <div className="flex items-center gap-3">
        <div className="flex-1"><Tabs value={cycle} onChange={setCycle} options={[{ value: 'month' as const, label: t('Monthly') }, { value: 'year' as const, label: t('Yearly · 2 months free') }]} /></div>
        <select aria-label={t('Currency')} className={`${inputClass} w-24`} value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
          {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
        </select>
      </div>
      <PlaceholderNote />
      {PLANS.map((p) => {
        const current = p.id === plan.id;
        const price = priceOf(p.id, currency, cycle);
        return (
          <Card key={p.id} className={`flex flex-col gap-3 p-4 ${p.id === 'pro' ? 'border-2 border-forest' : ''}`}>
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="font-display text-xl font-bold">{t(p.name)}</span>
                <span className="text-xs text-ink-muted">{t(p.tagline)}</span>
              </div>
              {current && <span className="rounded-[10px] bg-forest-soft px-2.5 py-1 text-xs font-semibold text-forest">{t('Current plan')}</span>}
              {!current && p.id === 'pro' && <span className="rounded-[10px] bg-harvest px-2.5 py-1 text-xs font-semibold">{t('Most popular')}</span>}
            </div>
            <span className="text-2xl font-semibold">{price === 0 ? t('Free') : fmt.money(price, currency)}{price > 0 && <span className="text-sm font-normal text-ink-muted"> / {cycle === 'year' ? t('year') : t('month')}</span>}</span>
            <ul className="flex flex-col gap-1.5">
              {p.features.map((f) => <li key={f} className="flex gap-2 text-sm"><Check size={16} className="mt-0.5 shrink-0 text-leaf" />{t(f)}</li>)}
            </ul>
            {!current && (p.id === 'starter'
              ? <Link to="/app/subscription" className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold">{t('Move to Starter')}</Link>
              : <Link to={`/app/plans/subscribe?plan=${p.id}&cycle=${cycle}`} className={`flex h-12 items-center justify-center rounded-xl font-semibold ${p.id === 'pro' ? 'bg-forest text-white' : 'border border-line'}`}>{t('Choose {plan}', { plan: t(p.name) })}</Link>)}
          </Card>
        );
      })}
    </Screen>
  );
}

export function Subscribe() {
  const { t, fmt, settings, subscribe, startPayment, db } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const planId = (params.get('plan') as PlanId) || 'pro';
  const p = planById(planId);
  const [cycle, setCycle] = useState<Cycle>((params.get('cycle') as Cycle) || 'month');
  const country = countryByIso(settings.country);
  const [pay, setPay] = useState<PayMethodId>(db.subscription?.payMethod ?? country.pay[0]);
  const [renew, setRenew] = useState(true);
  const [busy, setBusy] = useState(false);
  const price = priceOf(planId, settings.currency, cycle);

  return (
    <Screen footer={
      <Button disabled={busy} onClick={async () => {
        setBusy(true);
        try {
          if (price <= 0 || !db.farm) { await subscribe(planId, cycle, pay, renew); navigate('/app/subscription'); return; }
          // Test mode: the plan starts once the test payment is approved.
          const tx = await startPayment({ kind: 'plan', refIds: [db.farm.id], amount: price, currency: settings.currency, method: pay, planChoice: { plan: planId, cycle, autoRenew: renew } });
          navigate(`/app/pay/${tx.id}`);
        } finally { setBusy(false); }
      }}>
        {t('Start {plan}', { plan: t(p.name) })}
      </Button>
    }>
      <TopBar title={t('Subscribe to {plan}', { plan: t(p.name) })} back="/app/plans" />
      <ErrorNote />
      <Tabs value={cycle} onChange={setCycle} options={[{ value: 'month' as const, label: t('Monthly') }, { value: 'year' as const, label: t('Yearly') }]} />
      <Card className="flex flex-col gap-1 p-4">
        <span className="text-sm text-ink-muted">{t(p.name)} · {cycle === 'year' ? t('yearly') : t('monthly')}</span>
        <span className="text-2xl font-semibold">{fmt.money(price, settings.currency)}</span>
        {cycle === 'year' && <span className="text-xs text-leaf">{t('You save {amount} a year', { amount: fmt.money(priceOf(planId, settings.currency, 'month') * 2, settings.currency) })}</span>}
      </Card>
      <PlaceholderNote />
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('Pay with')}</SectionTitle>
        <Card className="flex flex-col">
          {country.pay.filter((m) => m !== 'cash').map((m) => (
            <label key={m} className="flex cursor-pointer items-center gap-3 border-b border-line-soft px-3.5 py-3 last:border-0">
              <input type="radio" name="pay" checked={pay === m} onChange={() => setPay(m)} className="h-5 w-5 accent-forest" />
              <span className="flex-1 text-[15px]">{m === 'momo' && country.momo.length ? `${t('Mobile money')} (${country.momo.join(', ')})` : t(PAY_METHODS[m].label)}</span>
            </label>
          ))}
        </Card>
      </section>
      <Toggle on={renew} onChange={setRenew} label={t('Renew automatically')} meta={t('You can turn this off any time.')} />
      <p className="text-xs text-ink-muted">{t('Payments run in test mode for now: you approve a test payment and no real money is taken.')}</p>
    </Screen>
  );
}

function limitText(n: number, t: (k: string, v?: Record<string, string | number>) => string) {
  return n === UNLIMITED ? t('Unlimited') : String(n);
}

export function Subscription() {
  const { db, t, fmt, plan, setAutoRenew, cancelSubscription, subscribe } = useApp();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const s = db.subscription;
  const usage = [
    { label: t('Animals'), used: db.animals.reduce((n, a) => n + a.count, 0), max: plan.limits.animals },
    { label: t('Products for sale'), used: db.listings.filter((l) => l.farmId === db.farm?.id && l.active).length, max: plan.limits.listings },
    { label: t('Team members'), used: db.members.length + 1, max: plan.limits.members },
  ];
  const paid = s && plan.id !== 'starter';

  return (
    <Screen>
      <TopBar title={t('My subscription')} back="/app/profile" />
      <ErrorNote />
      <Card className="flex flex-col gap-2 bg-forest p-4 text-white">
        <span className="text-sm opacity-80">{t('Your plan')}</span>
        <span className="font-display text-2xl font-bold">{t(plan.name)}</span>
        {paid ? (
          <span className="text-sm opacity-90">
            {fmt.money(s.amount, s.currency)} / {s.cycle === 'year' ? t('year') : t('month')} · {s.status === 'cancelling' ? t('Ends {date}', { date: fmt.date(s.renewsAt) }) : s.autoRenew ? t('Renews {date}', { date: fmt.date(s.renewsAt) }) : t('Ends {date}', { date: fmt.date(s.renewsAt) })}
          </span>
        ) : <span className="text-sm opacity-90">{t('Free')}</span>}
      </Card>
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('What you use')}</SectionTitle>
        <Card className="flex flex-col gap-3 p-4">
          {usage.map((u) => (
            <div key={u.label} className="flex flex-col gap-1">
              <div className="flex justify-between text-sm"><span>{u.label}</span><span className="text-ink-muted">{u.used} / {limitText(u.max, t)}</span></div>
              {u.max !== UNLIMITED && <div className="h-2 rounded-full bg-line-soft"><div className={`h-2 rounded-full ${u.used >= u.max ? 'bg-alarm' : 'bg-forest'}`} style={{ width: `${Math.min(100, (u.used / u.max) * 100)}%` }} /></div>}
            </div>
          ))}
        </Card>
      </section>
      {paid && (
        <>
          <Toggle on={s.autoRenew} onChange={(v) => setAutoRenew(v)} label={t('Renew automatically')} meta={t(PAY_METHODS[s.payMethod].label)} />
          {s.history.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <SectionTitle>{t('History')}</SectionTitle>
              <Card className="flex flex-col">
                {s.history.map((h, i) => (
                  <div key={i} className="flex justify-between border-b border-line-soft px-4 py-3 text-sm last:border-0"><span>{fmt.date(h.date)} · {h.label}</span><span className="font-semibold">{fmt.money(h.amount, s.currency)}</span></div>
                ))}
              </Card>
              <p className="text-xs text-ink-muted">{t('No payment provider is connected yet, so these are records of plan changes, not charges.')}</p>
            </section>
          )}
        </>
      )}
      <Link to="/app/plans" className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{t('Change plan')}</Link>
      {paid && (s.status === 'cancelling' ? (
        <Button variant="ghost" onClick={() => cancelSubscription(false)}>{t('Keep {plan}', { plan: t(plan.name) })}</Button>
      ) : confirm ? (
        <Card className="flex flex-col gap-3 p-4">
          <span className="text-sm">{t('Your farm keeps {plan} until {date}, then moves to Starter.', { plan: t(plan.name), date: fmt.date(s.renewsAt) })}</span>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="ghost" onClick={() => setConfirm(false)}>{t('Keep it')}</Button>
            <Button variant="danger" onClick={async () => { await cancelSubscription(true); setConfirm(false); }}>{t('Cancel plan')}</Button>
          </div>
        </Card>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className="text-sm font-semibold text-alarm">{t('Cancel subscription')}</button>
      ))}
      {!paid && plan.id !== 'starter' && (
        <Button variant="ghost" onClick={async () => { await subscribe('starter', 'month', 'cash', false); navigate('/app/profile'); }}>{t('Move to Starter')}</Button>
      )}
    </Screen>
  );
}

export function Limit() {
  const { db, t, fmt, plan, settings, setListingActive } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const w = params.get('what');
  const what: 'animals' | 'members' | 'listings' = w === 'animals' || w === 'members' ? w : 'listings';
  const item = params.get('item');
  const mine = db.listings.filter((l) => l.farmId === db.farm?.id && l.active);
  const pro = planById('pro');
  if (plan.limits[what] === UNLIMITED) return <Navigate to="/app/subscription" replace />;

  return (
    <Screen footer={
      <div className="flex flex-col gap-2">
        <Link to="/app/plans/subscribe?plan=pro" className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{t('Upgrade to Pro · {price} / month', { price: fmt.money(priceOf('pro', settings.currency, 'month'), settings.currency) })}</Link>
        <Button variant="ghost" onClick={() => navigate(what === 'animals' ? '/app/farm/animals' : what === 'members' ? '/app/team' : '/app/farm/sell')}>{t('Stay on {plan}', { plan: t(plan.name) })}</Button>
      </div>
    }>
      <TopBar title="" back />
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[26px] font-bold tracking-tight">
          {what === 'animals' ? t('You’ve reached {n} animals', { n: limitText(plan.limits.animals, t) })
            : what === 'members' ? t('Your team is full')
              : t('You have {n} products for sale', { n: mine.length })}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {what === 'animals'
            ? t('{plan} lets you keep {n} animals. Upgrade to add more.', { plan: t(plan.name), n: limitText(plan.limits.animals, t) })
            : what === 'members' ? t('{plan} allows {n} people on the farm, you included. Upgrade to invite more.', { plan: t(plan.name), n: limitText(plan.limits.members, t) })
            : t('{plan} lets you sell {n} at a time. Take one off the market or upgrade to add {item}.', { plan: t(plan.name), n: limitText(plan.limits.listings, t), item: item || t('this one') })}
        </p>
      </div>
      <Card className="grid grid-cols-3 gap-y-2 p-4 text-sm">
        <span /><span className="font-semibold">{t(plan.name)}</span><span className="font-semibold text-forest">{t(pro.name)}</span>
        <span className="text-ink-muted">{t('Animals')}</span><span>{limitText(plan.limits.animals, t)}</span><span>{limitText(pro.limits.animals, t)}</span>
        <span className="text-ink-muted">{t('For sale')}</span><span>{limitText(plan.limits.listings, t)}</span><span>{limitText(pro.limits.listings, t)}</span>
        <span className="text-ink-muted">{t('Team')}</span><span>{limitText(plan.limits.members, t)}</span><span>{limitText(pro.limits.members, t)}</span>
        <span className="text-ink-muted">{t('Reports')}</span><span>{plan.limits.reports ? t('Yes') : '—'}</span><span>{t('Yes')}</span>
      </Card>
      <PlaceholderNote />
      {what === 'listings' && mine.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <SectionTitle>{t('On the market now')}</SectionTitle>
          <Card className="flex flex-col">
            {mine.map((l) => (
              <div key={l.id} className="flex items-center gap-3 border-b border-line-soft px-4 py-3 last:border-0">
                <span className="flex flex-1 flex-col"><span className="text-sm font-semibold">{l.name}</span><span className="text-xs text-ink-muted">{fmt.money(l.price, l.currency)} / {l.unit}</span></span>
                <button type="button" onClick={() => setListingActive(l.id, false)} className="text-sm font-semibold text-forest">{t('Take off')}</button>
              </div>
            ))}
          </Card>
        </section>
      )}
    </Screen>
  );
}
