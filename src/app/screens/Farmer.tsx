import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Egg, HeartPulse, Plus, Search, Tag, Wheat } from 'lucide-react';
import { useApp } from '../AppState';
import { HEALTH_LABEL, HEALTH_STYLE, KIND_LABEL, KIND_ORDER, RECORD_LABEL, ageInMonths, startOfToday } from '../labels';
import type { AnimalGroup, AnimalKind, HealthState, RecordType, Sex } from '../types';
import {
  BellLink, Button, Card, Chips, Empty, ErrorNote, Field, Initials, PhotoBox, PhotoPicker, Screen, SectionTitle, Tabs, Toggle, TopBar, inputClass,
} from '../ui';

function useFarmMoney(fromIso: string, toIso: string) {
  const { db } = useApp();
  return useMemo(() => {
    const from = new Date(fromIso).getTime();
    const to = new Date(toIso).getTime();
    const inRange = (iso: string) => {
      const x = new Date(iso).getTime();
      return x >= from && x < to;
    };
    const income = db.orders
      .filter((o) => o.farmId === db.farm?.id && o.status !== 'declined' && o.status !== 'placed' && inRange(o.createdAt))
      .reduce((s, o) => s + o.subtotal, 0);
    const costs = db.records.filter((r) => inRange(r.date)).reduce((s, r) => s + r.cost, 0);
    return { income, costs, profit: income - costs };
  }, [db, fromIso, toIso]);
}

function monthBounds(offset = 0) {
  const d = new Date();
  const start = new Date(d.getFullYear(), d.getMonth() + offset, 1);
  const end = new Date(d.getFullYear(), d.getMonth() + offset + 1, 1);
  return [start.toISOString(), end.toISOString()] as const;
}

