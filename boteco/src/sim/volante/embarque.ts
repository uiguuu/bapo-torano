import type { Carro } from '../ambiente/carro.ts';
import { calmo, hostil } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { largar, levantar } from '../regras/corpo.ts';
import type { Pessoa } from '../tipos.ts';
import { dist, type Ponto } from '../util.ts';
import { aoLado, dirigivel, fechado, LUGARES, motorista } from './lugares.ts';

/** A vontade de pegar um carro, a passeio ou para escapar, e o momento de entrar. Quem anda até a porta é a rotina ou a fuga de sempre. */

const PASSEIO = { ate: 12, vontade: [0.55, 0.4, 0.14, 0.03], carona: 0.7, esperaPorCarona: 3 } as const;
const FUGA = { ate: 7.5, vontade: 0.5, junto: 0.6, rodando: 5 } as const;

/** Onde cabem mais carros, cada um pesa menos na conta. */
const andando = (m: Mundo) => Math.floor(m.carros.reduce((n, c) => n + (c.tipo === 'comum' && c.lugares[0] >= 0 ? 1 : 0), 0) / m.planta.vias[0].folga);
/** Tem as pernas e as mãos livres para isso. Quem trabalha não larga o posto, e quem cuida de rodas não larga as rodas. */
const pode = (m: Mundo, p: Pessoa) => p.carona.quer < 0
  && p.carona.em < 0 && p.sentadoEm < 0 && p.papel !== 'atendente' && p.papel !== 'bombeiro' && p.papel !== 'dono'
  && p.papel !== 'garcom' && p.rodas.em < 0 && p.rodas.empurra < 0 && p.rodas.dona < 0;

function guardar(m: Mundo, p: Pessoa, c: Carro, lugar: number): Ponto | null {
  const q = aoLado(m, c, p); if (!q) return null;
  if (p.carona.quer >= 0) soltarReserva(m, p);
  c.lugares[lugar] = p.id; p.carona.quer = c.id; p.carona.lugar = lugar; p.carona.x = q.x; p.carona.z = q.z; return q;
}
export function soltarReserva(m: Mundo, p: Pessoa): void {
  const c = m.carros[p.carona.quer]; if (c && c.lugares[p.carona.lugar] === p.id) c.lugares[p.carona.lugar] = -1;
  p.carona.quer = p.carona.lugar = -1;
}
const vazio = (c: Carro) => LUGARES.findIndex((_, i) => i > 0 && c.lugares[i] < 0);
const mesmoGrupo = (m: Mundo, p: Pessoa, id: number) => id >= 0 && m.pessoas[id].grupo === p.grupo;

/**
 * Parou para pensar na vida: um carro vazio ali perto dá vontade de dar uma volta, e um conhecido ao volante dá vontade de ir junto.
 * Devolve onde fica a porta.
 */
export function carroParaPassear(m: Mundo, p: Pessoa): Ponto | null {
  if (!pode(m, p) || p.papel !== 'morador' || m.fase === 'fim') return null;
  const rodando = andando(m);
  for (const c of m.carros) {
    const d = dist(c, p); if (d > PASSEIO.ate || !dirigivel(m, c) || c.chegou || fechado(m, c)) continue;
    if (c.lugares[0] < 0) {
      if (c.lugares.some((id) => id >= 0) || m.semViolenciaHa(p) < 4 || !m.rng.chance((PASSEIO.vontade[rodando] ?? 0) * (1.2 - d / PASSEIO.ate)))
        continue;
      return viavel(m, p, guardar(m, p, c, 0));
    }
    const i = vazio(c); if (i > 0 && d < 6 && mesmoGrupo(m, p, c.lugares[0]) && m.rng.chance(PASSEIO.carona)) return viavel(m, p, guardar(m, p, c, i));
  }
  return null;
}
/** De um andar para outro ou com a volta comprida demais, desiste da ideia. */
function viavel(m: Mundo, p: Pessoa, q: Ponto | null): Ponto | null {
  if (q && m.caminhada(p, q).d < PASSEIO.ate * 1.6 && Math.abs(m.chao(q.x, q.z) - p.y) < 2) return q;
  if (p.carona.quer >= 0) soltarReserva(m, p); return null;
}

