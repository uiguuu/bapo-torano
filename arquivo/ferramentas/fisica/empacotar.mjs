// Copia o HTML autocontido para fisica/Laboratorio.html, com os avisos de licença do que vai dentro.
import { readFileSync, writeFileSync } from 'node:fs';
const ler = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const licencas = [['Rapier 3D (rapier3d-deterministic-compat 0.21.0)', 'node_modules/@dimforge/rapier3d-deterministic-compat/LICENSE'], ['three.js 0.188.0', 'node_modules/three/LICENSE'], ['Barlow Semi Condensed', 'node_modules/@fontsource/barlow-semi-condensed/LICENSE'], ['Lilita One', 'node_modules/@fontsource/lilita-one/LICENSE']]
  .map(([n, f]) => `===== ${n} =====\n${ler(f).trim()}`).join('\n\n');
writeFileSync(new URL('./LICENCAS.txt', import.meta.url), `Programas e fontes embutidos em Laboratorio.html\n\n${licencas}\n`);
const html = ler('./dist/index.html').replace('</body>', () => `<script type="text/plain" id="licencas">\n${licencas.replaceAll('</', '<\\/')}\n</script>\n</body>`);
writeFileSync(new URL('./Laboratorio.html', import.meta.url), html);
console.log(`Laboratorio.html pronto (${(html.length / 1024).toFixed(0)} KB)`);
