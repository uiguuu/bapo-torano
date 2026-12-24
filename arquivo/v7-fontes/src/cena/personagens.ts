import * as T from 'three';
import type { Mundo } from '../sim/mundo.ts';
import type { Acao, Pessoa } from '../sim/tipos.ts';
import { difAng, hyp } from '../sim/util.ts';
import { vivo } from '../sim/estados.ts';
import { dandoAVolta } from '../sim/volante/lugares.ts';
import { sentarNoCarro } from './quarteirao/assento.ts';
import { Lote } from './lote.ts';
import { MAT, Molde } from './malha.ts';
import { MODELOS, type NomeModelo, pecasDe } from './modelos/catalogo.ts';
import { ESCALA, JUNTA } from './modelos/medidas.ts';
import type { Vista } from './moveis.ts';
import { Apoio } from './apoio.ts';
import { marcarDono } from './pixel/pixel.ts';
import { ALTURA_SENTADO, calcularPose, type Pose } from './poses.ts';
import { type Tranco, corDaBriga, novoTranco, passarTranco, sacudir } from './tranco.ts';

/** Esqueleto de um morador. Não vai para a cena: só calcula onde cada peça do lote compartilhado aparece. */
interface Boneco {
  raiz: T.Group; corpo: T.Group; tronco: T.Group; cabeca: T.Group; bracoE: T.Group; bracoD: T.Group; pernaE: T.Group; pernaD: T.Group;
  passada: number; deita: number; torce: number; sentado: number; rodopio: number; amassa: number; velAmassa: number;
  /** Tranco do último golpe levado: para onde o tronco e a cabeça vão, e o clarão do contato. */
  tranco: Tranco;
}

