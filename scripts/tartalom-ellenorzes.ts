/** A build előtt fut: hibás tartalomnál 1-es kóddal kilép, így a deploy sem indul el. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { z } from 'zod';
import { elsosegelySema, helyzetSema, kerdesSema, leckeFejSema, tablaSema, temaSema, vizsgaKonfigSema } from '../src/tartalom/sema';
import { KOTELEZO_SZAKASZOK, leckeSzetbont } from '../src/tartalom/lecke-olvaso';

const gyoker = join(import.meta.dirname, '..');
const tartalom = join(gyoker, 'content');
const hibak: string[] = [];
const hiba = (hol: string, mi: string) => hibak.push(`${hol}: ${mi}`);

function ellenoriz<T>(hol: string, sema: z.ZodType<T>, adat: unknown): T | null {
  const e = sema.safeParse(adat);
  if (e.success) return e.data;
  for (const i of e.error.issues) hiba(hol, `${i.path.join('.') || '(gyökér)'} – ${i.message}`);
  return null;
}
function json(fajl: string): unknown {
  try {
    return JSON.parse(readFileSync(join(tartalom, fajl), 'utf8'));
  } catch (e) {
    hiba(fajl, `nem olvasható JSON: ${(e as Error).message}`);
    return undefined;
  }
}
/** Elemenként ellenőriz, hogy a hibaüzenetben az azonosító szerepeljen. */
function lista<T extends { id: string }>(fajl: string, sema: z.ZodType<T>): T[] {
  const adat = json(fajl);
  if (adat === undefined) return [];
  if (!Array.isArray(adat)) return hiba(fajl, 'listát várunk'), [];
  return adat.flatMap((x, i) => ellenoriz(`${fajl} → ${(x as { id?: string })?.id ?? `${i + 1}. elem`}`, sema, x) ?? []);
}
function egyedi(mi: string, idk: string[]) {
  for (const id of new Set(idk.filter((x, i) => idk.indexOf(x) !== i))) hiba(mi, `ismétlődő azonosító: ${id}`);
}

const konfig = ellenoriz('vizsga.json', vizsgaKonfigSema, json('vizsga.json'));
const temak = lista('temak.json', temaSema);
const tablak = lista('tablak.json', tablaSema);
const helyzetek = lista('helyzetek.json', helyzetSema);
const kerdesek = readdirSync(join(tartalom, 'kerdesek')).filter((f) => f.endsWith('.json')).flatMap((f) => lista(`kerdesek/${f}`, kerdesSema));
const elsosegely = ellenoriz('elsosegely.json', elsosegelySema, json('elsosegely.json'));
const temaIdk = new Set(temak.map((t) => t.id));
const tablaIdk = new Set(tablak.map((t) => t.id));
const helyzetIdk = new Set(helyzetek.map((h) => h.id));

const leckek = readdirSync(join(tartalom, 'leckek')).filter((f) => f.endsWith('.md')).flatMap((f) => {
  const hol = `leckek/${f}`;
  try {
    const { fej, torzs } = leckeSzetbont(readFileSync(join(tartalom, hol), 'utf8'));
    for (const s of KOTELEZO_SZAKASZOK) if (!torzs.split(/\r?\n/).includes(s)) hiba(hol, `hiányzó szakasz: ${s}`);
    return ellenoriz(hol, leckeFejSema, fej) ?? [];
  } catch (e) {
    hiba(hol, (e as Error).message);
    return [];
  }
});

egyedi('témák', temak.map((x) => x.id));
egyedi('táblák', tablak.map((x) => x.id));
egyedi('helyzetek', helyzetek.map((x) => x.id));
egyedi('kérdések', kerdesek.map((x) => x.id));
egyedi('leckék', leckek.map((x) => x.id));

