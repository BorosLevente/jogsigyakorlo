import type { Helyzet, Irany } from '../tartalom/sema';
import { tablaKeres } from '../tartalom';

// Felülnézeti kereszteződés, 400×400-as rajzlapon. Egy út 100 széles, sávonként 50.
const K = 200;
const SZOG: Record<Irany, number> = { lent: 0, bal: 90, fent: 180, jobb: 270 };

/** A "lent" karra megadott pontot elforgatja a kért karra. */
function forgat(x: number, y: number, kar: Irany): [number, number] {
  const r = (SZOG[kar] * Math.PI) / 180;
  const dx = x - K;
  const dy = y - K;
  return [Math.round(K + dx * Math.cos(r) - dy * Math.sin(r)), Math.round(K + dx * Math.sin(r) + dy * Math.cos(r))];
}

/** A jármű haladási íve: a behaladó sávból a kihaladó sávba. */
function utvonal(honnan: Irany, hova: Irany, sin: boolean): string {
  const s = sin ? 12 : 25;
  const [x1, y1] = forgat(K + s, 268, honnan);
  const [x2, y2] = forgat(K - s, 300, hova);
  const [bx, by] = forgat(K + s, K + 50, honnan);
  const [kx, ky] = forgat(K - s, K + 50, hova);
  const [cx, cy] = metszes(honnan, hova, s);
  return `M${x1} ${y1} L${bx} ${by} Q${cx} ${cy} ${kx} ${ky} L${x2} ${y2}`;
}

function metszes(honnan: Irany, hova: Irany, s: number): [number, number] {
  const [ax, ay] = forgat(K + s, K, honnan);
  const [bx, by] = forgat(K - s, K, hova);
  const fuggolegesBe = honnan === 'lent' || honnan === 'fent';
  const fuggolegesKi = hova === 'lent' || hova === 'fent';
  if (fuggolegesBe === fuggolegesKi) return [K + (ax - K + bx - K) / 2, K + (ay - K + by - K) / 2];
  return fuggolegesBe ? [ax, by] : [bx, ay];
}

function Jarmu({ fajta, sajat, jel }: { fajta: Helyzet['jarmuvek'][number]['fajta']; sajat?: boolean; jel: string }) {
  const hossz = fajta === 'villamos' ? 84 : fajta === 'busz' ? 66 : fajta === 'kerekpar' ? 44 : 46;
  const szel = fajta === 'villamos' ? 22 : fajta === 'kerekpar' ? 18 : 26;
  const osztaly = `jarmu ${sajat ? 'sajat' : ''} ${fajta}`;
  return (
    <g className={osztaly}>
      <rect x={-szel / 2} y={0} width={szel} height={hossz} rx={fajta === 'kerekpar' ? 9 : 6} />
      {fajta === 'kerekpar' ? <path className="kormany" d="M-14 9 H14" /> : <rect className="uveg" x={-szel / 2 + 4} y={7} width={szel - 8} height={8} rx={2} />}
      {fajta === 'mento' && <rect className="kekfeny" x={-9} y={18} width={18} height={5} rx={2} />}
      <title>{jel}</title>
    </g>
  );
}

export function HelyzetAbra({ h }: { h: Helyzet }) {
  return (
    <svg className="helyzet" viewBox="0 0 400 400" role="img" aria-label={h.leiras}>
      <defs>
        <marker id="nyil" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 10 5 0 10z" className="nyilhegy" />
        </marker>
      </defs>
      <rect width="400" height="400" className="fu" />
      {h.karok.map((k) => (
        <g key={k} transform={`rotate(${SZOG[k]} 200 200)`}>
          <rect x={150} y={200} width={100} height={200} className={h.foldut?.includes(k) ? 'foldut' : 'aszfalt'} />
        </g>
      ))}
      <rect x={150} y={150} width={100} height={100} className={h.karok.every((k) => h.foldut?.includes(k)) ? 'foldut' : 'aszfalt'} />
      {h.karok.filter((k) => !h.foldut?.includes(k)).map((k) => (
        <line key={k} x1={200} y1={256} x2={200} y2={400} className="terelo" transform={`rotate(${SZOG[k]} 200 200)`} />
      ))}
      {h.villamospalya && (
        <g transform={h.villamospalya === 'vizszintes' ? 'rotate(90 200 200)' : undefined} className="sin">
          {[182, 194, 206, 218].map((x) => <line key={x} x1={x} x2={x} y1={0} y2={400} />)}
        </g>
      )}
      {h.zebra?.map((k) => (
        <g key={k} transform={`rotate(${SZOG[k]} 200 200)`} className="zebra">
          {[154, 170, 186, 202, 218, 234].map((x) => <rect key={x} x={x} y={258} width={9} height={24} />)}
        </g>
      ))}
      {h.jarmuvek.map((j) => <path key={j.jel} d={utvonal(j.honnan, j.hova, j.fajta === 'villamos')} className={j.sajat ? 'ut sajat' : 'ut'} markerEnd="url(#nyil)" />)}
      {h.gyalogos?.map((k) => {
        const [x, y] = forgat(136, 325, k);
        const [cx, cy] = forgat(262, 325, k);
        return (
          <g key={k} className="gyalogos">
            <path d={`M${x} ${y} L${cx} ${cy}`} className="gyalogut" markerEnd="url(#nyil)" />
            <g transform={`translate(${x} ${y})`}><circle cy={-9} r={5} /><path d="M0 -4 V6 M0 6 -5 15 M0 6 5 15 M-6 0 H6" /></g>
          </g>
        );
      })}
      {h.jarmuvek.map((j) => {
        const s = j.fajta === 'villamos' ? 12 : 25;
        const y = h.zebra?.includes(j.honnan) ? 290 : 268;
        const [bx, by] = forgat(K + s, y + (j.fajta === 'kerekpar' ? 28 : 34), j.honnan);
        return (
          <g key={j.jel}>
            <g transform={`rotate(${SZOG[j.honnan]} 200 200) translate(${K + s} ${y})`}><Jarmu {...j} /></g>
            <text x={bx} y={by} className={`jel ${j.fajta}`}>{j.jel}</text>
          </g>
        );
      })}
      {h.tablak?.map(({ kar, tabla }) => {
        const [x, y] = forgat(282, 288, kar);
        const t = tablaKeres(tabla);
        return t && <image key={kar} href={t.kep} x={x - 27} y={y - 27} width={54} height={54} />;
      })}
    </svg>
  );
}
