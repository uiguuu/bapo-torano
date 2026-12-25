import type { Bairro } from '../bairro/tipos.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { BAIRRO } from '../parametros.ts';
import type { Objeto, Pessoa } from '../tipos.ts';
import { dist } from '../util.ts';
import { levantar } from './corpo.ts';

/**
 * Vida de quem circula pelo bairro: para numa vitrine, conversa, senta um pouco e segue para outro lugar.
 * Só decide para onde ir. Andar até lá é com rotina.ts, que recebe o destino pronto.
 */
export type Destino = { x: number; z: number; dir: number } | { cadeira: Objeto };

/** Já ficou o bastante por aqui? A cada gesto a vontade de sair aumenta um pouco. */
export function querSair(m: Mundo, p: Pessoa): boolean {
  p.passoRotina = Math.min(50, p.passoRotina + 1);
  return m.rng.chance(Math.min(0.75, p.passoRotina * (p.sentadoEm >= 0 ? BAIRRO.vontadeDeLevantar : BAIRRO.vontadeDeSair)));
}

export function proximoDestino(m: Mundo, p: Pessoa, b: Bairro): Destino | null {
  const r = m.rng, regiao = r.chance(BAIRRO.ficaNaRegiao) && b.regioes[p.regiao].atracao > 0 ? p.regiao : escolherRegiao(m, p, b);
  p.passoRotina = 0; p.parada = -1;
  if (p.rodas.em < 0 && p.rodas.empurra < 0 && r.chance(BAIRRO.senta)) { const c = cadeiraLivre(m, regiao, p); if (c) return { cadeira: c }; }
  const livres: number[] = [];
  b.paradas.forEach((q, i) => { if (q.regiao === regiao && !m.pessoas.some((o) => o.parada === i)) livres.push(i); });
  if (!livres.length) return null;
  p.parada = r.um(livres);
  return b.paradas[p.parada];
}

/** Lugares atraentes e próximos são mais prováveis. */
function escolherRegiao(m: Mundo, p: Pessoa, b: Bairro): number {
  const { em, empurra } = p.rodas,
    apertado = (i: number) => (em >= 0 || empurra >= 0)
      && b.regioes[i].fechada && (i === 0 || m.rodados[Math.max(em, empurra)].tipo === 'carrinho');
  const pesos = b.regioes.map((g, i) => (i === p.regiao || !g.atracao || apertado(i) ? 0 : g.atracao / (8 + b.caminhada(p, centro(b, i)).d)));
  let s = m.rng.n() * pesos.reduce((a, v) => a + v, 0);
  for (let i = 0; i < pesos.length; i++) { s -= pesos[i]; if (s <= 0 && pesos[i] > 0) return i; }
  return p.regiao;
}
const centro = (b: Bairro, i: number) => { const g = b.regioes[i], a = g.areas[0]; return g.portas[0] ?? { x: (a.x0 + a.x1) / 2, z: (a.z0 + a.z1) / 2 }; };

/** Cadeira de pé, sem dono, em mesa de pé, com gente que não está brigando por perto. */
function cadeiraLivre(m: Mundo, regiao: number, p: Pessoa): Objeto | null {
  const b = m.planta.bairro, livres = m.objetos.filter(
    (c) => FICHAS[c.tipo].assento
      && c.estado === 'pe' && c.ocupante < 0 && c.reserva < 0 && m.objetos[c.mesa].estado === 'pe'
      && b.regiaoEm(c.x, c.z) === regiao
    && !m.pessoas.some((q) => q !== p && q.cadeira === c.id));
  return livres.length ? m.rng.um(livres) : null;
}

/** De vez em quando um cliente paga a conta e vira passante. */
export function clienteVaiEmbora(m: Mundo, p: Pessoa): boolean {
  if (!m.rng.chance(BAIRRO.clienteSai)) return false;
  levantar(m, p);
  p.papel = 'morador'; p.salao = -1; p.mesa = p.cadeira = -1; p.passoRotina = 50;
  return true;
}

/** Posto livre mais perto para um funcionário, dentro da própria equipe. */
export function postoDaEquipe(m: Mundo, p: Pessoa, b: Bairro): { x: number; z: number; dir: number } {
  const { postos } = b.equipes[-2 - p.salao],
    livres = postos.filter((q) => !m.pessoas.some(
      (o) => o !== p && o.salao === p.salao && dist({ x: o.destX, z: o.destZ }, q) < 0.4
    ));
  return m.rng.um(livres.length ? livres : postos);
}
