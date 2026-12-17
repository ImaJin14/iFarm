// Farm details, pickup and delivery, payout account, team, help,
// export report and the (test-mode) payment screen.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Share2, Trash2 } from 'lucide-react';
import { useApp } from '../AppState';
import { COUNTRIES, PAY_METHODS, countryByIso } from '../region';
import type { MemberAccess, Payout, PickupSettings, SupportMessage } from '../types';
import {
  Button, Card, Chips, ErrorNote, Field, Initials, PhotoPicker, Screen, SectionTitle, Toggle, TopBar, inputClass,
} from '../ui';

function Saved({ title, text, back, onAgain }: { title: string; text: string; back: string; onAgain: () => void }) {
  const { t } = useApp();
  return (
    <Screen>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-forest-soft text-forest"><Check size={28} /></span>
        <h1 className="font-display text-2xl font-bold">{title}</h1>
        <p className="text-[15px] text-ink-muted">{text}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="ghost" onClick={onAgain}>{t('Edit again')}</Button>
        <Link to={back} className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{back === '/app/farm/money' ? t('Back to money') : t('Back to profile')}</Link>
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------------ farm details */

export function FarmDetails() {
  const { db, t, saveFarm } = useApp();
  const f = db.farm!;
  const [photo, setPhoto] = useState(f.photo);
  const [name, setName] = useState(f.name);
  const [owner, setOwner] = useState(f.ownerName ?? db.profile?.name ?? '');
  const [country, setCountry] = useState(f.country ?? db.profile?.settings.country ?? 'CM');
  const [region, setRegion] = useState(f.region ?? '');
  const [city, setCity] = useState(f.city ?? f.location);
  const [postcode, setPostcode] = useState(f.postcode ?? '');
  const [directions, setDirections] = useState(f.directions ?? '');
  const [size, setSize] = useState(f.size !== undefined ? String(f.size) : '');
  const [unit, setUnit] = useState(f.sizeUnit ?? 'ha');
  const [about, setAbout] = useState(f.about ?? '');
  const [saved, setSaved] = useState(false);

  if (saved) return <Saved title={t('Farm details saved')} text={t('Buyers will see the new details on your listings.')} back="/app/profile" onAgain={() => setSaved(false)} />;

  async function save() {
    const s = parseFloat(size);
    await saveFarm({
      photo, name: name.trim() || f.name, ownerName: owner.trim(), country, region: region.trim(), city: city.trim(), postcode: postcode.trim(),
      directions: directions.trim(), size: Number.isFinite(s) ? s : undefined, sizeUnit: unit, about: about.trim(),
      location: [city.trim(), region.trim()].filter(Boolean).join(', ') || f.location,
    });
    setSaved(true);
  }

  return (
    <Screen footer={<Button onClick={save} disabled={!name.trim()}>{t('Save changes')}</Button>}>
      <TopBar title={t('Farm details')} back="/app/profile" />
      <ErrorNote />
      <div className="mx-auto w-40"><PhotoPicker value={photo} onChange={setPhoto} folder="farms" label={t('Change logo or photo')} className="h-40" /></div>
      <Field label={t('Farm name')}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label={t('Owner name')}><input className={inputClass} value={owner} onChange={(e) => setOwner(e.target.value)} /></Field>
      <Field label={t('Phone number')}><input className={`${inputClass} bg-paper text-ink-muted`} value={db.profile?.phone ?? ''} readOnly /></Field>
      <Field label={t('Country')}>
        <select className={inputClass} value={country} onChange={(e) => setCountry(e.target.value)}>
          {COUNTRIES.map((c) => <option key={c.iso} value={c.iso}>{t(c.name)}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('State or region')}><input className={inputClass} value={region} onChange={(e) => setRegion(e.target.value)} /></Field>
        <Field label={t('City or town')}><input className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} /></Field>
      </div>
      <Field label={t('Postcode (if any)')}><input className={inputClass} value={postcode} onChange={(e) => setPostcode(e.target.value)} /></Field>
      <Field label={t('Directions to the farm')}><textarea rows={2} className={`${inputClass} h-auto py-3`} value={directions} onChange={(e) => setDirections(e.target.value)} /></Field>
      <div className="grid grid-cols-[1fr_120px] gap-3">
        <Field label={t('Farm size')}><input inputMode="decimal" className={inputClass} value={size} onChange={(e) => setSize(e.target.value)} /></Field>
        <Field label={t('Unit')}>
          <select className={inputClass} value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}>
            <option value="ha">{t('hectares')}</option><option value="acre">{t('acres')}</option><option value="m2">m²</option>
          </select>
        </Field>
      </div>
      <Field label={t('About the farm (shown to buyers)')}><textarea rows={4} className={`${inputClass} h-auto py-3`} value={about} onChange={(e) => setAbout(e.target.value)} /></Field>
    </Screen>
  );
}

/* ------------------------------------------------------ pickup & delivery */

const DEFAULT_PICKUP: PickupSettings = { pickup: true, from: '16:00', until: '18:00', days: 'every', delivery: false, buyerPaysFee: true, fee: 1000, rangeKm: 15, area: 'city' };

export function PickupDelivery() {
  const { db, t, settings, savePickup } = useApp();
  const [p, setP] = useState<PickupSettings>({ ...DEFAULT_PICKUP, ...db.farm?.pickup });
  const [saved, setSaved] = useState(false);
  const set = (x: Partial<PickupSettings>) => setP({ ...p, ...x });
  if (saved) return <Saved title={t('Pickup and delivery saved')} text={t('New listings will use these times and fees.')} back="/app/profile" onAgain={() => setSaved(false)} />;

  return (
    <Screen footer={<Button onClick={async () => { await savePickup(p); setSaved(true); }} disabled={!p.pickup && !p.delivery}>{t('Save')}</Button>}>
      <TopBar title={t('Pickup and delivery')} back="/app/profile" />
      <ErrorNote />
      <Card className="flex flex-col gap-4 p-4">
        <Toggle on={p.pickup} onChange={(v) => set({ pickup: v })} label={t('Buyers can collect at the farm')} meta={t('Shown on every listing')} />
        {p.pickup && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('Pickup from')}><input type="time" className={inputClass} value={p.from} onChange={(e) => set({ from: e.target.value })} /></Field>
              <Field label={t('Pickup until')}><input type="time" className={inputClass} value={p.until} onChange={(e) => set({ until: e.target.value })} /></Field>
            </div>
            <Field label={t('Pickup days')}>
              <Chips value={p.days} onChange={(v) => set({ days: v })} options={[{ value: 'every' as const, label: t('Every day') }, { value: 'weekdays' as const, label: t('Weekdays') }, { value: 'market' as const, label: t('Market days') }]} />
            </Field>
          </>
        )}
      </Card>
      <Card className="flex flex-col gap-4 p-4">
        <Toggle on={p.delivery} onChange={(v) => set({ delivery: v })} label={t('I deliver')} />
        {p.delivery && (
          <>
            <Toggle on={p.buyerPaysFee} onChange={(v) => set({ buyerPaysFee: v })} label={t('Buyers pay the delivery fee')} />
            <div className="grid grid-cols-2 gap-3">
              {p.buyerPaysFee && <Field label={t('Delivery fee ({currency})', { currency: settings.currency === 'XAF' ? 'FCFA' : settings.currency })}><input inputMode="decimal" className={inputClass} value={String(p.fee)} onChange={(e) => set({ fee: parseFloat(e.target.value) || 0 })} /></Field>}
              <Field label={t('Up to ({unit})', { unit: settings.distance })}><input inputMode="decimal" className={inputClass} value={String(settings.distance === 'km' ? p.rangeKm : Math.round(p.rangeKm / 1.609))} onChange={(e) => { const n = parseFloat(e.target.value) || 0; set({ rangeKm: settings.distance === 'km' ? n : Math.round(n * 1.609) }); }} /></Field>
            </div>
            <Field label={t('Deliver to')}>
              <select className={inputClass} value={p.area} onChange={(e) => set({ area: e.target.value as PickupSettings['area'] })}>
                <option value="city">{t('My city only')}</option>
                <option value="nearby">{t('My city and nearby towns')}</option>
                <option value="region">{t('My whole region')}</option>
                <option value="agree">{t('Anywhere I agree with the buyer')}</option>
              </select>
            </Field>
          </>
        )}
      </Card>
    </Screen>
  );
}

