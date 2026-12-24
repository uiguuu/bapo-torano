import { Palco } from '../cena/palco.ts';
import { ligarPonteiro } from '../controles/ponteiro.ts';
import { ligarTeclado } from '../controles/teclado.ts';
import { compararModelos } from '../medicao/comparacao.ts';
import { compararEconomia } from '../medicao/economia.ts';
import { RelogioGpu } from '../medicao/gpu.ts';
import { medirNoNavegador, respirar } from '../medicao/navegador.ts';
import { type Plano, PLANO_RAPIDO } from '../medicao/plano.ts';
import { dandoAVolta } from '../sim/volante/lugares.ts';
import type { Mundo } from '../sim/mundo.ts';
import { DT } from '../sim/parametros.ts';
import { doPerfil } from '../sim/perfis.ts';
import { LADEIRA } from '../sim/ladeira/ladeira.ts';
import type { Evento } from '../sim/tipos.ts';
import { DEMONSTRACOES } from './demonstracoes.ts';
import { Achar } from '../ui/achar.ts';
import { Diagnostico } from '../ui/diagnostico.ts';
import { $, marcar } from '../ui/dom.ts';
import { Ficha } from '../ui/ficha.ts';
import { mostrarAndamento, mostrarMedidas } from '../ui/medidas.ts';
import { Ab } from '../ui/ab.ts';
import { Jogadas } from '../ui/jogadas.ts';
import { Momentos } from '../ui/momentos.ts';
import { Narracao } from '../ui/narracao.ts';
import { LUGARES } from '../ui/lugares.ts';
import { type Estilo, Painel, type Visual } from '../ui/painel.ts';
import { Rever } from '../ui/rever.ts';
import { mostrarResumo } from '../ui/resumo.ts';
import { ehOficina, Simples } from '../ui/simples.ts';
import { PainelTurma } from '../ui/turma.ts';
import { eloDe, type Jogada, jogadas } from './cadeia.ts';
import { lerCodigo } from './codigo.ts';
import { Compartilhar } from './compartilhar.ts';
import { ESCOLHIDAS } from './escolhidas.ts';
import { CameraAutomatica } from './camera-automatica.ts';
import { Favoritos } from './favoritos.ts';
import { Lados, primeiroGolpe, type Qual } from './lados.ts';
import { Revisao } from './revisao.ts';
import { guardarVisual, lerVisual } from './preferencias.ts';
import { caber, escreverEndereco, lerEndereco } from './endereco.ts';
import { LOTACAO, type Mapa, Partida, type Rodada, rodadaPadrao } from './partida.ts';
import { Qualidade, Quadros } from './quadros.ts';
import { Som } from './som.ts';
import { Turma } from './turma.ts';

const ANTES_DA_BRIGA = 3; // segundos
const SILENCIO_DA_BARRA = 3500; // ms sem mexer até a barra ficar discreta
const sortear = () => 1 + Math.floor(Math.random() * 9999);

