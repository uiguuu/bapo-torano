import type { Camera } from '../../src/cena/camera.ts';
import { CameraAutomatica } from '../../src/jogo/camera-automatica.ts';
import { focos } from '../../src/sim/focos.ts';
import { mundoDaVila } from './auditoria-vila.ts';

/** Quantas vezes a câmera automática troca de cena e quanto tempo há briga dentro do quadro. node testes/apoio/camera-vila.ts <semente> <segundos> */
const m = mundoDaVila(Number(process.argv[2] ?? 1)), ate = Number(process.argv[3] ?? 120); let alvo = { x: 0, z: 0, altura: 0 }, aberta = true;
const falsa = { ritmo: 1, suave: false, focar: (x: number, z: number, altura = 9) => { aberta = false; alvo = { x, z, altura }; }, enquadrar: () => { aberta = true; } }, c = new CameraAutomatica(falsa as unknown as Camera); c.ligada = true;
let semFoco = 0, largas = 0, perto = 0, trocas = 0, valendo = 0, comBriga = 0, gasto = 0, alturas = 0, antes = alvo; const saltos: number[] = [];
while (m.t < ate && m.fase !== 'fim') {
  m.passo(); for (const e of m.drenar()) c.receber(e);
  const t0 = performance.now(); c.quadro(m); gasto += performance.now() - t0; if (m.tPrimeiroGolpe < 0) { antes = alvo; continue; }
  const d = Math.hypot(alvo.x - antes.x, alvo.z - antes.z); if (d > 4) { trocas++; saltos.push(Math.round(d)); } antes = alvo; valendo++;
  if (m.tick % 30) continue;
  const f = focos(m); if (!f.length) { semFoco++; continue; } if (aberta) { largas++; continue; }
  alturas += alvo.altura; perto++; const d2 = Math.min(...f.flatMap((g) => g.map((i) => Math.hypot(m.pessoas[i].x - alvo.x, m.pessoas[i].z - alvo.z)))); if (d2 < alvo.altura * 0.7) comBriga++; else if (process.argv[4]) console.log(`${m.t.toFixed(1)}s focos ${f.length} o mais perto a ${d2.toFixed(1)} m`);
}
const n = valendo / 60; console.log(`${n.toFixed(0)}s de briga: ${(trocas / n * 60).toFixed(1)} trocas por minuto, de perto há briga no quadro em ${(comBriga / perto * 100).toFixed(0)}% do tempo (mapa inteiro ${(largas / (valendo / 30) * 100).toFixed(0)}%, nenhum foco no bairro ${(semFoco / (valendo / 30) * 100).toFixed(0)}%), altura média ${(alturas / perto).toFixed(1)} m, ${(gasto / m.tick).toFixed(3)} ms por quadro, saltos ${saltos.join(' ')}`);
