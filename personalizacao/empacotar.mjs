// Copia o HTML autocontido para personalizacao/Guarda-roupa.html. Não escreve fora desta pasta.
import { copyFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const de = fileURLToPath(new URL('./dist/index.html', import.meta.url)), para = fileURLToPath(new URL('./Guarda-roupa.html', import.meta.url));
copyFileSync(de, para);
console.log(`Guarda-roupa.html pronto (${(statSync(para).size / 1024).toFixed(0)} KB)`);