function montar(): Boneco {
  const g = () => new T.Group(), b: Boneco = { raiz: g(), corpo: g(), tronco: g(), cabeca: g(), bracoE: g(), bracoD: g(), pernaE: g(), pernaD: g(), passada: 0, deita: 0, torce: 0, sentado: 0, rodopio: 0, amassa: 0, velAmassa: 0, tranco: novoTranco() };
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

/** Todos os moradores, desenhados com poucas chamadas porque compartilham o modelo. */
export class Personagens {
  readonly grupo = new T.Group();
  private bonecos: Boneco[];
  private apoio = new Apoio();
  private lotes: Record<'cabeca' | 'olhosAbertos' | 'olhosFechados' | 'olhosMortos' | 'tronco' | 'bracoE' | 'bracoD' | 'perna' | 'copo' | 'taco' | 'trabuco', Lote>;

  constructor(quantos: number, modelo: NomeModelo) {
    const g = pecasDe(modelo), mat = MODELOS[modelo].material, coisa = { sombra: true, recebe: true }, pele = { ...coisa, cores: true };
    this.bonecos = Array.from({ length: quantos }, montar);
    this.lotes = {
      cabeca: new Lote(g.cabeca, mat, quantos, pele), tronco: new Lote(g.tronco, mat, quantos, pele),
      olhosAbertos: new Lote(g.olhosAbertos, mat, quantos), olhosFechados: new Lote(g.olhosFechados, mat, quantos), olhosMortos: new Lote(g.olhosMortos, mat, quantos),
      bracoE: new Lote(g.bracoE, mat, quantos, pele), bracoD: new Lote(g.bracoD, mat, quantos, pele), perna: new Lote(g.perna, mat, quantos * 2, pele),
      copo: new Lote(geoCopo(), MAT, quantos, coisa), taco: new Lote(geoTaco(), MAT, quantos, coisa), trabuco: new Lote(geoTrabuco(), MAT, 4, coisa),
    };
    for (const l of Object.values(this.lotes)) this.grupo.add(l.malha);
    for (const p of ['cabeca', 'tronco', 'bracoE', 'bracoD', 'perna'] as const) marcarDono(this.lotes[p].malha, 1, p === 'perna' ? 2 : 1); // na ordem em que as peças entram, a cópia n é sempre da mesma pessoa
  }

  novaRodada(m: Mundo): void {
    this.apoio.situar(m.planta);
    m.pessoas.forEach((p, i) => Object.assign(this.bonecos[i], { passada: i * 1.7, deita: 0, torce: 0, sentado: noBanco(p) ? 1 : 0, rodopio: 0, amassa: 0, velAmassa: 0, tranco: novoTranco() }));
  }

  /** Pancada: o corpo amassa e volta como mola. Com o golpe informado, o tranco muda conforme ele. Só visual. */
  amassar(id: number, forca: number, golpe?: Acao): void { const b = this.bonecos[id]; b.velAmassa -= forca * 5; if (golpe) sacudir(b.tranco, golpe, forca); }

  atualizar(m: Mundo, k: number, dt: number, vista?: Vista): void {
    const l = this.lotes, comCor = m.mortes.length > 0 || (m.briga && m.contagem.golpes > 0); // antes disso, as cores nem são reenviadas
    for (const lote of Object.values(l)) lote.limpar();
    for (let i = 0; i < m.pessoas.length; i++) {
      const p = m.pessoas[i], b = this.bonecos[i], pose = this.mover(m, p, b, k, dt); if ((vista && !vista.ve(p.x, p.y, p.z)) || dandoAVolta(m, p)) continue;
      b.raiz.updateMatrixWorld(true); const cor = comCor ? (!vivo(p) ? PALIDO : m.briga ? corDaBriga(p, b.tranco) : VIVO) : undefined;
      l.cabeca.por(b.cabeca.matrixWorld, cor); l.tronco.por(b.tronco.matrixWorld, cor);
      (!vivo(p) ? l.olhosMortos : pose.olhosAbertos ? l.olhosAbertos : l.olhosFechados).por(b.cabeca.matrixWorld);
      l.bracoE.por(b.bracoE.matrixWorld, cor); l.bracoD.por(b.bracoD.matrixWorld, cor);
      l.perna.por(b.pernaE.matrixWorld, cor); l.perna.por(b.pernaD.matrixWorld, cor);
      if (p.item >= 0) continue;
      if (p.acao === 'tiro' && (p.estado === 'preparando' || p.estado === 'golpeando')) l.trabuco.por(b.bracoD.matrixWorld);
      if (p.gesto === 'beber' || p.gesto === 'servir' || levandoCerveja(m, p)) l.copo.por(b.bracoD.matrixWorld);
      else if (p.gesto === 'tacada') l.taco.por(b.bracoD.matrixWorld);
    }
    for (const lote of Object.values(l)) lote.fechar();
  }

  private mover(m: Mundo, p: Pessoa, b: Boneco, k: number, dt: number): Pose {
    const dir = p.pdir + difAng(p.dir, p.pdir) * k;
    b.passada += dt * (hyp(p.vx, p.vz) * 6.2);
    const o = calcularPose(m, p, dir, b.passada), rumo = (v: number) => (dt <= 0 ? 0 : 1 - Math.exp(-v * dt)), a = rumo(o.rapidez);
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
    b.velAmassa += (-b.amassa * 260 - b.velAmassa * 15) * Math.min(dt, 1 / 30); b.amassa += b.velAmassa * Math.min(dt, 1 / 30);
    const e = Math.max(-0.3, Math.min(0.3, b.amassa));
    b.raiz.scale.set(ESCALA * (1 - e * 0.5), ESCALA * (1 + e), ESCALA * (1 - e * 0.5));
    return o;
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
  descartar(): void { for (const l of Object.values(this.lotes)) l.descartar(); this.lotes.copo.malha.geometry.dispose(); this.lotes.taco.malha.geometry.dispose(); this.lotes.trabuco.malha.geometry.dispose(); }
}

/** Sentado em alguma coisa: cadeira, rodas ou carro com a porta fechada. */
const noBanco = (p: Pessoa) => p.sentadoEm >= 0 || p.rodas.em >= 0 || p.carona.fase === 'dentro';
/** Quem vai derramar cerveja em alguém chega com o copo na mão. */
const levandoCerveja = (m: Mundo, p: Pessoa) => p.estado === 'andando' && p.aoChegar === 'incidente' && m.direcaoDe(p).tipo === 'cerveja' && m.direcaoDe(p).a === p.id;
