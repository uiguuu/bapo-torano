import type { Camera } from '../../src/cena/camera.ts';
import { CameraAutomatica } from '../../src/jogo/camera-automatica.ts';
import { focos } from '../../src/sim/focos.ts';
import { PEDACOS } from '../../src/sim/vila/regioes.ts';
import { mundoDaVila } from './auditoria-vila.ts';
import { Fiscal } from './fiscal.ts';

/**
 * Rodadas da vila até o fim com o fiscal em cada passo, uma linha por semente. O que ele achar de impossível aparece como ERRO e encerra só aquela semente.
 * node testes/apoio/fiscal-vila.ts 1-30 [de quantas em quantas]
 */
const [faixa = '1-30', pulo = '1'] = process.argv.slice(2), [de, ate = de] = faixa.split('-').map(Number), LIMITE = 900, SALTO = 4;

for (let s = de; s <= ate; s += Number(pulo)) {
  const m = mundoDaVila(s), fiscal = new Fiscal(m), alvo = { x: 0, z: 0, altura: 9 }, antes = { x: 0, z: 0 };
  let aberta = true, golpe = -1, pausa = 0, minuto = 0, carro = 0, trocas = 0, passos = 0, vistas = 0, comBriga = 0, erro = '';
  const falsa = { ritmo: 1, suave: false, focar: (x: number, z: number, altura = 9) => { aberta = false; Object.assign(alvo, { x, z, altura }); }, enquadrar: () => { aberta = true; } };
  const camera = new CameraAutomatica(falsa as unknown as Camera); camera.ligada = true;
  const noQuadro = (i: number) => Math.hypot(m.pessoas[i].x - alvo.x, m.pessoas[i].z - alvo.z) < alvo.altura * 0.7;
  try {
    while (m.fase !== 'fim' && m.t < LIMITE) {
      for (const e of fiscal.passo()) { camera.receber(e); if (e.tipo === 'golpe') golpe = m.t; }
      camera.quadro(m);
      if (m.tPrimeiroGolpe >= 0) {
        passos++; if (Math.hypot(alvo.x - antes.x, alvo.z - antes.z) > SALTO) trocas++;
        const f = m.tick % 30 || aberta ? [] : focos(m); if (f.length) { vistas++; if (f.some((g) => g.some(noQuadro))) comBriga++; }
      }
      antes.x = alvo.x; antes.z = alvo.z;
      if (golpe >= 0 && m.fase === 'confusao') pausa = Math.max(pausa, m.t - golpe);
      if (m.tick === 3600) minuto = m.registro.length;
      for (const c of m.carros) if (c.estado === 'andando') carro = Math.max(carro, c.tBloqueado);
    }
  } catch (e) { erro = ` ERRO ${(e as Error).message}`; }
  const lugares = (m.envolvidosEm.filter((v) => v > 0).length / PEDACOS.length) * 100, travados = new Set(fiscal.travados.map((t) => t.quem)).size;
  console.log(`s${s} ${m.fase === 'fim' ? 'fim' : 'NÃO ACABOU'} ${m.t.toFixed(0)}s envolvidos ${m.pessoas.filter((p) => p.envolvido).length} lugares ${lugares.toFixed(0)}% primeiro minuto ${minuto} pausa ${pausa.toFixed(0)}s recomeços ${m.direcao.vezes ?? 0} carro parado ${carro.toFixed(0)}s trocas ${((trocas / passos) * 3600).toFixed(1)}/min briga no quadro ${((comBriga / vistas) * 100).toFixed(0)}% travados ${travados}${erro}`);
}
