import { Palco } from '../cena/palco.ts';
import { ligarPonteiro } from '../controles/ponteiro.ts';
import { ligarTeclado } from '../controles/teclado.ts';
import { compararModelos } from '../medicao/comparacao.ts';
import { RelogioGpu } from '../medicao/gpu.ts';
import { medirNoNavegador, respirar } from '../medicao/navegador.ts';
import { type Plano, PLANO_RAPIDO } from '../medicao/plano.ts';
import type { Mundo } from '../sim/mundo.ts';
import { DT } from '../sim/parametros.ts';
import { BOTECO } from '../sim/planta.ts';
import type { Evento } from '../sim/tipos.ts';
import { Diagnostico } from '../ui/diagnostico.ts';
import { $, marcar } from '../ui/dom.ts';
import { Ficha } from '../ui/ficha.ts';
import { mostrarAndamento, mostrarMedidas } from '../ui/medidas.ts';
import { Narracao } from '../ui/narracao.ts';
import { Painel, type Visual } from '../ui/painel.ts';
import { mostrarResumo } from '../ui/resumo.ts';
import { guardarVisual, lerVisual } from './preferencias.ts';
import { escreverEndereco, lerEndereco } from './endereco.ts';
import { Partida, type Rodada } from './partida.ts';
import { Qualidade, Quadros } from './quadros.ts';
import { Som } from './som.ts';

const SILENCIO_DA_BARRA = 3500; // ms sem mexer até a barra ficar discreta
const sortear = () => 1 + Math.floor(Math.random() * 9999);

