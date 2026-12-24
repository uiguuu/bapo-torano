// Compara o modelo macio (v2) com o facetado (v3) na mesma cena congelada, alternando os dois. Uso: node testes/comparar.mjs
// Rode sozinho: outro programa pesado muda os números. Grava medicoes/comparacao.json e medicoes/MODELOS.md.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abrirBoteco } from './navegador/abrir.mjs';

const pasta = fileURLToPath(new URL('../medicoes/', import.meta.url)), { b, pagina, erros } = await abrirBoteco(), p = await pagina(1280, 720, '#rodada=8');
const r = await p.evaluate(() => window.boteco.comparar()); await b.close(); assert.deepEqual(erros, []);
writeFileSync(`${pasta}comparacao.json`, JSON.stringify(r, null, 2));

const n = (v, c = 2) => v.toFixed(c).replace('.', ','), faixa = (x) => (x ? `${n(x.mediana)} (${n(x.min)} a ${n(x.max)})` : 'indisponível'), mil = (v) => v.toLocaleString('pt-BR');
const linhas = r.cenas.flatMap((c) => c.linhas.map((l) => `| ${c.moradores} no ${c.cena === 'boteco' ? 'boteco' : 'pátio'} | ${l.variante} | ${mil(l.triangulos)} | ${l.chamadas} | ${faixa(l.cpu)} | ${faixa(l.gpu)} | ${faixa(l.completo)} |`));
const texto = `# Modelo macio × modelo facetado

Gerado por \`npm run comparar\` em ${r.data.slice(0, 10)}, na placa ${r.placa}, em ${r.largura}×${r.altura}, com sombras e suavização.

Um morador em pé tem **${mil(r.porMorador.macio)} triângulos** no modelo macio, o da v2, e **${mil(r.porMorador.facetado)}** no facetado.

| Cena | Aparência | Triângulos desenhados | Chamadas | Processador, ms | Placa, ms | Quadro até a placa terminar, ms |
| --- | --- | --- | --- | --- | --- | --- |
${linhas.join('\n')}

Os tempos são a mediana de ${r.rodadas} blocos. Entre parênteses, o bloco mais rápido e o mais lento.

- A cena é **a mesma** nas três linhas de cada grupo: a simulação para depois de 1.800 passos, e só a aparência é trocada. Móveis, cenário, luz, câmera, poses e mortos não mudam. A diferença vem só do modelo.
- Os blocos se alternam e a ordem se inverte a cada rodada, para o ritmo da placa não favorecer um lado.
- "Facetado com sangue" tem o chão com ${r.cenas[0].marcas} marcas, o limite do jogo.
- Cada triângulo de morador conta duas vezes, porque a sombra é um segundo desenho.
- Nada aqui inclui a simulação. Para o quadro inteiro, veja [RESULTADOS.md](RESULTADOS.md). Os números da v2 estão em [v2/](v2/RESULTADOS.md).
`;
writeFileSync(`${pasta}MODELOS.md`, texto); console.log(texto);
