// Copia o HTML autocontido para a raiz do projeto, pronto para abrir com duplo clique.
import { copyFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const de = fileURLToPath(new URL('./dist/index.html', import.meta.url));
const para = fileURLToPath(new URL('../Boteco.html', import.meta.url));
copyFileSync(de, para);
console.log(`Boteco.html pronto (${(statSync(para).size / 1024).toFixed(0)} KB)`);