/** Fugindo, com um carro mais perto do que o perigo: corre para ele. Entra ao volante se estiver vago, ou pula no banco de quem está saindo. */
export function carroParaFugir(m: Mundo, p: Pessoa, perigo: Ponto): Ponto | null {
  if (!pode(m, p) || m.fase === 'fim') return null;
  for (const c of m.carros) {
    const d = dist(c, p);
    if (d > FUGA.ate || c.chegou || !dirigivel(m, c) || fechado(m, c) || dist(c, perigo) < 1.8 || Math.abs(c.y - p.y) > 1 || !m.passa(p.x, p.z, c.x, c.z))
      continue;
    // Não passa por cima do perigo para chegar no carro.
    if ((perigo.x - p.x) * (c.x - p.x) + (perigo.z - p.z) * (c.z - p.z) > 0.6 * d * dist(p, perigo)) continue;
    const i = c.lugares[0] < 0 ? 0 : vazio(c); if (i < 0 || (i === 0 && andando(m) >= FUGA.rodando) || !m.rng.chance(i ? FUGA.junto : FUGA.vontade)) continue;
    const q = guardar(m, p, c, i); if (q) return q;
  }
  return null;
}
/** O carro reservado ainda está lá, esperando? */
export function aindaEspera(m: Mundo, p: Pessoa): boolean {
  const c = m.carros[p.carona.quer]; return !!c && c.lugares[p.carona.lugar] === p.id && dirigivel(m, c) && !c.chegou;
}

/** Chegou à porta: passa para dentro. Quem vinha atrás perde o alvo e desiste. Devolve false se não deu. */
export function embarcar(m: Mundo, p: Pessoa): boolean {
  const c = m.carros[p.carona.quer];
  if (!c || !aindaEspera(m, p) || dist(c, p) > 2.6 || !calmo(p) && p.estado !== 'fugindo') {
    if (p.carona.quer >= 0) soltarReserva(m, p); return false;
  }
  const fugia = p.estado === 'fugindo'; levantar(m, p); largar(m, p);
  for (const q of m.pessoas)
    if (q.alvo === p.id && hostil(q)) {
      q.alvo = -1; largar(m, q); q.olhando = p.id; m.estado(q, 'ofegante', m.rng.entre(1.6, 2.6));
      m.contagem.escaparam++; m.evento('escapou', p.id, q.id);
    }
  p.alvo = -1; p.ofensa = null; p.gesto = 'nada'; p.vx = p.vz = p.kx = p.kz = 0; p.parada = -1; p.tAbaixar = p.tDefender = -1; p.emperros = 0;
  Object.assign(p.carona, { em: c.id, quer: -1, fase: 'entrando', x: p.x, z: p.z, susto: false });
  m.estado(p, 'embarcado', fugia ? 0.32 : 0.55); m.contagem.embarques++; if (fugia) { c.fuga = true; m.contagem.fugasDeCarro++; }
  m.evento('embarcou', p.id, p.carona.lugar ? c.lugares[0] : -1, { x: c.x, y: c.y + 0.8, z: c.z, forca: fugia ? 1 : 0 });
  if (p.carona.lugar === 0) {
    c.tMotorista = m.t;
    if (!fugia)
      for (const q of m.pessoas)
        if (q !== p && q.grupo === p.grupo && calmo(q) && q.sentadoEm < 0 && dist(p, q) < 5) q.tRotina = Math.min(q.tRotina, 0.1);
  }
  return true;
}
/** Tem gente a caminho deste carro, perto o bastante para valer a espera? */
export const esperandoAlguem = (m: Mundo, c: Carro) => !!motorista(m, c)
  && m.t - c.tMotorista < (c.fuga ? 1.1 : PASSEIO.esperaPorCarona)
  && c.lugares.some((id, i) => i > 0 && id >= 0 && m.pessoas[id].carona.quer === c.id);