for (const l of leckek) if (!temaIdk.has(l.tema)) hiba(l.id, `ismeretlen téma: ${l.tema}`);
for (const t of tablak) if (!existsSync(join(gyoker, 'public', t.kep))) hiba(t.id, `hiányzó kép: public/${t.kep}`);
for (const h of helyzetek) {
  for (const { tabla } of h.tablak ?? []) if (!tablaIdk.has(tabla)) hiba(h.id, `ismeretlen tábla: ${tabla}`);
  for (const j of h.jarmuvek) if (!h.karok.includes(j.honnan) || !h.karok.includes(j.hova) || j.honnan === j.hova) hiba(h.id, `lehetetlen útvonal: ${j.jel}`);
  if (h.jarmuvek.filter((j) => j.sajat).length > 1) hiba(h.id, 'legfeljebb egy saját jármű lehet');
}
const maiNap = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
if (elsosegely) {
  const forrasIdk = new Set(elsosegely.forrasok.map((f) => f.id));
  const elemek = [...elsosegely.gyakorlatok, ...elsosegely.tetelek];
  egyedi('elsősegély', elemek.map((x) => x.id));
  for (const x of elemek) {
    for (const f of x.forrasok) if (!forrasIdk.has(f)) hiba(x.id, `ismeretlen forrás: ${f}`);
    if (x.ellenorizve > maiNap) hiba(x.id, 'az ellenőrzés dátuma a jövőben van');
  }
}
for (const t of temak) if (!leckek.some((l) => l.tema === t.id) || !kerdesek.some((k) => k.tema === t.id)) hiba(t.id, 'a témához legalább egy lecke és egy kérdés kell');
for (const k of kerdesek) {
  if (!temaIdk.has(k.tema)) hiba(k.id, `ismeretlen téma: ${k.tema}`);
  if (k.kep && 'tabla' in k.kep && !tablaIdk.has(k.kep.tabla)) hiba(k.id, `ismeretlen tábla: ${k.kep.tabla}`);
  if (k.kep && 'helyzet' in k.kep && !helyzetIdk.has(k.kep.helyzet)) hiba(k.id, `ismeretlen helyzet: ${k.kep.helyzet}`);
  if (new Set(k.valaszok.map((v) => v.szoveg)).size < 3) hiba(k.id, 'két válasz szövege azonos');
  if (k.statusz === 'ellenőrzött' && !k.ellenorizve) hiba(k.id, 'ellenőrzött kérdésnél kell az ellenőrzés dátuma');
  if (k.ellenorizve && k.ellenorizve > maiNap) hiba(k.id, 'az ellenőrzés dátuma a jövőben van');
}
if (konfig) {
  const jo = (p: number) => kerdesek.filter((k) => k.statusz === 'ellenőrzött' && k.pont === p).length;
  if (jo(1) < konfig.egyPontosDb) hiba('próbavizsga', `csak ${jo(1)} ellenőrzött 1 pontos kérdés van, ${konfig.egyPontosDb} kell`);
  if (jo(3) < konfig.haromPontosDb) hiba('próbavizsga', `csak ${jo(3)} ellenőrzött 3 pontos kérdés van, ${konfig.haromPontosDb} kell`);
}

// Nyilvános repó: PDF és token semmilyen néven nem kerülhet be.
const TOKEN = /\b(github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{30,})/;
(function bejar(mappa: string) {
  for (const nev of readdirSync(mappa)) {
    if (['node_modules', '.git', 'dist'].includes(nev)) continue;
    const ut = join(mappa, nev);
    if (statSync(ut).isDirectory()) bejar(ut);
    else {
      const adat = readFileSync(ut);
      if (/\.pdf$/i.test(nev) || adat.subarray(0, 1024).includes('%PDF-')) hiba(relative(gyoker, ut), 'PDF nem kerülhet a nyilvános repóba');
      if (TOKEN.test(adat.toString('latin1'))) hiba(relative(gyoker, ut), 'GitHub-tokennek látszó szöveg');
    }
  }
})(gyoker);

if (hibak.length) {
  console.error(`Hibás tartalom (${hibak.length}):\n- ${hibak.join('\n- ')}`);
  process.exit(1);
}
console.log(`Tartalom rendben: ${temak.length} téma, ${leckek.length} lecke, ${kerdesek.length} kérdés (${kerdesek.filter((k) => k.statusz === 'ellenőrzött').length} ellenőrzött), ${tablak.length} tábla, ${helyzetek.length} helyzet, ${elsosegely?.gyakorlatok.length ?? 0} elsősegély-gyakorlat, ${elsosegely?.tetelek.length ?? 0} elsősegély-kártya.`);
