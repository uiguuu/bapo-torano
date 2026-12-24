import type { Resumo } from './estatistica.ts';
import type { Medicao } from './navegador.ts';
import type { MedidaSimulacao } from './simulacao.ts';

export interface Maquina { processador: string; memoriaGB: number; sistema: string; node: string }
export interface LinhaNode { nome: string; cenario: Medicao['linhas'][number]['cenario']; simulados: number; semente: number; medida: MedidaSimulacao; memoriaMB: number }

const n = (v: number, casas = 2) => v.toFixed(casas).replace('.', ',');
const par = (r: Resumo | null) => (r ? `${n(r.mediana)} / ${n(r.p95)}` : 'indisponível');
const tabela = (cab: string[], linhas: string[][]) => [`| ${cab.join(' | ')} |`, `| ${cab.map(() => '---').join(' | ')} |`, ...linhas.map((l) => `| ${l.join(' | ')} |`)].join('\n');
const nomeDe = (l: { nome: string }) => l.nome;

/** Transforma a medição num documento que se explica sozinho. */
export function escreverRelatorio(r: Medicao, node: LinhaNode[], maquina: Maquina): string {
  const p = r.plano, sementes = [...new Set(node.map((l) => l.semente))], cargas = [...new Set(node.map((l) => nomeDe(l)))];
  const porCarga = cargas.map((c) => {
    const l = node.filter((x) => nomeDe(x) === c), faixa = (f: (r: Resumo) => number) => { const v = l.map((x) => f(x.medida.msPorPasso)); return `${n(Math.min(...v), 3)} a ${n(Math.max(...v), 3)}`; };
    return [c, faixa((x) => x.mediana), faixa((x) => x.p95), n(l.reduce((s, x) => s + x.medida.brigandoEmMedia, 0) / l.length, 1), n(Math.max(...l.map((x) => x.memoriaMB)), 1)];
  });
  return `# Medições de desempenho

Gerado por \`npm run medir\` em ${r.data.slice(0, 10)}. Os dados completos estão em \`navegador.json\` e \`node.json\`. Os números da versão 3 continuam em [../RESULTADOS.md](../RESULTADOS.md).

- Processador: ${maquina.processador}, ${maquina.memoriaGB} GB de memória, ${maquina.sistema}
- Placa de vídeo informada pelo navegador: ${r.placa}
- Navegador: ${/Edg\/[\d.]+/.exec(r.navegador)?.[0].replace('/', ' ') ?? r.navegador}, sem janela, com placa de vídeo. Node ${maquina.node}
- Tela da medição: ${p.largura}×${p.altura} fixos, com suavização e sombras, sem qualidade dinâmica

Todos os tempos estão em milissegundos, no formato **mediana / p95**.

## Simulação e desenho no navegador

${tabela(['Moradores simulados', 'Simulação, por passo', 'Desenho, processador', 'Desenho, placa', 'Desenho até a placa terminar', 'Simulação + desenho até a placa terminar'],
    r.linhas.map((l) => [nomeDe(l), par(l.simulacao.msPorPasso), par(l.desenho.cpu), par(l.desenho.gpu), par(l.desenho.completo), par(l.combinado.completo)]))}

${tabela(['Moradores simulados', 'Brigando, em média', 'Chamadas de desenho', 'Triângulos', 'Memória do JavaScript (MB)'],
    r.linhas.map((l) => [nomeDe(l), n(l.simulacao.brigandoEmMedia, 1), String(l.desenho.chamadas), l.desenho.triangulos.toLocaleString('pt-BR'), l.memoriaMB === null ? 'indisponível' : n(l.memoriaMB, 0)]))}

## Bonecos só desenhados

Aqui ninguém decide nada. São cópias paradas, com os móveis do pátio em volta. Este número **não** é a quantidade de moradores que o jogo aguenta.

${tabela(['Bonecos', 'Desenho, processador', 'Desenho, placa', 'Até a placa terminar', 'Triângulos'],
    r.sinteticos.map((s) => [s.bonecos.toLocaleString('pt-BR'), par(s.desenho.cpu), par(s.desenho.gpu), par(s.desenho.completo), s.desenho.triangulos.toLocaleString('pt-BR')]))}

## Simulação no Node, sem navegador

Faixa entre ${sementes.length} rodadas diferentes (sementes ${sementes.join(', ')}).

${tabela(['Moradores simulados', 'Mediana por passo', 'p95 por passo', 'Brigando, em média', 'Memória do mundo (MB)'], porCarga)}

## Como foi medido

1. Cada carga começa com ${p.aquecimento} passos descartados. Eles aquecem o código e levam a rodada até a confusão.
2. **Simulação:** ${p.lotes} lotes de ${p.passosPorLote} passos de 1/60 s, um atrás do outro, sem desenhar e sem esperar o monitor. Cada lote é uma amostra. No navegador a semente é ${p.semente}.
3. **Desenho:** o mundo fica congelado e a mesma cena é preparada e desenhada em ${p.lotesDesenho} lotes de ${p.quadrosPorLote} quadros, depois de ${p.aquecimentoDesenho} quadros descartados.
   - *Processador* é o tempo para atualizar os bonecos e enviar os comandos.
   - *Placa* vem do relógio da própria placa (\`EXT_disjoint_timer_query_webgl2\`). Sem essa extensão, o relatório diz "indisponível".
   - *Até a placa terminar* inclui a leitura de um pixel no fim do lote, que obriga a placa a concluir tudo.
4. **Simulação + desenho:** cada quadro avança um passo e desenha, com a mesma leitura no fim.
5. O quarteirão usa os ajustes de fábrica, com 120 moradores. "De perto" mostra 9 m de altura em volta da briga. O pátio repete o salão do boteco, com até 26 moradores, 8 mesas e uma desavença por salão. A densidade se mantém e todos os moradores são simulados de verdade.

## Limites destes números

- **Não são quadros por segundo.** O monitor mostra no máximo o seu próprio ritmo, por mais rápido que o jogo seja. Num monitor de 75 Hz cabe um quadro a cada 13,3 ms.
- Não divida 1000 pelo tempo de processador: ele ignora a placa. A coluna mais próxima do custo inteiro é a última da primeira tabela. Ela também não inclui a montagem da página pelo navegador.
- Processador e placa trabalham em paralelo no jogo. A leitura no fim do lote impede parte disso, então "até a placa terminar" tende a ser pessimista.
- Cada amostra é a média de um lote. Um engasgo de um quadro só aparece diluído. O relógio da página avança de ${n(r.passoDoRelogioMs, 3)} em ${n(r.passoDoRelogioMs, 3)} ms, por isso a medida é por lote.
- A placa muda de velocidade conforme o uso. Lotes curtos com pausas podem pegá-la em ritmo baixo.
- A memória do JavaScript no navegador é arredondada e atualizada de tempos em tempos, então pode repetir o mesmo valor em todas as cargas. Para comparar cargas use a coluna do Node, que mede só o mundo simulado. A memória da placa não está disponível.
- Valem para esta máquina, esta versão e esta cena.
`;
}
