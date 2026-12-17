// Shared building blocks for the iFarm app screens, styled after the redesign.
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Bell, Banknote, Home, Minus, Plus, ShoppingBasket, Store, User, PawPrint, Tag, ReceiptText,
} from 'lucide-react';
import { useApp } from './AppState';

/** A phone-width column. On a big screen it sits centred like the mock-up. */
export function Screen({ children, nav, bg = 'bg-paper', footer }: { children: ReactNode; nav?: 'farm' | 'market'; bg?: string; footer?: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#E9E6DD] font-app text-ink">
      <div className={`mx-auto flex min-h-screen max-w-[430px] flex-col ${bg} shadow-sm`}>
        <main className="flex flex-1 flex-col gap-5 px-5 pb-6 pt-5">{children}</main>
        {footer && <div className="sticky bottom-0 border-t border-line bg-white px-5 py-4">{footer}</div>}
        {nav === 'farm' && <FarmNav />}
        {nav === 'market' && <MarketNav />}
      </div>
    </div>
  );
}

function NavItem({ to, icon, label, end }: { to: string; icon: ReactNode; label: string; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `flex flex-col items-center justify-center gap-1 text-[11px] ${isActive ? 'font-semibold text-forest' : 'font-medium text-ink-muted'}`}
    >
      {icon}
      {label}
    </NavLink>
  );
}

function FarmNav() {
  const { t, db } = useApp();
  const canSell = db.access !== 'record';
  return (
    <nav aria-label="Main" className={`sticky bottom-0 grid h-[72px] border-t border-line bg-white ${canSell ? 'grid-cols-4' : 'grid-cols-3'}`}>
      <NavItem to="/app/farm" end icon={<Home size={22} />} label={t('Home')} />
      <NavItem to="/app/farm/animals" icon={<PawPrint size={22} />} label={t('Animals')} />
      {canSell && <NavItem to="/app/farm/sell" icon={<Tag size={22} />} label={t('Sell')} />}
      {canSell ? <NavItem to="/app/farm/money" icon={<Banknote size={22} />} label={t('Money')} /> : <NavItem to="/app/profile" icon={<User size={22} />} label={t('Account')} />}
    </nav>
  );
}

function MarketNav() {
  const { t } = useApp();
  return (
    <nav aria-label="Main" className="sticky bottom-0 grid h-[72px] grid-cols-3 border-t border-line bg-white">
      <NavItem to="/app/market" end icon={<Store size={22} />} label={t('Market')} />
      <NavItem to="/app/market/orders" icon={<ReceiptText size={22} />} label={t('Orders')} />
      <NavItem to="/app/profile" icon={<User size={22} />} label={t('Account')} />
    </nav>
  );
}

/** Title row with a back button, as on the design's inner screens. */
export function TopBar({ title, back, right }: { title: string; back?: string | true; right?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center gap-3">
      {back && (
        <button
          type="button"
          aria-label="Back"
          onClick={() => (back === true ? navigate(-1) : navigate(back))}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white"
        >
          <ArrowLeft size={20} />
        </button>
      )}
      <h1 className="flex-1 font-display text-2xl font-bold tracking-tight">{title}</h1>
      {right}
    </div>
  );
}

export function BellLink() {
  const { db, t } = useApp();
  const unread = db.notices.filter((n) => !n.read).length;
  return (
    <Link
      to="/app/notifications"
      aria-label={unread ? t('Notifications, {n} new', { n: unread }) : t('Notifications')}
      className="relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white"
    >
      <Bell size={20} />
      {unread > 0 && <span className="absolute right-[10px] top-[9px] h-2 w-2 rounded-full bg-alarm" />}
    </Link>
  );
}

