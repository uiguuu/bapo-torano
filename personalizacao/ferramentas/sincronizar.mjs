// Copia do jogo, sem mudar nada lá, o corpo, as poses e o pixel art do Bapinho para src/original/.
// Uso: node ferramentas/sincronizar.mjs            copia
//      node ferramentas/sincronizar.mjs --conferir só diz se a cópia ainda é igual ao jogo
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DE = new URL('../../boteco/src/', import.meta.url), PARA = new URL('../src/original/', import.meta.url);
export const ARQUIVOS = [
  'cena/malha.ts', 'cena/juntas.ts', 'cena/poses.ts', 'cena/poses-briga.ts', 'cena/pixel/sombreadores.ts',
  'cena/modelos/facetado.ts', 'cena/modelos/medidas.ts', 'cena/modelos/modelo.ts',
  'sim/estados.ts', 'sim/parametros.ts', 'sim/tipos.ts', 'sim/util.ts', 'sim/contas.ts', 'sim/regras/ritmo.ts', 'sim/porrada/tabela.ts',
];
/** Única troca feita na cópia: ehGolpe vem de um arquivo de uma linha, e não de golpe.ts, que arrastaria a simulação inteira. */
export const adaptar = (nome, texto) => nome === 'cena/poses-briga.ts' ? texto.replace("'../sim/porrada/golpe.ts'", "'../sim/porrada/eh-golpe.ts'") : texto;
export const temJogo = () => existsSync(DE);
export function diferentes() {
  return ARQUIVOS.filter((a) => adaptar(a, readFileSync(new URL(a, DE), 'utf8')) !== readFileSync(new URL(a, PARA), 'utf8'));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--conferir')) { const d = diferentes(); console.log(d.length ? `Mudaram no jogo: ${d.join(', ')}` : 'A cópia é igual ao jogo.'); }
  else for (const a of ARQUIVOS) { const p = new URL(a, PARA); mkdirSync(dirname(fileURLToPath(p)), { recursive: true }); writeFileSync(p, adaptar(a, readFileSync(new URL(a, DE), 'utf8'))); }
}
