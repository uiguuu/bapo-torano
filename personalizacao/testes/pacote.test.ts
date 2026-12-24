// O arquivo entregue se basta? Precisa de `npm run build` antes.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
const caminho = new URL('../Guarda-roupa.html', import.meta.url);
test('um arquivo só, sem endereço de fora e sem marcação vinda de texto', { skip: existsSync(caminho) ? false : 'rode npm run build' }, () => {
  const h = readFileSync(caminho, 'utf8'); assert.ok(h.length < 2_000_000); assert.doesNotMatch(h, /<(script|link|img)[^>]+(src|href)=["'](?!data:)/i); assert.doesNotMatch(h, /url\((?!["']?data:)[^)]*\.(woff|png|css)/i); assert.match(h, /default-src 'none'/);
});
test('a interface nunca usa innerHTML', () => { for (const f of ['dom', 'armario', 'ficha', 'cores', 'avisos', 'arquivos', 'barra', 'gestos']) assert.doesNotMatch(readFileSync(new URL(`../src/ui/${f}.ts`, import.meta.url), 'utf8'), /\.innerHTML|insertAdjacentHTML|outerHTML/); });
