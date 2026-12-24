// Copia o HTML autocontido para a raiz do projeto. As versões anteriores ficam em arquivo/versoes-antigas e nunca são reescritas.
import { copyFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const de = fileURLToPath(new URL('./dist/index.html', import.meta.url));
const para = fileURLToPath(new URL('../Ladeira-v10.html', import.meta.url));
copyFileSync(de, para);
console.log(`Ladeira-v10.html pronto (${(statSync(para).size / 1024).toFixed(0)} KB)`);
