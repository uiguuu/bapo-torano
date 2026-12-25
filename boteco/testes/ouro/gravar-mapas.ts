// Grava as marcas da ladeira e da vila com o código de agora. Só para uma mudança de propósito nas rodadas, em commit separado que diz o motivo.
import { writeFileSync } from 'node:fs';
import { emParalelo } from '../apoio/paralelo.ts';
import { CASOS, nome } from './casos-mapas.ts';
import type { Marca } from './correr-mapas.ts';

const marcas = await emParalelo<unknown, Marca>(new URL('./correr-mapas.ts', import.meta.url), CASOS);
const ouro = Object.fromEntries(CASOS.map((c, i) => [nome(c), marcas[i]]));
writeFileSync(new URL('./mapas.json', import.meta.url), `${JSON.stringify(ouro, null, 1)}\n`);
for (const [i, c] of CASOS.entries()) console.log(`${nome(c)}: ${marcas[i].fim}, ${marcas[i].marcas.length} marcas`);
