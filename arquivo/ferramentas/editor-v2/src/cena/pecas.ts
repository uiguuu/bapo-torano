import * as T from 'three';
import { alturasDe, andarDe, andaresDe, aparece, lanceDe, vaosDaLaje } from '../modelo/alturas.ts';
import { acharModulo, giroDe, girar, girarRet, inverso, LADOS, mover, NORMAL, pegada } from '../modelo/geometria.ts';
import { alturaDoTerreno } from '../modelo/relevo.ts';
import type { Edificio, Item, Lado, Ligacao, Mapa, Modulo, Ret } from '../modelo/tipos.ts';
import { ehDoChao } from './chao.ts';
import { ehVidro, geometriaDoModulo, soleira, VIDRO, type Modo } from './construcoes.ts';
import { desenharEdificio, estaFechado, temTerraco } from './edificio.ts';
import { desenharLigacao } from './ligacoes.ts';
import { malha } from './molde.ts';
import { geometriaDoMovel } from './moveis.ts';

export interface Posto { item: Item; chave: string; modulo?: Modulo; grupo: T.Group }

/** Solta da placa de vídeo o que foi feito só para um objeto. Formas divididas do catálogo ficam. */
export function soltar(o: T.Object3D, tudo = false): void {
  o.traverse((x) => { if (!(x instanceof T.Mesh || x instanceof T.LineSegments) || x.userData.dividido || !(tudo || x.userData.proprio)) return; x.geometry.dispose(); if (x.userData.proprio) for (const m of [x.material].flat() as T.MeshStandardMaterial[]) if (m.map) { m.map.dispose(); m.dispose(); } });
}
const FORMA: readonly (keyof Edificio)[] = ['largura', 'profundidade', 'altura', 'nome', 'cor', 'corPiso', 'telhado', 'portas', 'andares', 'janelas', 'quebras'];
/** Mudou só de lugar? Então o desenho serve e basta levar para lá. */
const mesmaForma = (a: Item, b: Item): boolean => a.tipo === b.tipo && (a.tipo !== 'edificio' || b.tipo !== 'edificio' || FORMA.every((c) => a[c] === b[c]));

/** O que fica em cima do chão: casas, módulos, escadas e móveis. Refaz só o que mudou de forma. */
export class Pecas {
  readonly grupo = new T.Group();
  modo: Modo = 'abertas'; giro = 0;
  /** Piso que se está olhando, e se ele aparece sozinho. */
  andar = 0; so = false;
  private postos = new Map<string, Posto>(); private modulos = new WeakMap<Modulo, Map<string, T.BufferGeometry>>();

  /** Lados de um edifício que estão virados para a câmera. */
  private baixas(e: Edificio): Lado[] { const s = Math.sin(this.giro), c = Math.cos(this.giro); return LADOS.filter((l) => { const [x, z] = girar(...NORMAL[l], e.giro); return x * s + z * c > 0.08; }); }
  /** Vãos nas lajes, nas medidas do edifício. */
  private vaos(e: Edificio, mapa: Mapa, andar: number): Ret[] { return vaosDaLaje(mapa, pegada(e, mapa), andar).map((r) => girarRet(mover(r, -e.x, -e.z), inverso(e.giro))); }
  private chave(i: Item, mapa: Mapa): string {
    if (i.tipo === 'movel') return i.movel; if (i.tipo === 'modulo') return this.modo;
    if (i.tipo === 'ligacao') { const k = lanceDe(i, mapa); return JSON.stringify([i.forma, i.largura, i.profundidade, i.patamar, k.sobe, this.enterra(i, mapa), this.teto(i, mapa)]); }
    if (i.tipo !== 'edificio') return ''; const fechado = estaFechado(i, this), n = andaresDe(i) + (temTerraco(i) ? 1 : 0);
    return `${fechado ? 'inteiro' : `${this.modo}:${this.andar}:${this.so}`}:${!fechado && this.modo === 'abertas' ? this.baixas(i).join() : ''}:${n > 1 ? JSON.stringify(Array.from({ length: n - 1 }, (_, k) => this.vaos(i, mapa, k + 1))) : ''}`;
  }
  /** Quanto o corpo da escada desce para encostar no terreno. Dentro de casa, nada. */
  private enterra(l: Ligacao, mapa: Mapa): number { const a = alturasDe(mapa); if (l.andar || a.plataformaEm(l.x, l.z)) return 0; const r = pegada(l, mapa), k = lanceDe(l, mapa), t = mapa.terreno; return Math.round(Math.max(0.3, Math.min(k.y0, k.y1) - Math.min(...[[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]].map(([x, z]) => alturaDoTerreno(t, x, z))) + 0.3) * 100) / 100; }
  /** Até onde o elevador aparece quando os pisos de cima do prédio estão escondidos. */
  private teto(l: Ligacao, mapa: Mapa): number { if (l.forma !== 'elevador') return 99; const p = alturasDe(mapa).plataformaEm(l.x, l.z); return !p || p.item.tipo !== 'edificio' || (this.modo === 'fechadas' && !this.so) || this.andar >= p.pisos ? 99 : (this.andar - andarDe(l)) * p.pe + (this.modo === 'cortadas' ? 1.3 : 2.4); }

