/**
 * Az elsősegély-tartalom egy jogvédett könyv alapján készült, ezért nem része a nyilvános oldalnak:
 * a privát repó elsosegely.json fájljából jön, és csak ezen az eszközön tároljuk.
 */
export const ELSOSEGELY_FAJL = 'elsosegely.json';

export type Sorozat = 'A' | 'B' | 'könyv';
interface Kozos { id: string; cim: string; oldal: string; /** Miben tér el a könyv a mostani irányelvtől. */ elteres?: string }
export interface SegelyGyakorlat extends Kozos { mikor: string; lepesek: { cim: string; teendo: string }[]; hibak: string[] }
export interface SegelyTetel extends Kozos { sorozat: Sorozat; csoport: string; jelzes?: string; helyzet?: string; pontok: string[] }
export interface ElsosegelyTartalom {
  forras: { cim: string; szerzo: string; megjegyzes: string };
  gyakorlatok: SegelyGyakorlat[];
  tetelek: SegelyTetel[];
}

/** Kézzel is szerkeszthető fájl, ezért a hibaüzenet megmondja, hol a baj. Hibásnál semmit nem fogad el. */
export function elsosegelyOlvas(x: unknown): ElsosegelyTartalom {
  const obj = (y: unknown, hol: string): Record<string, unknown> => {
    if (typeof y !== 'object' || y === null || Array.isArray(y)) throw new Error(`${hol}: objektumot várunk`);
    return y as Record<string, unknown>;
  };
  const szoveg = (y: unknown, hol: string): string => {
    if (typeof y !== 'string' || !y.trim()) throw new Error(`${hol}: kitöltött szöveget várunk`);
    return y;
  };
  const lista = <T>(y: unknown, hol: string, f: (z: unknown, hol: string) => T): T[] => {
    if (!Array.isArray(y)) throw new Error(`${hol}: listát várunk`);
    return y.map((z, i) => f(z, `${hol}/${i + 1}`));
  };
  const nemUres = <T>(l: T[], hol: string): T[] => {
    if (!l.length) throw new Error(`${hol}: nem lehet üres`);
    return l;
  };
  const lehet = (y: unknown, hol: string) => (y === undefined ? undefined : szoveg(y, hol));
  const idk = new Set<string>();
  const kozos = (o: Record<string, unknown>, hol: string): Kozos => {
    const id = szoveg(o.id, `${hol}/id`);
    if (!/^elsosegely-[a-z0-9-]+$/.test(id) || idk.has(id)) throw new Error(`${id}: hibás vagy ismétlődő azonosító`);
    idk.add(id);
    return { id, cim: szoveg(o.cim, `${id}/cim`), oldal: szoveg(o.oldal, `${id}/oldal`), elteres: lehet(o.elteres, `${id}/elteres`) };
  };

  const f = obj(x, 'fájl');
  if (f.tipus !== 'jogsigyakorlo-elsosegely' || f.verzio !== 1) throw new Error('fájl: ismeretlen típus vagy verzió');
  const forras = obj(f.forras, 'forras');
  return {
    forras: { cim: szoveg(forras.cim, 'forras/cim'), szerzo: szoveg(forras.szerzo, 'forras/szerzo'), megjegyzes: szoveg(forras.megjegyzes, 'forras/megjegyzes') },
    gyakorlatok: lista(f.gyakorlatok, 'gyakorlatok', (y, hol) => {
      const o = obj(y, hol);
      const k = kozos(o, hol);
      return {
        ...k,
        mikor: szoveg(o.mikor, `${k.id}/mikor`),
        lepesek: nemUres(lista(o.lepesek, `${k.id}/lepesek`, (z, h) => {
          const l = obj(z, h);
          return { cim: szoveg(l.cim, `${h}/cim`), teendo: szoveg(l.teendo, `${h}/teendo`) };
        }), `${k.id}/lepesek`),
        hibak: lista(o.hibak, `${k.id}/hibak`, szoveg),
      };
    }),
    tetelek: lista(f.tetelek, 'tetelek', (y, hol) => {
      const o = obj(y, hol);
      const k = kozos(o, hol);
      if (o.sorozat !== 'A' && o.sorozat !== 'B' && o.sorozat !== 'könyv') throw new Error(`${k.id}/sorozat: A, B vagy könyv lehet`);
      return {
        ...k,
        sorozat: o.sorozat,
        csoport: szoveg(o.csoport, `${k.id}/csoport`),
        jelzes: lehet(o.jelzes, `${k.id}/jelzes`),
        helyzet: lehet(o.helyzet, `${k.id}/helyzet`),
        pontok: nemUres(lista(o.pontok, `${k.id}/pontok`, szoveg), `${k.id}/pontok`),
      };
    }),
  };
}
