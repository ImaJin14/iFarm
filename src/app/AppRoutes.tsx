import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './AppState';
import { DemoBanner } from './ui';
import { SignIn, Welcome } from './screens/Onboarding';
import { AddRecord, AnimalDetail, AnimalForm, Animals, FarmHome } from './screens/Farmer';
import { AddStock, FarmOrders, Money, Sell, Stock } from './screens/FarmBusiness';
import { Basket, Checkout, Market, MyOrders, OrderTrack, Product, Rate } from './screens/Buyer';
import { Notifications, Profile, Region } from './screens/Account';
import { Limit, Plans, Subscribe, Subscription } from './screens/Plans';
import { ExportReport, FarmDetails, Help, Pay, PayoutAccount, PickupDelivery, Team } from './screens/FarmSettings';
import type { Db } from './types';

type Access = NonNullable<Db['access']>;
const SELL: Access[] = ['owner', 'sell', 'full'];
const MANAGE: Access[] = ['owner', 'full'];
const OWNER: Access[] = ['owner'];

/** Signed in with a finished profile; farmers also need a farm. */
function Guard({ children, farm = false, access }: { children: ReactNode; farm?: boolean; access?: Access[] }) {
  const { userId, db } = useApp();
  const location = useLocation();
  if (!userId) return <Navigate to="/app/welcome" replace state={{ from: location.pathname }} />;
  if (!db.profile) return <Navigate to="/app/sign-in?step=about" replace />;
  if (farm && !db.farm) return <Navigate to="/app/market" replace />;
  // Team members only see the parts of the farm their owner allowed.
  if (access && !(db.access && access.includes(db.access))) return <Navigate to="/app/farm" replace />;
  return <>{children}</>;
}

function Home() {
  const { userId, db } = useApp();
  if (!userId) return <Navigate to="/app/welcome" replace />;
  if (!db.profile) return <Navigate to="/app/sign-in?step=about" replace />;
  return <Navigate to={db.profile.role === 'farmer' && db.farm ? '/app/farm' : '/app/market'} replace />;
}

function Inner() {
  const { ready, t } = useApp();
  if (!ready) return <div className="flex min-h-screen items-center justify-center bg-paper font-app text-ink-muted">{t('Loading…')}</div>;
  const farm = (el: ReactNode) => <Guard farm>{el}</Guard>;
  const user = (el: ReactNode) => <Guard>{el}</Guard>;
  const farmAs = (access: Access[], el: ReactNode) => <Guard farm access={access}>{el}</Guard>;
  return (
    <div className="min-h-screen bg-paper font-app text-ink">
      <DemoBanner />
      <Routes>
        <Route index element={<Home />} />
        <Route path="welcome" element={<Welcome />} />
        <Route path="sign-in" element={<SignIn />} />

        <Route path="farm" element={farm(<FarmHome />)} />
        <Route path="farm/animals" element={farm(<Animals />)} />
        <Route path="farm/animals/new" element={farm(<AnimalForm />)} />
        <Route path="farm/animals/:id" element={farm(<AnimalDetail />)} />
        <Route path="farm/animals/:id/edit" element={farm(<AnimalForm />)} />
        <Route path="farm/record" element={farm(<AddRecord />)} />
        <Route path="farm/stock" element={farm(<Stock />)} />
        <Route path="farm/stock/new" element={farm(<AddStock />)} />
        <Route path="farm/sell" element={farmAs(SELL, <Sell />)} />
        <Route path="farm/orders" element={farmAs(SELL, <FarmOrders />)} />
        <Route path="farm/money" element={farmAs(SELL, <Money />)} />
        <Route path="farm/money/export" element={farmAs(SELL, <ExportReport />)} />
        <Route path="farm/details" element={farmAs(MANAGE, <FarmDetails />)} />
        <Route path="farm/pickup" element={farmAs(MANAGE, <PickupDelivery />)} />
        <Route path="payout" element={farmAs(OWNER, <PayoutAccount />)} />
        <Route path="team" element={farmAs(OWNER, <Team />)} />

        <Route path="market" element={user(<Market />)} />
        <Route path="market/p/:id" element={user(<Product />)} />
        <Route path="market/basket" element={user(<Basket />)} />
        <Route path="market/checkout" element={user(<Checkout />)} />
        <Route path="market/orders" element={user(<MyOrders />)} />
        <Route path="market/orders/:id" element={user(<OrderTrack />)} />
        <Route path="market/orders/:id/rate" element={user(<Rate />)} />

        <Route path="profile" element={user(<Profile />)} />
        <Route path="notifications" element={user(<Notifications />)} />
        <Route path="region" element={user(<Region />)} />
        <Route path="help" element={user(<Help />)} />
        <Route path="pay/:id" element={user(<Pay />)} />

        <Route path="plans" element={farmAs(OWNER, <Plans />)} />
        <Route path="plans/subscribe" element={farmAs(OWNER, <Subscribe />)} />
        <Route path="plans/limit" element={farmAs(OWNER, <Limit />)} />
        <Route path="subscription" element={farmAs(OWNER, <Subscription />)} />

        <Route path="*" element={<Navigate to="/app" replace />} />
      </Routes>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <AppProvider>
      <Inner />
    </AppProvider>
  );
}
