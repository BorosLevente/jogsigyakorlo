import { Link } from 'react-router-dom';
import { KERDESEK, LECKEK, TABLAK, TEMAK, VIZSGA, temaCim } from '../tartalom';
import { gyengeTemak, maiValaszok, NAPI_DB } from '../logika/gyenge';
import { esedekesE } from '../logika/leitner';
import { hatralevoMs, idoSzoveg, lejart } from '../logika/vizsga';
import { VizsgaSor } from '../elemek/VizsgaSor';
import { allapotTar, elsosegelyTar, haladasTar, kapcsolatTar, vizsgaTar } from '../logika/tarolo';


export function Kezdolap() {
  const h = haladasTar.hasznal();
  const folyo = vizsgaTar.hasznal();
  const kapcsolat = kapcsolatTar.hasznal();
  const { hiba } = allapotTar.hasznal();
  const segely = elsosegelyTar.hasznal();
  const most = Date.now();
  const kerdesDb = KERDESEK.filter((k) => esedekesE(h.kerdesek[k.id], most)).length;
  const tablaDb = TABLAK.filter((t) => esedekesE(h.tablak[t.id], most)).length;
  const segelyDb = segely?.tartalom.tetelek.filter((t) => esedekesE(h.tablak[t.id], most)).length ?? 0;
  const gyenge = gyengeTemak(KERDESEK, h);
  const ma = maiValaszok(h, most);
  const vizsgak = [...h.vizsgak].sort((a, b) => b.vege - a.vege).slice(0, 5);

  return (
    <>
      <h1>Kezdőlap</h1>
      {kapcsolat && hiba && hiba.fajta !== 'halozat' && (
        <p className="figyelem" role="status">{hiba.uzenet} <Link to="/beallitasok">Beállítások</Link></p>
      )}
      {folyo && (
        <section className="kartya kiemelt">
          <h2>{lejart(folyo, most) ? 'Lejárt a próbavizsgád ideje' : 'Megkezdett próbavizsgád van'}</h2>
          <p>{lejart(folyo, most) ? 'A megadott válaszaid alapján értékeljük ki.' : `Hátralévő idő: ${idoSzoveg(hatralevoMs(folyo, most))}. Az óra most is jár.`}</p>
          <Link className="gomb" to="/vizsga">{lejart(folyo, most) ? 'Eredmény' : 'Folytatás'}</Link>
        </section>
      )}
      <section className="kartya">
        <h2>Mai ismétlések</h2>
        {kerdesDb + tablaDb + segelyDb === 0 ? (
          <p>Mára nincs ismétlésed. Az elrontott kérdések és a megnézett táblák itt térnek majd vissza.</p>
        ) : (
          <div className="gombsor">
            {kerdesDb > 0 && <Link className="gomb" to="/kviz?mod=mai">{kerdesDb} kérdés</Link>}
            {tablaDb > 0 && <Link className="gomb" to="/tablak?mod=mai">{tablaDb} tábla</Link>}
            {segelyDb > 0 && <Link className="gomb" to="/elsosegely?mod=mai">{segelyDb} elsősegély</Link>}
          </div>
        )}
      </section>
      <section className="kartya">
        <h2>Gyenge pontjaim</h2>
        {gyenge.length > 0 ? (
          <p>Most ezek mennek a legnehezebben: <strong>{gyenge.map(temaCim).join(', ')}</strong>.</p>
        ) : (
          <p>Még nincs elég válaszod ahhoz, hogy lássam a gyenge pontjaidat. Addig vegyes kérdéseket kapsz.</p>
        )}
        <Link className="gomb" to="/kviz?mod=gyenge">Napi {NAPI_DB} kérdés</Link>
        {ma > 0 && <p className="halvany">Ma eddig {ma} kérdést válaszoltál meg.</p>}
      </section>
      <section className="kartya">
        <h2>Haladás témánként</h2>
        <ul className="temak">
          {TEMAK.map((t) => {
            const kerdesek = KERDESEK.filter((k) => k.tema === t.id);
            const tudott = kerdesek.filter((k) => h.kerdesek[k.id]?.utolsoJo).length;
            const leckek = LECKEK.filter((l) => l.tema === t.id);
            const kesz = leckek.filter((l) => h.leckek[l.id]?.kesz).length;
            return (
              <li key={t.id}>
                <div className="sor">
                  <Link to={`/kviz?tema=${t.id}`}>{t.cim}</Link>
                  <span className="halvany">{tudott}/{kerdesek.length} kérdés · {kesz}/{leckek.length} lecke</span>
                </div>
                <progress max={kerdesek.length} value={tudott} aria-label={`${t.cim}: ${tudott} jól megválaszolt kérdés a ${kerdesek.length} közül`} />
              </li>
            );
          })}
        </ul>
        <p className="halvany">Az számít, amit legutóbb jól válaszoltál meg.</p>
      </section>
      <section className="kartya">
        <h2>Utolsó próbavizsgák</h2>
        {vizsgak.length === 0 ? (
          <p>Még nem volt próbavizsgád. {VIZSGA.kerdesSzam} kérdés, {VIZSGA.percek} perc, {VIZSGA.sikeresPont} ponttól sikeres.</p>
        ) : (
          <ul className="lista vizsgalista valaszthato">
            {vizsgak.map((v) => (
              <VizsgaSor key={v.id} v={v} />
            ))}
          </ul>
        )}
        {!folyo && <Link className="gomb masodlagos" to="/vizsga">Próbavizsga</Link>}
      </section>
    </>
  );
}
