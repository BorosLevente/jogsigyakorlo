import { createContext, useContext, useId, type ReactNode } from 'react';

// Közös rajzelemek: minták, növények, házak, gyalogos, lámpa, tábla.
const Elotag = createContext('');
/** Az egy oldalon lévő rajzok mintái külön azonosítót kapnak, különben egy elrejtett rajz a többiét is eltüntetné. */
export const useAlap = () => {
  const e = useContext(Elotag);
  return { url: (s: string) => `url(#${e}${s})` };
};

/** Ismételhető álvéletlen: ugyanaz a helyzet mindig ugyanúgy néz ki. */
export function szorolo(mag: string): () => number {
  let a = 7;
  for (const c of mag) a = (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Mintak({ e }: { e: string }) {
  const pont = szorolo('minta');
  const szemcse = (db: number, m: number, szinek: string[], r: number) =>
    Array.from({ length: db }, (_, i) => <circle key={i} cx={(pont() * m).toFixed(1)} cy={(pont() * m).toFixed(1)} r={(r * (0.5 + pont())).toFixed(2)} fill={szinek[i % szinek.length]} />);
  return (
    <defs>
      <pattern id={`${e}fu`} width={60} height={60} patternUnits="userSpaceOnUse">
        <rect width={60} height={60} fill="#7fa75c" />
        {szemcse(26, 60, ['#8db56a', '#719a50', '#96bd72'], 2.4)}
        <path d="M8 14l2-6 2 6M38 30l2-6 2 6M20 48l2-6 2 6M50 54l2-5 2 5" stroke="#5f8842" fill="none" />
      </pattern>
      <pattern id={`${e}aszfalt`} width={48} height={48} patternUnits="userSpaceOnUse">
        <rect width={48} height={48} fill="#5d6368" />
        {szemcse(46, 48, ['#686e73', '#535960', '#71777c'], 0.9)}
      </pattern>
      <pattern id={`${e}jarda`} width={16} height={16} patternUnits="userSpaceOnUse">
        <rect width={16} height={16} fill="#c9c5bb" />
        <path d="M0 0H16M0 8H16M4 0V8M12 8V16" stroke="#aeaa9f" strokeWidth={0.9} />
      </pattern>
      <pattern id={`${e}fold`} width={50} height={50} patternUnits="userSpaceOnUse">
        <rect width={50} height={50} fill="#a9824f" />
        {szemcse(40, 50, ['#b8925f', '#957043', '#c2a06f', '#86663c'], 1.6)}
      </pattern>
      <pattern id={`${e}kavics`} width={14} height={14} patternUnits="userSpaceOnUse">
        <rect width={14} height={14} fill="#9a958b" />
        {szemcse(16, 14, ['#b1aca1', '#7f7a71', '#c2bdb2'], 1.4)}
      </pattern>
      <pattern id={`${e}cserep`} width={8} height={7} patternUnits="userSpaceOnUse">
        <path d="M0 6.500H8M0 0V7M4 0V7" stroke="#000" strokeOpacity={0.16} strokeWidth={0.9} />
      </pattern>
      <linearGradient id={`${e}henger`}>
        <stop offset="0" stopColor="#000" stopOpacity={0.38} />
        <stop offset="0.2" stopColor="#000" stopOpacity={0.06} />
        <stop offset="0.4" stopColor="#fff" stopOpacity={0.34} />
        <stop offset="0.75" stopColor="#000" stopOpacity={0.02} />
        <stop offset="1" stopColor="#000" stopOpacity={0.42} />
      </linearGradient>
      {[['nyil', '#ffd23f'], ['nyilte', '#ffffff']].map(([n, szin]) => (
        <marker key={n} id={`${e}${n}`} viewBox="0 0 10 10" refX={5} refY={5} markerWidth={3.6} markerHeight={3.6} orient="auto">
          <path d="M0 0 10 5 0 10 2 5z" fill={szin} />
        </marker>
      ))}
    </defs>
  );
}

export function Vaszon({ w, h, leiras, children }: { w: number; h: number; leiras: string; children: ReactNode }) {
  const e = `r${useId().replace(/[^A-Za-z0-9]/g, '')}`;
  return (
    <svg className="abra" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={leiras}>
      <Mintak e={e} />
      <Elotag value={e}>{children}</Elotag>
    </svg>
  );
}

export function Fa({ x, y, r, v }: { x: number; y: number; r: number; v: number }) {
  const zold = [['#3f6f35', '#4f8541', '#69a054'], ['#4a7a2f', '#5e923b', '#7bb04f'], ['#2f6240', '#3f7a50', '#589565']][Math.floor(v * 3) % 3];
  const lomb = Array.from({ length: 7 }, (_, i) => [(i / 7) * 6.283 + v * 6, 0.62] as const);
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <ellipse cx={r * 0.35} cy={r * 0.4} rx={r * 1.1} ry={r * 1.05} fill="#000" opacity={0.22} />
      {lomb.map(([a, t], i) => <circle key={i} cx={Math.cos(a) * r * t} cy={Math.sin(a) * r * t} r={r * 0.46} fill={zold[0]} />)}
      <circle r={r * 0.78} fill={zold[1]} />
      {lomb.map(([a], i) => <circle key={i} cx={Math.cos(a + 0.4) * r * 0.42 - r * 0.12} cy={Math.sin(a + 0.4) * r * 0.42 - r * 0.12} r={r * 0.2} fill={zold[2]} opacity={0.8} />)}
      <circle cx={-r * 0.25} cy={-r * 0.28} r={r * 0.2} fill="#fff" opacity={0.14} />
    </g>
  );
}

const TETOK = [['#b4553c', '#9c4630', '#c96a4e', '#8a3c28'], ['#7d6a5d', '#6a594e', '#948073', '#5a4a40'], ['#5f6f7d', '#4f5d69', '#758695', '#434f5a'], ['#a8683a', '#91572e', '#bd7d4d', '#7e4a25']];

/** Kontyolt tetős ház felülnézetből; a bal felső oldal kapja a fényt. */
export function Haz({ x, y, w, h, v }: { x: number; y: number; w: number; h: number; v: number }) {
  const { url } = useAlap();
  const [bal, jobb, fent, lent] = TETOK[Math.floor(v * 4) % 4];
  const m = Math.min(w, h) / 2;
  const fekvo = w >= h;
  const [a, b] = fekvo ? [[m, m], [w - m, m]] : [[m, m], [m, h - m]];
  const lap = (p: number[][], szin: string) => <path d={`M${p.map((q) => q.join(' ')).join('L')}z`} fill={szin} stroke="#000" strokeOpacity={0.18} />;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={9} y={10} width={w} height={h} fill="#000" opacity={0.25} />
      <rect x={-3} y={-3} width={w + 6} height={h + 6} fill="#d9d4c8" />
      {lap([[0, 0], [w, 0], fekvo ? b : a, a], fent)}
      {lap([[0, h], [w, h], b, fekvo ? a : b], lent)}
      {lap([[0, 0], a, fekvo ? a : b, [0, h]], bal)}
      {lap([[w, 0], fekvo ? b : a, b, [w, h]], jobb)}
      <rect width={w} height={h} fill={url('cserep')} />
      <path d={`M${a.join(' ')}L${b.join(' ')}`} stroke="#fff" strokeOpacity={0.4} strokeWidth={2.4} />
      <rect x={w * 0.62 + 3} y={h * 0.2 + 3} width={11} height={11} fill="#000" opacity={0.25} />
      <rect x={w * 0.62} y={h * 0.2} width={11} height={11} fill="#a39a8d" stroke="#6d665c" />
      <rect x={w * 0.62 + 3} y={h * 0.2 + 3} width={5} height={5} fill="#3a3632" />
      <rect x={w * 0.2} y={h * 0.62} width={13} height={10} fill="#bcd6e6" stroke="#e8edf0" strokeWidth={1.4} />
    </g>
  );
}

