import { describe, expect, it } from 'vitest';
import { criarGeradorRuido } from '../../src/motor/aleatorio';
import { definirModo, pararBomba, partirBomba, solicitarAberturaValvula, type ResultadoComando } from '../../src/motor/comandos';
import { ESTADO_INICIAL } from '../../src/motor/estadoInicial';
import { emVazaoNula, estadoGeral, PASSO_S, passo, SEM_RUIDO, situacaoBomba, type GeradorRuido } from '../../src/motor/simulacao';
import type { EstadoPlanta } from '../../src/tipos/industrial';

const arredondar = (valor: number, casas: number) => Number(valor.toFixed(casas));

function simular(estado: EstadoPlanta, segundos: number, ruido: GeradorRuido = SEM_RUIDO): EstadoPlanta {
  let atual = estado;
  for (let i = 0; i < Math.round(segundos / PASSO_S); i++) atual = passo(atual, PASSO_S, ruido);
  return atual;
}

function serie(estado: EstadoPlanta, segundos: number, ler: (e: EstadoPlanta) => number): number[] {
  const valores: number[] = [];
  let atual = estado;
  for (let i = 0; i < Math.round(segundos / PASSO_S); i++) {
    atual = passo(atual, PASSO_S, SEM_RUIDO);
    valores.push(ler(atual));
  }
  return valores;
}

function aceitar(resultado: ResultadoComando): EstadoPlanta {
  if (!resultado.aceito) throw new Error(`comando recusado: ${resultado.bloqueio.mensagem}`);
  return resultado.estado;
}

const emManual = (estado: EstadoPlanta) => definirModo(estado, 'manual');
const naoAumenta = (valores: number[]) => valores.every((v, i) => i === 0 || v <= (valores[i - 1] ?? v) + 1e-12);
const naoDiminui = (valores: number[]) => valores.every((v, i) => i === 0 || v >= (valores[i - 1] ?? v) - 1e-12);

// P-101 parada há um minuto: rotor parado, pressões na estática
const estacaoParada = () => simular(aceitar(pararBomba(emManual(ESTADO_INICIAL), 'P-101')), 60);

describe('regime inicial', () => {
  it('o estado inicial já está em regime e não deriva com o tempo', () => {
    const depois = simular(ESTADO_INICIAL, 60);
    expect(depois.processo.vazao).toBeCloseTo(85, 9);
    expect(depois.processo.pressaoSuccao).toBeCloseTo(0.8, 9);
    expect(depois.processo.pressaoDescarga).toBeCloseTo(4.8, 9);
    expect(depois.conjuntos[0].leituras.corrente).toBeCloseTo(18.5, 9);
    expect(depois.conjuntos[0].leituras.vibracao).toBeCloseTo(2.1, 9);
    expect(depois.conjuntos[0].interno.temperaturaMotor).toBeCloseTo(62, 9);
    expect(depois.conjuntos[1].interno.temperaturaMotor).toBe(30);
  });
});

describe('partida da P-102 com a estação parada', () => {
  const partida = () => aceitar(partirBomba(estacaoParada(), 'P-102'));

  it('a primeira leitura mostra a corrente de rotor bloqueado, cerca de 111 A', () => {
    expect(simular(partida(), PASSO_S).conjuntos[1].leituras.corrente).toBeCloseTo(111, 6);
  });

  it('a corrente cai de forma contínua enquanto o rotor acelera e se acomoda em 18,5 A', () => {
    const corrente = serie(partida(), 10, (e) => e.conjuntos[1].leituras.corrente);
    expect(naoAumenta(corrente)).toBe(true);
    expect(corrente.at(-1)).toBeCloseTo(18.5, 1);
  });

  it('a vazão sobe de forma contínua até 85 m³/h sem passar do alvo', () => {
    const vazao = serie(partida(), 10, (e) => e.processo.vazao);
    expect(naoDiminui(vazao)).toBe(true);
    expect(Math.max(...vazao)).toBeLessThanOrEqual(85);
    expect(vazao.at(-1)).toBeCloseTo(85, 1);
  });

  it('a descarga sobe até 4,8 bar e a sucção desce até 0,8 bar', () => {
    const depois = simular(partida(), 10);
    expect(depois.processo.pressaoDescarga).toBeCloseTo(4.8, 2);
    expect(depois.processo.pressaoSuccao).toBeCloseTo(0.8, 2);
  });

  it('o M-102 aquece aos poucos, sem salto entre leituras', () => {
    const temperatura = serie(partida(), 30, (e) => e.conjuntos[1].leituras.temperatura);
    const maiorSalto = Math.max(...temperatura.map((t, i) => (i === 0 ? 0 : t - (temperatura[i - 1] ?? t))));
    expect(naoDiminui(temperatura)).toBe(true);
    expect(maiorSalto).toBeLessThan(1);
  });
});