/* ----------------------------------------------------------------- payout */

export function PayoutAccount() {
  const { db, t, settings, savePayout } = useApp();
  const country = countryByIso(settings.country);
  const methods: Payout['method'][] = [...(country.momo.length ? ['momo' as const] : []), 'bank', 'paypal'];
  const cur = db.payout;
  const [method, setMethod] = useState<Payout['method']>(cur?.method ?? methods[0]);
  const [provider, setProvider] = useState(cur?.provider ?? country.momo[0] ?? '');
  const [account, setAccount] = useState(cur?.account ?? (method === 'momo' ? db.profile?.phone ?? '' : ''));
  const [holder, setHolder] = useState(cur?.holder ?? db.farm?.ownerName ?? db.profile?.name ?? '');
  const [schedule, setSchedule] = useState<Payout['schedule']>(cur?.schedule ?? 'order');
  const [saved, setSaved] = useState(false);
  if (saved) return <Saved title={t('Payout account saved')} text={t('Payouts start once in-app payments are switched on. Until then buyers pay you directly.')} back="/app/profile" onAgain={() => setSaved(false)} />;
  const label: Record<Payout['method'], string> = { momo: t('Mobile money'), bank: t('Bank account'), paypal: 'PayPal' };

  return (
    <Screen footer={<Button disabled={!account.trim() || !holder.trim()} onClick={async () => { await savePayout({ method, provider: method === 'paypal' ? 'PayPal' : provider.trim(), account: account.trim(), holder: holder.trim(), schedule }); setSaved(true); }}>{t('Save payout account')}</Button>}>
      <TopBar title={t('Payout account')} back="/app/profile" />
      <ErrorNote />
      <p className="text-[15px] text-ink-muted">{t('Money from buyers who pay in the app is sent here once they collect their order. The options depend on your country.')}</p>
      <Field label={t('Receive money with')}>
        <Chips value={method} onChange={setMethod} options={methods.map((m) => ({ value: m, label: label[m] }))} />
      </Field>
      {method === 'momo' && (
        <Field label={t('Provider')}>
          <select className={inputClass} value={provider} onChange={(e) => setProvider(e.target.value)}>
            {[...country.momo, t('Other')].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
      )}
      {method === 'bank' && <Field label={t('Bank name')}><input className={inputClass} value={provider} onChange={(e) => setProvider(e.target.value)} /></Field>}
      <Field label={method === 'paypal' ? t('PayPal email') : t('Phone or account number')}><input className={inputClass} value={account} onChange={(e) => setAccount(e.target.value)} inputMode={method === 'paypal' ? 'email' : 'text'} /></Field>
      <Field label={t('Name on the account')}><input className={inputClass} value={holder} onChange={(e) => setHolder(e.target.value)} /></Field>
      <Field label={t('When to pay me')}>
        <Chips value={schedule} onChange={setSchedule} options={[{ value: 'order' as const, label: t('After each order') }, { value: 'day' as const, label: t('Every day') }, { value: 'week' as const, label: t('Every week') }]} />
      </Field>
    </Screen>
  );
}

/* ------------------------------------------------------------------- team */

const ACCESS: { value: MemberAccess; label: string; meta: string }[] = [
  { value: 'record', label: 'Record only', meta: 'Records feeding, eggs, health and stock' },
  { value: 'sell', label: 'Record and sell', meta: 'Also lists products and handles orders' },
  { value: 'full', label: 'Full access', meta: 'Also changes farm details and delivery' },
];

export function Team() {
  const { db, t, settings, plan, inviteMember, setMemberAccess, removeMember } = useApp();
  const navigate = useNavigate();
  const country = countryByIso(settings.country);
  const [dial, setDial] = useState(country.dial);
  const [local, setLocal] = useState('');
  const [name, setName] = useState('');
  const [access, setAccess] = useState<MemberAccess>('record');
  const [sent, setSent] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const phone = `${dial}${local.replace(/\D/g, '').replace(/^0+/, '')}`;
  const accessLabel = (a: MemberAccess) => t(ACCESS.find((x) => x.value === a)!.label);

  async function invite() {
    setNote('');
    const r = await inviteMember(phone, name.trim(), access);
    if (r === 'limit') navigate('/app/plans/limit?what=members');
    else if (r === 'exists') setNote(t('That number is already on your team.'));
    else setSent(phone);
  }

  if (sent) {
    const text = t('Join {farm} on iFarm: sign in at {url} with {phone}.', { farm: db.farm?.name ?? '', url: `${window.location.origin}/app`, phone: sent });
    return (
      <Screen>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-forest-soft text-forest"><Check size={28} /></span>
          <h1 className="font-display text-2xl font-bold">{t('Invite saved')}</h1>
          <p className="text-[15px] text-ink-muted">{t('When they sign in to iFarm with {phone}, they join {farm}. iFarm doesn’t send the SMS yet, so share the invite yourself.', { phone: sent, farm: db.farm?.name ?? '' })}</p>
          {typeof navigator.share === 'function' && <Button variant="ghost" onClick={() => navigator.share({ text }).catch(() => undefined)}><Share2 size={18} className="mr-2 inline" />{t('Share the invite')}</Button>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" onClick={() => { setSent(null); setLocal(''); setName(''); }}>{t('Invite another')}</Button>
          <Link to="/app/profile" className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{t('Back to profile')}</Link>
        </div>
      </Screen>
    );
  }

  return (
    <Screen footer={<Button onClick={invite} disabled={local.replace(/\D/g, '').length < 6}>{t('Send invite')}</Button>}>
      <TopBar title={t('Team')} back="/app/profile" />
      <ErrorNote />
      <section className="flex flex-col gap-2.5">
        <SectionTitle right={<span className="text-[13px] text-ink-muted">{plan.limits.members === Infinity ? '' : t('{n} of {max}', { n: db.members.length + 1, max: plan.limits.members })}</span>}>{t('People on this farm')}</SectionTitle>
        <Card className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3">
            <Initials name={db.profile?.name ?? ''} tone="forest" />
            <span className="flex flex-1 flex-col"><span className="text-[15px] font-semibold">{t('You')}</span><span className="text-xs text-ink-muted">{t('Owner · full access')}</span></span>
          </div>
          {db.members.map((m) => (
            <div key={m.id} className="flex flex-col gap-2 border-b border-line-soft px-4 py-3 last:border-0">
              <div className="flex items-center gap-3">
                <Initials name={m.name || m.phone} />
                <span className="flex flex-1 flex-col"><span className="text-[15px] font-semibold">{m.name || m.phone}</span><span className="text-xs text-ink-muted">{m.phone} · {m.status === 'invited' ? t('Invited') : accessLabel(m.access)}</span></span>
                <button type="button" aria-label={t('Remove {name}', { name: m.name || m.phone })} onClick={() => removeMember(m.id)} className="text-ink-muted"><Trash2 size={18} /></button>
              </div>
              <select aria-label={t('What can they do?')} className={`${inputClass} h-10`} value={m.access} onChange={(e) => setMemberAccess(m.id, e.target.value as MemberAccess)}>
                {ACCESS.map((a) => <option key={a.value} value={a.value}>{t(a.label)}</option>)}
              </select>
            </div>
          ))}
        </Card>
      </section>
      <section className="flex flex-col gap-3">
        <SectionTitle>{t('Invite by phone number')}</SectionTitle>
        <div className="flex gap-2">
          <select aria-label={t('Country code')} className={`${inputClass} w-28`} value={dial} onChange={(e) => setDial(e.target.value)}>
            {COUNTRIES.map((c) => <option key={c.iso} value={c.dial}>{c.iso} {c.dial}</option>)}
          </select>
          <input inputMode="tel" aria-label={t('Phone number')} className={inputClass} placeholder={country.example} value={local} onChange={(e) => setLocal(e.target.value)} />
        </div>
        <Field label={t('Name')}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t('What can they do?')}>
          <div className="flex flex-col gap-2">
            {ACCESS.map((a) => (
              <label key={a.value} className={`flex cursor-pointer items-start gap-3 rounded-xl border bg-white px-3.5 py-3 ${access === a.value ? 'border-forest' : 'border-line'}`}>
                <input type="radio" name="access" checked={access === a.value} onChange={() => setAccess(a.value)} className="mt-0.5 h-5 w-5 accent-forest" />
                <span className="flex flex-col"><span className="text-[15px] font-semibold">{t(a.label)}</span><span className="text-xs text-ink-muted">{t(a.meta)}</span></span>
              </label>
            ))}
          </div>
        </Field>
        {note && <p className="text-sm text-alarm">{note}</p>}
      </section>
    </Screen>
  );
}

/* ------------------------------------------------------------------- help */

const FAQ = [
  { q: 'How do I get paid for an order?', a: 'For now buyers pay you directly, by mobile money or cash. Once in-app payments are switched on, the money is held until the buyer collects, then sent to your payout account.' },
  { q: 'Can workers use my account?', a: 'Invite them under Profile, Team. Each worker signs in with their own phone number and sees only what you allow.' },
  { q: 'What if I have no network?', a: 'iFarm needs a connection to save for now. Saving offline and syncing later is planned.' },
  { q: 'How do I stop selling an item?', a: 'Open Sell, find it under On the market now and switch it off. Buyers can no longer order it.' },
];

export function Help() {
  const { t, sendSupport } = useApp();
  const [open, setOpen] = useState(0);
  const [channel, setChannel] = useState<SupportMessage['channel']>('whatsapp');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  if (sent) return <Saved title={t('Message sent')} text={t('The iFarm team will reply on the channel you picked.')} back="/app/profile" onAgain={() => { setSent(false); setMessage(''); }} />;

  return (
    <Screen footer={<Button disabled={!message.trim()} onClick={async () => { await sendSupport(channel, message.trim()); setSent(true); }}>{t('Send to support')}</Button>}>
      <TopBar title={t('Help')} back="/app/profile" />
      <ErrorNote />
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('Common questions')}</SectionTitle>
        <Card className="flex flex-col">
          {FAQ.map((f, i) => (
            <div key={f.q} className="border-b border-line-soft last:border-0">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left">
                <span className="text-[15px] font-semibold">{t(f.q)}</span><span className="text-lg text-ink-muted">{open === i ? '−' : '+'}</span>
              </button>
              {open === i && <p className="px-4 pb-4 text-sm text-ink-muted">{t(f.a)}</p>}
            </div>
          ))}
        </Card>
      </section>
      <Field label={t('Contact us by')}>
        <Chips value={channel} onChange={setChannel} options={[{ value: 'whatsapp' as const, label: 'WhatsApp' }, { value: 'call' as const, label: t('Call') }, { value: 'sms' as const, label: 'SMS' }]} />
      </Field>
      <Field label={t('Your message')}><textarea rows={5} className={`${inputClass} h-auto py-3`} value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
    </Screen>
  );
}

