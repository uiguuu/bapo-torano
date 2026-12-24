import * as T from 'three';

/**
 * Um material só para todas as peças. A cor do vértice guarda o tom da faceta; a zona diz se ela recebe a cor 1, a cor 2 ou nenhuma.
 * cor1, cor2 e dono são atributos por cópia, então moradores com cores diferentes saem na mesma chamada de desenho.
 * A luz é a mesma do corpo low poly, com a claridade própria de 0,17.
 */
export const TECIDO = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); // saia e chapéu são abertos por baixo
TECIDO.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float zona; attribute vec3 cor1; attribute vec3 cor2;')
    .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= zona > 1.5 ? cor2 : zona > 0.5 ? cor1 : vec3(1.0);');
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.17;\n#include <opaque_fragment>');
};
