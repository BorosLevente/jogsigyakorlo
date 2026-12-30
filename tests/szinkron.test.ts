import { describe, expect, it } from 'vitest';
import { adatFajl, adatFajlOlvas, haladasOlvas, kanonikus, lenyomat } from '../src/logika/adatfajl';
import { base64, githubApi, jsonBajt, kapcsolatHiba } from '../src/logika/github';
import { fesul, kerdesValasz, leckeJeloles, uresHaladas, vizsgaRogzites, type Haladas } from '../src/logika/haladas';
import { szinkronizal } from '../src/logika/szinkron';

const T0 = new Date(2027, 0, 10, 15, 0).getTime();
const TOKEN = 'proba';

/** A GitHub API használt részének utánzata, valódi állapotkódokkal. */
function hamisGithub({ privat = true } = {}) {
  const fajlok = new Map<string, { sha: string; adat: string }>();
  let n = 0;
  const irasok: string[] = [];
  let kozbeszolas: (() => void) | undefined;
  let kod: [number, Record<string, string>?] | null = null;
  const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status });
  const tesz = (ut: string, adat: string) => void fajlok.set(ut, { sha: `sha${++n}`, adat });
  const lekeres = (async (url: string, o: RequestInit = {}) => {
    if (kod) return new Response('{}', { status: kod[0], headers: kod[1] });
    if ((o.headers as Record<string, string>).Authorization !== `Bearer ${TOKEN}`) return json({}, 401);
    const ut = url.replace('https://api.github.com/repos/en/adat', '');
    if (ut === '') return json({ private: privat });
    if (ut.startsWith('/git/trees/')) {
      if (!fajlok.size) return json({}, 409);
      return json({ tree: [{ path: 'progress', type: 'tree', sha: 'x' }, ...[...fajlok].map(([path, f]) => ({ path, sha: f.sha, size: f.adat.length, type: 'blob' }))] });
    }
    if (ut.startsWith('/git/blobs/')) return new Response([...fajlok.values()].find((f) => f.sha === ut.slice(11))!.adat);
    const nev = ut.replace('/contents/', '');
    const { content, sha } = JSON.parse(o.body as string) as { content: string; sha?: string };
    kozbeszolas?.();
    kozbeszolas = undefined;
    if (fajlok.get(nev)?.sha !== sha) return json({}, sha ? 409 : 422);
    tesz(nev, new TextDecoder().decode(Uint8Array.from(atob(content), (c) => c.charCodeAt(0))));
    irasok.push(nev);
    return json({}, 201);
  }) as typeof fetch;
  return { fajlok, irasok, tesz, lekeres, kozbe: (f: () => void) => (kozbeszolas = f), hibazik: (k: typeof kod) => (kod = k) };
}

function eszkoz(gh: ReturnType<typeof hamisGithub>, nev: string, h: Haladas = uresHaladas(), token = TOKEN) {
  const e = {
    h,
    aktiv: true,
    szinkron: () => szinkronizal({
      api: githubApi({ token, repo: 'en/adat' }, gh.lekeres), eszkoz: nev, olvas: () => e.h, beolvaszt: (x) => void (e.h = fesul(e.h, x)), aktiv: () => e.aktiv,
    }),
  };
  return e;
}

describe('szinkron', () => {
  it('két eszköz saját fájlba ír, és ugyanoda jut', async () => {
    const gh = hamisGithub();
    const telefon = eszkoz(gh, 'telefon-1', kerdesValasz(uresHaladas(), 'x', false, T0));
    const gep = eszkoz(gh, 'gep-1', leckeJeloles(kerdesValasz(uresHaladas(), 'y', true, T0), 'l', true, T0));
    await telefon.szinkron();
    await gep.szinkron();
    await telefon.szinkron();
    expect([...gh.fajlok.keys()].sort()).toEqual(['progress/gep-1.json', 'progress/telefon-1.json']);
    expect(Object.keys(telefon.h.kerdesek).sort()).toEqual(['x', 'y']);
    expect(kanonikus(telefon.h)).toBe(kanonikus(gep.h));
    const db = gh.irasok.length;
    await gep.szinkron();
    await telefon.szinkron();
    expect(gh.irasok).toHaveLength(db);
  });
  it('offline gyűjtött változások később összeérnek', async () => {
    const gh = hamisGithub();
    const a = eszkoz(gh, 'a-1', kerdesValasz(uresHaladas(), 'x', false, T0));
    const b = eszkoz(gh, 'b-1');
    await a.szinkron();
    await b.szinkron();
    a.h = kerdesValasz(a.h, 'csak-a', true, T0 + 1);
    b.h = kerdesValasz(b.h, 'x', true, T0 + 2);
    await b.szinkron();
    await a.szinkron();
    expect(a.h.kerdesek.x.utolso).toBe(T0 + 2);
    expect(a.h.kerdesek['csak-a']).toBeDefined();
  });
  it('ütközésnél újraolvas, és semmi nem vész el', async () => {
    const gh = hamisGithub();
    const a = eszkoz(gh, 'a-1', kerdesValasz(uresHaladas(), 'x', false, T0));
    gh.kozbe(() => gh.tesz('progress/a-1.json', JSON.stringify(adatFajl(kerdesValasz(uresHaladas(), 'masik-lap', true, T0)))));
    await a.szinkron();
    const fent = adatFajlOlvas(gh.fajlok.get('progress/a-1.json')!.adat);
    expect(Object.keys(fent.kerdesek).sort()).toEqual(['masik-lap', 'x']);
  });
  it('sérült idegen fájlt kihagy és nem ír felül', async () => {
    const gh = hamisGithub();
    gh.tesz('progress/rossz-1.json', '{"hopp"');
    gh.tesz('konyv.pdf', 'pdf');
    const e = await eszkoz(gh, 'a-1', kerdesValasz(uresHaladas(), 'x', false, T0)).szinkron();
    expect(e?.hibasFajlok).toEqual(['progress/rossz-1.json']);
    expect(gh.fajlok.get('progress/rossz-1.json')!.adat).toBe('{"hopp"');
    expect(gh.irasok).toEqual(['progress/a-1.json']);
  });
  it('első kapcsolódáskor üres haladást is feltölt, de csak egyszer', async () => {
    const gh = hamisGithub();
    const a = eszkoz(gh, 'a-1');
    await a.szinkron();
    await a.szinkron();
    expect(gh.irasok).toEqual(['progress/a-1.json']);
  });
  it('token törlése után nem ír', async () => {
    const gh = hamisGithub();
    const b = eszkoz(gh, 'b-1', kerdesValasz(uresHaladas(), 'x', false, T0));
    b.aktiv = false;
    expect(await b.szinkron()).toBeNull();
    expect(gh.irasok).toEqual([]);
  });
  it('nyilvános repóba nem ír', async () => {
    const gh = hamisGithub({ privat: false });
    await expect(eszkoz(gh, 'a-1', kerdesValasz(uresHaladas(), 'x', false, T0)).szinkron()).rejects.toMatchObject({ fajta: 'nyilvanos' });
    expect(gh.irasok).toEqual([]);
  });
});

