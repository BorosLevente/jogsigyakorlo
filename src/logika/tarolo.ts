import { useSyncExternalStore } from 'react';
import { uresHaladas, type Haladas } from './haladas';
import type { FolyoVizsga } from './vizsga';

const KULCS = { haladas: 'kresz.haladas', vizsga: 'kresz.vizsga', tema: 'kresz.megjelenes' } as const;

/** localStorage-ban tárolt érték, amelyet a React figyel, és a többi megnyitott lap is követ. */
function tarolt<T>(kulcs: string, alap: () => T, ervenyes: (x: unknown) => boolean) {
  const figyelok = new Set<() => void>();
  let nyers: string | null | undefined;
  let ertek: T = alap();
  // Ha a tárhely nem érhető el (pl. privát mód vagy betelt), a memóriában megy tovább.
  let csakMemoria = false;

  function olvas(): T {
    if (csakMemoria) return ertek;
    let friss: string | null;
    try {
      friss = localStorage.getItem(kulcs);
    } catch {
      csakMemoria = true;
      return ertek;
    }
    if (friss !== nyers) {
      nyers = friss;
      ertek = alap();
      if (friss !== null) {
        try {
          const x: unknown = JSON.parse(friss);
          if (!ervenyes(x)) throw new Error('ismeretlen formátum');
          ertek = x as T;
        } catch {
          // A sérült adatot félretesszük, nem írjuk felül nyomtalanul.
          try {
            localStorage.setItem(`${kulcs}.serult`, friss);
          } catch {
            /* nincs hely */
          }
        }
      }
    }
    return ertek;
  }

  function ir(uj: T) {
    ertek = uj;
    if (!csakMemoria) {
      try {
        const s = JSON.stringify(uj);
        localStorage.setItem(kulcs, s);
        nyers = s;
      } catch {
        csakMemoria = true;
      }
    }
    figyelok.forEach((f) => f());
  }

  if (typeof window !== 'undefined')
    window.addEventListener('storage', (e) => {
      if (e.key === kulcs || e.key === null) figyelok.forEach((f) => f());
    });

  const feliratkozas = (f: () => void) => {
    figyelok.add(f);
    return () => void figyelok.delete(f);
  };
  return {
    olvas,
    /** Mindig a legfrissebb tárolt értékből indul ki, így két lap nem törli egymás munkáját. */
    modosit: (f: (elozo: T) => T) => ir(f(olvas())),
    hasznal: () => useSyncExternalStore(feliratkozas, olvas),
  };
}

const objektum = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export const haladasTar = tarolt<Haladas>(
  KULCS.haladas,
  uresHaladas,
  (x) => objektum(x) && x.verzio === 1 && [x.kerdesek, x.tablak, x.leckek].every(objektum) && Array.isArray(x.vizsgak),
);
export const vizsgaTar = tarolt<FolyoVizsga | null>(
  KULCS.vizsga,
  () => null,
  (x) => x === null || (objektum(x) && typeof x.hatarido === 'number' && Array.isArray(x.kerdesek) && Array.isArray(x.valaszok)),
);
export type Megjelenes = 'rendszer' | 'vilagos' | 'sotet';
export const megjelenesTar = tarolt<Megjelenes>(KULCS.tema, () => 'rendszer', (x) => ['rendszer', 'vilagos', 'sotet'].includes(x as string));
