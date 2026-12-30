import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { githubApi, hibaSzoveg, type Kapcsolat, type TavoliFajl } from '../logika/github';
import { kapcsolatTar } from '../logika/tarolo';

const meret = (b: number) => (b < 1_000_000 ? `${Math.max(1, Math.round(b / 1000))} kB` : `${(b / 1_000_000).toFixed(1).replace('.', ',')} MB`);
const MAX = 100_000_000;

function Pdf({ fajl, kapcsolat }: { fajl: TavoliFajl; kapcsolat: Kapcsolat }) {
  const [url, setUrl] = useState<string | null>(null);
  const [tolt, setTolt] = useState(false);
  const [hiba, setHiba] = useState<string | null>(null);
  const el = useRef(true);
  useEffect(() => {
    el.current = true;
    return () => void (el.current = false);
  }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const nev = fajl.path.split('/').at(-1)!;
  const mappa = fajl.path.slice(0, -nev.length - 1);

  async function letolt() {
    setTolt(true);
    setHiba(null);
    try {
      const b = await githubApi(kapcsolat).letolt(fajl.sha, 300_000);
      if (el.current) setUrl(URL.createObjectURL(new Blob([b], { type: 'application/pdf' })));
    } catch (e) {
      if (el.current) setHiba(hibaSzoveg(e));
    }
    if (el.current) setTolt(false);
  }

  return (
    <li>
      <div className="sor anyag">
        <span>{nev}<br /><span className="halvany">{mappa && `${mappa} · `}{meret(fajl.size)}</span></span>
        <div className="gombsor">
          {url ? (
            <>
              <a className="gomb" href={url} target="_blank" rel="noreferrer">Megnyitás</a>
              <a className="gomb masodlagos" href={url} download={nev}>Mentés</a>
            </>
          ) : fajl.size > MAX ? <span className="halvany">100 MB felett innen nem nyitható meg</span>
            : <button className="gomb masodlagos" disabled={tolt} onClick={() => void letolt()} aria-label={`${nev} letöltése`}>{tolt ? 'Letöltés…' : 'Letöltés'}</button>}
        </div>
      </div>
      {hiba && <p className="figyelem" role="alert">{hiba}</p>}
    </li>
  );
}

export function Anyagaim() {
  const kapcsolat = kapcsolatTar.hasznal();
  const [lista, setLista] = useState<TavoliFajl[] | null>(null);
  const [hiba, setHiba] = useState<string | null>(null);
  const [kor, setKor] = useState(0);

  useEffect(() => {
    if (!kapcsolat) return;
    let el = true;
    setLista(null);
    setHiba(null);
    const api = githubApi(kapcsolat);
    api.ellenoriz().then(api.fajlok).then(
      (f) => el && setLista(f.filter((x) => /\.pdf$/i.test(x.path)).sort((a, b) => a.path.localeCompare(b.path, 'hu'))),
      (e) => el && setHiba(hibaSzoveg(e)),
    );
    return () => void (el = false);
  }, [kapcsolat, kor]);

  return (
    <>
      <h1>Anyagaim</h1>
      <section className="kartya">
        {!kapcsolat ? (
          <>
            <p>Itt jelennek meg a privát repódba feltöltött PDF-ek. Ehhez előbb add meg a tokent.</p>
            <div className="gombsor"><Link className="gomb" to="/beallitasok">Beállítások</Link></div>
          </>
        ) : hiba ? (
          <>
            <p className="figyelem" role="alert">{hiba}</p>
            <div className="gombsor"><button className="gomb masodlagos" onClick={() => setKor(kor + 1)}>Újra</button></div>
          </>
        ) : !lista ? <p role="status">Betöltés…</p>
          : lista.length === 0 ? <p>Még nincs PDF a(z) {kapcsolat.repo} repóban. <a href={`https://github.com/${kapcsolat.repo}`} target="_blank" rel="noreferrer">A repó megnyitása a GitHubon</a></p>
          : <ul className="lista">{lista.map((f) => <Pdf key={f.path + f.sha} fajl={f} kapcsolat={kapcsolat} />)}</ul>}
      </section>
      <p className="halvany">A PDF-ek megnyitásához internet kell. A nyilvános oldalra nem kerülnek fel.</p>
    </>
  );
}
