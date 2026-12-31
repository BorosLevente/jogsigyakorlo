import type { ReactNode } from 'react';
import type { JarmuFajta } from '../../tartalom/sema';
import { useAlap } from './alap';

// Felülnézeti járművek. Az orruk felfelé néz, az orr közepe a (0, 0) pont.
export const HOSSZ: Record<JarmuFajta, number> = { auto: 72, taxi: 72, busz: 134, villamos: 150, mento: 88, kerekpar: 46, motor: 48, traktor: 62, hokotro: 96, teherauto: 118, rendor: 74 };
export const SZEL: Record<JarmuFajta, number> = { auto: 34, taxi: 34, busz: 42, villamos: 36, mento: 38, kerekpar: 18, motor: 20, traktor: 38, hokotro: 46, teherauto: 42, rendor: 34 };
/** Hol legyen a betűjel: az orrtól mérve. */
export const JELHELY: Record<JarmuFajta, number> = { auto: 41, taxi: 41, busz: 60, villamos: 58, mento: 58, kerekpar: 60, motor: 62, traktor: 43, hokotro: 66, teherauto: 74, rendor: 58 };

const SZINEK: Record<string, string> = { A: '#c4342b', B: '#dfe3e6', C: '#2f8f5b', D: '#e0a21b', E: '#7a4fa3' };

function Lampak({ fel, y1, y2, index, fek, villog }: { fel: number; y1: number; y2: number; index?: 'bal' | 'jobb' | 'mind'; fek?: boolean; villog?: boolean }) {
  const oldalak = index === 'mind' ? [-1, 1] : index === 'bal' ? [-1] : index === 'jobb' ? [1] : [];
  return (
    <>
      {[-1, 1].map((o) => (
        <g key={o}>
          <ellipse cx={o * (fel - 5)} cy={y1 + 3} rx={4} ry={2.4} fill="#fffbe0" stroke="#8d949a" strokeWidth={0.6} />
          <rect x={o * (fel - 5) - 4} y={y2 - 3} width={8} height={3} rx={1.2} fill={fek ? '#ff2a1c' : '#a3140d'} />
          {fek && <ellipse cx={o * (fel - 5)} cy={y2 + 2} rx={8} ry={5} fill="#ff2a1c" opacity={0.4} />}
        </g>
      ))}
      {oldalak.map((o) => (
        <g key={`i${o}`} className={villog === false ? undefined : 'index'}>
          {[y1 + 6, y2 - 5].map((y) => (
            <g key={y}>
              <circle cx={o * fel} cy={y} r={9} fill="#ffa200" opacity={0.4} />
              <circle cx={o * fel} cy={y} r={4} fill="#ffb300" stroke="#fff3c4" strokeWidth={1} />
            </g>
          ))}
        </g>
      ))}
    </>
  );
}

function Kerekek({ fel, hol, h = 13 }: { fel: number; hol: number[]; h?: number }) {
  return <>{hol.flatMap((y) => [-1, 1].map((o) => <rect key={`${y}${o}`} x={o * fel - 3.5} y={y} width={7} height={h} rx={2.5} fill="#15181b" />))}</>;
}

/** Sarga vagy kék villogó a tetőn. */
const Villogo = ({ y, w, szin }: { y: number; w: number; szin: string }) => (
  <g>
    <ellipse cx={0} cy={y} rx={w * 0.95} ry={11} fill={szin} opacity={0.35} className="index" />
    <rect x={-w / 2} y={y - 3.5} width={w} height={7} rx={3} fill="#20262c" />
    <rect x={-w / 2 + 1.5} y={y - 2.5} width={w / 2 - 3} height={5} rx={2} fill={szin} />
    <rect x={1.5} y={y - 2.5} width={w / 2 - 3} height={5} rx={2} fill={szin} />
  </g>
);

const UVEG = '#1f2f3c';

