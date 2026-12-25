import type { Carro } from '../ambiente/carro.ts';
import { fugirDoPerigo } from '../ambiente/botijoes.ts';
import { perderControle } from '../ambiente/colisao.ts';
import { viaDe } from '../ambiente/faixa.ts';
import { cosseno, sen } from '../contas.ts';
import type { Mundo } from '../mundo.ts';
import { noAr } from '../estados.ts';
import { empurrar } from '../regras/corpo.ts';
import { machucar } from '../regras/ferimentos.ts';
import { ofender } from '../regras/motivos.ts';
import type { Estado, Pessoa } from '../tipos.ts';
import { hyp, lim } from '../util.ts';
import { soltarReserva } from './embarque.ts';
import { aoLado, BANCO, largarLugar, LUGARES, noCarro, PORTA } from './lugares.ts';

/** Tudo que tira alguém do carro: descer com calma, evacuar, ser cuspido numa capotagem e cair para fora sem sentidos. */

const BATIDA = { conta: 1.4, porDano: 0.5, teto: 34, cospe: 0.45 } as const;

/** Abre a porta e desce. Sem lugar para pisar, continua sentado e tenta de novo depois. */
export function descer(m: Mundo, c: Carro, p: Pessoa, susto: boolean): boolean {
  if (p.carona.fase !== 'dentro') return false;
  const q = aoLado(m, c, noCarro(c, LUGARES[p.carona.lugar].f, LUGARES[p.carona.lugar].l * 4)); if (!q) return false;
  Object.assign(p.carona, { fase: 'saindo', x: q.x, z: q.z, susto }); m.estado(p, 'embarcado', susto ? PORTA.pressa : PORTA.sai); return true;
}

/** Já está de pé do lado de fora. Volta à rotina, corre do fogo ou vai tirar satisfação de quem causou a batida. */
function pisar(m: Mundo, c: Carro, p: Pessoa): void {
  const { x, z, susto } = p.carona; largarLugar(c, p); p.x = x; p.z = z; p.y = m.chao(x, z); p.vy = 0;
  p.olhando = -1; p.parada = -1; p.destX = x; p.destZ = z; p.aoChegar = 'ficar'; p.tRotina = m.rng.entre(0.5, 2);
  if (p.papel === 'morador') p.passoRotina = 50; m.estado(p, 'parado');
  m.contagem.desembarques++; m.evento('desembarcou', p.id, -1, { forca: susto ? 1 : 0 });
  if (susto) fugirDoPerigo(m, p, c); else if (c.autor >= 0 && c.autor !== p.id && c.dano > 6 && m.fase !== 'fim') ofender(m, p, c.autor, 'batida', 0.5);
}

/** Posição de quem não está mais em condições de abrir a porta. Se não houver canto livre, fica onde o carro está, que é rua. */
function jogarParaFora(m: Mundo, c: Carro, p: Pessoa): void {
  const l = m.planta.limite, q = aoLado(m, c, p) ?? { x: lim(c.x, l.x0 + 0.5, l.x1 - 0.5), z: lim(c.z, l.z0 + 0.5, l.z1 - 0.5) };
  largarLugar(c, p); p.x = p.px = q.x; p.z = p.pz = q.z; p.y = p.py = m.chao(q.x, q.z); p.vy = 0; p.vx = p.vz = 0;
}
/**
 * Todo estado novo passa por aqui. Quem apagou, morreu ou foi derrubado não está mais sentado, e quem desistiu do caminho devolve o banco
 * que tinha guardado. Tudo no mesmo instante.
 */
export function deixarOBanco(m: Mundo, p: Pessoa, novo: Estado): void {
  const c = m.carros[p.carona.em];
  if (!c) { if (novo !== 'andando' && novo !== 'fugindo') soltarReserva(m, p); return; }
  if (novo === 'embarcado') return;
  const guiava = p.carona.lugar === 0 && c.estado === 'andando'; jogarParaFora(m, c, p); p.kx = c.vx * 0.3; p.kz = c.vz * 0.3;
  if (guiava) perderControle(m, c, c.autor, 0.8, 0, 0, 0.6); // sem ninguém ao volante, segue no embalo
}
/** Voa do carro para o lado, vivo ou não. autor é quem causou o acidente e nunca a própria pessoa. */
export function cuspir(m: Mundo, c: Carro, p: Pessoa, autor: number, forca: number): void {
  const lado = LUGARES[p.carona.lugar]?.l < 0 ? -1 : 1; jogarParaFora(m, c, p); if (p.estado === 'morto' || p.estado === 'desmaiado') return;
  const nx = -cosseno(c.dir) * lado, nz = sen(c.dir) * lado; empurrar(m, p, nx * 2 + c.vx * 0.35, nz * 2 + c.vz * 0.35, 2.2 + forca, autor);
  p.y += 0.2; p.vy = 2.4 + forca * 0.5; p.lancado = false; p.alvo = -1; m.estado(p, 'voando'); m.contagem.cuspidos++;
  m.evento('cuspido', p.id, autor, { x: c.x, y: c.y + 1, z: c.z, credito: autor });
}
const culpado = (c: Carro, p: Pessoa) => (c.autor === p.id ? -1 : c.autor);