const RUHA = ['#c0392b', '#2e6da4', '#8e5a9b', '#2d7d5a'];
export function Gyalogos({ x, y, szog, v = 0, k = 1 }: { x: number; y: number; szog: number; v?: number; k?: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${szog}) scale(${k})`}>
      <ellipse cx={4} cy={5} rx={15} ry={9} fill="#000" opacity={0.25} />
      <ellipse cx={-5} cy={-8} rx={3.4} ry={6} fill="#2b2f36" />
      <ellipse cx={5} cy={7} rx={3.4} ry={6} fill="#2b2f36" />
      <path d="M-13 1Q-15-7-11-9M13 0Q15 7 11 9" fill="none" stroke="#e8b48c" strokeWidth={4} strokeLinecap="round" />
      <ellipse rx={14} ry={7.5} fill={RUHA[v % 4]} stroke="#14181c" strokeOpacity={0.5} />
      <circle cy={-1} r={6.6} fill={['#4a3222', '#8a5a2b', '#22201f', '#b98a4e'][v % 4]} stroke="#14181c" strokeOpacity={0.5} />
      <path d="M-3-7Q0-9.5 3-7" stroke="#e8b48c" strokeWidth={2.6} fill="none" />
    </g>
  );
}

export type LampaAllas = 'zold' | 'sarga' | 'piros' | 'piros-sarga' | 'villogo-sarga' | 'nyil-jobb' | 'piros-nyil-jobb';
/** Az autós felől nézett lámpa: álló képként, mert így olvasható. */
export function Lampa({ x, y, allas }: { x: number; y: number; allas: LampaAllas }) {
  const nyil = 'M-6-1.800H1V-6L8 0 1 6V1.800H-6z';
  const eg = { piros: allas.startsWith('piros'), sarga: allas === 'sarga' || allas === 'piros-sarga' || allas === 'villogo-sarga', zold: allas === 'zold' || allas === 'nyil-jobb' };
  const szin = { piros: '#ff2d20', sarga: '#ffc21a', zold: '#22d65a' };
  const keszulek = (dx: number, dy: number, s: string, ki: boolean, alak?: boolean) => (
    <g transform={`translate(${dx} ${dy})`}>
      <circle r={9} fill="#0d1012" />
      {ki && <circle r={15} fill={s} opacity={0.32} />}
      {ki ? (alak ? <path d={nyil} fill={s} /> : <circle r={8} fill={s} />) : <circle r={7.5} fill={s} opacity={0.16} />}
      {ki && !alak && <circle cx={-2.5} cy={-3} r={2.4} fill="#fff" opacity={0.7} />}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={5} cy={46} rx={9} ry={4} fill="#000" opacity={0.3} />
      <path d="M0 30V46" stroke="#4c545b" strokeWidth={5} />
      <rect x={-13} y={-34} width={26} height={68} rx={7} fill="#23292e" stroke="#dfe4e8" strokeWidth={1.6} />
      <g className={allas === 'villogo-sarga' ? 'index' : undefined}>
        {keszulek(0, -21, szin.piros, eg.piros)}
        {keszulek(0, 0, szin.sarga, eg.sarga)}
        {keszulek(0, 21, szin.zold, eg.zold, allas === 'nyil-jobb')}
      </g>
      {allas === 'piros-nyil-jobb' && (
        <>
          <rect x={14} y={8} width={26} height={26} rx={7} fill="#23292e" stroke="#dfe4e8" strokeWidth={1.6} />
          {keszulek(27, 21, szin.zold, true, true)}
        </>
      )}
    </g>
  );
}

export function TablaKep({ x, y, href, m = 58 }: { x: number; y: number; href: string; m?: number }) {
  return (
    <g>
      <ellipse cx={x + 5} cy={y + m / 2 + 13} rx={8} ry={3.5} fill="#000" opacity={0.3} />
      <path d={`M${x} ${y + m / 2 - 3}v16`} stroke="#8b949b" strokeWidth={4.5} />
      <image href={href} x={x - m / 2} y={y - m / 2} width={m} height={m} />
    </g>
  );
}

/** A járművek útja: sötét szegély alatt világos vonal, hogy minden háttéren látsszon. */
export function Ut({ d, sajat }: { d: string; sajat?: boolean }) {
  const { url } = useAlap();
  const szin = sajat ? '#ffffff' : '#ffd23f';
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#1a1f24" strokeOpacity={0.45} strokeWidth={9} />
      <path d={d} stroke={szin} strokeWidth={5} strokeDasharray={sajat ? undefined : '12 10'} markerEnd={url(sajat ? 'nyilte' : 'nyil')} />
    </g>
  );
}

export function Csatornafedel({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={8} fill="#474d52" stroke="#3a3f44" strokeWidth={1.5} />
      <path d={`M${x - 5} ${y - 2}h10M${x - 5} ${y + 2}h10M${x} ${y - 6}v12`} stroke="#6a7177" />
    </g>
  );
}