/** Liga as partes: partida → palco, som e interface; controles → partida e câmera. Regra de jogo nenhuma mora aqui. */
export function iniciarJogo(): void {
  const tela = $<HTMLCanvasElement>('tela'), palco = new Palco(tela, LADEIRA), camera = palco.camera, relogioGpu = new RelogioGpu(palco.render.getContext() as WebGL2RenderingContext);
  const som = new Som(), narracao = new Narracao(), diagnostico = new Diagnostico((t) => { mostrarRever(true); revisao.irPara(Math.max(0, t - 0.8)); }), quadros = new Quadros(), qualidade = new Qualidade();
  const automatica = new CameraAutomatica(camera); palco.aoBater = (x, z, f) => som.lataria(f, camera.ouvir(x, z));
  let seguindo = -1, medindo = false;
  const oficina = ehOficina(location.search); document.body.classList.toggle('oficina', oficina);

  const partida = new Partida({ acontecer: (e: Evento, m: Mundo) => {
    palco.receber(e, m); automatica.receber(e); som.receber(e, camera.ouvir(e.x, e.z)); narracao.receber(e, m);
    if (e.tipo === 'fim') somar(m);
    if (e.tipo === 'fim' && partida.rodada.mapa !== 'patio') { $('placar').hidden = false; if (!revisao.repetindo) mostrarResultado(); }
  }, chegar: (m) => { // depois de pular no tempo
    palco.assentar(m, partida.cronica.eventos); automatica.limpar(m); somar(m); narracao.limpar(); diagnostico.limpar(); $('resumo').hidden = true; $('placar').hidden = m.fase !== 'fim' || partida.rodada.mapa === 'patio';
    compartilhar.conferir(m);
  } });
  const mostrarResultado = () => mostrarResumo(partida.mundo, { outra, selecionar: (id) => ficha.selecionar(id, partida.mundo), curto: !oficina });
  const ficha = new Ficha((id) => palco.selecionar(id), () => { cameraAuto(false); seguindo = ficha.id; });
  const revisao = new Revisao(partida, camera, { pausar: (p) => pausar(p), velocidade: (v) => velocidade(v) });

  // ------------------------------------------------------------- rodada
  function comecar(r: Rodada, valendo: boolean): void {
    partida.comecar(r, valendo); turma.nomear(partida.mundo); revisao.limpar(); compartilhar.esquecer(); palco.montar(partida.mundo); automatica.limpar(partida.mundo);
    narracao.limpar(); diagnostico.limpar(); painel.mostrar(partida.rodada); ab.mostrar(partida.rodada.ajustes);
    $('resumo').hidden = $('placar').hidden = $('recado').hidden = true; $<HTMLInputElement>('semente').value = String(r.semente);
    if (ficha.id >= 0) ficha.selecionar(oficina ? ficha.id : -1, partida.mundo);
    if (!oficina && valendo) cameraAuto(true); // o jogo se mostra sozinho; quem mexer na câmera assume até a próxima rodada
    if (partida.mundo.pessoas.length <= seguindo) seguindo = -1;
    $('abertura-t').textContent = `Está tudo tranquilo ${LUGARES[r.mapa].onde}. Por enquanto.`; $('outro-lugar').textContent = LUGARES[r.mapa].convite;
    $('provocada').hidden = !r.ensaio; quadroJogadas.limpar(); pausar(false);
    if (valendo) { try { history.replaceState(null, '', escreverEndereco(partida.rodada)); } catch { /* arquivo local pode recusar */ } }
  }
  let sumir = 0;
  function recado(t: string): void { const r = $('recado'); r.textContent = t; r.hidden = false; clearTimeout(sumir); sumir = window.setTimeout(() => { r.hidden = true; }, 6500); }
  const compartilhar = new Compartilhar({ estado: () => partida, recado, mostrar: (c) => { $<HTMLInputElement>('codigo').value = c; if ($('momentos').hidden) acoes.momentos(); $<HTMLInputElement>('codigo').select(); },
    abrir: (r, t, olhar) => { som.ligar(); $('abertura').hidden = true; $('barra').hidden = false; simples?.comecar(); comecar(r, true); if (olhar) { seguindo = -1; cameraAuto(olhar === 'auto'); if (olhar !== 'auto') camera.focar(olhar.x, olhar.z, olhar.altura); } if (t) { if (oficina) mostrarRever(true); revisao.irPara(t); } } });
  const codigo = () => compartilhar.codigo(), abrirCodigo = (c: string) => compartilhar.abrir(c), copiar = () => compartilhar.copiar();
  const irPara = (mapa: Mapa) => { comecar(rodadaPadrao(mapa, partida.rodada.semente), partida.valendo); enquadrar(); };
  const mudar = (r: Partial<Rodada>) => comecar({ ...partida.rodada, ...r }, true);
  /** Vai para pouco antes do primeiro golpe. */
  function ateABriga(): void {
    const t = primeiroGolpe(partida.rodada);
    if (t === null) recado('Nesta rodada ninguém briga.'); else { if (revisao.repetindo) revisao.sair(); revisao.irPara(Math.max(0, t - ANTES_DA_BRIGA)); }
  }
  /** Mesma rodada do outro jeito. Se a briga já tinha começado, cai direto no começo dela. */
  function usarLado(q: Qual): void {
    const l = lados.lados[q], brigou = partida.mundo.tPrimeiroGolpe >= 0;
    mudar({ ajustes: { ...l.ajustes } }); if (brigou) ateABriga(); recado(`${q.toUpperCase()}: ${l.nome}`);
  }
  const quadroJogadas = new Jogadas({ lista: () => jogadas(partida.cronica.eventos), elo: eloDe, repetindo: () => revisao.repetindo, repetir: (j: Jogada) => { cameraAuto(false); seguindo = -1; revisao.repetirJogada(j); } });
  /** No jogo simples o bairro enche conforme a lista de nomes. */
  const gente = (): Partial<Rodada> => { const { mapa } = partida.rodada; return oficina || mapa === 'patio' ? {} : { moradores: caber(mapa, Math.max(LOTACAO[mapa].padrao, turma.nomes.length)) }; };
  const outra = () => mudar({ semente: sortear(), ensaio: null, ...gente() });
  function pausar(p: boolean): void { partida.pausada = p; $('pausar').textContent = p ? 'Continuar' : 'Pausar'; $('aviso-pausa').hidden = !p; som.pausar(p); }
  function velocidade(v: number): void { partida.velocidade = v; for (const b of vels) { const sim = Number(b.dataset.vel) === v; b.classList.toggle('ativo', sim); b.setAttribute('aria-pressed', String(sim)); } }

  async function medir(plano: Plano): Promise<Awaited<ReturnType<typeof medirNoNavegador>>> {
    medindo = true; mostrarAndamento('Preparando');
    try { const r = await medirNoNavegador(plano, mostrarAndamento); mostrarMedidas(r); return r; } catch (e) { $('medidas').hidden = true; throw e; } finally { medindo = false; }
  }
  async function comparar(oque: 'modelos' | 'economia' = 'modelos'): Promise<unknown> {
    medindo = true;
    try { return await (oque === 'economia' ? compararEconomia : compararModelos)(respirar, mostrarAndamento); } finally { medindo = false; $('medidas').hidden = true; }
  }
  const vestir = (v: Visual) => { palco.sangue = v.sangue; palco.poucosQuadros = v.poucos; palco.impulso.intensidade = v.impulso; palco.grossura = v.estilo === 'original' ? null : v.estilo; if (v.estilo !== 'original') ultimoPixel = v.estilo; redimensionar(); palco.trocarModelo(v.facetado ? 'facetado' : 'macio', partida.mundo); };
  let gaveta: Storage | null = null; try { gaveta = localStorage; } catch { /* navegador sem armazenamento */ }
  const lados = new Lados(gaveta), ab = new Ab(lados, { usar: usarLado, atuais: () => partida.rodada.ajustes, mudou: () => ab.mostrar(partida.rodada.ajustes) });
  const turma = new Turma(gaveta), painelTurma = new PainelTurma(turma, () => mudar({}), !oficina), somar = (m: Mundo) => { if (partida.valendo && turma.registrar(partida.rodada, m)) painelTurma.mostrar(); };
  /** Só a cena, para gravar. O resultado e a narração continuam aparecendo. */
  const limpar = (v: boolean) => { document.body.classList.toggle('limpo', v); if (v) recado('A tecla H traz os controles de volta.'); };
  const visual = lerVisual(gaveta, matchMedia('(prefers-reduced-motion: reduce)').matches); let ultimoPixel: Estilo = 'medio';
  const painel = new Painel({ visual: (v) => { vestir(v); guardarVisual(gaveta, v); }, repetir: mudar, lugar: irPara, medir: () => void medir(PLANO_RAPIDO) }, visual);

  // ------------------------------------------------------------- controles
  /** Quem mexe na câmera assume o controle; a automática só volta quando pedirem. */
  const cameraAuto = (v: boolean) => { if (v) seguindo = -1; automatica.ligada = v; marcar('camera-auto', v); };
  const enquadrar = () => { cameraAuto(false); seguindo = -1; camera.enquadrar(); };
  const alternar = (botao: string, janela: string, aberta = !!$(janela).hidden) => { $(janela).hidden = !aberta; marcar(botao, aberta); };
  const mostrarRever = (v: boolean) => { alternar('revisar', 'rever', v); document.body.classList.toggle('revendo', v); };
  const silenciar = (v: boolean) => { som.silenciar(v); marcar('som', !v); $<HTMLInputElement>('op-som').checked = !v; }, mudarSom = () => silenciar(!som.mudo);
  const simples = oficina ? null : new Simples(turma, { silenciar, mudo: () => som.mudo, guardarNomes: () => painelTurma.usar() });
  const opcao = (id: string, mudou: (v: boolean) => void) => { const c = $<HTMLInputElement>(id); c.checked = false; c.onchange = () => mudou(c.checked); return () => { c.checked = !c.checked; mudou(c.checked); }; };
  const alternarAjudas = opcao('ver-ajudas', (v) => { palco.ajudas.ligadas = v; }), alternarNarracao = opcao('ver-narracao', (v) => { narracao.ligada = v; });

  $('iniciar').onclick = () => { som.ligar(); $('abertura').hidden = true; $('barra').hidden = false; simples?.comecar(); comecar({ ...partida.rodada, ...gente() }, true); tela.focus(); };
  $('outro-lugar').onclick = () => irPara(LUGARES[partida.rodada.mapa].outro);
  const acoes: Record<string, () => void> = {
    pausar: () => pausar(!partida.pausada), nova: outra, repetir: () => mudar({}), enquadrar, som: mudarSom,
    placar: () => { if ($('placar').hidden) return; if ($('resumo').hidden) mostrarResultado(); else $('resumo').hidden = true; },
    diagnostico: () => { alternar('ver-jogadas', 'jogadas', false); alternar('diagnostico', 'diag'); }, 'ver-jogadas': () => { alternar('diagnostico', 'diag', false); alternar('ver-jogadas', 'jogadas'); },
    ajustes: () => { alternar('ver-momentos', 'momentos', false); alternar('ajustes', 'painel'); }, momentos: () => { alternar('ajustes', 'painel', false); alternar('ver-momentos', 'momentos'); },
    'camera-auto': () => { cameraAuto(!automatica.ligada); }, revisar: () => mostrarRever(!!$('rever').hidden), procurar: () => achar.alternar(), 'limpar-tela': () => limpar(!document.body.classList.contains('limpo')), 'ate-a-briga': ateABriga,
  };
  for (const [id, f] of Object.entries(acoes)) $(id === 'momentos' ? 'ver-momentos' : id).onclick = f;
  const rever = new Rever(revisao, () => void copiar());
  const achar = new Achar(() => partida.mundo, (id) => { cameraAuto(false); ficha.selecionar(id, partida.mundo); seguindo = id; });
  new Momentos(new Favoritos(gaveta), ESCOLHIDAS, { codigo, abrir: abrirCodigo, copiar: () => void copiar(), demonstrar: (e) => { comecar({ ...rodadaPadrao('ladeira', DEMONSTRACOES[e].semente), ajustes: doPerfil(DEMONSTRACOES[e].perfil), ensaio: e }, true); if (!automatica.ligada) cameraAuto(true); alternar('ver-momentos', 'momentos', false); } });
  const vels = [...document.querySelectorAll<HTMLButtonElement>('[data-vel]')];
  for (const b of vels) b.onclick = () => velocidade(Number(b.dataset.vel));
  velocidade(1);
  const semente = $<HTMLInputElement>('semente');
  semente.onkeydown = (e) => { if (e.key !== 'Enter') return; const n = parseInt(semente.value, 10); if (n >= 0) { mudar({ semente: n }); semente.blur(); } else semente.value = String(partida.rodada.semente); };

  ligarTeclado({
    acoes: !oficina ? { ' ': acoes.pausar, n: outra, m: mudarSom } : { ' ': acoes.pausar, n: acoes.nova, r: acoes.repetir, f: acoes.enquadrar, m: acoes.som, c: acoes['camera-auto'], p: acoes.placar, d: acoes.diagnostico, a: acoes.ajustes, e: acoes.revisar, b: acoes.procurar, j: ateABriga, h: acoes['limpar-tela'], x: () => usarLado(lados.valendo(partida.rodada.ajustes) === 'a' ? 'b' : 'a'), g: acoes.momentos, k: acoes['ver-jogadas'], t: () => revisao.repetirLance(),
      arrowleft: () => { mostrarRever(true); revisao.pular(-10); }, arrowright: () => { if (!$('rever').hidden) revisao.pular(10); }, ',': () => revisao.passo(-1), '.': () => revisao.passo(1), pageup: () => revisao.saltar(-1), pagedown: () => revisao.saltar(1), o: () => painel.estilo(palco.grossura ? 'original' : ultimoPixel), v: alternarAjudas, l: alternarNarracao },
    velocidade: (v) => { if (oficina) velocidade(v); }, ativo: () => partida.valendo && !medindo,
    fechar: () => { limpar(false); simples?.opcoes(false); ficha.selecionar(-1, partida.mundo); seguindo = -1; $('resumo').hidden = $('achar').hidden = true; revisao.sair(); },
  });
  ligarPonteiro(tela, camera, {
    clicar: (x, y) => { if (partida.valendo) ficha.selecionar(palco.quemEsta(partida.mundo, x, y), partida.mundo); },
    seguir: () => { cameraAuto(false); seguindo = ficha.id; }, soltar: () => { cameraAuto(false); seguindo = -1; }, aproximou: () => { if (automatica.ligada) cameraAuto(false); },
  });
  // As janelas param em cima das barras, que mudam de altura conforme a largura da tela.
  const medirBarras = () => { const a = $('barra').offsetHeight || 52, c = $('rever').offsetHeight, r = document.documentElement.style; r.setProperty('--sobre-barra', `${a + 22}px`); r.setProperty('--piso', `${a + 26 + (c ? c + 8 : 0)}px`); };
  const olheiro = new ResizeObserver(medirBarras); olheiro.observe($('barra')); olheiro.observe($('rever'));
  let mexeu = 0;
  for (const t of ['pointermove', 'keydown']) addEventListener(t, () => { mexeu = performance.now(); });

  const redimensionar = () => palco.tamanho(innerWidth, innerHeight, palco.grossura ? devicePixelRatio || 1 : qualidade.proporcao);
  addEventListener('resize', redimensionar); redimensionar();

  // ------------------------------------------------------------- laço
  let antes = performance.now(), esperando = 0;
  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const real = (agora - antes) / 1000; antes = agora;
    if (medindo) return;
    const dt = Math.min(0.1, Math.max(0, real)), t0 = performance.now();
    const ds = partida.quadro(dt), m = partida.mundo, t1 = performance.now(), busca = partida.procurando;
    esperando = busca ? esperando + real : 0; $('buscando').hidden = esperando < 0.25;
    if (busca) { $('buscando').textContent = `Refazendo a rodada: ${Math.round(partida.andamento * 100)}%`; palco.desenhar(dt); return; }
    revisao.quadro();
    if (!revisao.repetindo) automatica.quadro(m);
    if (seguindo >= m.pessoas.length) seguindo = -1; // os bombeiros somem quando a rodada volta para antes deles
    if (seguindo >= 0 && !dandoAVolta(m, m.pessoas[seguindo])) { const p = m.pessoas[seguindo], k = partida.fracao; camera.seguir(p.px + (p.x - p.px) * k, p.pz + (p.z - p.pz) * k, p.py + (p.y - p.py) * k); }
    if (diagnostico.aberto) relogioGpu.abrir();
    palco.atualizar(m, partida.fracao, ds); palco.desenhar(dt);
    relogioGpu.fechar();
    quadros.ritmo(real); quadros.custo(t1 - t0, performance.now() - t1); quadros.placa(relogioGpu.ler());
    if (qualidade.conferir(quadros.exibidos, real)) redimensionar();

    som.quadro(m.fase); narracao.quadro(m, ds); ficha.quadro(m); diagnostico.quadro(m, quadros, palco, partida.cronica.eventos); rever.quadro(m); quadroJogadas.quadro(m);
    const quieto = partida.valendo && !partida.pausada && agora - mexeu > SILENCIO_DA_BARRA;
    if (simples) simples.quadro(quieto); else $('barra').classList.toggle('quieta', quieto && !$('barra').contains(document.activeElement));
  }

  const inicial = lerEndereco(location.hash);
  comecar({ ...inicial.rodada, semente: inicial.rodada.semente ?? sortear() }, false);
  vestir(visual);
  if (inicial.t || /conf=/.test(location.hash)) $('iniciar').onclick = () => { abrirCodigo(location.href); tela.focus(); };
  addEventListener('hashchange', () => { if (lerCodigo(location.href)) abrirCodigo(location.href); });
  requestAnimationFrame(quadro);

  // Gancho para os testes automáticos e para investigar uma rodada pelo console.
  Object.assign(window, { boteco: {
    get mundo() { return partida.mundo; }, partida, palco, quadros, revisao, medir, comparar, codigo, abrirCodigo,
    /** Pula para a frente com os efeitos acompanhando. */
    avancar: (s: number) => { for (let i = Math.round(s / DT); i > 0; i--) { partida.passo(); palco.atualizar(partida.mundo, 1, DT); narracao.quadro(partida.mundo, DT); } },
  } });
}