function Auto({ szin, taxi }: { szin: string; taxi?: boolean }) {
  const { url } = useAlap();
  const test = 'M-14 11C-14 3-9 0 0 0S14 3 14 11L16 22 17 40V60C17 69 11 72 0 72S-17 69-17 60V40L-16 22z';
  return (
    <>
      <path d={test} fill={szin} />
      <path d={test} fill={url('henger')} stroke="#14181c" strokeOpacity={0.55} strokeWidth={1} />
      <path d="M-9 4C-10 10-11 15-12 20M9 4C10 10 11 15 12 20" fill="none" stroke="#000" strokeOpacity={0.22} strokeWidth={1.2} />
      <path d="M-5 1.6H5" stroke="#14181c" strokeWidth={2} strokeLinecap="round" />
      <path d="M-13.5 25C-9 20 9 20 13.5 25L11 34C6 31.5-6 31.5-11 34z" fill={UVEG} />
      <path d="M-10 25.500C-7 23.5-3 22.7 0 22.600L-4 31.500C-7 31.7-8.5 32.2-9.5 32.700z" fill="#9fc3da" opacity={0.55} />
      <path d="M-14.5 29-12 36V52L-14.8 57zM14.5 29 12 36V52L14.8 57z" fill={UVEG} />
      <path d="M-11 57C-6 59 6 59 11 57L13 63C8 66-8 66-13 63z" fill={UVEG} />
      <path d="M-11 35C-6 32.5 6 32.5 11 35V56C6 58-6 58-11 56z" fill="#fff" opacity={0.16} />
      <path d="M-16.5 25-21 27.5-20 31-16.5 30zM16.5 25 21 27.5 20 31 16.5 30z" fill={szin} stroke="#14181c" strokeOpacity={0.5} strokeWidth={0.8} />
      {taxi && <rect x={-9} y={35} width={18} height={6} rx={2} fill="#fff" stroke="#222" />}
    </>
  );
}

