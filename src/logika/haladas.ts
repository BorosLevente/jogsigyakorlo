import { valaszUtan, type Kartya } from './leitner';
import type { VizsgaEredmeny } from './vizsga';

export interface Haladas {
  verzio: 1;
  kerdesek: Record<string, Kartya>;
  tablak: Record<string, Kartya>;
  leckek: Record<string, { kesz: boolean; ido: number }>;
  vizsgak: VizsgaEredmeny[];
}

export const uresHaladas = (): Haladas => ({ verzio: 1, kerdesek: {}, tablak: {}, leckek: {}, vizsgak: [] });

export const kerdesValasz = (h: Haladas, id: string, helyes: boolean, most: number): Haladas => ({
  ...h,
  kerdesek: { ...h.kerdesek, [id]: valaszUtan(h.kerdesek[id], helyes, most, 'hiba') },
});

export const tablaValasz = (h: Haladas, id: string, tudta: boolean, most: number): Haladas => ({
  ...h,
  tablak: { ...h.tablak, [id]: valaszUtan(h.tablak[id], tudta, most, 'mind') },
});

export const leckeJeloles = (h: Haladas, id: string, kesz: boolean, most: number): Haladas => ({
  ...h,
  leckek: { ...h.leckek, [id]: { kesz, ido: most } },
});

/** Ugyanazt a vizsgát kétszer (pl. két lapról) nem rögzíti. */
export function vizsgaRogzites(h: Haladas, e: VizsgaEredmeny, valaszok: { id: string; helyes: boolean }[], most: number): Haladas {
  if (h.vizsgak.some((v) => v.id === e.id)) return h;
  let uj: Haladas = { ...h, vizsgak: [...h.vizsgak, e] };
  for (const v of valaszok) uj = kerdesValasz(uj, v.id, v.helyes, most);
  return uj;
}

function rekordFesules<T>(a: Record<string, T>, b: Record<string, T>, valaszt: (x: T, y: T) => T): Record<string, T> {
  const ki = { ...a };
  for (const [k, v] of Object.entries(b)) ki[k] = Object.hasOwn(ki, k) ? valaszt(ki[k], v) : v;
  return ki;
}

// Döntetlennél is egyértelmű sorrend kell, különben az eszközök eltérő eredményre jutnának.
const kesobbi = <T>(ido: (x: T) => number) => (x: T, y: T): T =>
  ido(x) !== ido(y) ? (ido(x) > ido(y) ? x : y) : JSON.stringify(x) <= JSON.stringify(y) ? x : y;

/** Két eszköz haladását fésüli össze: elemenként a frissebb nyer, a vizsgák uniója marad. */
export function fesul(a: Haladas, b: Haladas): Haladas {
  const kartya = kesobbi<Kartya>((k) => k.utolso);
  // Egy régebbi verziót futtató eszköz a válaszok nélkül írja vissza a vizsgát: a teljesebb példány marad meg.
  const vizsgak = new Map<string, VizsgaEredmeny>();
  for (const v of [...a.vizsgak, ...b.vizsgak]) if (!vizsgak.get(v.id)?.valaszok) vizsgak.set(v.id, v);
  return {
    verzio: 1,
    kerdesek: rekordFesules(a.kerdesek, b.kerdesek, kartya),
    tablak: rekordFesules(a.tablak, b.tablak, kartya),
    leckek: rekordFesules(a.leckek, b.leckek, kesobbi((l) => l.ido)),
    vizsgak: [...vizsgak.values()].sort((x, y) => x.kezdet - y.kezdet || (x.id < y.id ? -1 : 1)),
  };
}
