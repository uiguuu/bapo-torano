import { mundoDaVila } from './auditoria-vila.ts';

/** Uma rodada inteira da vila: tempo de cada passo e um resumo da briga. node testes/apoio/medir-vila.ts <semente> [segundos] */
const semente = Number(process.argv[2] ?? 8), ate = Number(process.argv[3] ?? 600) * 60, m = mundoDaVila(semente), tempos: number[] = [], janela: number[] = [];
while (m.tick < ate && m.fase !== 'fim') {
  const t = performance.now(); m.passo(); m.drenar(); const d = performance.now() - t; tempos.push(d); janela.push(d);
  if (m.tick % 1200 === 0) { const j = janela.sort((a, b) => a - b), q = (f: number) => j[Math.floor(j.length * f)].toFixed(1); console.log(`${(m.t).toFixed(0)}s ${m.fase} envolvidos ${m.pessoas.filter((p) => p.envolvido).length} vivos ${m.pessoas.filter((p) => p.estado !== 'morto').length} lugares ${m.envolvidosEm.filter((v) => v > 0).length} p50 ${q(0.5)} p95 ${q(0.95)} max ${q(0.9999)}`); janela.length = 0; }
}
tempos.sort((a, b) => a - b); console.log(`fim ${m.t.toFixed(0)}s ${m.assinatura()} p50 ${tempos[tempos.length >> 1].toFixed(2)} p95 ${tempos[Math.floor(tempos.length * 0.95)].toFixed(2)} p99 ${tempos[Math.floor(tempos.length * 0.99)].toFixed(2)}`, JSON.stringify(m.contagem));
