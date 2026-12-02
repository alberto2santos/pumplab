import {
  CONJUNTO_PARADO,
  CONJUNTO_RODANDO,
  DIFERENCIAL_VAZAO_ZERO,
  FATOR_CORRENTE_PARTIDA,
  FATOR_VIBRACAO_VAZAO_ZERO,
  PERDA_FILTRO_OBSTRUIDO_BAR,
  FRACAO_CORRENTE_VAZAO_ZERO,
  FRACAO_PERDA_NA_VALVULA,
  PRESSAO_ESTATICA,
  PROCESSO_NORMAL,
} from './valoresReferencia';

/*
  Relações em regime, sem tempo. A vazão aparece como fração da referência, q = Q / 85 m³/h, e toda perda
  de carga cresce com q². Todos os coeficientes saem do balanço de referência (valoresReferencia.ts);
  a dedução completa está em docs/modelo.md.
*/

const VAZAO_REFERENCIA = PROCESSO_NORMAL.vazao;
const ABERTURA_REFERENCIA = PROCESSO_NORMAL.aberturaValvula / 100;
const CORRENTE_NOMINAL = CONJUNTO_RODANDO.corrente;

export const PERDA_SUCCAO_REFERENCIA = PRESSAO_ESTATICA - PROCESSO_NORMAL.pressaoSuccao; // 0,1 bar
export const DIFERENCIAL_REFERENCIA = PROCESSO_NORMAL.pressaoDescarga - PROCESSO_NORMAL.pressaoSuccao; // 4,0 bar
export const PERDA_DESCARGA_REFERENCIA = PROCESSO_NORMAL.pressaoDescarga - PRESSAO_ESTATICA; // 3,9 bar
export const PERDA_VALVULA_REFERENCIA = FRACAO_PERDA_NA_VALVULA * PERDA_DESCARGA_REFERENCIA; // 1,95 bar
export const PERDA_TUBULACAO_REFERENCIA = PERDA_DESCARGA_REFERENCIA - PERDA_VALVULA_REFERENCIA; // 1,95 bar

// quanto a curva da bomba cai entre vazão zero e a referência: 5,2 − 4,0 = 1,2 bar
const QUEDA_CURVA_BOMBA = DIFERENCIAL_VAZAO_ZERO - DIFERENCIAL_REFERENCIA;

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

/*
  FCV-120 com característica inerente linear: o coeficiente de vazão Kv é proporcional à abertura.
  Isso não é vazão proporcional à abertura. A válvula só define uma perda, ΔPv = Rv·q², com Rv ∝ 1/Kv²,
  e a vazão instalada sai do equilíbrio entre a bomba e todas as resistências do circuito.
*/
export function coeficienteValvula(aberturaFracao: number): number {
  return limitar(aberturaFracao, 0, 1); // Kv relativo ao Kv com 100% de abertura
}

// calibrada para 1,95 bar em q = 1 com 75% de abertura; válvula fechada tem resistência infinita
function resistenciaValvula(aberturaFracao: number): number {
  const kv = coeficienteValvula(aberturaFracao);
  if (kv === 0) return Infinity;
  return PERDA_VALVULA_REFERENCIA * (coeficienteValvula(ABERTURA_REFERENCIA) / kv) ** 2;
}

export interface PontoOperacao {
  vazao: number; // m³/h
  pressaoSuccao: number; // bar
  pressaoDescarga: number; // bar
  diferencialBomba: number; // bar
}

