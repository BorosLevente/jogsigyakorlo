import type { SzakaszHelyzet } from '../../tartalom/sema';
import { tablaKeres } from '../../tartalom';
import { Csatornafedel, Fa, Gyalogos, Haz, szorolo, TablaKep, useAlap, Ut, Vaszon } from './alap';
import { HOSSZ, Jarmu, Jel, JELHELY } from './Jarmu';

const W = 480;
const H = 560;
type J = SzakaszHelyzet['jarmuvek'][number];

function meretek(h: SzakaszHelyzet) {
  const sav = h.savszel ?? 74;
  const { szembe, sajat } = h.savok;
  const bal = Math.round((W - sav * (szembe + sajat)) / 2);
  const jobb = bal + sav * (szembe + sajat);
  return { sav, bal, jobb, felezo: bal + sav * szembe };
}
const savX = (h: SzakaszHelyzet, j: J) => {
  const { sav, bal, jobb } = meretek(h);
  return (j.sav > 0 ? jobb - sav * (j.sav - 0.5) : bal + sav * (-j.sav - 0.5)) + (j.eltol ?? 0);
};

function nyil(h: SzakaszHelyzet, j: J): string {
  const { sav } = meretek(h);
  const x = savX(h, j);
  if (j.sav < 0) return `M${x} ${j.y + 8}V${j.cel ?? j.y + 110}`;
  const y = j.y - 8;
  const cel = j.cel ?? y - 110;
  if (j.ut === 'elozes' || j.ut === 'jobbrol') {
    const m = j.ut === 'elozes' ? x - sav : x + sav * 0.48;
    return `M${x} ${y}C${x} ${y - 38} ${m} ${y - 24} ${m} ${y - 66}V${cel + 62}C${m} ${cel + 24} ${x} ${cel + 40} ${x} ${cel}`;
  }
  if (j.ut === 'savvaltas-bal') return `M${x} ${y}C${x} ${y - 55} ${x - sav} ${y - 30} ${x - sav} ${y - 90}V${cel}`;
  return `M${x} ${y}V${cel}`;
}

function Kozep({ h }: { h: SzakaszHelyzet }) {
  const { felezo } = meretek(h);
  const szin = '#f4f4ee';
  const szag = <path d={`M${felezo} 0V${H}`} stroke={szin} strokeWidth={4} strokeDasharray="30 20" />;
  const vonal = (x: number, szaggatott: boolean) => <path d={`M${x} 0V${H}`} stroke={szin} strokeWidth={4} strokeDasharray={szaggatott ? '30 20' : undefined} />;
  switch (h.kozep ?? 'terelo') {
    case 'nincs': return null;
    case 'terelo': return szag;
    case 'zaro': return vonal(felezo, false);
    case 'zaro-terelo': return <>{vonal(felezo - 5, false)}{vonal(felezo + 5, true)}</>;
    case 'terelo-zaro': return <>{vonal(felezo - 5, true)}{vonal(felezo + 5, false)}</>;
  }
}

