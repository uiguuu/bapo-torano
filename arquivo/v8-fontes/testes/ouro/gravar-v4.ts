// Grava as marcas do quarteirão a partir das fontes arquivadas da versão 4. Só precisa rodar de novo se a lista de casos mudar.
import { writeFileSync } from 'node:fs';
import { emParalelo } from '../apoio/paralelo.ts';
import { CASOS_V4 } from './casos-v4.ts';
const marcas = await emParalelo(new URL('./correr-v4.ts', import.meta.url), CASOS_V4, { fontes: new URL('../../../arquivo/v4-fontes/src/', import.meta.url).href });
writeFileSync(new URL('./v4.json', import.meta.url), JSON.stringify(marcas, null, 1));
console.log(marcas.length, 'casos,', marcas.filter((m) => (m as { fase: string }).fase === 'fim').length, 'terminaram');
