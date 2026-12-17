import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Globe, Sprout } from 'lucide-react';
import { useApp } from '../AppState';
import { DEMO_CODE } from '../data/store';
import { COUNTRIES, LANGUAGES, countryByDial, type Lang } from '../region';
import type { Role } from '../types';
import { Button, ErrorNote, Field, Screen, TopBar, inputClass } from '../ui';

export function Welcome() {
  const { t, settings, savePrefs } = useApp();
  return (
    <div className="min-h-screen bg-[#E9E6DD] font-app">
      <div className="mx-auto flex min-h-screen max-w-[430px] flex-col bg-forest px-6 pb-8 pt-6 text-white">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-harvest text-ink"><Sprout size={22} /></span>
            <span className="font-display text-[22px] font-bold">iFarm</span>
          </span>
          <label className="flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-3">
            <Globe size={16} />
            <select
              aria-label={t('Language')}
              value={settings.language}
              onChange={(e) => savePrefs({ language: e.target.value as Lang })}
              className="border-0 bg-transparent text-[13px] font-semibold text-white outline-none"
            >
              {LANGUAGES.map((l) => <option key={l.code} value={l.code} className="text-ink">{l.name}</option>)}
            </select>
          </label>
        </div>

        <div className="flex flex-1 flex-col justify-center gap-4">
          <div className="flex h-[220px] items-center justify-center rounded-3xl border border-dashed border-white/30 bg-white/10 text-[13px] text-forest-mist">
            {t('[Photo: a farmer with produce]')}
          </div>
          <h1 className="mt-2 font-display text-[34px] font-bold leading-tight tracking-tight">{t('From your farm to every table')}</h1>
          <p className="text-[15px] leading-relaxed text-forest-mist">{t('Manage your animals, stock and money, and sell straight to buyers near you, wherever you farm.')}</p>
        </div>

        <div className="flex flex-col gap-3">
          <Link to="/app/sign-in?role=farmer" className="flex h-16 items-center justify-between rounded-2xl bg-harvest px-5 text-base font-semibold text-ink">
            <span>{t('I’m a farmer')}</span><ArrowRight size={20} />
          </Link>
          <Link to="/app/sign-in?role=buyer" className="flex h-16 items-center justify-between rounded-2xl bg-white px-5 text-base font-semibold text-ink">
            <span>{t('I’m buying fresh food')}</span><ArrowRight size={20} />
          </Link>
          <Link to="/app/sign-in" className="p-2.5 text-center text-sm font-medium text-white">{t('I already have an account')}</Link>
        </div>
      </div>
    </div>
  );
}

type Step = 'phone' | 'code' | 'about';

