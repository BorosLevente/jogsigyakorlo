import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Tabla } from '../tartalom/sema';
import { TABLAK } from '../tartalom';
import { tablaValasz } from '../logika/haladas';
import { kever } from '../logika/kever';
import { esedekesE } from '../logika/leitner';
import { haladasTar } from '../logika/tarolo';

const CSOPORTOK = [...new Set(TABLAK.map((t) => t.csoport))];

export function Tablak() {
  const [parameterek] = useSearchParams();
  const h = haladasTar.hasznal();
  const [csoport, setCsoport] = useState<string>('');
  const [csakMai, setCsakMai] = useState(parameterek.get('mod') === 'mai');
  const [pakli, setPakli] = useState<Tabla[] | null>(null);
  const [index, setIndex] = useState(0);
  const [fordult, setFordult] = useState(false);
  const [tudott, setTudott] = useState(0);

  const most = Date.now();
  const csoportban = TABLAK.filter((t) => !csoport || t.csoport === csoport);
  // Az ismétlés az esedékes és a még nem látott lapokat adja; az esedékesek jönnek előre.
  const esedekes = csoportban.filter((t) => esedekesE(h.tablak[t.id], most));
  const ujak = csoportban.filter((t) => !h.tablak[t.id]);
  const lista = csakMai ? esedekes : [...esedekes, ...ujak];

  const indit = (lapok: Tabla[]) => {
    setPakli(lapok);
    setIndex(0);
    setFordult(false);
    setTudott(0);
  };

  if (pakli && index >= pakli.length)
    return (
      <section className="kartya eredmeny">
        <h1>Kész</h1>
        <p className="nagy">{tudott}/{pakli.length} tábla megvolt</p>
        <button className="gomb" onClick={() => setPakli(null)}>Vissza a táblákhoz</button>
      </section>
    );

  if (pakli) {
    const t = pakli[index];
    const felel = (tudta: boolean) => {
      haladasTar.modosit((x) => tablaValasz(x, t.id, tudta, Date.now()));
      if (tudta) setTudott((x) => x + 1);
      setFordult(false);
      setIndex(index + 1);
    };
    return (
      <section>
        <div className="sor allapot"><span>{index + 1}/{pakli.length}</span><button className="csendes" onClick={() => setPakli(null)}>Kilépés</button></div>
        <div className="kartya tanulo">
          <img src={t.kep} alt={t.abra === "–" ? "Útburkolati jel" : `KRESZ-jelzés, ${t.abra}. ábra`} className={fordult ? 'kicsi' : ''} />
          {fordult && <Hatlap t={t} />}
        </div>
        {fordult ? (
          <div className="gombsor leptetes">
            <button className="gomb masodlagos" onClick={() => felel(false)}>Nem tudtam</button>
            <button className="gomb" onClick={() => felel(true)}>Tudtam</button>
          </div>
        ) : (
          <button className="gomb szeles" onClick={() => setFordult(true)}>Megfordítás</button>
        )}
      </section>
    );
  }

  return (
    <>
      <h1>Táblák</h1>
      <section className="kartya">
        <label className="mezo">
          Csoport
          <select value={csoport} onChange={(e) => setCsoport(e.target.value)}>
            <option value="">Mind ({TABLAK.length})</option>
            {CSOPORTOK.map((c) => <option key={c} value={c}>{c} ({TABLAK.filter((t) => t.csoport === c).length})</option>)}
          </select>
        </label>
        <label className="valaszto">
          <input type="checkbox" checked={csakMai} onChange={(e) => setCsakMai(e.target.checked)} />
          <span>Csak a mai ismétlések<small>Új táblák nélkül</small></span>
        </label>
        <p className="halvany">{esedekes.length} mai ismétlés · {ujak.length} új tábla</p>
        <div className="gombsor">
          <button className="gomb" disabled={!lista.length} onClick={() => indit(csakMai ? kever(esedekes) : [...kever(esedekes), ...kever(ujak)].slice(0, 20))}>Tanulás ({Math.min(lista.length, csakMai ? Infinity : 20)})</button>
          <button className="gomb masodlagos" onClick={() => indit(kever(csoportban))}>Mind átnézése ({csoportban.length})</button>
        </div>
      </section>
      <section className="tablaracs">
        {csoportban.map((t) => (
          <details key={t.id} className="kartya">
            <summary><img src={t.kep} alt="" loading="lazy" /><span>{t.nev}</span></summary>
            <Hatlap t={t} nevNelkul />
          </details>
        ))}
      </section>
    </>
  );
}

function Hatlap({ t, nevNelkul }: { t: Tabla; nevNelkul?: boolean }) {
  return (
    <div className="hatlap">
      {!nevNelkul && <h2>{t.nev}</h2>}
      <p><strong>Jelentés:</strong> {t.jelentes}</p>
      <p><strong>Hatály:</strong> {t.hataly}</p>
      <p className="halvany">{t.jogszabalyhely}{t.abra !== "–" && `, ${t.abra}. ábra`}</p>
    </div>
  );
}