describe('parada da P-101', () => {
  const parada = () => aceitar(pararBomba(emManual(ESTADO_INICIAL), 'P-101'));

  it('a corrente zera já na primeira leitura', () => {
    expect(simular(parada(), PASSO_S).conjuntos[0].leituras.corrente).toBe(0);
  });

  it('vazão e vibração caem de forma contínua até zero', () => {
    const vazao = serie(parada(), 25, (e) => e.processo.vazao);
    const vibracao = serie(parada(), 25, (e) => e.conjuntos[0].leituras.vibracao);
    expect(naoAumenta(vazao)).toBe(true);
    expect(naoAumenta(vibracao)).toBe(true);
    expect(vazao.at(-1)).toBe(0);
    expect(vibracao.at(-1)).toBe(0);
  });

  it('sucção e descarga convergem para a pressão estática de 0,9 bar', () => {
    const depois = simular(parada(), 25);
    expect(depois.processo.pressaoSuccao).toBe(0.9);
    expect(depois.processo.pressaoDescarga).toBe(0.9);
  });

  it('o M-101 esfria gradualmente com constante de 2 min, sem mudança instantânea', () => {
    const umPasso = simular(parada(), PASSO_S);
    expect(umPasso.conjuntos[0].leituras.temperatura).toBe(62);

    const doisMinutos = simular(parada(), 120);
    expect(doisMinutos.conjuntos[0].interno.temperaturaMotor).toBeCloseTo(30 + 32 * Math.exp(-1), 6);
    expect(naoAumenta(serie(parada(), 120, (e) => e.conjuntos[0].interno.temperaturaMotor))).toBe(true);
  });
});

describe('FCV-120', () => {
  const pedir25 = () => solicitarAberturaValvula(ESTADO_INICIAL, 25);

  it('a efetiva corre atrás da solicitada a 10% por segundo', () => {
    expect(simular(pedir25(), 1).processo.aberturaValvula).toBe(65);
    expect(simular(pedir25(), 3).processo.aberturaValvula).toBe(45);
    expect(simular(pedir25(), 5).processo.aberturaValvula).toBe(25);
  });

  it('solicitada e efetiva são variáveis distintas durante o curso', () => {
    const meioDoCurso = simular(pedir25(), 2);
    expect(meioDoCurso.aberturaSolicitada).toBe(25);
    expect(meioDoCurso.processo.aberturaValvula).toBe(55);
  });

  it.each([
    { abertura: 100, vazao: 93.0, succao: 0.78, descarga: 4.54, corrente: 19.3, vibracao: 2.13, temperatura: 64.8 },
    { abertura: 50, vazao: 70.1, succao: 0.83, descarga: 5.21, corrente: 17.0, vibracao: 2.2, temperatura: 57.2 },
    { abertura: 25, vazao: 42.5, succao: 0.88, descarga: 5.78, corrente: 14.3, vibracao: 2.89, temperatura: 49.2 },
  ])('converge para a tabela de referência com $abertura%', (linha) => {
    const depois = simular(solicitarAberturaValvula(ESTADO_INICIAL, linha.abertura), 20 * 60);
    const p101 = depois.conjuntos[0];
    expect(arredondar(depois.processo.vazao, 1)).toBe(linha.vazao);
    expect(arredondar(depois.processo.pressaoSuccao, 2)).toBe(linha.succao);
    expect(arredondar(depois.processo.pressaoDescarga, 2)).toBe(linha.descarga);
    expect(arredondar(p101.leituras.corrente, 1)).toBe(linha.corrente);
    expect(arredondar(p101.leituras.vibracao, 2)).toBe(linha.vibracao);
    expect(arredondar(p101.interno.temperaturaMotor, 1)).toBe(linha.temperatura);
  });
});

describe('vazão nula: bomba rodando com a FCV-120 fechada', () => {
  const fechada = () => simular(solicitarAberturaValvula(ESTADO_INICIAL, 0), 15);

  it('não há vazão, a descarga vai a 6,1 bar, a corrente cai a 10,2 A e a vibração sobe a 5,25 mm/s', () => {
    const estado = fechada();
    expect(estado.processo.vazao).toBe(0);
    expect(estado.processo.pressaoDescarga).toBeCloseTo(6.1, 9);
    expect(arredondar(estado.conjuntos[0].leituras.corrente, 1)).toBe(10.2);
    expect(estado.conjuntos[0].leituras.vibracao).toBeCloseTo(5.25, 9);
  });

  it('a condição é identificada', () => {
    expect(emVazaoNula(fechada())).toBe(true);
  });

  it('não vale com a válvula minimamente aberta nem com a bomba parada', () => {
    expect(emVazaoNula(simular(solicitarAberturaValvula(ESTADO_INICIAL, 1), 15))).toBe(false);
    const semBomba = aceitar(pararBomba(emManual(fechada()), 'P-101'));
    expect(emVazaoNula(semBomba)).toBe(false);
  });
});

