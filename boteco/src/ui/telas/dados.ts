import type { PoseDeFoto } from '../../cena/retrato.ts';
import type { Mundo } from '../../sim/mundo.ts';
import type { Colocado, Placar } from '../../sim/placar.ts';
import type { Feito } from '../../sim/tipos.ts';
import { comeco, manchete } from '../resumo.ts';
import type { DadosDaTira, DadosDoCartaz } from './cartaz.ts';

/** A cara de cada um sai do que ele mais fez na rodada. */
const JEITO: Partial<Record<Feito, PoseDeFoto>> = {
  objeto: 'garrafa',
  garrafa: 'garrafa',
  eliminacao: 'socando',
  nocaute: 'socando',
  queda: 'socando',
  jogado: 'socando',
  mesa: 'escudo',
  armadilha: 'escudo',
  cadeia: 'parado',
  vidro: 'garrafa'
};
const GIROS: Partial<Record<PoseDeFoto, number>> = { garrafa: 0, socando: 0.25, escudo: 0.45 };
/**
 * Se a cara já apareceu numa tira de cima, vale a segunda coisa que ele mais fez.
 * Sem nada diferente para mostrar, ele só posa, cada um olhando para um lado.
 */
export function posar(quem: Colocado[]): Pick<DadosDaTira, 'pose' | 'giro'>[] {
  const usadas = new Set<PoseDeFoto>(['parado']);
  return quem.map((c, k) => {
    const f = c.pessoa.bagunca.feitos,
      pose =
        (Object.keys(f) as Feito[])
          .filter((x) => f[x] > 0)
          .sort((a, b) => f[b] - f[a])
          .map((x) => JEITO[x] ?? 'parado')
          .find((x) => !usadas.has(x)) ?? 'parado';
    usadas.add(pose);
    return { pose, giro: GIROS[pose] ?? [-0.45, 0.4, -0.15, 0.5][k] };
  });
}

/** O que vai escrito no cartaz grande. */
export function dadosDoCartaz(m: Mundo, p: Placar): DadosDoCartaz {
  const { titulo, texto } = manchete(p),
    v = p.vencedores,
    motivo = comeco(m);
  if (!v.length)
    return {
      chamada: 'Fim da rodada',
      nomes: [titulo],
      nivel: 0,
      poses: [m.pessoas.length > m.mortes.length ? 'parado' : 'apagado'],
      tituloDoTexto: 'Como acabou',
      texto
    };
  const nomes = v.length === 1 ? [v[0].pessoa.nome] : v.length === 2 ? v.map((c) => c.pessoa.nome) : [v[0].pessoa.nome, `e mais ${v.length - 1}`];
  return {
    chamada: v.length > 1 ? 'Deu empate' : 'Venceu a rodada',
    nomes,
    nivel: v[0].nivel,
    poses: v.length > 1 ? ['comemorando', 'comemorando'] : ['comemorando'],
    tituloDoTexto: motivo ? 'Como começou' : 'Como acabou',
    texto: motivo || texto
  };
}