/** Todo passo: leva cada um com o carro, cobra a batida de quem está dentro e confere se quem devia estar sentado ainda está. */
export function cuidarDosLugares(m: Mundo, c: Carro): void {
  const pancada = c.dano - c.danoVisto; c.danoVisto = c.dano; const capotou = c.vtomb !== 0 && !c.rolou; c.rolou = c.vtomb !== 0;
  for (let i = 0; i < c.lugares.length; i++) {
    const p = m.pessoas[c.lugares[i]]; if (!p) { c.lugares[i] = -1; continue; }
    // Só tinha guardado o banco
    if (p.carona.em !== c.id) {
      if (p.carona.quer !== c.id || (p.estado !== 'andando' && p.estado !== 'fugindo')) {
        c.lugares[i] = -1; if (p.carona.quer === c.id) p.carona.quer = p.carona.lugar = -1;
      }
      continue;
    }
    if (pancada > BATIDA.conta && c.estado !== 'fora' && p.estado === 'embarcado') {
      p.afetado = true; machucar(m, p, Math.min(BATIDA.teto, pancada * BATIDA.porDano) * m.ajustes.forca, 'batida', culpado(c, p));
    }
    if (p.carona.em !== c.id) continue; // apagou ou morreu na pancada
    if (capotou && m.rng.chance(BATIDA.cospe)) { cuspir(m, c, p, culpado(c, p), Math.min(4, hyp(c.vx, c.vz) * 0.5)); continue; }
    levar(m, c, p);
  }
}
function levar(m: Mundo, c: Carro, p: Pessoa): void {
  const { carona } = p, l = m.planta.limite, b = LUGARES[carona.lugar], q = noCarro(c, b.f, b.l), u = Math.min(1, p.tEstado / (p.dur || 0.5));
  p.vx = p.vz = p.kx = p.kz = 0; p.dir = p.dirAlvo = c.dir; p.rola = 0;
  if (carona.fase === 'dentro') {
    if (c.estado === 'fora') {
      p.x = p.px = l.x0 + 0.3; p.z = p.pz = c.pz;
    } else { p.x = lim(q.x, l.x0 + 0.1, l.x1 - 0.1); p.z = q.z; }
    p.y = m.chao(p.x, p.z) + BANCO; return;
  }
  const k = carona.fase === 'entrando' ? u : 1 - u, s = k * k * (3 - 2 * k);
  p.x = lim(carona.x + (q.x - carona.x) * s, l.x0 + 0.1, l.x1 - 0.1); p.z = carona.z + (q.z - carona.z) * s;
  p.y = m.chao(p.x, p.z) + BANCO * s + 4 * u * (1 - u) * 0.5;
  if (u < 1) return;
  if (carona.fase === 'entrando') carona.fase = 'dentro'; else pisar(m, c, p);
}

/** Entra andando pelo canto da calçada, um pouco afastado de quem já está ali. */
export function voltarAPe(m: Mundo, c: Carro): void {
  const l = m.planta.limite, z0 = m.planta.bairro.rua.z1 + viaDe(m, c).dz + 0.7;
  for (const id of [...c.lugares]) {
    const p = m.pessoas[id]; if (p?.carona.em !== c.id) continue;
    const x = l.x0 + 0.5,
      z = [0, 0.7, -1.2, -1.9].map((d) => z0 + d).find(
        (q) => !m.pessoas.some((o) => o !== p && !noAr(o) && hyp(o.x - x, o.z - q) < 0.6)
          && !m.planta.fixosPerto(x, q).some((r) => x > r.x0 - 0.3 && x < r.x1 + 0.3 && q > r.z0 - 0.3 && q < r.z1 + 0.3)
      )
        ?? z0;
    p.carona.x = p.px = x; p.carona.z = p.pz = z; p.carona.susto = false; pisar(m, c, p); p.py = p.y;
  }
}
/** O carro está para explodir, tombado ou não: sai quem conseguir. */
export function evacuar(m: Mundo, c: Carro): void { for (const id of c.lugares) { const p = m.pessoas[id]; if (p?.carona.em === c.id) descer(m, c, p, true); } }
/** Na hora do estouro, quem ficou dentro voa com ele. Quem machuca é a própria explosão, logo em seguida. */
export function estourarOcupantes(m: Mundo, c: Carro): void {
  for (const id of [...c.lugares]) { const p = m.pessoas[id]; if (p?.carona.em === c.id) cuspir(m, c, p, culpado(c, p), 4); }
}
/** Carro parado de vez: desce um de cada vez. */
export function esvaziar(m: Mundo, c: Carro): void {
  if (c.lugares.some((id) => id >= 0 && m.pessoas[id].carona.fase === 'saindo')) return;
  for (let i = c.lugares.length - 1; i >= 0; i--) { const p = m.pessoas[c.lugares[i]]; if (p?.carona.em === c.id && descer(m, c, p, false)) return; }
}
