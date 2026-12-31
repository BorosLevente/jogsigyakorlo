import { Link } from 'react-router-dom';
import type { VizsgaEredmeny } from '../logika/vizsga';

export const vizsgaDatum = new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium', timeStyle: 'short' });

/** Egy próbavizsga a listában: a részletes visszanézésre visz. */
export function VizsgaSor({ v }: { v: VizsgaEredmeny }) {
  return (
    <li>
      <Link className="sor" to={`/vizsga/${encodeURIComponent(v.id)}`}>
        <span>{vizsgaDatum.format(v.vege)}</span>
        <span className={v.sikeres ? 'jo' : 'rossz'}>{v.pont}/{v.maxPont} pont, {v.sikeres ? 'sikeres' : 'sikertelen'}</span>
      </Link>
    </li>
  );
}
