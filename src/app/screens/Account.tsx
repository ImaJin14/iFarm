import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ChevronRight, ClipboardList, Globe, Package, ShoppingBag, Sprout, Wallet } from 'lucide-react';
import { useApp } from '../AppState';
import { resetDemo } from '../data/store';
import { COUNTRIES, CURRENCIES, LANGUAGES, TIME_ZONES, countryByIso, formatDate, type DateFormat, type DistanceUnit, type WeightUnit } from '../region';
import type { NoticeKind, Settings } from '../types';
import { Button, Card, Empty, Field, Initials, Screen, SectionTitle, Tabs, TopBar, inputClass } from '../ui';

function Row({ to, label, meta, onClick }: { to?: string; label: string; meta?: string; onClick?: () => void }) {
  const inner = (
    <>
      <span className="flex-1 text-[15px]">{label}</span>
      {meta && <span className="text-sm text-ink-muted">{meta}</span>}
      <ChevronRight size={18} className="text-ink-faint" />
    </>
  );
  const cls = 'flex w-full items-center gap-3 border-b border-line-soft px-4 py-3.5 text-left last:border-0';
  return to ? <Link to={to} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

export function Profile() {
  const { db, t, plan, settings, mode, switchRole, signOut } = useApp();
  const navigate = useNavigate();
  const p = db.profile;
  if (!p) return null;
  const isFarmer = p.role === 'farmer';
  const owner = db.access === 'owner';
  const manage = owner || db.access === 'full';
  const sell = manage || db.access === 'sell';
  const country = countryByIso(settings.country);
  const lang = LANGUAGES.find((l) => l.code === settings.language)?.name ?? settings.language;

  return (
    <Screen nav={isFarmer ? 'farm' : 'market'}>
      <TopBar title={t('Profile & settings')} />
      <Card className="flex items-center gap-3 p-4">
        <Initials name={p.name} tone={isFarmer ? 'forest' : 'harvest'} />
        <div className="flex flex-1 flex-col">
          <span className="text-[17px] font-semibold">{p.name}</span>
          <span className="text-xs text-ink-muted">{p.phone}{db.farm ? ` · ${db.farm.name}` : ''}{db.access && db.access !== 'owner' ? ` · ${t('team member')}` : ''}{p.location ? ` · ${p.location}` : ''}</span>
        </div>
      </Card>
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('I’m using iFarm as')}</SectionTitle>
        <Tabs
          value={p.role}
          onChange={async (r) => { await switchRole(r); navigate(r === 'farmer' ? '/app/farm' : '/app/market'); }}
          options={[{ value: 'farmer' as const, label: t('Farmer') }, { value: 'buyer' as const, label: t('Buyer') }]}
        />
      </section>
      {isFarmer && (
        <section className="flex flex-col gap-2.5">
          <SectionTitle>{t('Farm')}</SectionTitle>
          <Card className="flex flex-col">
            {owner && <Row to="/app/subscription" label={t('Plan')} meta={t(plan.name)} />}
            {owner && <Row to="/app/plans" label={t('Compare plans')} />}
            {manage && <Row to="/app/farm/details" label={t('Farm details')} />}
            {manage && <Row to="/app/farm/pickup" label={t('Pickup and delivery')} />}
            {owner && <Row to="/app/payout" label={t('Payout account')} meta={db.payout ? db.payout.provider : t('Not set')} />}
            {owner && <Row to="/app/team" label={t('Team')} meta={t('{n} people', { n: db.members.length + 1 })} />}
            <Row to="/app/farm/stock" label={t('Stock & supplies')} />
            {sell && <Row to="/app/farm/orders" label={t('Orders to my farm')} />}
            {sell && <Row to="/app/farm/money" label={t('Money')} />}
            {sell && <Row to="/app/farm/money/export" label={t('Export report')} />}
          </Card>
        </section>
      )}
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('App')}</SectionTitle>
        <Card className="flex flex-col">
          <Row to="/app/region" label={t('Language & region')} meta={`${lang} · ${t(country.name)}`} />
          <Row to="/app/notifications" label={t('Notifications')} />
          {!isFarmer && <Row to="/app/market/orders" label={t('My orders')} />}
          <Row to="/app/help" label={t('Help')} />
        </Card>
      </section>
      <Button variant="ghost" onClick={async () => { await signOut(); navigate('/app/welcome'); }}>{t('Sign out')}</Button>
      {mode === 'demo' && (
        <button type="button" className="text-sm font-semibold text-ink-muted underline" onClick={async () => { resetDemo(); await signOut(); navigate('/app/welcome'); }}>
          {t('Reset demo data')}
        </button>
      )}
    </Screen>
  );
}

const NOTICE_ICON: Record<NoticeKind, typeof Bell> = { order: ShoppingBag, task: ClipboardList, alert: Package, money: Wallet, plan: Sprout };