describe('limites físicos', () => {
  it('nada fica negativo numa sequência longa de comandos com ruído', () => {
    const ruido = criarGeradorRuido(2024);
    let sorteio = 7;
    const proximo = () => (sorteio = (sorteio * 1103515245 + 12345) % 2147483648) / 2147483648;

    let estado = emManual(ESTADO_INICIAL);
    for (let i = 0; i < 6000; i++) {
      if (i % 25 === 0) {
        const acao = proximo();
        const bomba = proximo() < 0.5 ? 'P-101' : 'P-102';
        if (acao < 0.4) estado = solicitarAberturaValvula(estado, proximo() * 120 - 10);
        else if (acao < 0.7) {
          const r = partirBomba(estado, bomba);
          if (r.aceito) estado = r.estado;
        } else {
          const r = pararBomba(estado, bomba);
          if (r.aceito) estado = r.estado;
        }
      }
      estado = passo(estado, PASSO_S, ruido);

      const { processo } = estado;
      for (const valor of [processo.pressaoSuccao, processo.pressaoDescarga, processo.vazao]) expect(valor).toBeGreaterThanOrEqual(0);
      expect(processo.aberturaValvula).toBeGreaterThanOrEqual(0);
      expect(processo.aberturaValvula).toBeLessThanOrEqual(100);
      expect(processo.nivelReservatorio).toBeGreaterThanOrEqual(0);
      expect(processo.nivelReservatorio).toBeLessThanOrEqual(100);
      for (const c of estado.conjuntos) {
        expect(c.leituras.corrente).toBeGreaterThanOrEqual(0);
        expect(c.leituras.vibracao).toBeGreaterThanOrEqual(0);
        expect(c.leituras.temperatura).toBeGreaterThanOrEqual(0);
        expect(c.interno.rotacao).toBeGreaterThanOrEqual(0);
        expect(c.interno.rotacao).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('ruído', () => {
  const rodar = (semente: number) => simular(ESTADO_INICIAL, 20, criarGeradorRuido(semente));

  it('a mesma semente reproduz exatamente a mesma execução', () => {
    expect(rodar(7)).toEqual(rodar(7));
  });

  it('outra semente muda as leituras', () => {
    expect(rodar(7).processo.vazao).not.toBe(rodar(8).processo.vazao);
  });

  it('o que está em zero fica em zero', () => {
    const p102 = rodar(7).conjuntos[1].leituras;
    expect(p102.corrente).toBe(0);
    expect(p102.vibracao).toBe(0);
  });

  it('é leve: a vazão não sai de 3 desvios (1,5%) em torno de 85 m³/h', () => {
    const ruido = criarGeradorRuido(99);
    let estado = ESTADO_INICIAL;
    for (let i = 0; i < 1000; i++) {
      estado = passo(estado, PASSO_S, ruido);
      expect(Math.abs(estado.processo.vazao / 85 - 1)).toBeLessThanOrEqual(0.015 + 1e-12);
    }
  });
});

describe('conjuntos independentes', () => {
  // a troca espera o rotor da P-101 parar, como manda o intertravamento
  const p101ParadaDeVez = () => simular(aceitar(pararBomba(emManual(ESTADO_INICIAL), 'P-101')), 20);

  it('M-101 esfria enquanto M-102 aquece, cada um com a sua temperatura', () => {
    const troca = aceitar(partirBomba(p101ParadaDeVez(), 'P-102'));
    const depois = simular(troca, 60);
    expect(depois.conjuntos[0].interno.temperaturaMotor).toBeLessThan(62);
    expect(depois.conjuntos[1].interno.temperaturaMotor).toBeGreaterThan(30);
  });

  it('a temperatura do M-101 é a mesma com ou sem a P-102 partindo', () => {
    const soParou = p101ParadaDeVez();
    const parouEPartiu = aceitar(partirBomba(soParou, 'P-102'));
    const t101 = (e: EstadoPlanta) => e.conjuntos[0].interno.temperaturaMotor;
    expect(serie(parouEPartiu, 60, t101)).toEqual(serie(soParou, 60, t101));
  });

  it('cada conjunto segue com seus próprios objetos depois de um passo', () => {
    const [p101, p102] = simular(ESTADO_INICIAL, PASSO_S).conjuntos;
    expect(p101.leituras).not.toBe(p102.leituras);
    expect(p101.interno).not.toBe(p102.interno);
  });
});

// P-101 parada há tempo suficiente para o rotor ter zerado
const p101Desligada = () => simular(aceitar(pararBomba(emManual(ESTADO_INICIAL), 'P-101')), 20);

describe('comandos da etapa 2 com o motor rodando', () => {
  it('o intertravamento continua recusando a segunda bomba', () => {
    const resultado = partirBomba(simular(emManual(ESTADO_INICIAL), 30), 'P-102');
    expect(resultado.aceito).toBe(false);
    if (!resultado.aceito) expect(resultado.bloqueio.motivo).toBe('intertravamento');
  });

  it('a P-102 só parte quando a P-101 atinge rotação zero, passo a passo', () => {
    let estado = aceitar(pararBomba(emManual(ESTADO_INICIAL), 'P-101'));
    let passos = 0;

    // enquanto o rotor da P-101 gira, cada tentativa é recusada pelo intertravamento, inclusive com a vazão já em zero
    while (estado.conjuntos[0].interno.rotacao > 0) {
      const tentativa = partirBomba(estado, 'P-102');
      expect(tentativa.aceito).toBe(false);
      if (!tentativa.aceito) expect(tentativa.bloqueio.mensagem).toContain('ainda está desacelerando');
      estado = passo(estado, PASSO_S, SEM_RUIDO);
      passos += 1;
    }

    // a desaceleração dura cerca de 18 s com a constante de 2 s e o corte de 0,01% do rotor
    expect(passos * PASSO_S).toBeGreaterThan(15);
    expect(passos * PASSO_S).toBeLessThan(20);
    expect(situacaoBomba(estado.conjuntos[0])).toBe('parada');

    const depois = simular(aceitar(partirBomba(estado, 'P-102')), 10);
    expect(depois.conjuntos[1].interno.vazao).toBeCloseTo(85, 1);
    expect(depois.conjuntos[0].interno.vazao).toBe(0);
  });

  it('a recusa por desaceleração vale também para a P-101 enquanto a P-102 desacelera', () => {
    const p102Rodando = simular(aceitar(partirBomba(p101Desligada(), 'P-102')), 15);
    const p102Desacelerando = simular(aceitar(pararBomba(p102Rodando, 'P-102')), 2);
    const resultado = partirBomba(p102Desacelerando, 'P-101');
    expect(resultado.aceito).toBe(false);
    if (!resultado.aceito) expect(resultado.bloqueio.mensagem).toContain('P-102 ainda está desacelerando');
  });

  it('o automático continua bloqueando partida e parada pelo operador', () => {
    expect(partirBomba(simular(ESTADO_INICIAL, 5), 'P-102').aceito).toBe(false);
  });
});

describe('situação operacional: rodando, desacelerando e parada', () => {
  const parada = () => aceitar(pararBomba(emManual(ESTADO_INICIAL), 'P-101'));

  it('bomba energizada está rodando', () => {
    expect(situacaoBomba(ESTADO_INICIAL.conjuntos[0])).toBe('rodando');
  });

  it('logo depois do comando de parada a P-101 desacelera, com o rotor ainda girando', () => {
    const umSegundo = simular(parada(), 1).conjuntos[0];
    expect(umSegundo.interno.rotacao).toBeGreaterThan(0);
    expect(situacaoBomba(umSegundo)).toBe('desacelerando');
  });

  it('continua desacelerando enquanto o rotor gira, mesmo com a vazão já arredondando para zero', () => {
    const dozeSegundos = simular(parada(), 12).conjuntos[0];
    expect(dozeSegundos.interno.vazao).toBeLessThan(0.5);
    expect(situacaoBomba(dozeSegundos)).toBe('desacelerando');
  });

  it('fica parada quando o próprio rotor simulado zera a rotação', () => {
    const vinteSegundos = simular(parada(), 20).conjuntos[0];
    expect(vinteSegundos.interno.rotacao).toBe(0);
    expect(situacaoBomba(vinteSegundos)).toBe('parada');
  });

  it('a P-102 em reserva, sem nunca ter girado, está parada', () => {
    expect(situacaoBomba(ESTADO_INICIAL.conjuntos[1])).toBe('parada');
  });

  it('falha tem precedência mesmo com o rotor ainda girando', () => {
    const p101 = ESTADO_INICIAL.conjuntos[0];
    expect(situacaoBomba({ ...p101, estado: 'em_falha' })).toBe('em_falha');
  });
});

describe('estado geral da estação', () => {
  it('fica parada quando nenhuma bomba roda', () => {
    expect(estadoGeral(estacaoParada())).toBe('parada');
  });

  it('fica normal com uma bomba rodando', () => {
    expect(estadoGeral(ESTADO_INICIAL)).toBe('normal');
  });
});
