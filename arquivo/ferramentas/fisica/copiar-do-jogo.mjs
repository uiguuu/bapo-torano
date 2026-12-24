// Traz do jogo, sem mudar uma vírgula, o Bapinho e as ferramentas de desenho. Só lê de boteco/; só escreve em src/do-jogo/.
import { cpSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export const COPIADOS = ['cena/malha.ts', 'cena/lote.ts', 'cena/modelos/medidas.ts', 'cena/modelos/modelo.ts', 'cena/modelos/facetado.ts', 'cena/pixel/pixel.ts', 'cena/pixel/sombreadores.ts', 'sim/rng.ts'];
const la = (f) => fileURLToPath(new URL(`../../../boteco/src/${f}`, import.meta.url)), ca = (f) => fileURLToPath(new URL(`./src/do-jogo/${f}`, import.meta.url));
export const mudou = (f) => readFileSync(la(f), 'utf8') !== readFileSync(ca(f), 'utf8');
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const f of COPIADOS) { mkdirSync(dirname(ca(f)), { recursive: true }); cpSync(la(f), ca(f)); console.log('copiado', f); }
