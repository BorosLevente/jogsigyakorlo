import type { Irany, KeresztHelyzet } from '../../tartalom/sema';
import { tablaKeres } from '../../tartalom';
import { Csatornafedel, Fa, Gyalogos, Haz, Lampa, szorolo, TablaKep, useAlap, Ut, Vaszon } from './alap';
import { Rendor, RendorSzembol } from './Rendor';
import { HOSSZ, Jarmu, Jel, JELHELY } from './Jarmu';

// 560×560-as rajzlap. Minden kar a "lent" karra van megrajzolva, és onnan fordul a helyére.
const K = 280;
const FEL = 64; // fél útszélesség
const R = 34; // sarok lekerekítése
const KOR = 150; // a körforgalom külső sugara
const GYURU = 104; // a haladási kör sugara
const SZOG: Record<Irany, number> = { lent: 0, bal: 90, fent: 180, jobb: 270 };
const MIND: Irany[] = ['lent', 'bal', 'fent', 'jobb'];
type J = KeresztHelyzet['jarmuvek'][number];

function forgat(x: number, y: number, kar: Irany): [number, number] {
  const r = (SZOG[kar] * Math.PI) / 180;
  const dx = x - K;
  const dy = y - K;
  return [Math.round(K + dx * Math.cos(r) - dy * Math.sin(r)), Math.round(K + dx * Math.sin(r) + dy * Math.cos(r))];
}
const oldal = (j: J) => (j.fajta === 'villamos' ? 19 : j.fajta === 'kerekpar' ? 46 : 33);
const fordulat = (j: J) => (SZOG[j.hova] - SZOG[j.honnan] + 360) % 360;

/** Hol áll a jármű orra a saját karján. */
function orr(h: KeresztHelyzet, j: J): number {
  const alap = h.korforgalom ? K + KOR + 16 : h.zebra?.includes(j.honnan) ? 432 : K + FEL + R + 14;
  return alap + (j.hatul ? 86 : 0);
}
const korpont = (szog: number, r = GYURU) => {
  const a = (szog * Math.PI) / 180;
  return `${(K + r * Math.cos(a)).toFixed(1)} ${(K + r * Math.sin(a)).toFixed(1)}`;
};
/** A kar iránya a körön: lent 90°, jobb 0°, fent -90°, bal 180°. */
const korszog = (kar: Irany) => 90 + SZOG[kar];

function utvonal(h: KeresztHelyzet, j: J): string {
  const s = oldal(j);
  const y0 = orr(h, j) - 8;
  const p = (x: number, y: number, kar: Irany) => forgat(x, y, kar).join(' ');
  if (j.kerekparuton) {
    const x = K + (h.kerekparut === 'jobb' ? 1 : -1) * (FEL + 18);
    return j.honnan === 'lent' ? `M${x} ${y0}V130` : `M${x} ${560 - y0}V430`;
  }
  const veg = h.korforgalom ? p(K - s, 506, j.hova) : p(K - s, 462, j.hova);
  if (fordulat(j) === 180 && (!h.korforgalom || j.fajta === 'villamos')) return `M${p(K + s, y0, j.honnan)}L${veg}`;
  if (h.korforgalom) {
    const ki = korszog(j.hova) + 36;
    const be = j.korben ? korszog(j.honnan) - 45 - 22 : korszog(j.honnan) - 36;
    const ut = (((be - ki) % 360) + 360) % 360;
    const eleje = j.korben ? `M${korpont(be)}` : `M${p(K + s, y0, j.honnan)}L${p(K + s, K + KOR, j.honnan)}Q${p(K + s + 4, K + 112, j.honnan)} ${korpont(be)}`;
    return `${eleje}A${GYURU} ${GYURU} 0 ${ut > 180 ? 1 : 0} 0 ${korpont(ki)}Q${p(K - s - 4, K + 112, j.hova)} ${p(K - s, K + KOR, j.hova)}L${veg}`;
  }
  // A rendőr körül szűkebb ívben, a bal oldalán vagy mögötte fordul.
  if (h.rendor && fordulat(j) === 90) return `M${p(K + s, y0, j.honnan)}C${p(K + 24, K + 22, j.honnan)} ${p(K - 18, K - 30, j.honnan)} ${p(K - s, K + FEL, j.hova)}L${veg}`;
  const [ax, ay] = forgat(K + s, K, j.honnan);
  const [bx, by] = forgat(K - s, K, j.hova);
  const all = j.honnan === 'lent' || j.honnan === 'fent';
  return `M${p(K + s, y0, j.honnan)}L${p(K + s, K + FEL, j.honnan)}Q${all ? `${ax} ${by}` : `${bx} ${ay}`} ${p(K - s, K + FEL, j.hova)}L${veg}`;
}

