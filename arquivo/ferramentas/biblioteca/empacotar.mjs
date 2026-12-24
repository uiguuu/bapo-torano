// Copia o HTML autocontido para Catalogo.html, ao lado dos JSON.
import { copyFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const para = fileURLToPath(new URL('./Catalogo.html', import.meta.url));
copyFileSync(fileURLToPath(new URL('./dist/index.html', import.meta.url)), para);
console.log(`Catalogo.html pronto (${(statSync(para).size / 1024).toFixed(0)} KB)`);
