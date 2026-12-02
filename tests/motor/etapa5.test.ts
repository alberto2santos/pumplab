import { describe, expect, it } from 'vitest';
import { avaliarAlarmes, reconhecerAlarme, reconciliarAlarmes } from '../../src/motor/alarmes';
import { diagnosticar } from '../../src/motor/diagnostico';
import { ESTADO_INICIAL } from '../../src/motor/estadoInicial';
import { criarAmostraTendencia, manterJanelaTendencia } from '../../src/motor/tendencias';
import { definirFalha } from '../../src/motor/comandos';
import type { EstadoPlanta } from '../../src/tipos/industrial';

describe('alarmes e reconhecimento', () => {
  it('mantém a planta normal sem alarmes e classifica falha injetada e operação a seco', () => {
    expect(avaliarAlarmes(ESTADO_INICIAL)).toEqual([]);

    const cavitacao = definirFalha(ESTADO_INICIAL, 'cavitacao', 'P-101', true);
    expect(avaliarAlarmes(cavitacao).find((item) => item.id === 'falha:cavitacao:P-101')?.prioridade).toBe('aviso');

    const seco = definirFalha(ESTADO_INICIAL, 'operacao_seca', 'P-101', true);
    expect(avaliarAlarmes(seco).find((item) => item.id === 'falha:operacao_seca:P-101')?.prioridade).toBe('critico');
  });

  it('não classifica corrente de partida como alarme de regime', () => {
    const conjunto = ESTADO_INICIAL.conjuntos[0];
    if (!conjunto) return;
    const partida: EstadoPlanta = {
      ...ESTADO_INICIAL,
      processo: { ...ESTADO_INICIAL.processo, pressaoSuccao: 0.6, vazao: 5 },
      conjuntos: [
        {
          ...conjunto,
          interno: { ...conjunto.interno, rotacao: 0.5 },
          leituras: { ...conjunto.leituras, corrente: 111 },
        },
        ESTADO_INICIAL.conjuntos[1],
      ],
    };

    const ids = avaliarAlarmes(partida).map((item) => item.id);
    expect(ids).not.toContain('corrente-alta:P-101');
    expect(ids).not.toContain('pressao-succao-baixa');
    expect(ids).not.toContain('vazao-baixa');
  });

  it('preserva reconhecimento e horário de ocorrência até normalizar o alarme', () => {
    const condicao = avaliarAlarmes(
      definirFalha(ESTADO_INICIAL, 'cavitacao', 'P-101', true),
    )[0];
    expect(condicao).toBeDefined();
    if (!condicao) return;

    const primeira = reconciliarAlarmes([], [], [condicao], 100);
    expect(primeira.ativos[0]?.ocorridoEm).toBe(100);
    const reconhecidos = reconhecerAlarme(primeira.ativos, condicao.id, 150);
    const persistente = reconciliarAlarmes(reconhecidos, primeira.historico, [condicao], 200);
    expect(persistente.ativos[0]?.ocorridoEm).toBe(100);
    expect(persistente.ativos[0]?.reconhecidoEm).toBe(150);

    const normalizado = reconciliarAlarmes(persistente.ativos, persistente.historico, [], 300);
    expect(normalizado.ativos).toEqual([]);
    expect(normalizado.historico[0]?.normalizadoEm).toBe(300);
    expect(normalizado.historico[0]?.reconhecidoEm).toBe(150);
  });
});

describe('diagnóstico explicável', () => {
  it('identifica o padrão combinado de sucção baixa, vazão reduzida e vibração elevada', () => {
    const conjunto = ESTADO_INICIAL.conjuntos[0];
    const estado: EstadoPlanta = {
      ...ESTADO_INICIAL,
      processo: {
        ...ESTADO_INICIAL.processo,
        pressaoSuccao: 0.6,
        vazao: 63,
      },
      conjuntos: [
        { ...conjunto, leituras: { ...conjunto.leituras, vibracao: 6 } },
        ESTADO_INICIAL.conjuntos[1],
      ],
    };

    const resultado = diagnosticar(estado, []);
    expect(resultado[0]?.id).toBe('cavitacao-provavel');
    expect(resultado[0]?.sintomas).toHaveLength(2);
    expect(resultado[0]?.causasPossiveis).toContain('Restrição no filtro FL-110 ou condição de alimentação inadequada.');
    expect(resultado[0]?.verificacoes.length).toBeGreaterThan(0);
  });

  it('relaciona queda observada de LT-100 a um diagnóstico de vazamento comum', () => {
    const primeiro = criarAmostraTendencia(ESTADO_INICIAL, 0);
    const ultimo = criarAmostraTendencia({
      ...ESTADO_INICIAL,
      processo: { ...ESTADO_INICIAL.processo, nivelReservatorio: 69 },
    }, 10);

    expect(diagnosticar(ESTADO_INICIAL, [primeiro, ultimo]).some((item) => item.id === 'nivel-em-queda')).toBe(true);
  });

  it('não interpreta a corrente transitória da partida como esforço elétrico sustentado', () => {
    const conjunto = ESTADO_INICIAL.conjuntos[0];
    if (!conjunto) return;
    const partida: EstadoPlanta = {
      ...ESTADO_INICIAL,
      processo: { ...ESTADO_INICIAL.processo, pressaoSuccao: 0.6, vazao: 5 },
      conjuntos: [
        {
          ...conjunto,
          interno: { ...conjunto.interno, rotacao: 0.5 },
          leituras: { ...conjunto.leituras, corrente: 111 },
        },
        ESTADO_INICIAL.conjuntos[1],
      ],
    };

    const ids = diagnosticar(partida, []).map((item) => item.id);
    expect(ids).not.toContain('esforco-termico-eletrico:P-101');
    expect(ids).not.toContain('restricao-succao');
    expect(ids).not.toContain('vazao-praticamente-nula');
  });
});

describe('amostragem de tendências', () => {
  it('registra tags de processo e bombas e mantém somente a janela recente', () => {
    const primeira = criarAmostraTendencia(ESTADO_INICIAL, 0);
    const dentroDaJanela = criarAmostraTendencia(ESTADO_INICIAL, 300);
    const maisRecente = criarAmostraTendencia(ESTADO_INICIAL, 300.2);
    const resultado = manterJanelaTendencia(
      manterJanelaTendencia([primeira], dentroDaJanela),
      maisRecente,
    );

    expect(primeira.leituras['FT-120']).toBe(85);
    expect(primeira.leituras['IT-101']).toBe(18.5);
    expect(resultado.map((item) => item.tempoSimuladoS)).toEqual([300, 300.2]);
  });

  it('limita a janela de cinco minutos a 1.500 amostras mesmo na borda temporal', () => {
    const amostras = Array.from({ length: 1_500 }, (_, indice) =>
      criarAmostraTendencia(ESTADO_INICIAL, (indice + 1) / 5),
    );
    const resultado = manterJanelaTendencia(
      amostras,
      criarAmostraTendencia(ESTADO_INICIAL, 300.2),
    );

    expect(resultado).toHaveLength(1_500);
    expect(resultado[0]?.tempoSimuladoS).toBe(0.4);
    expect(resultado.at(-1)?.tempoSimuladoS).toBe(300.2);
  });
});
