// Copia o HTML autocontido para a raiz do projeto.
import { copyFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const de = fileURLToPath(new URL('./dist/index.html', import.meta.url));
const para = fileURLToPath(new URL('../Ladeira-v11.html', import.meta.url));
copyFileSync(de, para);
console.log(`Ladeira-v11.html pronto (${(statSync(para).size / 1024).toFixed(0)} KB)`);
