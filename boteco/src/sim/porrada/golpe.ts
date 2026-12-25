import { cosseno, sen } from '../contas.ts';
import { alturaCorpo, consciente, deitado, hostil, noAr, semControle } from '../estados.ts';
import type { Mundo } from '../mundo.ts';
import { ferir, quemEstaNaFrente, violencia } from '../regras/combate.ts';
import { empurrar, largar } from '../regras/corpo.ts';
import { aparar, estaProtegido } from '../regras/defesa.ts';
import { machucar } from '../regras/ferimentos.ts';
import { cansar } from '../regras/ritmo.ts';
import type { Pessoa, TipoObjeto } from '../tipos.ts';
import { angulo, difAng, dist } from '../util.ts';
import { habilidade } from './nivel.ts';
import { type Golpe, GOLPES, JEITOS, PORRADA, tempo } from './tabela.ts';

/** Um golpe do começo ao fim: qual, quando pega, quem desvia e o que vem emendado. */

export const ehGolpe = (a: string): a is Golpe => a in GOLPES;
/** Quem está em cima desta pessoa agora, a poucos passos. */
export const emCima = (m: Mundo, p: Pessoa, raio = 2.2) => {
  let n = 0;
  for (const q of m.pessoas) if (q !== p && q.alvo === p.id && hostil(q) && dist(p, q) < raio && Math.abs(q.y - p.y) < 1) n++;
  return n;
};

/** Primeiro golpe de uma sequência nova. */
export function partirPraCima(m: Mundo, p: Pessoa, q: Pessoa): void {
  const emenda = Math.round(JEITOS[p.temperamento].emenda * habilidade(p).emenda); p.combo = Math.max(1, emenda - m.rng.int(2));
  // Cercado, o primeiro gesto é abrir espaço.
  if (emCima(m, p) >= 2 && m.rng.chance(0.55)) { p.combo = 1; return armar(m, p, q, 'empurrao'); }
  armar(m, p, q, p.combo > 1 ? 'soco' : fechar(m, p));
}

/** O golpe que fecha a sequência depende do temperamento e nunca é o mesmo de agora há pouco, se der para evitar. */
function fechar(m: Mundo, p: Pessoa): Golpe {
  const j = JEITOS[p.temperamento], de = (g: Golpe) => (p.acao === g ? 0.25 : 1);
  return m.rng.peso({
    soco: j.soco * 0.45 * de('soco'), gancho: (j.gancho + p.forca * 0.4) * de('gancho'),
    chute: (j.chute + p.agilidade * 0.2) * de('chute'), empurrao: j.empurrao * 0.55 * de('empurrao')
  }) as Golpe;
}

/** Dois brigões não entram um no outro: quem está colado demais recua meio passo sem parar de bater. */
export function guardarDistancia(p: Pessoa, q: Pessoa): void {
  const d = dist(p, q); if (d >= PORRADA.colado || d < 0.01 || !TROCANDO.has(p.estado) || deitado(q) || noAr(q)) return;
  const k = (PORRADA.colado - d) * 1.6; p.vx += ((p.x - q.x) / d) * k; p.vz += ((p.z - q.z) / d) * k;
}

export function armar(m: Mundo, p: Pessoa, q: Pessoa, acao: Golpe): void {
  if (acao !== 'cadeirada') largar(m, p);
  p.acao = acao; p.dirAlvo = angulo(q.x - p.x, q.z - p.z);
  m.estado(p, 'preparando', tempo(m, GOLPES[acao].preparo));
}

