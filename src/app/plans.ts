import type { CurrencyCode } from './region';

export type PlanId = 'starter' | 'pro' | 'business';
export type Cycle = 'month' | 'year';

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  features: string[];
  limits: { animals: number; listings: number; members: number; reports: boolean };
}

export const UNLIMITED = Number.POSITIVE_INFINITY;

export const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For getting started and small backyard farms.',
    features: ['Up to 50 animals', '5 products for sale at a time', '1 person', 'Health, feeding and harvest records'],
    limits: { animals: 50, listings: 5, members: 1, reports: false },
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For growing farms that sell every week.',
    features: ['Unlimited animals and listings', 'Up to 3 team members', 'Money reports and export', 'Low-stock and vaccine reminders', 'Shown higher in the market'],
    limits: { animals: UNLIMITED, listings: UNLIMITED, members: 3, reports: true },
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'For large farms and cooperatives.',
    features: ['Everything in Pro', 'Unlimited team members', 'Several farms in one account', 'Delivery planning', 'Phone support'],
    limits: { animals: UNLIMITED, listings: UNLIMITED, members: UNLIMITED, reports: true },
  },
];

/**
 * PLACEHOLDER PRICES.
 * These are the numbers from the design mock-up, not real prices. Replace them
 * with the real monthly prices per currency before launch. Yearly is charged as
 * 10 months (two months free), matching the design.
 */
export const PRICES_ARE_PLACEHOLDERS = true;

export const MONTHLY_PRICE: Record<CurrencyCode, { pro: number; business: number }> = {
  XAF: { pro: 5000, business: 15000 },
  USD: { pro: 9, business: 29 },
  EUR: { pro: 8, business: 26 },
  GBP: { pro: 7, business: 23 },
  NGN: { pro: 6000, business: 18000 },
  KES: { pro: 600, business: 1800 },
  INR: { pro: 399, business: 1199 },
  BRL: { pro: 29, business: 89 },
};

export function planById(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

export function priceOf(plan: PlanId, currency: CurrencyCode, cycle: Cycle): number {
  if (plan === 'starter') return 0;
  const monthly = MONTHLY_PRICE[currency][plan];
  return cycle === 'year' ? monthly * 10 : monthly;
}