/* ---------------------------------------------------------- export report */

type ReportPeriod = 'this_month' | 'last_month' | 'this_year';

export function ExportReport() {
  const { db, t, fmt, lang, settings } = useApp();
  const [period, setPeriod] = useState<ReportPeriod>('this_month');
  const [format, setFormat] = useState<'pdf' | 'csv'>('pdf');
  const [inc, setInc] = useState({ sales: true, costs: true, all: true, summary: false });
  const [done, setDone] = useState<string | null>(null);

  const now = new Date();
  const [from, to] = period === 'this_month' ? [new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth() + 1, 1)]
    : period === 'last_month' ? [new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth(), 1)]
      : [new Date(now.getFullYear(), 0, 1), new Date(now.getFullYear() + 1, 0, 1)];
  const title = period === 'this_year' ? String(now.getFullYear()) : new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(from);

  const data = useMemo(() => {
    const within = (iso: string) => { const d = new Date(iso); return d >= from && d < to; };
    const sales = db.orders.filter((o) => o.farmId === db.farm?.id && o.status !== 'declined' && o.status !== 'placed' && within(o.createdAt));
    const costs = db.records.filter((r) => r.cost > 0 && within(r.date));
    const byProduct = new Map<string, number>();
    sales.forEach((o) => o.lines.forEach((l) => byProduct.set(l.name, (byProduct.get(l.name) ?? 0) + l.price * l.qty)));
    const byType = new Map<string, number>();
    costs.forEach((r) => byType.set(r.type, (byType.get(r.type) ?? 0) + r.cost));
    const income = sales.reduce((s, o) => s + o.subtotal, 0);
    const spent = costs.reduce((s, r) => s + r.cost, 0);
    const rows = [
      ...sales.map((o) => ({ date: o.createdAt, what: t('Order from {name}', { name: o.buyerName }), ref: o.code, amount: o.subtotal })),
      ...costs.map((r) => ({ date: r.date, what: r.title, ref: r.detail, amount: -r.cost })),
    ].sort((a, b) => a.date.localeCompare(b.date));
    return { income, spent, byProduct: [...byProduct], byType: [...byType], rows };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, period, t]);

  const farmName = db.farm?.name ?? 'iFarm';
  const fileBase = `ifarm-${farmName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${from.toISOString().slice(0, 7)}`;

  function csv() {
    const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines: (string | number)[][] = [[farmName, title], [t('Income'), data.income], [t('Costs'), data.spent], [t('Profit'), data.income - data.spent], []];
    if (inc.sales) lines.push([t('Sales by product')], ...data.byProduct.map(([k, v]) => [k, v]), []);
    if (inc.costs) lines.push([t('Costs by type')], ...data.byType.map(([k, v]) => [k, v]), []);
    if (inc.all) lines.push([t('Date'), t('What'), t('Reference'), t('Amount')], ...data.rows.map((r) => [r.date.slice(0, 10), r.what, r.ref, r.amount]), []);
    if (inc.summary) lines.push([t('Animal and stock summary')], ...db.animals.map((a) => [a.name, a.count]), ...db.stock.map((s) => [s.name, `${s.quantity} ${s.unit}`]));
    // The BOM makes Excel read accents (Aïcha, Bonabéri) correctly.
    return '\ufeff' + lines.map((r) => r.map(q).join(',')).join('\n');
  }

  function html() {
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
    const table = (rows: [string, string][]) => `<table>${rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="n">${esc(b)}</td></tr>`).join('')}</table>`;
    let body = `<h1>${esc(farmName)}</h1><p>${esc(title)}</p>${table([[t('Income'), fmt.money(data.income)], [t('Costs'), fmt.money(data.spent)], [t('Profit'), fmt.money(data.income - data.spent)]])}`;
    if (inc.sales) body += `<h2>${esc(t('Sales by product'))}</h2>${table(data.byProduct.map(([k, v]) => [k, fmt.money(v)]))}`;
    if (inc.costs) body += `<h2>${esc(t('Costs by type'))}</h2>${table(data.byType.map(([k, v]) => [k, fmt.money(v)]))}`;
    if (inc.all) body += `<h2>${esc(t('Every transaction'))}</h2>${table(data.rows.map((r) => [`${fmt.date(r.date)} · ${r.what}`, fmt.money(r.amount)]))}`;
    if (inc.summary) body += `<h2>${esc(t('Animal and stock summary'))}</h2>${table([...db.animals.map((a): [string, string] => [a.name, String(a.count)]), ...db.stock.map((s): [string, string] => [s.name, `${s.quantity} ${s.unit}`])])}`;
    return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(fileBase)}</title><style>body{font-family:Inter,Arial,sans-serif;color:#1B1F1C;margin:32px}h1{margin:0}h2{margin-top:24px;font-size:16px}table{width:100%;border-collapse:collapse}td{padding:6px 0;border-bottom:1px solid #E4E0D6;font-size:13px}.n{text-align:right}</style></head><body>${body}</body></html>`;
  }

  async function create() {
    if (format === 'pdf') {
      // The browser's print dialog saves the report as a PDF.
      const frame = document.createElement('iframe');
      frame.style.position = 'fixed'; frame.style.width = '0'; frame.style.height = '0'; frame.style.border = '0';
      document.body.appendChild(frame);
      frame.contentDocument?.open(); frame.contentDocument?.write(html()); frame.contentDocument?.close();
      setTimeout(() => { frame.contentWindow?.print(); setTimeout(() => frame.remove(), 1000); }, 200);
      setDone(t('Choose Save as PDF in the print window to keep the {title} report.', { title }));
      return;
    }
    const file = new File([csv()], `${fileBase}.csv`, { type: 'text/csv' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: `${farmName} · ${title}` }); setDone(t('{title} report shared.', { title })); return; } catch { /* fall back to a download */ }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a'); a.href = url; a.download = file.name; a.click();
    URL.revokeObjectURL(url);
    setDone(t('{title} report saved as a spreadsheet.', { title }));
  }

  if (done) return <Saved title={t('Report ready')} text={done} back="/app/farm/money" onAgain={() => setDone(null)} />;

  const box = (key: keyof typeof inc, label: string) => (
    <label className="flex items-center gap-3 border-b border-line-soft px-4 py-3 last:border-0">
      <input type="checkbox" checked={inc[key]} onChange={(e) => setInc({ ...inc, [key]: e.target.checked })} className="h-5 w-5 accent-forest" />
      <span className="text-[15px]">{label}</span>
    </label>
  );

  return (
    <Screen footer={<Button onClick={create}>{t('Create report')}</Button>}>
      <TopBar title={t('Export report')} back="/app/farm/money" />
      <Card className="flex flex-col gap-2 p-4">
        <span className="text-xs font-semibold text-ink-muted">{t('Preview')}</span>
        <span className="text-[15px] font-semibold">{farmName} · {title}</span>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <span className="flex flex-col"><span className="text-xs text-ink-muted">{t('Income')}</span>{fmt.money(data.income, settings.currency)}</span>
          <span className="flex flex-col"><span className="text-xs text-ink-muted">{t('Costs')}</span>{fmt.money(data.spent, settings.currency)}</span>
          <span className="flex flex-col"><span className="text-xs text-ink-muted">{t('Profit')}</span>{fmt.money(data.income - data.spent, settings.currency)}</span>
        </div>
        <span className="text-xs text-ink-muted">{t('{n} transactions', { n: data.rows.length })}</span>
      </Card>
      <Field label={t('Period')}>
        <Chips value={period} onChange={setPeriod} options={[{ value: 'this_month' as const, label: t('This month') }, { value: 'last_month' as const, label: t('Last month') }, { value: 'this_year' as const, label: t('This year') }]} />
      </Field>
      <Field label={t('Format')}>
        <Chips value={format} onChange={setFormat} options={[{ value: 'pdf' as const, label: t('PDF or print') }, { value: 'csv' as const, label: t('Spreadsheet (Excel)') }]} />
      </Field>
      <section className="flex flex-col gap-2.5">
        <SectionTitle>{t('Include')}</SectionTitle>
        <Card className="flex flex-col">
          {box('sales', t('Sales by product'))}
          {box('costs', t('Costs by type'))}
          {box('all', t('Every transaction'))}
          {box('summary', t('Animal and stock summary'))}
        </Card>
      </section>
      {format === 'csv' && <p className="text-xs text-ink-muted">{t('On a phone you can share the file to WhatsApp or email; elsewhere it downloads.')}</p>}
    </Screen>
  );
}

