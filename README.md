# Jogsigyakorló

Saját, nem hivatalos KRESZ-gyakorló B kategóriához, a 2027. január 1-jén hatályos szabályok szerint. Statikus oldal, internet nélkül is működik.

Cím: https://boroslevente.github.io/jogsigyakorlo/

## Első közzététel

GitHub → Settings → Pages → Source: **GitHub Actions**. Ezután minden `main` ágra küldött módosítás magától megjelenik, ha a tesztek és a tartalom-ellenőrzés sikeres.

## Futtatás gépen

Node.js 22 kell hozzá.

```
npm ci
npm run dev      # fejlesztői oldal
npm run check    # csak a tartalom ellenőrzése
npm test         # tesztek
npm run build    # ellenőrzés + kész oldal a dist mappába
```

## Mi hol van?

| Mappa | Tartalom |
|---|---|
| `content/vizsga.json` | a próbavizsga értékei (kérdésszám, idő, ponthatár) |
| `content/temak.json` | témák |
| `content/kerdesek/*.json` | kérdések, témánként egy fájl |
| `content/leckek/*.md` | leckék |
| `content/tablak.json`, `public/tablak/` | táblák adatai és képei |
| `content/helyzetek.json` | forgalmi helyzetek; a rajzot a program készíti belőlük |
| `docs/kozos-haladas.md` | a szinkron útmutatója; az oldalon is ez jelenik meg |
| `src/tartalom/sema.ts` | a tartalom sémája |

## Új kérdés

Adj egy új elemet a megfelelő `content/kerdesek/<téma>.json` lista végére. A GitHub oldalán is szerkesztheted (ceruza ikon).

```json
{
  "id": "sebesseg-029",
  "tema": "sebesseg",
  "szoveg": "A kérdés szövege?",
  "kep": { "tabla": "stop" },
  "valaszok": [
    { "szoveg": "Első válasz", "magyarazat": "Miért jó vagy rossz." },
    { "szoveg": "Második válasz", "magyarazat": "Miért jó vagy rossz." },
    { "szoveg": "Harmadik válasz", "magyarazat": "Miért jó vagy rossz." }
  ],
  "helyes": 0,
  "pont": 1,
  "jogszabalyhely": "KRESZ 26. § (1) a)",
  "ellenorizve": "2027-01-05",
  "statusz": "ellenőrzött"
}
```

- `id`: egyedi, és később se változtasd meg, mert a haladásod ehhez kötődik.
- `helyes`: a jó válasz sorszáma, **0-tól** számolva. A válaszokat az oldal megkeveri.
- `kep`: elhagyható. Tábla: `{ "tabla": "<tábla id>" }`, forgalmi helyzet: `{ "helyzet": "<helyzet id>" }`. A helyzet a `content/helyzetek.json` fájlban van: `kereszt` (kereszteződés, körforgalom) vagy `szakasz` (egyenes út); a lehetséges mezőket a `src/tartalom/sema.ts` írja le.
- `pont`: 1 vagy 3.
- `statusz`: `ellenőrzött` vagy `ellenőrizendő`. Próbavizsgába csak ellenőrzött kerül. Ha még nem nézted meg a jogszabályt, legyen `ellenőrizendő`, az `ellenorizve` pedig `null`.
- Saját kérdést írj, hivatalos vagy tankönyvi kérdést ne másolj ide: a repó nyilvános.

## Új lecke

Hozz létre egy fájlt a `content/leckek` mappában, például `sebesseg-pelda.md` néven:

```
---
id: sebesseg-pelda
tema: sebesseg
cim: A lecke címe
sorrend: 4
jogszabalyhely: KRESZ 26. §
ellenorizve: 2027-01-05
---
## Magyarázat

Szöveg.

## Példa

Szöveg.

## Tipikus hibák

- Felsorolás.
```

A három szakaszcím kötelező.

## Új tábla vagy téma

- **Tábla:** a képet tedd a `public/tablak` mappába, az adatait a `content/tablak.json` fájlba. A forrás, a szerző és a licenc kitöltése kötelező. Saját rajznál a `forras.url` értéke `null`; ami máshonnan származik, annál add meg a linket, és akkor a Források oldalon is megjelenik.
- **Téma:** új elem a `content/temak.json` fájlban, majd új kérdésfájl és leckék ugyanazzal a `tema` azonosítóval.

## Elsősegély-tétel

Az elsősegély-rész egy jogvédett könyv alapján készült, ezért **nem ebben a repóban van**, hanem a privát `kresz-adat` repó `elsosegely.json` fájljában. Az oldal a tokennel tölti le, és utána internet nélkül is megvan. Ha a fájl változik, a következő szinkronnál frissül. A build leáll, ha `elsosegely.json` kerül ide.

Új kártya a fájl `tetelek` listájába:

```json
{
  "id": "elsosegely-b-28",
  "sorozat": "B",
  "csoport": "B tételsor",
  "cim": "A tétel címe",
  "pontok": ["Első teendő.", "Második teendő."],
  "oldal": "66–71. oldal"
}
```

- `sorozat`: `A`, `B` vagy `könyv`. Az azonosító `elsosegely-` kezdetű és egyedi legyen.
- `oldal`: kötelező, hol van a könyvben. Nem kötelező: `helyzet`, `jelzes`, `elteres` (miben mond mást a mostani irányelv).
- Ha a fájl hibás, az oldal a legutóbbi jó változatot mutatja, és a Beállításokban jelzi.

## PDF

**PDF-et ebbe a repóba ne tölts fel.** Nyilvános, és a build szándékosan leáll, ha PDF-et vagy GitHub-tokent talál.

A PDF-ek helye a privát `kresz-adat` repó: ott **Add file → Upload files**. Utána az oldal **Anyagaim** menüpontjában nyithatók meg. Az ehhez kellő repó és token elkészítése: [útmutató a közös haladáshoz](docs/kozos-haladas.md).

## Ismétlés

Az elrontott kérdés az 1. dobozba kerül, és 1, 2, 4, 8, majd 16 nap múlva tér vissza, ha közben mindig jól válaszolsz. Az esedékesség előtti jó válasz nem léptet tovább. Az 5. doboz után a kérdés kikerül az ismétlésből. A tábla- és elsősegély-kártyák mindig ismétlésben maradnak.

A haladás a böngésző helyi tárhelyén van. Ha törlöd a böngésző adatait, elveszik, kivéve ha előtte fájlba mentetted, vagy bekapcsoltad a [közös haladást](docs/kozos-haladas.md).
