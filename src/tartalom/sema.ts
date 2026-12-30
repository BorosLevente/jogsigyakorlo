import { z } from 'zod';

// A tartalom sémája. A build előtt a scripts/tartalom-ellenorzes.ts futtatja;
// a böngészőbe csak a típusok kerülnek át.

const azonosito = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'csak ékezet nélküli kisbetű, szám és kötőjel lehet');
const datum = z.iso.date();
const szoveg = z.string().trim().min(1);

export const vizsgaKonfigSema = z
  .strictObject({
    kerdesSzam: z.int().positive(),
    percek: z.number().positive(),
    egyPontosDb: z.int().nonnegative(),
    haromPontosDb: z.int().nonnegative(),
    maxPont: z.int().positive(),
    sikeresPont: z.int().positive(),
  })
  .refine((k) => k.egyPontosDb + k.haromPontosDb === k.kerdesSzam, 'az 1 és 3 pontos kérdések száma nem adja ki a kerdesSzam értékét')
  .refine((k) => k.egyPontosDb + 3 * k.haromPontosDb === k.maxPont, 'a pontok összege nem egyezik a maxPont értékével')
  .refine((k) => k.sikeresPont <= k.maxPont, 'a sikeresPont nagyobb a maxPont értékénél');

export const temaSema = z.strictObject({ id: azonosito, cim: szoveg, leiras: szoveg });

const irany = z.enum(['lent', 'fent', 'bal', 'jobb']);

export const helyzetSema = z.strictObject({
  id: azonosito,
  /** Semleges leírás képernyőolvasóhoz: a helyes választ nem árulhatja el. */
  leiras: szoveg,
  karok: z.array(irany).min(2),
  foldut: z.array(irany).optional(),
  zebra: z.array(irany).optional(),
  villamospalya: z.enum(['vizszintes', 'fuggoleges']).optional(),
  tablak: z.array(z.strictObject({ kar: irany, tabla: azonosito })).optional(),
  jarmuvek: z
    .array(
      z.strictObject({
        jel: szoveg,
        fajta: z.enum(['auto', 'villamos', 'mento', 'kerekpar', 'busz']),
        honnan: irany,
        hova: irany,
        sajat: z.boolean().optional(),
      }),
    )
    .min(1),
  gyalogos: z.array(irany).optional(),
});

export const kerdesSema = z.strictObject({
  id: azonosito,
  tema: azonosito,
  szoveg,
  kep: z.union([z.strictObject({ tabla: azonosito }), z.strictObject({ helyzet: azonosito })]).optional(),
  valaszok: z.array(z.strictObject({ szoveg, magyarazat: szoveg })).length(3, 'pontosan 3 válasz kell'),
  /** A helyes válasz sorszáma: 0, 1 vagy 2. */
  helyes: z.int().min(0).max(2),
  pont: z.union([z.literal(1), z.literal(3)]),
  jogszabalyhely: szoveg,
  ellenorizve: datum.nullable(),
  statusz: z.enum(['ellenőrzött', 'ellenőrizendő']),
});

export const tablaSema = z.strictObject({
  id: azonosito,
  abra: szoveg,
  nev: szoveg,
  csoport: z.enum(['útvonaltípus', 'elsőbbség', 'utasítás', 'tilalom', 'megállás és várakozás', 'veszély', 'tájékoztatás', 'útburkolati jel']),
  jelentes: szoveg,
  hataly: szoveg,
  jogszabalyhely: szoveg,
  kep: z.string().regex(/^tablak\/[A-Za-z0-9._-]+\.(svg|png)$/),
  forras: z.strictObject({ cim: szoveg, url: z.url().nullable(), szerzo: szoveg, licenc: szoveg, licencUrl: z.url().nullable() }),
});

export const leckeFejSema = z.strictObject({
  id: azonosito,
  tema: azonosito,
  cim: szoveg,
  sorrend: z.int().positive(),
  jogszabalyhely: szoveg,
  ellenorizve: datum,
});

const elsosegelyId = azonosito.startsWith('elsosegely-', 'elsosegely- kezdetű azonosító kell');
/** Orvosi tartalom csak megnevezett forrással kerülhet be. */
const forrasHivatkozas = z.array(azonosito).min(1, 'legalább egy forrás kell');

export const elsosegelySema = z.strictObject({
  forrasok: z.array(z.strictObject({ id: azonosito, cim: szoveg, szerzo: szoveg, url: z.url(), licenc: szoveg, licencUrl: z.url().nullable() })),
  gyakorlatok: z.array(
    z.strictObject({
      id: elsosegelyId,
      cim: szoveg,
      mikor: szoveg,
      lepesek: z.array(z.strictObject({ cim: szoveg, teendo: szoveg })).min(2),
      hibak: z.array(szoveg),
      forrasok: forrasHivatkozas,
      ellenorizve: datum,
    }),
  ),
  tetelek: z.array(
    z.strictObject({
      id: elsosegelyId,
      /** Az A és B a vizsgatételeké, a gyakorló sorozat nem hivatalos. */
      sorozat: z.enum(['A', 'B', 'gyakorló']),
      cim: szoveg,
      pontok: z.array(szoveg).min(1),
      forrasok: forrasHivatkozas,
      ellenorizve: datum,
    }),
  ),
});

export type Elsosegely = z.infer<typeof elsosegelySema>;
export type VizsgaKonfig = z.infer<typeof vizsgaKonfigSema>;
export type Tema = z.infer<typeof temaSema>;
export type Irany = z.infer<typeof irany>;
export type Helyzet = z.infer<typeof helyzetSema>;
export type Kerdes = z.infer<typeof kerdesSema>;
export type Tabla = z.infer<typeof tablaSema>;
export type LeckeFej = z.infer<typeof leckeFejSema>;
export type Lecke = LeckeFej & { torzs: string };
