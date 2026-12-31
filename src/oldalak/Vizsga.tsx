import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Kerdes } from '../tartalom/sema';
import { KERDESEK, VIZSGA, temaCim } from '../tartalom';
import { KerdesKep } from '../elemek/KerdesKep';
import { vizsgaDatum, VizsgaSor } from '../elemek/VizsgaSor';
import { vizsgaRogzites } from '../logika/haladas';
import { haladasTar, vizsgaTar } from '../logika/tarolo';
import { ertekel, hatralevoMs, idoSzoveg, lejart, valaszol, vizsgaInditas, type FolyoVizsga, type VizsgaEredmeny } from '../logika/vizsga';

export function Vizsga() {
  const folyo = vizsgaTar.hasznal();
  const [befejezett, setBefejezett] = useState<FolyoVizsga | null>(null);

  const befejez = useCallback(() => {
    const v = vizsgaTar.olvas();
    if (!v) return;
    const most = Date.now();
    haladasTar.modosit((h) => vizsgaRogzites(h, ertekel(v, most), v.kerdesek.map((k, i) => ({ id: k.id, helyes: v.valaszok[i] === k.helyes })), most));
    setBefejezett(v);
    vizsgaTar.modosit(() => null);
    window.scrollTo(0, 0);
  }, []);

  if (folyo) return <Folyo v={folyo} befejez={befejez} />;
  if (befejezett) return <Kiertekeles v={befejezett} ujra={() => setBefejezett(null)} />;
  return <Bevezeto />;
}

function Bevezeto() {
  const vizsgak = [...haladasTar.hasznal().vizsgak].sort((a, b) => b.vege - a.vege);
  const [hiba, setHiba] = useState('');
  const indit = () => {
    try {
      const v = vizsgaInditas(KERDESEK, VIZSGA, Date.now());
      vizsgaTar.modosit((elozo) => elozo ?? v);
    } catch (e) {
      setHiba((e as Error).message);
    }
  };
  return (
    <>
      <h1>Próbavizsga</h1>
      <section className="kartya">
        <ul>
          <li>{VIZSGA.kerdesSzam} kérdés, {VIZSGA.percek} perc</li>
          <li>{VIZSGA.egyPontosDb} db 1 pontos és {VIZSGA.haromPontosDb} db 3 pontos, összesen {VIZSGA.maxPont} pont</li>
          <li>{VIZSGA.sikeresPont} ponttól sikeres</li>
          <li>Közben nincs visszajelzés, a válaszaidat a végéig módosíthatod.</li>
          <li>Az óra akkor is jár, ha frissíted vagy bezárod az oldalt. A válaszaid megmaradnak.</li>
        </ul>
        <button className="gomb" onClick={indit}>Vizsga indítása</button>
        {hiba && <p className="rossz" role="alert">{hiba}</p>}
      </section>
      {vizsgak.length > 0 && (
        <section className="kartya">
          <h2>Korábbi próbavizsgák ({vizsgak.length})</h2>
          <p className="halvany">Válassz egyet, és megnézheted, mit rontottál el és miért.</p>
          <ul className="lista valaszthato">{vizsgak.map((v) => <VizsgaSor key={v.id} v={v} />)}</ul>
        </section>
      )}
    </>
  );
}