function Uttest({ h, vastag, fill, stroke }: { h: KeresztHelyzet; vastag: number; fill: string; stroke?: string }) {
  const van = (k: Irany) => h.karok.includes(k);
  const m = FEL + vastag;
  const r = h.korforgalom ? 0 : Math.max(6, R - vastag);
  return (
    <g fill={fill} stroke={stroke} strokeWidth={stroke ? 7 : undefined}>
      {h.karok.map((k) => <rect key={k} x={K - m} y={K} width={2 * m} height={300} transform={`rotate(${SZOG[k]} ${K} ${K})`} />)}
      <rect x={K - m} y={K - m} width={2 * m} height={2 * m} />
      {h.korforgalom && <circle cx={K} cy={K} r={KOR + vastag} />}
      {!h.korforgalom && MIND.map((k, i) => {
        // A "lent" kar jobb oldali sarka: lent és jobb között.
        const masik = MIND[(i + 3) % 4];
        return van(k) && van(masik) && (
          <path key={k} transform={`rotate(${SZOG[k]} ${K} ${K})`} d={`M${K + m - 1} ${K + m - 1}H${K + m + r}A${r} ${r} 0 0 0 ${K + m} ${K + m + r}H${K + m - 1}z`} />
        );
      })}
    </g>
  );
}

function Kornyek({ h }: { h: KeresztHelyzet }) {
  const v = szorolo(h.id);
  const elemek = [];
  for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const hazas = h.kornyezet !== 'videk' && !h.foldut?.length;
    const tav = h.korforgalom ? 28 : 0;
    if (hazas) {
      const w = 88 + v() * 24;
      const m = 88 + v() * 24;
      const cx = K + sx * (222 + tav);
      const cy = K + sy * (222 + tav);
      elemek.push(<Haz key={`h${sx}${sy}`} x={cx - w / 2} y={cy - m / 2} w={w} h={v() > 0.5 ? m : m * 0.8} v={v()} />);
    }
    const helyek = h.korforgalom ? [[268, 176], [176, 268]] : hazas ? [[256, 142], [142, 256]] : [[256, 142], [142, 256], [215, 215], [262, 252], [195, 262]];
    for (const [a, b] of helyek) {
      const r = 15 + v() * 11;
      elemek.push(<Fa key={`${sx}${sy}${a}${b}`} x={K + sx * (a + v() * 10 - 5)} y={K + sy * (b + v() * 10 - 5)} r={r} v={v()} />);
    }
  }
  for (const k of MIND) if (!h.karok.includes(k)) for (const [x, y] of [[190, 420], [K, 455], [370, 425], [235, 500], [325, 510]]) {
    const [fx, fy] = forgat(x, y, k);
    elemek.push(<Fa key={`${k}${x}`} x={fx} y={fy} r={19 + v() * 9} v={v()} />);
  }
  return <>{elemek}</>;
}