/* ------------------------------------------------------- payment (test) */

export function Pay() {
  const { id } = useParams();
  const { db, t, fmt, finishTestPayment } = useApp();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const tx = db.payments.find((p) => p.id === id);
  if (!tx) return <Screen><TopBar title={t('Payment')} back /><p className="text-sm text-ink-muted">{t('Payment not found.')}</p></Screen>;
  const next = tx.kind === 'order' ? (tx.refIds.length === 1 ? `/app/market/orders/${tx.refIds[0]}` : '/app/market/orders') : '/app/subscription';
  const momo = tx.method === 'momo';

  async function finish(ok: boolean) {
    setBusy(true);
    try { await finishTestPayment(tx!, ok); } finally { setBusy(false); }
  }

  if (tx.status !== 'pending') {
    return (
      <Screen>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <h1 className="font-display text-2xl font-bold">{tx.status === 'paid' ? t('Payment done') : t('Payment declined')}</h1>
          <p className="text-[15px] text-ink-muted">{tx.status === 'paid' ? t('{amount} paid (test payment, no real money moved).', { amount: fmt.money(tx.amount, tx.currency) }) : t('Nothing was charged. You can try again from your order.')}</p>
        </div>
        <Link to={next} className="flex h-14 items-center justify-center rounded-2xl bg-forest font-semibold text-white">{t('Continue')}</Link>
      </Screen>
    );
  }

  return (
    <Screen footer={
      <div className="flex flex-col gap-2">
        <Button disabled={busy} onClick={() => finish(true)}>{t('Approve test payment')}</Button>
        <Button variant="ghost" disabled={busy} onClick={() => finish(false)}>{t('Decline test payment')}</Button>
      </div>
    }>
      <TopBar title={t('Payment')} back={next} />
      <ErrorNote />
      <p className="rounded-xl bg-harvest-soft px-3.5 py-2.5 text-xs text-harvest-ink">{t('Test mode: no payment provider is connected, so no real money moves. Use the buttons below to act as the provider.')}</p>
      <Card className="flex flex-col gap-1 p-4">
        <span className="text-sm text-ink-muted">{tx.kind === 'order' ? t('Order payment') : t('Plan payment')}</span>
        <span className="text-2xl font-semibold">{fmt.money(tx.amount, tx.currency)}</span>
        <span className="text-xs text-ink-muted">{t(PAY_METHODS[tx.method].label)}</span>
      </Card>
      <p className="text-[15px]">{momo ? t('With a real provider, a prompt would now appear on {phone} to approve with your mobile money PIN.', { phone: db.profile?.phone ?? '' }) : t('With a real provider, you would now enter your payment details on the provider’s secure page.')}</p>
      <button type="button" onClick={() => navigate(next)} className="text-sm font-semibold text-ink-muted underline">{t('Pay later')}</button>
    </Screen>
  );
}