export function Notifications() {
  const { db, t, fmt, markAllRead } = useApp();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const sorted = [...db.notices].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const today = sorted.filter((n) => new Date(n.createdAt) >= start);
  const earlier = sorted.filter((n) => new Date(n.createdAt) < start);
  const unread = sorted.some((n) => !n.read);

  const list = (items: typeof sorted) => (
    <Card className="flex flex-col">
      {items.map((n) => {
        const Icon = NOTICE_ICON[n.kind] ?? Bell;
        return (
          <Link key={n.id} to={n.link || '#'} className="flex items-start gap-3 border-b border-line-soft px-4 py-3 last:border-0">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-soft text-forest"><Icon size={18} /></span>
            <span className="flex flex-1 flex-col">
              <span className={`text-sm ${n.read ? '' : 'font-semibold'}`}>{n.title}</span>
              <span className="text-xs text-ink-muted">{n.meta} · {fmt.time(n.createdAt)}</span>
            </span>
            {!n.read && <span className="mt-2 h-2 w-2 rounded-full bg-harvest" aria-label={t('Unread')} />}
          </Link>
        );
      })}
    </Card>
  );

  return (
    <Screen>
      <TopBar title={t('Notifications')} back right={unread ? <button type="button" onClick={() => markAllRead()} className="text-sm font-semibold text-forest">{t('Mark all read')}</button> : undefined} />
      {sorted.length === 0 && <Empty>{t('Nothing new.')}</Empty>}
      {today.length > 0 && <section className="flex flex-col gap-2.5"><SectionTitle>{t('Today')}</SectionTitle>{list(today)}</section>}
      {earlier.length > 0 && <section className="flex flex-col gap-2.5"><SectionTitle>{t('Earlier')}</SectionTitle>{list(earlier)}</section>}
    </Screen>
  );
}

export function Region() {
  const { t, settings, savePrefs, fmt } = useApp();
  const [draft, setDraft] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);
  const set = (next: Partial<Settings>) => { setDraft({ ...draft, ...next }); setSaved(false); };

  return (
    <Screen footer={<Button onClick={async () => { await savePrefs(draft); setSaved(true); }}>{saved ? t('Saved') : t('Save')}</Button>}>
      <TopBar title={t('Language & region')} back />
      <Field label={t('Country')} hint={t('Sets your phone code, the ways you can pay and the default currency.')}>
        <select className={inputClass} value={draft.country} onChange={(e) => { const c = countryByIso(e.target.value); set({ country: c.iso, currency: c.currency, timeZone: c.timeZone }); }}>
          {COUNTRIES.map((c) => <option key={c.iso} value={c.iso}>{t(c.name)} ({c.dial})</option>)}
        </select>
      </Field>
      <Field label={t('Language')}>
        <select className={inputClass} value={draft.language} onChange={(e) => set({ language: e.target.value as Settings['language'] })}>
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
        </select>
      </Field>
      <Field label={t('Currency')}>
        <select className={inputClass} value={draft.currency} onChange={(e) => set({ currency: e.target.value as Settings['currency'] })}>
          {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.label}</option>)}
        </select>
      </Field>
      <Field label={t('Weight')}>
        <Tabs value={draft.weight} onChange={(v: WeightUnit) => set({ weight: v })} options={[{ value: 'kg' as const, label: 'kg' }, { value: 'lb' as const, label: 'lb' }]} />
      </Field>
      <Field label={t('Distance')}>
        <Tabs value={draft.distance} onChange={(v: DistanceUnit) => set({ distance: v })} options={[{ value: 'km' as const, label: 'km' }, { value: 'mi' as const, label: 'mi' }]} />
      </Field>
      <Field label={t('Date format')}>
        <Tabs value={draft.dateFormat} onChange={(v: DateFormat) => set({ dateFormat: v })} options={[{ value: 'dmy' as const, label: 'DD/MM' }, { value: 'mdy' as const, label: 'MM/DD' }, { value: 'iso' as const, label: 'YYYY-MM-DD' }]} />
      </Field>
      <Field label={t('Time zone')}>
        <select className={inputClass} value={draft.timeZone} onChange={(e) => set({ timeZone: e.target.value })}>
          {Array.from(new Set([draft.timeZone, ...TIME_ZONES])).map((z) => <option key={z} value={z}>{z}</option>)}
        </select>
      </Field>
      <Card className="flex flex-col gap-1 p-4 text-sm">
        <span className="text-xs font-semibold text-ink-muted"><Globe size={12} className="mr-1 inline" />{t('Preview')}</span>
        <span>{fmt.money(5000, draft.currency)} · {formatDate(new Date().toISOString(), draft.dateFormat, draft.timeZone)}</span>
      </Card>
    </Screen>
  );
}