export function FarmHome() {
  const { db, t, fmt, lang, settings, toggleTask, plan } = useApp();
  const [mStart, mEnd] = monthBounds(0);
  const [pStart, pEnd] = monthBounds(-1);
  const now = useFarmMoney(mStart, mEnd);
  const prev = useFarmMoney(pStart, pEnd);
  const change = prev.profit > 0 ? Math.round(((now.profit - prev.profit) / prev.profit) * 100) : null;
  const endOfToday = startOfToday().getTime() + 86400000;
  const tasks = db.tasks
    .filter((k) => new Date(k.due).getTime() < endOfToday && (!k.done || new Date(k.due).getTime() >= startOfToday().getTime()))
    .sort((a, b) => Number(a.done) - Number(b.done));
  const produce = db.stock.filter((s) => s.category === 'produce' && s.quantity > 0).slice(0, 3);
  const newOrders = db.orders.filter((o) => o.farmId === db.farm?.id && o.status === 'placed').slice(0, 2);
  const today = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long', timeZone: settings.timeZone }).format(new Date());

  if (!db.farm) return null;
  const sub = db.subscription;
  const planLine = plan.id === 'starter'
    ? t('Starter plan · free')
    : t('{plan} plan · renews {date}', { plan: plan.name, date: sub ? fmt.short(sub.renewsAt) : '' });

  const quick: { label: string; to: string; icon: JSX.Element; accent?: boolean }[] = [
    { label: t('Feeding'), to: '/app/farm/record?type=feeding', icon: <Wheat size={22} /> },
    { label: t('Health'), to: '/app/farm/record?type=health', icon: <HeartPulse size={22} /> },
    { label: t('Harvest'), to: '/app/farm/record?type=harvest', icon: <Egg size={22} /> },
    { label: t('Sell'), to: '/app/farm/sell', icon: <Tag size={22} />, accent: true },
  ];
  // Workers with "Record only" don't see money, sales or the plan.
  const canSell = db.access !== 'record';
  if (!canSell) quick.pop();

  return (
    <Screen nav="farm">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-0.5">
          <Link to="/app/profile" className="text-[13px] text-ink-muted">{today} · {t('Profile')}</Link>
          <h1 className="font-display text-[26px] font-bold tracking-tight">{db.farm.name}</h1>
          {db.access === 'owner' && <Link to={plan.id === 'starter' ? '/app/plans' : '/app/subscription'} className="mt-1 self-start rounded-[10px] bg-harvest-soft px-2.5 py-1 text-xs font-semibold text-harvest-ink">{planLine}</Link>}
        </div>
        <BellLink />
      </div>
      <ErrorNote />

      {canSell && <Link to="/app/farm/money" className="flex flex-col gap-4 rounded-[20px] bg-forest p-5 text-white">
        <div className="flex items-center justify-between">
          <span className="text-[13px] text-forest-mist">{t("This month's profit")}</span>
          {change !== null && <span className="rounded-xl bg-white/15 px-2.5 py-1 text-xs">{change >= 0 ? '+' : ''}{change}% {t('vs last month')}</span>}
        </div>
        <div className="font-display text-[34px] font-bold tracking-tight">{fmt.money(now.profit)}</div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-0.5 rounded-xl bg-white/10 px-3 py-2.5"><span className="text-xs text-forest-mist">{t('Sales')}</span><span className="text-[15px] font-semibold">{fmt.money(now.income)}</span></div>
          <div className="flex flex-col gap-0.5 rounded-xl bg-white/10 px-3 py-2.5"><span className="text-xs text-forest-mist">{t('Costs')}</span><span className="text-[15px] font-semibold">{fmt.money(now.costs)}</span></div>
        </div>
      </Link>}

      <div className={`grid gap-2.5 ${quick.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {quick.map((q) => (
          <Link key={q.to} to={q.to} className={`flex flex-col items-center gap-1.5 rounded-[14px] border border-line px-1 py-3 text-[11px] ${q.accent ? 'bg-harvest font-semibold' : 'bg-white font-medium'}`}>
            {q.icon}{q.label}
          </Link>
        ))}
      </div>

      <section className="flex flex-col gap-2.5">
        <SectionTitle right={<span className="text-[13px] text-ink-muted">{t('{n} of {total} done', { n: tasks.filter((k) => k.done).length, total: tasks.length })}</span>}>{t("Today's tasks")}</SectionTitle>
        {tasks.length === 0 ? <Empty>{t('Nothing due today.')}</Empty> : (
          <Card className="flex flex-col">
            {tasks.map((k) => {
              const overdue = !k.done && new Date(k.due).getTime() < startOfToday().getTime();
              return (
                <label key={k.id} className="flex cursor-pointer items-center gap-3 border-b border-line-soft px-3.5 py-3 last:border-0">
                  <input type="checkbox" checked={k.done} onChange={() => toggleTask(k)} className="h-5 w-5 accent-forest" />
                  <span className="flex flex-1 flex-col">
                    <span className={`text-sm font-medium ${k.done ? 'line-through text-ink-muted' : ''}`}>{k.title}</span>
                    <span className="text-xs text-ink-muted">{k.meta}</span>
                  </span>
                  {overdue && <span className="rounded-[10px] bg-alarm-soft px-2 py-0.5 text-[11px] font-semibold text-alarm">{t('Due')}</span>}
                </label>
              );
            })}
          </Card>
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <SectionTitle right={<span className="flex gap-3.5"><Link to="/app/farm/stock" className="text-[13px] font-semibold text-forest">{t('Stock')}</Link><Link to="/app/farm/sell" className="text-[13px] font-semibold text-forest">{t('List now')}</Link></span>}>{t('Ready to sell')}</SectionTitle>
        {produce.length === 0 ? <Empty>{t('Record a harvest to see what you can sell.')}</Empty> : (
          <div className="grid grid-cols-3 gap-2.5">
            {produce.map((p) => (
              <Card key={p.id} className="flex flex-col gap-1 p-3">
                <span className="font-display text-[22px] font-bold">{p.quantity.toLocaleString(lang)}</span>
                <span className="text-xs text-ink-muted">{p.name}</span>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-2.5">
        <SectionTitle right={<Link to="/app/farm/orders" className="text-[13px] font-semibold text-forest">{t('See all')}</Link>}>{t('New orders')}</SectionTitle>
        {newOrders.length === 0 ? <Empty>{t('No new orders right now.')}</Empty> : newOrders.map((o) => (
          <Link key={o.id} to="/app/farm/orders"><Card className="flex items-center gap-3 p-3.5">
            <Initials name={o.buyerName} />
            <div className="flex flex-1 flex-col gap-0.5">
              <span className="text-sm font-semibold">{o.lines.map((l) => `${l.qty} × ${l.name}`).join(' · ')}</span>
              <span className="text-xs text-ink-muted">{o.buyerName} · {o.fulfilment === 'pickup' ? t('pickup') : t('delivery')}</span>
            </div>
            <span className="text-sm font-semibold">{fmt.money(o.total, o.currency)}</span>
          </Card></Link>
        ))}
      </section>
    </Screen>
  );
}

export function Animals() {
  const { db, t, lang } = useApp();
  const [filter, setFilter] = useState<AnimalKind | 'all'>('all');
  const [q, setQ] = useState('');
  const kinds = KIND_ORDER.filter((k) => db.animals.some((a) => a.kind === k));
  const total = db.animals.reduce((s, a) => s + a.count, 0);
  const count = (h: HealthState) => db.animals.filter((a) => a.health === h).reduce((s, a) => s + a.count, 0);
  const rows = db.animals
    .filter((a) => filter === 'all' || a.kind === filter)
    .filter((a) => !q.trim() || `${a.name} ${a.tag} ${a.breed} ${a.pen ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Screen nav="farm">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[26px] font-bold tracking-tight">{t('Animals')}</h1>
        <span className="text-[13px] text-ink-muted">{t('{n} animals · {g} groups', { n: total.toLocaleString(lang), g: db.animals.length })}</span>
      </div>
      <label className="flex h-12 items-center gap-2 rounded-xl border border-line bg-white px-3.5">
        <Search size={18} className="text-ink-muted" />
        <input className="flex-1 bg-transparent text-[15px] outline-none" placeholder={t('Search by tag, name or pen')} value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="-mx-5 overflow-x-auto px-5">
        <Chips value={filter} onChange={setFilter} options={[{ value: 'all' as const, label: t('All') }, ...kinds.map((k) => ({ value: k, label: t(KIND_LABEL[k]) }))]} />
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {(['healthy', 'watch', 'vet'] as HealthState[]).map((h) => (
          <div key={h} className={`flex flex-col gap-0.5 rounded-[14px] p-3 ${HEALTH_STYLE[h].tint}`}>
            <span className={`font-display text-xl font-bold ${HEALTH_STYLE[h].ink}`}>{count(h).toLocaleString(lang)}</span>
            <span className={`text-xs ${HEALTH_STYLE[h].ink}`}>{t(HEALTH_LABEL[h])}</span>
          </div>
        ))}
      </div>
      {rows.length === 0 ? <Empty>{t('No animals match your search.')}</Empty> : (
        <Card className="flex flex-col">
          {rows.map((a) => (
            <Link key={a.id} to={`/app/farm/animals/${a.id}`} className="flex items-center gap-3 border-b border-line-soft px-3.5 py-3 last:border-0">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${HEALTH_STYLE[a.health].tint} ${HEALTH_STYLE[a.health].ink}`}>{a.tag}</span>
              <span className="flex flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold">{a.name}</span>
                <span className="text-xs text-ink-muted">{[a.isBatch ? t('{n} animals', { n: a.count.toLocaleString(lang) }) : null, a.breed, a.pen].filter(Boolean).join(' · ')}</span>
                <span className={`text-xs font-medium ${HEALTH_STYLE[a.health].text}`}>{a.status}</span>
              </span>
            </Link>
          ))}
        </Card>
      )}
      <Link to="/app/farm/animals/new" className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-forest font-semibold text-white"><Plus size={20} />{t('Add animal or batch')}</Link>
    </Screen>
  );
}

export function AnimalDetail() {
  const { id } = useParams();
  const { db, t, fmt, lang } = useApp();
  const [tab, setTab] = useState<'health' | 'breeding' | 'weight'>('health');
  const a = db.animals.find((x) => x.id === id);
  if (!a) return <Screen><TopBar title={t('Animal')} back="/app/farm/animals" /><Empty>{t('This animal is not on your farm.')}</Empty></Screen>;
  const records = db.records.filter((r) => r.animalId === a.id).sort((x, y) => y.date.localeCompare(x.date));
  const weights = records.filter((r) => r.type === 'weight' && r.weightKg).slice(0, 6).reverse();
  const max = Math.max(...weights.map((w) => w.weightKg ?? 0), 1);
  const age = ageInMonths(a.birthDate);
  const litters = records.filter((r) => r.type === 'breeding' && /litter|born/i.test(r.title)).length;
  const dot: Record<RecordType, string> = { health: 'bg-leaf', breeding: 'bg-harvest', feeding: 'bg-forest-bar', harvest: 'bg-forest-bar', weight: 'bg-forest-bar', purchase: 'bg-forest-bar' };

  return (
    <Screen>
      <TopBar title={`${t('Tag')} ${a.tag}`} back="/app/farm/animals" right={<Link to={`/app/farm/animals/${a.id}/edit`} className="text-sm font-semibold text-forest">{t('Edit')}</Link>} />
      <PhotoBox label={t('[Photo]')} className="h-44" src={a.photo} />
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-bold">{a.name}</h2>
        <span className="text-sm text-ink-muted">{[a.breed, a.isBatch ? t('{n} animals', { n: a.count.toLocaleString(lang) }) : t(a.sex === 'female' ? 'female' : a.sex === 'male' ? 'male' : 'mixed'), a.pen].filter(Boolean).join(' · ')}</span>
        <span className={`mt-1 self-start rounded-[10px] px-2.5 py-1 text-xs font-semibold ${HEALTH_STYLE[a.health].tint} ${HEALTH_STYLE[a.health].ink}`}>{a.status}</span>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <Card className="flex flex-col gap-0.5 p-3"><span className="text-xs text-ink-muted">{t('Age')}</span><span className="font-semibold">{age === null ? '–' : t('{n} mo', { n: age })}</span></Card>
        <Card className="flex flex-col gap-0.5 p-3"><span className="text-xs text-ink-muted">{t('Weight')}</span><span className="font-semibold">{a.weightKg ? fmt.weight(a.weightKg) : '–'}</span></Card>
        <Card className="flex flex-col gap-0.5 p-3"><span className="text-xs text-ink-muted">{a.isBatch ? t('Count') : t('Litters')}</span><span className="font-semibold">{a.isBatch ? a.count.toLocaleString(lang) : litters}</span></Card>
      </div>
      <Tabs value={tab} onChange={setTab} options={[{ value: 'health', label: t('Health') }, { value: 'breeding', label: t('Breeding') }, { value: 'weight', label: t('Weight') }]} />
      {tab !== 'weight' ? (
        records.filter((r) => r.type === tab).length === 0 ? <Empty>{t('No records yet.')}</Empty> : (
          <Card className="flex flex-col">
            {records.filter((r) => r.type === tab).map((r) => (
              <div key={r.id} className="flex items-start gap-3 border-b border-line-soft px-3.5 py-3 last:border-0">
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dot[r.type]}`} />
                <span className="flex flex-1 flex-col"><span className="text-sm font-semibold">{r.title}</span><span className="text-xs text-ink-muted">{r.detail}</span></span>
                <span className="text-xs text-ink-muted">{fmt.short(r.date)}</span>
              </div>
            ))}
          </Card>
        )
      ) : weights.length === 0 ? <Empty>{t('No weights recorded yet.')}</Empty> : (
        <Card className="p-4">
          <p className="mb-3 text-xs text-ink-muted">{t('Weight over time')}</p>
          <div className="flex h-36 items-end justify-between gap-2">
            {weights.map((w, i) => (
              <div key={w.id} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[11px] font-semibold">{fmt.weight(w.weightKg!)}</span>
                <div className={`w-full rounded-md ${i === weights.length - 1 ? 'bg-forest' : 'bg-forest-bar'}`} style={{ height: `${Math.round(((w.weightKg ?? 0) / max) * 100)}px` }} />
                <span className="text-[11px] text-ink-muted">{new Intl.DateTimeFormat(lang, { month: 'short' }).format(new Date(w.date))}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
      <div className="mt-auto grid grid-cols-2 gap-3">
        <Link to={`/app/farm/record?type=health&animal=${a.id}`} className="flex h-14 items-center justify-center rounded-2xl border border-line bg-white font-semibold">{t('Log health')}</Link>
        <Link to={`/app/farm/record?type=${tab === 'weight' ? 'weight' : 'breeding'}&animal=${a.id}`} className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{t('Add record')}</Link>
      </div>
    </Screen>
  );
}

export function AnimalForm() {
  const { id } = useParams();
  const { db, t, settings, saveAnimal, plan } = useApp();
  const navigate = useNavigate();
  const existing = db.animals.find((x) => x.id === id);
  const [isBatch, setIsBatch] = useState(existing?.isBatch ?? false);
  const [kind, setKind] = useState<AnimalKind>(existing?.kind ?? 'rabbit');
  const [tag, setTag] = useState(existing?.tag ?? '');
  const [name, setName] = useState(existing?.name ?? '');
  const [breed, setBreed] = useState(existing?.breed ?? '');
  const [sex, setSex] = useState<Sex>(existing?.sex ?? 'female');
  const [count, setCount] = useState(existing?.count ?? 10);
  const [birth, setBirth] = useState(existing?.birthDate?.slice(0, 10) ?? '');
  const toUnit = (kg?: number) => (kg === undefined ? '' : String(settings.weight === 'kg' ? kg : Math.round(kg * 2.20462 * 10) / 10));
  const [weight, setWeight] = useState(toUnit(existing?.weightKg));
  const [pen, setPen] = useState(existing?.pen ?? '');
  const [health, setHealth] = useState<HealthState>(existing?.health ?? 'healthy');
  const [status, setStatus] = useState(existing?.status ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [photo, setPhoto] = useState<string | undefined>(existing?.photo);
  const [saved, setSaved] = useState<AnimalGroup | null>(null);
  const pens = Array.from(new Set(db.animals.map((a) => a.pen).filter(Boolean))) as string[];

  async function save() {
    const n = isBatch ? Math.max(1, count) : 1;
    const others = db.animals.filter((a) => a.id !== existing?.id).reduce((s, a) => s + a.count, 0);
    if (others + n > plan.limits.animals) {
      navigate('/app/plans/limit?what=animals');
      return;
    }
    const w = parseFloat(weight);
    const row = await saveAnimal({
      id: existing?.id, kind, isBatch, tag: tag.trim(), name: name.trim() || tag.trim(), breed: breed.trim(), sex: isBatch ? 'mixed' : sex,
      count: n, birthDate: birth ? new Date(birth).toISOString() : undefined,
      weightKg: Number.isFinite(w) ? (settings.weight === 'kg' ? w : w / 2.20462) : undefined,
      pen: pen.trim() || undefined, notes: notes.trim() || undefined, health, status: status.trim() || t(HEALTH_LABEL[health]), photo,
    });
    setSaved(row);
  }

  if (saved) {
    return (
      <Screen>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-forest-soft text-2xl text-forest">✓</span>
          <h1 className="font-display text-2xl font-bold">{t('Animal saved')}</h1>
          <p className="text-[15px] text-ink-muted">{t('{name} is up to date. You can add health, breeding and weight records from its page.', { name: saved.name })}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" onClick={() => { setSaved(null); setTag(''); setName(''); }}>{t('Add another')}</Button>
          <Button onClick={() => navigate(`/app/farm/animals/${saved.id}`)}>{t('Open its page')}</Button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen footer={<Button onClick={save} disabled={!tag.trim()}>{t('Save animal')}</Button>}>
      <TopBar title={existing ? t('Edit animal') : t('Animal or batch')} back />
      <ErrorNote />
      <Field label={t('Adding')}>
        <Chips value={isBatch ? 1 : 0} onChange={(v) => setIsBatch(v === 1)} options={[{ value: 0, label: t('One animal') }, { value: 1, label: t('A batch') }]} />
      </Field>
      <Field label={t('Type')}>
        <Chips value={kind} onChange={setKind} options={KIND_ORDER.map((k) => ({ value: k, label: t(KIND_LABEL[k]) }))} />
      </Field>
      <Field label={t('Tag or name')}><input className={inputClass} value={tag} onChange={(e) => setTag(e.target.value)} placeholder="R-014" /></Field>
      <Field label={t('Display name')} hint={t('Optional, for example “Doe R-014” or “Layer flock”.')}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label={t('Breed')}><input className={inputClass} value={breed} onChange={(e) => setBreed(e.target.value)} /></Field>
      {isBatch ? (
        <Field label={t('How many')}><input type="number" min={1} className={inputClass} value={count} onChange={(e) => setCount(parseInt(e.target.value || '0', 10))} /></Field>
      ) : (
        <Field label={t('Sex')}>
          <Chips value={sex} onChange={setSex} options={[{ value: 'female' as Sex, label: t('Female') }, { value: 'male' as Sex, label: t('Male') }]} />
        </Field>
      )}
      <Field label={t('Date of birth')}><input type="date" className={inputClass} value={birth} onChange={(e) => setBirth(e.target.value)} /></Field>
      <Field label={t('Weight ({unit})', { unit: settings.weight })}><input inputMode="decimal" className={inputClass} value={weight} onChange={(e) => setWeight(e.target.value)} /></Field>
      <Field label={t('Pen or house')}>
        <input className={inputClass} list="pens" value={pen} onChange={(e) => setPen(e.target.value)} />
        <datalist id="pens">{pens.map((p) => <option key={p} value={p} />)}</datalist>
      </Field>
      <Field label={t('Health')}>
        <Chips value={health} onChange={setHealth} options={(['healthy', 'watch', 'vet'] as HealthState[]).map((h) => ({ value: h, label: t(HEALTH_LABEL[h]) }))} />
      </Field>
      <Field label={t('Status line')} hint={t('Shown under the name, for example “Pregnant · due 12 Dec”.')}><input className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)} /></Field>
      <Field label={t('Notes')}><textarea rows={3} className={`${inputClass} h-auto py-3`} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      <PhotoPicker value={photo} onChange={setPhoto} folder="animals" label={t('Add a photo')} className="h-36" />
    </Screen>
  );
}

const RECORD_FIELDS: Record<RecordType, { f1: string; f2: string; f2Hint: string; remind: string; task: string; remindDays: number }> = {
  feeding: { f1: 'Amount', f2: 'Feed used', f2Hint: 'Layer mash', remind: 'Remind me to feed again tomorrow', task: 'Feed {name}', remindDays: 1 },
  health: { f1: 'Dose', f2: 'Treatment or vaccine', f2Hint: 'Myxomatosis vaccine', remind: 'Remind me of the booster in 6 months', task: 'Booster due: {name}', remindDays: 182 },
  breeding: { f1: 'Partner', f2: 'Event', f2Hint: 'Mating', remind: 'Remind me to check pregnancy in 14 days', task: 'Check pregnancy: {name}', remindDays: 14 },
  harvest: { f1: 'Quantity', f2: 'Product', f2Hint: '', remind: 'Add the harvest to stock for selling', task: '', remindDays: 0 },
  weight: { f1: 'Weight', f2: 'Note', f2Hint: '', remind: 'Remind me to weigh again in a month', task: 'Weigh {name}', remindDays: 30 },
  purchase: { f1: 'Amount', f2: 'Item', f2Hint: '', remind: 'Remind me to restock', task: 'Restock', remindDays: 14 },
};

export function AddRecord() {
  const { db, t, settings, addRecord, saveStock } = useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [type, setType] = useState<RecordType>((params.get('type') as RecordType) || 'feeding');
  const [animalId, setAnimalId] = useState(params.get('animal') ?? db.animals[0]?.id ?? '');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [v1, setV1] = useState('');
  const [v2, setV2] = useState('');
  const [cost, setCost] = useState('');
  const [notes, setNotes] = useState('');
  const [remind, setRemind] = useState(true);
  const produce = db.stock.filter((s) => s.category === 'produce');
  const [productId, setProductId] = useState(produce[0]?.id ?? '');
  const f = RECORD_FIELDS[type];
  const animal = db.animals.find((a) => a.id === animalId);

  async function save() {
    const when = new Date(date).toISOString();
    const num = parseFloat(v1);
    const product = produce.find((p) => p.id === productId);
    const title = type === 'harvest' ? `${t('Harvest')}: ${product?.name ?? v2}` : type === 'weight' ? t('Weighed') : v2.trim() || t(RECORD_LABEL[type]);
    await addRecord(
      {
        animalId: animalId || undefined, type, date: when, title,
        detail: [type === 'weight' ? '' : v1.trim() && `${t(f.f1)}: ${v1.trim()}`, notes.trim()].filter(Boolean).join(' · '),
        cost: parseFloat(cost) || 0,
        weightKg: type === 'weight' && Number.isFinite(num) ? (settings.weight === 'kg' ? num : num / 2.20462) : undefined,
      },
      remind && type !== 'harvest' ? { title: t(f.task, { name: animal?.name ?? db.farm?.name ?? '' }), due: new Date(new Date(when).getTime() + f.remindDays * 86400000).toISOString() } : undefined,
    );
    if (type === 'harvest' && remind && product && Number.isFinite(num)) {
      await saveStock({ ...product, quantity: product.quantity + num });
    }
    navigate(animal ? `/app/farm/animals/${animal.id}` : '/app/farm');
  }

  return (
    <Screen footer={<Button onClick={save} disabled={type === 'harvest' ? !v1 : type === 'weight' ? !v1 : false}>{t('Save record')}</Button>}>
      <TopBar title={t('Add a record')} back />
      <ErrorNote />
      <Chips value={type} onChange={setType} options={(['feeding', 'health', 'breeding', 'harvest', 'weight'] as RecordType[]).map((r) => ({ value: r, label: t(RECORD_LABEL[r]) }))} />
      <Field label={t('Animal or group')}>
        <select className={inputClass} value={animalId} onChange={(e) => setAnimalId(e.target.value)}>
          <option value="">{t('Whole farm')}</option>
          {db.animals.map((a) => <option key={a.id} value={a.id}>{a.name}{a.isBatch ? ` · ${a.count}` : ''}</option>)}
        </select>
      </Field>
      <Field label={t('Date')}><input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Field label={type === 'weight' ? t('Weight ({unit})', { unit: settings.weight }) : t(f.f1)}>
        <input className={inputClass} inputMode={type === 'harvest' || type === 'weight' ? 'decimal' : 'text'} value={v1} onChange={(e) => setV1(e.target.value)} />
      </Field>
      {type === 'harvest' ? (
        <Field label={t('Product')}>
          <select className={inputClass} value={productId} onChange={(e) => setProductId(e.target.value)}>
            {produce.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>)}
          </select>
        </Field>
      ) : type !== 'weight' && (
        <Field label={t(f.f2)}><input className={inputClass} value={v2} placeholder={f.f2Hint} onChange={(e) => setV2(e.target.value)} /></Field>
      )}
      <Field label={t('Cost (goes into Money)')}>
        <div className="flex items-center gap-2"><input inputMode="decimal" className={inputClass} value={cost} placeholder="0" onChange={(e) => setCost(e.target.value)} /><span className="text-sm font-semibold text-ink-muted">{settings.currency === 'XAF' ? 'FCFA' : settings.currency}</span></div>
      </Field>
      <Field label={t('Notes')}><textarea rows={3} className={`${inputClass} h-auto py-3`} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      <Card className="p-4"><Toggle on={remind} onChange={setRemind} label={t(f.remind)} /></Card>
    </Screen>
  );
}
