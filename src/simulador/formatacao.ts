import type { EstadoEstacao, FuncaoBomba, ModoOperacao, SituacaoBomba } from '../tipos/industrial';

const semCasas = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const umaCasa = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function formatarNumero(valor: number, casas: 0 | 1): string {
  return casas === 0 ? semCasas.format(valor) : umaCasa.format(valor);
}

// a tela mostra a situação (inclui "desacelerando"); o comando da bomba continua sendo só rodando, parada ou em falha
export const ROTULO_SITUACAO_BOMBA: Record<SituacaoBomba, string> = {
  rodando: 'Rodando',
  desacelerando: 'Desacelerando',
  parada: 'Parada',
  em_falha: 'Em falha',
};

export const ROTULO_FUNCAO: Record<FuncaoBomba, string> = {
  principal: 'Principal',
  reserva: 'Reserva',
};

export const ROTULO_MODO: Record<ModoOperacao, string> = {
  manual: 'Manual',
  automatico: 'Automático',
};

export const ROTULO_ESTADO_ESTACAO: Record<EstadoEstacao, string> = {
  normal: 'Normal',
  alarme: 'Em alarme',
  falha: 'Em falha',
  parada: 'Parada',
};