const TEST: Record<JarmuFajta, (szin: string, url: (s: string) => string) => ReactNode> = {
  auto: (szin) => <Auto szin={szin} />,
  taxi: () => <Auto szin="#f3c613" taxi />,
  rendor: () => (
    <>
      <Auto szin="#eef1f4" />
      <path d="M-16.5 20H-13V62H-16.5zM16.5 20H13V62H16.5z" fill="#1d4fa8" />
      <path d="M-9 4H9L8 11H-8z" fill="#1d4fa8" />
      <Villogo y={33} w={26} szin="#2b6bff" />
    </>
  ),
  mento: (_, url) => (
    <>
      <path d="M-15 12C-14 3-9 0 0 0S14 3 15 12L18 22H19V84Q19 88 15 88H-15Q-19 88-19 84V22H-18z" fill="#f7f5e9" />
      <path d="M-15 12C-14 3-9 0 0 0S14 3 15 12L18 22H19V84Q19 88 15 88H-15Q-19 88-19 84V22H-18z" fill={url('henger')} stroke="#14181c" strokeOpacity={0.55} />
      <path d="M-15 17C-9 12 9 12 15 17L14 26C8 23-8 23-14 26z" fill={UVEG} />
      <path d="M-19 40H-13V84H-19zM19 40H13V84H19z" fill="#d6241c" />
      <path d="M-19 44l6 6v7l-6-6zM-19 60l6 6v7l-6-6zM19 44l-6 6v7l6-6zM19 60l-6 6v7l6-6z" fill="#f7e64a" />
      <path d="M0 72V84M-6 78H6" stroke="#d6241c" strokeWidth={4} />
      <Villogo y={34} w={30} szin="#2b6bff" />
      <Villogo y={85} w={22} szin="#2b6bff" />
    </>
  ),
  busz: (_, url) => (
    <>
      <rect x={-21} width={42} height={134} rx={7} fill="#1f77b8" />
      <rect x={-21} width={42} height={134} rx={7} fill={url('henger')} stroke="#14181c" strokeOpacity={0.6} />
      <path d="M-18 4Q0-1 18 4L17 13H-17z" fill={UVEG} />
      <path d="M-14 5-6 4-9 12H-15z" fill="#9fc3da" opacity={0.55} />
      <rect x={-16} y={17} width={32} height={112} rx={3} fill="#eef2f4" opacity={0.92} />
      <rect x={-11} y={24} width={22} height={18} rx={2} fill="#c9d1d6" stroke="#9aa4ab" />
      <rect x={-11} y={96} width={22} height={24} rx={2} fill="#c9d1d6" stroke="#9aa4ab" />
      <path d="M-8 100V116M-3 100V116M3 100V116M8 100V116M-8 28H8M-8 33H8M-8 38H8" stroke="#8d979e" />
      <path d="M-21 3-26 0-27 8-21 9zM21 3 26 0 27 8 21 9z" fill="#20262c" />
    </>
  ),
  villamos: (_, url) => (
    <>
      <path d="M-13 3Q0-3 13 3L18 14V136L13 147Q0 153-13 147L-18 136V14z" fill="#f0bd12" />
      <path d="M-13 3Q0-3 13 3L18 14V136L13 147Q0 153-13 147L-18 136V14z" fill={url('henger')} stroke="#14181c" strokeOpacity={0.6} />
      <path d="M-12 5Q0 0 12 5L15 14H-15z" fill={UVEG} />
      <path d="M-12 145Q0 150 12 145L15 136H-15z" fill={UVEG} />
      <rect x={-12} y={19} width={24} height={52} rx={3} fill="#f7f3e6" />
      <rect x={-12} y={79} width={24} height={52} rx={3} fill="#f7f3e6" />
      <path d="M-18 73H18M-18 77H18" stroke="#3a3f44" strokeWidth={2.4} />
      <path d="M-12 88 0 98 12 88M-12 108 0 98 12 108M-13 98H13" fill="none" stroke="#4a5157" strokeWidth={2} />
      <rect x={-7} y={114} width={14} height={11} rx={1.5} fill="#c3cacf" stroke="#8d979e" />
    </>
  ),
  teherauto: (szin, url) => (
    <>
      <path d="M-18 6Q-17 0-10 0H10Q17 0 18 6V28H-18z" fill={szin} />
      <path d="M-18 6Q-17 0-10 0H10Q17 0 18 6V28H-18z" fill={url('henger')} stroke="#14181c" strokeOpacity={0.6} />
      <path d="M-16 5Q0 0 16 5L15 13H-15z" fill={UVEG} />
      <rect x={-6} y={27} width={12} height={8} fill="#2a2f34" />
      <rect x={-21} y={33} width={42} height={85} rx={2} fill="#e9ecee" stroke="#14181c" strokeOpacity={0.6} />
      <rect x={-21} y={33} width={42} height={85} rx={2} fill={url('henger')} />
      <path d="M-21 47H21M-21 61H21M-21 75H21M-21 89H21M-21 103H21" stroke="#aab2b8" />
      <path d="M-18 4-24 1-25 9-18 10zM18 4 24 1 25 9 18 10z" fill="#20262c" />
    </>
  ),
  traktor: (_, url) => (
    <>
      <rect x={-19} y={32} width={11} height={27} rx={4} fill="#17191b" />
      <rect x={8} y={32} width={11} height={27} rx={4} fill="#17191b" />
      <path d="M-19 37H-8M-19 43H-8M-19 49H-8M-19 55H-8M8 37H19M8 43H19M8 49H19M8 55H19" stroke="#454b50" strokeWidth={2} />
      <rect x={-15} y={6} width={7} height={14} rx={2.5} fill="#17191b" />
      <rect x={8} y={6} width={7} height={14} rx={2.5} fill="#17191b" />
      <path d="M-7 3Q0-2 7 3V32H-7z" fill="#2e7d32" />
      <path d="M-7 3Q0-2 7 3V32H-7z" fill={url('henger')} stroke="#14181c" strokeOpacity={0.6} />
      <circle cx={5} cy={20} r={2.2} fill="#222" />
      <rect x={-11} y={30} width={22} height={27} rx={4} fill="#246428" stroke="#14181c" strokeOpacity={0.6} />
      <rect x={-8} y={33} width={16} height={5} rx={1.5} fill={UVEG} />
      <path d="M0 57V62" stroke="#333" strokeWidth={4} />
    </>
  ),
  hokotro: (_, url) => (
    <>
      <path d="M-24 10 22-1 25 5-21 17z" fill="#f28c1a" stroke="#14181c" strokeWidth={1.2} />
      <path d="M-22 13 23 2" stroke="#ffd08a" strokeWidth={2} />
      <path d="M-6 10V20M6 8V20" stroke="#333" strokeWidth={4} />
      <rect x={-18} y={18} width={36} height={24} rx={5} fill="#f28c1a" stroke="#14181c" strokeOpacity={0.6} />
      <rect x={-18} y={18} width={36} height={24} rx={5} fill={url('henger')} />
      <path d="M-15 22Q0 17 15 22L14 29H-14z" fill={UVEG} />
      <rect x={-20} y={45} width={40} height={51} rx={3} fill="#d9730c" stroke="#14181c" strokeOpacity={0.6} />
      <rect x={-15} y={50} width={30} height={40} rx={2} fill="#d9d3c4" />
      <path d="M-13 58Q-4 52 2 60T13 58M-13 72Q-4 66 2 74T13 72" fill="none" stroke="#b9b09b" strokeWidth={2} />
      <Villogo y={37} w={26} szin="#ffae00" />
    </>
  ),
  kerekpar: (szin) => (
    <>
      <path d="M0 0V14M0 30V46" stroke="#15181b" strokeWidth={3.4} strokeLinecap="round" />
      <path d="M0 10V38" stroke="#d9352b" strokeWidth={2.6} />
      <path d="M-9 13Q0 8 9 13" fill="none" stroke="#2a2f34" strokeWidth={2.6} strokeLinecap="round" />
      <path d="M-5 30-6 24M5 30 6 24" stroke="#2f3e57" strokeWidth={5} strokeLinecap="round" />
      <path d="M-8 24-8 14M8 24 8 14" stroke="#e8b48c" strokeWidth={3.4} strokeLinecap="round" />
      <ellipse cx={0} cy={26} rx={9.5} ry={7} fill={szin} stroke="#14181c" strokeOpacity={0.5} />
      <ellipse cx={0} cy={21} rx={5.5} ry={6.5} fill="#f4f6f7" stroke="#14181c" strokeOpacity={0.6} />
      <path d="M-2.5 16.500V25.500M2.5 16.500V25.5" stroke="#555f67" strokeWidth={1.2} />
    </>
  ),
  motor: (szin) => (
    <>
      <path d="M0 0V13M0 36V48" stroke="#15181b" strokeWidth={6} strokeLinecap="round" />
      <path d="M-5 9Q0 4 5 9L6 22 5 40H-5L-6 22z" fill={szin} stroke="#14181c" strokeOpacity={0.6} />
      <path d="M-10 15Q0 9 10 15" fill="none" stroke="#2a2f34" strokeWidth={3} strokeLinecap="round" />
      <path d="M-9 25-9 16M9 25 9 16" stroke="#2a2f34" strokeWidth={4} strokeLinecap="round" />
      <ellipse cx={0} cy={28} rx={10.5} ry={7.5} fill="#2a3138" />
      <circle cx={0} cy={22} r={7} fill="#eceff1" stroke="#14181c" strokeOpacity={0.7} />
      <path d="M-5 18.500Q0 14 5 18.5" stroke={UVEG} strokeWidth={3} fill="none" />
    </>
  ),
};

