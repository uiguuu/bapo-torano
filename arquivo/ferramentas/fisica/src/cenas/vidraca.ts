import { Boneco } from '../fisica/boneco.ts';
import { Carro } from '../fisica/carro.ts';
import { v3 } from '../fisica/contas.ts';
import { Estrutura } from '../fisica/estrutura.ts';
import { objeto } from '../fisica/objetos.ts';
import { type Cena, escolha, faixa, maquete, pintura, TINTA as C } from './cena.ts';

const W = 2.1, H = 1.75;
export const VIDRACA: Cena = {
  id: 'vidraca', nome: 'Vidraça', evento: 'Arremessar', foco: v3(-0.1, 1.9, 0.4), altura: 7.9, olhar: [0.6, 0.5],
  resumo: 'O vidro é uma peça só até quebrar. Ele racha a partir do ponto da batida, e o que perde a moldura cai.',
  ajustes: [
    escolha('que', 'O que atravessa', ['Bapinho', 'Cadeira', 'Bola de demolição', 'Caixote']), faixa('forca', 'Velocidade', 1, 14, 0.5, 7, ' m/s'),
    faixa('andar', 'Altura do piso', 0, 3, 0.1, 2.2, ' m'), faixa('dureza', 'Dureza do vidro', 0.3, 12, 0.1, 1, '×'), escolha('baixo', 'Embaixo', ['Carro estacionado', 'Caixotes', 'Nada']),
  ],
  montar(m, v) {
    const y = v.andar, z = -1; maquete(m, 9.6, 8.4, C.calcada, 0, 0.6);
    pintura(m, C.asfalto, 9.6, 3, 0, 3.3); for (let i = 0; i < 5; i++) pintura(m, C.faixa, 0.9, 0.1, -4 + i * 2, 4.4, 0.01); for (let i = -4; i <= 4; i++) pintura(m, C.rejunte, 0.04, 2.8, i * 1.06, 0.4);
    // Loja em corte: piso do andar, fundo e laterais. A frente é toda moldura.
    if (y > 0.05) { m.bloco(C.ladrilho, 7, 0.16, 2.6, 0, y - 0.08, z - 1.3); m.bloco('#e9c98f', 7, Math.max(0.01, y - 0.16), 2.5, 0, (y - 0.16) / 2, z - 1.33); for (const x of [-2.2, 0, 2.2]) if (y > 1.4) m.bloco(C.vermelhoEscuro, 1.3, y - 0.65, 0.05, x, (y - 0.65) / 2, z - 0.06, { fantasma: true }); }
    m.bloco(C.creme, 7, 2.5, 0.16, 0, y + 1.25, z - 2.6); m.bloco(C.creme, 0.16, 2.1, 2.5, -3.5, y + 1.05, z - 1.35);
    for (const x of [-3.36, -1.12, 1.12, 3.36]) m.bloco(C.vermelho, 0.14, H + 0.4, 0.16, x, y + H / 2 + 0.2, z);
    m.bloco(C.vermelho, 6.86, 0.2, 0.18, 0, y + 0.1, z); m.bloco(C.vermelho, 6.86, 0.16, 0.18, 0, y + H + 0.28, z);
    const e = new Estrutura(m, v.dureza); for (const x of [-2.24, 0, 2.24]) e.vidraca({ o: v3(x, y + 0.2 + H / 2, z), u: v3(1, 0, 0), v: v3(0, 1, 0), w: W, h: H, esp: 0.03, liga: 'vidro', cor: C.vidro, miolo: '#e9fbfb', presa: 'bordas' });
    const g = v3(0.1, y, z - 1.9), b = v.que === 0 ? new Boneco(m, g, 0) : null, o = b ? null : objeto(m, (['bola', 'cadeira', 'bola', 'caixote'] as const)[v.que], v3(g.x, y + 0.45, g.z), { rapido: true, tipo: 'projetil', cor: v.que === 1 ? '#f3b92f' : undefined, massa: v.que === 2 ? 60 : undefined });
    new Boneco(m, v3(-2.3, y, z - 1.6), 0.5); objeto(m, 'mesa', v3(2.2, y + 0.361, z - 1.5)); objeto(m, 'garrafa', v3(2.1, y + 0.88, z - 1.5), { cor: '#3f8f56' }); objeto(m, 'garrafa', v3(2.4, y + 0.88, z - 1.4), { cor: '#8a5a2c' });
    if (v.baixo === 0) new Carro(m, '#e0a02c', v3(0.2, 0.02, 1.9), 0); else if (v.baixo === 1) for (let i = 0; i < 6; i++) for (let j = 0; j < (i > 3 ? 1 : 2); j++) objeto(m, 'caixote', v3(-1.3 + i * 0.57 - (j ? 0.1 : 0), 0.271 + j * 0.541, 1.5 + (i % 2) * 0.3));
    new Boneco(m, v3(3.4, 0, 1.2), -1.9);
    return {
      astro: () => (b ? b.centro() : o!.p),
      disparar() {
        const u = v3(0, 3, v.forca);
        if (b) { b.soltar(); for (const c of b.lista) { c.rb.setLinvel(u, true); c.rb.setAngvel(v3(2.5, 0, 0), true); m.reler(c); } } else { o!.rb.setLinvel(u, true); o!.rb.setAngvel(v3(5, 1, 0), true); m.reler(o!); }
      },
    };
  },
};
