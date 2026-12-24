import * as T from 'three';

/**
 * Quem é o dono de cada pixel, anotado na mesma passada que pinta a cor. Todo material ganha uma segunda saída: número do dono e profundidade.
 * O número vem da malha: base separa os grupos, porDono é quantas cópias seguidas são da mesma pessoa. Sem marca, é cenário e vale 0.
 */
export function marcarDono(o: T.Mesh, base: number, porDono = 1): void {
  const ja = o.geometry.getAttribute('dono'); if (ja && ja.getX(0) === base && ja.getY(0) === porDono) return; // as peças do corpo passam de uma rodada para a outra
  o.geometry.setAttribute('dono', new T.InstancedBufferAttribute(new Float32Array([base, porDono]), 2, false, 1e6));
}

/** Sem `flat` de propósito: no Direct3D o navegador emula essa palavra com uma etapa a mais por triângulo, que deixava a placa e o processador bem mais lentos. Os três cantos têm o mesmo número, então arredondar basta. */
const NO_VERTICE = `
#ifdef USE_INSTANCING
  vDono = dono.x > 0.0 ? dono.x + floor(float(gl_InstanceID) / max(dono.y, 1.0)) : 0.0;
#else
  vDono = dono.x;
#endif`;
/** O alfa 1 faz a mistura de um material transparente trocar o dono inteiro, em vez de somar com o de trás. */
const NO_PIXEL = 'saidaDono = vec4(floor(vDono + 0.5), gl_FragCoord.z, 0.0, 1.0);';

const prontos = new WeakSet<T.Material>();
/** Ensina o material a dizer o dono. Fora do pixel art a segunda saída é ignorada pela placa. */
export function ensinar(mat: T.Material): void {
  if (prontos.has(mat)) return;
  prontos.add(mat); const antes = mat.onBeforeCompile, chave = `${antes.toString()} dono`;
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r);
    s.vertexShader = `in vec2 dono;\nout highp float vDono;\n${s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${NO_VERTICE}`)}`;
    s.fragmentShader = `in highp float vDono;\nlayout(location = 1) out highp vec4 saidaDono;\n${s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${NO_PIXEL}`)}`;
  };
  mat.customProgramCacheKey = () => chave; mat.needsUpdate = true;
}
