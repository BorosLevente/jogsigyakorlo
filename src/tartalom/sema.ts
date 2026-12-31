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

const jarmuFajta = z.enum(['auto', 'taxi', 'busz', 'villamos', 'mento', 'kerekpar', 'motor', 'traktor', 'hokotro', 'teherauto', 'rendor']);
const lampaAllas = z.enum(['zold', 'sarga', 'piros', 'piros-sarga', 'villogo-sarga', 'nyil-jobb', 'piros-nyil-jobb']);
const helyzetAlap = {
  id: azonosito,
  /** Semleges leírás képernyőolvasóhoz: a helyes választ nem árulhatja el. */
  leiras: szoveg,
  kornyezet: z.enum(['varos', 'videk']).optional(),
};

/** Kereszteződés vagy körforgalom. */
export const keresztSema = z.strictObject({
  ...helyzetAlap,
  tipus: z.literal('kereszt'),
  karok: z.array(irany).min(2),
  korforgalom: z.boolean().optional(),
  foldut: z.array(irany).optional(),
  zebra: z.array(irany).optional(),
  villamospalya: z.enum(['vizszintes', 'fuggoleges']).optional(),
  /** A függőleges út mellett, a rajz bal vagy jobb oldalán futó kerékpárút. */
  kerekparut: z.enum(['bal', 'jobb']).optional(),
  tablak: z.array(z.strictObject({ kar: irany, tabla: azonosito })).optional(),
  /** Kanyarodó főútvonal: a vastagon jelölt két kar a kiegészítő táblákon. */
  fout: z.array(irany).length(2).optional(),
  /** Forgalmat irányító rendőr középen: merre néz, és mit jelez. */
  rendor: z.strictObject({ nez: irany, jel: z.enum(['oldalt', 'fel', 'mogott', 'elott', 'leeresztve']) }).optional(),
  lampak: z.array(z.strictObject({ kar: irany, allas: lampaAllas })).optional(),
  jarmuvek: z
    .array(
      z.strictObject({
        jel: szoveg,
        fajta: jarmuFajta,
        honnan: irany,
        hova: irany,
        sajat: z.boolean().optional(),
        /** Már a körforgalomban jár. */
        korben: z.boolean().optional(),
        /** A kijárati ágban áll, ennyiedikként. */
        kint: z.int().min(0).max(1).optional(),
        /** Lemaradva, a többi jármű mögött jön. */
        hatul: z.boolean().optional(),
        /** A kerékpárúton halad. */
        kerekparuton: z.boolean().optional(),
      }),
    )
    .min(1),
  gyalogos: z.array(irany).optional(),
});

/** Egyenes útszakasz felülnézetből; a saját irány felfelé tart. A rajz 480 széles és 560 magas, az y felülről nő. */
export const szakaszSema = z.strictObject({
  ...helyzetAlap,
  tipus: z.literal('szakasz'),
  savok: z.strictObject({ szembe: z.int().min(0).max(2), sajat: z.int().min(1).max(3) }),
  savszel: z.int().min(50).max(120).optional(),
  /** A két irányt elválasztó vonal; a zaro-terelo a saját oldalon szaggatott. */
  kozep: z.enum(['terelo', 'zaro', 'zaro-terelo', 'terelo-zaro', 'nincs']).optional(),
  villamospalya: z.boolean().optional(),
  nyitottKerekparsav: z.boolean().optional(),
  zebra: z.int().optional(),
  vasut: z.strictObject({ y: z.int(), feny: z.enum(['piros', 'feher', 'sotet']).optional(), rud: z.enum(['nyitva', 'mozog', 'zarva']).optional() }).optional(),
  /** A sávok fölötti jelzők, a jobb szélső saját sávtól kezdve. */
  savjelzok: z.array(z.enum(['zold', 'sarga', 'piros'])).optional(),
  /** A jobb szélső saját sáv itt megszűnik. */
  megszunik: z.int().optional(),
  akadaly: z.strictObject({ y: z.int(), hossz: z.int().positive() }).optional(),
  jarmuvek: z
    .array(
      z.strictObject({
        jel: szoveg,
        fajta: jarmuFajta,
        /** Pozitív: saját irány, 1 = jobb szélső sáv. Negatív: szembejövő, -1 = a széle felőli sáv. */
        sav: z.int().refine((n) => n !== 0, 'a sáv nem lehet 0'),
        /** Az orra. */
        y: z.int(),
        eltol: z.number().optional(),
        sajat: z.boolean().optional(),
        index: z.enum(['bal', 'jobb', 'mind']).optional(),
        fek: z.boolean().optional(),
        ut: z.enum(['egyenes', 'elozes', 'jobbrol', 'savvaltas-bal']).optional(),
        /** Eddig a magasságig tart a nyíl. */
        cel: z.int().optional(),
      }),
    )
    .min(1),
  gyalogosok: z.array(z.strictObject({ x: z.int(), y: z.int(), irany: z.enum(['bal', 'jobb']), gyermek: z.boolean().optional() })).optional(),
  tablak: z.array(z.strictObject({ tabla: azonosito, y: z.int(), oldal: z.enum(['bal', 'jobb']) })).optional(),
  meret: z.array(z.strictObject({ szoveg, x1: z.int(), y1: z.int(), x2: z.int(), y2: z.int() })).optional(),
});

export const helyzetSema = z.discriminatedUnion('tipus', [keresztSema, szakaszSema]);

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
  /** null: tantervi ismeret, jogszabállyal nem vethető össze. */
  ellenorizve: datum.nullable(),
});

export type VizsgaKonfig = z.infer<typeof vizsgaKonfigSema>;
export type Tema = z.infer<typeof temaSema>;
export type Irany = z.infer<typeof irany>;
export type JarmuFajta = z.infer<typeof jarmuFajta>;
export type KeresztHelyzet = z.infer<typeof keresztSema>;
export type SzakaszHelyzet = z.infer<typeof szakaszSema>;
export type Helyzet = z.infer<typeof helyzetSema>;
export type Kerdes = z.infer<typeof kerdesSema>;
export type Tabla = z.infer<typeof tablaSema>;
export type LeckeFej = z.infer<typeof leckeFejSema>;
export type Lecke = LeckeFej & { torzs: string };
