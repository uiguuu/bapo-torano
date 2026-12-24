import type { Cena } from './cena.ts';
import { BATIDA } from './batida.ts';
import { ESCADARIA } from './escadaria.ts';
import { INCENDIO } from './incendio.ts';
import { PAREDE } from './parede.ts';
import { PILHAS_CENA } from './pilhas.ts';
import { PRATELEIRAS } from './prateleiras.ts';
import { VIDRACA } from './vidraca.ts';
export const CENAS: Cena[] = [ESCADARIA, PILHAS_CENA, PRATELEIRAS, VIDRACA, PAREDE, BATIDA, INCENDIO];
