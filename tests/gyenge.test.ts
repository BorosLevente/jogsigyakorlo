import { describe, expect, it } from 'vitest';
import { gyengePontok, gyengeTemak, maiValaszok } from '../src/logika/gyenge';
import { adatFajl, adatFajlOlvas } from '../src/logika/adatfajl';
import { fesul, kerdesValasz, uresHaladas, vizsgaRogzites, type Haladas } from '../src/logika/haladas';
import type { VizsgaEredmeny } from '../src/logika/vizsga';
import type { Kerdes } from '../src/tartalom/sema';

const T0 = new Date(2027, 0, 10, 15, 0).getTime();
const NAP = 86_400_000;
const k = (tema: string, i: number): Kerdes => ({
  id: `${tema}-${i}`, tema, szoveg: '?', pont: 1, statusz: 'ellenőrzött', helyes: 0, jogszabalyhely: 'x', ellenorizve: '2026-12-30',
  valaszok: [0, 1, 2].map((v) => ({ szoveg: `${v}`, magyarazat: 'm' })),
});
const keszlet = ['a', 'b', 'c'].flatMap((t) => Array.from({ length: 15 }, (_, i) => k(t, i)));
const valaszok = (lista: [string, boolean][], mikor: number) => lista.reduce<Haladas>((h, [id, jo]) => kerdesValasz(h, id, jo, mikor), uresHaladas());

describe('gyenge pontok', () => {
  const h = valaszok([...[0, 1, 2, 3].map((i): [string, boolean] => [`b-${i}`, false]), ...[0, 1, 2, 3].map((i): [string, boolean] => [`a-${i}`, true])], T0 - NAP);
  it('a rontott kérdések vannak elöl, utánuk a gyenge téma új kérdései', () => {
    const ki = gyengePontok(keszlet, h, T0, 10);
    expect(ki).toHaveLength(10);
    expect(ki.slice(0, 4).map((x) => x.id).sort()).toEqual(['b-0', 'b-1', 'b-2', 'b-3']);
    expect(ki.slice(4).every((x) => x.tema === 'b')).toBe(true);
  });
  it('amit ma már eltaláltál, nem jön vissza', () => {
    const ma = kerdesValasz(h, 'b-0', true, T0);
    expect(gyengePontok(keszlet, ma, T0 + 1000, 45).map((x) => x.id)).not.toContain('b-0');
    expect(gyengePontok(keszlet, ma, T0 + NAP, 45).map((x) => x.id)).toContain('b-0');
    expect(maiValaszok(ma, T0 + 1000)).toBe(1);
  });
  it('adat nélkül is ad kérdést, de gyenge témát nem állít', () => {
    expect(new Set(gyengePontok(keszlet, uresHaladas(), T0).map((x) => x.id)).size).toBe(20);
    expect(gyengeTemak(keszlet, uresHaladas())).toEqual([]);
  });
  it('csak hibás témát nevez gyengének', () => expect(gyengeTemak(keszlet, h)).toEqual(['b']));
});

describe('vizsga válaszai', () => {
  const e: VizsgaEredmeny = { id: 'v', kezdet: T0, vege: T0 + 1, pont: 1, maxPont: 75, sikeres: false, temak: [], valaszok: [['a-1', 2], ['a-2', null]] };
  const { valaszok: _, ...regi } = e;
  const teljes = vizsgaRogzites(uresHaladas(), e, [], T0);
  it('mentés és visszaolvasás után megmaradnak', () => expect(adatFajlOlvas(JSON.stringify(adatFajl(teljes)))).toEqual(teljes));
  it('válaszok nélküli régi vizsga is olvasható', () => {
    const h = { ...uresHaladas(), vizsgak: [regi] };
    expect(adatFajlOlvas(JSON.stringify(adatFajl(h)))).toEqual(h);
  });
  it('régi verziójú eszköz csonka példánya nem írja felül', () => {
    const csonka = { ...uresHaladas(), vizsgak: [regi] };
    expect(fesul(teljes, csonka).vizsgak).toEqual([e]);
    expect(fesul(csonka, teljes).vizsgak).toEqual([e]);
  });
  it('hibás válasz-sorszámot nem fogad el', () => {
    const rossz = { ...uresHaladas(), vizsgak: [{ ...e, valaszok: [['a-1', 7]] }] };
    expect(() => adatFajlOlvas(JSON.stringify({ tipus: 'jogsigyakorlo-haladas', haladas: rossz }))).toThrow();
  });
});
