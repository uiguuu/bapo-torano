// Confere que nada entregue nas versões anteriores mudou. Compara com os SHA256.txt de arquivo/v4-fontes a v10-fontes. O que saiu da raiz está em arquivo/versoes-antigas.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
const raiz = new URL('../../', import.meta.url), linhas = ['v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10'].flatMap((v) => readFileSync(new URL(`arquivo/${v}-fontes/SHA256.txt`, raiz), 'utf8').trim().split('\n'));
let ruins = 0;
for (const l of linhas) {
  const [hash, nome] = l.trim().split(/ \*?/), guardado = new URL(encodeURI(`arquivo/versoes-antigas/${nome}`), raiz), onde = existsSync(guardado) ? guardado : new URL(encodeURI(nome), raiz);
  const agora = existsSync(onde) ? createHash('sha256').update(readFileSync(onde)).digest('hex') : 'sumiu';
  if (agora !== hash) { ruins++; console.log('MUDOU', nome); }
}
console.log(`${linhas.length - ruins} de ${linhas.length} arquivos antigos iguais`); if (ruins) process.exitCode = 1;
