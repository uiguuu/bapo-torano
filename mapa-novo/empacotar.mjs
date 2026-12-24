// Copia o HTML autocontido para dentro desta pasta. Nada fora de mapa-novo/ é escrito; quem integra decide o nome e o lugar finais.
import { copyFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const NOME = 'Mapa-novo.html';
const de = fileURLToPath(new URL('./dist/index.html', import.meta.url));
const para = fileURLToPath(new URL(`./${NOME}`, import.meta.url));
copyFileSync(de, para);
console.log(`${NOME} pronto (${(statSync(para).size / 1024).toFixed(0)} KB)`);
