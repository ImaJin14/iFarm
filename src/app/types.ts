import type { CurrencyCode, DateFormat, DistanceUnit, Lang, PayMethodId, WeightUnit } from './region';
import type { Cycle, PlanId } from './plans';

export type Role = 'farmer' | 'buyer';

export interface Settings {
  country: string; // ISO code
  language: Lang;
  currency: CurrencyCode;
  weight: WeightUnit;
  distance: DistanceUnit;
  dateFormat: DateFormat;
  timeZone: string;
}

export interface Profile {
  id: string;
  phone: string;
  name: string;
  role: Role;
  location: string;
  settings: Settings;
}

export type AnimalKind = 'poultry' | 'rabbit' | 'goat_sheep' | 'cattle' | 'pig' | 'fish' | 'bee' | 'guinea' | 'other';
export type HealthState = 'healthy' | 'watch' | 'vet';
export type Sex = 'female' | 'male' | 'mixed';

export interface Farm {
  id: string;
  ownerId: string;
  name: string;
  location: string;
  plan: PlanId;
  ratingAvg: number;
  ratingCount: number;
  verified: boolean;
  pickupNote: string;
  photo?: string;
  ownerName?: string;
  country?: string;
  region?: string;
  city?: string;
  postcode?: string;
  directions?: string;
  size?: number;
  sizeUnit?: 'ha' | 'acre' | 'm2';
  about?: string;
  pickup?: PickupSettings;
}

export interface PickupSettings {
  pickup: boolean;
  from: string; // "16:00"
  until: string;
  days: 'every' | 'weekdays' | 'market';
  delivery: boolean;
  buyerPaysFee: boolean;
  fee: number;
  rangeKm: number;
  area: 'city' | 'nearby' | 'region' | 'agree';
}

export interface Payout {
  /** Same as farmId: one payout account per farm. Owner-only. */
  id: string;
  farmId: string;
  method: 'momo' | 'bank' | 'paypal';
  provider: string;
  account: string;
  holder: string;
  schedule: 'order' | 'day' | 'week';
  updatedAt: string;
}

export type MemberAccess = 'record' | 'sell' | 'full';

export interface Member {
  id: string;
  farmId: string;
  farmName: string;
  phone: string;
  name: string;
  access: MemberAccess;
  status: 'invited' | 'active';
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  userId: string;
  channel: 'whatsapp' | 'call' | 'sms';
  phone: string;
  message: string;
  createdAt: string;
}

export interface PaymentTx {
  id: string;
  userId: string;
  kind: 'order' | 'plan';
  /** Order ids, or the farm id for a plan payment. */
  refIds: string[];
  amount: number;
  currency: CurrencyCode;
  method: PayMethodId;
  /** 'test' until a real provider is connected. */
  provider: string;
  status: 'pending' | 'paid' | 'failed';
  /** For a plan payment: what to switch on when it is paid. */
  planChoice?: { plan: PlanId; cycle: Cycle; autoRenew: boolean };
  createdAt: string;
}

export interface AnimalGroup {
  id: string;
  farmId: string;
  kind: AnimalKind;
  isBatch: boolean;
  tag: string;
  name: string;
  breed: string;
  sex: Sex;
  count: number;
  birthDate?: string;
  weightKg?: number;
  pen?: string;
  notes?: string;
  health: HealthState;
  status: string;
  photo?: string;
  createdAt: string;
}

export type RecordType = 'feeding' | 'health' | 'breeding' | 'harvest' | 'weight' | 'purchase';

export interface FarmRecord {
  id: string;
  farmId: string;
  animalId?: string;
  type: RecordType;
  date: string;
  title: string;
  detail: string;
  cost: number;
  weightKg?: number;
}

export interface StockItem {
  id: string;
  farmId: string;
  category: 'supply' | 'produce';
  name: string;
  unit: string;
  quantity: number;
  /** Units used per day, for supplies. Drives the "days left" warning. */
  dailyUse?: number;
  /** Full-store quantity, used to draw the level bar. */
  capacity: number;
  note?: string;
}

export type MarketCategory = 'poultry' | 'eggs' | 'rabbit' | 'livestock' | 'fish' | 'produce' | 'other';

export interface Listing {
  id: string;
  farmId: string;
  farmName: string;
  stockItemId?: string;
  name: string;
  category: MarketCategory;
  unit: string;
  price: number;
  currency: CurrencyCode;
  quantity: number;
  pickup: boolean;
  delivery: boolean;
  deliveryFee: number;
  description: string;
  active: boolean;
  distanceKm?: number;
  photo?: string;
  createdAt: string;
}

export interface OrderLine {
  listingId: string;
  name: string;
  unit: string;
  price: number;
  qty: number;
}

export type OrderStatus = 'placed' | 'confirmed' | 'ready' | 'received' | 'declined';
export type PaymentStatus = 'paid' | 'pay_on_collection' | 'pending';

export interface Order {
  id: string;
  code: string;
  buyerId: string;
  buyerName: string;
  farmId: string;
  farmName: string;
  lines: OrderLine[];
  currency: CurrencyCode;
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  total: number;
  fulfilment: 'pickup' | 'delivery';
  payMethod: PayMethodId;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt: string;
  rating?: number;
  review?: string;
  tags?: string[];
}

export interface Payment {
  date: string;
  label: string;
  amount: number;
}

export interface Subscription {
  /** Same as farmId: one subscription per farm. */
  id: string;
  farmId: string;
  plan: PlanId;
  cycle: Cycle;
  currency: CurrencyCode;
  amount: number;
  status: 'active' | 'cancelling';
  autoRenew: boolean;
  renewsAt: string;
  payMethod: PayMethodId;
  history: Payment[];
}

export type NoticeKind = 'order' | 'task' | 'alert' | 'money' | 'plan';

export interface Notice {
  id: string;
  userId: string;
  kind: NoticeKind;
  title: string;
  meta: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export interface Task {
  id: string;
  farmId: string;
  title: string;
  meta: string;
  due: string;
  done: boolean;
}

/** Everything the signed-in user can see. */
export interface Db {
  profile: Profile | null;
  farm: Farm | null;
  animals: AnimalGroup[];
  records: FarmRecord[];
  stock: StockItem[];
  listings: Listing[]; // whole market (active listings from every farm) plus my own
  orders: Order[]; // orders I placed as a buyer and orders to my farm
  subscription: Subscription | null;
  notices: Notice[];
  tasks: Task[];
  members: Member[];
  payout: Payout | null;
  payments: PaymentTx[];
  /** How the signed-in user reaches db.farm: as its owner or as a team member. */
  access: 'owner' | MemberAccess | null;
}

export interface CartLine {
  listingId: string;
  qty: number;
}
