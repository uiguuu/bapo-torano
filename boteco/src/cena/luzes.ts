import * as T from 'three';
import type { Limite } from '../sim/planta.ts';

const RAIO = new T.Vector3(9, 15, 8);
/** Eixos da folha de sombra no mundo: para o lado, para cima e na direção do sol. */
const LADO = new T.Vector3(), CIMA = new T.Vector3(), SOL = new T.Vector3();
new T.Matrix4().lookAt(RAIO, new T.Vector3(), new T.Vector3(0, 1, 0)).extractBasis(LADO, CIMA, SOL);

/** Metade da largura e da altura, em metros, que a folha cobre na ladeira. É a nitidez aprovada: lugar maior não fica mais borrado que isto de perto. */
const LADEIRA = { meio: 27, topo: 21.7 }, FOLGA = 1.1;
/** Quanto a folha abre antes de cobrir o mapa inteiro, e quanto sobra em volta do que a câmera vê, para não mudar de lugar a toda hora. */
const PASSO = 1.5, SOBRA = 1.25, SOBRA_AO_FECHAR = 1.5;
const BORRAO = 3, VIES = -0.0004;

/** Metros a mais em volta do que a câmera vê. */
export const MARGEM = 1;

/** Um retângulo na folha de sombra, em metros. */
export interface Trecho { u0: number; u1: number; v0: number; v1: number }
interface Folha { u: number; v: number; meio: number; topo: number }
const cabe = (t: Trecho, f: Folha) => t.u0 >= f.u - f.meio && t.u1 <= f.u + f.meio && t.v0 >= f.v - f.topo && t.v1 <= f.v + f.topo;

/** Luz do dia vindo da rua. Num mapa pequeno a sombra cobre tudo de uma vez. Num maior ela acompanha o que a câmera vê, sempre com a mesma nitidez. */
export class Luzes {
  readonly grupo = new T.Group();
  readonly sol = new T.DirectionalLight('#ffedcf', 2.5);
  /** Muda sempre que a folha passa a cobrir outro pedaço do mapa: a sombra guardada não vale mais. */
  versao = 0;
  /** O pedaço da folha que aparece na tela, de 0 a 1. */
  readonly aVista: Trecho = { u0: 0, u1: 1, v0: 0, v1: 1 };
  /** Da mais fechada para a que cobre o mapa inteiro. Vazia num mapa pequeno. */
  private folhas: Folha[] = [];
  private folha: Folha = { u: 0, v: 0, meio: 12, topo: 10 }; private pedida = this.folha; private nivel = 0;
  private p = new T.Vector3(); private readonly inteiro: number;

  /** lado é o tamanho do mapa de sombra, em pixels. */
  constructor(lado = 2048) {
    this.inteiro = lado;
    this.sol.castShadow = true; this.sol.shadow.mapSize.set(lado, lado);
    this.sol.shadow.bias = VIES; this.sol.shadow.normalBias = 0.025; this.sol.shadow.radius = BORRAO;
    this.grupo.add(new T.HemisphereLight('#fff4dc', '#b98a74', 1.55), this.sol, this.sol.target);
  }

  /** Que parte do tamanho do mapa de sombra usar, de 0 a 1. O borrão continua com a mesma largura no chão. */
  nitidez(parte: number): void { const lado = this.inteiro * parte; if (lado === this.sol.shadow.mapSize.x) return; this.sol.shadow.mapSize.set(lado, lado); this.estender(this.pedida); }

  enquadrar(l: Limite): void {
    const cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2, meio = Math.max((l.x1 - l.x0) / 2 + 4, 12), topo = Math.max(10, (l.z1 - l.z0) / 2 + 5);
    this.p.set(cx, 0, cz); const tudo = { u: this.p.dot(LADO), v: this.p.dot(CIMA), meio, topo }; this.folhas = [];
    if (meio > LADEIRA.meio * FOLGA || topo > LADEIRA.topo * FOLGA) {
      for (const x of [l.x0, l.x1]) for (const z of [l.z0, l.z1]) { this.p.set(x - cx, 0, z - cz); tudo.meio = Math.max(tudo.meio, Math.abs(this.p.dot(LADO)) + 1); tudo.topo = Math.max(tudo.topo, Math.abs(this.p.dot(CIMA)) + 1); } // os cantos também
      for (let k = 1; k * LADEIRA.meio * 1.2 < tudo.meio; k *= PASSO) this.folhas.push({ u: 0, v: 0, meio: LADEIRA.meio * k, topo: LADEIRA.topo * k });
      this.folhas.push(tudo);
    }
    this.nivel = Math.max(0, this.folhas.length - 1); this.estender(tudo);
  }

