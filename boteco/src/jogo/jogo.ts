import { Palco, ULTIMO_ALIVIO } from '../cena/palco.ts';
import { Estudio, type Foto } from '../cena/retrato.ts';
import { ligarPonteiro } from '../controles/ponteiro.ts';
import { ligarTeclado } from '../controles/teclado.ts';
import { compararModelos } from '../medicao/comparacao.ts';
import { compararEconomia } from '../medicao/economia.ts';
import { medirNoNavegador, respirar } from '../medicao/navegador.ts';
import type { Plano } from '../medicao/plano.ts';
import { dandoAVolta } from '../sim/volante/lugares.ts';
import type { Mundo } from '../sim/mundo.ts';
import { DT } from '../sim/parametros.ts';
import { LADEIRA } from '../sim/ladeira/ladeira.ts';
import type { Evento } from '../sim/tipos.ts';
import { Achar } from '../ui/achar.ts';
import { $, marcar } from '../ui/dom.ts';
import { Ficha } from '../ui/ficha.ts';
import { Opcoes } from '../ui/opcoes.ts';
import { ligarFundos } from '../ui/telas/fundo.ts';
import { Resultado } from '../ui/telas/resultado.ts';
import { PainelTurma } from '../ui/turma.ts';
import { CameraAutomatica } from './camera-automatica.ts';
import { guardarVisual, lerVisual } from './preferencias.ts';
import type { Entrada } from './entrada.ts';
import { caber, escreverEndereco, lerEndereco, type Pedido, pedidoCompleto } from './endereco.ts';
import { LOTACAO, Partida, plantar, type Rodada } from './partida.ts';
import { Folego } from './folego.ts';
import { Cadencia, type LimiteFps } from './quadros.ts';
import { Som } from './som.ts';
import { Turma } from './turma.ts';

/** O que se vê atrás da placa do início: as mesas do bar. */
const MESAS = { x: 4.2, z: -5, altura: 15.5 };
const SILENCIO_DA_BARRA = 3500; // ms sem mexer até a barra sumir
const sortear = () => 1 + Math.floor(Math.random() * 9999);

/**
 * Liga as partes: partida → palco, som e interface; controles → partida e câmera. Regra de jogo nenhuma mora aqui.
 * A tela inicial já está na frente. O que é pesado vem em fatias, e só no fim Começar passa a valer na hora.
 */
