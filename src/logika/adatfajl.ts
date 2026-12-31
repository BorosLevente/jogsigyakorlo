import { fesul, uresHaladas, type Haladas } from './haladas';
import type { Kartya } from './leitner';
import type { TemaEredmeny, VizsgaEredmeny } from './vizsga';

type Obj = Record<string, unknown>;
const obj = (x: unknown): Obj => {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) throw new Error('objektumot várunk');
  return x as Obj;
};
const szam = (x: unknown): number => {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < 0) throw new Error('számot várunk');
  return x;
};
const igaz = (x: unknown): boolean => {
  if (typeof x !== 'boolean') throw new Error('igaz/hamis értéket várunk');
  return x;
};
const szoveg = (x: unknown): string => {
  if (typeof x !== 'string') throw new Error('szöveget várunk');
  return x;
};
const lista = (x: unknown): unknown[] => {
  if (!Array.isArray(x)) throw new Error('listát várunk');
  return x;
};
const rekord = <T>(x: unknown, f: (y: Obj) => T): Record<string, T> =>
  Object.fromEntries(Object.entries(obj(x)).filter(([k]) => k !== '__proto__').map(([k, v]) => [k, f(obj(v))]));

const kartya = (x: Obj): Kartya => {
  const doboz = szam(x.doboz);
  if (![0, 1, 2, 3, 4, 5].includes(doboz)) throw new Error('ismeretlen doboz');
  return { doboz, esedekes: szam(x.esedekes), utolso: szam(x.utolso), utolsoJo: igaz(x.utolsoJo), jo: szam(x.jo), rossz: szam(x.rossz) };
};
const temaEredmeny = (x: Obj): TemaEredmeny => ({
  tema: szoveg(x.tema), helyes: szam(x.helyes), osszes: szam(x.osszes), pont: szam(x.pont), maxPont: szam(x.maxPont),
});
const vizsgaValasz = (x: unknown): [string, number | null] => {
  const [id, v] = lista(x);
  if (v !== null && v !== 0 && v !== 1 && v !== 2) throw new Error('ismeretlen válasz');
  return [szoveg(id), v];
};
const vizsga = (x: Obj): VizsgaEredmeny => ({
  id: szoveg(x.id), kezdet: szam(x.kezdet), vege: szam(x.vege), pont: szam(x.pont), maxPont: szam(x.maxPont), sikeres: igaz(x.sikeres),
  temak: lista(x.temak).map((t) => temaEredmeny(obj(t))),
  ...(x.valaszok !== undefined && { valaszok: lista(x.valaszok).map(vizsgaValasz) }),
});

/** Kívülről jött (letöltött vagy importált) haladás teljes ellenőrzése. Hibásnál kivételt dob, félig sosem fogad el semmit. */
export function haladasOlvas(x: unknown): Haladas {
  const h = obj(x);
  if (h.verzio !== 1) throw new Error('ismeretlen verzió');
  return {
    verzio: 1,
    kerdesek: rekord(h.kerdesek, kartya),
    tablak: rekord(h.tablak, kartya),
    leckek: rekord(h.leckek, (l) => ({ kesz: igaz(l.kesz), ido: szam(l.ido) })),
    vizsgak: lista(h.vizsgak).map((v) => vizsga(obj(v))),
  };
}

export interface AdatFajl { tipus: 'jogsigyakorlo-haladas'; haladas: Haladas }
export const adatFajl = (haladas: Haladas): AdatFajl => ({ tipus: 'jogsigyakorlo-haladas', haladas });
export function adatFajlOlvas(nyers: string): Haladas {
  const x = obj(JSON.parse(nyers));
  if (x.tipus !== 'jogsigyakorlo-haladas') throw new Error('nem haladásfájl');
  return haladasOlvas(x.haladas);
}

function rendezett(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(rendezett);
  if (typeof x !== 'object' || x === null) return x;
  return Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, rendezett(v)]);
}
/** Ugyanaz a haladás a mezők sorrendjétől függetlenül ugyanazt a szöveget adja. */
export const kanonikus = (h: Haladas): string => JSON.stringify(rendezett(fesul(uresHaladas(), h)));

/** Rövid lenyomat annak eldöntésére, hogy van-e feltöltetlen változás (nem biztonsági célú). */
export function lenyomat(h: Haladas): string {
  const s = kanonikus(h);
  let a = 0x811c9dc5;
  let b = 0x1505;
  for (let i = 0; i < s.length; i++) {
    a = Math.imul(a ^ s.charCodeAt(i), 0x01000193);
    b = (Math.imul(b, 33) + s.charCodeAt(i)) | 0;
  }
  return `${s.length}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`;
}
