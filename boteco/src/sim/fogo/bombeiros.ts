import { type Carro, chamarViatura } from '../ambiente/carro.ts';
import { calmo, consciente, hostil, semControle } from '../estados.ts';
import { irPara } from '../fisica/locomocao.ts';
import type { Mundo } from '../mundo.ts';
import { DT } from '../parametros.ts';
import { criarPessoa } from '../pessoa.ts';
import { empurradaPor } from '../regras/corpo.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, difAng, dist, lim, type Ponto } from '../util.ts';
import type { Chama } from './chama.ts';
import { type Jato, jorrar, novoJato } from './jato.ts';

/**
 * Os bombeiros só vêm se houver fogo. A viatura entra pela rua como qualquer carro, para perto do incêndio e dois descem com mangueira.
 * Apagado o fogo, molham quem ainda estiver brigando por ali e depois ficam ao lado da viatura.
 */
export interface Brigada {
  etapa: 'chamada' | 'a-caminho' | 'trabalhando';
  tChamada: number; tDesceu: number;
  /** Posição da viatura na lista de carros. */
  viatura: number;
  jatos: Jato[];
  /** Segundos já gastos molhando briga. */
  brigas: number;
}
const DEMORA = 4, SEM_PASSAGEM = 16, VELOCIDADE = 2.5, PERTO = 4.2, LONGE_DA_BRIGA = 6, BRIGAS = 14;
const GENTE = [
  { nome: 'Cabo Esguicho', temperamento: 'tranquilo', forca: 0.85, agilidade: 0.6 },
  { nome: 'Soldado Brasa', temperamento: 'tranquilo', forca: 0.75, agilidade: 0.7 }
] as const;
export const QUANTOS_BOMBEIROS = GENTE.length;

export function cuidarDosBombeiros(m: Mundo): void {
  const b = m.brigada;
  if (!b) {
    if (m.chamas.length && m.fase !== 'fim' && m.t - m.chamas[0].t > 2.5) {
      m.brigada = { etapa: 'chamada', tChamada: m.t, tDesceu: -1, viatura: -1, jatos: [], brigas: 0 };
      m.evento('sirene', -1, -1, { x: m.planta.limite.x0, y: 4, z: 8 });
    }
    return;
  }
  if (b.etapa === 'chamada') {
    if (m.t - b.tChamada < DEMORA) return;
    const alvo = m.chamas[0] ?? { x: 0, z: 10 };
    b.viatura = chamarViatura(m, lim(alvo.x - 2.5, m.planta.limite.x0 + 4, m.planta.limite.x1 - 4), alvo.z); b.etapa = 'a-caminho'; return;
  }
  if (b.etapa === 'a-caminho') {
    const c = m.carros[b.viatura];
    if (!c || chegou(c) || (m.t - b.tChamada > SEM_PASSAGEM && (c.estado === 'fora' || c.vx < 0.5))) descer(m, b, c);
    return;
  }
  for (const j of b.jatos) segurarMangueira(m, b, j);
}
const chegou = (c: Carro) => c.estado === 'parado' || c.estado === 'queimado' || (c.estado === 'andando' && c.vx < 0.15 && c.tBloqueado > 5);

/** Se a viatura não conseguiu entrar, vêm a pé pela calçada. */
function descer(m: Mundo, b: Brigada, c: Carro | undefined): void {
  const l = m.planta.limite,
    naRua = !!c && c.estado !== 'fora' && c.x > l.x0 + 1, { calcadas } = m.planta.bairro,
    borda = c ? calcadas.reduce((a, q) => (Math.abs(q.z0 - c.z) < Math.abs(a.z0 - c.z) ? q : a)) : calcadas[0];
  b.etapa = 'trabalhando'; b.tDesceu = m.t;
  if (c && !naRua) {
    c.estado = 'fora'; c.x = c.px = -99; c.tProximo = Infinity;
  } else if (c?.estado === 'andando') { c.estado = 'parado'; c.vx = c.vz = 0; }
  GENTE.forEach((f, i) => {
    const perto: Ponto[] = naRua
      ? [-1.2, 0, 1.2, -2.4].flatMap((dx) => [{ x: c.x + dx, z: c.z + 1.35 }, { x: c.x + dx, z: c.z - 1.35 }])
      : [0, 0.8, 1.6, 2.4].map((dx) => ({ x: l.x0 + 0.6 + dx, z: borda.z0 + 0.4 }));
    const q = perto.find((o) => m.grade.livre(o.x, o.z) && !m.pessoas.some((p) => dist(p, o) < 0.6)) ?? perto[i];
    const p = criarPessoa(m, m.pessoas.length, f.nome, f, { papel: 'bombeiro', salao: -1, mesa: -1, cadeira: -1, x: q.x, z: q.z, dir: 0 });
    p.grupo = -3_000_000; p.pavio = 0.03; p.coragem = 1; p.regiao = m.planta.bairro.regiaoEm(p.x, p.z); m.pessoas.push(p); b.jatos.push(novoJato(p.id));
  });
  m.evento('bombeiros', b.jatos[0].quem, b.jatos[1].quem);
}

