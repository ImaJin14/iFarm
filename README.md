# iFarm

iFarm helps farmers manage animals, stock and money and sell straight to buyers
nearby. This repository holds the original rabbit-farm website (`/`) and the new
mobile app from the iFarm redesign (`/app`).

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:5173/app for the new app. The old website routes (`/`,
`/products`, `/management` and so on) are unchanged.

### Demo mode (no Supabase keys)

Without Supabase keys the app runs in **demo mode**: data is kept in the
browser's local storage, seeded with a sample farm and market, and no SMS is
sent. Sign in with any phone number and the code **123456**. Two seeded
accounts are ready to use:

- Farmer: +237 677 12 34 56 (Green Valley Farm, Pro plan)
- Buyer: +237 699 88 77 66

"Reset demo data" on the Profile screen starts over.

### Connect Supabase

1. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` (Project settings > API). Never commit `.env`.
2. Run `supabase/migrations/20261217000000_ifarm_app.sql` in the SQL editor (or
   `supabase db push`). It creates the `app_*` tables with row-level security
   and leaves the website's tables alone.
3. In Authentication > Providers, turn on **Phone** and set up an SMS provider
   (for example Twilio), since sign-in is by SMS code.
4. Restart `npm run dev`.

## Plans and prices

Plan prices in `src/app/plans.ts` are **placeholders** from the design
(Pro 5,000 FCFA, Business 15,000 FCFA a month, yearly = 10 months). Set the real
prices per currency there and change `PRICES_ARE_PLACEHOLDERS` to `false` to
hide the notice in the app.

No payment provider is connected. Choosing a plan only records it, and orders
are saved as "payment pending" (or "pay on collection" for cash).

## Where things are

- `src/app/AppRoutes.tsx`: all `/app` screens and their routes
- `src/app/screens/`: sign-in, farmer, farm business, buyer, account, plans
- `src/app/AppState.tsx`: app state and every action (orders, records, plans)
- `src/app/data/store.ts`: demo store and Supabase store behind one interface
- `src/app/region.ts`: countries, currencies, payment methods, formatting
- `src/app/i18n.ts`, `src/app/locales/`: English keys, full French, partial
  Spanish, Portuguese, Kiswahili and Hausa (need a native speaker's review)
