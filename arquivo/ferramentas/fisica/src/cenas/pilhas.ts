import { Boneco } from '../fisica/boneco.ts';
import { giroY, unit, v3, vezes, type V3 } from '../fisica/contas.ts';
import { type NomeObjeto, MOLDES, objeto } from '../fisica/objetos.ts';
import { type Cena, escolha, faixa, maquete, pintura, TINTA as C } from './cena.ts';

const PILHAS: { nome: string; que: NomeObjeto; dx: number; dy: number }[] = [
  { nome: 'Pirâmide de engradados', que: 'engradado', dx: 0.53, dy: 0.341 }, { nome: 'Muro de caixotes', que: 'caixote', dx: 0.56, dy: 0.541 }, { nome: 'Pirâmide de barris', que: 'barril', dx: 0.62, dy: 0.801 }, { nome: 'Torres misturadas', que: 'papelao', dx: 0.9, dy: 0.341 },
];
export const PILHAS_CENA: Cena = {
  id: 'pilhas', nome: 'Pilhas', evento: 'Arremessar', foco: v3(0, 1.05, 0), altura: 6.2,
  resumo: 'Coisas empilhadas de verdade, paradas pelo atrito. Jogue algo nelas ou puxe uma peça de baixo.',
  ajustes: [
    escolha('pilha', 'Pilha', PILHAS.map((p) => p.nome)), faixa('fileiras', 'Altura da pilha', 2, 9, 1, 6), faixa('fundo', 'Camadas de fundo', 1, 3, 1, 2),
    escolha('que', 'O que jogar', ['Bapinho', 'Bola de demolição', 'Pneu', 'Barril']), faixa('forca', 'Velocidade', 3, 18, 1, 10, ' m/s'),
  ],
  montar(m, v) {
    maquete(m, 11.5, 7.5, C.ladrilho); for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) pintura(m, C.ladrilho2, 1.43, 1.49, -5.02 + i * 1.435, -3 + j * 1.5);
    m.bloco(C.creme, 11.5, 1.5, 0.2, 0, 0.75, -3.85); m.bloco(C.vermelho, 11.5, 0.12, 0.3, 0, 1.55, -3.85);
    const { que, dx, dy } = PILHAS[v.pilha], h = v.fileiras, alto = MOLDES[que].alto, cores = v.pilha === 2 ? ['#b8763c', '#a5652f', '#c98248'] : ['#d8432f', '#f3b92f', '#3f7fd0'];
    const cor = (i: number, j: number, k: number) => (que === 'engradado' || que === 'barril' ? cores[(i + j * 2 + k) % 3] : '#ffffff');
    // A pilha fica de lado para quem arremessa: ela se espalha pelo comprimento da maquete.
    for (let k = 0; k < v.fundo; k++) for (let j = 0; j < h; j++) {
      const z0 = (k - (v.fundo - 1) / 2);
      if (v.pilha === 3) { for (let t = 0; t < 3; t++) { const q: NomeObjeto[] = ['papelao', 'engradado', 'papelao']; objeto(m, q[(t + j) % 3], v3(0.4 + z0 * 0.6, 0.17 + j * 0.341, (t - 1) * dx), { q: giroY(Math.PI / 2 + m.rng.sino() * 0.18), cor: q[(t + j) % 3] === 'engradado' ? cores[(t + j) % 3] : '#ffffff' }); } continue; }
      const n = v.pilha === 1 ? 5 : Math.max(1, h - j);
      for (let i = 0; i < n; i++) objeto(m, que, v3(0.4 + z0 * (que === 'barril' ? 0.62 : que === 'engradado' ? 0.42 : 0.56), alto + 0.001 + j * dy, (i - (n - 1) / 2) * dx + (v.pilha === 1 && j % 2 ? 0.14 : 0)), { q: que === 'engradado' ? giroY(Math.PI / 2) : undefined, cor: cor(i, j, k) });
    }
    const vitima = new Boneco(m, v3(2.6, 0, 1.4), -Math.PI / 2 + 0.3), origem = v3(-4.7, 0, 0.15), b = v.que === 0 ? new Boneco(m, origem, Math.PI / 2) : null;
    const mira = Math.min(1.5, h * dy * 0.5), o = b ? null : objeto(m, (['bola', 'bola', 'pneu', 'barril'] as const)[v.que], v3(origem.x, 0.42, origem.z), { cor: '#c98248', rapido: true, tipo: 'projetil' });
    return {
      astro: () => (b ? b.centro() : o!.vivo ? o!.p : vitima.centro()),
      disparar() {
        const t = 4.8 / v.forca, u: V3 = v3(v.forca, Math.min(6, (mira - 0.5) / t + 4.9 * t), 0);
        if (b) { b.soltar(); for (const c of b.lista) { c.rb.setLinvel(u, true); c.rb.setAngvel(v3(0, 0, -2.5), true); m.reler(c); } }
        else { o!.rb.setLinvel(u, true); o!.rb.setAngvel(vezes(unit(v3(0.2, 0, -1)), 5), true); m.reler(o!); }
      },
    };
  },
};
