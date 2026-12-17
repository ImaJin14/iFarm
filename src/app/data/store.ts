// The storage layer. Two implementations share one small interface:
// - demoStore keeps everything in this browser (localStorage), so the app runs
//   with no backend and no keys at all;
// - supabaseStore uses the app_* tables from supabase/migrations/20261217000000_ifarm_app.sql
//   once VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { seedTables } from './seed';

export type Table =
  | 'profiles' | 'farms' | 'animals' | 'records' | 'stock'
  | 'listings' | 'orders' | 'subscriptions' | 'notices' | 'tasks'
  | 'payouts' | 'members' | 'support' | 'payments';

export type Filter = Record<string, string | number | boolean>;
type Row = { id: string } & Record<string, unknown>;

export interface Store {
  mode: 'demo' | 'supabase';
  currentUserId(): Promise<string | null>;
  sendCode(phone: string): Promise<void>;
  verifyCode(phone: string, code: string): Promise<string>;
  signOut(): Promise<void>;
  list<T>(table: Table, filter?: Filter): Promise<T[]>;
  upsert<T extends { id: string }>(table: Table, row: T): Promise<void>;
  update(table: Table, id: string, patch: Record<string, unknown>): Promise<void>;
  remove(table: Table, id: string): Promise<void>;
  /** Stores a (already resized) JPEG and returns a URL the app can show. */
  uploadPhoto(photo: Blob, folder: string): Promise<string>;
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/* ------------------------------------------------------------------ demo */

const DEMO_KEY = 'ifarm.demo.v1';
const DEMO_SESSION = 'ifarm.demo.session';
export const DEMO_CODE = '123456';

type Tables = Record<Table, Row[]>;

function readDemo(): Tables {
  const raw = localStorage.getItem(DEMO_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as Tables;
    } catch {
      /* fall through to a fresh seed */
    }
  }
  const fresh = seedTables() as unknown as Tables;
  localStorage.setItem(DEMO_KEY, JSON.stringify(fresh));
  return fresh;
}

function writeDemo(t: Tables) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(t));
}

function matches(row: Row, filter?: Filter) {
  if (!filter) return true;
  return Object.entries(filter).every(([k, v]) => row[k] === v);
}

const demoStore: Store = {
  mode: 'demo',
  async currentUserId() {
    return localStorage.getItem(DEMO_SESSION);
  },
  async sendCode() {
    /* No SMS in demo mode. The sign-in screen shows the demo code. */
  },
  async verifyCode(phone, code) {
    if (code !== DEMO_CODE) throw new Error('That code is not right. In demo mode the code is 123456.');
    const t = readDemo();
    const existing = t.profiles.find((p) => p.phone === phone);
    const id = (existing?.id as string | undefined) ?? `user-${phone.replace(/\D/g, '')}`;
    localStorage.setItem(DEMO_SESSION, id);
    return id;
  },
  async signOut() {
    localStorage.removeItem(DEMO_SESSION);
  },
  async list<T>(table: Table, filter?: Filter) {
    return (readDemo()[table] ?? []).filter((r) => matches(r, filter)) as unknown as T[];
  },
  async upsert(table, row) {
    const t = readDemo();
    t[table] = t[table] ?? [];
    const i = t[table].findIndex((r) => r.id === row.id);
    if (i >= 0) t[table][i] = row as unknown as Row;
    else t[table].push(row as unknown as Row);
    writeDemo(t);
  },
  async update(table, id, patch) {
    const t = readDemo();
    t[table] = (t[table] ?? []).map((r) => (r.id === id ? { ...r, ...patch } : r));
    writeDemo(t);
  },
  async remove(table, id) {
    const t = readDemo();
    t[table] = (t[table] ?? []).filter((r) => r.id !== id);
    writeDemo(t);
  },
  async uploadPhoto(photo) {
    // Demo mode keeps the small JPEG inline as a data URL.
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error ?? new Error('Could not read the photo.'));
      reader.readAsDataURL(photo);
    });
  },
};

export function resetDemo() {
  localStorage.removeItem(DEMO_KEY);
  localStorage.removeItem(DEMO_SESSION);
}

/* -------------------------------------------------------------- supabase */

const snake = (k: string) => k.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

function mapKeys(obj: Record<string, unknown>, fn: (k: string) => string) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [fn(k), v === undefined ? null : v]));
}

function fromDb(obj: Record<string, unknown>) {
  // Postgres returns null for empty columns; the app uses undefined.
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== null).map(([k, v]) => [camel(k), v]),
  );
}

const tableName = (t: Table) => `app_${t}`;

/** Public Storage bucket created by the 20261217120000 migration. */
export const PHOTO_BUCKET = 'app-photos';

const supabaseStore: Store = {
  mode: 'supabase',
  async currentUserId() {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  },
  async sendCode(phone) {
    const { error } = await supabase.auth.signInWithOtp({ phone });
    if (error) throw error;
  },
  async verifyCode(phone, code) {
    const { data, error } = await supabase.auth.verifyOtp({ phone, token: code, type: 'sms' });
    if (error) throw error;
    if (!data.user) throw new Error('Sign-in did not return a user.');
    return data.user.id;
  },
  async signOut() {
    await supabase.auth.signOut();
  },
  async list<T>(table: Table, filter?: Filter) {
    let q = supabase.from(tableName(table)).select('*');
    for (const [k, v] of Object.entries(filter ?? {})) q = q.eq(snake(k), v);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map((r) => fromDb(r as Record<string, unknown>)) as T[];
  },
  async upsert(table, row) {
    const { error } = await supabase.from(tableName(table)).upsert(mapKeys(row as unknown as Record<string, unknown>, snake));
    if (error) throw error;
  },
  async update(table, id, patch) {
    const { error } = await supabase.from(tableName(table)).update(mapKeys(patch, snake)).eq('id', id);
    if (error) throw error;
  },
  async remove(table, id) {
    const { error } = await supabase.from(tableName(table)).delete().eq('id', id);
    if (error) throw error;
  },
  async uploadPhoto(photo, folder) {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) throw new Error('Not signed in');
    const path = `${uid}/${folder}/${newId()}.jpg`;
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, photo, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  },
};

export const store: Store = isSupabaseConfigured ? supabaseStore : demoStore;
