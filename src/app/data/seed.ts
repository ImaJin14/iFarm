// Sample data for demo mode, taken from the iFarm design mock-up.
// Every name, number and price here is made up.
import type {
  AnimalGroup, Farm, FarmRecord, Listing, Notice, Order, Profile, StockItem, Subscription, Task,
} from '../types';

const day = 24 * 60 * 60 * 1000;
const at = (daysFromNow: number, hour = 9, minute = 0) => {
  const d = new Date(Date.now() + daysFromNow * day);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

export const DEMO_FARMER_PHONE = '+237677123456';
export const DEMO_BUYER_PHONE = '+237699887766';

const cm = { country: 'CM', language: 'en', currency: 'XAF', weight: 'kg', distance: 'km', dateFormat: 'dmy', timeZone: 'Africa/Douala' } as const;

export function seedTables() {
  const farmer = 'user-237677123456';
  const buyer = 'user-237699887766';
  const gv = 'farm-green-valley';
  const mb = 'farm-mbanga';
  const nk = 'farm-nkongsamba';

  const profiles: Profile[] = [
    { id: farmer, phone: DEMO_FARMER_PHONE, name: 'Emmanuel Tabi', role: 'farmer', location: 'Bonabéri, Douala', settings: { ...cm } },
    { id: buyer, phone: DEMO_BUYER_PHONE, name: 'Aïcha Mbah', role: 'buyer', location: 'Bonabéri, Douala', settings: { ...cm } },
  ];

  const farms: Farm[] = [
    { id: gv, ownerId: farmer, name: 'Green Valley Farm', location: 'Bonabéri road, Douala', plan: 'pro', ratingAvg: 4.8, ratingCount: 112, verified: true, pickupNote: 'Farm gate, 4 to 6 PM · delivery in Douala' },
    { id: mb, ownerId: 'user-mbanga', name: 'Mbanga Rabbitry', location: 'Mbanga', plan: 'starter', ratingAvg: 4.6, ratingCount: 38, verified: true, pickupNote: 'Farm gate, mornings' },
    { id: nk, ownerId: 'user-nkongsamba', name: 'Nkongsamba Growers', location: 'Nkongsamba', plan: 'starter', ratingAvg: 4.5, ratingCount: 51, verified: false, pickupNote: 'Delivery only' },
  ];

  const a = (x: Partial<AnimalGroup> & Pick<AnimalGroup, 'id' | 'kind' | 'tag' | 'name'>): AnimalGroup => ({
    farmId: gv, isBatch: false, breed: '', sex: 'female', count: 1, health: 'healthy', status: 'Healthy', createdAt: at(-60), ...x,
  });
  const animals: AnimalGroup[] = [
    a({ id: 'an-b07', kind: 'poultry', isBatch: true, tag: 'B-07', name: 'Broiler batch B-07', breed: 'Cobb 500', sex: 'mixed', count: 120, pen: 'Poultry house 1', status: 'Healthy · ready in 9 days', birthDate: at(-35) }),
    a({ id: 'an-l02', kind: 'poultry', isBatch: true, tag: 'L-02', name: 'Layer flock L-02', breed: 'Isa Brown', count: 260, pen: 'Coop A', status: 'Laying 88% · 19 trays this week' }),
    a({ id: 'an-r014', kind: 'rabbit', tag: 'R-014', name: 'Doe R-014', breed: 'New Zealand White', pen: 'Pen 3', health: 'watch', status: 'Pregnant · due in 5 days', weightKg: 4.6, birthDate: at(-425) }),
    a({ id: 'an-b3', kind: 'rabbit', isBatch: true, tag: 'B3', name: 'Litter B3', breed: 'New Zealand White', sex: 'mixed', count: 8, pen: 'Pen 5', health: 'vet', status: 'Vaccine due today', birthDate: at(-42) }),
    a({ id: 'an-g01', kind: 'guinea', isBatch: true, tag: 'G-01', name: 'Guinea pig colony G-01', breed: 'Peruvian mix', sex: 'mixed', count: 22 }),
    a({ id: 'an-gt', kind: 'goat_sheep', isBatch: true, tag: 'GT', name: 'Goat herd', breed: 'West African Dwarf', sex: 'mixed', count: 9, pen: 'Paddock 2', health: 'watch', status: '2 kids due this month' }),
    a({ id: 'an-p1', kind: 'fish', isBatch: true, tag: 'P-1', name: 'Tilapia pond 1', breed: 'Nile tilapia', sex: 'mixed', count: 1200, status: 'Healthy · harvest in 6 weeks' }),
  ];

  const r = (x: Partial<FarmRecord> & Pick<FarmRecord, 'id' | 'type' | 'title' | 'date'>): FarmRecord => ({ farmId: gv, detail: '', cost: 0, ...x });
  const records: FarmRecord[] = [
    r({ id: 'rec-1', animalId: 'an-r014', type: 'health', title: 'Myxomatosis vaccine', detail: 'Given by Dr. Ewane · next due in 6 months', date: at(-19), cost: 2500 }),
    r({ id: 'rec-2', animalId: 'an-r014', type: 'health', title: 'Check-up: pregnancy confirmed', detail: 'Palpation, about day 18', date: at(-23) }),
    r({ id: 'rec-3', animalId: 'an-r014', type: 'health', title: 'Ear mites treated', detail: 'Ivermectin, 2 doses', date: at(-75), cost: 3000 }),
    r({ id: 'rec-4', animalId: 'an-r014', type: 'breeding', title: 'Mated with buck R-003', detail: 'Expected kindling in 5 days', date: at(-26) }),
    r({ id: 'rec-5', animalId: 'an-r014', type: 'breeding', title: 'Litter 3: 8 kits born', detail: '7 weaned · sold 5 at 10 weeks', date: at(-137) }),
    ...[3.4, 3.8, 4.0, 4.1, 4.4, 4.6].map((w, i) => r({ id: `rec-w${i}`, animalId: 'an-r014', type: 'weight', title: 'Weighed', weightKg: w, date: at(-150 + i * 30) })),
    r({ id: 'rec-6', type: 'feeding', title: 'Layer mash, 10 bags', detail: 'Supplier: AgroPlus Douala', date: at(-1), cost: 85000 }),
    r({ id: 'rec-7', type: 'health', title: 'Vet visit', detail: 'Dr. Ewane', date: at(-3), cost: 15000 }),
    r({ id: 'rec-8', type: 'feeding', title: 'Broiler finisher, 8 bags', detail: 'AgroPlus Douala', date: at(-12), cost: 68000 }),
  ];

  const s = (x: Partial<StockItem> & Pick<StockItem, 'id' | 'category' | 'name' | 'unit' | 'quantity' | 'capacity'>): StockItem => ({ farmId: gv, ...x });
  const stock: StockItem[] = [
    s({ id: 'st-pellets', category: 'supply', name: 'Rabbit pellets', unit: 'bags', quantity: 2, capacity: 16, dailyUse: 0.5 }),
    s({ id: 'st-mash', category: 'supply', name: 'Layer mash', unit: 'bags', quantity: 9, capacity: 20, dailyUse: 2 }),
    s({ id: 'st-finisher', category: 'supply', name: 'Broiler finisher', unit: 'bags', quantity: 14, capacity: 20, dailyUse: 1.5 }),
    s({ id: 'st-vaccine', category: 'supply', name: 'Myxomatosis vaccine', unit: 'doses', quantity: 12, capacity: 20, note: 'Litter B3 due today' }),
    s({ id: 'st-shavings', category: 'supply', name: 'Wood shavings (bedding)', unit: 'sacks', quantity: 6, capacity: 8, dailyUse: 0.33 }),
    s({ id: 'st-eggs', category: 'produce', name: 'Eggs, tray of 30', unit: 'trays', quantity: 40, capacity: 50, note: 'Collected daily' }),
    s({ id: 'st-broilers', category: 'produce', name: 'Broilers, live', unit: 'birds', quantity: 24, capacity: 48, note: 'Batch B-07 · 2.3 kg average' }),
    s({ id: 'st-rabbits', category: 'produce', name: 'Rabbits, live', unit: 'rabbits', quantity: 12, capacity: 40, note: '10 to 12 weeks old' }),
    s({ id: 'st-manure', category: 'produce', name: 'Rabbit manure', unit: 'sacks', quantity: 20, capacity: 30, note: 'Sold to vegetable growers' }),
  ];

  const l = (x: Partial<Listing> & Pick<Listing, 'id' | 'farmId' | 'farmName' | 'name' | 'category' | 'unit' | 'price' | 'quantity'>): Listing => ({
    currency: 'XAF', pickup: true, delivery: true, deliveryFee: 1000, description: '', active: true, createdAt: at(-5), ...x,
  });
  const listings: Listing[] = [
    l({ id: 'li-broiler', farmId: gv, farmName: 'Green Valley Farm', stockItemId: 'st-broilers', name: 'Live broiler', category: 'poultry', unit: 'bird', price: 3500, quantity: 24, distanceKm: 6, description: 'Cobb 500 broilers, about 2.3 kg live weight. Raised on finisher feed with clean water and daily checks.' }),
    l({ id: 'li-eggs', farmId: gv, farmName: 'Green Valley Farm', stockItemId: 'st-eggs', name: 'Eggs, tray of 30', category: 'eggs', unit: 'tray', price: 2600, quantity: 12, distanceKm: 6, description: 'Brown eggs from free-moving layers fed on maize-based mash. Collected every morning and kept cool.' }),
    l({ id: 'li-manure', farmId: gv, farmName: 'Green Valley Farm', stockItemId: 'st-manure', name: 'Rabbit manure', category: 'other', unit: 'sack', price: 1500, quantity: 20, distanceKm: 6, description: 'Dry rabbit manure, good for vegetable beds.' }),
    l({ id: 'li-rabbit', farmId: mb, farmName: 'Mbanga Rabbitry', name: 'Live rabbit', category: 'rabbit', unit: 'rabbit', price: 6000, quantity: 15, distanceKm: 14, description: 'New Zealand White and Californian rabbits, 10 to 12 weeks.' }),
    l({ id: 'li-plantain', farmId: nk, farmName: 'Nkongsamba Growers', name: 'Plantain bunch', category: 'produce', unit: 'bunch', price: 4500, quantity: 30, pickup: false, distanceKm: 22, description: 'Ripe and green plantain bunches, harvested to order.' }),
    l({ id: 'li-cassava', farmId: nk, farmName: 'Nkongsamba Growers', name: 'Cassava sack', category: 'produce', unit: 'sack', price: 6500, quantity: 10, pickup: false, distanceKm: 22, description: 'Fresh cassava roots, about 40 kg per sack.' }),
  ];

  const line = (li: Listing, qty: number) => ({ listingId: li.id, name: li.name, unit: li.unit, price: li.price, qty });
  const order = (x: Partial<Order> & Pick<Order, 'id' | 'code' | 'buyerId' | 'buyerName' | 'farmId' | 'farmName' | 'lines' | 'createdAt'>): Order => {
    const subtotal = x.lines.reduce((t, ln) => t + ln.price * ln.qty, 0);
    const deliveryFee = x.fulfilment === 'delivery' ? 1000 : 0;
    return {
      currency: 'XAF', subtotal, deliveryFee, serviceFee: 0, total: subtotal + deliveryFee, fulfilment: 'pickup',
      payMethod: 'momo', paymentStatus: 'paid', status: 'placed', ...x,
    };
  };
  const [broiler, eggs, , rabbit, plantain, cassava] = listings;
  const orders: Order[] = [
    order({ id: 'or-20431', code: 'IF-20431', buyerId: buyer, buyerName: 'Aïcha Mbah', farmId: gv, farmName: 'Green Valley Farm', lines: [line(eggs, 2), line(broiler, 1)], createdAt: at(0, 11, 58), status: 'placed', paymentStatus: 'pending' }),
    order({ id: 'or-20428', code: 'IF-20428', buyerId: 'user-hotel', buyerName: 'Hotel Rivière, Bonabéri', farmId: gv, farmName: 'Green Valley Farm', lines: [line(eggs, 20)], createdAt: at(0, 9, 12), fulfilment: 'delivery', payMethod: 'cash', paymentStatus: 'pay_on_collection', status: 'ready' }),
    order({ id: 'or-20417', code: 'IF-20417', buyerId: 'user-jules', buyerName: 'Jules Nkem', farmId: gv, farmName: 'Green Valley Farm', lines: [line(rabbit, 2)], createdAt: at(-1, 15), status: 'confirmed' }),
    order({ id: 'or-20399', code: 'IF-20399', buyerId: 'user-sandrine', buyerName: 'Sandrine Eko', farmId: gv, farmName: 'Green Valley Farm', lines: [line(broiler, 4)], createdAt: at(-12, 10), status: 'received', payMethod: 'cash', rating: 5, review: 'Fresh and well packed. Ready on time at the gate.' }),
    order({ id: 'or-20380', code: 'IF-20380', buyerId: 'user-hotel', buyerName: 'Hotel Rivière, Bonabéri', farmId: gv, farmName: 'Green Valley Farm', lines: [line(eggs, 25)], createdAt: at(-8, 8), status: 'received', rating: 5, review: 'Our weekly supplier now. Consistent size.' }),
    order({ id: 'or-20350', code: 'IF-20350', buyerId: 'user-market', buyerName: 'Market day sales', farmId: gv, farmName: 'Green Valley Farm', lines: [line(broiler, 10), line(eggs, 11)], createdAt: at(-14, 8), status: 'received', payMethod: 'cash' }),
    order({ id: 'or-20311', code: 'IF-20311', buyerId: buyer, buyerName: 'Aïcha Mbah', farmId: nk, farmName: 'Nkongsamba Growers', lines: [line(plantain, 2), line(cassava, 1)], createdAt: at(-16, 10), status: 'received', fulfilment: 'delivery' }),
    order({ id: 'or-20290', code: 'IF-20290', buyerId: buyer, buyerName: 'Aïcha Mbah', farmId: mb, farmName: 'Mbanga Rabbitry', lines: [line(rabbit, 1)], createdAt: at(-23, 10), status: 'received' }),
  ];

  const subscriptions: Subscription[] = [
    {
      id: gv, farmId: gv, plan: 'pro', cycle: 'month', currency: 'XAF', amount: 5000, status: 'active', autoRenew: true,
      renewsAt: at(21), payMethod: 'momo',
      history: [-10, -41, -71].map((d) => ({ date: at(d), label: 'Pro · monthly', amount: 5000 })),
    },
  ];

  const n = (x: Omit<Notice, 'userId' | 'read'> & { read?: boolean }): Notice => ({ userId: farmer, read: false, ...x });
  const notices: Notice[] = [
    n({ id: 'no-1', kind: 'order', title: 'New order from Aïcha Mbah: 2 egg trays and 1 broiler', meta: 'Mobile money · payment pending', link: '/app/farm/orders', createdAt: at(0, 11, 58) }),
    n({ id: 'no-2', kind: 'alert', title: 'Litter B3 is due for its myxomatosis vaccine', meta: '8 kits in pen 5', link: '/app/farm/animals/an-b3', createdAt: at(0, 7) }),
    n({ id: 'no-3', kind: 'alert', title: 'Rabbit pellets will run out in about 4 days', meta: '2 bags left', link: '/app/farm/stock', createdAt: at(0, 6, 30) }),
    n({ id: 'no-4', kind: 'money', title: 'Sandrine Eko rated your broilers 5 of 5', meta: 'Order IF-20399', link: '/app/farm/orders', createdAt: at(-12, 14), read: true }),
    { id: 'no-5', userId: buyer, kind: 'order', title: 'Green Valley Farm received your order', meta: 'Order IF-20431', link: '/app/market/orders', read: false, createdAt: at(0, 11, 58) },
  ];

  const tk = (id: string, title: string, meta: string, done = false): Task => ({ id, farmId: gv, title, meta, due: at(0), done });
  const tasks: Task[] = [
    tk('tk-1', 'Vaccinate litter B3', 'Myxomatosis · 8 kits · pen 5'),
    tk('tk-2', 'Collect eggs, Coop A', 'Morning round'),
    tk('tk-3', 'Feed broiler batch B-07', '1.5 bags of finisher', true),
    tk('tk-4', 'Prepare nest box for doe R-014', 'Due to kindle in 5 days'),
  ];

  return { profiles, farms, animals, records, stock, listings, orders, subscriptions, notices, tasks };
}
