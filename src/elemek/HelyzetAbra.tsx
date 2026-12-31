import type { Helyzet } from '../tartalom/sema';
import { Kereszt } from './rajz/Kereszt';
import { Szakasz } from './rajz/Szakasz';

export const HelyzetAbra = ({ h }: { h: Helyzet }) => (h.tipus === 'kereszt' ? <Kereszt h={h} /> : <Szakasz h={h} />);
