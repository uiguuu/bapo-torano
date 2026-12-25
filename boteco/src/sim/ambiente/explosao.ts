import { deitado, levado, noAr, vivo } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { FICHAS } from '../objetos/fichas.ts';
import { EXPLOSAO } from '../parametros.ts';
import { dist } from '../util.ts';
import { violencia } from '../regras/combate.ts';
import { empurrar, largar, levantar } from '../regras/corpo.ts';
import { machucar } from '../regras/ferimentos.ts';
import { derrubarGarrafa } from '../regras/garrafas.ts';
import { virarMesa } from '../regras/moveis.ts';
import { angulo, hyp } from '../util.ts';
import { explodirRodados } from '../rodas/posse.ts';
import { incendiar } from '../fogo/chama.ts';
import { quebrarVidro } from './vidros.ts';

/** Explosão de desenho animado: um empurrão para todos os lados que enfraquece com a distância. Parede protege; vidro estoura e deixa de proteger. */
export function explodir(m: Mundo, x: number, z: number, autor: number, raio: number, de: 'botijao' | 'carro' = 'botijao'): void {
  m.contagem.explosoes++;
  const y = m.chao(x, z);
  m.evento('explodiu', autor, -1, { x, y: y + 0.5, z, forca: raio, credito: autor, carro: de === 'carro' });
  m.planta.vidros.forEach((v, i) => {
    const vx = Math.max(v.x0, Math.min(x, v.x1)), vz = Math.max(v.z0, Math.min(z, v.z1));
    const alto = v.base === undefined ? 0 : Math.max(0, v.base - y - 0.5), perto = hyp(dist({ x: vx, z: vz }, { x, z }), alto) < raio * EXPLOSAO.alcanceNoVidro;
    if (!m.vidros[i].quebrado && perto && (alto > 0 ? m.planta.semParede(x, z, vx, vz) : m.planta.enxerga(x, z, vx, vz))) quebrarVidro(m, i, autor, vx, vz, 40);
  });
  violencia(m, x, z, autor, -1);
  for (const b of m.botijoes) if (b.estado !== 'explodiu' && dist(b, { x, z }) < raio * 0.8 && m.alcanca(x, z, b.x, b.z)) {
    b.estado = 'vazando'; b.autor = autor; b.tEstoura = Math.min(b.tEstoura, m.t + EXPLOSAO.cadeia + dist(b, { x, z }) * 0.05);
  }
  for (const p of m.pessoas) atingir(m, x, z, p.id, autor, raio, 'explosao');
  for (const c of m.carros) {
    const dc = dist(c, { x, z });
    if ((c.x !== x || c.z !== z) && dc < raio + 1 && m.alcanca(x, z, c.x, c.z)) c.abalo = { dx: c.x - x, dz: c.z - z, f: 1 - dc / (raio + 1), autor };
  }
  if (m.rodados.length) explodirRodados(m, x, z, raio, autor);
  for (const o of m.objetos) {
    const d = dist(o, { x, z });
    if (d > raio || o.estado === 'quebrada' || o.estado === 'mao' || !m.alcanca(x, z, o.x, o.z)) continue;
    const f = 1 - d / raio, dx = (o.x - x) / (d || 1), dz = (o.z - z) / (d || 1);
    const { vira, movel } = FICHAS[o.tipo];
    if (vira) virarMesa(m, o, dx, dz, autor, 2 + f * 4);
    else if (!movel) { if (o.estado === 'pe') derrubarGarrafa(m, o, angulo(dx, dz), autor); }
    else {
      if (o.ocupante >= 0) levantar(m, m.pessoas[o.ocupante]);
      if (o.reserva >= 0) { const q = m.pessoas[o.reserva]; if (q.quer === o.id) q.quer = -1; o.reserva = -1; }
      Object.assign(o, {
        estado: 'voando', ativo: f > 0.3, autor, pretendido: -1, tVoo: 0, giro: m.rng.entre(6, 12) * m.rng.sinal(),
        vx: dx * (3 + f * 6), vz: dz * (3 + f * 6), vy: 2 + f * 4, y: Math.max(o.y, m.chao(o.x, o.z) + 0.2),
      });
      m.sujou = true;
    }
  }
  incendiar(m, x, z, autor, raio, de === 'carro');
}

function atingir(m: Mundo, x: number, z: number, id: number, autor: number, raio: number, causa: 'explosao'): void {
  const p = m.pessoas[id], d = dist(p, { x, z });
  if (!vivo(p) || levado(p) || d > raio || !m.alcanca(x, z, p.x, p.z)) return;
  const f = 1 - d / raio, dx = p.x - x || 0.01, dz = p.z - z;
  p.afetado = true;
  if (autor >= 0 && autor !== id) { m.envolver(id, 'recebeu', autor, 'explosao'); m.envolver(autor, 'deu', id, 'explosao'); }
  levantar(m, p); largar(m, p);
  empurrar(m, p, dx, dz, (EXPLOSAO.empurrao + f * EXPLOSAO.empurraoPorForca) * m.ajustes.forca, autor);
  if (!machucar(m, p, (EXPLOSAO.dano + f * EXPLOSAO.danoPorForca) * m.ajustes.forca, causa, autor)) return;
  if (!noAr(p) && !deitado(p) && f > EXPLOSAO.levanta) {
    p.y = m.chao(p.x, p.z) + 0.15; p.vy = 2.2 + f * 3.2; p.lancado = true; p.alvo = -1; p.ofensa = null; m.estado(p, 'voando');
    return;
  }
  if (!deitado(p) && !noAr(p)) m.estado(p, 'cambaleando', 0.6);
}
