import * as T from 'three';
import type { Planta } from '../sim/planta.ts';

const YAW = 0.36, PITCH = 0.7;
/** Quanto do chão atrás de algo fica tapado por cada metro de altura. */
export const DESVIO_POR_ALTURA = { x: -Math.sin(YAW) / Math.tan(PITCH), z: -Math.cos(YAW) / Math.tan(PITCH) } as const;
/** Cantos da maquete que precisam caber na tela. */
const CANTOS_BOTECO: [number, number, number][] = [[-8.5, 0, -5.3], [8.5, 0, -5.3], [-8.3, 0, 7.3], [8.3, 0, 7.3], [-8.2, 2.9, -5.3], [8.2, 2.9, -5.3], [-8.2, 2.9, 4.2]];
function cantos({ nome, limite: l, relevo }: Planta): [number, number, number][] {
  if (nome === 'boteco') return CANTOS_BOTECO;
  if (nome === 'quarteirao') return [[l.x0 - 0.8, 2.85, l.z0 - 0.4], [l.x1 + 0.8, 2.85, l.z0 - 0.4], [l.x0 - 0.8, 0, l.z1 + 0.8], [l.x1 + 0.8, -0.4, l.z1 + 0.8]];
  if (relevo) { const y = (x: number, z: number) => relevo.altura(x, z); return [[l.x0 - 0.8, y(l.x0, l.z0) + 3.3, l.z0 - 0.4], [l.x1 + 0.8, y(l.x1, l.z0) + 1.2, l.z0 - 0.4], [l.x0 - 0.8, -0.3, l.z1 + 0.8], [l.x1 + 0.8, -0.4, l.z1 + 0.8]]; }
  return [[l.x0, 0, l.z0], [l.x1, 0, l.z0], [l.x0, 0, l.z1], [l.x1, 0, l.z1], [l.x0, 2, l.z0], [l.x1, 2, l.z0]];
}
/** Altura visível, em metros, ao aproximar ao máximo e ao seguir alguém. */
const FOLGA = 2.6;
/** Metros que quem é seguido pode andar sem puxar a câmera, e a fração de pixel em que ela se dá por chegada. */
const SOLTA = 0.3, CHEGOU = 0.04;
const PERTO = 2.9, SEGUINDO = 6.5;

/**
 * Câmera ortográfica fixa. O alvo é sempre um ponto do plano y = 0; um lugar alto vira o ponto do plano que aparece no mesmo lugar da tela,
 * então seguir alguém da janela até a rua é um deslizar contínuo, sem trocar de andar nem girar.
 Só enquadra, aproxima e desliza; não interfere na simulação.
 */
