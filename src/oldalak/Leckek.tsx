import { useMemo } from 'react';
import { marked } from 'marked';
import { Link, useParams } from 'react-router-dom';
import { LECKEK, TEMAK, temaCim } from '../tartalom';
import { leckeJeloles } from '../logika/haladas';
import { haladasTar } from '../logika/tarolo';

export function Leckek() {
  const h = haladasTar.hasznal();
  return (
    <>
      <h1>Leckék</h1>
      {TEMAK.map((t) => (
        <section key={t.id} className="kartya">
          <h2>{t.cim}</h2>
          <p className="halvany">{t.leiras}</p>
          <ul className="lista valaszthato">
            {LECKEK.filter((l) => l.tema === t.id).map((l) => (
              <li key={l.id}>
                <Link to={`/leckek/${l.id}`} className="sor">
                  <span>{l.cim}</span>
                  {h.leckek[l.id]?.kesz && <span className="jo">✓ megtanultam</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

export function LeckeOldal() {
  const { id } = useParams();
  const h = haladasTar.hasznal();
  const lecke = LECKEK.find((l) => l.id === id);
  // A Markdown a saját repóból, ellenőrzötten kerül a buildbe, ezért biztonságos HTML-ként beilleszteni.
  const html = useMemo(() => (lecke ? (marked.parse(lecke.torzs, { async: false }) as string) : ''), [lecke]);
  if (!lecke) return <><h1>Nincs ilyen lecke</h1><p><Link to="/leckek">Vissza a leckékhez</Link></p></>;

  const kesz = !!h.leckek[lecke.id]?.kesz;
  const kovetkezo = LECKEK.filter((l) => l.tema === lecke.tema).find((l) => l.sorrend > lecke.sorrend);
  return (
    <article>
      <p><Link to="/leckek">← Leckék</Link> <span className="halvany">· {temaCim(lecke.tema)}</span></p>
      <h1>{lecke.cim}</h1>
      <div className="kartya lecke" dangerouslySetInnerHTML={{ __html: html }} />
      <p className="halvany">
        {lecke.ellenorizve ? `Jogszabályhely: ${lecke.jogszabalyhely}. Ellenőrizve: ${lecke.ellenorizve}` : `Forrás: ${lecke.jogszabalyhely}. Általános szakmai ismeret, nem jogszabály: az autósiskolai tananyaggal vesd össze.`}
      </p>
      <div className="gombsor">
        <button className={kesz ? 'gomb kesz' : 'gomb'} aria-pressed={kesz} onClick={() => haladasTar.modosit((x) => leckeJeloles(x, lecke.id, !kesz, Date.now()))}>
          {kesz ? '✓ Megtanultam (visszavonás)' : 'Megtanultam'}
        </button>
        {kovetkezo ? <Link className="gomb masodlagos" to={`/leckek/${kovetkezo.id}`}>Következő lecke</Link> : <Link className="gomb masodlagos" to={`/kviz?tema=${lecke.tema}`}>Gyakorlás ebből a témából</Link>}
      </div>
    </article>
  );
}
