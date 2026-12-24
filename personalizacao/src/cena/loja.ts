import * as T from 'three';
import { Molde } from '../original/cena/malha.ts';
import { ESCALA } from '../original/cena/modelos/medidas.ts';
import { original, vestir, type Visual } from '../visual/formato.ts';
import { resolver } from '../visual/resolver.ts';
import { TECIDO } from './material.ts';
import { caquinho } from './pinturas.ts';

const MADEIRA = '#9a5a30', MADEIRA2 = '#7a4323', VERDE = '#1f6a55', CREME = '#f0d9a8';
const MAT = new T.MeshLambertMaterial({ vertexColors: true });
const solido = (g: T.BufferGeometry, sombra = true): T.Mesh => { const m = new T.Mesh(g, MAT); m.castShadow = sombra; m.receiveShadow = true; return m; };

/** Onde fica o espelho. Quem desenha a imagem dele é espelho.ts. */
export const ESPELHO = { x: 1.22, z: -0.62, gira: -0.5, y: 0.98, larga: 0.74, alta: 1.62 } as const;

/** O provador: parede de duas cores, piso de caquinho, arara, prateleira e o tablado que gira. As roupas penduradas são peças do próprio catálogo. */
export class Loja {
  readonly grupo = new T.Group(); readonly tablado = new T.Group(); readonly cadeira: T.Mesh;
  /** O que fica atrás do tablado. O espelho olha de lá, então não desenha isto. */
  readonly fundo = new T.Group(); readonly pes = this.moldura();
  constructor() {
    const piso = new T.Mesh(new T.PlaneGeometry(14, 27).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: caquinho(7, 13.5) })); piso.position.z = 10.9; piso.receiveShadow = true;
    const p = new Molde(true).caixa(CREME, 14, 3.4, 0.2, 0, 2.6, -1.7).caixa(VERDE, 14, 1.05, 0.24, 0, 0.525, -1.7).caixa(MADEIRA, 14, 0.07, 0.3, 0, 1.07, -1.7).caixa(MADEIRA2, 14, 0.12, 0.28, 0, 0.06, -1.7);
    for (let i = -11; i <= 11; i++) p.caixa('#17574a', 0.03, 0.86, 0.02, i * 0.6, 0.57, -1.57); // ripas do lambri
    const parede = solido(p.geometria(), false);
    this.fundo.add(parede, this.bandeirinhas(), this.arara(), this.prateleira(), this.pes); this.grupo.add(piso, this.fundo);

    // Tablado em fatias, para dar para ver que gira.
    const t = new Molde(), n = 12, R = 0.74;
    t.tubo(MADEIRA2, R + 0.07, R + 0.09, 0.05, 0, -0.095, 0, 0, 0, 0, 24).tubo('#ffd45e', R + 0.02, R + 0.02, 0.05, 0, -0.045, 0, 0, 0, 0, 24);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, Math.sin(a) * R, 0, Math.cos(a) * R, Math.sin(b) * R, 0, Math.cos(b) * R], 3)); g.computeVertexNormals(); t.por(g, i % 2 ? '#fff0cf' : '#2f8f83', 0, -0.018); }
    this.tablado.add(solido(t.geometria())); this.tablado.position.y = 0.12; this.cadeira = solido(cadeira()); this.cadeira.visible = false; this.tablado.add(this.cadeira); this.grupo.add(this.tablado);
  }

  private bandeirinhas(): T.Mesh {
    const m = new Molde(true), cores = ['#d8412f', '#ffcf3f', '#2f8f83', '#36a9c9', '#fff4e0', '#ee7a2f'], cai = (x: number) => 2.36 - 0.2 * (1 - (((x + 10.5) % 3) / 1.5 - 1) ** 2);
    for (let i = -17; i <= 17; i++) { const x = i * 0.3, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.1, 0, 0, -0.1, -0.24, 0, 0, -0.15, 0, -0.1, 0, 0, 0, -0.15, 0, 0.1, 0, 0, 0, -0.15, 0, 0.1, -0.24, 0, 0.1, 0, 0], 3)); g.computeVertexNormals(); m.por(g, cores[(i + 17) % cores.length], x, cai(x), -1.45); m.caixa('#6d4a2c', 0.31, 0.012, 0.012, x + 0.15, (cai(x) + cai(x + 0.3)) / 2, -1.455, 0, 0, Math.atan2(cai(x + 0.3) - cai(x), 0.3)); }
    return solido(m.geometria());
  }
  /** Peças do catálogo penduradas. Cada uma é um lote de uma cópia só, com o material das roupas. */
  private expor(onde: T.Group, id: string, cores: string[], x: number, y: number, z: number, ry: number, k = 1): void {
    const v: Visual = original(), e = id.split('.')[0] as 'roupa' | 'chapeu'; v.pecas[e] = vestir(id, cores);
    for (const d of resolver(v)) {
      const g = new T.BufferGeometry(); for (const [n, a] of Object.entries(d.g.attributes)) g.setAttribute(n, a);
      const cor = (c: string) => { const o = new T.Color(c); return new T.InstancedBufferAttribute(new Float32Array([o.r, o.g, o.b]), 3); }; g.setAttribute('cor1', cor(d.cores[0])); g.setAttribute('cor2', cor(d.cores[1])); g.setAttribute('dono', new T.InstancedBufferAttribute(new Float32Array([0]), 1));
      const m = new T.InstancedMesh(g, TECIDO, 1), s = ESCALA * k, j = new T.Matrix4(), base = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s));
      if (d.junta === 'bracoE' || d.junta === 'bracoD') { const l = d.junta === 'bracoE' ? 1 : -1; j.compose(new T.Vector3(l * 0.215, 0.735, 0), new T.Quaternion().setFromEuler(new T.Euler(0, 0, l * 0.22)), new T.Vector3(1, 1, 1)); } else if (d.junta === 'quadril') j.makeTranslation(0, 0.335, 0);
      m.setMatrixAt(0, base.multiply(j)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; onde.add(m);
    }
  }
  private arara(): T.Group {
    const g = new T.Group(), m = new Molde(), Y = 1.32; g.position.set(-1.42, 0, -0.85); g.rotation.y = 0.32;
    m.tubo('#c9d2d6', 0.022, 0.022, 1.5, 0, Y, 0, 0, 0, Math.PI / 2, 10); for (const l of [-1, 1]) m.tubo('#c9d2d6', 0.024, 0.024, Y, l * 0.72, Y / 2, 0, 0, 0, 0, 10).caixa('#8b979c', 0.06, 0.05, 0.52, l * 0.72, 0.05, 0).tubo('#3a3338', 0.04, 0.04, 0.04, l * 0.72, 0.03, 0.24, 0, 0, Math.PI / 2, 10).tubo('#3a3338', 0.04, 0.04, 0.04, l * 0.72, 0.03, -0.24, 0, 0, Math.PI / 2, 10);
    const roupas: [string, string[]][] = [['roupa.florida', []], ['roupa.listrada', []], ['roupa.jaqueta', []], ['roupa.vestido', []], ['roupa.xadrez', []], ['roupa.varzea', []]];
    roupas.forEach(([id, c], i) => { const x = -0.55 + i * 0.22; m.caixa(MADEIRA, 0.02, 0.025, 0.36, x, Y - 0.115, 0).caixa('#c9d2d6', 0.012, 0.1, 0.012, x, Y - 0.05, 0); this.expor(g, id, c, x, Y - 0.115 - 0.8 * ESCALA, 0, Math.PI / 2 - 0.12 + (i % 3) * 0.09, 0.98); });
    g.add(solido(m.geometria())); return g;
  }
  private prateleira(): T.Group {
    const g = new T.Group(), m = new Molde(true); g.position.set(-1.12, 1.56, -1.42); m.caixa(MADEIRA, 1.1, 0.05, 0.36, 0, 0, 0); for (const l of [-1, 1]) m.caixa(MADEIRA2, 0.05, 0.2, 0.26, l * 0.4, -0.12, -0.04); g.add(solido(m.geometria()));
    [['chapeu.palha', -0.27], ['chapeu.quepe', 0.27]].forEach(([id, x]) => this.expor(g, id as string, [], x as number, 0.025 - 0.13 * ESCALA * 0.52, 0.02, 0.3, 0.52)); return g;
  }
  private moldura(): T.Group {
    const g = new T.Group(), m = new Molde(), { larga: w, alta: h, y } = ESPELHO; g.position.set(ESPELHO.x, y, ESPELHO.z); g.rotation.y = ESPELHO.gira;
    m.caixa('#e0a526', 0.07, h + 0.1, 0.07, -w / 2 - 0.03, 0, 0).caixa('#e0a526', 0.07, h + 0.1, 0.07, w / 2 + 0.03, 0, 0).caixa('#e0a526', w + 0.13, 0.07, 0.07, 0, h / 2 + 0.03, 0).caixa('#e0a526', w + 0.13, 0.07, 0.07, 0, -h / 2 - 0.03, 0).caixa('#c4871b', w * 0.6, 0.1, 0.06, 0, h / 2 + 0.1, 0).bola('#d8412f', 0.05, 0, h / 2 + 0.17, 0.0).caixa(MADEIRA2, w + 0.04, h, 0.03, 0, 0, -0.03);
    for (const l of [-1, 1]) m.caixa(MADEIRA2, 0.06, 0.12, 0.5, l * w * 0.4, -y + 0.04, -0.05); g.add(solido(m.geometria())); return g;
  }
}
/** A cadeira de plástico do bar, para a pose sentada. */
function cadeira(): T.BufferGeometry {
  const m = new Molde(), c = '#ffcf3f'; m.macia(c, 0.46, 0.04, 0.44, 0.015, 0, 0.42, 0); for (const x of [-0.2, 0.2]) { m.tubo(c, 0.02, 0.026, 0.42, x, 0.21, 0.19, 0, 0, 0, 8).tubo(c, 0.02, 0.026, 0.42, x, 0.21, -0.19, 0, 0, 0, 8).caixa(c, 0.035, 0.46, 0.03, x, 0.65, -0.22, -0.1); }
  for (const x of [-0.1, 0, 0.1]) m.caixa(c, 0.045, 0.36, 0.02, x, 0.63, -0.22, -0.1); m.macia(c, 0.46, 0.09, 0.035, 0.015, 0, 0.87, -0.245, -0.1); return m.geometria();
}
