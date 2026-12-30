import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { KERDESEK, VIZSGA, temaCim } from '../tartalom';
import { KerdesKep } from '../elemek/KerdesKep';
import { vizsgaRogzites } from '../logika/haladas';
import { haladasTar, vizsgaTar } from '../logika/tarolo';
import { ertekel, hatralevoMs, idoSzoveg, lejart, valaszol, vizsgaInditas, type FolyoVizsga } from '../logika/vizsga';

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
        <p className="figyelem">A kérdések egyelőre csak ezekből a témákból jönnek: elsőbbség, sebesség, megállás és várakozás. Az eredmény ezért még nem mutatja a teljes felkészültségedet.</p>
        <button className="gomb" onClick={indit}>Vizsga indítása</button>
        {hiba && <p className="rossz" role="alert">{hiba}</p>}
      </section>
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

function Kiertekeles({ v, ujra }: { v: FolyoVizsga; ujra: () => void }) {
  const e = useMemo(() => ertekel(v, Date.now()), [v]);
  const hibak = v.kerdesek.map((k, i) => ({ k, valasz: v.valaszok[i] })).filter((x) => x.valasz !== x.k.helyes);
  return (
    <>
      <section className="kartya eredmeny">
        <h1 className={e.sikeres ? 'jo' : 'rossz'}>{e.sikeres ? 'Sikeres' : 'Sikertelen'}</h1>
        <p className="nagy">{e.pont}/{e.maxPont} pont</p>
        <p>A sikerhez {v.konfig.sikeresPont} pont kell.</p>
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
      {hibak.length > 0 && (
        <section className="kartya">
          <h2>Hibás és üres válaszok ({hibak.length})</h2>
          <p className="halvany">Ezek holnap visszatérnek az ismétlések között.</p>
          {hibak.map(({ k, valasz }) => (
            <details key={k.id} className="hiba">
              <summary>{k.szoveg}</summary>
              <KerdesKep kep={k.kep} />
              <p><strong>A válaszod:</strong> {valasz === null ? 'nem válaszoltál' : `${k.valaszok[valasz].szoveg} – ${k.valaszok[valasz].magyarazat}`}</p>
              <p><strong className="jo">Helyes:</strong> {k.valaszok[k.helyes].szoveg} – {k.valaszok[k.helyes].magyarazat}</p>
              <p className="halvany">{k.jogszabalyhely}</p>
            </details>
          ))}
        </section>
      )}
      <div className="gombsor">
        <Link className="gomb" to="/">Kezdőlap</Link>
        <button className="gomb masodlagos" onClick={ujra}>Új próbavizsga</button>
      </div>
    </>
  );
}
