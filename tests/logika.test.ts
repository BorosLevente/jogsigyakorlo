import { describe, expect, it } from 'vitest';
import { napKezdete, valaszUtan, esedekesE, DOBOZ_NAPOK, type Kartya } from '../src/logika/leitner';
import { ertekel, hatralevoMs, idoSzoveg, lejart, valaszol, vizsgaInditas, type FolyoVizsga } from '../src/logika/vizsga';
import { fesul, kerdesValasz, leckeJeloles, tablaValasz, uresHaladas, vizsgaRogzites, type Haladas } from '../src/logika/haladas';
import type { Kerdes, VizsgaKonfig } from '../src/tartalom/sema';
import konfig from '../content/vizsga.json';

const K = konfig as VizsgaKonfig;
const T0 = new Date(2027, 0, 10, 15, 0).getTime();
const NAP = 86_400_000;

const kerdes = (i: number, pont: 1 | 3, statusz: Kerdes['statusz'] = 'ellenőrzött'): Kerdes => ({
  id: `k-${pont}-${i}`, tema: ['a', 'b', 'c'][i % 3], szoveg: '?', pont, statusz, helyes: 1, jogszabalyhely: 'x', ellenorizve: '2026-12-30',
  valaszok: [0, 1, 2].map((v) => ({ szoveg: `${v}`, magyarazat: 'm' })),
});
const keszlet = [...Array.from({ length: 60 }, (_, i) => kerdes(i, 1)), ...Array.from({ length: 20 }, (_, i) => kerdes(i, 3))];

/** Vizsga, amelyben pontosan ennyi egy- és hárompontos válasz rossz. */
function vizsgaHibakkal(rosszEgy: number, rosszHarom: number): FolyoVizsga {
  const v = vizsgaInditas(keszlet, K, T0);
  const hatra: Record<number, number> = { 1: rosszEgy, 3: rosszHarom };
  return { ...v, valaszok: v.kerdesek.map((k) => (hatra[k.pont]-- > 0 ? 0 : 1)) };
}

describe('próbavizsga összeállítása', () => {
  it('45 egypontos és 10 hárompontos, ismétlődés nélkül', () => {
    const v = vizsgaInditas(keszlet, K, T0);
    expect(v.kerdesek).toHaveLength(55);
    expect(v.kerdesek.filter((k) => k.pont === 3)).toHaveLength(10);
    expect(new Set(v.kerdesek.map((k) => k.id)).size).toBe(55);
  });
  it('ellenőrizendő kérdést nem használ, inkább hibát jelez', () => {
    const csakEgyJo = [...keszlet.filter((k) => k.pont === 1), ...Array.from({ length: 20 }, (_, i) => kerdes(i, 3, 'ellenőrizendő'))];
    expect(() => vizsgaInditas(csakEgyJo, K, T0)).toThrow(/ellenőrzött/);
  });
});

describe('pontozás', () => {
  it('hibátlan vizsga 75 pont', () => expect(ertekel(vizsgaHibakkal(0, 0), T0)).toMatchObject({ pont: 75, sikeres: true }));
  it('65 pont már sikeres', () => expect(ertekel(vizsgaHibakkal(10, 0), T0)).toMatchObject({ pont: 65, sikeres: true }));
  it('64 pont még sikertelen', () => expect(ertekel(vizsgaHibakkal(11, 0), T0)).toMatchObject({ pont: 64, sikeres: false }));
  it('a hárompontos hiba három pontot visz', () => expect(ertekel(vizsgaHibakkal(1, 3), T0)).toMatchObject({ pont: 65, sikeres: true }));
  it('a megválaszolatlan kérdés 0 pont', () => {
    const v = vizsgaInditas(keszlet, K, T0);
    expect(ertekel(v, T0)).toMatchObject({ pont: 0, sikeres: false });
  });
  it('a témák összege kiadja a teljes eredményt', () => {
    const e = ertekel(vizsgaHibakkal(5, 2), T0);
    expect(e.temak.reduce((s, t) => s + t.pont, 0)).toBe(e.pont);
    expect(e.temak.reduce((s, t) => s + t.maxPont, 0)).toBe(75);
    expect(e.temak.reduce((s, t) => s + t.osszes, 0)).toBe(55);
  });
});

describe('időzítő', () => {
  const v = vizsgaInditas(keszlet, K, T0);
  it('55 perc', () => expect(hatralevoMs(v, T0)).toBe(55 * 60_000));
  it('mentés és visszatöltés után is a valós idő számít', () => {
    const vissza = JSON.parse(JSON.stringify(v)) as FolyoVizsga;
    expect(vissza).toEqual(v);
    expect(hatralevoMs(vissza, T0 + 20 * 60_000)).toBe(35 * 60_000);
  });
  it('a határidő pillanatában lejár, és nem megy negatívba', () => {
    expect(lejart(v, v.hatarido - 1)).toBe(false);
    expect(lejart(v, v.hatarido)).toBe(true);
    expect(hatralevoMs(v, v.hatarido + NAP)).toBe(0);
  });
  it('lejárat után nem fogad választ', () => {
    expect(valaszol(v, 0, 1, v.hatarido - 1).valaszok[0]).toBe(1);
    expect(valaszol(v, 0, 1, v.hatarido).valaszok[0]).toBeNull();
  });
  it('másnapi megnyitásnál a határidő a befejezés ideje', () => expect(ertekel(v, v.hatarido + NAP).vege).toBe(v.hatarido));
  it('kijelzés', () => {
    expect(idoSzoveg(55 * 60_000)).toBe('55:00');
    expect(idoSzoveg(61_000)).toBe('01:01');
    expect(idoSzoveg(1)).toBe('00:01');
    expect(idoSzoveg(0)).toBe('00:00');
  });
});

