/** A privát adatrepó elérése közvetlenül a böngészőből, a GitHub REST API-n. */
export type HibaFajta = 'halozat' | 'token' | 'jog' | 'nincs' | 'nyilvanos' | 'korlat' | 'utkozes' | 'egyeb';

const UZENET: Record<HibaFajta, string> = {
  halozat: 'Nem érhető el a GitHub. A haladásod ezen az eszközön megvan, és később feltöltjük.',
  token: 'A token lejárt, visszavontad, vagy hibásan van beírva. Készíts új tokent, és add meg a Beállításokban. A haladásod ezen az eszközön megvan.',
  jog: 'A tokennek nincs írási joga. A GitHubon a token engedélyeinél a Contents legyen „Read and write”.',
  nincs: 'Nem található a repó, vagy a token nem fér hozzá. Ellenőrizd a repó nevét, és hogy a tokennél ezt a repót választottad-e ki.',
  nyilvanos: 'Ez a repó nyilvános, ezért nem használjuk. A haladásodhoz és az anyagaidhoz privát repó kell.',
  korlat: 'A GitHub most nem fogad több kérést. Várj egy kicsit, később újra megpróbáljuk.',
  utkozes: 'Közben megváltozott a feltöltött fájl. Próbáld újra.',
  egyeb: 'A GitHub váratlan hibát jelzett. Próbáld újra később.',
};

export class GithubHiba extends Error {
  constructor(readonly fajta: HibaFajta) {
    super(UZENET[fajta]);
  }
}
export const hibaSzoveg = (e: unknown) => (e instanceof GithubHiba ? e.message : UZENET.egyeb);

export interface Kapcsolat { token: string; repo: string }
export interface TavoliFajl { path: string; sha: string; size: number }

export const jsonBajt = (x: unknown) => new TextEncoder().encode(JSON.stringify(x));
export function base64(bajtok: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bajtok.length; i += 8192) s += String.fromCharCode(...bajtok.subarray(i, i + 8192));
  return btoa(s);
}

/** Beírás ellenőrzése; hibánál magyar üzenetet ad vissza. */
export function kapcsolatHiba({ token, repo }: Kapcsolat): string | null {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return 'A repót így írd be: felhasználónév/repónév.';
  if (/^gh[pousr]_/.test(token)) return 'Ez nem fine-grained token. A régi típusú token az összes repódhoz hozzáférhet, ezért itt nem használható.';
  if (!/^github_pat_\w+$/.test(token)) return 'Ez nem fine-grained token. Az ilyen token így kezdődik: github_pat_';
  return null;
}

export function githubApi({ token, repo }: Kapcsolat, lekeres: typeof fetch = (...a) => fetch(...a)) {
  async function keres(ut: string, opciok: RequestInit = {}, accept = 'application/vnd.github+json', ido = 30_000): Promise<Response> {
    let v: Response;
    try {
      v = await lekeres(`https://api.github.com/repos/${repo}${ut}`, {
        ...opciok,
        cache: 'no-store',
        signal: AbortSignal.timeout(ido),
        headers: { Authorization: `Bearer ${token}`, Accept: accept, ...(opciok.body ? { 'Content-Type': 'application/json' } : {}) },
      });
    } catch {
      throw new GithubHiba('halozat');
    }
    if (v.ok) return v;
    if (v.status === 401) throw new GithubHiba('token');
    if (v.status === 429 || (v.status === 403 && (v.headers.get('x-ratelimit-remaining') === '0' || v.headers.has('retry-after')))) throw new GithubHiba('korlat');
    if (v.status === 403) throw new GithubHiba('jog');
    if (v.status === 404) throw new GithubHiba('nincs');
    if (v.status === 409 || v.status === 422) throw new GithubHiba('utkozes');
    throw new GithubHiba('egyeb');
  }

  return {
    /** Nyilvános repóba semmit nem írunk. */
    async ellenoriz(): Promise<void> {
      const r = (await (await keres('')).json()) as { private?: boolean };
      if (r.private !== true) throw new GithubHiba('nyilvanos');
    },
    async fajlok(): Promise<TavoliFajl[]> {
      try {
        const r = (await (await keres('/git/trees/HEAD?recursive=1')).json()) as { tree: (TavoliFajl & { type: string })[] };
        return r.tree.filter((f) => f.type === 'blob').map(({ path, sha, size }) => ({ path, sha, size }));
      } catch (e) {
        // Frissen létrehozott, teljesen üres repónál a GitHub 409-et ad.
        if (e instanceof GithubHiba && e.fajta === 'utkozes') return [];
        throw e;
      }
    },
    async letolt(sha: string, ido = 30_000): Promise<Blob> {
      const v = await keres(`/git/blobs/${sha}`, {}, 'application/vnd.github.raw+json', ido);
      try {
        return await v.blob();
      } catch {
        throw new GithubHiba('halozat');
      }
    },
    async ir(ut: string, adat: unknown, sha: string | undefined, uzenet: string): Promise<void> {
      await keres(`/contents/${ut}`, { method: 'PUT', body: JSON.stringify({ message: uzenet, content: base64(jsonBajt(adat)), sha }) });
    },
  };
}
export type GithubApi = ReturnType<typeof githubApi>;
