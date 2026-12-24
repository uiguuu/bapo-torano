// Mede os cortes da câmera automática com a briga nova. Uso: node testes/apoio/cortes.ts <v5|v6> <semente...>. Diz o que levou a cada corte e quantas quedas entre andares foram vistas.
import { CameraAutomatica } from '../../src/jogo/camera-automatica.ts';
import { criarMundo, rodadaPadrao } from '../../src/jogo/partida.ts';
import { vaiCair } from '../../src/jogo/queda.ts';
import { LADEIRA_V5, LADEIRA_V6 } from '../../src/sim/perfis.ts';

const [lado = 'v6', ...sementes] = process.argv.slice(2);
for (const s of sementes.map(Number)) {
  let alvo: [number, number] | null = null; const cam = { ritmo: 9, focar: (x: number, z: number) => { alvo = [x, z]; }, enquadrar: () => { alvo = null; } };
  const m = criarMundo({ ...rodadaPadrao('ladeira', s), ajustes: { ...(lado === 'v5' ? LADEIRA_V5 : LADEIRA_V6) } }), a = new CameraAutomatica(cam as never); a.ligada = true; a.limpar(m);
  let antes: [number, number] | null = null; const cortes: string[] = [], ts: number[] = [], quedas = new Map<number, { n: number; viu: number }>();
  while (m.fase !== 'fim' && m.t < 300) {
    m.passo(); for (const e of m.drenar()) a.receber(e); a.quadro(m); const agora = alvo as [number, number] | null;
    if (agora && antes && Math.hypot(agora[0] - antes[0], agora[1] - antes[1]) > 3) { ts.push(m.t); cortes.push(`${m.t.toFixed(1)}${cam.ritmo > 5 ? '↓' : ''}`); } antes = agora ? [...agora] : null;
    for (const p of m.pessoas) if (vaiCair(m, p)) { const q = quedas.get(p.id) ?? { n: 0, viu: 0 }; q.n++; if (agora && Math.hypot(agora[0] - p.x, agora[1] - p.z) < 4.5) q.viu++; quedas.set(p.id, q); }
  }
  const d = ts.slice(1).map((t, i) => t - ts[i]), q = [...quedas.values()];
  console.log(`${lado} ${s}: ${ts.length} cortes em ${m.t.toFixed(0)} s, menor intervalo ${Math.min(...d).toFixed(2)}, abaixo de 1,8 s: ${d.filter((v) => v < 1.79).length}; quedas vistas ${q.filter((x) => x.viu / x.n > 0.6).length} de ${q.length}\n   ${cortes.join(' ')}`);
}
