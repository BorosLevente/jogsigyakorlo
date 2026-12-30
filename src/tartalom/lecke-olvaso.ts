import { parse } from 'yaml';

/** Szétválasztja a Markdown fájl YAML fejlécét és törzsét. */
export function leckeSzetbont(nyers: string): { fej: unknown; torzs: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(nyers);
  if (!m) throw new Error('hiányzik a --- közötti fejléc');
  return { fej: parse(m[1]), torzs: m[2].trim() };
}

export const KOTELEZO_SZAKASZOK = ['## Magyarázat', '## Példa', '## Tipikus hibák'];
