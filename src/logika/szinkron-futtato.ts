import { useSyncExternalStore } from 'react';
import { lenyomat } from './adatfajl';
import { ELSOSEGELY_FAJL, elsosegelyOlvas } from './elsosegely';
import { githubApi, GithubHiba, hibaSzoveg, type GithubApi, type HibaFajta, type Kapcsolat, type TavoliFajl } from './github';
import { fesul, uresHaladas } from './haladas';
import { szinkronizal } from './szinkron';
import { allapotTar, elsosegelyTar, eszkozTar, haladasTar, kapcsolatTar } from './tarolo';

const KESLELTETES = 20_000;
const URES = lenyomat(uresHaladas());
let fut: Promise<void> | null = null;
let idozito: ReturnType<typeof setTimeout> | undefined;
const figyelok = new Set<() => void>();
const szol = () => figyelok.forEach((f) => f());

export const useSzinkronFut = () =>
  useSyncExternalStore((f) => (figyelok.add(f), () => void figyelok.delete(f)), () => fut !== null);

export const vanFeltoltetlen = () => lenyomat(haladasTar.olvas()) !== (allapotTar.olvas().lenyomat ?? URES);

const azonos = (a: Kapcsolat | null, b: Kapcsolat | null) => a?.token === b?.token && a?.repo === b?.repo;

/** Csak akkor tölti le az elsősegély-tartalmat, ha megváltozott. Hibás fájlnál a régi marad, és hamisat ad vissza. */
async function elsosegelyFrissit(api: GithubApi, fajlok: TavoliFajl[], aktiv: () => boolean): Promise<boolean> {
  const f = fajlok.find((x) => x.path === ELSOSEGELY_FAJL);
  if (!f) {
    if (elsosegelyTar.olvas() && aktiv()) elsosegelyTar.torol();
    return true;
  }
  if (elsosegelyTar.olvas()?.sha === f.sha) return true;
  const nyers = await (await api.letolt(f.sha)).text();
  try {
    const tartalom = elsosegelyOlvas(JSON.parse(nyers));
    if (aktiv()) elsosegelyTar.modosit(() => ({ sha: f.sha, tartalom }));
    return true;
  } catch {
    return false;
  }
}

async function egyszer(): Promise<void> {
  const kapcsolat = kapcsolatTar.olvas();
  if (!kapcsolat) return;
  const aktiv = () => azonos(kapcsolat, kapcsolatTar.olvas());
  const hiba = (fajta: HibaFajta, uzenet: string) => allapotTar.modosit((a) => ({ ...a, hiba: { fajta, uzenet } }));
  const api = githubApi(kapcsolat);
  try {
    const e = await szinkronizal({
      api,
      eszkoz: eszkozTar.olvas(),
      olvas: haladasTar.olvas,
      beolvaszt: (h) => haladasTar.modosit((x) => fesul(x, h)),
      aktiv,
    });
    if (!e) return;
    const jo = await elsosegelyFrissit(api, e.egyeb, aktiv);
    if (aktiv())
      allapotTar.modosit(() => ({ utolso: Date.now(), hiba: null, lenyomat: lenyomat(e.feltoltve), hibasFajlok: jo ? e.hibasFajlok : [...e.hibasFajlok, ELSOSEGELY_FAJL] }));
  } catch (e) {
    if (aktiv()) hiba(e instanceof GithubHiba ? e.fajta : 'egyeb', hibaSzoveg(e));
  }
}

/** Egyszerre csak egy szinkron fut, több megnyitott lap között is. */
export function szinkronMost(): Promise<void> {
  clearTimeout(idozito);
  fut ??= (async () => {
    try {
      if (navigator.locks) await navigator.locks.request('kresz-szinkron', egyszer);
      else await egyszer();
    } finally {
      fut = null;
      szol();
    }
  })();
  szol();
  return fut;
}

export function kapcsolodik(k: Kapcsolat): Promise<void> {
  allapotTar.modosit(() => ({ utolso: null, hiba: null, lenyomat: null, hibasFajlok: [] }));
  kapcsolatTar.modosit(() => k);
  // Ha épp fut egy szinkron a régi tokennel, azt megvárjuk.
  return (fut ?? Promise.resolve()).then(szinkronMost);
}

export function lecsatlakozik() {
  clearTimeout(idozito);
  kapcsolatTar.torol();
  allapotTar.torol();
  elsosegelyTar.torol();
}

/** Az alkalmazás indulásakor egyszer hívjuk. */
export function szinkronInditas(): () => void {
  // Hibás tokennel nem próbálkozunk magunktól újra és újra.
  const lehet = () => kapcsolatTar.olvas() !== null && navigator.onLine && !['token', 'nyilvanos'].includes(allapotTar.olvas().hiba?.fajta ?? '');
  const haKell = () => void (lehet() && vanFeltoltetlen() && szinkronMost());
  const valtozas = () => {
    clearTimeout(idozito);
    if (kapcsolatTar.olvas()) idozito = setTimeout(haKell, KESLELTETES);
  };
  const online = () => void (lehet() && szinkronMost());
  const lathatosag = () => {
    if (document.visibilityState === 'hidden') haKell();
    else if (Date.now() - (allapotTar.olvas().utolso ?? 0) > 60_000) online();
  };
  const le = haladasTar.figyel(valtozas);
  window.addEventListener('online', online);
  document.addEventListener('visibilitychange', lathatosag);
  online();
  return () => {
    le();
    clearTimeout(idozito);
    window.removeEventListener('online', online);
    document.removeEventListener('visibilitychange', lathatosag);
  };
}
