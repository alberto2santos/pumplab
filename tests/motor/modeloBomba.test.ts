import { describe, expect, it } from 'vitest';
import {
  coeficienteValvula,
  correnteMotor,
  DIFERENCIAL_REFERENCIA,
  PERDA_DESCARGA_REFERENCIA,
  PERDA_SUCCAO_REFERENCIA,
  PERDA_TUBULACAO_REFERENCIA,
  PERDA_VALVULA_REFERENCIA,
  pontoOperacao,
  temperaturaEquilibrio,
  vibracaoBomba,
} from '../../src/motor/modeloBomba';
import { PRESSAO_ESTATICA } from '../../src/motor/valoresReferencia';

const arredondar = (valor: number, casas: number) => Number(valor.toFixed(casas));

// tabela de referência aprovada na proposta da etapa 3, uma bomba em rotação plena
const TABELA = [
  { abertura: 100, vazao: 93.0, succao: 0.78, descarga: 4.54, corrente: 19.3, vibracao: 2.13, temperatura: 64.8 },
  { abertura: 75, vazao: 85.0, succao: 0.8, descarga: 4.8, corrente: 18.5, vibracao: 2.1, temperatura: 62.0 },
  { abertura: 50, vazao: 70.1, succao: 0.83, descarga: 5.21, corrente: 17.0, vibracao: 2.2, temperatura: 57.2 },
  { abertura: 25, vazao: 42.5, succao: 0.88, descarga: 5.78, corrente: 14.3, vibracao: 2.89, temperatura: 49.2 },
  { abertura: 0, vazao: 0, succao: 0.9, descarga: 6.1, corrente: 10.2, vibracao: 5.25, temperatura: 39.7 },
];

describe('balanço de pressão de referência', () => {
  it('fecha em 0,9 − 0,1 + 4,0 − 3,9 = 0,9 bar, a estática de onde partiu', () => {
    expect(PERDA_SUCCAO_REFERENCIA).toBeCloseTo(0.1, 9);
    expect(DIFERENCIAL_REFERENCIA).toBeCloseTo(4.0, 9);
    expect(PERDA_DESCARGA_REFERENCIA).toBeCloseTo(3.9, 9);
    expect(PRESSAO_ESTATICA - PERDA_SUCCAO_REFERENCIA + DIFERENCIAL_REFERENCIA - PERDA_DESCARGA_REFERENCIA).toBeCloseTo(
      PRESSAO_ESTATICA,
      9,
    );
  });

  it('o diferencial da bomba repõe exatamente as perdas de sucção e descarga', () => {
    expect(DIFERENCIAL_REFERENCIA).toBeCloseTo(PERDA_SUCCAO_REFERENCIA + PERDA_DESCARGA_REFERENCIA, 9);
  });

  it('divide os 3,9 bar da descarga em 1,95 na FCV-120 e 1,95 na tubulação com FT', () => {
    expect(PERDA_VALVULA_REFERENCIA).toBeCloseTo(1.95, 9);
    expect(PERDA_TUBULACAO_REFERENCIA).toBeCloseTo(1.95, 9);
    expect(PERDA_VALVULA_REFERENCIA + PERDA_TUBULACAO_REFERENCIA).toBeCloseTo(PERDA_DESCARGA_REFERENCIA, 9);
  });

  it('o ponto de 75% reproduz a especificação', () => {
    const ponto = pontoOperacao(1, 0.75);
    expect(ponto.vazao).toBeCloseTo(85, 9);
    expect(ponto.pressaoSuccao).toBeCloseTo(0.8, 9);
    expect(ponto.pressaoDescarga).toBeCloseTo(4.8, 9);
    expect(ponto.diferencialBomba).toBeCloseTo(4.0, 9);
  });
});

