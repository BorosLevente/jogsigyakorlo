import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { Elsosegely as Tartalom } from '../tartalom/sema';
import { ELSOSEGELY } from '../tartalom';
import { leckeJeloles, tablaValasz } from '../logika/haladas';
import { kever } from '../logika/kever';
import { esedekesE } from '../logika/leitner';
import { haladasTar } from '../logika/tarolo';

// A haladás a meglévő táblakártya- és leckerekordokba kerül elsosegely- előtaggal,
// így a mentett adat és a szinkron formátuma változatlan.
type Tetel = Tartalom['tetelek'][number];
type Sorozat = Tetel['sorozat'];
const SOROZATOK: [Sorozat, string][] = [['A', '„A” tételek'], ['B', '„B” tételek'], ['gyakorló', 'Gyakorló kártyák (nem hivatalos)']];

const Figyelmeztetes = () => (
  <p className="figyelem">Vészhelyzetben hívd a 112-t. Ez az oldal tanuláshoz készült, a tanfolyamot és a gyakorlást nem helyettesíti.</p>
);

function Forras({ idk, ellenorizve }: { idk: string[]; ellenorizve: string }) {
  return (
    <div className="halvany">
      Forrás:
      <ul>
        {ELSOSEGELY.forrasok.filter((f) => idk.includes(f.id)).map((f) => (
          <li key={f.id}><a href={f.url} target="_blank" rel="noreferrer">{f.cim}</a></li>
        ))}
      </ul>
      Ellenőrizve: {ellenorizve}
    </div>
  );
}

const Pontok = ({ t }: { t: Tetel }) => (
  <>
    <ul className="lepesek">{t.pontok.map((p) => <li key={p}>{p}</li>)}</ul>
    <Forras idk={t.forrasok} ellenorizve={t.ellenorizve} />
  </>
);

export function Elsosegely() {
  const [parameterek] = useSearchParams();
  const h = haladasTar.hasznal();
  const esedekes = (lapok: Tetel[]) => lapok.filter((t) => esedekesE(h.tablak[t.id], Date.now()));
  const [pakli, setPakli] = useState<Tetel[] | null>(() => {
    const mai = parameterek.get('mod') === 'mai' ? kever(esedekes(ELSOSEGELY.tetelek)) : [];
    return mai.length ? mai : null;
  });
  const [index, setIndex] = useState(0);
  const [fordult, setFordult] = useState(false);
  const [tudott, setTudott] = useState(0);
  const indit = (lapok: Tetel[]) => {
    setPakli(kever(lapok));
    setIndex(0);
    setFordult(false);
    setTudott(0);
  };

  if (pakli && index >= pakli.length)
    return (
      <section className="kartya eredmeny">
        <h1>Kész</h1>
        <p className="nagy">{tudott}/{pakli.length} kártya megvolt</p>
        <button className="gomb" onClick={() => setPakli(null)}>Vissza az elsősegélyhez</button>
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
          <h1>{t.cim}</h1>
          {fordult ? <div className="hatlap"><Pontok t={t} /></div> : <p className="halvany">Mondd el, mit tennél, aztán fordítsd meg.</p>}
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
      <h1>Elsősegély</h1>
      <Figyelmeztetes />
      <section className="kartya">
        <h2>Gyakorlatok lépésenként</h2>
        <ul className="lista valaszthato">
          {ELSOSEGELY.gyakorlatok.map((g) => (
            <li key={g.id}>
              <Link to={`/elsosegely/${g.id}`} className="sor">
                <span>{g.cim}</span>
                {h.leckek[g.id]?.kesz && <span className="jo">✓ megy</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {SOROZATOK.map(([sorozat, cim]) => {
        const lapok = ELSOSEGELY.tetelek.filter((t) => t.sorozat === sorozat);
        const mai = esedekes(lapok);
        return (
          <section key={sorozat} className="kartya">
            <h2>{cim}</h2>
            {lapok.length === 0 ? (
              <p>Még nincs feltöltve. Ide a vizsgádhoz kapott tételsor kerül, ha elküldöd.</p>
            ) : (
              <>
                <p className="halvany">{lapok.length} kártya · {mai.length} mai ismétlés</p>
                <div className="gombsor">
                  <button className="gomb" onClick={() => indit(lapok)}>Mind átnézése ({lapok.length})</button>
                  {mai.length > 0 && <button className="gomb masodlagos" onClick={() => indit(mai)}>Mai ismétlés ({mai.length})</button>}
                </div>
                {lapok.map((t) => <details key={t.id} className="hiba"><summary>{t.cim}</summary><Pontok t={t} /></details>)}
              </>
            )}
          </section>
        );
      })}
    </>
  );
}

export function Gyakorlat() {
  const { id } = useParams();
  const h = haladasTar.hasznal();
  const [lepes, setLepes] = useState<number | null>(null);
  const g = ELSOSEGELY.gyakorlatok.find((x) => x.id === id);
  if (!g) return <><h1>Nincs ilyen gyakorlat</h1><p><Link to="/elsosegely">Vissza az elsősegélyhez</Link></p></>;
  const kesz = !!h.leckek[g.id]?.kesz;

  if (lepes !== null) {
    const l = g.lepesek[lepes];
    const utolso = lepes === g.lepesek.length - 1;
    return (
      <section>
        <div className="sor allapot"><span>{g.cim} · {lepes + 1}/{g.lepesek.length}</span><button className="csendes" onClick={() => setLepes(null)}>Kilépés</button></div>
        <progress max={g.lepesek.length} value={lepes + 1} aria-label="Lépések" />
        <div className="kartya lepes" aria-live="polite">
          <h1>{l.cim}</h1>
          <p>{l.teendo}</p>
        </div>
        <div className="gombsor leptetes">
          <button className="gomb masodlagos" disabled={lepes === 0} onClick={() => setLepes(lepes - 1)}>Előző</button>
          <button className="gomb" onClick={() => setLepes(utolso ? null : lepes + 1)}>{utolso ? 'Befejezés' : 'Következő'}</button>
        </div>
      </section>
    );
  }

  return (
    <article>
      <p><Link to="/elsosegely">← Elsősegély</Link></p>
      <h1>{g.cim}</h1>
      <Figyelmeztetes />
      <section className="kartya">
        <h2>Mikor?</h2>
        <p>{g.mikor}</p>
        <button className="gomb" onClick={() => setLepes(0)}>Végigvezetés lépésenként</button>
      </section>
      <section className="kartya">
        <h2>Lépések</h2>
        <ol className="lepesek">{g.lepesek.map((l) => <li key={l.cim}><strong>{/[?!.]$/.test(l.cim) ? l.cim : `${l.cim}.`}</strong> {l.teendo}</li>)}</ol>
        <h2>Tipikus hibák</h2>
        <ul className="lepesek">{g.hibak.map((x) => <li key={x}>{x}</li>)}</ul>
        <Forras idk={g.forrasok} ellenorizve={g.ellenorizve} />
      </section>
      <button className={kesz ? 'gomb kesz' : 'gomb'} aria-pressed={kesz} onClick={() => haladasTar.modosit((x) => leckeJeloles(x, g.id, !kesz, Date.now()))}>
        {kesz ? '✓ Megy (visszavonás)' : 'Már megy'}
      </button>
    </article>
  );
}
