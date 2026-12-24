import type { Caneta } from '../base/caneta.ts';

/** Mesas de trabalho, arquivos e papelada. Quem trabalha fica em -Z; o visitante, em +Z. */
export function escrivaninha(c: Caneta, w: number, cor: string, tampo: string, emCima?: () => void): void {
  c.objeto('escrivaninha', 'mobiliario', () => {
    c.s(tampo, w, 0.06, 0.7, 0, 0.7, 0).p(cor, w - 0.12, 0.46, 0.04, 0, 0.24, 0.26);
    for (const k of [-1, 1]) c.p(cor, 0.06, 0.7, 0.6, k * (w / 2 - 0.05), 0, 0);
    c.p(cor, 0.36, 0.42, 0.5, w / 2 - 0.27, 0.28, -0.04); for (let i = 0; i < 2; i++) c.p('#f4f1e6', 0.16, 0.03, 0.02, w / 2 - 0.27, 0.38 + i * 0.18, -0.295);
    if (emCima) c.em(0, 0, 0, emCima, 0.76);
  });
}
export function cadeiraDeEscritorio(c: Caneta, cor: string): void {
  c.objeto('cadeira-giratoria', 'mobiliario', () => {
    c.p('#2b2f38', 0.46, 0.05, 0.08, 0, 0.03, 0).p('#2b2f38', 0.08, 0.045, 0.46, 0, 0.03, 0).p('#8d949a', 0.06, 0.32, 0.06, 0, 0.07, 0).s(cor, 0.46, 0.08, 0.44, 0, 0.38, 0);
    c.p('#2b2f38', 0.07, 0.26, 0.04, 0, 0.42, -0.23).p(cor, 0.42, 0.36, 0.07, 0, 0.62, -0.225); for (const k of [-1, 1]) c.p('#2b2f38', 0.05, 0.04, 0.28, k * 0.25, 0.6, 0);
  });
}
/** Escrivaninha completa: quem atende sentado e uma ou duas cadeiras para visita. */
export function atendimento(c: Caneta, o: { w?: number; cor: string; tampo: string; cadeira: string; visita: string; nome: string; assunto: string; uso?: string }, cadeiraVisita: (c: Caneta, cor: string) => void, emCima?: () => void): void {
  escrivaninha(c, o.w ?? 1.5, o.cor, o.tampo, emCima); c.em(0, -0.72, 0, () => cadeiraDeEscritorio(c, o.cadeira)); c.ponto(-0.62, -0.78, o.uso ?? 'atendente', o.nome, 0, [0, 0.46, -0.72]);
  c.em(0, 0.72, 2, () => cadeiraVisita(c, o.visita)); c.ponto(0.6, 0.78, 'consultar', o.assunto, 180, [0, 0.45, 0.72]);
}
export function arquivoDeAco(c: Caneta, n: number, cor = '#8fa0a8'): void {
  c.objeto('arquivo-de-aco', 'mobiliario', () => {
    const w = n * 0.5; c.s(cor, w, 1.16, 0.5, 0, 0.04, 0).p('#3a434a', w - 0.06, 0.04, 0.44, 0, 0, 0);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const x = -w / 2 + (i + 0.5) * 0.5, y = 0.09 + j * 0.37; c.p('#b9c6cc', 0.44, 0.33, 0.02, x, y, 0.255).p('#3a434a', 0.16, 0.03, 0.03, x, y + 0.12, 0.27).p('#fffdf4', 0.14, 0.06, 0.012, x, y + 0.21, 0.266); }
  });
}
export const papeis = (c: Caneta, x: number, z: number, y = 0, cor = '#fffdf4') => c.p(cor, 0.2, 0.03, 0.28, x, y, z).p('#e4ddc8', 0.2, 0.02, 0.28, x + 0.02, y + 0.03, z + 0.015).p('#8d949a', 0.12, 0.004, 0.02, x + 0.02, y + 0.05, z - 0.05).p('#8d949a', 0.12, 0.004, 0.02, x + 0.02, y + 0.05, z + 0.02);
export const telefone = (c: Caneta, x: number, z: number, y = 0, cor = '#d8352a') => c.p(cor, 0.18, 0.07, 0.18, x, y, z).p('#fffdf4', 0.09, 0.006, 0.09, x, y + 0.07, z + 0.03).p(cor, 0.24, 0.05, 0.06, x, y + 0.085, z - 0.05);
export const abajur = (c: Caneta, x: number, z: number, y = 0, cupula = '#ffd45e', pe = '#8c4f2b') => c.p(pe, 0.14, 0.03, 0.14, x, y, z).p(pe, 0.04, 0.2, 0.04, x, y + 0.03, z).p(cupula, 0.26, 0.16, 0.26, x, y + 0.22, z).p('#fff3c4', 0.18, 0.03, 0.18, x, y + 0.38, z);
export const impressora = (c: Caneta, x: number, z: number, y = 0) => c.p('#e4e8ea', 0.46, 0.18, 0.36, x, y, z).p('#2b2f38', 0.36, 0.03, 0.3, x, y + 0.18, z).p('#fffdf4', 0.26, 0.012, 0.16, x, y + 0.05, z + 0.24).p('#fffdf4', 0.24, 0.16, 0.02, x, y + 0.2, z - 0.1);
/** Quadro de cortiça com papéis presos. */
export function quadroDeAvisos(c: Caneta, w: number, h: number, x: number, y: number, P: number, cores: readonly string[] = ['#fffdf4', '#ffe58a', '#bfe3ea', '#ffc2cc']): void {
  c.objeto('quadro-de-avisos', 'detalhe', () => c.naParede('fundo', () => {
    const z = -P / 2 + 0.2; c.p('#7a4a26', w, h, 0.05, x, y, z + 0.01).p('#d2a06a', w - 0.1, h - 0.1, 0.02, x, y + 0.05, z + 0.04); const n = Math.floor((w - 0.16) / 0.34), l = Math.floor((h - 0.14) / 0.4);
    for (let i = 0; i < n; i++) for (let j = 0; j < l; j++) { const px = x - w / 2 + 0.08 + ((i + 0.5) * (w - 0.16)) / n, py = y + 0.1 + (j * (h - 0.14)) / l + ((i * 3 + j) % 3) * 0.025; c.p(cores[(i * 2 + j) % cores.length], 0.24, 0.29, 0.01, px, py, z + 0.055).p('#8d949a', 0.16, 0.02, 0.006, px, py + 0.1, z + 0.063).p('#8d949a', 0.12, 0.02, 0.006, px, py + 0.05, z + 0.063).p('#d8352a', 0.04, 0.04, 0.02, px, py + 0.25, z + 0.065); }
  }));
}
/** Relógio redondo de parede. */
export function relogio(c: Caneta, x: number, y: number, P: number, aro = '#2b2f38', r = 0.24): void {
  c.objeto('relogio', 'detalhe', () => c.naParede('fundo', () => { const z = -P / 2 + 0.24; c.roda(aro, r, 0.06, x, y, z, 'z', 4).roda('#fffdf4', r * 0.82, 0.02, x, y, z + 0.035, 'z', 4).p('#17181c', 0.03, r * 0.6, 0.012, x, y, z + 0.05).p('#d8352a', r * 0.5, 0.03, 0.012, x + r * 0.25, y - 0.015, z + 0.054); }));
}