function Folyo({ v, befejez }: { v: FolyoVizsga; befejez: () => void }) {
  const [most, setMost] = useState(Date.now);
  const [megerosites, setMegerosites] = useState(false);
  useEffect(() => {
    const ora = setInterval(() => setMost(Date.now()), 500);
    const lathato = () => setMost(Date.now());
    document.addEventListener('visibilitychange', lathato);
    return () => {
      clearInterval(ora);
      document.removeEventListener('visibilitychange', lathato);
    };
  }, []);
  const vege = lejart(v, most);
  useEffect(() => {
    if (vege) befejez();
  }, [vege, befejez]);

  const i = v.aktualis;
  const k = v.kerdesek[i];
  const ugras = (cel: number) => {
    setMegerosites(false);
    vizsgaTar.modosit((x) => x && { ...x, aktualis: Math.min(x.kerdesek.length - 1, Math.max(0, cel)) });
    window.scrollTo(0, 0);
  };
  const ures = v.valaszok.filter((x) => x === null).length;
  const maradt = hatralevoMs(v, most);
  return (
    <section>
      <div className="sor allapot vizsga-sav">
        <span>{i + 1}/{v.kerdesek.length} · {k.pont} pont</span>
        <strong className={maradt < 300_000 ? 'ora rossz' : 'ora'} role="timer">{idoSzoveg(maradt)}</strong>
      </div>
      <div className="kartya">
        <KerdesKep kep={k.kep} />
        <h1 className="kerdes">{k.szoveg}</h1>
        <ul className="valaszok">
          {v.sorrendek[i].map((s, hely) => (
            <li key={s}>
              <button className={v.valaszok[i] === s ? 'valasz jelolt' : 'valasz'} aria-pressed={v.valaszok[i] === s} onClick={() => vizsgaTar.modosit((x) => x && valaszol(x, i, s, Date.now()))}>
                <b>{'ABC'[hely]}</b>
                <span>{k.valaszok[s].szoveg}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="gombsor leptetes">
        <button className="gomb masodlagos" disabled={i === 0} onClick={() => ugras(i - 1)}>Előző</button>
        {i + 1 < v.kerdesek.length ? <button className="gomb" onClick={() => ugras(i + 1)}>Következő</button> : <button className="gomb" onClick={() => setMegerosites(true)}>Befejezés</button>}
      </div>
      <details className="kartya">
        <summary>Kérdések ({v.kerdesek.length - ures} megválaszolva)</summary>
        <div className="racs">
          {v.kerdesek.map((x, n) => (
            <button key={x.id} className={`${v.valaszok[n] !== null ? 'megvan' : ''} ${n === i ? 'most' : ''}`} aria-current={n === i} aria-label={`${n + 1}. kérdés, ${v.valaszok[n] !== null ? 'megválaszolva' : 'üres'}`} onClick={() => ugras(n)}>{n + 1}</button>
          ))}
        </div>
        <button className="gomb masodlagos" onClick={() => setMegerosites(true)}>Vizsga befejezése</button>
      </details>
      {megerosites && (
        <div className="kartya kiemelt" role="alert">
          <p>{ures > 0 ? `${ures} kérdés még megválaszolatlan, ezekre nem jár pont. ` : 'Minden kérdésre válaszoltál. '}Biztosan befejezed?</p>
          <div className="gombsor">
            <button className="gomb" onClick={befejez}>Befejezem</button>
            <button className="gomb masodlagos" onClick={() => setMegerosites(false)}>Folytatom</button>
          </div>
        </div>
      )}
    </section>
  );
}

/** Egy korábbi próbavizsga a rögzített haladásból. */
export function KorabbiVizsga() {
  const { id } = useParams();
  const e = haladasTar.hasznal().vizsgak.find((v) => v.id === id);
  if (!e) return <><h1>Nincs ilyen próbavizsga</h1><p><Link to="/vizsga">Próbavizsgák</Link></p></>;
  const tetelek = e.valaszok?.map(([kid, valasz]) => ({ id: kid, k: KERDESEK.find((x) => x.id === kid), valasz }));
  return (
    <>
      <p className="halvany">{vizsgaDatum.format(e.vege)}, {Math.max(1, Math.round((e.vege - e.kezdet) / 60_000))} perc</p>
      <Eredmeny e={e} />
      {tetelek ? <Tetelek tetelek={tetelek} /> : <p className="figyelem">Ennél a régebbi vizsgánál még nem mentette el az oldal a válaszaidat, ezért csak a pontszám látszik. Az új vizsgáknál már minden kérdés visszanézhető.</p>}
      <div className="gombsor">
        <Link className="gomb" to="/vizsga">Próbavizsgák</Link>
        <Link className="gomb masodlagos" to="/kviz?mod=hibaim">Hibáim gyakorlása</Link>
      </div>
    </>
  );
}

function Kiertekeles({ v, ujra }: { v: FolyoVizsga; ujra: () => void }) {
  const e = useMemo(() => ertekel(v, Date.now()), [v]);
  return (
    <>
      <Eredmeny e={e} sikeresPont={v.konfig.sikeresPont} />
      <Tetelek tetelek={v.kerdesek.map((k, i) => ({ id: k.id, k, valasz: v.valaszok[i] }))} ismetles />
      <div className="gombsor">
        <Link className="gomb" to="/">Kezdőlap</Link>
        <button className="gomb masodlagos" onClick={ujra}>Új próbavizsga</button>
      </div>
    </>
  );
}

function Eredmeny({ e, sikeresPont }: { e: VizsgaEredmeny; sikeresPont?: number }) {
  return (
    <>
      <section className="kartya eredmeny">
        <h1 className={e.sikeres ? 'jo' : 'rossz'}>{e.sikeres ? 'Sikeres' : 'Sikertelen'}</h1>
        <p className="nagy">{e.pont}/{e.maxPont} pont</p>
        {sikeresPont !== undefined && <p>A sikerhez {sikeresPont} pont kell.</p>}
      </section>
      <section className="kartya">
        <h2>Témánként</h2>
        <ul className="temak">
          {e.temak.map((t) => (
            <li key={t.tema}>
              <div className="sor"><span>{temaCim(t.tema)}</span><span className="halvany">{t.helyes}/{t.osszes} helyes · {t.pont}/{t.maxPont} pont</span></div>
              <progress max={t.maxPont} value={t.pont} aria-label={`${temaCim(t.tema)}: ${t.pont} pont a ${t.maxPont} pontból`} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

interface Tetel { id: string; k: Kerdes | undefined; valasz: number | null }

function Tetelek({ tetelek, ismetles }: { tetelek: Tetel[]; ismetles?: boolean }) {
  const hibak = tetelek.filter((x) => x.k && x.valasz !== x.k.helyes);
  const jok = tetelek.filter((x) => x.k && x.valasz === x.k.helyes);
  const eltunt = tetelek.length - hibak.length - jok.length;
  return (
    <>
      {hibak.length > 0 && (
        <section className="kartya">
          <h2>Hibás és üres válaszok ({hibak.length})</h2>
          {ismetles && <p className="halvany">Ezek holnap visszatérnek az ismétlések között.</p>}
          {hibak.map((x) => <TetelSor key={x.id} k={x.k!} valasz={x.valasz} />)}
        </section>
      )}
      {jok.length > 0 && (
        <details className="kartya">
          <summary>Helyes válaszok ({jok.length})</summary>
          {jok.map((x) => <TetelSor key={x.id} k={x.k!} valasz={x.valasz} />)}
        </details>
      )}
      {eltunt > 0 && <p className="halvany">{eltunt} kérdés azóta kikerült a gyakorlóból, ezek nem láthatók.</p>}
    </>
  );
}

function TetelSor({ k, valasz }: { k: Kerdes; valasz: number | null }) {
  // A rajz csak lenyitáskor készül el, különben 55 kérdésnél lassú lenne az oldal.
  const [nyitva, setNyitva] = useState(false);
  return (
    <details className="hiba" onToggle={(e) => setNyitva(e.currentTarget.open)}>
      <summary>{k.szoveg} <span className="halvany">({k.pont} pont)</span></summary>
      {nyitva && <KerdesKep kep={k.kep} />}
      {valasz !== k.helyes && <p><strong className="rossz">A válaszod:</strong> {valasz === null ? 'nem válaszoltál' : `${k.valaszok[valasz].szoveg} – ${k.valaszok[valasz].magyarazat}`}</p>}
      <p><strong className="jo">Helyes:</strong> {k.valaszok[k.helyes].szoveg} – {k.valaszok[k.helyes].magyarazat}</p>
      <p className="halvany">{k.jogszabalyhely}</p>
    </details>
  );
}
