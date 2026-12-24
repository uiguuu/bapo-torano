import type { Papel, Temperamento } from './tipos.ts';

/** Moradores provisórios, com nomes inventados. Por enquanto todos têm o mesmo corpo e só a personalidade muda. */
export interface Ficha {
  nome: string;
  /** Quem trabalha no boteco tem papel fixo. Os outros são sorteados a cada rodada. */
  papel?: Papel;
  temperamento: Temperamento;
  /** De 0 a 1. */
  forca: number;
  agilidade: number;
}

export const ELENCO: readonly Ficha[] = [
  { nome: 'Seu Valdir', papel: 'dono', temperamento: 'apaziguador', forca: 0.69, agilidade: 0.58 },
  { nome: 'Juninho Bandeja', papel: 'garcom', temperamento: 'tranquilo', forca: 0.39, agilidade: 0.82 },
  { nome: 'Bibi Amendoim', papel: 'ambulante', temperamento: 'curioso', forca: 0.42, agilidade: 0.88 },
  { nome: 'Tião Parafuso', temperamento: 'esquentado', forca: 0.53, agilidade: 0.78 },
  { nome: 'Dona Nenzinha', temperamento: 'esquentado', forca: 0.51, agilidade: 0.72 },
  { nome: 'Juca Grave', temperamento: 'esquentado', forca: 0.47, agilidade: 0.88 },
  { nome: 'Marlene Trovão', temperamento: 'valente', forca: 0.65, agilidade: 0.70 },
  { nome: 'Professor Osmar', temperamento: 'tranquilo', forca: 0.44, agilidade: 0.75 },
  { nome: 'Biu Carreta', temperamento: 'valente', forca: 0.87, agilidade: 0.45 },
  { nome: 'Kelly Cometa', temperamento: 'curioso', forca: 0.37, agilidade: 0.97 },
  { nome: 'Vô Arlindo', temperamento: 'tranquilo', forca: 0.38, agilidade: 0.75 },
  { nome: 'Parafina', temperamento: 'tranquilo', forca: 0.44, agilidade: 0.77 },
  { nome: 'Zuleide Búzios', temperamento: 'apaziguador', forca: 0.62, agilidade: 0.67 },
  { nome: 'Nando Gaveta', temperamento: 'esquentado', forca: 0.54, agilidade: 0.81 },
  { nome: 'Tico Miolo', temperamento: 'curioso', forca: 0.39, agilidade: 0.92 },
  { nome: 'Tonho Miúdo', temperamento: 'esquentado', forca: 0.38, agilidade: 0.81 },
  { nome: 'Priscila Planilha', temperamento: 'medroso', forca: 0.36, agilidade: 0.97 },
  { nome: 'Gil Topete', temperamento: 'valente', forca: 0.50, agilidade: 0.85 },
  { nome: 'Dalva do Bingo', temperamento: 'curioso', forca: 0.47, agilidade: 0.78 },
  { nome: 'Zeca Capacete', temperamento: 'esquentado', forca: 0.54, agilidade: 0.78 },
  { nome: 'Ivonete Mel', temperamento: 'medroso', forca: 0.43, agilidade: 0.88 },
  { nome: 'Seu Abílio', temperamento: 'medroso', forca: 0.55, agilidade: 0.72 },
  { nome: 'Duda Raiz', temperamento: 'apaziguador', forca: 0.44, agilidade: 0.88 },
  { nome: 'Varapau', temperamento: 'medroso', forca: 0.43, agilidade: 1.00 },
  { nome: 'Bete Pimenta', temperamento: 'esquentado', forca: 0.44, agilidade: 0.83 },
  { nome: 'Nilza Neon', temperamento: 'valente', forca: 0.43, agilidade: 0.92 },
];
