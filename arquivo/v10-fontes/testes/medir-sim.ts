// Mede só a simulação no Node. Uso: node --expose-gc testes/medir-sim.ts [semente]. Escreve JSON na saída; medir.mjs junta tudo.
import { criarMundo, nomeDaCena, PLANO } from '../src/medicao/plano.ts';
import type { LinhaNode } from '../src/medicao/relatorio.ts';
import { aquecer, medirSimulacao } from '../src/medicao/simulacao.ts';

const semente = Number(process.argv[2]) || PLANO.semente, linhas: LinhaNode[] = [];
/** Memória viva em MB, depois de limpar o que sobrou. Precisa de --expose-gc. */
const memoria = () => { globalThis.gc!(); const u = process.memoryUsage(); return (u.heapUsed + u.arrayBuffers) / 2 ** 20; };

criarMundo(semente, null).passo(); // carrega o código antes, para não entrar na conta de memória
for (const carga of [null, ...PLANO.cargas]) {
  const antes = memoria(), m = criarMundo(semente, carga);
  await aquecer(m, PLANO.aquecimento, () => {});
  const medida = await medirSimulacao(m, PLANO, () => {});
  linhas.push({ nome: nomeDaCena(carga), cenario: m.planta.nome, simulados: m.pessoas.length, semente, medida, memoriaMB: memoria() - antes });
}
console.log(JSON.stringify(linhas));
