import type { TagBomba } from '../tipos/industrial';

// nome fictício; a estação não representa nenhuma instalação real
export const NOME_ESTACAO = 'EB-01';

// linha comum: série 100 no reservatório, 110 na sucção, 120 na descarga
export const TAGS = {
  reservatorio: 'TK-100',
  nivel: 'LT-100',
  filtro: 'FL-110',
  pressaoSuccao: 'PT-110',
  pressaoDescarga: 'PT-120',
  valvula: 'FCV-120',
  vazao: 'FT-120',
} as const;

// os instrumentos de cada conjunto repetem o número da bomba: IT-101 é a corrente do M-101, que aciona a P-101
export const TAGS_CONJUNTO: Record<TagBomba, { motor: string; corrente: string; temperatura: string; vibracao: string }> = {
  'P-101': { motor: 'M-101', corrente: 'IT-101', temperatura: 'TT-101', vibracao: 'VT-101' },
  'P-102': { motor: 'M-102', corrente: 'IT-102', temperatura: 'TT-102', vibracao: 'VT-102' },
};
