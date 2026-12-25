import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import { Lote } from '../lote.ts';
import { Molde } from '../malha.ts';
import type { Apoio } from '../apoio.ts';
import { DESENHOS } from '../objetos.ts';

const MAX_POCAS = 400, MAX_SOMBRAS = 60, MAX_ESTOUROS = 40;

/** Onde cada um está desenhado: o anel de quem foi escolhido fica embaixo do boneco que se vê. */
export interface Lugares { lugar: (id: number) => { x: number; z: number } }

/** Marcas do que aconteceu: poças, sombra do que está no ar, estouro do impacto, onda do tombo e o anel de quem foi selecionado. */
export class Marcas {
  readonly grupo = new T.Group();
  private pocas = new Lote(
    new T.CircleGeometry(1, 22).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#f0b64a', transparent: true, opacity: 0.62, roughness: 0.12, depthWrite: false }),
    MAX_POCAS, { recebe: true }
  );
  private agua = new Lote(
    new T.CircleGeometry(1, 22).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#6fb6d6', transparent: true, opacity: 0.5, roughness: 0.08, depthWrite: false }),
    60, { recebe: true }
  );
  private sombras = new Lote(
    new T.CircleGeometry(0.3, 18).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#2a1712', transparent: true, opacity: 0.3, depthWrite: false }),
    MAX_SOMBRAS, { ordem: 1 }
  );
  private estouros = new Lote(geoEstouro(), new T.MeshBasicMaterial({ vertexColors: true }), MAX_ESTOUROS);
  private ondas = new Lote(
    new T.RingGeometry(0.82, 1, 30).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.55, depthWrite: false }),
    MAX_ESTOUROS, { ordem: 1 }
  );
  private selecao = new T.Mesh(
    new T.RingGeometry(0.42, 0.52, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffd45e', depthWrite: false, transparent: true })
  );
  private vivos: { x: number; y: number; z: number; t: number; dur: number; forca: number; chao: boolean }[] = [];
  private o = new T.Object3D();
  selecionado = -1;

  private apoio: Apoio;
  constructor(apoio: Apoio) {
    this.apoio = apoio; this.selecao.renderOrder = 2;
    this.grupo.add(this.pocas.malha, this.agua.malha, this.sombras.malha, this.estouros.malha, this.ondas.malha, this.selecao);
  }
  limpar(): void { this.vivos = []; }

  estourar(x: number, y: number, z: number, forca: number, dur = 0.17): void { this.vivos.push({ x, y, z, t: 0, dur, forca, chao: false }); }
  onda(x: number, z: number, forca: number, dur = 0.38): void { this.vivos.push({ x, y: 0, z, t: 0, dur, forca, chao: true }); }

  atualizar(m: Mundo, dt: number, gente: Lugares): void {
    const { o } = this;
    for (const l of [this.pocas, this.agua, this.sombras, this.estouros, this.ondas]) l.limpar();
    m.pocas.forEach((q, i) => {
      const idade = m.t - q.t, e = Math.min(1, 0.4 + idade * 3) * Math.min(1, (45 - idade) / 6);
      this.apoio.deitar(o, q.x, q.z, 0.012 + (i % 5) * 0.0015, q.x * 5); o.scale.set(q.r * e * 1.15, 1, q.r * e * 0.85); o.updateMatrix();
      (q.agua ? this.agua : this.pocas).por(o.matrix);
    });
    o.rotation.set(0, 0, 0);
    const sombra = (x: number, z: number, e: number) => {
      this.apoio.deitar(o, x, z, 0.03); o.scale.setScalar(e); o.updateMatrix(); this.sombras.por(o.matrix);
    };
    for (const b of m.objetos) if (b.estado === 'voando') sombra(b.x, b.z, DESENHOS[b.tipo].sombra);
    for (const p of m.pessoas) if (p.estado === 'voando' && p.y - m.chao(p.x, p.z) > 0.1) sombra(p.x, p.z, 1.7);

    this.vivos = this.vivos.filter((v) => (v.t += dt) < v.dur);
    for (const v of this.vivos) {
      o.position.set(v.x, v.y, v.z);
      if (v.chao) {
        const u = v.t / v.dur; this.apoio.deitar(o, v.x, v.z, 0.03); o.scale.setScalar((0.35 + u * 0.75) * v.forca * (u > 0.75 ? (1 - u) * 4 : 1));
      }
      else { const u = v.t / v.dur; o.scale.setScalar(Math.sin(Math.min(1, u + 0.25) * Math.PI) * v.forca); o.rotation.set(0, v.x * 7, v.z * 5); }
      o.updateMatrix(); (v.chao ? this.ondas : this.estouros).por(o.matrix); o.rotation.set(0, 0, 0);
    }
    for (const l of [this.pocas, this.agua, this.sombras, this.estouros, this.ondas]) l.fechar();

    const s = this.selecionado >= 0 && m.pessoas[this.selecionado] ? gente.lugar(this.selecionado) : null;
    this.selecao.visible = !!s;
    if (s) this.apoio.deitar(this.selecao, s.x, s.z, 0.04);
  }
}

/** Estrela de pontas em 3D que aparece por um instante no lugar da pancada. */
function geoEstouro(): T.BufferGeometry {
  const m = new Molde(), d = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), n = 12;
  m.bola('#fffbe8', 0.16, 0, 0, 0);
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.4, r = Math.sqrt(1 - y * y);
    d.set(Math.cos(a) * r, y, Math.sin(a) * r); e.setFromQuaternion(q.setFromUnitVectors(new T.Vector3(0, 1, 0), d));
    const c = 0.34 + (i % 3) * 0.09;
    m.por(new T.ConeGeometry(0.085, c, 5), i % 2 ? '#ffd23f' : '#fff3c4', d.x * (0.1 + c / 2), d.y * (0.1 + c / 2), d.z * (0.1 + c / 2), e.x, e.y, e.z);
  }
  return m.geometria();
}