/** O braço, o pé ou a cadeira chegou. */
export function acertar(m: Mundo, p: Pessoa, alvo: Pessoa): void {
  const g = GOLPES[p.acao as Golpe], fx = sen(p.dir), fz = cosseno(p.dir), r = m.rng, pisa = p.acao === 'pisao';
  const v = pisa
    ? (alvo.estado === 'caido' && dist(p, alvo) < g.alcance && m.alcanca(p.x, p.z, alvo.x, alvo.z) ? alvo : null)
    : quemEstaNaFrente(m, p, alvo, fx, fz, g.alcance);
  p.folego = Math.max(0, p.folego - 5 * habilidade(p).cansa); cansar(m, p, PORRADA.gasto);
  p.vx += fx * 1.3; p.vz += fz * 1.3;
  // Negativo só diz ao desenho com que mão foi
  if (!v) {
    m.contagem.errados++; m.evento('errou', p.id, alvo.id, { golpe: p.acao }); violencia(m, p.x, p.z, p.id, alvo.id);
    p.combo = p.combo === 2 ? -2 : 0; m.estado(p, 'golpeando', g.fecha[1]); return;
  }
  if (!pisa && esquivar(m, p, v, fx, fz, g.desvia)) { p.combo = p.combo === 2 ? -2 : 0; m.estado(p, 'golpeando', g.fecha[1] + 0.12); return; }
  m.direcao.golpes++;
  if (!pisa && estaProtegido(m, v, p)) { p.combo = 0; return aparar(m, v, p); }
  m.contagem.golpes++; if (p.acao === 'cadeirada') m.contagem.cadeiradas++;
  const causa = p.acao === 'empurrao' ? 'empurrao' : p.acao === 'cadeirada' ? m.objetos[p.item].tipo : 'golpe',
    dano = (g.dano + p.forca * g.porForca) * r.entre(0.88, 1.12), forca = g.forca * (0.85 + p.forca * 0.35);
  m.evento(
    'golpe', p.id, v.id,
    {
      c: alvo.id, x: v.x - fx * 0.3, y: v.y + (alturaCorpo(v) - v.y) * (p.acao === 'chute' ? 0.45 : pisa ? 0.6 : 0.7),
      z: v.z - fz * 0.3, forca: g.peso, causa, golpe: p.acao, dir: p.dir, credito: p.id
    }
  );
  m.envolver(p.id, 'deu', v.id, p.causa); m.envolver(v.id, 'recebeu', p.id, causa);
  if (pisa) { v.tEstado = Math.min(v.tEstado, Math.max(0, v.dur - 0.45)); }
  cansar(m, v, PORRADA.gasto * 0.6);
  if (!aguentar(m, p, v, dano, fx, fz, forca, causa)) ferir(m, v, p.id, dano, fx, fz, forca, causa, v === alvo ? 0.5 : 0.62);
  if (p.acao === 'empurrao') abrirEspaco(m, p, v, fx, fz);
  p.combo = Math.max(0, p.combo - 1); p.tPerseguindo = 0;
  m.estado(p, 'golpeando', p.combo > 0 ? tempo(m, g.segue) : r.entre(...g.fecha));
}

/** No meio da troca, um soco nem sempre para o outro: dói, mas o golpe dele também sai. De nível alto, às vezes nem um golpe pesado. */
function aguentar(m: Mundo, p: Pessoa, v: Pessoa, dano: number, fx: number, fz: number, forca: number, causa: 'golpe' | 'empurrao' | TipoObjeto): boolean {
  if (!TROCANDO.has(v.estado) || v.vida < 30) return false;
  const h = habilidade(v), soco = p.acao === 'soco' && v.alvo === p.id;
  if (!soco && !h.pesado) return false; // sem sorteio: no nível 1 não há o que decidir
  if (!m.rng.chance(soco ? (PORRADA.aguenta + v.coragem * PORRADA.porCoragem) * h.aguenta : h.pesado)) return false;
  violencia(m, v.x, v.z, p.id, v.id); empurrar(m, v, fx, fz, forca * 0.45 * m.ajustes.forca, p.id); cansar(m, v, PORRADA.gasto);
  machucar(m, v, dano * m.ajustes.forca, causa, p.id); return true;
}
const TROCANDO: ReadonlySet<Pessoa['estado']> = new Set<Pessoa['estado']>(['preparando', 'golpeando', 'rondando', 'perseguindo', 'esquivando']);

