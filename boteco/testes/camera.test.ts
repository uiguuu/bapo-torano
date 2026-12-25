import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Camera } from '../src/cena/camera.ts';
import { CameraAutomatica } from '../src/jogo/camera-automatica.ts';
import { Queda } from '../src/jogo/queda.ts';
import { criarMundo, rodadaPadrao } from '../src/jogo/partida.ts';
import { doPerfil } from './apoio/perfis.ts';

/** Assiste a uma rodada com a câmera automática e anota cada troca de cena. */
function assistir(semente: number, perfil: 'rapido' | 'intenso', ligada = true) {
  const m = criarMundo({ ...rodadaPadrao('ladeira', semente), ajustes: doPerfil(perfil) }), camera = new Camera(m.planta), auto = new CameraAutomatica(camera); camera.tamanho(1920, 1080);
  const cortes: { t: number; queda: boolean }[] = [], queda = new Queda(); let caindo = false; const alvo = { x: 0, z: 0 }; let tem = false, mortes = 0, vistas = 0; camera.focar = (x, z) => { if (tem && Math.hypot(x - alvo.x, z - alvo.z) > 5) cortes.push({ t: m.t, queda: caindo }); alvo.x = x; alvo.z = z; tem = true; };
  auto.ligada = ligada; auto.limpar(m);
  while (m.fase !== 'fim' && m.t < 400) { m.passo(); for (const e of m.drenar()) { auto.receber(e); if (e.tipo === 'morreu') { mortes++; if (Math.hypot(e.x - alvo.x, e.z - alvo.z) < 6.5) vistas++; } } caindo = queda.olhar(m) !== null; auto.quadro(m); }
  return { m, cortes, mortes, vistas, tem };
}

test('a câmera automática acha a briga, não fica trocando de cena à toa e não muda a rodada', () => {
  for (const [s, perfil] of [[7, 'rapido'], [5, 'intenso'], [2, 'intenso']] as const) {
    const a = assistir(s, perfil), sem = assistir(s, perfil, false);
    assert.equal(a.m.assinatura(), sem.m.assinatura(), 'olhar não pode mudar a rodada'); assert.equal(sem.tem, false, 'desligada, não mexe na câmera'); assert.ok(a.tem);
    // Quem despenca de um andar rouba a cena na hora, e dali a câmera pode voltar logo.
    const intervalos = a.cortes.slice(1).filter((c, i) => !c.queda && !a.cortes[i].queda).map((c) => c.t - a.cortes[a.cortes.indexOf(c) - 1].t);
    assert.ok(intervalos.every((v) => v >= 1.79), `corte em ${Math.min(...intervalos).toFixed(2)} s`);
    console.log(`rodada ${s} ${perfil}: ${a.cortes.length} trocas em ${a.m.t.toFixed(0)} s, viu ${a.vistas} de ${a.mortes} eliminações`);
  }
});

test('na multidão, a câmera não fica presa numa cena que já acabou', () => {
  const m = criarMundo(rodadaPadrao('vila', 1)), camera = new Camera(m.planta), auto = new CameraAutomatica(camera); camera.tamanho(1920, 1080); auto.ligada = true; auto.limpar(m);
  let briga = 0, viu = 0, espera = 0, maior = 0; // aos 36 s a briga que ela mostrava acaba, com outras pelo bairro
  while (m.t < 45) {
    m.passo(); for (const e of m.drenar()) { auto.receber(e); if (e.tipo === 'golpe' || e.tipo === 'impacto' || e.tipo === 'jogou') { briga++; if (camera.ve(e.x, e.y, e.z, 0)) viu++; } }
    auto.quadro(m); camera.quadro(1 / 60, { x: 0, y: 0 });
    if (m.tick % 60 === 0) { espera = briga && !viu ? espera + 1 : viu ? 0 : espera; maior = Math.max(maior, espera); briga = viu = 0; }
  }
  assert.ok(maior <= 3, `${maior} segundos olhando para o vazio`);
});
