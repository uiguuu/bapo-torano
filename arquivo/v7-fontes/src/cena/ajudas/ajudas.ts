import * as T from 'three';
import type { Mundo } from '../../sim/mundo.ts';
import type { Evento } from '../../sim/tipos.ts';
import { Baloes } from './baloes.ts';
import { Trajetorias } from './trajetorias.ts';

/** Explicações desenhadas sobre a cena. Desligadas na visualização normal; ligam no diagnóstico. */
export class Ajudas {
  readonly grupo = new T.Group();
  private baloes = new Baloes();
  private trajetorias = new Trajetorias();

  constructor() { this.grupo.add(this.trajetorias.grupo, this.baloes.grupo); this.grupo.visible = false; }

  get ligadas(): boolean { return this.grupo.visible; }
  set ligadas(v: boolean) { this.grupo.visible = v; if (!v) this.limpar(); }

  limpar(): void { this.baloes.limpar(); this.trajetorias.limpar(); }
  receber(e: Evento, m: Mundo): void { if (this.ligadas) { this.baloes.receber(e, m); this.trajetorias.receber(e); } }
  atualizar(m: Mundo, k: number, dt: number): void { if (this.ligadas) { this.baloes.atualizar(m, k, dt); this.trajetorias.atualizar(m, k, dt); } }
}
