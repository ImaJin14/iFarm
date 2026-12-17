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

/** Signed in with a finished profile; farmers also need a farm. */
function Guard({ children, farm = false }: { children: ReactNode; farm?: boolean }) {
  const { userId, db } = useApp();
  const location = useLocation();
  if (!userId) return <Navigate to="/app/welcome" replace state={{ from: location.pathname }} />;
  if (!db.profile) return <Navigate to="/app/sign-in?step=about" replace />;
  if (farm && !db.farm) return <Navigate to="/app/market" replace />;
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
        <Route path="farm/sell" element={farm(<Sell />)} />
        <Route path="farm/orders" element={farm(<FarmOrders />)} />
        <Route path="farm/money" element={farm(<Money />)} />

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

        <Route path="plans" element={farm(<Plans />)} />
        <Route path="plans/subscribe" element={farm(<Subscribe />)} />
        <Route path="plans/limit" element={farm(<Limit />)} />
        <Route path="subscription" element={farm(<Subscription />)} />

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
