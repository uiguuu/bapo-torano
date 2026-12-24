import type { Acaso } from './acaso.ts';

/** Nomes inventados. Nenhum é de lugar ou pessoa de verdade. */
const COMECO = ['Vila', 'Jardim', 'Parque', 'Alto', 'Recanto', 'Conjunto', 'Bairro'];
const RESTO = ['do Torresmo', 'da Pamonha', 'das Jabuticabas', 'do Caju', 'do Sabiá', 'da Boa Prosa', 'dos Coqueiros', 'do Pão de Queijo', 'da Paçoca', 'do Tamanduá', 'das Pipas', 'do Cafezinho', 'da Goiabada', 'do Bem-te-vi', 'da Feira Velha', 'do Pé de Moleque', 'das Mangueiras', 'do Dominó', 'da Tapioca', 'do Guaraná', 'do Beiju', 'da Rapadura', 'do Quero-quero', 'da Jaca Mole'];
const GENTE = ['da Lurdes', 'do Zeca', 'da Dona Nair', 'do Tião', 'da Cida', 'do Seu Osmar', 'da Neide', 'do Juca', 'da Vó Tereza', 'do Beto', 'da Marlene', 'do Seu Dirceu', 'da Ivone', 'do Toninho', 'da Gorete', 'do Nivaldo', 'da Rosa', 'do Chico', 'da Janete', 'do Valdir', 'da Sônia', 'do Adilson', 'da Fátima', 'do Genésio', 'da Quitéria', 'do Romeu', 'da Zuleide', 'do Mirto', 'da Penha', 'do Ananias'];
const BOTECO = ['Bar', 'Boteco', 'Lanchonete', 'Pastelaria'];
const VENDA = ['Mercearia', 'Mercadinho', 'Quitanda', 'Empório'];

export const nomeDoBairro = (r: Acaso): string => `${r.um(COMECO)} ${r.um(RESTO)}`;
/** Distribui nomes sem repetir enquanto houver. */
export class Cartorio {
  private r: Acaso; private fila: string[] = [];
  constructor(r: Acaso) { this.r = r; }
  private dono(): string { if (!this.fila.length) this.fila = this.r.baralho(GENTE); return this.fila.pop()!; }
  casa(): string { return `Casa ${this.dono()}`; }
  boteco(): string { return `${this.r.um(BOTECO)} ${this.dono()}`; }
  venda(): string { return `${this.r.um(VENDA)} ${this.dono()}`; }
}