/*
  Equilíbrio com a bomba a uma fração n da rotação nominal (leis de afinidade: diferencial ∝ n²):

    curva da bomba    ΔPb(q) = 5,2·n² − 1,2·q²
    circuito          ΔPc(q) = (0,1 + 1,95 + Rv)·q²        sucção + tubulação com FT + FCV-120
    ΔPb = ΔPc   →     q = n · √( 5,2 / (1,2 + 0,1 + 1,95 + Rv) )

    PT-110 = 0,9 − 0,1·q²        PT-120 = PT-110 + ΔPb(q)

  Com a válvula fechada (Rv infinito) não há vazão, e a descarga vai a 0,9 + 5,2·n².
*/
export function pontoOperacao(
  rotacao: number,
  aberturaFracao: number,
  obstrucaoFiltro = 0,
  pressaoEstatica = PRESSAO_ESTATICA,
): PontoOperacao {
  const n = limitar(rotacao, 0, 1);
  const rv = resistenciaValvula(aberturaFracao);
  const perdaSuccao = PERDA_SUCCAO_REFERENCIA + PERDA_FILTRO_OBSTRUIDO_BAR * limitar(obstrucaoFiltro, 0, 1);
  const resistenciaTotal = QUEDA_CURVA_BOMBA + perdaSuccao + PERDA_TUBULACAO_REFERENCIA + rv;
  const q = Number.isFinite(rv) ? n * Math.sqrt(DIFERENCIAL_VAZAO_ZERO / resistenciaTotal) : 0;

  const pressaoSuccao = Math.max(0, pressaoEstatica - perdaSuccao * q ** 2);
  // nunca negativo: com q vindo do equilíbrio, 1,2·q² não passa de 5,2·n²
  const diferencialBomba = Math.max(0, DIFERENCIAL_VAZAO_ZERO * n ** 2 - QUEDA_CURVA_BOMBA * q ** 2);

  return {
    vazao: q * VAZAO_REFERENCIA,
    pressaoSuccao,
    pressaoDescarga: pressaoSuccao + diferencialBomba,
    diferencialBomba,
  };
}

/*
  Corrente do motor. Em regime, linear com a vazão da própria bomba: 10,2 A com vazão zero, 18,5 A na referência.
  Na partida soma a parcela de rotor bloqueado (6 × 18,5 = 111 A com o rotor parado), que some conforme o rotor
  acelera. Comportamento simulado, não a curva de um motor real. Desligado: zero, na hora.
*/
export function correnteMotor(
  energizado: boolean,
  rotacao: number,
  vazaoPropria: number,
  fatorSobrecarga = 1,
): number {
  if (!energizado) return 0;
  const n = limitar(rotacao, 0, 1);
  const correnteVazaoZero = FRACAO_CORRENTE_VAZAO_ZERO * CORRENTE_NOMINAL;
  const emRegimeBase = correnteVazaoZero + (CORRENTE_NOMINAL - correnteVazaoZero) * (vazaoPropria / VAZAO_REFERENCIA);
  const emRegime = emRegimeBase * Math.max(1, fatorSobrecarga);
  const rotorBloqueado = FATOR_CORRENTE_PARTIDA * CORRENTE_NOMINAL;
  return emRegime + (rotorBloqueado - emRegime) * (1 - n);
}

/*
  Vibração da bomba: cai com o quadrado da rotação e sobe quando a vazão se afasta da referência na mesma
  rotação (afinidade: a vazão de referência escala com n). Vazão zero em rotação plena: 2,5 × 2,1 = 5,25 mm/s.
*/
export function vibracaoBomba(rotacao: number, vazaoPropria: number): number {
  const n = limitar(rotacao, 0, 1);
  if (n === 0) return 0;
  const afastamento = 1 - vazaoPropria / (VAZAO_REFERENCIA * n);
  return CONJUNTO_RODANDO.vibracao * n ** 2 * (1 + (FATOR_VIBRACAO_VAZAO_ZERO - 1) * afastamento ** 2);
}

/*
  Temperatura de equilíbrio do motor: perdas no cobre, proporcionais a I². Calibrada pelos 30 °C parado e
  62 °C com 18,5 A: T = 30 + 32·(I / 18,5)². O motor só chega nela com o tempo (simulacao.ts).
*/
export function temperaturaEquilibrio(corrente: number): number {
  const ambiente = CONJUNTO_PARADO.temperatura;
  return ambiente + (CONJUNTO_RODANDO.temperatura - ambiente) * (corrente / CORRENTE_NOMINAL) ** 2;
}
