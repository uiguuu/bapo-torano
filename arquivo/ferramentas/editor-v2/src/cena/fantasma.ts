import * as T from 'three';
import type { Item, Mapa } from '../modelo/tipos.ts';

const VIDRO = { bom: new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, roughness: 0.8, depthWrite: false }), ruim: new T.MeshStandardMaterial({ color: '#ff5a48', transparent: true, opacity: 0.55, roughness: 0.8, depthWrite: false }) };
/** A peça que está na mão, translúcida, no lugar onde vai entrar. Vermelha se bate em algo. */
export class Fantasma {
  readonly grupo = new T.Group();
  private chave = ''; private item: Item | null = null;
  /** montar devolve o desenho da peça já no lugar dela; aqui ele só fica translúcido. */
  mostrar(novo: { item: Item; serve: boolean } | null, mapa: Mapa, montar: (i: Item, m: Mapa) => T.Object3D, pousar: (o: T.Object3D, i: Item) => void): boolean {
    if (!novo) { if (!this.item) return false; this.limpar(); return true; }
    const { item, serve } = novo, chave = JSON.stringify({ ...item, x: 0, z: 0, serve }), solto = 'giro' in item && item.tipo !== 'cruzamento' && item.tipo !== 'ligacao';
    // Chão acompanha o terreno, então é refeito a cada passo; o resto só muda de lugar.
    if (chave !== this.chave || !solto) {
      this.limpar(); const o = montar(item, mapa);
      o.traverse((x) => { if (x instanceof T.Mesh) { const m = x.material as T.MeshStandardMaterial; x.material = serve ? (Array.isArray(m) || !m.map ? VIDRO.bom : Object.assign(m.clone(), { transparent: true, opacity: 0.62, depthWrite: false })) : VIDRO.ruim; if (Array.isArray(m)) x.visible = false; x.castShadow = x.receiveShadow = false; x.raycast = () => {}; } });
      this.grupo.add(o); this.chave = chave;
    }
    this.item = item; pousar(this.grupo.children[0], item); return true;
  }
  private limpar(): void { this.grupo.clear(); this.chave = ''; this.item = null; }
}