describe('tabela de referência em regime', () => {
  it.each(TABELA)('FCV-120 a $abertura%', (linha) => {
    const ponto = pontoOperacao(1, linha.abertura / 100);
    const corrente = correnteMotor(true, 1, ponto.vazao);

    expect(arredondar(ponto.vazao, 1)).toBe(linha.vazao);
    expect(arredondar(ponto.pressaoSuccao, 2)).toBe(linha.succao);
    expect(arredondar(ponto.pressaoDescarga, 2)).toBe(linha.descarga);
    expect(arredondar(corrente, 1)).toBe(linha.corrente);
    expect(arredondar(vibracaoBomba(1, ponto.vazao), 2)).toBe(linha.vibracao);
    expect(arredondar(temperaturaEquilibrio(corrente), 1)).toBe(linha.temperatura);
  });
});

describe('FCV-120: característica inerente linear', () => {
  it('o Kv é proporcional à abertura', () => {
    for (const a of [0, 0.1, 0.25, 0.5, 0.75, 1]) expect(coeficienteValvula(a)).toBeCloseTo(a, 12);
  });

  it('a vazão instalada não é proporcional à abertura: sai do equilíbrio com a bomba', () => {
    const razao = pontoOperacao(1, 0.5).vazao / pontoOperacao(1, 1).vazao;
    expect(razao).toBeGreaterThan(0.7);
    expect(razao).toBeLessThan(0.8);
  });

  it('fechar a válvula reduz vazão e corrente e sobe sucção e descarga', () => {
    let anterior = pontoOperacao(1, 1);
    for (let a = 0.95; a >= 0; a -= 0.05) {
      const ponto = pontoOperacao(1, Math.max(0, a));
      expect(ponto.vazao).toBeLessThan(anterior.vazao);
      expect(ponto.pressaoDescarga).toBeGreaterThan(anterior.pressaoDescarga);
      expect(ponto.pressaoSuccao).toBeGreaterThanOrEqual(anterior.pressaoSuccao);
      expect(correnteMotor(true, 1, ponto.vazao)).toBeLessThan(correnteMotor(true, 1, anterior.vazao));
      anterior = ponto;
    }
  });
});

describe('rotação e leis de afinidade', () => {
  it('sem rotação não há vazão nem diferencial, e as pressões ficam na estática', () => {
    const ponto = pontoOperacao(0, 0.75);
    expect(ponto.vazao).toBe(0);
    expect(ponto.diferencialBomba).toBe(0);
    expect(ponto.pressaoSuccao).toBe(PRESSAO_ESTATICA);
    expect(ponto.pressaoDescarga).toBe(PRESSAO_ESTATICA);
  });

  it('a vazão escala com a rotação', () => {
    expect(pontoOperacao(0.5, 0.75).vazao).toBeCloseTo(42.5, 9);
  });

  it('nada fica negativo em toda a faixa de rotação e abertura', () => {
    for (let n = 0; n <= 1; n += 0.1) {
      for (let a = 0; a <= 1; a += 0.1) {
        const ponto = pontoOperacao(n, a);
        expect(ponto.vazao).toBeGreaterThanOrEqual(0);
        expect(ponto.pressaoSuccao).toBeGreaterThanOrEqual(0);
        expect(ponto.diferencialBomba).toBeGreaterThanOrEqual(0);
        expect(vibracaoBomba(n, ponto.vazao)).toBeGreaterThanOrEqual(0);
        expect(correnteMotor(true, n, ponto.vazao)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('corrente, vibração e temperatura', () => {
  it('rotor bloqueado puxa 6 × 18,5 = 111 A', () => {
    expect(correnteMotor(true, 0, 0)).toBeCloseTo(111, 9);
  });

  it('motor desligado não puxa corrente, qualquer que seja a rotação', () => {
    expect(correnteMotor(false, 0.8, 60)).toBe(0);
  });

  it('com vazão zero e rotação plena o motor puxa 55% da nominal', () => {
    expect(correnteMotor(true, 1, 0)).toBeCloseTo(0.55 * 18.5, 9);
  });

  it('bomba parada não vibra', () => {
    expect(vibracaoBomba(0, 0)).toBe(0);
  });

  it('a temperatura de equilíbrio vai de 30 °C sem corrente a 62 °C com 18,5 A', () => {
    expect(temperaturaEquilibrio(0)).toBe(30);
    expect(temperaturaEquilibrio(18.5)).toBeCloseTo(62, 9);
  });
});