/** Kiegészítő tábla: a kanyarodó főútvonalat a vastag vonal mutatja, a tábla előtt álló szemszögéből. */
function Kiegeszito({ x, y, kar, h }: { x: number; y: number; kar: Irany; h: KeresztHelyzet }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-23} y={-23} width={46} height={46} rx={3} fill="#fff" stroke="#14181c" strokeWidth={1.8} />
      {h.karok.map((k) => <path key={k} d="M0 0V17" stroke="#14181c" strokeWidth={h.fout!.includes(k) ? 9 : 2.6} strokeLinecap={h.fout!.includes(k) ? 'round' : 'butt'} transform={`rotate(${SZOG[k] - SZOG[kar]})`} />)}
    </g>
  );
}

function Felfestes({ h, k }: { h: KeresztHelyzet; k: Irany }) {
  if (h.foldut?.includes(k)) return null;
  const sin = h.villamospalya === 'vizszintes' ? k === 'bal' || k === 'jobb' : h.villamospalya === 'fuggoleges' && (k === 'lent' || k === 'fent');
  const eleje = h.korforgalom ? K + KOR + 4 : K + FEL + R;
  const zebra = h.zebra?.includes(k);
  const megallas = zebra ? eleje + 46 : eleje + 4;
  const tabla = h.tablak?.filter((t) => t.kar === k).map((t) => t.tabla) ?? [];
  const lampa = h.lampak?.some((l) => l.kar === k);
  const stop = tabla.includes('stop');
  const ad = tabla.includes('elsobbsegadas');
  return (
    <g transform={`rotate(${SZOG[k]} ${K} ${K})`}>
      {/* Keréknyomok */}
      {[-46, -20, 20, 46].map((x) => <rect key={x} x={K + x - 5} y={eleje} width={10} height={260} fill="#000" opacity={0.07} />)}
      {!sin && !h.korforgalom && <path d={`M${K} ${megallas + 4}V560`} stroke="#f4f4ee" strokeWidth={4} strokeDasharray="26 16" />}
      {h.korforgalom && !sin && (
        <path d={`M${K} ${eleje + 2}Q${K + 11} ${eleje + 12} ${K + 7} ${eleje + 40}L${K} ${eleje + 64} ${K - 7} ${eleje + 40}Q${K - 11} ${eleje + 12} ${K} ${eleje + 2}`} fill="#8fb36b" stroke="#dcd9d0" strokeWidth={4} />
      )}
      {zebra && [0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={K - FEL + 6 + i * 17.5} y={eleje + 4} width={11} height={36} fill="#f7f7f2" />)}
      {(stop || lampa) && <path d={`M${K + 3} ${megallas}H${K + FEL - 3}`} stroke="#f7f7f2" strokeWidth={stop ? 9 : 6} />}
      {ad && !lampa && <path d={`M${K + 5} ${megallas}H${K + FEL - 3}`} stroke="#f7f7f2" strokeWidth={6} strokeDasharray="10 7" />}
    </g>
  );
}

