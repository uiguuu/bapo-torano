// Confere que nada entregue nas versões anteriores mudou. Compara com os SHA256.txt de arquivo/v4-fontes, v5-fontes e v6-fontes.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const raiz = new URL('../../', import.meta.url), linhas = ['v4', 'v5', 'v6'].flatMap((v) => readFileSync(new URL(`arquivo/${v}-fontes/SHA256.txt`, raiz), 'utf8').trim().split('\n'));
let ruins = 0;
for (const l of linhas) {
  const [hash, nome] = l.trim().split(/ \*?/), agora = createHash('sha256').update(readFileSync(new URL(encodeURI(nome), raiz))).digest('hex');
  if (agora !== hash) { ruins++; console.log('MUDOU', nome); }
}
console.log(`${linhas.length - ruins} de ${linhas.length} arquivos antigos iguais`); if (ruins) process.exitCode = 1;
