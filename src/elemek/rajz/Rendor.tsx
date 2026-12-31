import type { Irany } from '../../tartalom/sema';

export type RendorJel = 'oldalt' | 'fel' | 'mogott' | 'elott' | 'leeresztve';

// A felülnézeti alak alapból felfelé (a "fent" kar felé) néz.
const FORDUL: Record<Irany, number> = { fent: 0, jobb: 90, lent: 180, bal: 270 };
const INGUJJ = '#dff04a';
const KESZTYU = '#ffffff';

function Kar({ d, x, y }: { d: string; x: number; y: number }) {
  return (
    <>
      <path d={d} fill="none" stroke="#14181c" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={INGUJJ} strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x} cy={y} r={5.5} fill={KESZTYU} stroke="#14181c" strokeWidth={1.4} />
    </>
  );
}

/** A forgalmat irányító rendőr a kereszteződés közepén, felülnézetből. */
export function Rendor({ x, y, nez, jel }: { x: number; y: number; nez: Irany; jel: RendorJel }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${FORDUL[nez]}) scale(1.15)`}>
      <ellipse cx={4} cy={5} rx={24} ry={17} fill="#000" opacity={0.3} />
      <circle r={26} fill="#fff" opacity={0.16} />
      {jel === 'oldalt' && <><Kar d="M-12 0H-40" x={-44} y={0} /><Kar d="M12 0H40" x={44} y={0} /></>}
      {jel === 'mogott' && <><Kar d="M-12 0H-40" x={-44} y={0} /><Kar d="M12 0Q28 6 22 26" x={19} y={30} /></>}
      {jel === 'elott' && <><Kar d="M13-2V-38" x={13} y={-43} /><Kar d="M-13-2Q-26-16-8-26" x={-3} y={-27} /></>}
      <path d="M-6-4-5-14M6-4 5-14" stroke="#16202c" strokeWidth={7} strokeLinecap="round" />
      <ellipse rx={18} ry={10.5} fill={INGUJJ} stroke="#14181c" strokeWidth={1.4} />
      <path d="M-10-9V9M10-9V9" stroke="#e8edf0" strokeWidth={3} />
      <circle cy={-1} r={9.5} fill="#1c3a66" stroke="#0e1f38" strokeWidth={1.4} />
      <path d="M-8.5-6Q0-17 8.5-6Q0-10-8.5-6z" fill="#10151b" />
      <circle cy={-1} r={3} fill="#e6c34a" />
      {jel === 'fel' && <g><path d="M13-2 17-10" stroke={INGUJJ} strokeWidth={9} strokeLinecap="round" /><circle cx={18} cy={-12} r={7} fill={KESZTYU} stroke="#14181c" strokeWidth={1.4} /></g>}
    </g>
  );
}

const VKar = ({ d, x, y }: { d: string; x: number; y: number }) => (
  <>
    <path d={d} fill="none" stroke="#14181c" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} fill="none" stroke={INGUJJ} strokeWidth={9.5} strokeLinecap="round" strokeLinejoin="round" />
    <circle cx={x} cy={y} r={6.5} fill={KESZTYU} stroke="#14181c" strokeWidth={1.3} />
  </>
);

/** Kis kép arról, hogyan néz ki a jelzés szemből: a feltartott kar felülről alig látszana. */
export function RendorSzembol({ x, y, jel }: { x: number; y: number; jel: RendorJel }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={150} height={172} rx={12} fill="#c5dcea" stroke="#14181c" strokeWidth={2} />
      <path d="M1 128H149V160Q149 171 138 171H12Q1 171 1 160z" fill="#8b949b" />
      <g transform="translate(75 60)">
        <ellipse cy={84} rx={28} ry={6} fill="#000" opacity={0.3} />
        {jel === 'mogott' && <VKar d="M-15 4Q-34 14-24 32" x={-20} y={35} />}
        <path d="M-7 40V80M7 40V80" stroke="#16202c" strokeWidth={12} />
        <path d="M-13 82H-3M3 82H13" stroke="#0b0f13" strokeWidth={7} strokeLinecap="round" />
        <path d="M-17 2Q0-7 17 2L14 44H-14z" fill={INGUJJ} stroke="#14181c" strokeWidth={1.4} />
        <path d="M-14 24H14M-14 33H14" stroke="#e8edf0" strokeWidth={4} />
        <path d="M0-2V44" stroke="#14181c" strokeOpacity={0.5} />
        <circle cy={-14} r={11} fill="#e8b48c" stroke="#14181c" strokeWidth={1.2} />
        <path d="M-13-18Q-14-31 0-31T13-18z" fill="#1c3a66" stroke="#0e1f38" />
        <path d="M-13-18Q0-13 13-18L11-15Q0-10-11-15z" fill="#10151b" />
        <circle cy={-24} r={2.6} fill="#e6c34a" />
        <path d="M-5-12v1M5-12v1M-4-6Q0-4 4-6" stroke="#14181c" strokeWidth={1.8} strokeLinecap="round" fill="none" />
        {jel === 'oldalt' && <><VKar d="M-15 4H-54" x={-59} y={4} /><VKar d="M15 4H54" x={59} y={4} /></>}
        {jel === 'fel' && <><VKar d="M-15 4-19 -36" x={-19} y={-43} /><VKar d="M16 5 21 38" x={21} y={43} /></>}
        {jel === 'leeresztve' && <><VKar d="M-16 5-21 38" x={-21} y={43} /><VKar d="M16 5 21 38" x={21} y={43} /></>}
        {jel === 'mogott' && <><VKar d="M15 4H50" x={54} y={4} /><path d="M50-8V2M54-10V2M58-8V2" stroke={KESZTYU} strokeWidth={3.4} strokeLinecap="round" /></>}
        {jel === 'elott' && <><VKar d="M-15 4-22 14" x={-24} y={17} /><circle cx={-24} cy={17} r={9.5} fill={KESZTYU} stroke="#14181c" strokeWidth={1.4} /><VKar d="M16 5Q34 22 14 24H2" x={-3} y={24} /></>}
      </g>
      <text x={75} y={164} textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize={15} fontWeight={700} fill="#14181c">A jelzés szemből</text>
    </g>
  );
}
