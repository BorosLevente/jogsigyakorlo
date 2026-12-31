import type { Kerdes } from '../tartalom/sema';
import type { Haladas } from './haladas';
import { esedekesE, napKezdete } from './leitner';

export const NAPI_DB = 20;
/** Ennyi válasz alatt egy témáról még nem mondunk véleményt. */
const MIN_VALASZ = 3;

/** Témánként a hibás válaszok aránya. Kevés válasznál a középérték felé húz, hogy egyetlen hiba ne döntsön. */
export function temaHibak(kerdesek: Kerdes[], h: Haladas): Map<string, { arany: number; valasz: number }> {
  const ki = new Map<string, { rossz: number; valasz: number }>();
  for (const k of kerdesek) {
    const t = ki.get(k.tema) ?? { rossz: 0, valasz: 0 };
    const kartya = h.kerdesek[k.id];
    if (kartya) {
      t.rossz += kartya.rossz;
      t.valasz += kartya.jo + kartya.rossz;
    }
    ki.set(k.tema, t);
  }
  return new Map([...ki].map(([tema, t]) => [tema, { arany: (t.rossz + 1) / (t.valasz + 4), valasz: t.valasz }]));
}

/** A leggyengébb témák, a legrosszabb elöl. Csak olyan, ahol tényleg volt hiba. */
export function gyengeTemak(kerdesek: Kerdes[], h: Haladas, db = 3): string[] {
  const hibas = new Set(kerdesek.filter((k) => (h.kerdesek[k.id]?.rossz ?? 0) > 0).map((k) => k.tema));
  return [...temaHibak(kerdesek, h)]
    .filter(([tema, t]) => t.valasz >= MIN_VALASZ && hibas.has(tema))
    .sort((a, b) => b[1].arany - a[1].arany)
    .slice(0, db)
    .map(([tema]) => tema);
}

/**
 * A napi gyakorlás kérdései: elöl, amit legutóbb elrontottál vagy sokszor eltévesztesz,
 * a maradék hely a gyenge témák még nem látott kérdéseié. Amit ma már jól megválaszoltál, kimarad.
 */
export function gyengePontok(kerdesek: Kerdes[], h: Haladas, most: number, db = NAPI_DB, veletlen: () => number = Math.random): Kerdes[] {
  const temak = temaHibak(kerdesek, h);
  const ma = napKezdete(most);
  return kerdesek
    .filter((k) => {
      const x = h.kerdesek[k.id];
      return !(x?.utolsoJo && x.utolso >= ma);
    })
    .map((k) => {
      const x = h.kerdesek[k.id];
      let suly = 2 * temak.get(k.tema)!.arany + 0.3 * veletlen();
      if (!x) suly += 0.8;
      else {
        suly += (2 * x.rossz) / (x.jo + x.rossz);
        if (!x.utolsoJo) suly += 2;
        if (x.doboz > 0) suly += 0.5;
        if (esedekesE(x, most)) suly += 0.5;
      }
      return { k, suly };
    })
    .sort((a, b) => b.suly - a.suly)
    .slice(0, db)
    .map((x) => x.k);
}

/** Hány különböző kérdést válaszoltál meg ma. */
export const maiValaszok = (h: Haladas, most: number) => Object.values(h.kerdesek).filter((k) => k.utolso >= napKezdete(most)).length;
