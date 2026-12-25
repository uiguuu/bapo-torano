import { bater } from '../ambiente/botijoes.ts';
import { perderControle, rodasDe } from '../ambiente/colisao.ts';
import { foraDaAltura, quebrarVidro } from '../ambiente/vidros.ts';
import { cosseno, sen } from '../contas.ts';
import { alturaCorpo, deitado, vivo } from '../estados.ts';
import { cruza } from '../geometria.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { DT } from '../parametros.ts';
import { ferir, violencia } from '../regras/combate.ts';
import { derrubarGarrafa } from '../regras/garrafas.ts';
import { largar } from '../regras/corpo.ts';
import { machucar } from '../regras/ferimentos.ts';
import { motoristaFerido } from '../volante/conducao.ts';
import { cansar, preparo } from '../regras/ritmo.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, dist, hyp } from '../util.ts';

/**
 * Tiroteio de desenho animado, experimental e desligado por padrão. Seis moradores levam um trabuco de brinquedo com poucas balas.
 * A bala é lenta de propósito, para dar para ver: para no primeiro obstáculo, atravessa vidro quebrando e nunca procura o alvo.
 */
export interface Tiro { x: number; y: number; z: number; px: number; py: number; pz: number; vx: number; vy: number; vz: number; autor: number; t: number }
export const TIRO = {
  armados: 6, porLugar: 2, balas: 4,
  velocidade: 15, vida: 1.4, partes: 3, raio: 0.12, boca: 0.72, saida: 0.55,
  perto: 2.4, longe: 10, chance: 0.6, preparo: 1.0, espalha: 0.13,
  dano: 13, empurra: 5.2, noVidro: 0.75, carro: 0.45, movel: 1.6,
} as const;

/** Quem tem o pavio mais curto, no máximo dois por lugar. Não sorteia nada, então ligar a opção não troca o resto do elenco. */
export function armar(m: Mundo): void {
  const lugares = new Map<number, number>(); let armados = 0;
  for (const p of [...m.pessoas].sort((a, b) => b.pavio - a.pavio || a.id - b.id)) {
    const onde = m.planta.bairro.regiaoEm(p.x, p.z), aqui = lugares.get(onde) ?? 0; if (armados >= TIRO.armados) return;
    if (p.papel === 'atendente' || p.rodas.dona >= 0 || aqui >= TIRO.porLugar) continue;
    lugares.set(onde, aqui + 1); armados++; p.balas = TIRO.balas;
  }
}

/** A linha até o alvo está livre de parede, de chão e de amigo na frente? Vidro não conta: dá para ver. */
function linhaLimpa(m: Mundo, p: Pessoa, q: Pessoa): boolean {
  if (!m.planta.enxerga(p.x, p.z, q.x, q.z)) return false;
  const d = dist(p, q), y0 = p.y + TIRO.boca, y1 = q.y + TIRO.boca;
  for (let s = 0.5; s < d - 0.3; s += 0.4) {
    const u = s / d, x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u, y = y0 + (y1 - y0) * u;
    if (y < m.chao(x, z) + 0.1 || m.planta.fixosPerto(x, z).some((f) => y < f.h && x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1))
      return false;
  }
  return true;
}

export function sacar(m: Mundo, p: Pessoa, q: Pessoa, d: number): boolean {
  if (p.balas < 1 || d < TIRO.perto || d > TIRO.longe || deitado(q) || p.rodas.em >= 0 || !linhaLimpa(m, p, q) || !m.rng.chance(TIRO.chance)) return false;
  largar(m, p); p.vx = p.vz = 0; p.acao = 'tiro'; m.olhar(p, q.x, q.z); m.estado(p, 'preparando', preparo(m, TIRO.preparo, 0.3)); m.evento('sacou', p.id, q.id);
  return true;
}
export function atirar(m: Mundo, p: Pessoa, q: Pessoa): void {
  const d = Math.max(1, dist(p, q)),
    dir = angulo(q.x - p.x, q.z - p.z) + m.rng.sino() * TIRO.espalha * (1.5 - p.mira), fx = sen(dir), fz = cosseno(dir),
    y = p.y + TIRO.boca, x = p.x + fx * TIRO.saida, z = p.z + fz * TIRO.saida;
  p.balas--; cansar(m, p, 0.05); m.contagem.tiros++; p.kx -= fx * 1.4; p.kz -= fz * 1.4; // coice
  m.tiros.push({
    x, y, z, px: x, py: y, pz: z, vx: fx * TIRO.velocidade, vy: ((q.y + TIRO.boca - y) / d) * TIRO.velocidade,
    vz: fz * TIRO.velocidade, autor: p.id, t: m.t
  });
  m.evento('tiro', p.id, q.id, { x, y, z, credito: p.id }); violencia(m, p.x, p.z, p.id, q.id);
}

