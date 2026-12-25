import { cosseno, sen } from '../contas.ts';
import { deitado, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { AGARRAO, BRIGA, CORPO, DT } from '../parametros.ts';
import { habilidade } from '../porrada/nivel.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, difAng, dist, lim } from '../util.ts';
import { violencia } from './combate.ts';
import { empurrar, largar, levantar, soltarPessoa } from './corpo.ts';
import { cansar, temposDoAgarrao } from './ritmo.ts';

/** Agarrar alguém, erguer acima da cabeça, girar e jogar longe. O voo fica em fisica/voo.ts. */

/** Decide se parte para o agarrão. Quem já está cambaleando é presa fácil. */
export function tentarAgarrar(m: Mundo, p: Pessoa, q: Pessoa): boolean {
  if (deitado(q) || noAr(q) || q.carregando >= 0 || p.rodas.em >= 0) return false;
  const vantagem = 1 + (p.forca - q.forca) * 1.6 + (q.estado === 'cambaleando' ? 0.8 : 0);
  if (!m.rng.chance(AGARRAO.chance * m.ajustes.agarrao * Math.max(0.15, vantagem))) return false;
  const t = temposDoAgarrao(m);
  p.acao = 'corpo';
  m.estado(p, 'agarrando', t.alcancar + t.erguer + t.girar);
  return true;
}

/** Um passo do agarrão. False quando não há mais o que agarrar. */
export function agarrar(m: Mundo, p: Pessoa, q: Pessoa | null): boolean {
  const { alcancar, erguer } = temposDoAgarrao(m);
  if (p.carregando < 0) {
    if (!q || (deitado(q) && q.estado !== 'caido') || noAr(q)) return false; // dá para levantar quem caiu
    m.olhar(p, q.x, q.z);
    if (p.tEstado >= alcancar) pegarPessoa(m, p, q);
    return true;
  }
  const v = m.pessoas[p.carregando], subiu = p.tEstado - alcancar;
  if (subiu > erguer) p.dirAlvo = p.dir + 9 * DT; // roda para pegar impulso
  v.y = p.y + CORPO.maos * Math.sqrt(lim(subiu / erguer, 0, 1));
  if (p.tEstado >= p.dur) jogar(m, p);
  return true;
}

function pegarPessoa(m: Mundo, p: Pessoa, q: Pessoa): void {
  if (dist(p, q) > BRIGA.alcance + 0.1 || !m.alcanca(p.x, p.z, q.x, q.z) || m.rng.chance((0.12 + q.agilidade * 0.25) * habilidade(q).desvia)) {
    m.contagem.errados++;
    m.evento('escapuliu', q.id, p.id);
    violencia(m, p.x, p.z, p.id, q.id);
    p.vx += sen(p.dir) * 1.6; p.vz += cosseno(p.dir) * 1.6;
    m.estado(p, 'golpeando', 0.6);
    return;
  }
  levantar(m, q); largar(m, q);
  p.carregando = q.id; q.carregadoPor = p.id;
  q.gesto = 'nada'; q.kx = q.kz = q.vx = q.vz = 0; q.queda = p.dir;
  m.estado(q, 'carregado');
  m.contagem.agarroes++;
  m.evento('agarrou', p.id, q.id);
  m.envolver(p.id, 'deu', q.id, p.causa);
  m.envolver(q.id, 'recebeu', p.id, 'arremessado');
  violencia(m, p.x, p.z, p.id, q.id);
}

function jogar(m: Mundo, p: Pessoa): void {
  const a = escolherDestino(m, p), q = soltarPessoa(m, p);
  const v = (AGARRAO.velocidade + p.forca * AGARRAO.velocidadePorForca) * m.ajustes.forca;
  empurrar(m, q, sen(a), cosseno(a), v, p.id);
  q.y = p.y + CORPO.maos; q.vy = AGARRAO.subida; q.lancado = true;
  p.dir = p.dirAlvo = a; p.folego = Math.max(0, p.folego - 20 * habilidade(p).cansa); cansar(m, p, 0.1); p.tPerseguindo = 0;
  m.contagem.jogados++;
  m.evento('jogou', p.id, q.id, { y: q.y, forca: v, credito: p.id });
  violencia(m, p.x, p.z, p.id, q.id);
  m.estado(p, 'golpeando', 0.9);
}

/** Prefere jogar em cima de alguém ou de uma mesa de pé. Sem isso, joga para onde estiver virado. */
function escolherDestino(m: Mundo, p: Pessoa): number {
  let melhor = p.dir, nota = 0.6;
  const considerar = (x: number, z: number, peso: number) => {
    const d = dist({ x, z }, p);
    if (d < 1.3 || d > 4.2) return;
    const a = angulo(x - p.x, z - p.z), n = peso - Math.abs(difAng(a, p.dir)) * 0.35 - Math.abs(d - 2.4) * 0.12;
    if (n > nota && m.planta.enxerga(p.x, p.z, x, z)) { nota = n; melhor = a; }
  };
  for (const q of m.pessoas) if (q !== p && q.id !== p.carregando && !deitado(q) && !noAr(q) && q.grupo !== p.grupo) considerar(q.x, q.z, 1.3);
  for (let i = 0; i < m.quantosViram; i++) { const o = m.objetos[i]; if (o.estado === 'pe') considerar(o.x, o.z, 1.5); }
  // Uma janela ou um guarda-corpo logo ali é tentador.
  for (const b of m.planta.beirais)
    if (Math.abs(p.y - m.chao(b.x, b.z)) > 1) {
      const d = dist(b, p),
        a = angulo(b.x - p.x, b.z - p.z),
        n = AGARRAO.beiral - Math.abs(difAng(a, p.dir)) * 0.3 - Math.abs(d - 2) * 0.08;
      if (d < 5.2 && n > nota && m.planta.semParede(p.x, p.z, b.x, b.z)) { nota = n; melhor = a; }
    }
  return melhor;
}
