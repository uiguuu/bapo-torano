// Grava as marcas da ladeira a partir das fontes arquivadas da versão 6. Só precisa rodar de novo se a lista de casos mudar.
import { writeFileSync } from 'node:fs';
import { emParalelo } from '../apoio/paralelo.ts';
import { CASOS_V6 } from './casos-v6.ts';
const marcas = await emParalelo(new URL('./correr-v6.ts', import.meta.url), CASOS_V6, { fontes: new URL('../../../arquivo/v6-fontes/src/', import.meta.url).href });
writeFileSync(new URL('./v6.json', import.meta.url), JSON.stringify(marcas, null, 1));
console.log(marcas.length, 'casos,', marcas.filter((m) => (m as { fase: string }).fase === 'fim').length, 'terminaram');
