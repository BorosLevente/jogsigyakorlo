import { adatFajl, adatFajlOlvas, kanonikus } from './adatfajl';
import { GithubHiba, type GithubApi } from './github';
import { uresHaladas, type Haladas } from './haladas';

export interface SzinkronBe {
  api: Pick<GithubApi, 'ellenoriz' | 'fajlok' | 'letolt' | 'ir'>;
  eszkoz: string;
  olvas: () => Haladas;
  /** A letöltött haladást a helyibe fésüli. */
  beolvaszt: (h: Haladas) => void;
  /** Hamis, ha közben törölték vagy lecserélték a tokent: ekkor már semmit nem írunk. */
  aktiv: () => boolean;
}
export interface SzinkronKi { feltoltve: Haladas; hibasFajlok: string[] }

/** Letölti a többi eszköz fájljait, összefésül, majd csak a saját eszköz fájlját írja. */
export async function szinkronizal({ api, eszkoz, olvas, beolvaszt, aktiv }: SzinkronBe): Promise<SzinkronKi | null> {
  const sajatUt = `progress/${eszkoz}.json`;
  const kesz = new Map<string, Haladas>();
  await api.ellenoriz();
  for (let proba = 1; ; proba++) {
    const fajlok = (await api.fajlok()).filter((f) => /^progress\/[^/]+\.json$/.test(f.path));
    const hibasFajlok: string[] = [];
    for (const f of fajlok) {
      if (kesz.has(f.sha)) continue;
      const szoveg = await (await api.letolt(f.sha)).text();
      try {
        kesz.set(f.sha, adatFajlOlvas(szoveg));
      } catch {
        hibasFajlok.push(f.path);
      }
    }
    if (!aktiv()) return null;
    for (const f of fajlok) {
      const h = kesz.get(f.sha);
      if (h) beolvaszt(h);
    }
    const sajat = fajlok.find((f) => f.path === sajatUt);
    const jelen = olvas();
    const fent = (sajat && kesz.get(sajat.sha)) ?? uresHaladas();
    // Az első alkalommal üres haladást is feltöltünk: így derül ki, hogy a tokennek van-e írási joga.
    if (sajat && kanonikus(fent) === kanonikus(jelen)) return { feltoltve: jelen, hibasFajlok };
    try {
      await api.ir(sajatUt, adatFajl(jelen), sajat?.sha, `haladás: ${eszkoz}`);
      return { feltoltve: jelen, hibasFajlok };
    } catch (e) {
      // Másik eszköz vagy lap épp most írt: újraolvasás után újra próbáljuk.
      if (!(e instanceof GithubHiba) || e.fajta !== 'utkozes' || proba === 3) throw e;
    }
    if (!aktiv()) return null;
  }
}
