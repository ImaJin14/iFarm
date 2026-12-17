// Tiny translation helper. The English text is the key, so screens stay easy
// to read; a language that has no entry for a string falls back to English.
import type { Lang } from './region';
import fr from './locales/fr';
import { es, ha, pt, sw } from './locales/others';

const DICTS: Partial<Record<Lang, Record<string, string>>> = { fr, es, pt, sw, ha };

export type Vars = Record<string, string | number>;

export function translate(lang: Lang, key: string, vars?: Vars): string {
  const text = DICTS[lang]?.[key] ?? key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}