export function SignIn() {
  const { t, settings, savePrefs, sendCode, verifyCode, completeProfile, db, mode, userId } = useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const role = (params.get('role') as Role | null) ?? null;
  const country = COUNTRIES.find((c) => c.iso === settings.country) ?? COUNTRIES[0];

  const [step, setStep] = useState<Step>(userId && !db.profile ? 'about' : 'phone');
  const [local, setLocal] = useState('');
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [name, setName] = useState('');
  const [farmName, setFarmName] = useState('');
  const [place, setPlace] = useState('');
  const [chosenRole, setChosenRole] = useState<Role>(role ?? 'farmer');
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  const phone = `${country.dial}${local.replace(/\D/g, '').replace(/^0+/, '')}`;

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  // Already fully signed in: go to the right home.
  useEffect(() => {
    if (db.profile) navigate(db.profile.role === 'farmer' ? '/app/farm' : '/app/market', { replace: true });
  }, [db.profile, navigate]);

  async function send() {
    setBusy(true);
    setProblem(null);
    try {
      await sendCode(phone);
      setStep('code');
      setWait(42);
      setTimeout(() => boxes.current[0]?.focus(), 50);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setProblem(null);
    try {
      await verifyCode(phone, code.join(''));
      // A returning user lands on their home through the effect above.
      setStep('about');
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    setBusy(true);
    try {
      await completeProfile({ name: name.trim(), role: chosenRole, phone, farmName: farmName.trim(), location: place.trim() });
    } finally {
      setBusy(false);
    }
  }

  function typeDigit(i: number, v: string) {
    const digits = v.replace(/\D/g, '');
    if (digits.length > 1) {
      // Pasted the whole code.
      const next = digits.slice(0, 6).split('');
      setCode([...next, ...Array(6 - next.length).fill('')]);
      boxes.current[Math.min(5, next.length)]?.focus();
      return;
    }
    const next = code.slice();
    next[i] = digits;
    setCode(next);
    if (digits && i < 5) boxes.current[i + 1]?.focus();
  }

  if (step === 'about') {
    return (
      <Screen>
        <TopBar title={t('About you')} />
        <p className="text-[15px] text-ink-muted">{t('A few details so buyers and farmers know who they deal with.')}</p>
        <ErrorNote />
        <Field label={t('Use iFarm as')}>
          <div className="grid grid-cols-2 gap-2">
            {(['farmer', 'buyer'] as Role[]).map((r) => (
              <button key={r} type="button" onClick={() => setChosenRole(r)} aria-pressed={chosenRole === r}
                className={`h-12 rounded-xl border text-sm font-semibold ${chosenRole === r ? 'border-forest bg-forest text-white' : 'border-line bg-white'}`}>
                {r === 'farmer' ? t('Farmer') : t('Buyer')}
              </button>
            ))}
          </div>
        </Field>
        <Field label={t('Your name')}>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </Field>
        {chosenRole === 'farmer' && (
          <Field label={t('Farm name')}>
            <input className={inputClass} value={farmName} onChange={(e) => setFarmName(e.target.value)} placeholder="Green Valley Farm" />
          </Field>
        )}
        <Field label={t('Town or area')} hint={t('Buyers see this to know how far you are.')}>
          <input className={inputClass} value={place} onChange={(e) => setPlace(e.target.value)} autoComplete="address-level2" />
        </Field>
        <div className="mt-auto">
          <Button onClick={finish} disabled={busy || !name.trim() || !place.trim() || (chosenRole === 'farmer' && !farmName.trim())}>{t('Continue')}</Button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar title="" back="/app/welcome" />
      {step === 'phone' ? (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-[28px] font-bold tracking-tight">{t('Your phone number')}</h1>
            <p className="text-[15px] text-ink-muted">{t('We’ll text you a 6-digit code. No password to remember. Works in any country.')}</p>
          </div>
          <div className="flex gap-2">
            <select
              aria-label={t('Country code')}
              value={country.dial}
              onChange={(e) => {
                const c = countryByDial(e.target.value);
                savePrefs({ country: c.iso, currency: c.currency, timeZone: c.timeZone });
              }}
              className={`${inputClass} w-[112px] font-semibold`}
            >
              {COUNTRIES.map((c) => <option key={c.iso} value={c.dial}>{c.iso} {c.dial}</option>)}
            </select>
            <input
              aria-label={t('Phone number')}
              inputMode="tel"
              autoComplete="tel-national"
              className={`${inputClass} flex-1 text-lg`}
              placeholder={country.example}
              value={local}
              onChange={(e) => setLocal(e.target.value)}
            />
          </div>
          <label className="flex items-start gap-3 text-sm text-ink-muted">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 accent-forest" />
            <span>{t('I agree to the terms of use and privacy policy.')}</span>
          </label>
          {problem && <p role="alert" className="rounded-xl bg-alarm-soft px-4 py-3 text-sm text-alarm-ink">{problem}</p>}
          <div className="mt-auto">
            <Button onClick={send} disabled={busy || !agree || local.replace(/\D/g, '').length < 6}>{t('Send code')}</Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-[28px] font-bold tracking-tight">{t('Enter the code')}</h1>
            <p className="text-[15px] text-ink-muted">
              {t('Sent by SMS to {phone}.', { phone: `${country.dial} ${local}` })}{' '}
              <button type="button" className="font-semibold text-forest" onClick={() => setStep('phone')}>{t('Change')}</button>
            </p>
            {mode === 'demo' && <p className="rounded-xl bg-harvest-soft px-3 py-2 text-sm text-harvest-ink">{t('Demo mode: no SMS is sent. Use the code {code}.', { code: DEMO_CODE })}</p>}
          </div>
          <div className="flex justify-between gap-2">
            {code.map((d, i) => (
              <input
                key={i}
                ref={(el) => { boxes.current[i] = el; }}
                aria-label={t('Digit {n}', { n: i + 1 })}
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                maxLength={6}
                value={d}
                onChange={(e) => typeDigit(i, e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Backspace' && !d && i > 0) boxes.current[i - 1]?.focus(); }}
                className="h-14 w-12 rounded-xl border border-line bg-white text-center font-display text-2xl font-bold outline-none focus:border-forest"
              />
            ))}
          </div>
          <p className="text-sm text-ink-muted">
            {wait > 0
              ? t('Didn’t get it? Resend in 0:{s}', { s: String(wait).padStart(2, '0') })
              : <button type="button" className="font-semibold text-forest" onClick={send}>{t('Resend code')}</button>}
          </p>
          {problem && <p role="alert" className="rounded-xl bg-alarm-soft px-4 py-3 text-sm text-alarm-ink">{problem}</p>}
          <div className="mt-auto">
            <Button onClick={verify} disabled={busy || code.join('').length !== 6}>{t('Verify and continue')}</Button>
          </div>
        </>
      )}
    </Screen>
  );
}