/** Liga as partes: partida → palco, som e interface; controles → partida e câmera. Regra de jogo nenhuma mora aqui. */
export function iniciarJogo(): void {
  const tela = $<HTMLCanvasElement>('tela'), palco = new Palco(tela, BOTECO), camera = palco.camera, relogioGpu = new RelogioGpu(palco.render.getContext() as WebGL2RenderingContext);
  const som = new Som(), narracao = new Narracao(), diagnostico = new Diagnostico(), quadros = new Quadros(), qualidade = new Qualidade();
  let seguindo = -1, medindo = false;

  const partida = new Partida((e: Evento, m: Mundo) => {
    palco.receber(e, m); som.receber(e); narracao.receber(e, m);
    if (e.tipo === 'fim' && partida.rodada.carga === null) { $('placar').hidden = false; mostrarResultado(); }
  });
  const mostrarResultado = () => mostrarResumo(partida.mundo, { outra, selecionar: (id) => ficha.selecionar(id, partida.mundo) });
  const ficha = new Ficha((id) => palco.selecionar(id));

  // ------------------------------------------------------------- rodada
  function comecar(r: Rodada, valendo: boolean): void {
    partida.comecar(r, valendo); palco.montar(partida.mundo);
    narracao.limpar(); diagnostico.limpar(); painel.mostrar(partida.rodada);
    $('resumo').hidden = $('placar').hidden = true; $<HTMLInputElement>('semente').value = String(r.semente);
    if (ficha.id >= 0) ficha.selecionar(ficha.id, partida.mundo);
    if (r.carga !== null) seguindo = -1;
    pausar(false);
    if (valendo) { try { history.replaceState(null, '', escreverEndereco(partida.rodada)); } catch { /* arquivo local pode recusar */ } }
  }
  const mudar = (r: Partial<Rodada>) => comecar({ ...partida.rodada, ...r }, true);
  const outra = () => mudar({ semente: sortear() });
  function pausar(p: boolean): void { partida.pausada = p; $('pausar').textContent = p ? 'Continuar' : 'Pausar'; $('aviso-pausa').hidden = !p; som.pausar(p); }
  function velocidade(v: number): void { partida.velocidade = v; for (const b of vels) { const sim = Number(b.dataset.vel) === v; b.classList.toggle('ativo', sim); b.setAttribute('aria-pressed', String(sim)); } }

  async function medir(plano: Plano): Promise<Awaited<ReturnType<typeof medirNoNavegador>>> {
    medindo = true; mostrarAndamento('Preparando');
    try { const r = await medirNoNavegador(plano, mostrarAndamento); mostrarMedidas(r); return r; } catch (e) { $('medidas').hidden = true; throw e; } finally { medindo = false; }
  }
  async function comparar(): Promise<Awaited<ReturnType<typeof compararModelos>>> {
    medindo = true;
    try { return await compararModelos(respirar, mostrarAndamento); } finally { medindo = false; $('medidas').hidden = true; }
  }
  const vestir = (v: Visual) => { palco.sangue = v.sangue; palco.trocarModelo(v.facetado ? 'facetado' : 'macio', partida.mundo); };
  const visual = lerVisual();
  const painel = new Painel({ visual: (v) => { vestir(v); guardarVisual(v); }, repetir: (ajustes) => mudar({ ajustes }), carga: (carga) => { mudar({ carga }); enquadrar(); }, medir: () => void medir(PLANO_RAPIDO) }, visual);

  // ------------------------------------------------------------- controles
  const enquadrar = () => { seguindo = -1; camera.enquadrar(); };
  const alternar = (botao: string, janela: string) => { const j = $(janela); j.hidden = !j.hidden; marcar(botao, !j.hidden); };
  const mudarSom = () => { som.silenciar(!som.mudo); marcar('som', !som.mudo); };
  const opcao = (id: string, mudou: (v: boolean) => void) => { const c = $<HTMLInputElement>(id); c.checked = false; c.onchange = () => mudou(c.checked); return () => { c.checked = !c.checked; mudou(c.checked); }; };
  const alternarAjudas = opcao('ver-ajudas', (v) => { palco.ajudas.ligadas = v; }), alternarNarracao = opcao('ver-narracao', (v) => { narracao.ligada = v; });

  $('iniciar').onclick = () => { som.ligar(); $('abertura').hidden = true; $('barra').hidden = false; comecar(partida.rodada, true); tela.focus(); };
  const acoes: Record<string, () => void> = {
    pausar: () => pausar(!partida.pausada), nova: outra, repetir: () => mudar({}), enquadrar, som: mudarSom,
    placar: () => { if ($('placar').hidden) return; if ($('resumo').hidden) mostrarResultado(); else $('resumo').hidden = true; },
    diagnostico: () => alternar('diagnostico', 'diag'), ajustes: () => alternar('ajustes', 'painel'),
  };
  for (const [id, f] of Object.entries(acoes)) $(id).onclick = f;
  const vels = [...document.querySelectorAll<HTMLButtonElement>('[data-vel]')];
  for (const b of vels) b.onclick = () => velocidade(Number(b.dataset.vel));
  velocidade(1);
  const semente = $<HTMLInputElement>('semente');
  semente.onkeydown = (e) => { if (e.key !== 'Enter') return; const n = parseInt(semente.value, 10); if (n >= 0) { mudar({ semente: n }); semente.blur(); } else semente.value = String(partida.rodada.semente); };

  ligarTeclado({
    acoes: { ' ': acoes.pausar, n: acoes.nova, r: acoes.repetir, f: acoes.enquadrar, m: acoes.som, p: acoes.placar, d: acoes.diagnostico, a: acoes.ajustes, v: alternarAjudas, l: alternarNarracao },
    velocidade, ativo: () => partida.valendo && !medindo,
    fechar: () => { ficha.selecionar(-1, partida.mundo); seguindo = -1; $('resumo').hidden = true; },
  });
  ligarPonteiro(tela, camera, {
    clicar: (x, y) => { if (partida.valendo) ficha.selecionar(palco.quemEsta(partida.mundo, x, y), partida.mundo); },
    seguir: () => { seguindo = ficha.id; }, soltar: () => { seguindo = -1; },
  });
  let mexeu = 0;
  for (const t of ['pointermove', 'keydown']) addEventListener(t, () => { mexeu = performance.now(); });

  const redimensionar = () => palco.tamanho(innerWidth, innerHeight, qualidade.proporcao);
  addEventListener('resize', redimensionar); redimensionar();

  // ------------------------------------------------------------- laço
  let antes = performance.now();
  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const real = (agora - antes) / 1000; antes = agora;
    if (medindo) return;
    const dt = Math.min(0.1, Math.max(0, real)), t0 = performance.now();
    const ds = partida.quadro(dt), m = partida.mundo, t1 = performance.now();
    if (seguindo >= 0) camera.seguir(m.pessoas[seguindo].x, m.pessoas[seguindo].z);
    if (diagnostico.aberto) relogioGpu.abrir();
    palco.atualizar(m, partida.fracao, ds); palco.desenhar(m, dt, !partida.pausada);
    relogioGpu.fechar();
    quadros.ritmo(real); quadros.custo(t1 - t0, performance.now() - t1); quadros.placa(relogioGpu.ler());
    if (qualidade.conferir(quadros.exibidos, real)) redimensionar();

    som.quadro(m.fase); narracao.quadro(m, ds); ficha.quadro(m); diagnostico.quadro(m, quadros, palco);
    $('barra').classList.toggle('quieta', partida.valendo && !partida.pausada && agora - mexeu > SILENCIO_DA_BARRA && !$('barra').contains(document.activeElement));
  }

  const inicial = lerEndereco(location.hash);
  comecar({ semente: inicial.semente ?? sortear(), ajustes: inicial.ajustes, carga: inicial.carga }, false);
  vestir(visual);
  requestAnimationFrame(quadro);

  // Gancho para os testes automáticos e para investigar uma rodada pelo console.
  Object.assign(window, { boteco: {
    get mundo() { return partida.mundo; }, partida, palco, quadros, medir, comparar,
    /** Pula para a frente com os efeitos acompanhando. */
    avancar: (s: number) => { for (let i = Math.round(s / DT); i > 0; i--) { partida.passo(); palco.atualizar(partida.mundo, 1, DT); narracao.quadro(partida.mundo, DT); } },
  } });
}