  /** Confere se o que a câmera vê está coberto, com a folha mais fechada que servir. Só muda quando precisa. */
  acompanhar(cam: T.OrthographicCamera): void {
    const t = this.trecho(cam);
    if (this.folhas.length) {
      const w = (t.u1 - t.u0) / 2, h = (t.v1 - t.v0) / 2, serve = (sobra: number) => { const i = this.folhas.findIndex((f) => w * sobra <= f.meio && h * sobra <= f.topo); return i < 0 ? this.folhas.length - 1 : i; };
      const ultima = this.folhas.length - 1, fecha = serve(SOBRA_AO_FECHAR), precisa = serve(SOBRA);
      if (fecha < this.nivel || (this.nivel < ultima && !cabe(t, this.folha))) {
        this.nivel = fecha < this.nivel ? fecha : precisa; const f = this.folhas[this.nivel];
        this.estender(this.nivel === ultima ? f : { ...f, u: (t.u0 + t.u1) / 2, v: (t.v0 + t.v1) / 2 });
      }
    }
    const { folha: f, aVista: a } = this, u = (x: number) => Math.min(1, Math.max(0, (x - f.u) / f.meio / 2 + 0.5)), v = (y: number) => Math.min(1, Math.max(0, (y - f.v) / f.topo / 2 + 0.5));
    a.u0 = u(t.u0 - MARGEM); a.u1 = u(t.u1 + MARGEM); a.v0 = v(t.v0 - MARGEM); a.v1 = v(t.v1 + MARGEM);
  }

  /** O que aparece na tela, do chão até onde alguém voa, visto do sol. */
  private trecho(cam: T.OrthographicCamera): Trecho {
    cam.updateMatrixWorld(); const t: Trecho = { u0: Infinity, u1: -Infinity, v0: Infinity, v1: -Infinity }, e = cam.matrixWorld.elements, { p } = this;
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const alto of [-0.5, 7]) {
      p.set(x, y, -1).unproject(cam); const k = (p.y - alto) / e[9]; p.x -= e[8] * k; p.z -= e[10] * k; p.y = alto; // desce pela direção em que a câmera olha
      const u = p.dot(LADO), v = p.dot(CIMA); t.u0 = Math.min(t.u0, u); t.u1 = Math.max(t.u1, u); t.v0 = Math.min(t.v0, v); t.v1 = Math.max(t.v1, v);
    }
    return t;
  }

  private estender(pedida: Folha): void {
    const f = { ...pedida }; this.pedida = pedida; // guarda sem arredondar, para voltar ao mesmo lugar quando o tamanho da folha muda
    const s = this.sol.shadow, c = s.camera, longe = f.meio / 12, alvo = this.sol.target.position, fino = Math.min(1, s.mapSize.x / this.inteiro);
    if (this.folhas.length) { // anda de pixel em pixel da folha: o que já estava na sombra continua desenhado igual
      const pu = (2 * f.meio) / s.mapSize.x, pv = (2 * f.topo) / s.mapSize.y; f.u = Math.round(f.u / pu) * pu; f.v = Math.round(f.v / pv) * pv;
      s.radius = (BORRAO * fino * LADEIRA.meio) / f.meio; s.bias = (VIES * LADEIRA.meio) / f.meio;
    } else { s.radius = BORRAO * fino; s.bias = VIES; }
    alvo.copy(LADO).multiplyScalar(f.u).addScaledVector(CIMA, f.v).addScaledVector(SOL, (-f.v * CIMA.y) / SOL.y); alvo.y = 0;
    this.sol.position.copy(RAIO).multiplyScalar(longe).add(alvo);
    c.left = -f.meio; c.right = f.meio; c.top = f.topo; c.bottom = -f.topo; c.near = 1; c.far = 40 * longe;
    c.updateProjectionMatrix(); this.folha = f; this.versao++;
  }
}