function Vasut({ h }: { h: SzakaszHelyzet }) {
  const { url } = useAlap();
  const { bal, jobb, felezo } = meretek(h);
  const { y, feny, rud } = h.vasut!;
  return (
    <g>
      <rect y={y - 27} width={W} height={54} fill={url('kavics')} />
      {Array.from({ length: 25 }, (_, i) => <rect key={i} x={i * 20 + 3} y={y - 23} width={9} height={46} rx={1} fill="#6d5138" stroke="#4e3a28" strokeWidth={0.8} />)}
      <rect x={bal - 6} y={y - 27} width={jobb - bal + 12} height={54} fill="#4a4f54" stroke="#2f3438" />
      <path d={`M${bal - 6} ${y - 4}H${jobb + 6}M${bal - 6} ${y + 4}H${jobb + 6}`} stroke="#33383c" strokeWidth={1.5} />
      {[-13, 13].map((o) => (
        <g key={o}>
          <path d={`M0 ${y + o}H${W}`} stroke="#33302c" strokeWidth={7} />
          <path d={`M0 ${y + o - 1}H${W}`} stroke="#d3dade" strokeWidth={2.6} />
        </g>
      ))}
      <path d={`M${felezo + 4} ${y + 52}H${jobb - 3}`} stroke="#f7f7f2" strokeWidth={7} />
      {feny && (
        <g transform={`translate(${jobb + 34} ${y + 74})`}>
          <ellipse cx={6} cy={50} rx={9} ry={4} fill="#000" opacity={0.3} />
          <path d="M0 0V50" stroke="#8b949b" strokeWidth={5} />
          <g transform="translate(0 -34)">
            {[28, -28].map((a) => <g key={a} transform={`rotate(${a})`}><rect x={-34} y={-6} width={68} height={12} rx={2} fill="#fff" stroke="#d8121b" strokeWidth={3} /></g>)}
            {[28, -28].map((a) => <rect key={a} x={-31} y={-4} width={62} height={8} fill="#fff" transform={`rotate(${a})`} />)}
          </g>
          <path d="M-22-8H22L15 24 6 38H-6L-15 24z" fill="#1c2226" stroke="#f2f4f5" strokeWidth={2} />
          {[-11, 11].map((x, i) => (
            <g key={x} className={feny === 'piros' && i === 0 ? 'index' : undefined}>
              {feny === 'piros' && <circle cx={x} cy={4} r={14} fill="#ff2d20" opacity={0.35} />}
              <circle cx={x} cy={4} r={7.5} fill={feny === 'piros' ? '#ff2d20' : '#4b1512'} />
            </g>
          ))}
          <g className={feny === 'feher' ? 'index' : undefined}>
            {feny === 'feher' && <circle cy={25} r={13} fill="#fff" opacity={0.45} />}
            <circle cy={25} r={6.5} fill={feny === 'feher' ? '#fff' : '#3c4246'} />
          </g>
        </g>
      )}
      {rud && (
        <g>
          <rect x={jobb + 6} y={y + 31} width={15} height={17} rx={2} fill="#6d757b" stroke="#2f3438" />
          <path d={`M${jobb + 10} ${y + 44}H${felezo + (rud === 'nyitva' ? 60 : 10)}`} stroke="#000" strokeOpacity={0.3} strokeWidth={7} />
          <g transform={rud === 'zarva' ? undefined : `rotate(${rud === 'mozog' ? 38 : 76} ${jobb + 13} ${y + 39})`}>
            <path d={`M${jobb + 10} ${y + 39}H${felezo + 6}`} stroke="#fff" strokeWidth={7} />
            <path d={`M${jobb + 2} ${y + 39}H${felezo + 6}`} stroke="#d8121b" strokeWidth={7} strokeDasharray="13 12" />
          </g>
          {rud === 'mozog' && <Ut d={`M${felezo + 14} ${y + 22}Q${felezo + 8} ${y - 12} ${felezo + 34} ${y - 36}`} />}
        </g>
      )}
    </g>
  );
}

