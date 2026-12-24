import * as T from 'three';
import { JUNTA, ESCALA } from '../original/cena/modelos/medidas.ts';
import { ALTURA_SENTADO, calcularPose, type Pose } from '../original/cena/poses.ts';
import type { Mundo } from '../original/sim/mundo.ts';
import type { Pessoa } from '../original/sim/tipos.ts';
import { difAng, hyp } from '../original/sim/util.ts';
import type { NomeJunta } from '../pecas/tipos.ts';

const Y = new T.Vector3(0, 1, 0), EIXO = new T.Vector3(), PIVO = new T.Vector3(), TORCAO = new T.Quaternion(), CENTRO_CORPO = 0.6;

/**
 * O mesmo esqueleto de boteco/src/cena/personagens.ts, com as contas de mover e tombar do jogo, mais a junta do quadril.
 * O teste do corpo monta os dois lado a lado e compara as matrizes. O tranco de quem apanha e o carro ficam de fora.
 */
export class Esqueleto {
  raiz = new T.Group(); private corpo = new T.Group();
  readonly juntas: Record<NomeJunta, T.Group>;
  passada = 0; private deita = 0; private torce = 0; private sentado = 0; private rodopio = 0;
  olhosAbertos = true;

  constructor() {
    const g = () => new T.Group(), j = (this.juntas = { cabeca: g(), tronco: g(), bracoE: g(), bracoD: g(), pernaE: g(), pernaD: g(), quadril: g() });
    this.raiz.add(this.corpo); this.corpo.add(j.tronco, j.pernaE, j.pernaD); j.tronco.add(j.cabeca, j.bracoE, j.bracoD, j.quadril);
    j.cabeca.position.y = JUNTA.cabeca; j.quadril.position.y = JUNTA.quadrilY;
    j.bracoE.position.set(JUNTA.ombroX, JUNTA.ombroY, 0); j.bracoD.position.set(-JUNTA.ombroX, JUNTA.ombroY, 0);
    j.pernaE.position.set(JUNTA.quadrilX, JUNTA.quadrilY, 0); j.pernaD.position.set(-JUNTA.quadrilX, JUNTA.quadrilY, 0);
  }

  reiniciar(p: Pessoa, passada = 0): void { this.passada = passada; this.deita = this.torce = this.rodopio = 0; this.sentado = p.sentadoEm >= 0 ? 1 : 0; }

  mover(m: Mundo, p: Pessoa, dt: number): Pose {
    const dir = p.dir, { cabeca, tronco, bracoE, bracoD, pernaE, pernaD, quadril } = this.juntas;
    this.passada += dt * (hyp(p.vx, p.vz) * 6.2);
    const o = calcularPose(m, p, dir, this.passada), rumo = (v: number) => (dt <= 0 ? 0 : 1 - Math.exp(-v * dt)), a = rumo(o.rapidez);
    this.raiz.position.set(p.x, p.y, p.z); this.raiz.rotation.set(0, dir, 0); this.raiz.scale.setScalar(ESCALA);
    const junta = (j: T.Group, x: number, z: number) => { j.rotation.x += (x - j.rotation.x) * a; j.rotation.z += (z - j.rotation.z) * a; };
    junta(bracoE, o.bracoE.x, o.bracoE.abre); junta(bracoD, o.bracoD.x, -o.bracoD.abre);
    junta(pernaE, o.pernaE.x, o.pernaE.abre); junta(pernaD, o.pernaD.x, -o.pernaD.abre);
    pernaE.scale.y += ((o.pernaE.x > o.pernaD.x && o.deita < 0.5 ? 1 : o.esticaPernas) - pernaE.scale.y) * a; pernaD.scale.y += ((o.pernaD.x > o.pernaE.x && o.deita < 0.5 ? 1 : o.esticaPernas) - pernaD.scale.y) * a;
    bracoE.scale.y += (o.esticaE - bracoE.scale.y) * a; bracoD.scale.y += (o.esticaD - bracoD.scale.y) * a;
    junta(tronco, o.inclina * 0.8, o.lado); tronco.rotation.y += (o.giro - tronco.rotation.y) * a;
    tronco.position.y += (o.salto * 0.3 - o.agacha - tronco.position.y) * a; tronco.scale.y = 1 + Math.sin(m.t * 2.1 + p.id) * o.respira;
    junta(cabeca, o.cabecaX, o.cabecaZ); cabeca.rotation.y += (o.cabecaY - cabeca.rotation.y) * a * 0.6;
    // Fórmula do contrato: a saia sobe metade do que as duas pernas subirem juntas.
    quadril.rotation.x = Math.max(-0.85, Math.min(0.5, ((pernaE.rotation.x + pernaD.rotation.x) / 2) * 0.55));

    this.deita += (o.deita - this.deita) * rumo(o.deita > this.deita ? 11 : 8);
    this.sentado += ((p.sentadoEm >= 0 ? 1 : 0) - this.sentado) * rumo(14);
    if (p.rola > 0) this.rodopio = p.rola; else if (o.rodopio > 0) this.rodopio += o.rodopio * Math.PI * 2 * dt; else this.rodopio += (Math.round(this.rodopio / (Math.PI * 2)) * Math.PI * 2 - this.rodopio) * rumo(12);
    this.tombar(p.queda - dir, o.salto, a); this.olhosAbertos = o.olhosAbertos;
    this.raiz.updateMatrixWorld(true);
    return o;
  }

  private tombar(q: number, salto: number, a: number): void {
    const torce = difAng(q, Math.cos(q) > 0.05 ? 0 : Math.PI);
    this.torce += difAng(torce, this.torce) * (this.deita < 0.05 ? 1 : a);
    EIXO.set(Math.cos(q), 0, -Math.sin(q));
    this.corpo.quaternion.setFromAxisAngle(EIXO, this.deita * 1.42 + this.rodopio).multiply(TORCAO.setFromAxisAngle(Y, this.torce * this.deita));
    PIVO.set(0, CENTRO_CORPO, 0).applyQuaternion(this.corpo.quaternion);
    const apoio = 0.2 + Math.abs(Math.sin(q - this.torce * this.deita)) * 0.07;
    this.corpo.position.set(-PIVO.x, (CENTRO_CORPO - PIVO.y) - this.deita * (CENTRO_CORPO * (1 - Math.cos(1.42)) - apoio) + salto * 0.9 + (this.sentado * ALTURA_SENTADO) / ESCALA, -PIVO.z);
  }
}
