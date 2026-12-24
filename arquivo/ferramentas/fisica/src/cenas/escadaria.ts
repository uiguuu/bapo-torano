import { Boneco } from '../fisica/boneco.ts';
import { giroX, v3 } from '../fisica/contas.ts';
import { objeto } from '../fisica/objetos.ts';
import { type Cena, chave, escolha, faixa, maquete, pintura, TINTA as C } from './cena.ts';

const PISO = 0.29, LARGO = 2.8, TOPO = 2.4;
export const ESCADARIA: Cena = {
  id: 'escadaria', nome: 'Escadaria', evento: 'Empurrar', foco: v3(0.6, 1.1, 0), altura: 6.6,
  resumo: 'Um empurrão no alto da escada. O corpo rola, bate em cada degrau e para sozinho.',
  ajustes: [
    escolha('jeito', 'Empurrão', ['De frente', 'De costas', 'De lado', 'Barril por trás']),
    faixa('forca', 'Força', 1, 8, 0.5, 3.5, ' m/s'), faixa('gente', 'Bapinhos', 1, 8, 1, 1), faixa('firmeza', 'Firmeza do corpo', 0, 100, 5, 30, '%'),
    faixa('degraus', 'Degraus', 6, 20, 1, 14), faixa('espelho', 'Altura do degrau', 0.12, 0.26, 0.01, 0.19, ' m'),
    chave('patamar', 'Patamar no meio'),
  ],
  montar(m, v) {
    const n = v.degraus, h = v.espelho, meio = Math.floor(n / 2), patamar = v.patamar ? 1.1 : 0, comprido = n * PISO + patamar, x0 = -comprido / 2, alto = n * h;
    maquete(m, comprido + TOPO + 6, 6.4, C.calcada, (6 - TOPO) / 2, 0.3);
    m.bloco(C.vermelho, 0.22, 0.42, 6.4, (6 - TOPO) / 2 + (comprido + TOPO + 6) / 2 - 0.11, 0.21, 0.3);
    for (let i = -2; i <= 2; i++) pintura(m, C.rejunte, 0.05, 6.4, x0 + comprido + 1 + (i + 2) * 0.95, 0.3);
    m.bloco(C.ladrilho, TOPO, alto, LARGO, x0 - TOPO / 2, alto / 2, 0);
    for (let i = 0; i < n; i++) {
      const y = alto - (i + 1) * h, x = x0 + i * PISO + (i >= meio ? patamar : 0); if (y > 0.001) m.bloco(i % 2 ? '#e2cba0' : '#ecd9b4', PISO, y, LARGO, x + PISO / 2, y / 2, 0);
      pintura(m, C.vermelho, 0.05, LARGO, x + (y > 0.001 ? PISO : 0) - 0.03, 0, y > 0.001 ? y : -1);
    }
    const yp = alto - meio * h; if (patamar) m.bloco(C.ladrilho2, patamar, yp, LARGO, x0 + meio * PISO + patamar / 2, yp / 2, 0);
    // Muro do fundo e mureta da frente seguram o tombo em cima da escada, sem tapar.
    m.bloco(C.creme, comprido + TOPO, alto + 1.5, 0.2, x0 - TOPO + (comprido + TOPO) / 2, (alto + 1.5) / 2, -LARGO / 2 - 0.1);
    m.bloco(C.vermelho, comprido + TOPO, 0.12, 0.28, x0 - TOPO + (comprido + TOPO) / 2, alto + 1.5, -LARGO / 2 - 0.1);
    m.bloco(C.creme, 0.2, alto + 1.5, LARGO, x0 - TOPO - 0.1, (alto + 1.5) / 2, 0);
    const passos: [number, number, number][] = [[x0 - TOPO, TOPO, alto], [x0, meio * PISO, alto - h], [x0 + meio * PISO, patamar, yp], [x0 + meio * PISO + patamar, (n - meio) * PISO, yp - h]];
    passos.forEach(([x, w, y], i) => { if (i % 2 === 0) { if (w) m.bloco(C.vermelho, w, 0.3, 0.12, x + w / 2, y + 0.15, LARGO / 2 - 0.06); } else for (let k = 0; k * PISO < w - 0.01; k++) m.bloco(C.vermelho, PISO, 0.3, 0.12, x + (k + 0.5) * PISO, y - k * h + 0.15, LARGO / 2 - 0.06); });
    const giro = [Math.PI / 2, -Math.PI / 2, 0, Math.PI / 2][v.jeito], gente: Boneco[] = [];
    for (let i = 0; i < v.gente; i++) gente.push(new Boneco(m, v3(x0 - 0.3 - Math.floor(i / 3) * 0.75, alto, v.gente === 1 ? 0.1 : ((i % 3) - 1) * 0.85), giro, v.firmeza / 100));
    const barril = v.jeito === 3 ? objeto(m, 'barril', v3(x0 - TOPO + 0.5, alto + 0.3, 0), { q: giroX(Math.PI / 2), cor: '#c98248' }) : null;
    return {
      astro: () => gente[0].centro(),
      disparar() {
        if (barril) { barril.rb.setLinvel(v3(v.forca * 1.2, 0, 0), true); barril.rb.setAngvel(v3(0, 0, -v.forca * 4), true); m.reler(barril); return; }
        gente.forEach((b) => { if (b.emPe) b.empurrar(v3(v.forca * (0.92 + m.rng.n() * 0.16), 0.7 + v.forca * 0.3, m.rng.sino() * 0.3), 0.8); });
      },
    };
  },
};