function segurarMangueira(m: Mundo, b: Brigada, j: Jato): void {
  const p = m.pessoas[j.quem];
  if (m.fase === 'fim') { j.ligado = false; return; }
  if (j.ligado && semControle(p) && j.tSolta < m.t - 3) {
    j.tSolta = m.t + 1.5; j.autor = empurradaPor(m, p); m.evento('mangueira-solta', p.id, j.autor, { credito: j.autor });
  }
  if (m.t < j.tSolta) { j.dir += (5 + 4 * ((m.tick >> 4) % 2 ? 1 : -1)) * DT; j.ligado = true; jorrar(m, j); return; } // chicoteia sozinha
  j.autor = -1; if (semControle(p) || !(calmo(p) || p.estado === 'andando')) { j.ligado = false; return; }
  const alvo = escolher(m, b, j, p);
  if (!alvo) { j.ligado = false; return recolher(m, b, p); }
  const longe = dist(p, alvo), mira = longe < PERTO + 1 && longe > 0.9 && Math.abs(m.chao(alvo.x, alvo.z) - p.y) < 1.2 && m.passa(p.x, p.z, alvo.x, alvo.z);
  if (!mira) {
    j.ligado = false; if (p.estado !== 'andando') m.estado(p, 'andando'); p.aoChegar = 'ficar'; p.destX = alvo.x;
    p.destZ = alvo.z; irPara(m, p, alvo.x, alvo.z, VELOCIDADE, 1.3); return;
  }
  if (p.estado !== 'parado') m.estado(p, 'parado');
  p.gesto = 'nada'; p.emperros = 0; p.vx *= 0.7; p.vz *= 0.7; m.olhar(p, alvo.x, alvo.z); j.dir += lim(difAng(p.dir, j.dir), -6 * DT, 6 * DT);
  j.ligado = true; jorrar(m, j); if (!('sobra' in alvo)) b.brigas += DT;
}

/** Primeiro o fogo, cada um numa chama diferente se der. Depois, briga perto. */
function escolher(m: Mundo, b: Brigada, j: Jato, p: Pessoa): Chama | Pessoa | null {
  const outro = b.jatos.find((o) => o !== j),
    nota = (c: Ponto) => dist(c, p) + (
      outro
        && m.chamas.length > 1
        && Math.abs(difAng(angulo(c.x - m.pessoas[outro.quem].x, c.z - m.pessoas[outro.quem].z), outro.dir)) < 0.2
        && outro.ligado
        ? 4 : 0
    );
  if (m.chamas.length) return m.chamas.reduce((q, c) => (nota(c) < nota(q) ? c : q));
  if (b.brigas > BRIGAS) return null;
  let melhor: Pessoa | null = null, md = LONGE_DA_BRIGA;
  for (const q of m.pessoas)
    if (hostil(q) && consciente(q) && q.estado !== 'discutindo') {
      const d = dist(p, q); if (d < md && d > 1 && m.passa(p.x, p.z, q.x, q.z) && Math.abs(q.y - p.y) < 1.2) { md = d; melhor = q; }
    }
  return melhor;
}
function recolher(m: Mundo, b: Brigada, p: Pessoa): void {
  const c = m.carros[b.viatura],
    x = c && c.estado !== 'fora' ? c.x - 0.8 + b.jatos.findIndex((j) => j.quem === p.id) * 1.4 : p.x,
    z = c && c.estado !== 'fora' ? c.z + 1.5 : p.z;
  if (dist(p, { x, z }) < 1.2 || p.emperros >= 3) { // perto da viatura, ou o mais perto que deu: pode haver carro parado no lugar
    if (p.estado === 'andando') m.estado(p, 'parado'); return; }
  if (p.estado !== 'andando') m.estado(p, 'andando'); p.aoChegar = 'ficar'; p.destX = x; p.destZ = z; irPara(m, p, x, z, 1.4, 0.9);
}