export class Camera {
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  private planta: Planta;
  private centro = new T.Vector3();
  private alvo = new T.Vector3();
  private alvoDes = new T.Vector3();
  private zoom = 1;
  private zoomDes = 1;
  private dir = new T.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH));
  private direita = new T.Vector3(Math.cos(YAW), 0, -Math.sin(YAW));
  private frente = new T.Vector3(Math.sin(YAW), 0, Math.cos(YAW));
  private w = 1; private h = 1;
  altura = 13;
  /** Rapidez com que chega aonde mandaram. */
  ritmo = 9;
  /** Sai do lugar e chega devagar, sem arrancada. É para a câmera que anda sozinha; a mão de quem arrasta responde direto. */
  suave = false;
  private meio = { p: new T.Vector3(), zoom: 1, vale: false };

  constructor(planta: Planta) { this.planta = planta; }

  /** Muda de cenário e volta a enquadrar tudo. */
  trocarPlanta(planta: Planta): void { this.planta = planta; this.zoomDes = this.zoom = 1; this.alvoDes.copy(this.centro); this.tamanho(this.w, this.h); }

  tamanho(w: number, h: number): void {
    this.w = w; this.h = h;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y, z] of cantos(this.planta)) {
      const px = x * Math.cos(YAW) - z * Math.sin(YAW), f = x * Math.sin(YAW) + z * Math.cos(YAW), py = y * Math.cos(PITCH) - f * Math.sin(PITCH);
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    // A barra de controles ocupa um pedaço da rua, onde ninguém pisa. No quarteirão há praça até embaixo.
    const topo = 0.3, base = this.planta.relevo ? 2.3 : this.planta.bairro ? 1.5 : 0.45;
    this.altura = Math.max(y1 - y0 + topo + base, (x1 - x0 + 0.6) / (w / h));
    const cx = (x0 + x1) / 2, cy = (y0 - base + y1 + topo) / 2;
    // Converte o centro da projeção num ponto do chão.
    const f = -cy / Math.sin(PITCH), aberta = this.aberta;
    this.centro.set(cx * Math.cos(YAW) + f * Math.sin(YAW), 0, -cx * Math.sin(YAW) + f * Math.cos(YAW));
    if (aberta) { this.alvoDes.copy(this.centro); this.alvo.copy(this.centro); }
    this.projetar();
  }
  private projetar(): void {
    const h = this.altura / 2, l = h * (this.w / this.h);
    const longe = 40 + this.altura;
    Object.assign(this.cam, { left: -l, right: l, top: h, bottom: -h, zoom: this.zoom, far: longe * 2.5 });
    this.cam.updateProjectionMatrix();
  }
  enquadrar(): void { this.alvoDes.copy(this.centro); this.zoomDes = 1; }
  /** Ponto do plano y = 0 que aparece no mesmo lugar da tela. Sem y, vale o chão dali. */
  private noPlano(x: number, z: number, y = this.planta.relevo?.altura(x, z) ?? 0): T.Vector3 { return this.plano.set(x + DESVIO_POR_ALTURA.x * y, 0, z + DESVIO_POR_ALTURA.z * y); }
  private plano = new T.Vector3();
  /** Vai para um ponto. altura é quantos metros aparecem na vertical; sem ela, mantém a aproximação. */
  focar(x: number, z: number, altura?: number, y?: number): void { this.alvoDes.copy(this.noPlano(x, z, y)); if (altura) this.zoomDes = Math.max(1, this.altura / altura); this.limitar(); }
  /** Vai para um ponto, mas com ele fora do meio da tela: lado vai de -1, na beira esquerda, a 1, na direita, e acima, de -1 a 1, na beira de cima. Para quando algo tapa o resto do quadro. */
  focarDeLado(x: number, z: number, altura: number, lado: number, acima: number, y?: number): void { const h = altura / 2, p = this.noPlano(x, z, y).addScaledVector(this.direita, -lado * h * (this.w / this.h)).addScaledVector(this.frente, (acima * h) / Math.sin(PITCH)); this.focar(p.x, p.z, altura, 0); }
  /** Anda só o que faltar para o ponto ficar a no máximo folga metros do centro pedido. */
  private acompanhar(p: T.Vector3, folga: number): void { const d = p.distanceTo(this.alvoDes); if (d > 6) this.alvoDes.copy(p); else if (d > folga) this.alvoDes.lerp(p, (d - folga) / d); }
  get aberta(): boolean { return this.zoomDes < 1.05 && this.alvoDes.distanceTo(this.centro) < 0.3; }
  arrastar(dx: number, dy: number): void {
    const u = this.altura / this.h / this.zoom;
    this.alvoDes.addScaledVector(this.direita, -dx * u).addScaledVector(this.frente, (-dy * u) / Math.sin(PITCH));
    this.limitar();
  }
  aproximar(f: number, px = 0, py = 0): void {
    const antes = this.zoomDes;
    this.zoomDes = Math.min(this.altura / PERTO, Math.max(0.85, this.zoomDes * f));
    const u = this.altura / this.h, d = 1 / antes - 1 / this.zoomDes;
    this.alvoDes.addScaledVector(this.direita, px * u * d).addScaledVector(this.frente, (py * u * d) / Math.sin(PITCH));
    this.limitar();
  }
  /** Acompanha com folga: tranco e balanço de quem é seguido não chegam à câmera, só o caminho que a pessoa faz. */
  seguir(x: number, z: number, y?: number): void { this.acompanhar(this.noPlano(x, z, y), SOLTA); this.zoomDes = Math.max(this.zoomDes, this.altura / SEGUINDO); }
  /** Quanto se ouve de um ponto e de que lado vem. De longe se ouve tudo; de perto, o que está fora do quadro fica baixo, mas não some. */
  ouvir(x: number, z: number): { volume: number; lado: number } {
    const p = this.noPlano(x, z), dx = p.x - this.alvo.x, dz = p.z - this.alvo.z, meia = (this.altura / this.zoom) * 0.75;
    const d = dx * this.direita.x + dz * this.direita.z, f = dx * this.frente.x + dz * this.frente.z, fora = Math.hypot(d * 0.6, f) / meia;
    return { volume: fora < 1 ? 1 : Math.max(0.22, 1 / (fora * fora)), lado: Math.max(-0.7, Math.min(0.7, d / (meia * 2.4))) };
  }
  /** Está no quadro, com folga para a sombra e para o que a câmera andar até o próximo? */
  ve(x: number, y: number, z: number, folga = FOLGA): boolean {
    const dx = x - this.alvo.x, dz = z - this.alvo.z, h = this.altura / this.zoom / 2, l = h * (this.w / this.h), f = dx * this.frente.x + dz * this.frente.z, alto = h / Math.sin(PITCH) + folga;
    return Math.abs(dx * this.direita.x + dz * this.direita.z) < l + folga && f > -alto && f - y / Math.tan(PITCH) < alto;
  }
  /** Quantos pixels ocupa um metro. Decide se vale desenhar o detalhe. */
  get pixelsPorMetro(): number { return (this.h * this.zoom) / this.altura; }
  private limitar(): void {
    const l = this.planta.limite, sobe = this.planta.relevo ? -DESVIO_POR_ALTURA.z * 3.2 : 0;
    this.alvoDes.x = Math.max(l.x0 - 0.6, Math.min(l.x1 + 0.6, this.alvoDes.x)); this.alvoDes.z = Math.max(l.z0 - sobe, Math.min(l.z1 + 0.6, this.alvoDes.z));
  }

  /** desvio é o impulso de um impacto, em pixels da tela. */
  quadro(dt: number, desvio: { x: number; y: number }): void {
    const px = this.altura / this.zoom / this.h, { meio } = this, a = 1 - Math.exp(-this.ritmo * (this.suave ? 1.8 : 1) * dt);
    if (!meio.vale || !this.suave) { meio.p.copy(this.suave ? this.alvo : this.alvoDes); meio.zoom = this.suave ? this.zoom : this.zoomDes; meio.vale = this.suave; }
    if (this.suave) { meio.p.lerp(this.alvoDes, a); meio.zoom += (this.zoomDes - meio.zoom) * a; }
    this.alvo.lerp(meio.p, a); if (this.alvo.distanceTo(this.alvoDes) < px * CHEGOU) this.alvo.copy(this.alvoDes);
    this.zoom += (meio.zoom - this.zoom) * a; if (Math.abs(this.zoomDes / this.zoom - 1) < 1e-4) this.zoom = this.zoomDes;
    this.cam.position.copy(this.alvo).addScaledVector(this.dir, 40 + this.altura);
    this.cam.position.addScaledVector(this.direita, -desvio.x * px); this.cam.position.y += (desvio.y * px) / Math.cos(PITCH);
    this.cam.lookAt(this.cam.position.x - this.dir.x, this.cam.position.y - this.dir.y, this.cam.position.z - this.dir.z);
    this.projetar();
  }
}