describe('Leitner', () => {
  it('elsőre jó válasz nem kerül ismétlésbe, a hibás igen', () => {
    expect(valaszUtan(undefined, true, T0, 'hiba').doboz).toBe(0);
    const k = valaszUtan(undefined, false, T0, 'hiba');
    expect(k).toMatchObject({ doboz: 1, esedekes: napKezdete(T0, 1), rossz: 1 });
    expect(esedekesE(k, T0)).toBe(false);
    expect(esedekesE(k, napKezdete(T0, 1))).toBe(true);
  });
  it('esedékes jó válaszokkal 1-2-4-8-16 nap, aztán kikerül', () => {
    let most = T0;
    let k: Kartya = valaszUtan(undefined, false, most, 'hiba');
    for (const nap of DOBOZ_NAPOK) {
      expect(k.esedekes).toBe(napKezdete(most, nap));
      most = k.esedekes + 1000;
      k = valaszUtan(k, true, most, 'hiba');
    }
    expect(k.doboz).toBe(0);
  });
  it('esedékesség előtti jó válasz nem léptet', () => {
    const k = valaszUtan(undefined, false, T0, 'hiba');
    const u = valaszUtan(k, true, T0 + 1000, 'hiba');
    expect([u.doboz, u.esedekes]).toEqual([1, k.esedekes]);
  });
  it('hiba bármelyik dobozból az elsőbe visz', () => {
    const k: Kartya = { doboz: 4, esedekes: T0, utolso: 0, utolsoJo: true, jo: 3, rossz: 1 };
    expect(valaszUtan(k, false, T0, 'hiba').doboz).toBe(1);
  });
  it('a táblakártya az utolsó dobozban marad', () => {
    expect(valaszUtan(undefined, true, T0, 'mind').doboz).toBe(2);
    const k: Kartya = { doboz: 5, esedekes: T0, utolso: 0, utolsoJo: true, jo: 5, rossz: 0 };
    expect(valaszUtan(k, true, T0, 'mind')).toMatchObject({ doboz: 5, esedekes: napKezdete(T0, 16) });
  });
});

describe('eszközök összefésülése', () => {
  const e1 = (id: string, kezdet: number) => ({ ...ertekel(vizsgaHibakkal(0, 0), T0), id, kezdet });
  const telefon = vizsgaRogzites(leckeJeloles(kerdesValasz(uresHaladas(), 'x', false, T0), 'l', true, T0), e1('v1', T0), [], T0);
  const gep = vizsgaRogzites(tablaValasz(kerdesValasz(kerdesValasz(uresHaladas(), 'x', true, T0 + 5), 'y', false, T0), 't', true, T0), e1('v2', T0 + 1), [], T0);
  it('semmi nem vész el, közös elemnél a frissebb nyer', () => {
    const f = fesul(telefon, gep);
    expect(Object.keys(f.kerdesek).sort()).toEqual(['x', 'y']);
    expect(f.kerdesek.x.utolso).toBe(T0 + 5);
    expect(f.leckek.l.kesz).toBe(true);
    expect(f.tablak.t).toBeDefined();
    expect(f.vizsgak.map((v) => v.id)).toEqual(['v1', 'v2']);
  });
  it('sorrendfüggetlen, ismételhető, azonos időbélyegnél is', () => {
    const dontetlen: Haladas = kerdesValasz(uresHaladas(), 'x', true, T0);
    for (const [a, b] of [[telefon, gep], [telefon, dontetlen]]) expect(fesul(a, b)).toEqual(fesul(b, a));
    expect(fesul(fesul(telefon, gep), gep)).toEqual(fesul(telefon, gep));
    expect(fesul(fesul(telefon, gep), dontetlen)).toEqual(fesul(telefon, fesul(gep, dontetlen)));
  });
  it('a visszavont "megtanultam" nem éled újra', () => {
    const vissza = leckeJeloles(telefon, 'l', false, T0 + 9);
    expect(fesul(telefon, vissza).leckek.l.kesz).toBe(false);
  });
  it('ugyanaz a vizsga csak egyszer rögzül, a hibái ismétlésbe kerülnek', () => {
    const h = vizsgaRogzites(uresHaladas(), e1('v', T0), [{ id: 'q', helyes: false }], T0);
    expect(h.kerdesek.q.doboz).toBe(1);
    expect(vizsgaRogzites(h, e1('v', T0), [{ id: 'q', helyes: false }], T0)).toBe(h);
  });
});
