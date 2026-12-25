// Quem chega a cada nível, quem termina em primeiro e como morrem os de nível 4 e 5.
// node testes/apoio/niveis.ts [ladeira|vila] [primeira-última semente] [sem]     "sem" conta os níveis sem que eles mudem nada, para comparar
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { criarMundo, type Mapa, rodadaPadrao } from '../../src/jogo/partida.ts';
import { vivo } from '../../src/sim/estados.ts';
import { classificar } from '../../src/sim/placar.ts';
import { nivelDe, NIVEIS, valor } from '../../src/sim/porrada/nivel.ts';
import { acidenteBobo } from '../../src/sim/regras/ferimentos.ts';
import type { CausaDano, Pessoa } from '../../src/sim/tipos.ts';
import { emParalelo } from './paralelo.ts';

/** Todos os níveis passam a valer o mesmo que o 1. Vale só para a thread ou o processo que chamou. */
export const semHabilidades = (): void => {
  for (const h of NIVEIS) Object.assign(h, NIVEIS[0]);
};

interface Fim {
  nivel: number;
  causa: CausaDano;
  bobo: boolean;
  /** Nível de quem matou, antes de ganhar por isso, ou 0. */ de: number;
}
export interface Contagem {
  semente: number;
  acabou: boolean;
  duracao: number;
  envolvidos: number;
  mortes: number;
  apagoes: number;
  golpes: number;
  /** Quantos terminaram em cada nível, e quantos passaram dos últimos ainda vivos no fim. */
  porNivel: number[];
  vivos: number[];
  /** Nível e derrubadas de quem ficou em primeiro entre os vivos, e quantos dividiram o lugar. */
  primeiro: number;
  derrubou: number;
  empatados: number;
  /** O primeiro lugar é também o melhor de todos, contando os mortos? */
  melhorVenceu: boolean;
  fins: Fim[];
  bobas: number;
}

function contar(mapa: Mapa, semente: number): Contagem {
  const m = criarMundo(rodadaPadrao(mapa, semente)),
    fins: Fim[] = [];
  let bobas = 0;
  while (m.fase !== 'fim' && m.t < 900) {
    m.passo();
    for (const e of m.drenar())
      if (e.tipo === 'morreu') {
        const p = m.pessoas[e.a],
          bobo = acidenteBobo(p, e.dano!, e.b);
        if (bobo) bobas++;
        if (p.nivel >= 4) fins.push({ nivel: p.nivel, causa: e.dano!, bobo, de: e.b >= 0 && e.b !== e.a ? nivelDe(m.pessoas[e.b].experiencia - valor(p)) : 0 });
      }
  }
  const { ranking, vencedores, superaramOsVivos } = classificar(m.pessoas, m.mortes),
    [um] = ranking;
  const conta = (l: Pessoa[]) => NIVEIS.map((_, i) => l.filter((p) => p.nivel === i + 1).length);

  return {
    semente,
    acabou: m.fase === 'fim',
    duracao: m.t,
    envolvidos: m.registro.length,
    mortes: m.contagem.mortes,
    apagoes: m.contagem.apagoes,
    golpes: m.contagem.golpes,
    porNivel: conta(m.pessoas),
    vivos: conta(m.pessoas.filter(vivo)),
    primeiro: um?.nivel ?? 0,
    derrubou: um?.derrubou ?? 0,
    empatados: vencedores.length,
    melhorVenceu: !superaramOsVivos.length,
    fins,
    bobas
  };
}
export const contarTodas = (mapa: Mapa, sementes: number[], sem = false) => emParalelo<number, Contagem>(new URL(import.meta.url), sementes, { mapa, sem }, 4);

if (parentPort && workerData?.mapa) {
  if (workerData.sem) semHabilidades();
  parentPort.postMessage((workerData.itens as number[]).map((s) => contar(workerData.mapa as Mapa, s)));
}
if (isMainThread && process.argv[1]?.endsWith('niveis.ts')) {
  const [mapa = 'ladeira', faixa = '1-24', sem] = process.argv.slice(2),
    [de, ate = de] = faixa.split('-').map(Number);
  const l = await contarTodas(
      mapa as Mapa,
      Array.from({ length: ate - de + 1 }, (_, i) => de + i),
      sem === 'sem'
    ),
    media = (f: (c: Contagem) => number) => (l.reduce((s, c) => s + f(c), 0) / l.length).toFixed(1);
  for (const c of l) {
    const fins = c.fins.map((f) => `${f.nivel}:${f.causa}${f.bobo ? ' (bobo)' : ''}${f.de ? ` por nível ${f.de}` : ''}`).join(', ');
    const primeiro = `venceu nível ${c.primeiro} com ${c.derrubou}${c.empatados > 1 ? `, ${c.empatados} empatados` : ''}`;
    const dados = `${c.duracao.toFixed(0)}s níveis ${c.porNivel.join('/')} vivos ${c.vivos.join('/')} ${primeiro}`;
    console.log(`${c.semente}${c.acabou ? '' : ' (não acabou)'} ${dados}${c.melhorVenceu ? '' : ', o melhor morreu'} | ${fins}`);
  }
  const quantas = (f: (c: Contagem) => boolean) => `${l.filter(f).length} de ${l.length}`,
    fins = l.flatMap((c) => c.fins);
  const linha = (partes: string[], entre = '; ') => console.log(partes.join(entre));
  linha(
    [
      `\nmédias: ${media((c) => c.duracao)} s`,
      `${media((c) => c.envolvidos)} envolvidos`,
      `${media((c) => c.mortes)} mortes`,
      `${media((c) => c.apagoes)} desmaios`,
      `${media((c) => c.golpes)} golpes`,
      `${media((c) => c.bobas)} mortes bobas`
    ],
    ', '
  );
  linha([
    `por nível: ${NIVEIS.map((_, i) => media((c) => c.porNivel[i])).join(' / ')}`,
    `vivos no fim: ${NIVEIS.map((_, i) => media((c) => c.vivos[i])).join(' / ')}`
  ]);
  linha([
    `rodadas com 1 a 3 no nível 5: ${quantas((c) => c.porNivel[4] > 0 && c.porNivel[4] < 4)}`,
    `com nenhum: ${quantas((c) => !c.porNivel[4])}`,
    `com mais: ${quantas((c) => c.porNivel[4] > 3)}`
  ]);
  linha([
    `nível de quem venceu: ${[0, 1, 2, 3, 4, 5].map((n) => `${n}: ${l.filter((c) => c.primeiro === n).length}`).join(', ')}`,
    `empate no primeiro: ${quantas((c) => c.empatados > 1)}`,
    `o melhor de todos venceu: ${quantas((c) => c.melhorVenceu)}`
  ]);
  for (const n of [4, 5]) {
    const f = fins.filter((x) => x.nivel === n);
    const conta = (g: (x: Fim) => string) => {
      const soma = f.reduce<Record<string, number>>((s, x) => ({ ...s, [g(x)]: (s[g(x)] ?? 0) + 1 }), {});
      return Object.entries(soma)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${k} ${v}`)
        .join(', ');
    };
    linha(
      [
        `nível ${n}: ${l.reduce((s, c) => s + c.porNivel[n - 1], 0)} chegaram, ${f.length} morreram, ${f.filter((x) => x.bobo).length} de acidente bobo`,
        `Causas: ${conta((x) => x.causa)}`,
        `Por quem: ${conta((x) => (x.de ? `nível ${x.de}` : 'ninguém'))}`
      ],
      '. '
    );
  }
}
