import { useSyncExternalStore } from 'react';
import { lenyomat } from './adatfajl';
import { githubApi, GithubHiba, hibaSzoveg, type HibaFajta, type Kapcsolat } from './github';
import { fesul, uresHaladas } from './haladas';
import { szinkronizal } from './szinkron';
import { allapotTar, eszkozTar, haladasTar, kapcsolatTar } from './tarolo';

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

async function egyszer(): Promise<void> {
  const kapcsolat = kapcsolatTar.olvas();
  if (!kapcsolat) return;
  const aktiv = () => azonos(kapcsolat, kapcsolatTar.olvas());
  const hiba = (fajta: HibaFajta, uzenet: string) => allapotTar.modosit((a) => ({ ...a, hiba: { fajta, uzenet } }));
  try {
    const e = await szinkronizal({
      api: githubApi(kapcsolat),
      eszkoz: eszkozTar.olvas(),
      olvas: haladasTar.olvas,
      beolvaszt: (h) => haladasTar.modosit((x) => fesul(x, h)),
      aktiv,
    });
    if (e && aktiv())
      allapotTar.modosit(() => ({ utolso: Date.now(), hiba: null, lenyomat: lenyomat(e.feltoltve), hibasFajlok: e.hibasFajlok }));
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
