import * as T from 'three';
import type { Mundo } from '../sim/mundo.ts';
import { BOTECO, type Planta, PORTA_Z, TV } from '../sim/planta.ts';
import { MAT, Molde, malha, tela } from './malha.ts';

const X0 = -8, X1 = 8, Z0 = -5, ALT = 2.75;
const COR = { base: '#5a3a2a', azulejo: '#1f8f8a', faixa: '#e9b44c', parede: '#f6d9a0', madeira: '#8c4f2b', madeiraClara: '#c98248', granito: '#efe6d6' };

/** Tira um grupo da cena e devolve a memória dele, menos a dos materiais que o próximo ainda vai usar. */
export type Soltar = (g: T.Group, menos: ReadonlySet<T.Material>) => void;
/** Parte da cena que não se mexe, com o pouco que muda conforme a rodada. */
export interface Cenario {
  grupo: T.Group; atualizar: (m: Mundo, selecionado?: number, k?: number) => void;
  /** Passa para outra planta do mesmo mapa refazendo só o que mudou. Quem não tem isto é refeito inteiro. */
  trocar?: (planta: Planta, soltar: Soltar) => void;
}
/** Um cenário grande montado em pedaços. Na abertura há uma folga entre um e outro, para a tela inicial continuar respondendo. */
export type Montagem = Generator<undefined, Cenario>;
export function deUmaVez(partes: Montagem): Cenario { let p = partes.next(); while (!p.done) p = partes.next(); return p.value; }

