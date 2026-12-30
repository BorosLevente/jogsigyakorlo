import type { Kerdes } from '../tartalom/sema';
import { helyzetKeres, tablaKeres } from '../tartalom';
import { HelyzetAbra } from './HelyzetAbra';

export function KerdesKep({ kep }: { kep: Kerdes['kep'] }) {
  if (!kep) return null;
  if ('tabla' in kep) {
    const t = tablaKeres(kep.tabla);
    return t ? <figure className="kerdes-kep"><img src={t.kep} alt={t.abra === "–" ? "Útburkolati jel" : `KRESZ-jelzés, ${t.abra}. ábra`} /></figure> : null;
  }
  const h = helyzetKeres(kep.helyzet);
  return h ? <figure className="kerdes-kep"><HelyzetAbra h={h} /></figure> : null;
}
