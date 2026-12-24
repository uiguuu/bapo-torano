// Refaz os mapas de exemplos/ a partir dos pedidos abaixo. Só escreve em gerador/exemplos.
import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { nota } from '../src/nucleo/conferir.ts';
import { exportar, exportarPopulacao, gerar } from '../src/nucleo/gerar.ts';
import { acervo, config } from '../testes/apoio.ts';

const pasta = new URL('../exemplos/', import.meta.url), PEDIDOS = [
  ['1-vila-pequena', { semente: 'PAMONHA', largura: 64, profundidade: 48, tracado: 'xadrez', densidade: 'media', comercio: 'pouco', populacao: 60 }],
  ['2-bairro-misturado', { semente: 'TORRESMO' }],
  ['3-avenida-de-comercio', { semente: 'CAJUZINHO', largura: 144, profundidade: 112, tracado: 'avenida', densidade: 'alta', comercio: 'muito', populacao: 420 }],
  ['4-vila-com-becos', { semente: 'JILO', largura: 120, profundidade: 90, tracado: 'vila', densidade: 'baixa', comercio: 'pouco', populacao: 150 }],
  ['5-praca-da-matriz', { semente: 'QUINDIM', largura: 144, profundidade: 120, tracado: 'matriz', populacao: 300 }],
  ['6-ruas-desencontradas', { semente: 'CANJICA', largura: 160, profundidade: 120, tracado: 'desencontrado', densidade: 'alta', populacao: 400 }],
  ['7-so-comida', { semente: 'PASTEL', largura: 104, profundidade: 80, tracado: 'desencontrado', comercio: 'muito', populacao: 260, tipos: ['+boteco', 'bar-sinuca', 'padaria', 'pizzaria'] }],
  ['8-mil-pessoas', { semente: 'BRIGADEIRO', largura: 200, profundidade: 160, tracado: 'avenida', densidade: 'alta', comercio: 'meio', populacao: 1000 }],
] as const;
for (const f of readdirSync(pasta)) if (/^\d-.*\.(mapa|populacao)\.json$/.test(f)) rmSync(new URL(f, pasta));
const indice = PEDIDOS.map(([nome, pedido]) => {
  const b = gerar(config(pedido as object), acervo), arquivo = `${nome}.mapa.json`; if (nota(b.conferencia)) throw new Error(`${nome} saiu com defeito`);
  writeFileSync(new URL(arquivo, pasta), exportar(b)); if (nome.startsWith('2')) writeFileSync(new URL(`${nome}.populacao.json`, pasta), exportarPopulacao(b));
  console.log(`| [${arquivo}](exemplos/${arquivo}) | ${b.mapa.nome} | ${b.config.largura} × ${b.config.profundidade} m | ${b.planta.quadras.length} | ${b.lotes.filter((l) => l.tipo === 'casa').length} | ${b.lotes.filter((l) => l.tipo === 'comercio').length} | ${b.populacao.pessoas.length} | \`${b.codigo}\` |`, b.avisos);
  return { arquivo, codigo: b.codigo, nome: b.mapa.nome };
});
writeFileSync(new URL('indice.json', pasta), `${JSON.stringify(indice, null, 2)}\n`);
