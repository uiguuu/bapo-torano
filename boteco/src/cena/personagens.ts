import * as T from 'three';
import type { Mundo } from '../sim/mundo.ts';
import type { Acao, Estado, Pessoa } from '../sim/tipos.ts';
import { difAng, hyp } from '../sim/util.ts';
import { vivo } from '../sim/estados.ts';
import { dandoAVolta } from '../sim/volante/lugares.ts';
import { sentarNoCarro } from './quarteirao/assento.ts';
import { Lote } from './lote.ts';
import { MAT, Molde } from './malha.ts';
import { MODELOS, type NomeModelo, pecasDe } from './modelos/catalogo.ts';
import { ESCALA, JUNTA } from './modelos/medidas.ts';
import type { Pecas } from './modelos/modelo.ts';
import type { Vista } from './moveis.ts';
import { Apoio } from './apoio.ts';
import { marcarDono } from './pixel/dono.ts';
import { ALTURA_SENTADO, calcularPose } from './poses.ts';
import { atrasoInicial, CADA, semPular } from './cadencia.ts';
import { type Tranco, corDaBriga, novoTranco, passarTranco, sacudir } from './tranco.ts';

/** Esqueleto de um morador. Não vai para a cena: só calcula onde cada peça do lote compartilhado aparece. */
interface Boneco {
  raiz: T.Group; corpo: T.Group; tronco: T.Group; cabeca: T.Group; bracoE: T.Group; bracoD: T.Group; pernaE: T.Group; pernaD: T.Group;
  passada: number; deita: number; torce: number; sentado: number; rodopio: number; amassa: number; velAmassa: number;
  /** Tranco do último golpe levado: para onde o tronco e a cabeça vão, e o clarão do contato. */
  tranco: Tranco;
  /** Tempo de cena desde a última pose calculada, e quanto falta para a próxima. */
  parado: number; falta: number;
  /** Estava na tela no quadro anterior? Apanhou desde a última pose? A pose foi refeita neste quadro? */
  naTela: boolean; levou: boolean; refeito: boolean;
  estado: Estado | null; acao: Acao | null; olhosAbertos: boolean;
  /** Onde cada peça foi desenhada pela última vez: cabeça, tronco, braços e pernas, uma matriz atrás da outra. */
  onde: Float32Array;
}
const novoRitmo = () => ({ parado: 0, falta: 0, naTela: false, levou: false, refeito: false, estado: null, acao: null, olhosAbertos: true });
const CABECA = 0, TRONCO = 16, BRACO_E = 32, BRACO_D = 48, PERNA_E = 64, PERNA_D = 80;

function montar(): Boneco {
  const g = () => new T.Group(), b: Boneco = { raiz: g(), corpo: g(), tronco: g(), cabeca: g(), bracoE: g(), bracoD: g(), pernaE: g(), pernaD: g(), passada: 0, deita: 0, torce: 0, sentado: 0, rodopio: 0, amassa: 0, velAmassa: 0, tranco: novoTranco(), ...novoRitmo(), onde: new Float32Array(96) };
  b.raiz.add(b.corpo); b.corpo.add(b.tronco, b.pernaE, b.pernaD); b.tronco.add(b.cabeca, b.bracoE, b.bracoD);
  b.cabeca.position.y = JUNTA.cabeca;
  b.bracoE.position.set(JUNTA.ombroX, JUNTA.ombroY, 0); b.bracoD.position.set(-JUNTA.ombroX, JUNTA.ombroY, 0);
  b.pernaE.position.set(JUNTA.quadrilX, JUNTA.quadrilY, 0); b.pernaD.position.set(-JUNTA.quadrilX, JUNTA.quadrilY, 0);
  return b;
}

const MAO = -JUNTA.bracoComprimento;
const geoCopo = () => new Molde().tubo('#f7b733', 0.055, 0.047, 0.13, 0, MAO + 0.06, 0.1, Math.PI / 2).tubo('#fffaf0', 0.057, 0.057, 0.04, 0, MAO + 0.06, 0.18, Math.PI / 2).geometria();
/** Trabuco de brinquedo: curto, gordo e com a boca laranja. O cano sai na direção do braço. */
const geoTrabuco = () => new Molde().tubo('#3a6ea8', 0.05, 0.06, 0.3, 0, MAO - 0.14, 0.05).tubo('#ff8a1f', 0.1, 0.06, 0.1, 0, MAO - 0.32, 0.05).caixa('#8c5a2b', 0.07, 0.1, 0.18, 0, MAO + 0.02, -0.02).geometria();
const geoTaco = () => new Molde().tubo('#d9a35c', 0.013, 0.028, 1.35, 0, MAO + 0.06, 0.35, Math.PI / 2 - 0.25, 0, 0, 8).geometria();

