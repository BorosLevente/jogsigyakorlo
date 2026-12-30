import type { Elsosegely, Helyzet, Kerdes, Lecke, LeckeFej, Tabla, Tema, VizsgaKonfig } from './sema';
import { leckeSzetbont } from './lecke-olvaso';
import vizsgaJson from '../../content/vizsga.json';
import temakJson from '../../content/temak.json';
import tablakJson from '../../content/tablak.json';
import elsosegelyJson from '../../content/elsosegely.json';
import helyzetekJson from '../../content/helyzetek.json';

// A fájlok helyességét a build előtti ellenőrzés garantálja, ezért itt elég a típus.
export const VIZSGA = vizsgaJson as VizsgaKonfig;
export const TEMAK = temakJson as Tema[];
export const TABLAK = tablakJson as unknown as Tabla[];
export const ELSOSEGELY = elsosegelyJson as unknown as Elsosegely;
export const HELYZETEK = helyzetekJson as unknown as Helyzet[];

const kerdesFajlok = import.meta.glob<Kerdes[]>('../../content/kerdesek/*.json', { eager: true, import: 'default' });
export const KERDESEK: Kerdes[] = Object.values(kerdesFajlok).flat();

const leckeFajlok = import.meta.glob<string>('../../content/leckek/*.md', { eager: true, query: '?raw', import: 'default' });
export const LECKEK: Lecke[] = Object.values(leckeFajlok)
  .map((nyers) => {
    const { fej, torzs } = leckeSzetbont(nyers);
    return { ...(fej as LeckeFej), torzs };
  })
  .sort((a, b) => a.sorrend - b.sorrend);

export const tablaKeres = (id: string) => TABLAK.find((t) => t.id === id);
export const helyzetKeres = (id: string) => HELYZETEK.find((h) => h.id === id);
export const temaCim = (id: string) => TEMAK.find((t) => t.id === id)?.cim ?? id;
