// Copia o HTML autocontido para Catalogo-v2.html, ao lado dos JSON.
import { copyFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const para = fileURLToPath(new URL('./Catalogo-v2.html', import.meta.url));
copyFileSync(fileURLToPath(new URL('./dist/index.html', import.meta.url)), para);
console.log(`Catalogo-v2.html pronto (${(statSync(para).size / 1024).toFixed(0)} KB)`);
