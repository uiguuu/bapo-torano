import * as T from 'three';
import { tela } from '../malha.ts';

/** Placas e cartazes. Ficam nas paredes do fundo, que são as que a câmera vê de frente. */
export interface Placa { texto: string; x: number; y: number; z: number; w: number; h: number; fundo: string; tinta: string; borda: string; giro?: number; sombra?: string }

export function letreiro(p: Placa): T.Mesh {
  const W = 1024, H = Math.round((W * p.h) / p.w), linhas = p.texto.split('\n');
  const t = tela(W, H, (c) => {
    c.fillStyle = p.fundo; c.fillRect(0, 0, W, H); c.strokeStyle = p.borda; c.lineWidth = 14; c.strokeRect(14, 14, W - 28, H - 28);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    let corpo = (H * 0.66) / linhas.length;
    c.font = `${corpo}px "Lilita One"`; corpo *= Math.min(1, (W * 0.86) / Math.max(...linhas.map((l) => c.measureText(l).width))); c.font = `${corpo}px "Lilita One"`;
    linhas.forEach((l, i) => { const y = H / 2 + (i - (linhas.length - 1) / 2) * corpo * 1.12 + corpo * 0.04; if (p.sombra) { c.fillStyle = p.sombra; c.fillText(l, W / 2 + corpo * 0.05, y + corpo * 0.06); } c.fillStyle = p.tinta; c.fillText(l, W / 2, y); });
  });
  const m = new T.Mesh(new T.PlaneGeometry(p.w, p.h), new T.MeshStandardMaterial({ map: t, roughness: 0.8 }));
  m.position.set(p.x, p.y, p.z); m.rotation.y = p.giro ?? 0;
  return m;
}

const FUNDO = -4.98, LESTE = Math.PI / 2;
export const PLACAS: Placa[] = [
  { texto: 'PADARIA PÃO QUENTE', x: -13.7, y: 2.22, z: FUNDO, w: 4.2, h: 0.62, fundo: '#8c2f1d', tinta: '#ffe9b8', borda: '#ffd45e', sombra: '#5a1a10' },
  { texto: 'FARMÁCIA BOA VIDA', x: 16.4, y: 2.25, z: FUNDO, w: 4.2, h: 0.62, fundo: '#ffffff', tinta: '#1f8f55', borda: '#2f9d63' },
  { texto: 'MERCADINHO\nDO BAIRRO', x: -21.53, y: 2.0, z: 20.2, w: 3.4, h: 1.05, fundo: '#c8362a', tinta: '#fff3d0', borda: '#ffd45e', giro: LESTE, sombra: '#7d1c14' },
  { texto: 'PÃO DE QUEIJO  5\nSONHO  8\nPINGADO  6', x: -21.53, y: 1.75, z: -1.2, w: 1.7, h: 1.05, fundo: '#26332c', tinta: '#ffe28a', borda: '#c98248', giro: LESTE },
  { texto: 'NÃO JOGUE\nLIXO AQUI', x: 9.3, y: 1.7, z: FUNDO, w: 1.3, h: 0.75, fundo: '#f3b92f', tinta: '#2a1712', borda: '#2a1712' },
];
