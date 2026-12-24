import { rodadaPadrao } from '../../src/jogo/partida.ts';
import { viaDe, viasDe } from '../../src/sim/ambiente/faixa.ts';
import { Mundo } from '../../src/sim/mundo.ts';
import { DT } from '../../src/sim/parametros.ts';
import { vilaDe } from '../../src/sim/vila/vila.ts';

/** Confere o trânsito das duas avenidas da vila: quantos carros andam em cada uma, voltas, vagas e batidas. Uso: node testes/apoio/transito-vila.ts <semente> <segundos>. */
const [semente = 1, ate = 180] = process.argv.slice(2).map(Number), m = new Mundo(semente, { planta: vilaDe(semente), habitantes: 1000, ajustes: rodadaPadrao('vila', 1).ajustes }), vias = viasDe(m);
const soma = vias.map(() => ({ andando: 0, parado: 0, fora: 0, entradas: 0, bloqueio: 0 })), antes = new Map<number, string>(); let amostras = 0, foraDaRua = 0;
while (m.t < ate) {
  m.passo();
  for (const c of m.carros) { const s = soma[vias.indexOf(viaDe(m, c))]; if (antes.get(c.id) === 'fora' && c.estado === 'andando') s.entradas++; antes.set(c.id, c.estado); s.bloqueio = Math.max(s.bloqueio, c.tBloqueado); }
  if (m.tick % 60) continue;
  amostras++; for (const c of m.carros) { const v = viaDe(m, c), s = soma[vias.indexOf(v)]; if (c.estado === 'andando') { s.andando++; if (Math.abs(c.z - v.pista - 1) > 3.2) foraDaRua++; } else if (c.estado === 'fora') s.fora++; else s.parado++; }
}
for (const [i, s] of soma.entries()) console.log(`avenida ${i + 1}: andando ${(s.andando / amostras).toFixed(1)}, parados ${(s.parado / amostras).toFixed(1)}, fora ${(s.fora / amostras).toFixed(1)}, entradas ${s.entradas}, maior bloqueio ${s.bloqueio.toFixed(0)} s`);
console.log(`carros ${m.carros.length}; andando fora da pista ${foraDaRua}; embarques ${m.contagem.embarques}, fugas de carro ${m.contagem.fugasDeCarro}, desembarques ${m.contagem.desembarques}; passo ${DT.toFixed(4)}`);
