import type { AnimalKind, HealthState, MarketCategory, RecordType } from './types';

export const KIND_LABEL: Record<AnimalKind, string> = {
  poultry: 'Poultry', rabbit: 'Rabbits', goat_sheep: 'Goats & sheep', cattle: 'Cattle', pig: 'Pigs', fish: 'Fish', bee: 'Bees', guinea: 'Guinea pigs', other: 'Other',
};

export const KIND_ORDER: AnimalKind[] = ['poultry', 'rabbit', 'goat_sheep', 'cattle', 'pig', 'fish', 'bee', 'guinea', 'other'];

export const HEALTH_LABEL: Record<HealthState, string> = { healthy: 'Healthy', watch: 'Watch', vet: 'Needs vet' };

export const HEALTH_STYLE: Record<HealthState, { tint: string; ink: string; text: string }> = {
  healthy: { tint: 'bg-forest-soft', ink: 'text-forest', text: 'text-leaf' },
  watch: { tint: 'bg-harvest-soft', ink: 'text-harvest-ink', text: 'text-harvest-deep' },
  vet: { tint: 'bg-alarm-soft', ink: 'text-alarm-ink', text: 'text-alarm' },
};

export const RECORD_LABEL: Record<RecordType, string> = { feeding: 'Feeding', health: 'Health', breeding: 'Breeding', harvest: 'Harvest', weight: 'Weight', purchase: 'Purchase' };

export const CATEGORY_LABEL: Record<MarketCategory, string> = {
  poultry: 'Poultry', eggs: 'Eggs', rabbit: 'Rabbit', livestock: 'Livestock', fish: 'Fish', produce: 'Produce', other: 'Other',
};

export const CATEGORY_TINT: Record<MarketCategory, string> = {
  poultry: '#F3E7D3', eggs: '#F6EEDC', rabbit: '#EDE6DA', livestock: '#EAE3D6', fish: '#E1ECF2', produce: '#E3EDDA', other: '#ECE8DE',
};

/** Whole months between a birth date and now. */
export function ageInMonths(iso?: string): number | null {
  if (!iso) return null;
  const b = new Date(iso);
  const n = new Date();
  return (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth());
}

export function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(days: number, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}