export function moverTiros(m: Mundo): void {
  for (const b of m.tiros) { b.px = b.x; b.py = b.y; b.pz = b.z; }
  m.tiros = m.tiros.filter((b) => { for (let i = 0; i < TIRO.partes; i++) if (!andar(m, b)) return false; return m.t - b.t < TIRO.vida; });
}
function parar(m: Mundo, b: Tiro): false { m.evento('tiro-parou', b.autor, -1, { x: b.x, y: b.y, z: b.z }); return false; }

/** Um pedacinho do caminho. False quando a bala parou em alguma coisa. */
function andar(m: Mundo, b: Tiro): boolean {
  const k = DT / TIRO.partes, x0 = b.x, z0 = b.z, { limite } = m.planta; b.x += b.vx * k; b.y += b.vy * k; b.z += b.vz * k;
  if (b.x < limite.x0 || b.x > limite.x1 || b.z < limite.z0 || b.z > limite.z1) return false;
  if (
    b.y < m.chao(b.x, b.z) + 0.03
      || !m.planta.semParede(x0, z0, b.x, b.z)
      || m.planta.fixosPerto(b.x, b.z).some((f) => b.y < f.h && b.x > f.x0 && b.x < f.x1 && b.z > f.z0 && b.z < f.z1)
  )
    return parar(m, b);
  for (let i = 0; i < m.vidros.length; i++)
    if (!m.vidros[i].quebrado && !foraDaAltura(m, i, b.y, 0.1) && cruza(m.planta.vidros[i], x0, z0, b.x, b.z)) {
      quebrarVidro(m, i, b.autor, b.x, b.z, 30); b.vx *= TIRO.noVidro; b.vz *= TIRO.noVidro; b.vy *= TIRO.noVidro;
    }
  const encosta = (o: { x: number; z: number }, r: number) => hyp(o.x - b.x, o.z - b.z) < r + TIRO.raio, v = hyp(b.vx, b.vz), fx = b.vx / v, fz = b.vz / v;
  for (const g of m.botijoes)
    if (g.estado !== 'explodiu' && b.y > g.y && b.y < g.y + 0.75 && encosta(g, 0.22)) {
      bater(m, g, b.autor, 99); return parar(m, b);
    }
  for (const p of m.pessoas) {
    if (p.id === b.autor || !vivo(p) || b.y < p.y || b.y > alturaCorpo(p) || !encosta(p, p.raio)) continue;
    p.afetado = true; m.contagem.baleados++; m.envolver(p.id, 'recebeu', b.autor, 'tiro');
    m.envolver(b.autor, 'deu', p.id, 'tiro'); m.evento('tiro-acertou', p.id, b.autor, { y: b.y, credito: b.autor });
    // Sentado, não cai: quem sai da linha é o carro
    if (p.estado === 'embarcado') {
      violencia(m, p.x, p.z, b.autor, p.id); const c = motoristaFerido(m, p);
      machucar(m, p, TIRO.dano * m.ajustes.forca, 'tiro', b.autor);
      if (c) perderControle(m, c, b.autor, 0.8, fx, fz, 1); return false;
    }
    ferir(m, p, b.autor, TIRO.dano, fx, fz, TIRO.empurra, 'tiro', 0.8); return false;
  }
  for (const c of m.carros)
    if (c.estado !== 'fora' && b.y < c.y + 1.4 && rodasDe(c).some((r) => encosta(r, r.raio))) {
      if (m.rng.chance(TIRO.carro)) perderControle(m, c, b.autor, 0.8, fx, fz, 1); return parar(m, b);
    }
  for (const o of m.objetos) {
    if (o.estado === 'mao' || o.estado === 'quebrada' || b.y < o.y || !encosta(o, o.raio)) continue;
    const { altura, movel } = FICHAS[o.tipo];
    if (b.y > o.y + (o.estado === 'pe' ? altura.pe : altura.caido)) continue;
    if (!movel) { if (o.estado === 'pe') derrubarGarrafa(m, o, angulo(fx, fz), b.autor); continue; }
    if (o.ocupante < 0) { o.vx += fx * TIRO.movel; o.vz += fz * TIRO.movel; } return parar(m, b);
  }
  return true;
}
