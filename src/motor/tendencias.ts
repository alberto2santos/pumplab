import type { AmostraTendencia, EstadoPlanta } from '../tipos/industrial';
import { JANELA_TENDENCIA_S } from './valoresReferencia';

const AMOSTRAS_MAXIMAS_JANELA = JANELA_TENDENCIA_S * 5;

export function criarAmostraTendencia(estado: EstadoPlanta, tempoSimuladoS: number): AmostraTendencia {
  const [p101, p102] = estado.conjuntos;
  return {
    tempoSimuladoS,
    leituras: {
      'FT-120': estado.processo.vazao,
      'PT-110': estado.processo.pressaoSuccao,
      'PT-120': estado.processo.pressaoDescarga,
      'LT-100': estado.processo.nivelReservatorio,
      'IT-101': p101.leituras.corrente,
      'TT-101': p101.leituras.temperatura,
      'VT-101': p101.leituras.vibracao,
      'IT-102': p102.leituras.corrente,
      'TT-102': p102.leituras.temperatura,
      'VT-102': p102.leituras.vibracao,
    },
  };
}

export function manterJanelaTendencia(
  anteriores: AmostraTendencia[],
  amostra: AmostraTendencia,
): AmostraTendencia[] {
  const inicio = amostra.tempoSimuladoS - JANELA_TENDENCIA_S;
  const recentes = anteriores
    .filter((item) => item.tempoSimuladoS > inicio)
    .slice(1 - AMOSTRAS_MAXIMAS_JANELA);
  return [...recentes, amostra];
}
