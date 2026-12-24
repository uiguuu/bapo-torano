import * as T from 'three';
import { pegada, retDoTerreno } from '../modelo/geometria.ts';
import { meiosFios, riscosDaRua } from '../modelo/pintura.ts';
import type { Mapa, Ret } from '../modelo/tipos.ts';
import { malha, MATERIAL, Molde } from './molde.ts';
import { pisoDaCalcada, pisoDaRua, pisoDoTerreno, type Piso } from './texturas.ts';

/** Tudo que é chão: a base de madeira da maquete, terreno, ruas, calçadas, meio-fio e riscos. Asfalto fica um dedo abaixo da calçada, como no jogo. */
export const ALTURA_RUA = -0.05, ALTURA_TERRENO = -0.06;

const TEXTURAS = new WeakMap<HTMLCanvasElement, T.MeshStandardMaterial>();
function material(p: Piso): T.MeshStandardMaterial {
  let m = TEXTURAS.get(p.imagem);
  if (!m) { const t = new T.CanvasTexture(p.imagem); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; m = new T.MeshStandardMaterial({ map: t, roughness: 0.9 }); TEXTURAS.set(p.imagem, m); }
  return m;
}
/** Placa cujo desenho segue o mapa, não a peça: duas ruas que se cruzam emendam. */
function placa(r: Ret, y: number, p: Piso): T.Mesh {
  const g = new T.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0).rotateX(-Math.PI / 2), uv = g.getAttribute('uv'), pos = g.getAttribute('position'), cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + cx) / p.metros[0], -(pos.getZ(i) + cz) / p.metros[1]);
  const m = new T.Mesh(g, material(p)); m.position.set(cx, y, cz); m.receiveShadow = true; return m;
}

export function desenharChao(mapa: Mapa): T.Group {
  const g = new T.Group(), t = retDoTerreno(mapa), w = t.x1 - t.x0, d = t.z1 - t.z0, m = new Molde();
  m.macia('#5a3a2a', w + 0.9, 0.7, d + 0.9, 0.12, 0, -0.62, 0).caixa('#7a5138', w + 0.4, 0.24, d + 0.4, 0, -0.19, 0);
  g.add(placa(t, ALTURA_TERRENO, pisoDoTerreno(mapa.terreno.piso)));
  let n = 0;
  const cor = (r: Ret, c: string, alto: number, y: number) => m.caixa(c, r.x1 - r.x0, alto, r.z1 - r.z0, (r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2);
  for (const i of mapa.itens) if (i.tipo === 'rua') { const p = placa(pegada(i, mapa), ALTURA_RUA + (n++ % 50) * 1e-4, pisoDaRua(i.piso)); p.userData.item = i.id; g.add(p); }
  for (const i of mapa.itens) if (i.tipo === 'calcada') { const r = pegada(i, mapa), y = (n++ % 50) * 1e-4, p = placa(r, y, pisoDaCalcada(i.piso)); p.userData.item = i.id; g.add(p); cor(r, '#b9ae9c', 0.055, y - 0.0285); }
  for (const r of meiosFios(mapa)) cor(r, '#d8d1c3', 0.06, -0.024);
  for (const r of riscosDaRua(mapa)) cor(r, '#f5cf5b', 0.01, ALTURA_RUA + 0.009);
  g.add(malha(m.geometria(), MATERIAL)); return g;
}
