export const DOBOZ_NAPOK = [1, 2, 4, 8, 16] as const;
export const UTOLSO_DOBOZ = DOBOZ_NAPOK.length;

export interface Kartya {
  /** 0 = nincs ismétlésben, 1–5 = Leitner-doboz. */
  doboz: number;
  /** Ettől az időponttól (ms) esedékes; 0, ha nincs ismétlésben. */
  esedekes: number;
  utolso: number;
  utolsoJo: boolean;
  jo: number;
  rossz: number;
}

/** A helyi naptár szerint n nappal későbbi nap kezdete (óraátállításkor is helyes). */
export function napKezdete(most: number, plusz = 0): number {
  const d = new Date(most);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + plusz).getTime();
}

export const esedekesE = (k: Kartya | undefined, most: number) => !!k && k.doboz > 0 && k.esedekes <= most;

/**
 * "hiba": csak az elrontott elem kerül ismétlésbe, és az 5. doboz után kikerül belőle (kérdések).
 * "mind": minden elem ismétlésbe kerül és ott is marad (táblakártyák).
 */
export function valaszUtan(elozo: Kartya | undefined, helyes: boolean, most: number, mod: 'hiba' | 'mind'): Kartya {
  const k = elozo ?? { doboz: 0, esedekes: 0, utolso: 0, utolsoJo: false, jo: 0, rossz: 0 };
  const alap = { ...k, utolso: most, utolsoJo: helyes, jo: k.jo + (helyes ? 1 : 0), rossz: k.rossz + (helyes ? 0 : 1) };
  const dobozba = (doboz: number) => ({ ...alap, doboz, esedekes: napKezdete(most, DOBOZ_NAPOK[doboz - 1]) });

  if (!helyes) return dobozba(1);
  if (k.doboz === 0) return mod === 'mind' ? dobozba(2) : alap;
  // Az esedékesség előtti jó válasz nem léptet: különben egy nap alatt végig lehetne futni a dobozokon.
  if (k.esedekes > most) return alap;
  if (k.doboz < UTOLSO_DOBOZ) return dobozba(k.doboz + 1);
  return mod === 'mind' ? dobozba(UTOLSO_DOBOZ) : { ...alap, doboz: 0, esedekes: 0 };
}
