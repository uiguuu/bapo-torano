/** Tempos em segundos de jogo na tela. Perto do alvo é fluido; abaixo de LENTO já se nota. */
const LENTO = 0.92, FLUIDO = 0.96, JANELA = 1, DEMORA = 4, ESPERA = 20, ESPERA_MAXIMA = 600;
/** Depois de trocar de nível, de rodada ou de voltar de uma pausa, os primeiros quadros não dizem nada. */
const RESPIRO = 1.5;
/** Voltou a pesar antes disto: a tentativa de subir não deu certo. */
const PROVA = 40;
/** Buraco maior que isto não é lentidão: a aba estava escondida ou o computador dormiu. */
const BURACO = 0.5;
/** Quanto o ritmo tem de melhorar para valer a pena continuar com o desenho mais leve. */
const GANHO = 0.08;

/**
 * Decide sozinho quando deixar o desenho mais leve num computador fraco, e quando voltar. Não conhece tela nem relógio: recebe a duração de cada quadro e o ritmo que o monitor e o limite escolhido permitem.
 * Desce um nível depois de alguns segundos seguidos de lentidão. Como o monitor esconde a folga, só dá para saber se já cabe mais tentando: sobe um nível de cada vez, e cada tentativa que falha faz esperar o dobro até a próxima.
 * Se nem o nível mais leve melhorou o ritmo, o problema não é o desenho, e o visual completo volta.
 */
export class Folego {
  /** 0 é o visual completo. */
  nivel = 0;
  private readonly ultimo: number;
  private tempo = 0; private quadros = 0; private respiro = RESPIRO;
  private lentas = 0; private boas = 0; private espera = ESPERA; private subiu = Infinity;
  private ritmoCheio = 0; private soma = 0; private descanso = 0; private castigo = ESPERA * 3;

  constructor(ultimo: number) { this.ultimo = ultimo; }

  /** Pausa, tela inicial, troca de rodada: o que veio antes não conta para o que vem depois. */
  esperar(): void { this.tempo = this.quadros = this.lentas = this.soma = 0; this.respiro = RESPIRO; }

  /** Um quadro que durou tantos segundos. True quando o nível mudou. */
  quadro(segundos: number, alvo: number): boolean {
    if (!(segundos > 0) || segundos > BURACO) { this.esperar(); return false; }
    if (this.respiro > 0) { this.respiro -= segundos; return false; }
    this.tempo += segundos; this.quadros++; if (this.tempo < JANELA) return false;
    const passou = this.tempo, ritmo = this.quadros / passou / alvo; this.tempo = this.quadros = 0;
    this.subiu += passou; this.descanso = Math.max(0, this.descanso - passou);
    if (this.subiu > PROVA && this.subiu - passou <= PROVA) this.espera = Math.max(ESPERA, this.espera / 2);
    return ritmo < LENTO ? this.pesou(ritmo) : this.coube(ritmo, passou);
  }

  /** Uma janela lenta sozinha é um engasgo. Várias seguidas são o computador pedindo ajuda. */
  private pesou(ritmo: number): boolean {
    this.boas = Math.max(0, this.boas - DEMORA); this.soma += ritmo; if (++this.lentas < DEMORA) return false;
    const medio = this.soma / this.lentas; this.lentas = this.soma = 0;
    if (this.descanso > 0) return false;
    if (this.nivel === this.ultimo) {
      if (medio > this.ritmoCheio * (1 + GANHO)) return false;
      this.descanso = this.castigo; this.castigo = Math.min(ESPERA_MAXIMA, this.castigo * 2); this.subiu = Infinity; return this.ir(0);
    }
    if (this.nivel === 0) this.ritmoCheio = medio;
    if (this.subiu < PROVA) this.espera = Math.min(ESPERA_MAXIMA, this.espera * 2);
    this.subiu = Infinity; return this.ir(this.nivel + 1);
  }
  private coube(ritmo: number, passou: number): boolean {
    this.lentas = this.soma = 0; if (ritmo >= FLUIDO) this.boas += passou;
    if (this.nivel === 0 || this.boas < this.espera) return false;
    this.subiu = 0; return this.ir(this.nivel - 1);
  }
  private ir(nivel: number): boolean { this.nivel = nivel; this.boas = 0; this.esperar(); return true; }
}
