import * as T from 'three';
import { Ator } from '../bapinho/animacoes.ts';
import { dado, sortearVarios } from '../visual/sorteio.ts';
import type { Visual } from '../visual/formato.ts';
import { Elenco } from './elenco.ts';
import { Luzes } from './luzes.ts';
import { ondas } from './pinturas.ts';

/** O mesmo ângulo da câmera do jogo, e as alturas de quadro de seguir alguém, de uma briga e da ladeira inteira. */
const YAW = 0.36, PITCH = 0.7;
export const DISTANCIAS = { perto: 5.5, briga: 12, bairro: 36.5 } as const;
export type Distancia = keyof typeof DISTANCIAS;
export const MORADORES = 96;
const AREA = { x: 27, z: 12 };

/** Uma rua com o seu Bapinho no meio de outros 95, para ver se dá para reconhecer. Os vizinhos são sempre os mesmos. */
export class Rua {
  readonly cena = new T.Scene(); readonly cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 140); readonly elenco: Elenco;
  distancia: Distancia = 'briga'; private andando: { a: Ator; lado: number }[] = []; private altura = DISTANCIAS.briga; private seta: T.Group; private mostra = 0; private alvo = new T.Vector3();

  constructor() {
    const r = dado(2026), visuais = sortearVarios(MORADORES, dado(2026)), atores = Array.from({ length: MORADORES }, (_, i) => new Ator(i)); this.elenco = new Elenco(atores);
    atores.forEach((a, i) => {
      const p = a.pessoa, perto = i < 34 ? 0.3 : 1; let x = 0, z = 0;
      for (let k = 0; i && k < 40; k++) { x = (r() * 2 - 1) * AREA.x * perto; z = (r() * 2 - 1) * AREA.z * perto; if (atores.slice(0, i).every((b) => Math.hypot(b.pessoa.x - x, b.pessoa.z - z) > (b === atores[0] ? 1.7 : 0.85))) break; }
      p.x = x; p.z = z; const anda = i > 0 && Math.abs(z) > 1.3 && r() < 0.6, lado = r() < 0.5 ? 1 : -1; p.dir = anda ? (lado * Math.PI) / 2 : i ? r() * Math.PI * 2 : 0.5; a.tocar(anda ? 'andando' : ['parado', 'conversando', 'vibrando', 'parado'][Math.floor(r() * 4)], false); if (i === 0) a.tocar('parado');
      if (anda) this.andando.push({ a, lado }); if (i) this.elenco.vestir(i, visuais[i]); a.assentar(0.3);
    });
    const luz = new Luzes(9, 2048); this.sol = luz.sol; this.sol.shadow.camera.far = 60; this.sol.shadow.camera.updateProjectionMatrix();
    const chao = (cor: T.ColorRepresentation | T.Texture, z: number, d: number, y = 0) => { const m = new T.Mesh(new T.PlaneGeometry(120, d).rotateX(-Math.PI / 2), new T.MeshLambertMaterial(cor instanceof T.Texture ? { map: cor } : { color: cor })); m.position.set(0, y, z); m.receiveShadow = true; this.cena.add(m); };
    chao('#e9b877', 0, 120, -0.02); chao(ondas(24, 1), 5.6, 5); chao('#585666', 0, 6.2); chao(ondas(24, 1), -5.6, 5); chao('#7fa85a', -11, 5.8); chao('#e2c391', 11.2, 6.2);
    const faixas = new T.InstancedMesh(new T.PlaneGeometry(1.4, 0.13).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#ffd45e' }), 34), m = new T.Matrix4(); for (let i = 0; i < 34; i++) faixas.setMatrixAt(i, m.makeTranslation((i - 17) * 3.4, 0.008, 0)); faixas.frustumCulled = false; faixas.receiveShadow = true;
    this.seta = seta();
    this.cena.background = new T.Color('#e9b877'); this.cena.add(luz.grupo, faixas, this.elenco.grupo, this.seta);
  }
  private sol: T.DirectionalLight;

  vestir(v: Visual): void { this.elenco.vestir(0, v); }
  /** Aponta para o seu por alguns segundos. */
  apontar(): void { this.mostra = 3; }
  avancar(dt: number, passo: number): void {
    for (const { a, lado } of this.andando) { const p = a.pessoa; p.x += lado * 1.2 * dt; if (Math.abs(p.x) > AREA.x) p.x = -lado * AREA.x; }
    if (dt > 0) for (const a of this.elenco.atores) a.avancar(dt);
    this.elenco.atualizar(); this.altura += (DISTANCIAS[this.distancia] - this.altura) * (1 - Math.exp(-7 * passo));
    this.mostra = Math.max(0, this.mostra - passo); this.seta.visible = this.mostra > 0; const k = Math.max(1, this.altura / 9); this.seta.scale.setScalar(k); this.seta.quaternion.copy(this.cam.quaternion); this.seta.position.set(0, 1.62 + Math.abs(Math.sin(this.mostra * 5)) * 0.18 * k, 0);
  }
  /** Metros por pixel e quanto o centro sai do meio da tela, por causa dos painéis. */
  enquadrar(w: number, h: number, dx: number, dy: number): void {
    const u = this.altura / h, c = this.cam, meio = Math.min(20, Math.max(5, this.altura * 0.8)), s = this.sol.shadow.camera;
    Object.assign(c, { left: -(w / 2 + dx) * u, right: (w / 2 - dx) * u, top: (h / 2 + dy) * u, bottom: -(h / 2 - dy) * u }); this.alvo.set(0, 0.6, 0);
    c.position.set(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)).multiplyScalar(60).add(this.alvo); c.lookAt(this.alvo); c.updateProjectionMatrix();
    if (Math.abs(s.right - meio) > 0.4) { s.left = s.bottom = -meio; s.right = s.top = meio; s.updateProjectionMatrix(); this.sol.position.set(9, 15, 8).multiplyScalar(1.6); }
  }
}
/** Seta chapada, sempre de frente para a câmera e por cima de todo mundo. A ponta fica na origem. */
function seta(): T.Group {
  const g = new T.Group(); ([['#2a1712', 0.055, 0], ['#ffd45e', 0, 1]] as const).forEach(([cor, f, ordem]) => {
    const s = new T.Shape([[0, -f * 1.7], [0.27 + f * 1.6, 0.3 + f], [0.1 + f, 0.3 + f], [0.1 + f, 0.62 + f], [-0.1 - f, 0.62 + f], [-0.1 - f, 0.3 + f], [-0.27 - f * 1.6, 0.3 + f]].map(([x, y]) => new T.Vector2(x, y + 0.1)));
    const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: cor, depthTest: false, transparent: true })); m.renderOrder = 10 + ordem; g.add(m);
  }); return g;
}