export function BasketLink() {
  const { cart, t } = useApp();
  const n = cart.reduce((s, c) => s + c.qty, 0);
  return (
    <Link to="/app/market/basket" aria-label={t('Basket')} className="relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white">
      <ShoppingBasket size={20} />
      {n > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-harvest px-1.5 text-center text-[11px] font-semibold leading-5 text-ink">{n}</span>}
    </Link>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-white ${className}`}>{children}</div>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between">
      <h2 className="font-display text-lg font-semibold">{children}</h2>
      {right}
    </div>
  );
}

export function Button({
  children, onClick, type = 'button', variant = 'primary', disabled, className = '',
}: { children: ReactNode; onClick?: () => void; type?: 'button' | 'submit'; variant?: 'primary' | 'accent' | 'ghost' | 'danger'; disabled?: boolean; className?: string }) {
  const styles = {
    primary: 'bg-forest text-white',
    accent: 'bg-harvest text-ink',
    ghost: 'border border-line bg-white text-ink',
    danger: 'border border-line bg-white text-alarm',
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-14 w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-semibold disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

/** Pill-shaped choice buttons, used for filters and short option lists. */
export function Chips<T extends string | number>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`h-10 rounded-full border px-4 text-sm font-medium ${on ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Grey track with white "tabs", as on the Animal detail, Money and Orders screens. */
export function Tabs<T extends string | number>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 rounded-xl bg-[#ECE8DE] p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            className={`h-9 flex-1 rounded-lg text-sm font-semibold ${on ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Stepper({ value, onChange, min = 1, max = 9999 }: { value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <div className="flex h-12 items-center rounded-2xl border border-line bg-white">
      <button type="button" aria-label="Less" onClick={() => onChange(Math.max(min, value - 1))} className="flex h-12 w-12 items-center justify-center"><Minus size={18} /></button>
      <span className="min-w-10 text-center text-base font-semibold">{value}</span>
      <button type="button" aria-label="More" onClick={() => onChange(Math.min(max, value + 1))} className="flex h-12 w-12 items-center justify-center"><Plus size={18} /></button>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-ink-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

export const inputClass = 'h-12 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink outline-none focus:border-forest';

export function Toggle({ on, onChange, label, meta }: { on: boolean; onChange: (v: boolean) => void; label: string; meta?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <span className="flex flex-1 flex-col">
        <span className="text-[15px] font-medium">{label}</span>
        {meta && <span className="text-xs text-ink-muted">{meta}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className={`relative h-7 w-12 rounded-full transition ${on ? 'bg-forest' : 'bg-line-strong'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${on ? 'left-6' : 'left-1'}`} />
      </span>
    </label>
  );
}

export function Initials({ name, tone = 'harvest' }: { name: string; tone?: 'harvest' | 'forest' }) {
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
  const cls = tone === 'harvest' ? 'bg-harvest-soft text-harvest-deep' : 'bg-forest-soft text-forest';
  return <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${cls}`}>{letters}</div>;
}

/** Stand-in for a photo, like the design's dashed photo boxes. */
export function PhotoBox({ label, className = 'h-40', tint = '#F3E7D3', src }: { label: string; className?: string; tint?: string; src?: string }) {
  if (src) return <img src={src} alt="" className={`w-full rounded-2xl object-cover ${className}`} />;
  return (
    <div className={`flex items-center justify-center rounded-2xl text-xs text-ink-muted ${className}`} style={{ background: tint }}>
      {label}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-ink-muted">{children}</p>;
}

/** Shown on top of every screen while the app runs without Supabase keys. */
export function DemoBanner() {
  const { mode, t } = useApp();
  if (mode !== 'demo') return null;
  return (
    <div className="mx-auto max-w-[430px] bg-harvest-soft px-5 py-2 text-center font-app text-xs font-medium text-harvest-ink">
      {t('Demo mode: data stays in this browser until Supabase is connected.')}
    </div>
  );
}

export function ErrorNote() {
  const { error, clearError, t } = useApp();
  if (!error) return null;
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl bg-alarm-soft px-4 py-3 text-sm text-alarm-ink">
      <span className="flex-1">{error}</span>
      <button type="button" onClick={clearError} className="font-semibold">{t('Close')}</button>
    </div>
  );
}

/** Pick or take a photo; shows the current one and uploads the new one. */
export function PhotoPicker({ value, onChange, folder, label, className = 'h-40' }: {
  value?: string; onChange: (url: string | undefined) => void; folder: 'listings' | 'animals' | 'farms'; label: string; className?: string;
}) {
  const { t, uploadPhoto } = useApp();
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <label className="relative block cursor-pointer">
        <PhotoBox label={busy ? t('Uploading photo…') : label} src={busy ? undefined : value} className={className} />
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="absolute inset-0 opacity-0"
          aria-label={label}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            setBusy(true);
            try { onChange(await uploadPhoto(file, folder)); } catch { /* shown by ErrorNote */ } finally { setBusy(false); }
          }}
        />
      </label>
      {value && !busy && <button type="button" onClick={() => onChange(undefined)} className="self-start text-sm font-semibold text-alarm">{t('Remove photo')}</button>}
    </div>
  );
}
