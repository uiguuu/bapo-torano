import { cosseno, sen } from '../contas.ts';
import { alturaCorpo, consciente, deitado, noAr } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { DT } from '../parametros.ts';
import { ferir, violencia } from '../regras/combate.ts';
import { largar } from '../regras/corpo.ts';
import { machucar } from '../regras/ferimentos.ts';
import { cairNoChao } from '../regras/quedas.ts';
import { cansar } from '../regras/ritmo.ts';
import type { Pessoa } from '../tipos.ts';
import { angulo, dist, hyp } from '../util.ts';
import { esquivar } from './golpe.ts';
import { habilidade } from './nivel.ts';
import { JEITOS, PORRADA } from './tabela.ts';

/** Voadora: quem vem correndo pula com os dois pés. Se pega, os dois sentem; se erra, quem pulou se esborracha. */
const V = PORRADA.voadora, DURA = 0.46;

export function tentarVoadora(m: Mundo, p: Pessoa, q: Pessoa, d: number): boolean {
  if (
    d < V.de
      || d > V.ate || hyp(p.vx, p.vz) < 1.8 || m.t - p.tSalto < V.espera || p.folego < 25 || p.item >= 0
      || p.rodas.em >= 0 || p.rodas.empurra >= 0 || q.rodas.em >= 0 || q.sentadoEm >= 0 || deitado(q) || noAr(q)
  )
    return false;
  // Só em chão plano e sem nada no caminho: ninguém pula por cima de uma mesa nem para fora do andar.
  for (const f of [0.5, 1, 1.45]) {
    const x = p.x + (q.x - p.x) * f, z = p.z + (q.z - p.z) * f;
    if (Math.abs(m.chao(x, z) - p.y) > 0.3 || !m.alcanca(p.x, p.z, x, z)) return false;
  }
  const meio = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
  if (m.moveisPerto.perto(meio.x, meio.z).some((i) => m.objetos[i].tipo === 'mesa' && dist(m.objetos[i], meio) < d / 2 + 0.2)) return false;
  p.tSalto = m.t; if (!m.rng.chance(JEITOS[p.temperamento].voadora * (0.5 + p.agilidade * 0.6))) return false;
  largar(m, p); const a = angulo(q.x + q.vx * 0.25 - p.x, q.z + q.vz * 0.25 - p.z);
  p.acao = 'voadora'; p.combo = 0; p.dir = p.dirAlvo = a; p.kx = sen(a) * V.embalo; p.kz = cosseno(a) * V.embalo;
  p.vx = sen(a) * 2.6; p.vz = cosseno(a) * 2.6; p.empurradoPor = -1; p.tEmpurrao = -9;
  p.queda = a + Math.PI; p.folego -= 18 * habilidade(p).cansa; cansar(m, p, 0.05); m.contagem.voadoras++; m.estado(p, 'saltando', DURA); return true;
}

/** Um passo no ar. */
export function saltar(m: Mundo, p: Pessoa): void {
  const fx = sen(p.dir), fz = cosseno(p.dir);
  if (p.tEstado > 4 * DT) for (const i of m.gentePerto.perto(p.x, p.z)) {
    const v = m.pessoas[i], d = dist(p, v);
    if (
      v === p
        || !consciente(v) || deitado(v) || noAr(v) || d > 0.86
        || ((v.x - p.x) * fx + (v.z - p.z) * fz) / (d || 1) < 0.45 || !m.alcanca(p.x, p.z, v.x, v.z)
    )
      continue;
    // Só quem subiu de nível sabe sair da frente de uma voadora. Quem saiu não é pego pelo mesmo salto.
    if (habilidade(v).desvia > 1 && (v.tEsquiva >= p.tSalto || esquivar(m, p, v, fx, fz, V.desvia))) continue;
    const alvo = p.alvo; m.contagem.golpes++; m.direcao.golpes++; p.kx *= 0.15; p.kz *= 0.15; p.vx = p.vz = 0; p.tPerseguindo = 0;
    m.evento(
      'golpe', p.id, v.id,
      {
        c: alvo, x: v.x - fx * 0.3, y: v.y + (alturaCorpo(v) - v.y) * 0.65, z: v.z - fz * 0.3, forca: 1.4,
        causa: 'golpe', golpe: 'voadora', dir: p.dir, credito: p.id
      }
    );
    m.envolver(p.id, 'deu', v.id, p.causa); m.envolver(v.id, 'recebeu', p.id, 'golpe');
    ferir(m, v, p.id, V.dano + p.forca * V.porForca, fx, fz, V.forca, 'golpe', 0.6);
    if (m.rng.chance(V.cai)) { p.queda = p.dir + Math.PI; cairNoChao(m, p, 0.75, -1); } else m.estado(p, 'golpeando', 0.55);
    return;
  }
  p.vx = fx * 2.6; p.vz = fz * 2.6; if (p.tEstado < p.dur) return;
  m.contagem.errados++; m.evento('errou', p.id, p.alvo, { golpe: 'voadora' }); violencia(m, p.x, p.z, p.id, p.alvo); p.queda = p.dir + Math.PI; p.vx = p.vz = 0;
  if (machucar(m, p, 3, 'tropeco', -1)) cairNoChao(m, p, 1, -1);
}
