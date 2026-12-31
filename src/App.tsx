import { useEffect } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { megjelenesTar, vizsgaTar, type Megjelenes } from './logika/tarolo';
import { Kezdolap } from './oldalak/Kezdolap';
import { Leckek, LeckeOldal } from './oldalak/Leckek';
import { Kviz } from './oldalak/Kviz';
import { KorabbiVizsga, Vizsga } from './oldalak/Vizsga';
import { Tablak } from './oldalak/Tablak';
import { Elsosegely, Gyakorlat } from './oldalak/Elsosegely';
import { Forrasok } from './oldalak/Forrasok';
import { Beallitasok, Utmutato } from './oldalak/Beallitasok';
import { Anyagaim } from './oldalak/Anyagaim';
import { szinkronInditas } from './logika/szinkron-futtato';

const MENU = [
  { ut: '/', cim: 'Kezdőlap', rovid: 'Kezdő', ikon: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z' },
  { ut: '/leckek', cim: 'Leckék', rovid: 'Leckék', ikon: 'M4 4h7v16H4zM13 4h7v16h-7z' },
  { ut: '/kviz', cim: 'Kvíz', rovid: 'Kvíz', ikon: 'M4 12l5 5L20 6' },
  { ut: '/vizsga', cim: 'Próbavizsga', rovid: 'Vizsga', ikon: 'M12 7v5l4 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z' },
  { ut: '/tablak', cim: 'Táblák', rovid: 'Táblák', ikon: 'M12 3 22 20H2zM12 9v5M12 17v.5' },
  { ut: '/elsosegely', cim: 'Elsősegély', rovid: 'Segély', ikon: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z' },
];

const MEGJELENES: [Megjelenes, string][] = [
  ['rendszer', 'Rendszer szerint'],
  ['vilagos', 'Világos'],
  ['sotet', 'Sötét'],
];

export function App() {
  const megjelenes = megjelenesTar.hasznal();
  const vizsga = vizsgaTar.hasznal();
  const { pathname, search } = useLocation();
  const { needRefresh: [ujVerzio, setUjVerzio], updateServiceWorker } = useRegisterSW();

  useEffect(() => {
    if (megjelenes === 'rendszer') delete document.documentElement.dataset.tema;
    else document.documentElement.dataset.tema = megjelenes;
  }, [megjelenes]);
  // A kapcsos zárójel kell: az újabb böngészőkben a scrollTo Promise-t ad vissza, amit a React takarítónak hinne.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => szinkronInditas(), []);

  const vizsgaKozben = pathname === '/vizsga' && vizsga !== null;

  return (
    <div className={vizsgaKozben ? 'keret vizsga-mod' : 'keret'}>
      <header className="fejlec">
        <Link to="/" className="marka">Jogsigyakorló</Link>
        <nav className="menu" aria-label="Főmenü">
          {MENU.map((m) => (
            <NavLink key={m.ut} to={m.ut} end={m.ut === '/'}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={m.ikon} /></svg>
              <span className="hosszu">{m.cim}</span>
              <span className="rovid" aria-hidden="true">{m.rovid}</span>
            </NavLink>
          ))}
        </nav>
      </header>
      {ujVerzio && (
        <div className="ertesites" role="status">
          <span>Új verzió érhető el.</span>
          <button onClick={() => void updateServiceWorker(true)}>Frissítés</button>
          <button className="csendes" onClick={() => setUjVerzio(false)}>Később</button>
        </div>
      )}
      <main>
        <Routes>
          <Route path="/" element={<Kezdolap />} />
          <Route path="/leckek" element={<Leckek />} />
          <Route path="/leckek/:id" element={<LeckeOldal />} />
          <Route path="/kviz" element={<Kviz key={search} />} />
          <Route path="/vizsga" element={<Vizsga />} />
          <Route path="/vizsga/:id" element={<KorabbiVizsga />} />
          <Route path="/tablak" element={<Tablak key={search} />} />
          <Route path="/elsosegely" element={<Elsosegely key={search} />} />
          <Route path="/elsosegely/:id" element={<Gyakorlat key={pathname} />} />
          <Route path="/forrasok" element={<Forrasok />} />
          <Route path="/anyagaim" element={<Anyagaim />} />
          <Route path="/beallitasok" element={<Beallitasok />} />
          <Route path="/utmutato" element={<Utmutato />} />
          <Route path="*" element={<><h1>Nincs ilyen oldal</h1><p><Link to="/">Vissza a kezdőlapra</Link></p></>} />
        </Routes>
      </main>
      <footer className="lablec">
        <Link to="/anyagaim">Anyagaim</Link>
        <Link to="/beallitasok">Beállítások</Link>
        <Link to="/forrasok">Források és licencek</Link>
        <label>
          Megjelenés{' '}
          <select value={megjelenes} onChange={(e) => megjelenesTar.modosit(() => e.target.value as Megjelenes)}>
            {MEGJELENES.map(([ertek, cim]) => <option key={ertek} value={ertek}>{cim}</option>)}
          </select>
        </label>
      </footer>
    </div>
  );
}