function Sinek({ h }: { h: KeresztHelyzet }) {
  const [tol, ig] = h.villamospalya === 'vizszintes' ? [h.karok.includes('bal') ? 0 : K, 560] : [0, 560];
  return (
    <g transform={h.villamospalya === 'fuggoleges' ? `rotate(90 ${K} ${K})` : undefined}>
      {[-19, 19].map((o) => (
        <g key={o}>
          <rect x={tol} y={K + o - 14} width={ig - tol} height={28} fill="#7b7f80" opacity={0.55} />
          {[-9, 9].map((s) => (
            <g key={s}>
              <path d={`M${tol} ${K + o + s}H${ig}`} stroke="#2c3135" strokeWidth={5} />
              <path d={`M${tol} ${K + o + s - 0.6}H${ig}`} stroke="#c8d0d5" strokeWidth={1.8} />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

function Rajz({ h }: { h: KeresztHelyzet }) {
  const { url } = useAlap();
  const jarda = h.kornyezet === 'videk' || h.foldut?.length ? 9 : h.kerekparut ? 48 : 30;
  const varos = jarda > 9;
  const szilard = { ...h, karok: h.karok.filter((k) => !h.foldut?.includes(k)) };
  const elol = h.jarmuvek;
  return (
    <>
      <rect width={560} height={560} fill={url('fu')} />
      <Uttest h={szilard} vastag={jarda} fill={url(varos ? 'jarda' : 'kavics')} />
      {h.foldut?.map((k) => (
        <g key={k} transform={`rotate(${SZOG[k]} ${K} ${K})`}>
          <path d={`M${K - FEL - 4} ${K + 40}V${K + FEL}Q${K - FEL + 8} 400 ${K - FEL - 2} 460T${K - FEL + 2} 565H${K + FEL}Q${K + FEL - 9} 500 ${K + FEL + 3} 440T${K + FEL + 4} ${K + FEL}V${K + 40}z`} fill={url('fold')} stroke="#7d6237" strokeWidth={3} />
          {[-46, -20, 20, 46].map((x) => <path key={x} d={`M${K + x} ${K + 50}Q${K + x + 5} 420 ${K + x - 2} 565`} fill="none" stroke="#6f5530" strokeOpacity={0.45} strokeWidth={9} />)}
          <path d={`M${K - 3} 380Q${K + 6} 460 ${K - 2} 565`} fill="none" stroke="#7fa05a" strokeOpacity={0.75} strokeWidth={9} strokeDasharray="22 7 9 5" />
        </g>
      ))}
      {varos && <Uttest h={szilard} vastag={0} fill="none" stroke="#e7e4dc" />}
      <Uttest h={szilard} vastag={0} fill={url('aszfalt')} />
      {h.kerekparut && (
        <g>
          <rect x={K + (h.kerekparut === 'jobb' ? FEL + 5 : -FEL - 31)} width={26} height={560} fill="#a24b3b" />
          {[5, 31].map((x) => <path key={x} d={`M${K + (h.kerekparut === 'jobb' ? 1 : -1) * (FEL + x)} 0V560`} stroke="#f7f7f2" strokeWidth={3} strokeDasharray={`${K - FEL - 8} 14 ${'10 9 '.repeat(5)}10 14 ${K}`} />)}
        </g>
      )}
      {h.karok.map((k) => <Felfestes key={k} h={h} k={k} />)}
      {h.villamospalya && <Sinek h={h} />}
      {h.korforgalom && (
        <g>
          <circle cx={K} cy={K} r={62} fill="#b9b3a6" stroke="#e7e4dc" strokeWidth={5} />
          <circle cx={K} cy={K} r={48} fill={url('fu')} stroke="#8d877a" strokeWidth={2} />
          {h.villamospalya ? (
            <g><rect x={K - 66} y={K - 36} width={132} height={72} fill={url('aszfalt')} transform={h.villamospalya === 'fuggoleges' ? `rotate(90 ${K} ${K})` : undefined} /><Sinek h={h} /></g>
          ) : (
            <g>
              {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={K + 34 * Math.cos(i * 0.449)} cy={K + 34 * Math.sin(i * 0.449)} r={6} fill={['#d94f6a', '#f0c23a', '#f3efe6'][i % 3]} stroke="#4f8541" strokeWidth={2.5} />)}
              <Fa x={K} y={K} r={20} v={0.4} />
            </g>
          )}
        </g>
      )}
      {!h.korforgalom && !h.rendor && <Csatornafedel x={K - 8} y={K + 6} />}
      <Kornyek h={h} />
      {elol.filter((j) => j.kint === undefined).map((j) => <Ut key={j.jel} d={utvonal(h, j)} sajat={j.sajat} />)}
      {h.rendor && (() => {
        const t = h.jarmuvek.some((j) => fordulat(j) === 90) ? 25 : 14;
        const [x, y] = [K + t, K - t];
        return <Rendor x={x} y={y} {...h.rendor} />;
      })()}
      {h.gyalogos?.map((k, i) => {
        const y = h.zebra?.includes(k) ? K + FEL + R + 22 : K + FEL + R + 34;
        const [x1, y1] = forgat(K - FEL + 6, y, k);
        const [x2, y2] = forgat(K + FEL - 4, y, k);
        return (
          <g key={k}>
            <Ut d={`M${x1} ${y1}L${x2} ${y2}`} />
            <Gyalogos x={x1} y={y1} szog={SZOG[k] + 90} v={i} k={1.25} />
          </g>
        );
      })}
      {elol.map((j) => {
        const f = fordulat(j);
        const index = h.korforgalom ? undefined : f === 90 ? 'bal' : f === 270 ? 'jobb' : undefined;
        const s = oldal(j);
        let hol: string;
        let jel: [number, number];
        if (j.korben) {
          const a = korszog(j.honnan) - 45;
          const [x, y] = korpont(a).split(' ').map(Number);
          hol = `translate(${x} ${y}) rotate(${a}) translate(0 ${-HOSSZ[j.fajta] / 2})`;
          jel = [x, y];
        } else if (j.kint !== undefined) {
          const y = K + FEL + 6 + j.kint * 84 + HOSSZ[j.fajta];
          hol = `rotate(${SZOG[j.hova]} ${K} ${K}) translate(${K - s} ${y}) rotate(180)`;
          jel = forgat(K - s, y - JELHELY[j.fajta], j.hova);
        } else if (j.kerekparuton) {
          const x = K + (h.kerekparut === 'jobb' ? 1 : -1) * (FEL + 18);
          const y = orr(h, j);
          hol = j.honnan === 'lent' ? `translate(${x} ${y})` : `translate(${x} ${560 - y}) rotate(180)`;
          jel = j.honnan === 'lent' ? [x, y + JELHELY[j.fajta]] : [x, 560 - y - JELHELY[j.fajta]];
        } else {
          hol = `rotate(${SZOG[j.honnan]} ${K} ${K}) translate(${K + s} ${orr(h, j)})`;
          jel = forgat(K + s, orr(h, j) + JELHELY[j.fajta], j.honnan);
        }
        return (
          <g key={j.jel}>
            <g transform={hol}><Jarmu {...j} index={j.kint === undefined ? index : undefined} fek={j.kint !== undefined} /></g>
            <Jel x={jel[0]} y={jel[1]} jel={j.jel} sajat={j.sajat} />
          </g>
        );
      })}
      {h.rendor && <RendorSzembol x={10} y={10} jel={h.rendor.jel} />}
      {h.lampak?.map(({ kar, allas }) => {
        const [x, y] = forgat(K + FEL + 24, K + FEL + (h.zebra?.includes(kar) ? 92 : 56), kar);
        return <Lampa key={kar} x={x} y={y} allas={allas} />;
      })}
      {h.karok.map((kar) => {
        const lista = h.tablak?.filter((t) => t.kar === kar) ?? [];
        const kint = h.korforgalom ? 182 : FEL + 74 + (h.lampak?.some((l) => l.kar === kar) ? 60 : 0);
        const ki = K + FEL + (h.kerekparut ? 58 : 42);
        return lista.map((t, i) => {
          const [x, y] = forgat(ki, K + kint + i * 60, kar);
          const kep = tablaKeres(t.tabla)?.kep;
          const [kx, ky] = forgat(ki, K + kint + 56, kar);
          return <g key={t.tabla}>{kep && <TablaKep x={x} y={y} href={kep} />}{h.fout && <Kiegeszito x={kx} y={ky} kar={kar} h={h} />}</g>;
        });
      })}
    </>
  );
}

export const Kereszt = ({ h }: { h: KeresztHelyzet }) => <Vaszon w={560} h={560} leiras={h.leiras}><Rajz h={h} /></Vaszon>;