/** Multiplica a cor de quem morreu: some o rosa vivo, fica um lilás apagado. */
const PALIDO = new T.Color(0.42, 1.55, 0.72), VIVO = new T.Color(1, 1, 1);

const Y = new T.Vector3(0, 1, 0), EIXO = new T.Vector3(), PIVO = new T.Vector3(), TORCAO = new T.Quaternion(), CENTRO_CORPO = 0.6, RAMPA = new T.Quaternion(), PARADA = new T.Quaternion();

type Corpo = Record<keyof Pecas, Lote>;
/** As peças do corpo de todo mundo, numa das formas do modelo. */
function vestir(modelo: NomeModelo, quantos: number, simples: boolean): Corpo {
  const g = pecasDe(modelo, simples), mat = MODELOS[modelo].material, pele = { sombra: true, recebe: true, cores: true }, l = {} as Corpo;
  for (const p of ['cabeca', 'tronco', 'bracoE', 'bracoD', 'perna'] as const) {
    l[p] = new Lote(g[p], mat, p === 'perna' ? quantos * 2 : quantos, pele);
    marcarDono(l[p].malha, 1, p === 'perna' ? 2 : 1); // na ordem em que as peças entram, a cópia n é sempre da mesma pessoa
  }
  for (const p of ['olhosAbertos', 'olhosFechados', 'olhosMortos'] as const) l[p] = new Lote(g[p], mat, quantos);
  return l;
}

/** Todos os moradores, desenhados com poucas chamadas porque compartilham o modelo. */
export class Personagens {
  readonly grupo = new T.Group();
  /** Cada boneco muda de pose 12 vezes por segundo, como desenho animado. Quem voa, anda de carro ou é carregado continua liso. */
  poucosQuadros = false;
  private bonecos: Boneco[];
  private apoio = new Apoio();
  /** O corpo inteiro e o de longe. Num quadro, só um deles tem gente. */
  private inteiro: Corpo; private simples: Corpo;
  private coisas: Record<'copo' | 'taco' | 'trabuco', Lote>;
  private lotes: Lote[];

  constructor(quantos: number, modelo: NomeModelo) {
    const coisa = { sombra: true, recebe: true };
    this.bonecos = Array.from({ length: quantos }, montar);
    this.inteiro = vestir(modelo, quantos, false); this.simples = vestir(modelo, quantos, true);
    this.coisas = { copo: new Lote(geoCopo(), MAT, quantos, coisa), taco: new Lote(geoTaco(), MAT, quantos, coisa), trabuco: new Lote(geoTrabuco(), MAT, 4, coisa) };
    this.lotes = [this.inteiro, this.simples, this.coisas].flatMap((l) => Object.values(l));
    for (const l of this.lotes) this.grupo.add(l.malha);
  }

  novaRodada(m: Mundo): void {
    this.apoio.situar(m.planta);
    m.pessoas.forEach((p, i) => Object.assign(this.bonecos[i], { passada: i * 1.7, deita: 0, torce: 0, sentado: noBanco(p) ? 1 : 0, rodopio: 0, amassa: 0, velAmassa: 0, tranco: novoTranco(), ...novoRitmo() }));
  }

  /** Pancada: o corpo amassa e volta como mola. Com o golpe informado, o tranco muda conforme ele. Só visual. */
  amassar(id: number, forca: number, golpe?: Acao): void { const b = this.bonecos[id]; b.velAmassa -= forca * 5; b.levou = true; if (golpe) sacudir(b.tranco, golpe, forca); }

  atualizar(m: Mundo, k: number, dt: number, vista?: Vista): void {
    const l = vista?.pequenos ? this.simples : this.inteiro, { copo, taco, trabuco } = this.coisas, comCor = m.mortes.length > 0 || (m.briga && m.contagem.golpes > 0);
    for (const lote of this.lotes) lote.limpar();
    for (let i = 0; i < m.pessoas.length; i++) {
      const p = m.pessoas[i], b = this.bonecos[i]; b.parado += dt; b.refeito = false;
      if ((vista && !vista.ve(p.x, p.y, p.z)) || dandoAVolta(m, p)) { b.naTela = false; continue; }
      if (this.precisa(p, b, i, dt)) this.refazer(m, p, b, k);
      const { onde } = b, cor = comCor && !vivo(p) ? PALIDO : comCor && m.briga ? corDaBriga(p, b.tranco) : VIVO;
      l.cabeca.copiar(onde, CABECA, cor); l.tronco.copiar(onde, TRONCO, cor);
      (!vivo(p) ? l.olhosMortos : b.olhosAbertos ? l.olhosAbertos : l.olhosFechados).copiar(onde, CABECA);
      l.bracoE.copiar(onde, BRACO_E, cor); l.bracoD.copiar(onde, BRACO_D, cor);
      l.perna.copiar(onde, PERNA_E, cor); l.perna.copiar(onde, PERNA_D, cor);
      if (p.item >= 0) continue;
      if (p.acao === 'tiro' && (p.estado === 'preparando' || p.estado === 'golpeando')) trabuco.copiar(onde, BRACO_D);
      if (p.gesto === 'beber' || p.gesto === 'servir' || levandoCerveja(m, p)) copo.copiar(onde, BRACO_D);
      else if (p.gesto === 'tacada') taco.copiar(onde, BRACO_D);
    }
    for (const lote of this.lotes) lote.fechar();
  }