export function pisoSalao(largura: number, fundo: number): T.CanvasTexture {
  // Ladrilho hidráulico em dois tons, com variação pequena para não chapar.
  const t = tela(512, 512, (c) => {
    const n = 4, l = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = (i + j) % 2 === 0;
      c.fillStyle = a ? '#f0dcb6' : '#e3ab84';
      c.fillRect(i * l, j * l, l, l);
      c.fillStyle = a ? 'rgba(204,130,90,.22)' : 'rgba(250,226,180,.28)';
      c.save(); c.translate((i + 0.5) * l, (j + 0.5) * l); c.rotate(Math.PI / 4); c.fillRect(-l * 0.14, -l * 0.14, l * 0.28, l * 0.28); c.restore();
      c.strokeStyle = 'rgba(110,60,40,.28)'; c.lineWidth = 3; c.strokeRect(i * l, j * l, l, l);
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(largura / 2.4, fundo / 2.4);
  return t;
}

function calcada(): T.CanvasTexture {
  // Pedra portuguesa: ondas claras e escuras.
  const t = tela(512, 256, (c) => {
    c.fillStyle = '#ece7db'; c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#85828a';
    for (const y of [40, 168]) {
      c.beginPath();
      for (let x = 0; x <= 512; x += 8) c.lineTo(x, y + Math.sin((x / 512) * Math.PI * 4) * 26);
      for (let x = 512; x >= 0; x -= 8) c.lineTo(x, y + 48 + Math.sin((x / 512) * Math.PI * 4) * 26);
      c.fill();
    }
    c.strokeStyle = 'rgba(120,115,105,.25)'; c.lineWidth = 1;
    for (let i = 0; i < 512; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke(); }
    for (let i = 0; i < 256; i += 16) { c.beginPath(); c.moveTo(0, i); c.lineTo(512, i); c.stroke(); }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 1.6);
  return t;
}

function placa(w: number, h: number, tex: T.Texture): T.Mesh {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  m.receiveShadow = true;
  return m;
}

export function criarBoteco(): Cenario {
  const grupo = new T.Group(), b = new Molde(), dentro = criarInterior(X0);

  // Base de maquete, em camadas.
  b.macia(COR.base, 17.2, 0.55, 14.1, 0.12, 0, -0.42, 1.75);
  b.caixa('#7a5138', 16.9, 0.06, 13.8, 0, -0.12, 1.75);
  b.caixa('#46454d', 16.6, 0.1, 1.55, 0, -0.1, 7.75); // rua
  for (let i = 0; i < 6; i++) b.caixa('#f5cf5b', 1.2, 0.02, 0.1, -6.6 + i * 2.65, -0.045, 8.1);
  b.caixa('#c9c2b4', 16.6, 0.13, 0.16, 0, -0.03, 6.98); // meio-fio

  // Paredes do fundo e da esquerda. A frente e a direita ficam abertas.
  b.caixa(COR.parede, 16.3, ALT, 0.18, 0, ALT / 2, Z0 - 0.09);
  b.caixa(COR.parede, 0.18, ALT, 9.3, X0 - 0.09, ALT / 2, -0.44);
  b.caixa(COR.madeira, 16.5, 0.12, 0.3, 0, ALT + 0.04, Z0 - 0.09);
  b.caixa(COR.madeira, 0.3, 0.12, 9.4, X0 - 0.09, ALT + 0.04, -0.44);
  b.caixa('#e2cfa2', 0.16, 0.14, 9.2, X1 + 0.08, 0.04, -0.4);
  for (let x = X0 + 0.25; x < X1; x += 0.5) for (let k = 0; k < 2; k++) b.caixa((Math.round(x * 2) + k) % 2 ? '#fbf3e0' : COR.azulejo, 0.48, 0.48, 0.03, x, 0.26 + k * 0.5, Z0 + 0.015);
  for (let z = Z0 + 0.25; z < PORTA_Z; z += 0.5) for (let k = 0; k < 2; k++) b.caixa((Math.round(z * 2) + k) % 2 ? '#fbf3e0' : COR.azulejo, 0.03, 0.48, 0.48, X0 + 0.015, 0.26 + k * 0.5, z);
  b.caixa(COR.faixa, 16, 0.07, 0.05, 0, 1.05, Z0 + 0.03);
  b.caixa(COR.faixa, 0.05, 0.07, 9.2, X0 + 0.03, 1.05, -0.4);
  grupo.add(malha(b.geometria()), dentro.grupo);

  // Pisos com textura.
  const salao = placa(16, 9.2, pisoSalao(16, 9.2)); salao.rotation.x = -Math.PI / 2; salao.position.set(0, 0, (Z0 + PORTA_Z) / 2);
  const rua = placa(16.6, 2.75, calcada()); rua.rotation.x = -Math.PI / 2; rua.position.set(0, -0.004, PORTA_Z + 1.36);
  grupo.add(salao, rua);
  return { grupo, atualizar: dentro.atualizar };
}

/** Tudo que há dentro do boteco, sem chão nem parede. parede é o x da face de dentro da parede da esquerda; sem ela, não há onde pendurar o cardápio nem calçada para o vaso. */
export function criarInterior(parede: number | null): Cenario {
  const grupo = new T.Group(), b = new Molde();
  // Balcão com estufa de salgado, chopeira e banquetas baixas de apoio.
  b.macia(COR.madeira, 7.4, 0.98, 0.62, 0.04, -3.9, 0.49, -3.4);
  for (let i = 0; i < 9; i++) b.caixa(COR.madeiraClara, 0.66, 0.66, 0.03, -7.15 + i * 0.81, 0.5, -3.08);
  b.macia(COR.granito, 7.56, 0.09, 0.8, 0.03, -3.9, 1.02, -3.4);
  b.caixa('#c0392b', 1.1, 0.06, 0.42, -5.9, 1.1, -3.52);
  b.caixa('#c0392b', 1.1, 0.06, 0.42, -5.9, 1.52, -3.52);
  for (let i = 0; i < 8; i++) b.bola(i % 3 ? '#c9853a' : '#e0a34a', 0.075, -6.3 + i * 0.115, 1.19, -3.44 - (i % 2) * 0.13, 1, 1.25, 1);
  b.tubo('#d8dde2', 0.05, 0.07, 0.5, -3.6, 1.3, -3.55).macia('#f2b632', 0.34, 0.22, 0.2, 0.04, -3.6, 1.58, -3.55).tubo('#2b2b2b', 0.02, 0.03, 0.18, -3.7, 1.42, -3.42).tubo('#2b2b2b', 0.02, 0.03, 0.18, -3.5, 1.42, -3.42);
  b.macia('#e8e2d5', 0.34, 0.24, 0.3, 0.03, -1.0, 1.18, -3.5).caixa('#3b4252', 0.26, 0.1, 0.02, -1.0, 1.28, -3.36, -0.4);

  // Prateleiras com garrafas.
  const vidro = ['#2f7a4a', '#c98a2a', '#7a3b22', '#d8dfe0', '#3f8fae', '#b03a3a'];
  for (let k = 0; k < 2; k++) {
    b.caixa(COR.madeira, 6.2, 0.07, 0.3, -4.2, 1.5 + k * 0.55, Z0 + 0.16);
    for (let i = 0; i < 24; i++) {
      const h = 0.26 + ((i * 7 + k * 3) % 5) * 0.025, x = -7.15 + i * 0.257;
      b.tubo(vidro[(i * 5 + k * 2) % 6], 0.055, 0.06, h, x, 1.54 + k * 0.55 + h / 2, Z0 + 0.17, 0, 0, 0, 8).tubo(vidro[(i * 5 + k * 2) % 6], 0.02, 0.03, 0.1, x, 1.58 + k * 0.55 + h, Z0 + 0.17, 0, 0, 0, 6);
    }
  }

  // Geladeira.
  b.macia('#d8432f', 1.55, 1.95, 0.75, 0.06, 1.9, 0.98, -4.6);
  b.caixa('#bfe6ee', 0.62, 1.35, 0.03, 1.56, 1.0, -4.21).caixa('#bfe6ee', 0.62, 1.35, 0.03, 2.25, 1.0, -4.21);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) b.tubo(vidro[(i + j * 2) % 3], 0.045, 0.05, 0.22, 1.33 + j * 0.153 + (j > 3 ? 0.08 : 0), 0.5 + i * 0.33, -4.19, 0, 0, 0, 6);
  b.caixa('#fff3d4', 1.3, 0.16, 0.03, 1.9, 1.81, -4.21);

  // Sinuca.
  const s = BOTECO.fixos.find((f) => f.nome === 'sinuca')!, sx = (s.x0 + s.x1) / 2, sz = (s.z0 + s.z1) / 2;
  for (const i of [-1, 1]) for (const j of [-1, 1]) b.tubo('#5f321c', 0.09, 0.07, 0.62, sx + i * 1.05, 0.31, sz + j * 0.48);
  b.macia('#7a4022', 2.5, 0.24, 1.35, 0.06, sx, 0.72, sz).caixa('#1f9d58', 2.16, 0.03, 1.02, sx, 0.84, sz);
  for (const i of [-1, 0, 1]) for (const j of [-1, 1]) b.tubo('#17130f', 0.08, 0.08, 0.02, sx + i * 1.06, 0.862, sz + j * 0.5);
  ['#f7f4ea', '#e0433a', '#f2c230', '#2f63c9', '#f08a2a', '#7a3fb0', '#222', '#3bb067'].forEach((c, i) => b.bola(c, 0.052, sx - 0.7 + ((i * 0.53) % 1.5), 0.9, sz - 0.3 + ((i * 0.37) % 0.66)));

  // Jukebox.
  b.macia('#7c2f8f', 0.62, 1.2, 0.95, 0.1, -7.66, 0.6, 1.25).por(new T.CylinderGeometry(0.47, 0.47, 0.6, 20, 1, false, 0, Math.PI), '#7c2f8f', -7.66, 1.15, 1.25, 0, 0, Math.PI / 2);
  b.caixa('#2a1a2e', 0.02, 0.4, 0.6, -7.34, 0.42, 1.25);

  // Vaso com planta e engradados.
  if (parede !== null) b.tubo('#c4673a', 0.3, 0.22, 0.5, 7.45, 0.25, 4.85);
  for (let i = 0; i < 9 && parede !== null; i++) { const a = i * 2.4; b.por(new T.SphereGeometry(0.3, 8, 6), i % 2 ? '#2f8f4e' : '#46ad5c', 7.45 + Math.sin(a) * 0.24, 0.75 + (i % 3) * 0.17, 4.85 + Math.cos(a) * 0.24, 0.5 * Math.cos(a), a, 0.4, 0.45, 1.1, 0.22); }
  for (let k = 0; k < 3; k++) b.macia(['#e0a02c', '#c8412f', '#e0a02c'][k], 0.62, 0.3, 0.44, 0.03, 7.45, 0.16 + k * 0.32, -4.55 + (k % 2) * 0.04);

  grupo.add(malha(b.geometria()));

  // Vidro da estufa.
  const vid = new T.Mesh(new T.BoxGeometry(1.08, 0.38, 0.4), new T.MeshStandardMaterial({ color: '#dff4f7', transparent: true, opacity: 0.28, roughness: 0.1 }));
  vid.position.set(-5.9, 1.31, -3.52); grupo.add(vid);

  // Letreiro, cardápio e quadros.
  const letreiro = placa(3.3, 0.62, tela(1056, 200, (c) => {
    c.fillStyle = '#14513f'; c.fillRect(0, 0, 1056, 200);
    c.strokeStyle = '#ffd45e'; c.lineWidth = 10; c.strokeRect(14, 14, 1028, 172);
    c.font = '118px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#c8362a'; c.fillText('BAPO TORANO', 534, 112); c.fillStyle = '#fff3d0'; c.fillText('BAPO TORANO', 528, 105);
  }));
  letreiro.position.set(0.62, 2.3, Z0 + 0.04); letreiro.scale.setScalar(0.78);
  grupo.add(letreiro);
  if (parede !== null) pendurar(grupo, parede);
  // Bandeirinhas entre as paredes, longe da área de leitura.
  const bd = new Molde(), cb = ['#e0433a', '#ffd45e', '#2f9d63', '#3f7fd0', '#f08ab0'];
  for (let i = 0; i < 26; i++) { const u = i / 25, x = X0 + 0.3 + u * 15.4; if (x > -0.9 && x < 2.1) continue; const y = 2.62 - Math.sin((u * 3 % 1) * Math.PI) * 0.2; bd.por(new T.ConeGeometry(0.13, 0.24, 3), cb[i % 5], x, y, Z0 + 0.14, Math.PI, 0, 0, 1, 1, 0.12); }
  grupo.add(malha(bd.geometria(), MAT, false));

  // TV com futebol.
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180;
  const cx = cv.getContext('2d')!, tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
  const cx3 = new Molde().macia('#22222a', 1.75, 1.05, 0.12, 0.04, TV.x, 2.05, Z0 + 0.1).geometria();
  grupo.add(malha(cx3));
  const visor = new T.Mesh(new T.PlaneGeometry(1.6, 0.9), new T.MeshBasicMaterial({ map: tex }));
  visor.position.set(TV.x, 2.05, Z0 + 0.175); grupo.add(visor);
  let ultimo = -1;
  const tv = (golHa: number, t: number) => {
    const q = Math.floor(t * 8);
    if (q === ultimo) return; ultimo = q;
    if (golHa < 3.2) {
      cx.fillStyle = q % 2 ? '#ffd45e' : '#e0433a'; cx.fillRect(0, 0, 320, 180);
      cx.fillStyle = q % 2 ? '#c8362a' : '#fff'; cx.font = '92px "Lilita One"'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('GOOOL', 160, 96);
    } else {
      for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#2f9d50' : '#38b05c'; cx.fillRect(i * 40, 0, 40, 180); }
      cx.strokeStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = 3; cx.beginPath(); cx.arc(160, 90, 30, 0, 7); cx.moveTo(160, 0); cx.lineTo(160, 180); cx.stroke();
      for (let i = 0; i < 10; i++) { cx.fillStyle = i % 2 ? '#e0433a' : '#2f63c9'; cx.fillRect(30 + ((i * 61 + Math.sin(t * 0.7 + i) * 34) % 260), 22 + ((i * 47 + Math.cos(t * 0.9 + i * 2) * 20) % 130), 10, 16); }
      cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(160 + Math.sin(t * 1.3) * 110, 90 + Math.sin(t * 2.1) * 55, 6, 0, 7); cx.fill();
      cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(8, 8, 92, 24); cx.fillStyle = '#fff'; cx.font = '18px "Lilita One"'; cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.fillText(golHa < 1e3 ? 'FEN 1 BUR 0' : 'FEN 0 BUR 0', 13, 21, 82);
    }
    tex.needsUpdate = true;
  };
  tv(1e6, 0);

  // Luz da jukebox.
  const mj = new T.MeshBasicMaterial({ color: '#ffd45e' });
  const jk = new T.Mesh(new T.BoxGeometry(0.02, 0.34, 0.62), mj); jk.position.set(-7.33, 1.02, 1.25); grupo.add(jk);
  const luzJukebox = (ligada: boolean, t: number) => mj.color.setHSL(ligada ? (t * 0.12) % 1 : 0, ligada ? 0.85 : 0, ligada ? 0.62 : 0.2);

  return {
    grupo,
    atualizar: (m) => { tv(m.t - m.tGol, m.t); luzJukebox(m.fase !== 'confusao', m.t); },
  };
}

/** Cardápio e quadros na parede da esquerda. */
function pendurar(grupo: T.Group, parede: number): void {
  const cardapio = placa(1.5, 1.05, tela(480, 336, (c) => {
    c.fillStyle = '#26332c'; c.fillRect(0, 0, 480, 336); c.strokeStyle = COR.madeiraClara; c.lineWidth = 18; c.strokeRect(9, 9, 462, 318);
    c.fillStyle = '#ffe28a'; c.font = '46px "Lilita One"'; c.textAlign = 'center'; c.fillText('HOJE TEM', 240, 70);
    c.font = '34px "Lilita One"'; c.fillStyle = '#fff'; ['Coxinha  7', 'Torresmo  12', 'Caldinho  9', 'Fiado  nunca'].forEach((l, i) => c.fillText(l, 240, 130 + i * 50));
  }));
  cardapio.position.set(parede + 0.04, 1.85, -1.3); cardapio.rotation.y = Math.PI / 2; grupo.add(cardapio);
  const quadros: [number, string, string][] = [[2.9, '#e8623a', '#ffd45e'], [3.65, '#2f6fb3', '#f6f0dc']];
  for (const [z, c1, c2] of quadros) {
    const q = placa(0.55, 0.7, tela(128, 160, (c) => { c.fillStyle = COR.madeira; c.fillRect(0, 0, 128, 160); c.fillStyle = c2; c.fillRect(12, 12, 104, 136); c.fillStyle = c1; c.beginPath(); c.arc(64, 66, 30, 0, 7); c.fill(); c.fillRect(24, 106, 80, 26); }));
    q.position.set(parede + 0.04, 1.8, z); q.rotation.y = Math.PI / 2; grupo.add(q);
  }
}
