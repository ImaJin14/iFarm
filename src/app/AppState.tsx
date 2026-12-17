import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { newId, store } from './data/store';
import { translate, type Vars } from './i18n';
import { planById, priceOf, type Cycle, type PlanId } from './plans';
import {
  countryByIso, formatDate, formatDistance, formatMoney, formatShortDate, formatTime, formatWeight,
  type CurrencyCode, type PayMethodId,
} from './region';
import type {
  AnimalGroup, CartLine, Db, Farm, FarmRecord, Listing, Member, MemberAccess, Notice, Order, OrderStatus, PaymentTx, Payout,
  PickupSettings, Profile, Role, Settings, StockItem, Subscription, SupportMessage, Task,
} from './types';
import { shrinkPhoto } from './photos';

const EMPTY: Db = { profile: null, farm: null, animals: [], records: [], stock: [], listings: [], orders: [], subscription: null, notices: [], tasks: [], members: [], payout: null, payments: [], access: null };
const PREFS_KEY = 'ifarm.prefs';
const CART_KEY = 'ifarm.cart';

export const DEFAULT_SETTINGS: Settings = {
  country: 'CM', language: 'en', currency: 'XAF', weight: 'kg', distance: 'km', dateFormat: 'dmy', timeZone: 'Africa/Douala',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function addMonths(iso: string, months: number) {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

async function loadDb(userId: string): Promise<Db> {
  const [profile] = await store.list<Profile>('profiles', { id: userId });
  let [farm] = await store.list<Farm>('farms', { ownerId: userId });
  let access: Db['access'] = farm ? 'owner' : null;
  if (!farm && profile) {
    // A team member works on the farm that invited their phone number.
    const [invite] = await store.list<Member>('members', { phone: profile.phone });
    if (invite) {
      [farm] = await store.list<Farm>('farms', { id: invite.farmId });
      if (farm) access = invite.access;
      if (farm && invite.status === 'invited') await store.update('members', invite.id, { status: 'active', name: profile.name });
    }
  }
  const market = await store.list<Listing>('listings', { active: true });
  const bought = await store.list<Order>('orders', { buyerId: userId });
  const notices = await store.list<Notice>('notices', { userId });
  const payments = await store.list<PaymentTx>('payments', { userId });
  if (!farm) {
    return { ...EMPTY, profile: profile ?? null, listings: market, orders: bought, notices, payments };
  }
  const owner = access === 'owner';
  const canSell = access === 'owner' || access === 'sell' || access === 'full';
  const [animals, records, stock, own, sold, subs, tasks, members, payouts] = await Promise.all([
    store.list<AnimalGroup>('animals', { farmId: farm.id }),
    store.list<FarmRecord>('records', { farmId: farm.id }),
    store.list<StockItem>('stock', { farmId: farm.id }),
    store.list<Listing>('listings', { farmId: farm.id }),
    canSell ? store.list<Order>('orders', { farmId: farm.id }) : Promise.resolve([] as Order[]),
    store.list<Subscription>('subscriptions', { farmId: farm.id }),
    store.list<Task>('tasks', { farmId: farm.id }),
    store.list<Member>('members', { farmId: farm.id }),
    owner ? store.list<Payout>('payouts', { farmId: farm.id }) : Promise.resolve([] as Payout[]),
  ]);
  const listings = [...market.filter((l) => l.farmId !== farm.id), ...own];
  const orders = [...bought.filter((o) => o.farmId !== farm.id), ...sold];
  return {
    profile: profile ?? null, farm, animals, records, stock, listings, orders, subscription: subs[0] ?? null, notices, tasks,
    members, payout: payouts[0] ?? null, payments, access,
  };
}

function useAppValue() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [db, setDb] = useState<Db>(EMPTY);
  const [prefs, setPrefs] = useState<Settings>(() => ({ ...DEFAULT_SETTINGS, ...readJson<Partial<Settings>>(PREFS_KEY, {}) }));
  const [cart, setCart] = useState<CartLine[]>(() => readJson<CartLine[]>(CART_KEY, []));
  const [error, setError] = useState<string | null>(null);

  const settings = db.profile?.settings ?? prefs;
  const lang = settings.language;

  const reload = useCallback(async (uid: string | null = userId) => {
    if (!uid) {
      setDb(EMPTY);
      return;
    }
    try {
      setDb(await loadDb(uid));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [userId]);

  useEffect(() => {
    (async () => {
      try {
        const uid = await store.currentUserId();
        setUserId(uid);
        if (uid) setDb(await loadDb(uid));
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  // Wrap every write so the screen sees fresh data and any failure is shown.
  const run = useCallback(async <T,>(work: () => Promise<T>): Promise<T> => {
    try {
      const out = await work();
      await reload();
      return out;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      throw e;
    }
  }, [reload]);

  const t = useCallback((key: string, vars?: Vars) => translate(lang, key, vars), [lang]);

  const fmt = useMemo(() => ({
    money: (n: number, cur: CurrencyCode = settings.currency) => formatMoney(n, cur, lang),
    weight: (kg: number) => formatWeight(kg, settings.weight, lang),
    distance: (km: number) => formatDistance(km, settings.distance, lang),
    date: (iso: string) => formatDate(iso, settings.dateFormat, settings.timeZone),
    short: (iso: string) => formatShortDate(iso, lang, settings.timeZone),
    time: (iso: string) => formatTime(iso, lang, settings.timeZone),
  }), [settings, lang]);

  const farm = db.farm;
  const plan = planById(farm?.plan ?? 'starter');

  const notify = (n: Omit<Notice, 'id' | 'read' | 'createdAt'>) =>
    store.upsert<Notice>('notices', { ...n, id: newId(), read: false, createdAt: new Date().toISOString() });

  const actions = {
    savePrefs(next: Partial<Settings>) {
      const merged = { ...settings, ...next };
      setPrefs(merged);
      localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
      if (db.profile) {
        return run(() => store.update('profiles', db.profile!.id, { settings: merged }));
      }
      return Promise.resolve();
    },

    async sendCode(phone: string) {
      setError(null);
      await store.sendCode(phone);
    },

    async verifyCode(phone: string, code: string) {
      setError(null);
      const uid = await store.verifyCode(phone, code);
      setUserId(uid);
      await reload(uid);
      return uid;
    },

    /** First sign-in: create the profile, and a farm for farmers. */
    completeProfile(input: { name: string; role: Role; phone: string; farmName?: string; location: string }) {
      if (!userId) return Promise.reject(new Error('Not signed in'));
      return run(async () => {
        const country = countryByIso(prefs.country);
        const profile: Profile = {
          id: userId, phone: input.phone, name: input.name, role: input.role, location: input.location,
          settings: { ...prefs, currency: prefs.currency ?? country.currency },
        };
        await store.upsert('profiles', profile);
        // Someone invited to a farm's team works on that farm instead of a new one.
        const [invite] = await store.list<Member>('members', { phone: input.phone });
        if (input.role === 'farmer' && !invite) await actions.ensureFarm(input.farmName || input.name, input.location);
      });
    },

    async ensureFarm(name: string, location: string) {
      if (!userId) return;
      const [existing] = await store.list<Farm>('farms', { ownerId: userId });
      if (existing) return;
      await store.upsert<Farm>('farms', {
        id: newId(), ownerId: userId, name, location, plan: 'starter', ratingAvg: 0, ratingCount: 0, verified: false, pickupNote: '',
      });
    },

    switchRole(role: Role) {
      if (!db.profile) return Promise.resolve();
      return run(async () => {
        await store.update('profiles', db.profile!.id, { role });
        if (role === 'farmer' && !db.farm) await actions.ensureFarm(db.profile!.name, db.profile!.location);
      });
    },

    async signOut() {
      await store.signOut();
      setUserId(null);
      setDb(EMPTY);
      setCart([]);
    },

    saveAnimal(a: Omit<AnimalGroup, 'id' | 'farmId' | 'createdAt'> & { id?: string }) {
      if (!farm) return Promise.reject(new Error('No farm'));
      const existing = db.animals.find((x) => x.id === a.id);
      const row: AnimalGroup = { ...a, id: a.id ?? newId(), farmId: farm.id, createdAt: existing?.createdAt ?? new Date().toISOString() };
      return run(async () => {
        await store.upsert('animals', row);
        return row;
      });
    },

    addRecord(r: Omit<FarmRecord, 'id' | 'farmId'>, reminder?: { title: string; due: string }) {
      if (!farm) return Promise.reject(new Error('No farm'));
      return run(async () => {
        await store.upsert<FarmRecord>('records', { ...r, id: newId(), farmId: farm.id });
        if (reminder) await store.upsert<Task>('tasks', { id: newId(), farmId: farm.id, title: reminder.title, meta: r.title, due: reminder.due, done: false });
      });
    },

    saveStock(s: Omit<StockItem, 'id' | 'farmId'> & { id?: string }) {
      if (!farm) return Promise.reject(new Error('No farm'));
      return run(() => store.upsert<StockItem>('stock', { ...s, id: s.id ?? newId(), farmId: farm.id }));
    },

    toggleTask(task: Task) {
      return run(() => store.update('tasks', task.id, { done: !task.done }));
    },

    /** Returns 'limit' when the farm's plan has no room for another listing. */
    async publishListing(l: Omit<Listing, 'id' | 'farmId' | 'farmName' | 'createdAt' | 'active' | 'currency'>): Promise<'ok' | 'limit'> {
      if (!farm) throw new Error('No farm');
      const active = db.listings.filter((x) => x.farmId === farm.id && x.active).length;
      if (active >= plan.limits.listings) return 'limit';
      await run(() => store.upsert<Listing>('listings', {
        ...l, id: newId(), farmId: farm.id, farmName: farm.name, currency: settings.currency, active: true, createdAt: new Date().toISOString(),
      }));
      return 'ok';
    },

    setListingActive(id: string, active: boolean) {
      return run(() => store.update('listings', id, { active }));
    },

    /** Turns the basket into one order per farm. Returns the new orders. */
    placeOrders(input: { fulfilment: 'pickup' | 'delivery'; payMethod: PayMethodId }) {
      if (!db.profile) return Promise.reject(new Error('Not signed in'));
      const buyer = db.profile;
      return run(async () => {
        const byFarm = new Map<string, { listing: Listing; qty: number }[]>();
        for (const c of cart) {
          const listing = db.listings.find((x) => x.id === c.listingId);
          if (!listing || c.qty <= 0) continue;
          byFarm.set(listing.farmId, [...(byFarm.get(listing.farmId) ?? []), { listing, qty: c.qty }]);
        }
        const made: Order[] = [];
        for (const [farmId, items] of byFarm) {
          const first = items[0].listing;
          const delivery = input.fulfilment === 'delivery' && items.every((i) => i.listing.delivery);
          const subtotal = items.reduce((s, i) => s + i.listing.price * i.qty, 0);
          const deliveryFee = delivery ? first.deliveryFee : 0;
          const order: Order = {
            id: newId(),
            code: `IF-${Math.floor(20000 + Math.random() * 79999)}`,
            buyerId: buyer.id, buyerName: buyer.name, farmId, farmName: first.farmName,
            lines: items.map((i) => ({ listingId: i.listing.id, name: i.listing.name, unit: i.listing.unit, price: i.listing.price, qty: i.qty })),
            currency: first.currency, subtotal, deliveryFee, serviceFee: 0, total: subtotal + deliveryFee,
            fulfilment: delivery ? 'delivery' : 'pickup',
            payMethod: input.payMethod,
            // No payment provider is connected yet: nothing is charged. Cash is
            // paid on collection; every other method stays pending until a
            // provider confirms it.
            paymentStatus: input.payMethod === 'cash' ? 'pay_on_collection' : 'pending',
            status: 'placed',
            createdAt: new Date().toISOString(),
          };
          await store.upsert('orders', order);
          const [seller] = await store.list<Farm>('farms', { id: farmId });
          if (seller) {
            await notify({ userId: seller.ownerId, kind: 'order', title: `New order from ${buyer.name}`, meta: order.lines.map((ln) => `${ln.qty} × ${ln.name}`).join(', '), link: '/app/farm/orders' });
          }
          made.push(order);
        }
        setCart([]);
        return made;
      });
    },

    setOrderStatus(order: Order, status: OrderStatus) {
      return run(async () => {
        await store.update('orders', order.id, { status });
        if (status === 'confirmed' || status === 'ready' || status === 'declined') {
          const words = { confirmed: 'confirmed your order', ready: 'has your order ready', declined: 'could not take your order' } as const;
          await notify({ userId: order.buyerId, kind: 'order', title: `${order.farmName} ${words[status]}`, meta: `Order ${order.code}`, link: `/app/market/orders/${order.id}` });
        }
        if (status === 'confirmed') {
          // The farm accepted: take the sold quantity out of its stock and listings.
          // Done here (by the farm owner) so row-level security allows it.
          for (const ln of order.lines) {
            const listing = db.listings.find((l) => l.id === ln.listingId);
            if (listing) await store.update('listings', listing.id, { quantity: Math.max(0, listing.quantity - ln.qty) });
            const item = listing?.stockItemId ? db.stock.find((s) => s.id === listing.stockItemId) : undefined;
            if (item) await store.update('stock', item.id, { quantity: Math.max(0, item.quantity - ln.qty) });
          }
        }
      });
    },

    rateOrder(order: Order, rating: number, tags: string[], review: string) {
      return run(async () => {
        await store.update('orders', order.id, { rating, tags, review });
        // With Supabase, a database trigger updates the farm's rating instead,
        // because buyers may not write to farms.
        const [seller] = store.mode === 'demo' ? await store.list<Farm>('farms', { id: order.farmId }) : [];
        if (seller) {
          const count = seller.ratingCount + (order.rating ? 0 : 1);
          const sum = seller.ratingAvg * seller.ratingCount - (order.rating ?? 0) + rating;
          await store.update('farms', seller.id, { ratingAvg: Math.round((sum / count) * 10) / 10, ratingCount: count });
        }
      });
    },

    /**
     * Records the farm's plan. No payment provider is connected yet, so this
     * does not charge anyone; it only stores the choice.
     */
    subscribe(planId: PlanId, cycle: Cycle, payMethod: PayMethodId, autoRenew: boolean) {
      if (!farm) return Promise.reject(new Error('No farm'));
      const now = new Date().toISOString();
      const amount = priceOf(planId, settings.currency, cycle);
      return run(async () => {
        await store.update('farms', farm.id, { plan: planId });
        if (planId === 'starter') return;
        const prev = db.subscription;
        await store.upsert<Subscription>('subscriptions', {
          id: farm.id, farmId: farm.id, plan: planId, cycle, currency: settings.currency, amount, status: 'active', autoRenew,
          renewsAt: addMonths(now, cycle === 'year' ? 12 : 1), payMethod,
          history: [{ date: now, label: `${planById(planId).name} · ${cycle === 'year' ? 'yearly' : 'monthly'}`, amount }, ...(prev?.history ?? [])],
        });
      });
    },

    setAutoRenew(on: boolean) {
      if (!db.subscription) return Promise.resolve();
      return run(() => store.update('subscriptions', db.subscription!.id, { autoRenew: on }));
    },

    cancelSubscription(cancel: boolean) {
      if (!db.subscription) return Promise.resolve();
      return run(() => store.update('subscriptions', db.subscription!.id, cancel ? { status: 'cancelling', autoRenew: false } : { status: 'active', autoRenew: true }));
    },

    /** Resizes the photo and stores it; returns the URL to save on the row. */
    async uploadPhoto(file: File, folder: 'listings' | 'animals' | 'farms') {
      setError(null);
      try {
        return await store.uploadPhoto(await shrinkPhoto(file), folder);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        throw e;
      }
    },

    saveFarm(patch: Partial<Omit<Farm, 'id' | 'ownerId' | 'plan' | 'ratingAvg' | 'ratingCount' | 'verified'>>) {
      if (!farm) return Promise.reject(new Error('No farm'));
      return run(async () => {
        await store.update('farms', farm.id, patch);
        // Listings carry a copy of the farm's name for the market.
        if (patch.name && patch.name !== farm.name) {
          for (const l of db.listings.filter((x) => x.farmId === farm.id)) await store.update('listings', l.id, { farmName: patch.name });
        }
      });
    },

    savePickup(p: PickupSettings) {
      if (!farm) return Promise.reject(new Error('No farm'));
      const note = [p.pickup ? `Farm gate, ${p.from} to ${p.until}` : null, p.delivery ? 'delivery available' : null].filter(Boolean).join(' · ');
      return run(() => store.update('farms', farm.id, { pickup: p, pickupNote: note }));
    },

    savePayout(p: Omit<Payout, 'id' | 'farmId' | 'updatedAt'>) {
      if (!farm) return Promise.reject(new Error('No farm'));
      return run(() => store.upsert<Payout>('payouts', { ...p, id: farm.id, farmId: farm.id, updatedAt: new Date().toISOString() }));
    },

    /** Records the invite. 'limit' when the plan has no room for another person. */
    async inviteMember(phone: string, name: string, access: MemberAccess): Promise<'ok' | 'limit' | 'exists'> {
      if (!farm) throw new Error('No farm');
      if (db.members.length + 1 >= plan.limits.members) return 'limit';
      if (db.members.some((m) => m.phone === phone) || db.profile?.phone === phone) return 'exists';
      await run(() => store.upsert<Member>('members', {
        id: newId(), farmId: farm.id, farmName: farm.name, phone, name, access, status: 'invited', createdAt: new Date().toISOString(),
      }));
      return 'ok';
    },

    setMemberAccess(id: string, access: MemberAccess) {
      return run(() => store.update('members', id, { access }));
    },

    removeMember(id: string) {
      return run(() => store.remove('members', id));
    },

    sendSupport(channel: SupportMessage['channel'], message: string) {
      if (!db.profile) return Promise.reject(new Error('Not signed in'));
      const me = db.profile;
      return run(() => store.upsert<SupportMessage>('support', {
        id: newId(), userId: me.id, channel, phone: me.phone, message, createdAt: new Date().toISOString(),
      }));
    },

    /**
     * Starts a payment. Only the test provider exists: it moves no money and
     * waits for the Approve or Decline press on the payment screen.
     */
    startPayment(input: Omit<PaymentTx, 'id' | 'userId' | 'provider' | 'status' | 'createdAt'>) {
      if (!db.profile) return Promise.reject(new Error('Not signed in'));
      const tx: PaymentTx = { ...input, id: newId(), userId: db.profile.id, provider: 'test', status: 'pending', createdAt: new Date().toISOString() };
      return run(async () => {
        await store.upsert('payments', tx);
        return tx;
      });
    },

    finishTestPayment(tx: PaymentTx, approved: boolean) {
      return run(async () => {
        await store.update('payments', tx.id, { status: approved ? 'paid' : 'failed' });
        if (!approved) return;
        if (tx.kind === 'order') {
          for (const id of tx.refIds) await store.update('orders', id, { paymentStatus: 'paid' });
        } else if (tx.planChoice) {
          await actions.subscribe(tx.planChoice.plan, tx.planChoice.cycle, tx.method, tx.planChoice.autoRenew);
        }
      });
    },

    markAllRead() {
      return run(async () => {
        for (const n of db.notices.filter((x) => !x.read)) await store.update('notices', n.id, { read: true });
      });
    },

    addToCart(listingId: string, qty = 1) {
      setCart((c) => {
        const found = c.find((x) => x.listingId === listingId);
        return found ? c.map((x) => (x.listingId === listingId ? { ...x, qty: x.qty + qty } : x)) : [...c, { listingId, qty }];
      });
    },

    setCartQty(listingId: string, qty: number) {
      setCart((c) => (qty <= 0 ? c.filter((x) => x.listingId !== listingId) : c.map((x) => (x.listingId === listingId ? { ...x, qty } : x))));
    },

    clearError() {
      setError(null);
    },
  };

  return { ready, userId, db, settings, lang, t, fmt, plan, cart, error, mode: store.mode, reload, ...actions };
}

export type AppValue = ReturnType<typeof useAppValue>;

const Ctx = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const value = useAppValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