  /** A pose guardada ainda serve? Golpe, pancada, queda e qualquer troca de atitude aparecem na hora, sem esperar a vez. */
  private precisa(p: Pessoa, b: Boneco, i: number, dt: number): boolean {
    if (!this.poucosQuadros) return true;
    b.falta -= dt;
    if (!b.naTela) { b.falta = atrasoInicial(i); return true; }
    if (b.levou || p.estado !== b.estado || p.acao !== b.acao) { b.falta = CADA; return true; }
    if (semPular(p)) { b.falta = 0; return b.parado > 0; }
    if (b.falta > 1e-4) return false;
    b.falta = Math.max(1e-3, b.falta + CADA); return true;
  }
  /** Calcula a pose para agora. Quem ficou um tempo fora da tela anda esse tempo em poucos passos e já aparece no lugar certo. */
  private refazer(m: Mundo, p: Pessoa, b: Boneco, k: number): void {
    const n = b.parado > CADA * 1.5 ? 3 : 1, dt = b.parado / n; for (let j = 0; j < n; j++) this.mover(m, p, b, k, dt);
    b.raiz.updateMatrixWorld(true); b.parado = 0; b.naTela = b.refeito = true; b.levou = false; b.estado = p.estado; b.acao = p.acao;
    b.cabeca.matrixWorld.toArray(b.onde, CABECA); b.tronco.matrixWorld.toArray(b.onde, TRONCO); b.bracoE.matrixWorld.toArray(b.onde, BRACO_E);
    b.bracoD.matrixWorld.toArray(b.onde, BRACO_D); b.pernaE.matrixWorld.toArray(b.onde, PERNA_E); b.pernaD.matrixWorld.toArray(b.onde, PERNA_D);
  }
  /** O corpo de quem segura alguma coisa mudou neste quadro? O que está na mão muda junto, nunca antes. */
  mudou(id: number): boolean { return this.bonecos[id].refeito; }
  /** Onde a pessoa está desenhada, que com poucos quadros fica um instante atrás de onde ela já chegou. */
  lugar(id: number): T.Vector3 { return this.bonecos[id].raiz.position; }

