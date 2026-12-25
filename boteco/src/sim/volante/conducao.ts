import type { Carro } from '../ambiente/carro.ts';
import { mesmaVia, viaDe } from '../ambiente/faixa.ts';
import { hostil } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { DT } from '../parametros.ts';
import type { Pessoa } from '../tipos.ts';
import { esperandoAlguem } from './embarque.ts';
import { dirigivel, fechado, motorista, ocupado, vagasDe } from './lugares.ts';
import { cuidarDosLugares, esvaziar, evacuar, voltarAPe } from './saida.ts';

/**
 * As decisões de quem está ao volante: sair da vaga, dar uma volta no quarteirão, escolher onde parar e descer. Frear, desviar e bater
 * continuam em ambiente/.
 */

const MANOBRA = { comeca: 3.6, faixaDeLado: 13, velocidade: 3.4, desiste: 6, brigaPerto: 3.4, pronta: 0.3, abandona: 15 } as const;
type Vagas = ReturnType<typeof vagasDe>;
const livreAte = (m: Mundo, c: Carro, vagas: Vagas, i: number) => !m.carros.some(
  (o) => o !== c
    && o.estado !== 'fora' && mesmaVia(m, o, c)
    && (o.vaga === i || o.destino === i || (Math.abs(o.x - vagas.x[i]) < 3.7 && Math.abs(o.z - vagas.z) < 1.5))
);
const calma = (m: Mundo, vagas: Vagas, i: number) => !m.gentePerto.perto(vagas.x[i], vagas.z).some((k) => {
  const p = m.pessoas[k];
  return hostil(p) && Math.abs(p.x - vagas.x[i]) < MANOBRA.brigaPerto && Math.abs(p.z - vagas.z) < MANOBRA.brigaPerto;
});

/** Antes do pedal, em todo passo com o carro andando. */
export function conduzir(m: Mundo, c: Carro): void {
  const via = viaDe(m, c), { contorno } = via, vagas = vagasDe(via);
  // Rua fechada dos dois lados: larga o carro ali mesmo e desce.
  if (c.tBloqueado > MANOBRA.abandona && fechado(m, c)) { c.estado = 'parado'; c.vx = c.vz = 0; return; }
  if (c.destino < 0 && c.voltas <= 0 && !c.manobra && m.tick % 20 === 0) {
    const l = vagas.x.map((_, i) => i).filter(
      (i) => vagas.x[i] > c.x + MANOBRA.faixaDeLado * 0.7 && livreAte(m, c, vagas, i) && calma(m, vagas, i)
    );
    if (l.length) { c.destino = m.rng.um(l); c.parar = vagas.x[c.destino]; }
  }
  if (c.destino >= 0) {
    const falta = vagas.x[c.destino] - c.x;
    if (c.tBloqueado > MANOBRA.desiste || (falta > MANOBRA.comeca && falta < 8 && !calma(m, vagas, c.destino))) {
      c.destino = -1; c.parar = Infinity; c.voltas = 1; c.faixa = contorno; return;
    }
    if (falta < MANOBRA.comeca) { c.faixa = vagas.z; c.manobra = true; } else if (falta < MANOBRA.faixaDeLado) c.faixa = contorno;
  } else if (c.manobra && (Math.abs(c.z - c.faixa) < MANOBRA.pronta || c.tBloqueado > MANOBRA.desiste)) c.manobra = false;
}
/** Quem está manobrando não corre. */
export const limiteDaManobra = (c: Carro) => (c.manobra ? MANOBRA.velocidade : Infinity);

/** Passou do fim da rua: continua ao volante, dá a volta no quarteirão e reaparece do outro lado logo em seguida. */
export function darAVolta(m: Mundo, c: Carro): void {
  c.voltas = m.fase === 'fim' ? 0 : c.voltas - 1; c.destino = -1; c.parar = Infinity; c.manobra = false;
  c.tMotorista = m.t; c.tProximo = m.t + m.rng.entre(1.4, 3);
}
/** A entrada da rua ficou fechada por uma batida: larga o carro na rua de trás e todos voltam a pé pela calçada. Ninguém fica preso fora do mapa. */
const ESPERA_FORA = 9;

/** O carro acabou de parar de vez, na vaga ou numa batida. */
export function aoParar(c: Carro): void { c.vaga = c.destino; c.destino = -1; c.parar = Infinity; c.manobra = false; c.chegou = true; c.fuga = false; }

/** O caminho está livre para sair da vaga? Olha quem vem atrás e quem está logo à frente. */
const podeSair = (m: Mundo, c: Carro) => !m.carros.some(
  (o) => o !== c && mesmaVia(m, o, c) && (o.estado === 'andando' || o.estado === 'desgovernado') && o.x > c.x - 9 && o.x < c.x + 3.5
);
function partir(m: Mundo, c: Carro): void {
  const { contorno } = viaDe(m, c);
  Object.assign(
    c,
    {
      estado: 'andando', vaga: -1, destino: -1, parar: Infinity, manobra: true, faixa: contorno, vx: 0.4, vz: 0,
      giro: 0, tomb: 0, ptomb: 0, autor: -1, tBloqueado: 0,
      voltas: c.fuga ? 1 + m.rng.int(2) : m.rng.chance(0.55) ? 1 : 0
    }
  );
  m.evento('partiu', c.lugares[0], -1, { x: c.x, y: c.y + 0.4, z: c.z, forca: c.fuga ? 1 : 0 });
}

/** Fecha o passo do carro: quem está dentro, quem sai, quem vai embora. */
export function cuidarDoVolante(m: Mundo, c: Carro, antes: Carro['estado']): void {
  if (c.tipo !== 'comum') return;
  if (c.estado === 'parado' && antes !== 'parado' && antes !== 'queimado') aoParar(c);
  if (c.estado === 'desgovernado') { c.destino = c.vaga = -1; c.parar = Infinity; c.manobra = false; }
  if (c.estado === 'fora' && m.t - c.tMotorista > ESPERA_FORA) voltarAPe(m, c);
  cuidarDosLugares(m, c);
  if (c.estado !== 'parado') return;
  if (c.tEstoura < Infinity) return evacuar(m, c);
  if (c.vaga >= 0) c.dir += (Math.PI / 2 - c.dir) * Math.min(1, 6 * DT); // termina de alinhar com a guia
  if (c.chegou) { if (ocupado(c)) esvaziar(m, c); else c.chegou = false; return; }
  // O motorista desistiu: ninguém fica esperando à toa
  if (!motorista(m, c)) {
    if (c.lugares[0] < 0 && c.lugares.some((id) => id >= 0 && m.pessoas[id].carona.em === c.id)) c.chegou = true; return;
  }
  if (m.fase === 'fim' || !dirigivel(m, c) || m.t - c.tMotorista > MANOBRA.abandona) { c.chegou = true; return; } // a rua não anda: desiste do passeio
  if (!esperandoAlguem(m, c) && m.t - c.tMotorista > (c.fuga ? 0.5 : 1.3) && podeSair(m, c)) partir(m, c);
}
/** O motorista foi atingido por uma bala. Devolve true se largou o volante. */
export function motoristaFerido(m: Mundo, p: Pessoa): Carro | null {
  const c = m.carros[p.carona.em]; return c && p.carona.lugar === 0 && c.estado === 'andando' ? c : null;
}
