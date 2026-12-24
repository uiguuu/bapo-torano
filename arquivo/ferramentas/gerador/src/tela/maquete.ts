import * as T from 'three';
import type { Resultado } from '../editor-v1/analise/trajeto.ts';
import { JOGO } from '../editor-v1/cena/camera.ts';
import type { Modo } from '../editor-v1/cena/construcoes.ts';
import { Molde } from '../editor-v1/cena/molde.ts';
import { Palco } from '../editor-v1/cena/palco.ts';
import { fatorDaRoda, ouvirPonteiro, type Toque } from '../editor-v1/planta/ponteiro.ts';
import type { Bairro } from '../nucleo/gerar.ts';
import { CORES_DE_CAMINHO } from './planta.ts';

/** A maquete do editor, com a multidão estimada por cima. Só nasce quando alguém abre a aba 3D. */
export class Maquete {
  readonly palco: Palco;
  private gente: T.InstancedMesh | null = null;
  private boneco = new Molde().por(new T.IcosahedronGeometry(1, 1), '#ee52a2', 0, 1.02, 0, 0, 0, 0, 0.4, 0.36, 0.34).tubo('#ee52a2', 0.17, 0.21, 0.5, 0, 0.5, 0, 0, 0, 0, 7).tubo('#ee52a2', 0.08, 0.09, 0.28, 0.1, 0.14, 0, 0, 0, 0, 6).tubo('#ee52a2', 0.08, 0.09, 0.28, -0.1, 0.14, 0, 0, 0, 0, 6).tubo('#ee52a2', 0.055, 0.09, 0.38, 0.27, 0.52, 0, 0, 0, 0.35, 6).tubo('#ee52a2', 0.055, 0.09, 0.38, -0.27, 0.52, 0, 0, 0, -0.35, 6).caixa('#14151b', 0.09, 0.2, 0.04, 0.15, 1.04, 0.31).caixa('#14151b', 0.09, 0.2, 0.04, -0.15, 1.04, 0.31).geometria();
  constructor(tela: HTMLCanvasElement) {
    const p = (this.palco = new Palco(tela)), cam = p.camera; let ultimo: Toque | null = null, gira = false;
    ouvirPonteiro(tela, {
      baixa: (t) => { ultimo = t; gira = t.ev.button === 2 || t.ev.shiftKey; tela.classList.add('arrastando'); },
      move: (t) => { if (!ultimo) return; const dx = t.x - ultimo.x, dy = t.y - ultimo.y; ultimo = t; if (gira) { cam.rodar(dx, dy); p.virou(); } else { cam.arrastar(dx, dy); p.pedir(); } },
      solta: () => { ultimo = null; tela.classList.remove('arrastando'); },
      dois: (dx, dy, f, x, y) => { cam.arrastar(dx, dy); cam.aproximar(f, x - tela.clientWidth / 2, y - tela.clientHeight / 2); p.pedir(); },
      roda: (ev, x, y) => { cam.aproximar(fatorDaRoda(ev), x - tela.clientWidth / 2, y - tela.clientHeight / 2); p.pedir(); },
    });
  }
  mostrar(b: Bairro, rotas: readonly Resultado[], pessoas: boolean, caminhos: boolean, enquadra: boolean): void {
    this.palco.montar(b.mapa); this.palco.mostrarRotas(caminhos ? rotas : [], CORES_DE_CAMINHO); if (enquadra) this.palco.enquadrar();
    // A cena é interna do Palco do editor, que fica sem mudança nenhuma aqui.
    const cena = (this.palco as unknown as { cena: T.Scene }).cena;
    if (this.gente) { cena.remove(this.gente); this.gente.dispose(); this.gente = null; }
    if (pessoas && b.populacao.pessoas.length) {
      const g = new T.InstancedMesh(this.boneco, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), b.populacao.pessoas.length), m = new T.Matrix4();
      b.populacao.pessoas.forEach((p, i) => { m.makeRotationY((i * 2.399) % 6.283).setPosition(p.x, 0.02, p.z); g.setMatrixAt(i, m); }); g.castShadow = true; cena.add(g); this.gente = g;
    }
    this.palco.pedir();
  }
  modo(m: Modo): void { this.palco.mudarModo(m); }
  girar(r: number): void { this.palco.camera.giro += r; this.palco.camera.aplicar(); this.palco.virou(); }
  aproximar(f: number): void { this.palco.camera.aproximar(f); this.palco.pedir(); }
  tudo(): void { this.palco.camera.giro = JOGO.giro; this.palco.camera.inclina = JOGO.inclina; this.palco.enquadrar(); }
  irAte(b: Bairro, lote: number): void { const r = b.lotes[lote]?.r; if (r) { this.palco.camera.irPara((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, 26); this.palco.pedir(); } }
}
