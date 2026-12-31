import type { Kerdes, VizsgaKonfig } from '../tartalom/sema';
import { kever } from './kever';

export interface FolyoVizsga {
  id: string;
  kezdet: number;
  /** Abszolút határidő (ms): az óra ezért frissítés vagy bezárás alatt is jár. */
  hatarido: number;
  konfig: VizsgaKonfig;
  /** A kérdések teljes másolata, hogy egy tartalomfrissítés ne rontsa el a megkezdett vizsgát. */
  kerdesek: Kerdes[];
  /** Kérdésenként a válaszok megjelenítési sorrendje (eredeti sorszámok). */
  sorrendek: number[][];
  /** Kérdésenként a megjelölt válasz eredeti sorszáma. */
  valaszok: (number | null)[];
  aktualis: number;
}

export interface TemaEredmeny { tema: string; helyes: number; osszes: number; pont: number; maxPont: number }

export interface VizsgaEredmeny {
  id: string;
  kezdet: number;
  vege: number;
  pont: number;
  maxPont: number;
  sikeres: boolean;
  temak: TemaEredmeny[];
  /** Kérdésenként: azonosító és a megjelölt válasz eredeti sorszáma. A régebbi vizsgáknál hiányzik. */
  valaszok?: [string, number | null][];
}

/** Témák között egyenletesen, azon belül véletlenszerűen választ db kérdést. */
function valogat(kerdesek: Kerdes[], db: number, veletlen: () => number): Kerdes[] {
  const temankent = new Map<string, Kerdes[]>();
  for (const k of kever(kerdesek, veletlen)) temankent.set(k.tema, [...(temankent.get(k.tema) ?? []), k]);
  const ki: Kerdes[] = [];
  while (ki.length < db) {
    const sorok = kever([...temankent.values()].filter((s) => s.length), veletlen);
    if (!sorok.length) throw new Error('Nincs elég ellenőrzött kérdés a próbavizsgához.');
    for (const s of sorok) if (ki.length < db) ki.push(s.pop()!);
  }
  return ki;
}

export function vizsgaInditas(osszes: Kerdes[], konfig: VizsgaKonfig, most: number, veletlen: () => number = Math.random): FolyoVizsga {
  const jok = osszes.filter((k) => k.statusz === 'ellenőrzött');
  const kerdesek = kever(
    [
      ...valogat(jok.filter((k) => k.pont === 1), konfig.egyPontosDb, veletlen),
      ...valogat(jok.filter((k) => k.pont === 3), konfig.haromPontosDb, veletlen),
    ],
    veletlen,
  );
  return {
    id: `${most}-${Math.floor(veletlen() * 1e9).toString(36)}`,
    kezdet: most,
    hatarido: most + konfig.percek * 60_000,
    konfig,
    kerdesek,
    sorrendek: kerdesek.map(() => kever([0, 1, 2], veletlen)),
    valaszok: kerdesek.map(() => null),
    aktualis: 0,
  };
}

export const hatralevoMs = (v: Pick<FolyoVizsga, 'hatarido'>, most: number) => Math.max(0, v.hatarido - most);
export const lejart = (v: Pick<FolyoVizsga, 'hatarido'>, most: number) => most >= v.hatarido;

export function idoSzoveg(ms: number): string {
  const mp = Math.ceil(ms / 1000);
  return `${String(Math.floor(mp / 60)).padStart(2, '0')}:${String(mp % 60).padStart(2, '0')}`;
}

/** A határidő után érkező választ nem fogadja el. */
export function valaszol(v: FolyoVizsga, index: number, valasz: number, most: number): FolyoVizsga {
  if (lejart(v, most)) return v;
  return { ...v, valaszok: v.valaszok.map((x, i) => (i === index ? valasz : x)) };
}

export function ertekel(v: FolyoVizsga, most: number): VizsgaEredmeny {
  const temak = new Map<string, TemaEredmeny>();
  let pont = 0;
  v.kerdesek.forEach((k, i) => {
    const t = temak.get(k.tema) ?? { tema: k.tema, helyes: 0, osszes: 0, pont: 0, maxPont: 0 };
    const jo = v.valaszok[i] === k.helyes;
    t.osszes++;
    t.maxPont += k.pont;
    if (jo) {
      t.helyes++;
      t.pont += k.pont;
      pont += k.pont;
    }
    temak.set(k.tema, t);
  });
  return {
    id: v.id,
    kezdet: v.kezdet,
    vege: Math.min(most, v.hatarido),
    pont,
    maxPont: v.konfig.maxPont,
    sikeres: pont >= v.konfig.sikeresPont,
    temak: [...temak.values()],
    valaszok: v.kerdesek.map((k, i) => [k.id, v.valaszok[i]]),
  };
}
