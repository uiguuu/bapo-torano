import * as T from 'three';
import type { Planta } from '../sim/planta.ts';
import { type Cenario, pisoSalao } from './cenario.ts';
import { Molde, malha } from './malha.ts';

const CORES: Record<string, string> = { balcao: '#8c4f2b', geladeira: '#d8432f', sinuca: '#1f9d58', jukebox: '#7c2f8f', vaso: '#2f8f4e' };

/** Cenário simples do teste de carga: um piso contínuo e blocos no lugar dos móveis fixos. */
export function criarPatio(planta: Planta): Cenario {
  const grupo = new T.Group(), l = planta.limite, w = l.x1 - l.x0 + 0.6, d = l.z1 - l.z0 + 0.6, cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2;
  const blocos = new Molde().caixa('#5a3a2a', w + 0.6, 0.5, d + 0.6, cx, -0.27, cz);
  for (const r of planta.fixos) blocos.macia(CORES[r.nome] ?? '#8c4f2b', r.x1 - r.x0, r.h, r.z1 - r.z0, 0.05, (r.x0 + r.x1) / 2, r.h / 2, (r.z0 + r.z1) / 2);
  const piso = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: pisoSalao(w, d), roughness: 0.85 }));
  piso.rotation.x = -Math.PI / 2; piso.position.set(cx, 0, cz); piso.receiveShadow = true;
  grupo.add(malha(blocos.geometria()), piso);
  return { grupo, atualizar: () => {} };
}
