import { Boneco } from '../fisica/boneco.ts';
import { giroX, giroZ, type V3, v3 } from '../fisica/contas.ts';
import { Estrutura } from '../fisica/estrutura.ts';
import { objeto } from '../fisica/objetos.ts';
import { type Cena, faixa, maquete, pintura, TINTA as C, VIVAS } from './cena.ts';

export const INCENDIO: Cena = {
  id: 'incendio', nome: 'Incêndio na feira', evento: 'Pôr fogo', foco: v3(0, 0.95, 0), altura: 7.2,
  resumo: 'O fogo passa de um objeto para o outro pela distância e pelo vento. Barraca queimada perde a força e desaba.',
  ajustes: [faixa('vento', 'Vento para a direita', -1, 1, 0.1, 0.4), faixa('alastra', 'Rapidez do fogo', 0.3, 3, 0.1, 0.9, '×'), faixa('vao', 'Distância entre barracas', 0, 2, 0.1, 0.4, ' m'), faixa('gas', 'Botijões', 0, 4, 1, 2), faixa('carga', 'Mercadoria', 1, 4, 1, 2)],
  montar(m, v) {
    maquete(m, 13, 7.5, C.calcada); for (let i = -5; i <= 5; i++) pintura(m, i % 2 ? C.rejunte : C.ladrilho, 0.5, 7.5, i * 1.2, 0);
    m.fogo.vento = v3(v.vento, 0, 0); m.fogo.alastra = v.alastra;
    const e = new Estrutura(m), passo = 2.5 + v.vao, lonas = [['#c8362a', '#fff3e0'], ['#2f9d63', '#fff3e0'], ['#3f7fd0', '#fff3e0']], poe = (p: ReturnType<Estrutura['viga']>, mat: 'madeira' | 'lona', t: number) => m.fogo.por(e.base, mat, t, p);
    for (let k = 0; k < 3; k++) {
      const x = (k - 1) * passo, W = 2.1, D = 1.6, H = 1.95;
      for (const i of [-1, 1]) for (const j of [-1, 1]) for (const h of [0, 1]) poe(e.viga('madeira', C.madeira, 0.1, H / 2, 0.1, v3(x + i * W / 2, H / 4 + (h * H) / 2, j * D / 2), !h), 'madeira', 0.3);
      for (const j of [-1, 1]) poe(e.viga('madeira', C.madeiraEscura, W + 0.2, 0.1, 0.1, v3(x, H + 0.05, j * D / 2)), 'madeira', 0.55);
      for (let i = 0; i < 6; i++) for (const j of [-1, 1]) poe(e.viga('madeira', lonas[k][i % 2], (W + 0.4) / 6, 0.05, D / 2 + 0.28, v3(x + (i - 2.5) * (W + 0.4) / 6, H + 0.22, j * (D / 4 + 0.09)), false, giroX(j * 0.2)), 'lona', 0.35);
      objeto(m, 'mesa', v3(x - 0.45, 0.361, 0.1)); objeto(m, 'mesa', v3(x + 0.58, 0.361, 0.1));
      for (let c = 0; c < v.carga; c++) { objeto(m, 'papelao', v3(x - 0.62 + (c % 2) * 0.46, 0.892 + Math.floor(c / 2) * 0.342, 0.12)); objeto(m, 'caixote', v3(x + 0.35 - (c % 2) * 0.57, 0.271 + Math.floor(c / 2) * 0.541, 1.35)); }
      for (let c = 0; c < 4; c++) objeto(m, 'garrafa', v3(x + 0.3 + c * 0.17, 0.872, 0.2), { cor: VIVAS[c + 1] });
    }
    e.assentar();
    for (let g = 0; g < v.gas; g++) objeto(m, 'botijao', v3((g % 2 ? 1 : 0) * passo + (g > 1 ? 0.45 : 0) - 0.95, 0.301, -0.55));
    objeto(m, 'pneu', v3(4.9, 0.31, 2.3), { q: giroZ(Math.PI / 2) });
    const gente = [v3(-1.6, 0, 2.5), v3(0.6, 0, 2.7), v3(2.9, 0, 2.5), v3(-passo, 0, -1.5)].map((p, i) => { const b = new Boneco(m, p, i === 3 ? 0 : Math.PI + (i - 1) * 0.25); m.fogo.por(b.tronco, 'gente', 0.3); return b; });
    const inicio: V3 = v3(-passo - 0.4, 0.95, 0.15);
    return { astro: () => gente[1].centro(), disparar() { m.fogo.esquentar(inicio, 0.5, 2.5); } };
  },
};