function Rajz({ h }: { h: SzakaszHelyzet }) {
  const { url } = useAlap();
  const { sav, bal, jobb, felezo } = meretek(h);
  const varos = h.kornyezet !== 'videk';
  const j = varos ? 28 : 12;
  const v = szorolo(h.id);
  const tiltott = [...(h.tablak ?? []).map((t) => [t.oldal, t.y] as const), ...(h.vasut ? [['jobb', h.vasut.y + 60], ['jobb', h.vasut.y], ['bal', h.vasut.y]] as const : [])];
  const szabad = (o: 'bal' | 'jobb', y: number, r: number) => !tiltott.some(([to, ty]) => to === o && Math.abs(ty - y) < r + 44) && !(h.vasut && Math.abs(h.vasut.y - y) < r + 34);
  const diszek = (['bal', 'jobb'] as const).flatMap((o) => {
    const szel = o === 'bal' ? bal - j : W - jobb - j;
    const kozep = o === 'bal' ? szel / 2 : W - szel / 2;
    return [40, 130, 220, 310, 400, 490].map((y0, i) => {
      const y = y0 + v() * 20;
      const haz = varos && (i + (o === 'bal' ? 0 : 1)) % 2 === 0 && szel > 70;
      const [a, b, c] = [v(), v(), v()];
      if (haz && szabad(o, y, 45)) {
        const w = Math.min(96, szel - 14);
        return <Haz key={o + i} x={(o === 'bal' ? -10 : W - w + 10)} y={y - 40} w={w} h={74 + a * 14} v={b} />;
      }
      const r = Math.min(szel / 2 - 5, 16 + a * 12);
      return szabad(o, y, r) && r > 8 && <Fa key={o + i} x={kozep + (b - 0.5) * Math.max(0, szel - 2 * r - 6)} y={y} r={r} v={c} />;
    });
  });
  return (
    <>
      <rect width={W} height={H} fill={url('fu')} />
      {!varos && [0, 1].map((o) => <g key={o} opacity={0.5}>{Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${o ? W - i * 13 - 4 : i * 13 + 4} 0V${H}`} stroke="#c2b25a" strokeWidth={6} />)}</g>)}
      <rect x={bal - j} width={jobb - bal + 2 * j} height={H} fill={url(varos ? 'jarda' : 'kavics')} />
      {varos && <rect x={bal - 5} width={jobb - bal + 10} height={H} fill="#e7e4dc" />}
      <rect x={bal} width={jobb - bal} height={H} fill={url('aszfalt')} />
      {Array.from({ length: h.savok.szembe + h.savok.sajat }, (_, i) => [0.28, 0.72].map((t) => <rect key={`${i}${t}`} x={bal + sav * (i + t) - 5} width={10} height={H} fill="#000" opacity={0.07} />))}
      <path d={`M${bal + sav * 0.4} 90l9 34-6 22 11 30-4 26`} fill="none" stroke="#3f454a" strokeWidth={1.6} opacity={0.7} />
      <rect x={jobb - sav * 0.8} y={440} width={sav * 0.5} height={46} fill="#4f555a" opacity={0.6} />
      {!varos && [bal + 5, jobb - 5].map((x) => <path key={x} d={`M${x} 0V${H}`} stroke="#f4f4ee" strokeWidth={3} />)}
      {h.villamospalya && [-19, 19].map((o) => (
        <g key={o}>
          <rect x={felezo + o - 14} width={28} height={H} fill="#7b7f80" opacity={0.55} />
          {[-9, 9].map((s) => <g key={s}><path d={`M${felezo + o + s} 0V${H}`} stroke="#2c3135" strokeWidth={5} /><path d={`M${felezo + o + s - 0.6} 0V${H}`} stroke="#c8d0d5" strokeWidth={1.8} /></g>)}
        </g>
      ))}
      {h.savok.szembe > 0 && !h.villamospalya && <Kozep h={h} />}
      {Array.from({ length: h.savok.sajat - 1 }, (_, i) => <path key={i} d={`M${felezo + sav * (i + 1)} 0V${H}`} stroke="#f4f4ee" strokeWidth={4} strokeDasharray="26 22" />)}
      {Array.from({ length: Math.max(0, h.savok.szembe - 1) }, (_, i) => <path key={i} d={`M${bal + sav * (i + 1)} 0V${H}`} stroke="#f4f4ee" strokeWidth={4} strokeDasharray="26 22" />)}
      {h.nyitottKerekparsav && [bal + 27, jobb - 27].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 0V${H}`} stroke="#f4f4ee" strokeWidth={3} strokeDasharray="14 11" />
          {[70, 330].map((y) => (
            <g key={y} transform={`translate(${i ? jobb - 13 : bal + 13} ${y})${i ? '' : ' rotate(180)'}`} fill="none" stroke="#f4f4ee" strokeWidth={1.8}>
              <circle cx={-6} cy={6} r={4.6} /><circle cx={6} cy={6} r={4.6} /><path d="M-6 6-2-3H5L6 6M5-3 1 6-2-3-3-6M5-3V-7H8" />
            </g>
          ))}
        </g>
      ))}
      {h.megszunik !== undefined && (
        <g>
          {[70, 150].map((d) => <path key={d} transform={`translate(${jobb - sav / 2} ${h.megszunik! + sav + d})`} d="M9 26V8L-6-4-2-10-22-13-14 5-10 0 1 9V26z" fill="#f4f4ee" />)}
          <path d={`M${jobb + 1} ${h.megszunik + sav}C${jobb} ${h.megszunik + sav * 0.5} ${jobb - sav} ${h.megszunik + sav * 0.5} ${jobb - sav} ${h.megszunik}V0H${jobb + 1}z`} fill={url(varos ? 'jarda' : 'fu')} stroke="#e7e4dc" strokeWidth={5} />
        </g>
      )}
      {h.zebra !== undefined && (
        <g>
          <rect x={bal} y={h.zebra - 30} width={jobb - bal} height={60} fill={url('aszfalt')} />
          {Array.from({ length: Math.floor((jobb - bal - 6) / 17.5) }, (_, i) => <rect key={i} x={bal + 6 + i * 17.5} y={h.zebra! - 20} width={11} height={40} fill="#f7f7f2" />)}
          {[bal - 24, jobb + 8].map((x) => <rect key={x} x={x} y={h.zebra! - 20} width={16} height={40} fill="#e0c04a" stroke="#b89a2c" strokeDasharray="2 3" />)}
        </g>
      )}
      <Csatornafedel x={felezo + sav * 0.5} y={24} />
      {h.vasut && <Vasut h={h} />}
      {diszek}
      {h.akadaly && (
        <g>
          <rect x={jobb - sav + 8} y={h.akadaly.y} width={sav - 6} height={h.akadaly.hossz} fill={url('fold')} stroke="#7d6237" strokeWidth={3} />
          <ellipse cx={jobb - sav * 0.45} cy={h.akadaly.y + h.akadaly.hossz * 0.4} rx={18} ry={14} fill="#8a6a3d" stroke="#6b5230" />
          <path d={`M${jobb - sav * 0.7} ${h.akadaly.y + h.akadaly.hossz * 0.66}h34`} stroke="#5a6268" strokeWidth={9} strokeLinecap="round" />
          {[h.akadaly.y - 9, h.akadaly.y + h.akadaly.hossz + 9].map((y) => (
            <g key={y}>
              <path d={`M${jobb - sav + 6} ${y}H${jobb}`} stroke="#fff" strokeWidth={9} />
              <path d={`M${jobb - sav + 6} ${y}H${jobb}`} stroke="#d8121b" strokeWidth={9} strokeDasharray="12 11" />
              <circle cx={jobb - sav + 8} cy={y} r={5} fill="#ffb300" className="index" />
            </g>
          ))}
          {[0.25, 0.5, 0.75].map((t) => (
            <g key={t} transform={`translate(${jobb - sav + 5} ${h.akadaly!.y + h.akadaly!.hossz * t})`}><rect x={-7} y={-7} width={14} height={14} rx={2} fill="#d9601a" /><circle r={5} fill="#f2f2ee" /><circle r={2.6} fill="#ee6a1c" /></g>
          ))}
        </g>
      )}
      {h.jarmuvek.filter((x) => x.ut).map((x) => <Ut key={x.jel} d={nyil(h, x)} sajat={x.sajat} />)}
      {h.savjelzok && (
        <g>
          <rect x={felezo - 14} y={128} width={jobb - felezo + 40} height={12} fill="#000" opacity={0.25} />
          <rect x={jobb + 16} y={112} width={14} height={14} rx={2} fill="#6d757b" stroke="#2f3438" />
          <rect x={felezo - 14} y={115} width={jobb - felezo + 36} height={8} fill="#aab2b8" stroke="#5b646b" />
          {h.savjelzok.map((s, i) => (
            <g key={i} transform={`translate(${jobb - sav * (i + 0.5)} 119)`}>
              <rect x={-25} y={-25} width={50} height={50} rx={6} fill="#14181c" stroke="#dfe4e8" strokeWidth={2} />
              {s === 'piros' && <path d="M-14-14 14 14M14-14-14 14" stroke="#ff2d20" strokeWidth={7} strokeLinecap="round" />}
              {s === 'zold' && <path d="M0-16V14M-11 4 0 15 11 4" stroke="#22d65a" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
              {s === 'sarga' && <path className="index" d="M13-13-12 12M-13-3V13H3" stroke="#ffc21a" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          ))}
        </g>
      )}
      {h.gyalogosok?.map((g, i) => <Gyalogos key={i} x={g.x} y={g.y} szog={g.irany === 'jobb' ? 90 : -90} v={i} k={g.gyermek ? 0.95 : 1.25} />)}
      {h.jarmuvek.map((x) => {
        const cx = savX(h, x);
        const fel = x.sav > 0;
        return (
          <g key={x.jel}>
            <g transform={`translate(${cx} ${x.y})${fel ? '' : ' rotate(180)'}`}><Jarmu fajta={x.fajta} jel={x.jel} sajat={x.sajat} index={x.index} fek={x.fek} /></g>
            <Jel x={cx} y={x.y + (fel ? 1 : -1) * Math.min(JELHELY[x.fajta], HOSSZ[x.fajta] + 14)} jel={x.jel} sajat={x.sajat} />
          </g>
        );
      })}
      {h.tablak?.map((t) => {
        const kep = tablaKeres(t.tabla)?.kep;
        return kep && <TablaKep key={t.tabla + t.y} x={t.oldal === 'jobb' ? jobb + 48 : bal - 48} y={t.y} href={kep} />;
      })}
      {h.meret?.map((m) => {
        const all = m.x1 === m.x2;
        const [tx, ty] = all ? [m.x1 + 34, (m.y1 + m.y2) / 2] : [(m.x1 + m.x2) / 2, m.y1 - 20];
        return (
          <g key={m.szoveg}>
            <path d={`M${m.x1} ${m.y1}L${m.x2} ${m.y2}`} stroke="#fff" strokeWidth={7} />
            <path d={`M${m.x1} ${m.y1}L${m.x2} ${m.y2}`} stroke="#14181c" strokeWidth={2.6} />
            {[[m.x1, m.y1], [m.x2, m.y2]].map(([x, y]) => <path key={`${x}${y}`} d={all ? `M${x - 9} ${y}H${x + 9}` : `M${x} ${y - 9}V${y + 9}`} stroke="#14181c" strokeWidth={3.4} />)}
            <rect x={tx - 29} y={ty - 13} width={58} height={26} rx={6} fill="#fff" stroke="#14181c" strokeWidth={1.6} />
            <text x={tx} y={ty + 1} textAnchor="middle" dominantBaseline="central" fontFamily="system-ui, sans-serif" fontSize={16} fontWeight={700} fill="#14181c">{m.szoveg}</text>
          </g>
        );
      })}
    </>
  );
}

export const Szakasz = ({ h }: { h: SzakaszHelyzet }) => <Vaszon w={W} h={H} leiras={h.leiras}><Rajz h={h} /></Vaszon>;
