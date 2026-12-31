import { describe, expect, it } from 'vitest';
import { elsosegelyOlvas } from '../src/logika/elsosegely';

const jo = () => ({
  tipus: 'jogsigyakorlo-elsosegely', verzio: 1,
  forras: { cim: 'Próbakönyv', szerzo: 'Próba Szerző', megjegyzes: 'próba' },
  gyakorlatok: [{ id: 'elsosegely-g1', cim: 'Gyakorlat', mikor: 'Mindig.', lepesek: [{ cim: 'Első', teendo: 'Tedd.' }], hibak: [], oldal: '1. oldal' }],
  tetelek: [{ id: 'elsosegely-a-1', sorozat: 'A', csoport: 'I.', cim: 'Tétel', pontok: ['Egy.'], oldal: '2. oldal', helyzet: 'Baleset.' }] as Record<string, unknown>[],
});

describe('elsősegély-fájl', () => {
  it('a jó fájlt elfogadja', () => {
    const t = elsosegelyOlvas(jo());
    expect(t.gyakorlatok[0].lepesek).toHaveLength(1);
    expect(t.tetelek[0]).toMatchObject({ sorozat: 'A', helyzet: 'Baleset.' });
  });
  it.each([
    ['hiányzó oldalszám', { oldal: undefined }, /elsosegely-a-1\/oldal/],
    ['üres teendőlista', { pontok: [] }, /pontok/],
    ['ismeretlen sorozat', { sorozat: 'C' }, /sorozat/],
    ['idegen azonosító', { id: 'tabla-1' }, /azonosító/],
    ['ismétlődő azonosító', { id: 'elsosegely-g1' }, /ismétlődő/],
  ])('%s: elutasítja, és megmondja, hol a hiba', (_nev, mas, uzenet) => {
    const f = jo();
    Object.assign(f.tetelek[0], mas);
    expect(() => elsosegelyOlvas(f)).toThrow(uzenet);
  });
  it('más típusú fájlt nem fogad el', () => {
    expect(() => elsosegelyOlvas({ tipus: 'jogsigyakorlo-haladas' })).toThrow();
    expect(() => elsosegelyOlvas(null)).toThrow();
  });
});