/** Empurrão de quem está cercado leva também quem estiver ao lado. */
function abrirEspaco(m: Mundo, p: Pessoa, v: Pessoa, fx: number, fz: number): void {
  if (emCima(m, p) < 2) return;
  for (const q of m.pessoas) {
    if (
      q === p
        || q === v || semControle(q) || noAr(q) || q.sentadoEm >= 0 || dist(p, q) > 1.15 || Math.abs(q.y - p.y) > 0.8
        || !m.alcanca(p.x, p.z, q.x, q.z) || ((q.x - p.x) * fx + (q.z - p.z) * fz) < -0.3
    )
      continue;
    largar(m, q); empurrar(m, q, q.x - p.x, q.z - p.z, 3.2, p.id); m.estado(q, 'cambaleando', 0.35); q.tCambaleou = m.t;
  }
}

/** Viu o golpe vindo e saiu da frente. Depois de uma esquiva, precisa de um tempo para conseguir outra. */
export function esquivar(m: Mundo, p: Pessoa, v: Pessoa, fx: number, fz: number, desvia: number): boolean {
  if (semControle(v) || deitado(v) || noAr(v) || v.sentadoEm >= 0 || v.rodas.em >= 0 || v.item >= 0 || v.carregando >= 0) return false;
  const h = habilidade(v); if (m.t - v.tEsquiva < PORRADA.folga * h.folga) return false;
  if (!h.atento && !hostil(v) && v.estado !== 'reagindo' && v.estado !== 'ofegante') return false; // quem está distraído não vê
  if (
    v.estado === 'preparando'
      || Math.abs(difAng(angulo(p.x - v.x, p.z - v.z), v.dir)) > 1.1
      || !m.rng.chance((PORRADA.esquiva + v.agilidade * PORRADA.porAgilidade) * desvia * h.desvia)
  )
    return false;
  // Para o lado em que há chão e espaço.
  const lado = m.rng.sinal(),
    cabe = (s: number) => {
      const x = v.x + fz * s * 0.8, z = v.z - fx * s * 0.8; return m.passa(v.x, v.z, x, z) && Math.abs(m.chao(x, z) - v.y) < 0.35;
    },
    s = cabe(lado) ? lado : cabe(-lado) ? -lado : 0;
  if (!s) return false;
  v.tEsquiva = m.t; v.kx = fz * s * PORRADA.passoDeLado + fx * 0.8; v.kz = -fx * s * PORRADA.passoDeLado + fz * 0.8; v.empurradoPor = -1;
  if (v.alvo < 0 || !hostil(v)) { v.causa = 'golpe'; v.causadoPor = p.id; }
  v.alvo = p.id; v.ofensa = null; v.rancor.set(p.id, (v.rancor.get(p.id) ?? 0) + 0.3);
  v.queda = s; m.estado(v, 'esquivando', PORRADA.tempo);
  m.contagem.errados++; m.contagem.esquivas++; m.evento('esquivou', v.id, p.id, { golpe: p.acao }); violencia(m, p.x, p.z, p.id, v.id);
  return true;
}

/** O golpe acabou: emenda o próximo ou devolve false para quem decide o que fazer. */
export function emendar(m: Mundo, p: Pessoa, q: Pessoa | null): boolean {
  if (p.combo <= 0 || !q || !ehGolpe(p.acao) || p.acao === 'cadeirada') return false;
  if (!consciente(q) || deitado(q) || noAr(q) || dist(p, q) > 1.5 || !m.alcanca(p.x, p.z, q.x, q.z)) { p.combo = 0; return false; }
  p.vx += sen(p.dir) * 1.6; p.vz += cosseno(p.dir) * 1.6; // acompanha quem recuou
  armar(m, p, q, p.combo > 1 ? 'soco' : fechar(m, p)); return true;
}
