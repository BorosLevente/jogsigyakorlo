import { useMemo, useState, type FormEvent } from 'react';
import { marked } from 'marked';
import { Link } from 'react-router-dom';
import utmutato from '../../docs/kozos-haladas.md?raw';
import { adatFajl, adatFajlOlvas, lenyomat } from '../logika/adatfajl';
import { kapcsolatHiba } from '../logika/github';
import { fesul } from '../logika/haladas';
import { allapotTar, eszkozTar, haladasTar, kapcsolatTar } from '../logika/tarolo';
import { kapcsolodik, lecsatlakozik, szinkronMost, useSzinkronFut } from '../logika/szinkron-futtato';

const ALAP_REPO = 'BorosLevente/kresz-adat';
const datum = new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium', timeStyle: 'short' });

function KozosHaladas() {
  const kapcsolat = kapcsolatTar.hasznal();
  const allapot = allapotTar.hasznal();
  const haladas = haladasTar.hasznal();
  const fut = useSzinkronFut();
  const [hiba, setHiba] = useState<string | null>(null);
  const varakozik = useMemo(() => lenyomat(haladas) !== allapot.lenyomat, [haladas, allapot.lenyomat]);

  function ment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const urlap = e.currentTarget;
    const adat = new FormData(urlap);
    const k = { token: String(adat.get('token')).trim(), repo: String(adat.get('repo')).trim() };
    const h = kapcsolatHiba(k);
    setHiba(h);
    if (h) return;
    (urlap.elements.namedItem('token') as HTMLInputElement).value = '';
    void kapcsolodik(k);
  }

  return (
    <section className="kartya">
      <h2>Közös haladás telefonon és gépen</h2>
      {kapcsolat ? (
        <div role="status">
          <p>Repó: <strong>{kapcsolat.repo}</strong><br />Ez az eszköz: {eszkozTar.olvas()}</p>
          {fut ? <p>Szinkronizálás…</p>
            : allapot.hiba ? <p className="figyelem">{allapot.hiba.uzenet}</p>
            : allapot.utolso !== null && <p className={varakozik ? '' : 'jo'}>{varakozik ? 'Van új haladás, ami feltöltésre vár.' : '✓ Minden szinkronban van.'}</p>}
          {allapot.utolso !== null && <p className="halvany">Utolsó sikeres szinkron: {datum.format(allapot.utolso)}</p>}
          {allapot.hibasFajlok.length > 0 && <p className="figyelem">Ezt a fájlt nem tudtuk beolvasni, ezért kihagytuk: {allapot.hibasFajlok.join(', ')}</p>}
        </div>
      ) : (
        <p>Token nélkül is minden működik, de a haladásod csak ezen az eszközön van meg. Ha megadsz egy tokent, a telefonod és a géped közös haladást használ.</p>
      )}
      {kapcsolat && (
        <div className="gombsor">
          <button className="gomb" disabled={fut} onClick={() => void szinkronMost()}>Szinkronizálás most</button>
          <button className="gomb masodlagos" onClick={lecsatlakozik}>Token törlése erről az eszközről</button>
        </div>
      )}
      {(!kapcsolat || (allapot.hiba && !fut && allapot.hiba.fajta !== 'halozat')) && (
        <form className="urlap" onSubmit={ment}>
          <label>Privát repó<input name="repo" defaultValue={kapcsolat?.repo ?? ALAP_REPO} autoCapitalize="off" autoCorrect="off" spellCheck={false} required /></label>
          <label>Fine-grained token<input name="token" type="password" autoComplete="off" placeholder="github_pat_…" required /></label>
          <p className="halvany">A token csak ebben a böngészőben tárolódik, titkosítás nélkül. Közös vagy idegen gépen ne add meg.</p>
          {hiba && <p className="figyelem" role="alert">{hiba}</p>}
          <div className="gombsor"><button className="gomb">Mentés és szinkronizálás</button></div>
        </form>
      )}
      <p><Link to="/utmutato">Útmutató a repó és a token elkészítéséhez</Link></p>
    </section>
  );
}

function ExportImport() {
  const [uzenet, setUzenet] = useState<{ jo: boolean; szoveg: string } | null>(null);

  function exportal() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(adatFajl(haladasTar.olvas()))], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `jogsigyakorlo-haladas-${new Date().toLocaleDateString('sv-SE')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  async function importal(fajl: File) {
    try {
      const uj = adatFajlOlvas(await fajl.text());
      haladasTar.modosit((h) => fesul(h, uj));
      setUzenet({ jo: true, szoveg: `Beolvasva: ${Object.keys(uj.kerdesek).length} kérdés, ${Object.keys(uj.tablak).length} tábla, ${uj.vizsgak.length} próbavizsga. A mostani haladásod is megmaradt.` });
    } catch {
      setUzenet({ jo: false, szoveg: 'Ez a fájl sérült, vagy nem a Jogsigyakorló mentette. Semmi nem változott.' });
    }
  }

  return (
    <section className="kartya">
      <h2>Mentés és visszatöltés fájlból</h2>
      <p>A fájlban csak a haladásod van, a token nem. Visszatöltéskor a fájl és a mostani haladásod összeadódik.</p>
      <div className="gombsor"><button className="gomb masodlagos" onClick={exportal}>Haladás mentése fájlba</button></div>
      <div className="urlap">
        <label>Visszatöltés fájlból
          <input type="file" accept=".json,application/json" onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void importal(f);
          }} />
        </label>
      </div>
      {uzenet && <p role="status" className={uzenet.jo ? 'jo' : 'figyelem'}>{uzenet.szoveg}</p>}
    </section>
  );
}

export const Beallitasok = () => <><h1>Beállítások</h1><KozosHaladas /><ExportImport /></>;

export function Utmutato() {
  // Saját, a buildbe kerülő szöveg, ezért biztonságos HTML-ként beilleszteni.
  const html = useMemo(() => marked.parse(utmutato.replace(/^# .*\n/, ''), { async: false }) as string, []);
  return (
    <>
      <p><Link to="/beallitasok">← Beállítások</Link></p>
      <h1>Útmutató a közös haladáshoz</h1>
      <div className="kartya lecke" dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
