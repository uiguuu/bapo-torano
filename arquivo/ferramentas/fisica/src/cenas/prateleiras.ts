import { Boneco } from '../fisica/boneco.ts';
import { giroY, v3 } from '../fisica/contas.ts';
import { MOLDES, type NomeObjeto, objeto } from '../fisica/objetos.ts';
import type { Corpo } from '../fisica/tipos.ts';
import { type Cena, escolha, faixa, maquete, pintura, TINTA as C, VIVAS } from './cena.ts';

const ANDAR = [-0.68, -0.245, 0.235];
export const PRATELEIRAS: Cena = {
  id: 'prateleiras', nome: 'Prateleiras', evento: 'Derrubar', foco: v3(0.2, 0.75, 0), altura: 6,
  resumo: 'Mercadinho em efeito dominó. Cada produto é um objeto solto, seguro só pelo próprio peso.',
  ajustes: [
    faixa('quantas', 'Prateleiras', 1, 6, 1, 4), faixa('produtos', 'Produtos por andar', 0, 8, 1, 5), faixa('vao', 'Corredor', 0.5, 1.4, 0.1, 0.8, ' m'),
    escolha('como', 'Quem derruba', ['Bapinho arremessado', 'Empurrão no alto', 'Bola de demolição']), faixa('forca', 'Velocidade', 2, 16, 1, 13, ' m/s'),
  ],
  montar(m, v) {
    maquete(m, 12.5, 6.5, C.ladrilho); for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) pintura(m, C.ladrilho2, 1.03, 1.07, -5.72 + i * 1.04, -2.7 + j * 1.08);
    m.bloco(C.creme, 12.5, 1.7, 0.2, 0, 0.85, -3.35); m.bloco(C.vermelho, 12.5, 0.12, 0.3, 0, 1.75, -3.35);
    const passo = 0.42 + v.vao, x0 = -((v.quantas - 1) * passo) / 2 + 0.2, lona = ['#c8362a', '#2f9d63', '#3f7fd0', '#f08a2a'], gs: Corpo[] = [];
    for (let g = 0; g < v.quantas; g++) {
      const x = x0 + g * passo; gs.push(objeto(m, 'gondola', v3(x, 0.801, 0), { cor: lona[g % 4] }));
      for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (let i = 0; i < v.produtos; i++) {
        const que: NomeObjeto = (['pacote', 'lata', 'garrafa'] as const)[(g + a + (s > 0 ? 1 : 0)) % 3], z = ((i + 0.5) / v.produtos - 0.5) * 1.8;
        objeto(m, que, v3(x + s * 0.115, 0.801 + ANDAR[a] + MOLDES[que].alto + 0.002, z), { q: giroY(s * Math.PI / 2), cor: que === 'garrafa' ? ['#3f8f56', '#8a5a2c'][i % 2] : VIVAS[(i * 3 + g + a) % 7] });
      }
    }
    const b = v.como === 0 ? new Boneco(m, v3(x0 - 2.6, 0, 0.1), Math.PI / 2) : null, bola = v.como === 2 ? objeto(m, 'bola', v3(x0 - 2.4, 0.42, 0), { tipo: 'projetil', rapido: true, massa: 70 }) : null;
    new Boneco(m, v3(x0 + v.quantas * passo + 0.3, 0, 0.8), -Math.PI / 2);
    return {
      astro: () => b?.centro() ?? gs[gs.length - 1].p,
      disparar() {
        if (b) { b.soltar(); for (const c of b.lista) { c.rb.setLinvel(v3(v.forca, 2.3 + 3.4 / v.forca, 0), true); c.rb.setAngvel(v3(0, 0, -3), true); m.reler(c); } }
        else if (bola) { bola.rb.setLinvel(v3(v.forca, 4.2, 0), true); m.reler(bola); }
        else { const g = gs[0]; g.rb.applyImpulseAtPoint(v3(g.massa * v.forca * 0.55, 0, 0), v3(g.p.x, 1.5, 0), true); m.reler(g); }
      },
    };
  },
};
