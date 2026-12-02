import { describe, expect, it } from 'vitest';
import {
  bloqueioParada,
  bloqueioPartida,
  definirModo,
  pararBomba,
  partirBomba,
  solicitarAberturaValvula,
} from '../../src/motor/comandos';
import { ESTADO_INICIAL } from '../../src/motor/estadoInicial';
import type { EstadoBomba, EstadoPlanta } from '../../src/tipos/industrial';

// a rotação acompanha o estado: bomba parada aqui é bomba com o rotor já parado
function emManual(p101: EstadoBomba, p102: EstadoBomba): EstadoPlanta {
  const [c101, c102] = ESTADO_INICIAL.conjuntos;
  const rotacao = (estado: EstadoBomba) => (estado === 'rodando' ? 1 : 0);
  return {
    ...ESTADO_INICIAL,
    modo: 'manual',
    conjuntos: [
      { ...c101, estado: p101, interno: { ...c101.interno, rotacao: rotacao(p101) } },
      { ...c102, estado: p102, interno: { ...c102.interno, rotacao: rotacao(p102) } },
    ],
  };
}

function comRotacao(estado: EstadoPlanta, rotacaoP101: number): EstadoPlanta {
  const [c101, c102] = estado.conjuntos;
  return { ...estado, conjuntos: [{ ...c101, interno: { ...c101.interno, rotacao: rotacaoP101 } }, c102] };
}

function aceitar(resultado: ReturnType<typeof partirBomba>): EstadoPlanta {
  if (!resultado.aceito) throw new Error(`comando recusado: ${resultado.bloqueio.mensagem}`);
  return resultado.estado;
}

describe('modo automático', () => {
  it('recusa a partida pedida pelo operador e explica como liberar', () => {
    const resultado = partirBomba(ESTADO_INICIAL, 'P-102');
    expect(resultado.aceito).toBe(false);
    if (resultado.aceito) return;
    expect(resultado.bloqueio.motivo).toBe('modo_automatico');
    expect(resultado.bloqueio.mensagem).toContain('modo manual');
  });

  it('recusa a parada pedida pelo operador', () => {
    const resultado = pararBomba(ESTADO_INICIAL, 'P-101');
    expect(resultado.aceito).toBe(false);
    if (resultado.aceito) return;
    expect(resultado.bloqueio.motivo).toBe('modo_automatico');
  });

  it('mantém o estado demonstrativo, sem trocar bombas sozinho', () => {
    const estado = definirModo(emManual('parada', 'parada'), 'automatico');
    expect(estado.conjuntos.map((c) => c.estado)).toEqual(['parada', 'parada']);
  });

  it('continua aceitando a válvula, que é do operador nos dois modos', () => {
    const estado = solicitarAberturaValvula(ESTADO_INICIAL, 40);
    expect(estado.modo).toBe('automatico');
    expect(estado.aberturaSolicitada).toBe(40);
  });
});

describe('partida e parada em manual', () => {
  it('parte uma bomba parada quando nenhuma outra roda', () => {
    const estado = aceitar(partirBomba(emManual('parada', 'parada'), 'P-102'));
    expect(estado.conjuntos[1].estado).toBe('rodando');
    expect(estado.conjuntos[0].estado).toBe('parada');
  });

  it('para uma bomba sem mexer na outra', () => {
    const estado = aceitar(pararBomba(emManual('rodando', 'parada'), 'P-101'));
    expect(estado.conjuntos[0].estado).toBe('parada');
    expect(estado.conjuntos[1].estado).toBe('parada');
  });

  it('recusa partir uma bomba que já está rodando', () => {
    expect(bloqueioPartida(emManual('rodando', 'parada'), 'P-101')?.motivo).toBe('ja_rodando');
  });

  it('recusa parar uma bomba que não está rodando', () => {
    expect(bloqueioParada(emManual('rodando', 'parada'), 'P-102')?.motivo).toBe('nao_rodando');
  });

  it('não altera o estado original ao aplicar um comando', () => {
    const original = emManual('rodando', 'parada');
    pararBomba(original, 'P-101');
    expect(original.conjuntos[0].estado).toBe('rodando');
  });
});

