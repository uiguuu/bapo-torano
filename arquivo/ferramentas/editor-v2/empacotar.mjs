// Gera editor-v2/Editor-v2.html a partir de dist/. Põe uma política de segurança que só deixa rodar o código deste próprio arquivo:
// nada de rede, nada de script de fora e nada de script que alguém tente pôr num mapa. Não escreve fora desta pasta.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = (p) => fileURLToPath(new URL(p, import.meta.url));
let html = readFileSync(aqui('./dist/index.html'), 'utf8').replaceAll('\r\n', '\n').replaceAll('\r', '\n');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 1 || /\bsrc=/.test(scripts[0][1])) throw new Error('O HTML deveria ter um único script, embutido.');
if (/<link[^>]+href="(?!data:)/.test(html) || /url\((?!["']?data:)["']?[^)"']+\.(woff2?|png|svg)/.test(html)) throw new Error('Sobrou um arquivo externo no HTML.');
const resumo = createHash('sha256').update(scripts[0][2], 'utf8').digest('base64');
const regra = `default-src 'none'; script-src 'sha256-${resumo}'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'`;
html = html.replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${regra}">`);
writeFileSync(aqui('./Editor-v2.html'), html);
console.log(`Editor-v2.html pronto (${Math.round(Buffer.byteLength(html) / 1024)} KB)`);
