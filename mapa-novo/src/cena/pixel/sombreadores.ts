/** Programas da placa usados só no estilo Pixel art. */

/** Diz de quem é cada pixel e a que distância está. Peças de uma mesma pessoa têm o mesmo número, então não há linha entre braço e tronco. */
export const QUEM = {
  vertice: `
    uniform float uBase, uPorDono;
    flat out float vQuem;
    void main() {
      vec4 p = vec4(position, 1.0); float n = 0.0;
      #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = floor(float(gl_InstanceID) / uPorDono);
      #endif
      vQuem = uBase > 0.0 ? uBase + n : 0.0;
      gl_Position = projectionMatrix * modelViewMatrix * p;
    }`,
  fragmento: `
    flat in float vQuem;
    void main() { gl_FragColor = vec4(mod(vQuem, 256.0) / 255.0, floor(vQuem / 256.0) / 255.0, vQuem > 0.0 ? 1.0 : 0.0, 1.0); }`,
};

export const TELA_CHEIA = `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Junta os tons parecidos, puxa a sombra para o frio e a luz para o quente e desenha o contorno com a cor de quem está na frente. */
export const TINTA = `
  uniform sampler2D tCor, tQuem, tFundo;
  uniform float uAlcance, uTons;
  float numero(ivec2 p) { vec4 q = texelFetch(tQuem, p, 0); return floor(q.r * 255.0 + 0.5) + 256.0 * floor(q.g * 255.0 + 0.5); }
  float fundura(ivec2 p) { return texelFetch(tQuem, p, 0).a < 0.5 ? 1e4 : texelFetch(tFundo, p, 0).r * uAlcance; }
  vec3 paraLab(vec3 c) {
    vec3 l = pow(max(mat3(0.4122214708, 0.2119034982, 0.0883024619, 0.5363325363, 0.6806995451, 0.2817188376, 0.0514459929, 0.1073969566, 0.6299787005) * c, 0.0), vec3(1.0 / 3.0));
    return mat3(0.2104542553, 1.9779984951, 0.0259040371, 0.7936177850, -2.4285922050, 0.7827717662, -0.0040720468, 0.4505937099, -0.8086757660) * l;
  }
  vec3 deLab(vec3 c) {
    vec3 l = mat3(1.0, 1.0, 1.0, 0.3963377774, -0.1055613458, -0.0894841775, 0.2158037573, -0.0638541728, -1.2914855480) * c; l = l * l * l;
    return mat3(4.0767416621, -1.2684380046, -0.0041960863, -3.3077115913, 2.6097574011, -0.7034186147, 0.2309699292, -0.3413193965, 1.7076147010) * l;
  }
  vec3 agrupar(vec3 c) {
    vec3 k = paraLab(c); float l = floor(k.x * uTons + 0.5) / uTons, croma = length(k.yz), m = floor(croma * 28.0 + 0.5) / 28.0;
    float ang = floor(atan(k.z, k.y + 1e-6) * 5.0929582 + 0.5) / 5.0929582; // 32 matizes
    vec2 ab = vec2(cos(ang), sin(ang)) * m * 1.08 + mix(vec2(0.010, -0.028), vec2(0.0, 0.006), smoothstep(0.35, 0.85, l)) * (1.0 - smoothstep(0.08, 0.2, croma)); // cor viva não muda de matiz
    return clamp(deLab(vec3(l, ab)), 0.0, 1.0);
  }
  vec3 traco(vec3 c) { vec3 k = paraLab(c); return clamp(deLab(vec3(k.x * 0.46, k.yz * 0.8 + vec2(0.012, -0.02))), 0.0, 1.0); }
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy), fim = textureSize(tCor, 0) - 1; vec4 cor = texelFetch(tCor, p, 0);
    float eu = numero(p), aqui = fundura(p), perto = aqui; ivec2 dono = p; bool degrau = false;
    for (int i = 0; i < 4; i++) {
      ivec2 q = clamp(p + ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0), ivec2(0), fim); float d = fundura(q), n = numero(q);
      if (n > 0.0 && n != eu && d < perto - 0.03) { perto = d; dono = q; }
      if (n == 0.0 && eu == 0.0 && d < aqui - 0.55) degrau = true;
    }
    vec3 c = cor.a > 0.0 ? cor.rgb / cor.a : vec3(0.0); float a = cor.a;
    if (dono != p) { c = traco(texelFetch(tCor, dono, 0).rgb); a = 1.0; }
    else { c = agrupar(c); if (degrau) c *= 0.62; }
    gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), step(0.5, a)); // da luz para a cor da tela
  }`;

/** Amplia por um número inteiro de pixels da tela. O deslocamento acompanha a câmera sem fazer o cenário tremer. O fundo é preso à tela, em faixas com pontilhado. */
export const AMPLIAR = `
  uniform sampler2D tDesenho; uniform vec2 uMeio, uDesloca; uniform float uEscala;
  float bayer2(vec2 p) { p = floor(p); return fract(p.x * 0.5 + p.y * p.y * 0.75); }
  float bayer4(vec2 p) { return bayer2(p * 0.5) * 0.25 + bayer2(p); }
  vec3 fundo() {
    vec2 q = floor(gl_FragCoord.xy / uEscala), d = (q * uEscala / (uMeio * 2.0) - vec2(0.5, 0.58)) / vec2(0.71, 0.82);
    float f = clamp(floor(length(d) * 7.0 + bayer4(q)) / 7.0, 0.0, 1.0);
    return f < 0.52 ? mix(vec3(0.169, 0.510, 0.533), vec3(0.090, 0.349, 0.373), f / 0.52) : mix(vec3(0.090, 0.349, 0.373), vec3(0.051, 0.227, 0.263), (f - 0.52) / 0.48);
  }
  void main() {
    ivec2 t = textureSize(tDesenho, 0); vec2 p = (floor(gl_FragCoord.xy) - uMeio + uDesloca + 0.5) / uEscala + vec2(t) * 0.5;
    vec4 c = texelFetch(tDesenho, clamp(ivec2(floor(p)), ivec2(0), t - 1), 0); gl_FragColor = vec4(c.a > 0.5 ? c.rgb : fundo(), 1.0);
  }`;
