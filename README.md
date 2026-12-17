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
2. Run both migrations in order in the SQL editor (or `supabase db push`):
   `supabase/migrations/20261217000000_ifarm_app.sql`, then
   `supabase/migrations/20261217120000_ifarm_app_more.sql`. They create the
   `app_*` tables with row-level security, the public `app-photos` storage
   bucket for photos, and leave the website's tables alone.
3. In Authentication > Providers, turn on **Phone** and set up an SMS provider
   (for example Twilio), since sign-in is by SMS code.
4. Restart `npm run dev`.

## Plans and prices

Plan prices in `src/app/plans.ts` are **placeholders** from the design
(Pro 5,000 FCFA, Business 15,000 FCFA a month, yearly = 10 months). Set the real
prices per currency there and change `PRICES_ARE_PLACEHOLDERS` to `false` to
hide the notice in the app.

## Payments (test mode)

No payment provider is connected, and nothing in the app can charge real money.
When a buyer pays an order (any method but cash) or a farmer starts a paid plan,
the app records a **test payment** and opens a screen where the user plays the
provider: "Approve test payment" marks it paid (and starts the plan), "Decline"
leaves it unpaid. Cash orders stay "pay on collection".

To take real payments you need a provider. For Cameroon and nearby countries
(MTN MoMo, Orange Money, cards) look at CinetPay, NotchPay or Flutterwave; for
Kenya, M-Pesa through Flutterwave or Daraja; elsewhere Stripe or PayPal. The
integration must run on a server, never in the browser:

1. A Supabase Edge Function holds the provider's secret key (set it with
   `supabase secrets set`, never in `.env` or the repo) and creates the charge.
2. The provider's webhook calls a second Edge Function, which checks the
   signature and marks the `app_payments` row and the orders as paid with the
   service role.
3. Drop the "update own payment" policy in the second migration so users can no
   longer mark their own payments paid, and replace the test screen
   (`Pay` in `src/app/screens/FarmSettings.tsx`) with a redirect to the provider.

The Payout account screen only stores where a farmer wants to be paid; no money
is sent to it until a provider with payouts is connected.

## Other notes

- **Photos**: farm, animal and product photos are shrunk in the browser (900 px
  JPEG) and stored in the `app-photos` bucket (demo mode keeps them in local
  storage).
- **Team**: the owner invites a worker by phone number and picks Record only,
  Record and sell, or Full access. No SMS is sent yet; the worker signs in to
  the app with that number and joins the farm. Access is checked against the
  phone number that Supabase Auth verified.
- **Help**: messages go to the `app_support` table; read them in the Supabase
  dashboard.
- **Export report**: PDF through the browser's print dialog, or a CSV
  spreadsheet that can be shared on a phone or downloaded.
- Not built yet: saving offline and syncing later, importing phone contacts.

## Where things are

- `src/app/AppRoutes.tsx`: all `/app` screens and their routes
- `src/app/screens/`: sign-in, farmer, farm business, buyer, account, plans,
  and farm settings (details, pickup, payout, team, help, export, payment)
- `src/app/AppState.tsx`: app state and every action (orders, records, plans)
- `src/app/data/store.ts`: demo store and Supabase store behind one interface
- `src/app/region.ts`: countries, currencies, payment methods, formatting
- `src/app/i18n.ts`, `src/app/locales/`: English keys, full French, partial
  Spanish, Portuguese, Kiswahili and Hausa (need a native speaker's review)
