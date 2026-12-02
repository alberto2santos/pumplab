import type { EstadoPlanta } from '../tipos/industrial';
import { CONJUNTO_PARADO, CONJUNTO_RODANDO, PROCESSO_NORMAL } from './valoresReferencia';

// estado demonstrativo e já em regime: automático com a P-101 rodando e a P-102 em reserva.
// Cada motor recebe cópias próprias das leituras e do estado interno: nada é compartilhado entre P-101 e P-102.
export const ESTADO_INICIAL: EstadoPlanta = {
  modo: 'automatico',
  aberturaSolicitada: PROCESSO_NORMAL.aberturaValvula,
  processo: { ...PROCESSO_NORMAL },
  conjuntos: [
    {
      bomba: 'P-101',
      funcao: 'principal',
      estado: 'rodando',
      protecaoTermica: { atuada: false, causas: [] },
      leituras: { ...CONJUNTO_RODANDO },
      interno: { rotacao: 1, temperaturaMotor: CONJUNTO_RODANDO.temperatura, vazao: PROCESSO_NORMAL.vazao },
    },
    {
      bomba: 'P-102',
      funcao: 'reserva',
      estado: 'parada',
      protecaoTermica: { atuada: false, causas: [] },
      leituras: { ...CONJUNTO_PARADO },
      interno: { rotacao: 0, temperaturaMotor: CONJUNTO_PARADO.temperatura, vazao: 0 },
    },
  ],
  falhas: [],
  alarmesAtivos: 0,
};