describe('intertravamento de uma bomba por vez', () => {
  it('recusa partir a P-102 com a P-101 rodando e diz qual bomba parar', () => {
    const resultado = partirBomba(emManual('rodando', 'parada'), 'P-102');
    expect(resultado.aceito).toBe(false);
    if (resultado.aceito) return;
    expect(resultado.bloqueio.motivo).toBe('intertravamento');
    expect(resultado.bloqueio.mensagem).toContain('Pare a P-101');
  });

  it('vale nos dois sentidos', () => {
    expect(bloqueioPartida(emManual('parada', 'rodando'), 'P-101')?.motivo).toBe('intertravamento');
  });

  it('não desliga nem alterna a bomba que está rodando', () => {
    const estado = emManual('rodando', 'parada');
    partirBomba(estado, 'P-102');
    expect(estado.conjuntos[0].estado).toBe('rodando');
    expect(estado.conjuntos[1].estado).toBe('parada');
  });

  it('parada comandada não basta: com o rotor da P-101 ainda girando, a P-102 é recusada', () => {
    const comandadaParada = aceitar(pararBomba(emManual('rodando', 'parada'), 'P-101'));
    const resultado = partirBomba(comandadaParada, 'P-102');
    expect(resultado.aceito).toBe(false);
    if (resultado.aceito) return;
    expect(resultado.bloqueio.motivo).toBe('intertravamento');
    expect(resultado.bloqueio.mensagem).toContain('ainda está desacelerando');
  });

  it('qualquer rotação residual bloqueia, por menor que seja', () => {
    const quaseParada = comRotacao(emManual('parada', 'parada'), 0.0002);
    expect(bloqueioPartida(quaseParada, 'P-102')?.motivo).toBe('intertravamento');
  });

  it('libera a partida só quando a rotação da outra bomba chega a zero', () => {
    const rotorParado = comRotacao(emManual('parada', 'parada'), 0);
    const estado = aceitar(partirBomba(rotorParado, 'P-102'));
    expect(estado.conjuntos.map((c) => c.estado)).toEqual(['parada', 'rodando']);
  });

  it('a explicação diz se a outra bomba está rodando ou só desacelerando', () => {
    expect(bloqueioPartida(emManual('rodando', 'parada'), 'P-102')?.mensagem).toContain('Pare a P-101');
    expect(bloqueioPartida(comRotacao(emManual('parada', 'parada'), 0.5), 'P-102')?.mensagem).toContain('Aguarde a rotação chegar a zero');
  });

  it('o modo automático tem precedência sobre o intertravamento na explicação', () => {
    const automatico = definirModo(emManual('rodando', 'parada'), 'automatico');
    expect(bloqueioPartida(automatico, 'P-102')?.motivo).toBe('modo_automatico');
  });
});

describe('abertura solicitada da FCV-120', () => {
  it('limita o pedido entre 0 e 100%', () => {
    expect(solicitarAberturaValvula(ESTADO_INICIAL, 130).aberturaSolicitada).toBe(100);
    expect(solicitarAberturaValvula(ESTADO_INICIAL, -5).aberturaSolicitada).toBe(0);
  });

  it('trabalha em passos de 1%', () => {
    expect(solicitarAberturaValvula(ESTADO_INICIAL, 42.6).aberturaSolicitada).toBe(43);
  });

  it('ignora um valor que não é número', () => {
    expect(solicitarAberturaValvula(ESTADO_INICIAL, Number.NaN)).toBe(ESTADO_INICIAL);
  });

  it('muda só a abertura solicitada; a efetiva é leitura da planta', () => {
    const estado = solicitarAberturaValvula(ESTADO_INICIAL, 30);
    expect(estado.aberturaSolicitada).toBe(30);
    expect(estado.processo.aberturaValvula).toBe(ESTADO_INICIAL.processo.aberturaValvula);
  });
});
