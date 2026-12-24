import { Boneco } from '../fisica/boneco.ts';
import { Carro } from '../fisica/carro.ts';
import { v3, type V3 } from '../fisica/contas.ts';
import { Estrutura } from '../fisica/estrutura.ts';
import { objeto } from '../fisica/objetos.ts';
import { type Cena, escolha, faixa, maquete, pintura, TINTA as C } from './cena.ts';

const L = 4.4, D = 3, H = 2.3, E = 0.16;
export const PAREDE: Cena = {
  id: 'parede', nome: 'Parede e laje', evento: 'Demolir', foco: v3(0.1, 1.2, 0.4), altura: 6.8, olhar: [0.5, 0.52],
  resumo: 'A casa é feita de pedaços emendados. Tire o apoio e a laje cede aos poucos, com a caixa-d’água em cima.',
  ajustes: [
    escolha('que', 'Quem bate', ['Bola de demolição', 'Carro', 'Bapinho', 'Explosão lá dentro']), faixa('forca', 'Velocidade', 3, 18, 1, 11, ' m/s'), escolha('onde', 'Onde', ['No canto', 'No meio', 'Do lado']),
    faixa('firme', 'Resistência', 0.6, 3, 0.1, 1, '×'), faixa('lado', 'Tamanho dos pedaços', 0.4, 0.9, 0.05, 0.55, ' m'),
  ],
  montar(m, v) {
    maquete(m, 11, 9.5, C.calcada, 0, 1.1); for (let i = -3; i <= 3; i++) pintura(m, C.rejunte, 0.05, 9.5, i * 1.5, 1.1); pintura(m, C.ladrilho, L, D, 0, 0, 0.004);
    const e = new Estrutura(m, v.firme), t = { esp: E, liga: 'tijolo', cor: C.creme, miolo: C.tijolo, lado: v.lado } as const, X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
    const f = D / 2 - E / 2, frente = (x: number, y: number, w: number, h: number, pe: boolean) => e.placa({ ...t, o: v3(x, y, f), u: X, v: Y, w, h, presa: pe ? 'pe' : 'nada' });
    // Frente com porta e janela: três pilares e as vergas por cima.
    frente(-L / 2 + 0.4, H / 2, 0.8, H, true); frente(-0.05, H / 2, 0.7, H, true); frente(L / 2 - 0.4, H / 2, 0.8, H, true);
    frente(-0.9, H - 0.22, 1, 0.44, false); frente(0.85, H - 0.22, 1.1, 0.44, false); frente(0.85, 0.42, 1.1, 0.84, true);
    e.placa({ ...t, o: v3(0, H / 2, -f), u: X, v: Y, w: L, h: H, presa: 'pe' });
    for (const s of [-1, 1]) e.placa({ ...t, o: v3(s * (L / 2 - E / 2), H / 2, 0), u: Z, v: Y, w: D - 2 * E, h: H, presa: 'pe' });
    e.placa({ o: v3(0, H + 0.07, 0), u: X, v: v3(0, 0, -1), w: L + 0.3, h: D + 0.3, esp: 0.14, liga: 'laje', cor: C.concreto, miolo: C.concretoMiolo, presa: 'nada', lado: v.lado * 1.4 });
    e.costurar();
    const tanque = objeto(m, 'caixadagua', v3(-0.9, H + 0.14 + 0.421, -0.3)); e.apoiar(tanque);
    const cadeira = objeto(m, 'cadeira', v3(1.1, H + 0.14 + 0.401, 0.3), { cor: '#f3b92f' }); e.apoiar(cadeira); new Boneco(m, v3(0.4, H + 0.14, 0.4), 0.3);
    e.assentar();
    objeto(m, 'mesa', v3(0.9, 0.361, -0.5)); new Boneco(m, v3(-0.9, 0, -0.3), 0.4); new Boneco(m, v3(3.9, 0, 2.4), -2.2);
    const alvo: V3 = [v3(-L / 2 + 0.35, 1, f), v3(-0.05, 1.1, f), v3(L / 2, 1, 0)][v.onde], lado = v.onde === 2, de = lado ? v3(4.6, 0, 0) : v3(alvo.x, 0, 5);
    const bola = v.que === 0 ? objeto(m, 'bola', v3(de.x, 0.43, de.z), { rapido: true, tipo: 'projetil' }) : null, b = v.que === 2 ? new Boneco(m, de, lado ? -Math.PI / 2 : Math.PI) : null;
    const carro = v.que === 1 ? new Carro(m, '#d8432f', v3(lado ? 4.2 : de.x, 0.02, lado ? 0 : 4.3), lado ? Math.PI : Math.PI / 2) : null; if (carro) carro.embarcar(new Boneco(m, v3(0, 0, 0), 0), 0);
    return {
      astro: () => (carro ? carro.corpo.p : b ? b.centro() : bola?.vivo ? bola.p : v3(0, 1, 0)),
      disparar() {
        const d = lado ? v3(-1, 0, 0) : v3(0, 0, -1), s = v.forca, u = v3(d.x * s, 0, d.z * s);
        if (carro) { carro.corpo.rb.setLinvel(u, true); carro.motor = 3; m.reler(carro.corpo); return; }
        if (v.que === 3) { m.explodir(v3(lado ? 1.7 : alvo.x, 0.6, lado ? 0 : 0.9), 3.4, s * 0.85); return; }
        const caminho = lado ? 2.2 : 3.4; u.y = (alvo.y - 0.45) / (caminho / s) + 4.9 * (caminho / s);
        if (b) { b.soltar(); for (const c of b.lista) { c.rb.setLinvel(u, true); m.reler(c); } } else if (bola) { bola.rb.setLinvel(u, true); m.reler(bola); }
      },
    };
  },
};
