import { Boneco } from '../fisica/boneco.ts';
import { Carro } from '../fisica/carro.ts';
import { girar, giroY, type V3, v3, vezes } from '../fisica/contas.ts';
import { objeto } from '../fisica/objetos.ts';
import { type Cena, chave, escolha, faixa, maquete, pintura, TINTA as C, VIVAS } from './cena.ts';

export const BATIDA: Cena = {
  id: 'batida', nome: 'Batida', evento: 'Acelerar', foco: v3(0, 0.5, 0.2), altura: 8.4,
  resumo: 'Dois carros com suspensão, peças que caem e gente dentro. Sem cinto, todo mundo voa.',
  ajustes: [
    escolha('jeito', 'Batida', ['De frente', 'No cruzamento', 'Na traseira', 'Contra o poste']), faixa('forca', 'Velocidade de cada um', 3, 20, 1, 12, ' m/s'), faixa('torto', 'Desencontro', 0, 1.4, 0.1, 0.5, ' m'),
    faixa('gente', 'Bapinhos por carro', 0, 4, 1, 2), chave('cinto', 'Cinto de segurança'), chave('fogo', 'Motor pega fogo'),
  ],
  montar(m, v) {
    maquete(m, 17, 10, C.calcada); pintura(m, C.asfalto, 17, 4.6, 0, 0); if (v.jeito === 1) pintura(m, C.asfalto, 4.6, 10, 0, 0, 0.002);
    for (let i = -4; i <= 4; i++) if (v.jeito !== 1 || Math.abs(i) > 1) pintura(m, C.amarelo, 0.9, 0.12, i * 1.9, 0, 0.01);
    for (const s of [-1, 1]) for (const [x, w] of v.jeito === 1 ? [[-5.4, 6.2], [5.4, 6.2]] : [[0, 17]]) m.bloco('#e8d6b0', w, 0.1, 0.2, x, 0.05, s * 2.4);
    const poste = (x: number, z: number) => { m.bloco('#6a6f78', 0.16, 3, 0.16, x, 1.5, z); m.bloco('#6a6f78', 0.08, 0.08, 0.9, x, 2.96, z + (z > 0 ? -0.4 : 0.4), { fantasma: true }); m.bloco('#fff1c2', 0.22, 0.09, 0.36, x, 2.9, z + (z > 0 ? -0.75 : 0.75), { fantasma: true }); };
    poste(-6.5, -3); poste(6.2, -3); if (v.jeito === 3) poste(2.2, v.torto * 0.5);
    // Banca de feira na calçada: o que voar da batida tem onde cair.
    for (let i = 0; i < 3; i++) { objeto(m, 'mesa', v3(-2 + i * 1.7, 0.361, -3.4)); for (let k = 0; k < 4; k++) objeto(m, k % 2 ? 'papelao' : 'engradado', v3(-2.28 + i * 1.7 + (k % 2) * 0.55, 0.722 + 0.171 + (k > 1 ? 0.342 : 0), -3.4), { cor: k % 2 ? undefined : VIVAS[(i + k) % 4] }); }
    for (let i = 0; i < 4; i++) objeto(m, 'pneu', v3(4.6, 0.101 + i * 0.201, 3.5)); objeto(m, 'barril', v3(5.5, 0.401, 3.6), { cor: '#d8432f' });
    new Boneco(m, v3(0.8, 0, 3.2), Math.PI); new Boneco(m, v3(-1.2, 0, 3.5), Math.PI - 0.4); new Boneco(m, v3(3.4, 0, -3.3), 0.2);
    const t = v.torto / 2, carros: Carro[] = [], por = (cor: string, p: V3, g: number, n: number) => { const c = new Carro(m, cor, p, g); c.cinto = !!v.cinto; for (let i = 0; i < n; i++) c.embarcar(new Boneco(m, v3(0, 0, 0)), i); if (v.fogo) m.fogo.por(c.corpo, 'madeira', 0.7); carros.push(c); return c; };
    por('#e0a02c', v3(-5.6, 0.02, v.jeito === 3 ? 0 : t), 0, v.gente);
    if (v.jeito === 0) por('#d8432f', v3(5.6, 0.02, -t), Math.PI, v.gente); else if (v.jeito === 1) por('#d8432f', v3(0.9 - v.torto, 0.02, -3.75 - 0.02), -Math.PI / 2, v.gente); else if (v.jeito === 2) por('#d8432f', v3(1.4, 0.02, -t), 0, v.gente);
    let foi = false;
    return {
      astro: () => v3((carros[0].corpo.p.x + (carros[1] ?? carros[0]).corpo.p.x) / 2, 0.5, (carros[0].corpo.p.z + (carros[1] ?? carros[0]).corpo.p.z) / 2),
      disparar() {
        if (foi) return; foi = true;
        carros.forEach((c, i) => {
          if (v.jeito === 2 && i === 1) { c.freio = 1.5; return; }
          // No cruzamento, o segundo sai mais perto e mais devagar, para os dois chegarem juntos.
          const s = v.jeito === 1 && i === 1 ? v.forca * 0.62 : v.forca; c.corpo.rb.setLinvel(vezes(girar(giroY([0, v.jeito === 1 ? -Math.PI / 2 : Math.PI][i]), v3(1, 0, 0)), s), true); m.reler(c.corpo); c.motor = 2;
        });
      },
      passo() { if (v.fogo) for (const c of carros) if (c.maiorPancada > 5 && c.corpo.brasa && !c.corpo.brasa.ardendo && !c.corpo.brasa.gasto) c.corpo.brasa.calor = 2; },
    };
  },
};