const KEREK: Partial<Record<JarmuFajta, [number, number[], number?]>> = {
  auto: [16.5, [11, 50]], taxi: [16.5, [11, 50]], mento: [18.5, [12, 64]], rendor: [16.5, [11, 50]], busz: [20.5, [20, 92], 17], teherauto: [20.5, [10, 78, 95], 15], hokotro: [19, [22, 60, 76], 14],
};
const LAMPA: Partial<Record<JarmuFajta, [number, number, number]>> = {
  auto: [16, 1, 71], taxi: [16, 1, 71], mento: [18, 1, 87], rendor: [16, 1, 71], busz: [20, 0, 133], villamos: [17, 5, 146], teherauto: [20, 0, 117], motor: [6, 8, 46], traktor: [14, 4, 60], hokotro: [19, 18, 95],
};

export function Jarmu({ fajta, sajat, jel, index, fek }: { fajta: JarmuFajta; sajat?: boolean; jel: string; index?: 'bal' | 'jobb' | 'mind'; fek?: boolean }) {
  const { url } = useAlap();
  const h = HOSSZ[fajta];
  const w = SZEL[fajta];
  const l = LAMPA[fajta];
  const k = KEREK[fajta];
  return (
    <g>
      <rect x={-w / 2 + 3} y={5} width={w + 2} height={h} rx={w / 3} fill="#000" opacity={0.28} />
      {k && <Kerekek fel={k[0]} hol={k[1]} h={k[2]} />}
      {TEST[fajta](sajat ? '#2468c4' : (SZINEK[jel] ?? '#c4342b'), url)}
      {l && <Lampak fel={l[0]} y1={l[1]} y2={l[2]} index={index} fek={fek} />}
    </g>
  );
}

/** Jól olvasható betűjel; mindig álló helyzetű, bármerre néz a jármű. */
export function Jel({ x, y, jel, sajat }: { x: number; y: number; jel: string; sajat?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={13} fill={sajat ? '#0f3f86' : '#fff'} stroke={sajat ? '#fff' : '#14181c'} strokeWidth={2} />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="central" fontFamily="system-ui, sans-serif" fontWeight={700} fontSize={jel.length > 1 ? 14 : 17} fill={sajat ? '#fff' : '#14181c'}>{jel}</text>
    </g>
  );
}