export async function iniciarJogo(entrada: Entrada): Promise<void> {
  const tela = $<HTMLCanvasElement>('tela'), { folga } = entrada, endereco = location.hash, inicial = lerEndereco(endereco);
  const som = new Som(), cadencia = new Cadencia(), folego = new Folego(ULTIMO_ALIVIO);
  let seguindo = -1, medindo = false;
  let gaveta: Storage | null = null; try { gaveta = localStorage; } catch { /* navegador sem armazenamento */ }

  const partida = new Partida({ acontecer: (e: Evento, m: Mundo) => {
    palco.receber(e, m); automatica.receber(e); som.receber(e, camera.ouvir(e.x, e.z));
    if (e.tipo === 'fim') somar(m);
    if (e.tipo === 'fim' && partida.rodada.mapa !== 'patio') { $('placar').hidden = false; opcoes.abrir(false); $('achar').hidden = true; resultado.mostrar(m); automatica.noFim(m); }
  }, chegar: (m) => { // depois de pular no tempo
    palco.assentar(m, partida.cronica.eventos); automatica.limpar(m); somar(m); resultado.fechar(); $('placar').hidden = m.fase !== 'fim' || partida.rodada.mapa === 'patio';
  } });
  partida.rodada = { ...inicial.rodada, semente: inicial.rodada.semente ?? sortear() };
  let estudio: Estudio | null = null; const foto = (f: Foto) => estudio!.foto(f);
  /** Mostra quem é e vai atrás, como quem procura pelo nome. */
  const irAte = (id: number) => { cameraAuto(false); ficha.selecionar(id, partida.mundo); seguindo = id; };
  const resultado = new Resultado({ outra: () => outra(), selecionar: irAte, fechou: () => automatica.noFim(null), foto });
  const ficha = new Ficha((id) => palco.selecionar(id), () => { cameraAuto(false); seguindo = ficha.id; });
  const turma = new Turma(gaveta), painelTurma = new PainelTurma(turma, () => LOTACAO[partida.rodada.mapa].max), somar = (m: Mundo) => { if (partida.valendo && turma.registrar(partida.rodada, m)) painelTurma.mostrar(); };

  // ------------------------------------------------------------- rodada
  function comecar(r: Rodada, valendo: boolean): void {
    const outroMapa = r.mapa !== partida.rodada.mapa; partida.comecar(r, valendo); if (outroMapa) painelTurma.avisar(); arrumar(valendo);
    if (valendo) { try { history.replaceState(null, '', escreverEndereco(partida.rodada)); } catch { /* arquivo local pode recusar */ } }
  }
  /** Põe em cena o mundo que a partida acabou de criar. */
  function arrumar(valendo: boolean): void {
    turma.nomear(partida.mundo); palco.montar(partida.mundo); automatica.limpar(partida.mundo);
    resultado.fechar(); $('placar').hidden = true;
    if (ficha.id >= 0) ficha.selecionar(-1, partida.mundo);
    if (valendo) cameraAuto(true); // o jogo se mostra sozinho; quem mexer na câmera assume até a próxima rodada
    if (partida.mundo.pessoas.length <= seguindo) seguindo = -1;
    pausar(false); folego.esperar();
  }
  const mudar = (r: Partial<Rodada>) => comecar({ ...partida.rodada, ...r }, true);
  /** O bairro enche conforme a lista de nomes. */
  const encher = (moradores: number): Partial<Rodada> => { const { mapa } = partida.rodada; return mapa === 'patio' ? {} : { moradores: caber(mapa, Math.max(moradores, turma.nomes.length)) }; };
  const outra = () => mudar({ semente: sortear(), ensaio: null, ...encher(LOTACAO[partida.rodada.mapa].padrao) });
  function pausar(p: boolean): void { partida.pausada = p; $('pausar').textContent = p ? 'Continuar' : 'Pausar'; $('aviso-pausa').hidden = !p; som.pausar(p); }
  const entrar = () => { som.ligar(); $('abertura').hidden = true; $('barra').hidden = false; opcoes.comecar(); camera.enquadrar(); };
  const irPara = (t: number) => partida.irPara(Math.round(t / DT));
  /** Abre exatamente a rodada de um endereço e vai até o instante e o enquadramento pedidos, se houver. */
  function abrir({ rodada, t, olhar }: Pedido): void {
    entrar(); comecar({ ...rodada, semente: rodada.semente ?? sortear() }, true);
    if (olhar) { seguindo = -1; cameraAuto(olhar === 'auto'); if (olhar !== 'auto') camera.focar(olhar.x, olhar.z, olhar.altura); }
    if (t) irPara(t);
  }

  // ------------------------------------------------------------- controles
  /** Quem mexe na câmera assume o controle; a automática só volta quando pedirem. */
  const cameraAuto = (v: boolean) => { if (v) seguindo = -1; automatica.ligada = v; marcar('camera-auto', v); };
  const visual = lerVisual(gaveta, matchMedia('(prefers-reduced-motion: reduce)').matches);
  cadencia.limite = visual.fps;
  const opcoes = new Opcoes({
    silenciar: (v) => som.silenciar(v), mudo: () => som.mudo, guardarNomes: painelTurma.usar,
    sangue: () => palco.sangue, mudarSangue: (v) => { palco.sangue = visual.sangue = v; guardarVisual(gaveta, visual); },
    fps: () => cadencia.limite, mudarFps: (v) => { cadencia.limite = visual.fps = v as LimiteFps; guardarVisual(gaveta, visual); },
  });
  const achar = new Achar(() => partida.mundo, irAte);
  const alternarPausa = () => pausar(!partida.pausada);

  $('pausar').onclick = alternarPausa; $('nova').onclick = outra; $('procurar').onclick = () => { opcoes.abrir(false); achar.alternar(); };
  $('camera-auto').onclick = () => cameraAuto(!automatica.ligada);
  $('placar').onclick = () => { if (resultado.aberto) resultado.fechar(); else resultado.mostrar(partida.mundo); };

  ligarTeclado({
    acoes: { ' ': alternarPausa, n: outra, m: () => opcoes.silenciar(!som.mudo) }, ativo: () => partida.valendo && !medindo,
    fechar: () => { opcoes.abrir(false); ficha.selecionar(-1, partida.mundo); seguindo = -1; resultado.fechar(); $('achar').hidden = true; },
  });
  // As janelas param em cima da barra, que muda de altura conforme a largura da tela.
  new ResizeObserver(() => document.documentElement.style.setProperty('--piso', `${($('barra').offsetHeight || 52) + 26}px`)).observe($('barra'));
  let mexeu = 0;
  for (const t of ['pointermove', 'keydown']) addEventListener(t, () => { mexeu = performance.now(); });

  entrada.aoArrumar = (g) => { estudio?.esquecer(); resultado.redesenhar(g); }; resultado.redesenhar(entrada.grade); ligarFundos(); await folga();

  // ------------------------------------------------------------- cena, por trás da tela inicial
  const palco = new Palco(tela, LADEIRA), { camera } = palco, automatica = new CameraAutomatica(camera);
  palco.aoBater = (x, z, f) => som.lataria(f, camera.ouvir(x, z)); palco.sangue = visual.sangue; palco.impulso.intensidade = visual.impulso; palco.grossura = 'medio';
  const redimensionar = () => palco.tamanho(innerWidth, innerHeight, palco.grossura ? devicePixelRatio || 1 : Math.min(2, devicePixelRatio || 1));
  addEventListener('resize', redimensionar); redimensionar(); estudio = new Estudio(palco.render); await folga();
  entrada.porBapinho(foto); await folga();
  ligarPonteiro(tela, camera, {
    clicar: (x, y) => { if (partida.valendo) ficha.selecionar(palco.quemEsta(partida.mundo, x, y), partida.mundo); },
    seguir: () => { cameraAuto(false); seguindo = ficha.id; }, soltar: () => { cameraAuto(false); seguindo = -1; }, aproximou: () => { if (automatica.ligada) cameraAuto(false); },
  });
  plantar(partida.rodada); await folga(); partida.comecar(partida.rodada, false); await folga();
  await palco.adiantar(partida.mundo.planta, folga); await folga();
  arrumar(false); if (partida.rodada.mapa === 'ladeira') camera.focar(MESAS.x, MESAS.z, MESAS.altura); await folga(); // o bar em primeiro plano atrás da placa
  await palco.aquecer(folga);

  // ------------------------------------------------------------- laço
  let antes = performance.now(), esperando = 0;
  function quadro(agora: number): void {
    requestAnimationFrame(quadro); if (!medindo && !cadencia.chegou(agora)) return;
    const real = (agora - antes) / 1000; antes = agora;
    if (medindo) return folego.esperar();
    const dt = Math.min(0.1, Math.max(0, real)), ds = partida.quadro(dt), m = partida.mundo, busca = partida.procurando;
    esperando = busca ? esperando + real : 0; $('buscando').hidden = esperando < 0.25;
    if (busca) { $('buscando').textContent = `Refazendo a rodada: ${Math.round(partida.andamento * 100)}%`; palco.desenhar(dt); folego.esperar(); return; }
    automatica.quadro(m);
    if (seguindo >= m.pessoas.length) seguindo = -1; // os bombeiros somem quando a rodada volta para antes deles
    if (seguindo >= 0 && !dandoAVolta(m, m.pessoas[seguindo])) { const p = m.pessoas[seguindo], k = partida.fracao; camera.seguir(p.px + (p.x - p.px) * k, p.pz + (p.z - p.pz) * k, p.py + (p.y - p.py) * k); }
    palco.atualizar(m, partida.fracao, ds); palco.desenhar(dt);
    if (!partida.valendo || partida.pausada || document.hidden) folego.esperar(); else if (folego.quadro(real, cadencia.alvo)) palco.aliviar(folego.nivel);
    som.quadro(m.fase); ficha.quadro(m); opcoes.quadro(partida.valendo && !partida.pausada && agora - mexeu > SILENCIO_DA_BARRA);
  }

  requestAnimationFrame(quadro); await folga(); // o primeiro quadro, o mais demorado, também sai antes de liberar o botão

  /** Mede com o jogo parado. Só os testes chamam. */
  const parado = async <R>(f: () => Promise<R>): Promise<R> => { medindo = true; try { return await f(); } finally { medindo = false; } };
  // Gancho para os testes automáticos e para investigar uma rodada pelo console. Nada disto tem tela.
  Object.assign(window, { boteco: {
    get mundo() { return partida.mundo; }, partida, palco, cadencia, folego, mudar, irPara, abrir: (endereco: string) => abrir(lerEndereco(endereco)),
    medir: (plano: Plano, avisar: (t: string) => void = () => {}) => parado(() => medirNoNavegador(plano, avisar)),
    comparar: (oque: 'modelos' | 'economia' = 'modelos'): Promise<unknown> => parado<unknown>(() => (oque === 'economia' ? compararEconomia : compararModelos)(respirar)),
    /** Pula para a frente com os efeitos acompanhando. */
    avancar: (s: number) => { for (let i = Math.round(s / DT); i > 0; i--) { partida.passo(); palco.atualizar(partida.mundo, 1, DT); } },
  } });
  const irAoEndereco = () => { if (pedidoCompleto(location.hash)) abrir(lerEndereco(location.hash)); };
  addEventListener('hashchange', irAoEndereco);
  if (location.hash !== endereco && pedidoCompleto(location.hash)) irAoEndereco(); // mudou enquanto o bairro era montado
  else entrada.liberar(() => { if (inicial.t) abrir({ ...inicial, rodada: partida.rodada }); else { entrar(); mudar(encher(partida.rodada.moradores)); } tela.focus(); });
}