  desenhar(i: Item, mapa: Mapa): T.Group {
    if (i.tipo === 'edificio') return desenharEdificio(i, { modo: this.modo, baixas: new Set(this.modo === 'abertas' ? this.baixas(i) : []), andar: this.andar, so: this.so, vaos: (k) => this.vaos(i, mapa, k) });
    if (i.tipo === 'ligacao') { const g = desenharLigacao(i, lanceDe(i, mapa), this.enterra(i, mapa), this.teto(i, mapa)); return g; }
    const g = new T.Group(), m = i.tipo === 'modulo' ? acharModulo(mapa, i.modulo) : undefined;
    if (i.tipo === 'movel') g.add(malha(geometriaDoMovel(i.movel)));
    if (m) { g.add(malha(this.formaDoModulo(m, false)), soleira(m)); if (m.pecas.some(ehVidro)) { const v = malha(this.formaDoModulo(m, true), VIDRO, false); v.renderOrder = 2; g.add(v); } }
    return g;
  }
  construir(mapa: Mapa, pousar: (o: T.Object3D, i: Item) => void): void {
    const vivos = new Set<string>();
    for (const i of mapa.itens) {
      if (ehDoChao(i)) continue;
      vivos.add(i.id); const modulo = i.tipo === 'modulo' ? acharModulo(mapa, i.modulo) : undefined, chave = this.chave(i, mapa);
      let p = this.postos.get(i.id);
      if (!(p && p.chave === chave && p.modulo === modulo && (p.item === i || mesmaForma(p.item, i)))) {
        if (p) this.tirar(i.id, p);
        const grupo = this.desenhar(i, mapa); grupo.userData.item = i.id; this.grupo.add(grupo); p = { item: i, chave, modulo, grupo }; this.postos.set(i.id, p);
      }
      p!.item = i; p!.grupo.visible = (this.modo === 'fechadas' && !this.so) || aparece(i, mapa, this.andar, this.so); pousar(p!.grupo, i);
    }
    for (const [id, p] of this.postos) if (!vivos.has(id)) this.tirar(id, p);
  }
  private tirar(id: string, p: Posto): void { this.grupo.remove(p.grupo); soltar(p.grupo, p.item.tipo === 'edificio' || p.item.tipo === 'ligacao'); this.postos.delete(id); }
  /** Refaz as placas escritas antes de a fonte abrir. */
  esquecerEdificios(): void { for (const [id, p] of this.postos) if (p.item.tipo === 'edificio') this.tirar(id, p); }
  private formaDoModulo(m: Modulo, vidro: boolean): T.BufferGeometry {
    const chave = `${this.modo}${vidro ? ':vidro' : ''}`; let porModo = this.modulos.get(m); if (!porModo) this.modulos.set(m, (porModo = new Map()));
    let g = porModo.get(chave); if (!g) porModo.set(chave, (g = geometriaDoModulo(m, this.modo, vidro))); return g;
  }
}
/** Giro da peça, somado à ladeira quando ela tomba junto com o chão. */
export function virar(o: T.Object3D, i: Item, normal: T.Vector3 | null): void { o.quaternion.setFromAxisAngle(CIMA, (giroDe(i) * Math.PI) / 2); if (normal) o.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(CIMA, normal)); }
const CIMA = new T.Vector3(0, 1, 0);
