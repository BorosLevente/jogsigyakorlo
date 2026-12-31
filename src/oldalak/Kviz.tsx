import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Kerdes } from '../tartalom/sema';
import { KERDESEK, TEMAK, temaCim } from '../tartalom';
import { KerdesKep } from '../elemek/KerdesKep';
import { gyengePontok, NAPI_DB } from '../logika/gyenge';
import { kerdesValasz } from '../logika/haladas';
import { kever } from '../logika/kever';
import { esedekesE } from '../logika/leitner';
import { haladasTar } from '../logika/tarolo';

type Mod = 'mind' | 'gyenge' | 'mai' | 'hibaim';
interface Kor { kerdesek: Kerdes[]; sorrendek: number[][] }
const ujKor = (kerdesek: Kerdes[]): Kor => ({ kerdesek, sorrendek: kerdesek.map(() => kever([0, 1, 2])) });

export function Kviz() {
  const [parameterek] = useSearchParams();
  const h = haladasTar.hasznal();
  const kertTema = parameterek.get('tema');
  const kertMod = parameterek.get('mod');
  const [temak, setTemak] = useState<string[]>(() => (TEMAK.some((t) => t.id === kertTema) ? [kertTema!] : TEMAK.map((t) => t.id)));
  const [mod, setMod] = useState<Mod>(kertMod === 'mai' || kertMod === 'hibaim' || kertMod === 'gyenge' ? kertMod : 'mind');
  const [darab, setDarab] = useState(10);
  const [kor, setKor] = useState<Kor | null>(() => {
    // A kezdőlap gombja egyből indítja a napi gyakorlást.
    const napi = kertMod === 'gyenge' ? gyengePontok(KERDESEK, h, Date.now()) : [];
    return napi.length ? ujKor(kever(napi)) : null;
  });

  const most = Date.now();
  const szurt = (m: Mod) =>
    KERDESEK.filter((k) => temak.includes(k.tema)).filter((k) => {
      const kartya = h.kerdesek[k.id];
      return m === 'mind' || m === 'gyenge' || (m === 'mai' ? esedekesE(kartya, most) : !!kartya && kartya.doboz > 0);
    });

  if (kor) return <Futas kor={kor} vege={() => setKor(null)} />;

  const elerheto = szurt(mod);
  const indit = () => {
    setKor(ujKor(mod === 'gyenge' ? kever(gyengePontok(elerheto, h, Date.now(), darab || NAPI_DB)) : kever(elerheto).slice(0, darab || undefined)));
  };
  const MODOK: [Mod, string, string][] = [
    ['mind', 'Minden kérdés', 'Véletlen sorrendben'],
    ['gyenge', 'Gyenge pontjaim', 'Ami a legrosszabbul megy, és a gyenge témák új kérdései'],
    ['mai', 'Mai ismétlések', 'Ami mára esedékes'],
    ['hibaim', 'Csak a hibáim', 'Minden elrontott, amíg végig nem jut a dobozokon'],
  ];

  return (
    <>
      <h1>Gyakorló kvíz</h1>
      <form className="kartya" onSubmit={(e) => { e.preventDefault(); indit(); }}>
        <fieldset>
          <legend>Témák</legend>
          {TEMAK.map((t) => (
            <label key={t.id} className="valaszto">
              <input type="checkbox" checked={temak.includes(t.id)} onChange={() => setTemak((x) => (x.includes(t.id) ? x.filter((i) => i !== t.id) : [...x, t.id]))} />
              <span>{t.cim}</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Mit gyakorolsz?</legend>
          {MODOK.map(([ertek, cim, leiras]) => (
            <label key={ertek} className="valaszto">
              <input type="radio" name="mod" checked={mod === ertek} onChange={() => setMod(ertek)} />
              <span>{cim}{ertek !== 'gyenge' && ` (${szurt(ertek).length})`}<small>{leiras}</small></span>
            </label>
          ))}
        </fieldset>
        <label className="mezo">
          Kérdések száma
          <select value={darab} onChange={(e) => setDarab(Number(e.target.value))}>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={0}>Mind</option>
          </select>
        </label>
        <button className="gomb" disabled={elerheto.length === 0}>Kezdés</button>
        {elerheto.length === 0 && <p className="halvany">{temak.length === 0 ? 'Válassz legalább egy témát.' : 'Ebben a módban most nincs kérdés.'}</p>}
      </form>
    </>
  );
}

function Futas({ kor, vege }: { kor: Kor; vege: () => void }) {
  const [index, setIndex] = useState(0);
  const [valasz, setValasz] = useState<number | null>(null);
  const [jok, setJok] = useState(0);
  const cim = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    cim.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [index]);

  if (index >= kor.kerdesek.length)
    return (
      <section className="kartya eredmeny">
        <h1 ref={cim} tabIndex={-1}>Kész</h1>
        <p className="nagy">{jok}/{kor.kerdesek.length} helyes</p>
        <p>{jok < kor.kerdesek.length ? 'Az elrontott kérdések holnap visszatérnek.' : 'Hibátlan.'}</p>
        <div className="gombsor">
          <button className="gomb" onClick={vege}>Új kör</button>
          <Link className="gomb masodlagos" to="/">Kezdőlap</Link>
        </div>
      </section>
    );

  const k = kor.kerdesek[index];
  const megadva = valasz !== null;
  const valaszt = (v: number) => {
    if (megadva) return;
    setValasz(v);
    if (v === k.helyes) setJok((x) => x + 1);
    haladasTar.modosit((h) => kerdesValasz(h, k.id, v === k.helyes, Date.now()));
  };
  return (
    <section>
      <div className="sor allapot">
        <span>{index + 1}/{kor.kerdesek.length} · {temaCim(k.tema)} · {k.pont} pont</span>
        <button className="csendes" onClick={vege}>Kilépés</button>
      </div>
      <progress max={kor.kerdesek.length} value={index + (megadva ? 1 : 0)} aria-label="Haladás a körben" />
      <div className="kartya">
        {k.statusz === 'ellenőrizendő' && <p className="figyelem">Ennek a kérdésnek a jogszabályi ellenőrzése még nem zárult le.</p>}
        <KerdesKep kep={k.kep} />
        <h1 className="kerdes" ref={cim} tabIndex={-1}>{k.szoveg}</h1>
        <ul className="valaszok">
          {kor.sorrendek[index].map((v, hely) => {
            const jo = v === k.helyes;
            const allapot = !megadva ? '' : jo ? ' jo-valasz' : v === valasz ? ' rossz-valasz' : ' tompa';
            return (
              <li key={v}>
                <button className={`valasz${allapot}`} onClick={() => valaszt(v)} aria-disabled={megadva}>
                  <b>{'ABC'[hely]}</b>
                  <span>
                    {k.valaszok[v].szoveg}
                    {megadva && <small><strong>{jo ? 'Helyes. ' : v === valasz ? 'Hibás. ' : 'Nem helyes. '}</strong>{k.valaszok[v].magyarazat}</small>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div aria-live="polite">
          {megadva && <p className="halvany"><span className="csak-olvaso">{valasz === k.helyes ? 'Helyes válasz.' : 'Hibás válasz.'} </span>Jogszabályhely: {k.jogszabalyhely}</p>}
        </div>
      </div>
      {megadva && <button className="gomb szeles ragados" onClick={() => { setValasz(null); setIndex(index + 1); }}>{index + 1 < kor.kerdesek.length ? 'Következő' : 'Eredmény'}</button>}
    </section>
  );
}
