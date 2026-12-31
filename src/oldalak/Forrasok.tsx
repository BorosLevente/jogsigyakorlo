import { TABLAK } from '../tartalom';

const L = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

export function Forrasok() {
  return (
    <>
      <h1>Források</h1>
      <section className="kartya">
        <h2>Hivatalos és tanulási források</h2>
        <ul className="lista">
          <li><L href="https://net.jogtar.hu/jogszabaly?docid=97500001.kpm&timeshift=20270101">1/1975. (II. 5.) KPM–BM együttes rendelet, 2027. január 1-jétől hatályos szöveg</L> – a leckék és kérdések alapja</li>
          <li><L href="https://net.jogtar.hu/jogszabaly?docid=99000006.koh">6/1990. (IV. 12.) KöHÉM rendelet</L> – a műszaki kérdések alapja, a 2026. november 28-tól hatályos szöveg szerint</li>
          <li><L href="https://vizsgakozpont.hu/tudastar/kategorias-tantervi-es-vizsgakovetelmenyek">KAV: kategóriás tantervi és vizsgakövetelmények</L></li>
          <li><L href="https://edukresz.hu/vizsgakerdesek">eduKRESZ: hivatalos vizsgakérdések</L></li>
          <li>
            <L href="https://www.kti.hu/wp-content/uploads/2021/06/Vizsgazz_okosan_kiadvany_06_27.pdf">KTI: Vizsgázz okosan (PDF)</L>
            <p className="figyelem">Ez a kiadvány 2021-es, ezért elavult részei lehetnek. Eltérés esetén a hatályos rendelet számít.</p>
          </li>
        </ul>
      </section>
      <section className="kartya">
        <h2>Elsősegély</h2>
        <p>dr. Hornyák István: Elsősegélynyújtás mindenkinek. A gyakorlatok és a kártyák ennek alapján, saját megfogalmazással készültek, oldalszámmal. Jogvédett könyv, ezért ez a rész nincs a nyilvános oldalon, csak a privát repódból töltődik be.</p>
        <p>Ahol a könyv eltér a mostani ajánlástól, a kártya jelzi. Ennek alapja: <L href="https://real.mtak.hu/246229/">Az Európai Újraélesztési Tanács 2025. évi irányelveinek összefoglalója (Orvosi Hetilap, 2026; 167(33): 1294–1308.)</L>, Betlehem József és munkatársai, <L href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</L>.</p>
      </section>
      <section className="kartya">
        <h2>Mi ez az oldal?</h2>
        <p>Saját készítésű, nem hivatalos gyakorló. A kérdések nem a hivatalos kérdésbankból származnak. A haladásod ebben a böngészőben tárolódik, és csak akkor kerül a saját privát repódba, ha ezt a Beállításokban bekapcsolod.</p>
      </section>
      <section className="kartya">
        <h2>Táblaképek szerzői és licencei</h2>
        <p>A forgalmi helyzetek és a lent fel nem sorolt táblák saját rajzok, a rendelet ábrái alapján. Szabadon felhasználhatók (CC0). A valódi tábláktól apró részletekben eltérhetnek.</p>
        <ul className="lista licencek">
          {TABLAK.filter((t) => t.forras.url).map((t) => (
            <li key={t.id}>
              <img src={t.kep} alt="" loading="lazy" />
              <span>
                {t.nev}: {t.forras.url ? <L href={t.forras.url}>{t.forras.cim}</L> : t.forras.cim}, {t.forras.szerzo},{' '}
                {t.forras.licencUrl ? <L href={t.forras.licencUrl}>{t.forras.licenc}</L> : t.forras.licenc}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
