// Compara o desenho com e sem a economia (móveis simples de longe, nada fora do quadro) na mesma cena congelada. Grava medicoes/v7/. Rode sozinho.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../medicoes/v7/', import.meta.url)); mkdirSync(pasta, { recursive: true });
const { b, pagina, erros } = await abrirBoteco(), p = await pagina(1280, 720, '#mapa=ladeira&rodada=8'), r = await p.evaluate(() => window.boteco.comparar('economia')); await b.close(); assert.deepEqual(erros, []);
writeFileSync(`${pasta}economia.json`, JSON.stringify(r, null, 2));
const n = (v, c = 2) => v.toFixed(c).replace('.', ','), f = (x) => (x ? `${n(x.mediana)} (${n(x.min)} a ${n(x.max)})` : 'indisponível'), mil = (v) => v.toLocaleString('pt-BR');
const linhas = r.cenas.flatMap((c) => [['antes', c.semEconomia], ['depois', c.comEconomia]].map(([nome, l]) => `| ${c.cena} | ${nome} | ${mil(l.triangulos)} | ${l.chamadas} | ${f(l.cpu)} | ${f(l.gpu)} | ${f(l.completo)} |`));
const pixel = r.cenas.flatMap((c) => [['original', c.comEconomia], ['pixel art', c.pixel]].map(([nome, l]) => `| ${c.cena} | ${nome} | ${f(l.cpu)} | ${f(l.gpu)} | ${f(l.completo)} |`));
const texto = `# Desenho antes e depois

Gerado por \`npm run economia\` em ${r.data.slice(0, 10)}, na placa ${r.placa}, em ${r.largura}×${r.altura}, com sombras e suavização. A simulação fica parada: aqui só entra o desenho.

| Cena | Versão | Triângulos | Chamadas | Processador, ms | Placa, ms | Quadro até a placa terminar, ms |
| --- | --- | --- | --- | --- | --- | --- |
${linhas.join('\n')}

Os tempos são a mediana de ${r.rodadas} blocos, com o mais rápido e o mais lento entre parênteses. Antes e depois se alternam na mesma cena, e a ordem se inverte a cada rodada, para o ritmo da placa não favorecer um lado.

O que mudou:

1. **Móveis de longe** usam caixas retas e menos lados quando um metro ocupa menos de 60 pixels. A borda arredondada teria menos de um pixel ali. De perto, o móvel é o mesmo de antes.
2. **O que está fora do quadro** não é enviado para a placa, nem para a sombra. Há uma folga de 2,6 m para sombras compridas e corpos no ar.
3. **Lotes vazios** não gastam mais chamada.

## Quanto custa o pixel art

A mesma cena parada, no tamanho médio de pixel.

| Cena | Estilo | Processador, ms | Placa, ms | Quadro até a placa terminar, ms |
| --- | --- | --- | --- | --- |
${pixel.join('\n')}

O pixel art percorre a cena duas vezes, uma para as cores e outra para saber de quem é cada pixel, mas preenche nove vezes menos pontos.

Nada disso toca na simulação. Estes tempos não são quadros por segundo: o monitor mostra no máximo o próprio ritmo.
`;
writeFileSync(`${pasta}ECONOMIA.md`, texto); console.log(texto);