describe('hibaüzenetek', () => {
  it('lejárt token', async () => {
    const e = eszkoz(hamisGithub(), 'a-1', uresHaladas(), 'lejart').szinkron();
    await expect(e).rejects.toMatchObject({ fajta: 'token', message: expect.stringContaining('A token lejárt') });
  });
  it.each([[403, {}, 'jog'], [403, { 'x-ratelimit-remaining': '0' }, 'korlat'], [429, {}, 'korlat'], [404, {}, 'nincs'], [500, {}, 'egyeb']])('%i %o → %s', async (kod, fej, fajta) => {
    const gh = hamisGithub();
    gh.hibazik([kod, fej as Record<string, string>]);
    await expect(eszkoz(gh, 'a-1').szinkron()).rejects.toMatchObject({ fajta });
  });
  it('nincs internet', async () => {
    const api = githubApi({ token: TOKEN, repo: 'en/adat' }, () => Promise.reject(new TypeError('Failed to fetch')));
    await expect(api.ellenoriz()).rejects.toMatchObject({ fajta: 'halozat' });
  });
  it('csak fine-grained tokent fogad el', () => {
    expect(kapcsolatHiba({ token: 'github_pat_x', repo: 'en/adat' })).toBeNull();
    expect(kapcsolatHiba({ token: 'ghp_x', repo: 'en/adat' })).toMatch(/fine-grained/);
    expect(kapcsolatHiba({ token: '', repo: 'en/adat' })).toMatch(/fine-grained/);
    expect(kapcsolatHiba({ token: 'github_pat_x', repo: 'adat' })).toMatch(/felhasználónév/);
  });
});

describe('export és import', () => {
  const vizsga = { id: 'v', kezdet: T0, vege: T0 + 1, pont: 65, maxPont: 75, sikeres: true, temak: [{ tema: 'a', helyes: 1, osszes: 1, pont: 65, maxPont: 75 }] };
  const h = vizsgaRogzites(leckeJeloles(kerdesValasz(uresHaladas(), 'x', false, T0), 'l', true, T0), vizsga, [], T0);
  it('oda-vissza ugyanaz', () => expect(adatFajlOlvas(JSON.stringify(adatFajl(h)))).toEqual(h));
  it('hibás fájlt egészében elutasít', () => {
    for (const rossz of ['', '[]', '{}', '{"tipus":"jogsigyakorlo-haladas"}']) expect(() => adatFajlOlvas(rossz)).toThrow();
    expect(() => haladasOlvas({ ...h, verzio: 2 })).toThrow();
    expect(() => haladasOlvas({ ...h, kerdesek: { x: { ...h.kerdesek.x, doboz: 9 } } })).toThrow();
    expect(() => haladasOlvas({ ...h, vizsgak: [{ id: 'v' }] })).toThrow();
  });
  it('a lenyomat a sorrendtől nem függ, a tartalomtól igen', () => {
    const a = kerdesValasz(kerdesValasz(uresHaladas(), 'x', true, T0), 'y', true, T0);
    const b = kerdesValasz(kerdesValasz(uresHaladas(), 'y', true, T0), 'x', true, T0);
    expect(lenyomat(a)).toBe(lenyomat(b));
    expect(lenyomat(a)).not.toBe(lenyomat(h));
  });
  it('ékezetes és hosszú szöveg is ép marad base64-ben', () => {
    const s = 'árvíztűrő '.repeat(5000);
    expect(new TextDecoder().decode(Uint8Array.from(atob(base64(jsonBajt(s))), (c) => c.charCodeAt(0)))).toBe(JSON.stringify(s));
  });
});
