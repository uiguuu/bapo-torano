// Grava as marcas a partir das fontes arquivadas da versão 3. Só precisa rodar de novo se a lista de casos mudar.
import { writeFileSync } from 'node:fs';
import { emParalelo } from '../apoio/paralelo.ts';
import { CASOS } from './casos.ts';
const marcas = await emParalelo(new URL('./correr.ts', import.meta.url), CASOS, { fontes: new URL('../../../arquivo/v3-fontes/src/', import.meta.url).href });
writeFileSync(new URL('./v3.json', import.meta.url), JSON.stringify(marcas, null, 1));
console.log(marcas.length, 'casos,', marcas.filter((m) => (m as { fase: string }).fase === 'fim').length, 'terminaram');
