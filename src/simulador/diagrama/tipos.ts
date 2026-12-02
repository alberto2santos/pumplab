import type { ConjuntoMotobomba, TagBomba, TagEquipamento } from '../../tipos/industrial';

export type Orientacao = 'horizontal' | 'vertical';

export interface CaixaVisao {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

// área clicável em coordenadas do desenho; o botão HTML correspondente fica por cima do SVG
export interface AreaClicavel extends CaixaVisao {
  tag: TagEquipamento;
  descricao: string;
}

// tudo o que os dois desenhos precisam saber: já decidido e formatado, sem cálculo de processo
export interface DadosDesenho {
  conjuntos: [ConjuntoMotobomba, ConjuntoMotobomba];
  nivel: number; // %
  escoa: Record<TagBomba | 'total', boolean>;
  texto: { nivel: string; succao: string; descarga: string; vazao: string; valvula: string };
  vazaoNula: boolean;
  valvulaFechada: boolean;
}