  private mover(m: Mundo, p: Pessoa, b: Boneco, k: number, dt: number): void {
    const dir = p.pdir + difAng(p.dir, p.pdir) * k;
    b.passada += dt * (hyp(p.vx, p.vz) * 6.2);
    const o = calcularPose(m, p, dir, b.passada), junto = this.poucosQuadros && !semPular(p) ? Math.max(dt, CADA) : dt, rumo = (v: number) => (dt <= 0 ? 0 : 1 - Math.exp(-v * junto)), a = rumo(o.rapidez); b.olhosAbertos = o.olhosAbertos;
    b.raiz.position.set(p.px + (p.x - p.px) * k, p.py + (p.y - p.py) * k, p.pz + (p.z - p.pz) * k);
    b.raiz.rotation.set(0, dir, 0); if (p.carona.fase === 'dentro') sentarNoCarro(m, m.carros[p.carona.em], p.carona.lugar, k, b.raiz);
    if (b.deita > 0.05 && m.planta.relevo && p.estado !== 'voando' && p.estado !== 'carregado') b.raiz.quaternion.premultiply(PARADA.identity().slerp(this.apoio.inclinar(p.x, p.z, RAMPA), Math.min(1, b.deita))); // deitado, o corpo encosta na rampa

    const junta = (j: T.Group, x: number, z: number) => { j.rotation.x += (x - j.rotation.x) * a; j.rotation.z += (z - j.rotation.z) * a; };
    junta(b.bracoE, o.bracoE.x, o.bracoE.abre); junta(b.bracoD, o.bracoD.x, -o.bracoD.abre);
    junta(b.pernaE, o.pernaE.x, o.pernaE.abre); junta(b.pernaD, o.pernaD.x, -o.pernaD.abre);
    b.pernaE.scale.y += ((o.pernaE.x > o.pernaD.x && o.deita < 0.5 ? 1 : o.esticaPernas) - b.pernaE.scale.y) * a; b.pernaD.scale.y += ((o.pernaD.x > o.pernaE.x && o.deita < 0.5 ? 1 : o.esticaPernas) - b.pernaD.scale.y) * a; // só a perna que vai na frente estica
    b.bracoE.scale.y += (o.esticaE - b.bracoE.scale.y) * a; b.bracoD.scale.y += (o.esticaD - b.bracoD.scale.y) * a;
    junta(b.tronco, o.inclina * 0.8, o.lado);
    b.tronco.rotation.y += (o.giro - b.tronco.rotation.y) * a;
    b.tronco.position.y += (o.salto * 0.3 - o.agacha - b.tronco.position.y) * a;
    b.tronco.scale.y = 1 + Math.sin(m.t * 2.1 + p.id) * o.respira;
    junta(b.cabeca, o.cabecaX, o.cabecaZ);
    b.cabeca.rotation.y += (o.cabecaY - b.cabeca.rotation.y) * a * 0.6;

    if (b.tranco.vale > 0) { passarTranco(b.tranco, dt); b.tronco.rotation.x += b.tranco.x * a; b.tronco.rotation.y += b.tranco.y * a; b.cabeca.rotation.x += b.tranco.x * a * 1.4; b.cabeca.rotation.y += b.tranco.y * a; }

    b.deita += (o.deita - b.deita) * rumo(o.deita > b.deita ? 11 : 8);
    b.sentado += ((noBanco(p) ? 1 : 0) - b.sentado) * rumo(14);
    if (p.rola > 0) b.rodopio = p.rola; // escada abaixo, a cambalhota é a da simulação
    else if (o.rodopio > 0) b.rodopio += o.rodopio * Math.PI * 2 * dt;
    else b.rodopio += (Math.round(b.rodopio / (Math.PI * 2)) * Math.PI * 2 - b.rodopio) * rumo(12);
    this.tombar(b, p.queda - dir, o.salto, a);

    // Mola do impacto.
    for (let falta = Math.min(dt, 0.5); falta > 1e-6; falta -= 1 / 30) { const h = Math.min(falta, 1 / 30); b.velAmassa += (-b.amassa * 260 - b.velAmassa * 15) * h; b.amassa += b.velAmassa * h; }
    const e = Math.max(-0.3, Math.min(0.3, b.amassa));
    b.raiz.scale.set(ESCALA * (1 - e * 0.5), ESCALA * (1 + e), ESCALA * (1 - e * 0.5));
  }

  /** Onde está a mão direita. É nela que a garrafa aparece. */
  maoDireita(id: number, pos: T.Vector3, giro: T.Quaternion): void {
    const braco = this.bonecos[id].bracoD;
    braco.getWorldQuaternion(giro); pos.set(0, MAO + 0.05, 0.05).applyMatrix4(braco.matrixWorld);
  }

  /** Gira o corpo na direção da queda em volta do próprio centro e apoia no chão. Rola para terminar de costas ou de bruços, nunca de lado. */
  private tombar(b: Boneco, q: number, salto: number, a: number): void {
    const torce = difAng(q, Math.cos(q) > 0.05 ? 0 : Math.PI);
    b.torce += difAng(torce, b.torce) * (b.deita < 0.05 ? 1 : a);
    // A cabeça é mais funda que o tronco, então deitado ele fica um pouco inclinado.
    EIXO.set(Math.cos(q), 0, -Math.sin(q));
    b.corpo.quaternion.setFromAxisAngle(EIXO, b.deita * 1.42 + b.rodopio).multiply(TORCAO.setFromAxisAngle(Y, b.torce * b.deita));
    PIVO.set(0, CENTRO_CORPO, 0).applyQuaternion(b.corpo.quaternion);
    const apoio = 0.2 + Math.abs(Math.sin(q - b.torce * b.deita)) * 0.07;
    b.corpo.position.set(-PIVO.x, (CENTRO_CORPO - PIVO.y) - b.deita * (CENTRO_CORPO * (1 - Math.cos(1.42)) - apoio) + salto * 0.9 + (b.sentado * ALTURA_SENTADO) / ESCALA, -PIVO.z);
  }

  /** As peças do corpo são compartilhadas entre rodadas e ficam; copo e taco são feitos aqui e saem aqui. */
  descartar(): void { for (const l of this.lotes) l.descartar(); for (const l of Object.values(this.coisas)) l.malha.geometry.dispose(); }
}

/** Sentado em alguma coisa: cadeira, rodas ou carro com a porta fechada. */
const noBanco = (p: Pessoa) => p.sentadoEm >= 0 || p.rodas.em >= 0 || p.carona.fase === 'dentro';
/** Quem vai derramar cerveja em alguém chega com o copo na mão. */
const levandoCerveja = (m: Mundo, p: Pessoa) => p.estado === 'andando' && p.aoChegar === 'incidente' && m.direcaoDe(p).tipo === 'cerveja' && m.direcaoDe(p).a === p.id;
