import { describe, expect, it } from 'vitest';
import { bloqueioReset, definirFalha, definirModo, partirBomba, resetarFalhaBomba } from '../../src/motor/comandos';
import { ESTADO_INICIAL } from '../../src/motor/estadoInicial';
import {
  motivoBloqueioTransferenciaAutomatica,
  PASSO_S,
  passo,
  SEM_RUIDO,
} from '../../src/motor/simulacao';
import type { AlvoFalha, EstadoPlanta, TipoFalha } from '../../src/tipos/industrial';

function simular(estado: EstadoPlanta, segundos: number): EstadoPlanta {
  let atual = estado;
  for (let i = 0; i < Math.round(segundos / PASSO_S); i++) atual = passo(atual, PASSO_S, SEM_RUIDO);
  return atual;
}

function ativar(estado: EstadoPlanta, tipo: TipoFalha, alvo: AlvoFalha): EstadoPlanta {
  return definirFalha(estado, tipo, alvo, true);
}

describe('efeitos graduais das falhas', () => {
  it('recusa alvos incompatíveis com o tipo de falha', () => {
    expect(() => ativar(ESTADO_INICIAL, 'vazamento', 'P-101')).toThrow('Alvo P-101 inválido para a falha vazamento.');
  });

  it('não salta no instante da injeção e aumenta de severidade progressivamente', () => {
    const injetada = ativar(ESTADO_INICIAL, 'cavitacao', 'P-101');
    expect(injetada.processo.vazao).toBe(85);

    const progresso = simular(injetada, 1);
    expect(progresso.falhas[0]?.severidade).toBeGreaterThan(0);
    expect(progresso.falhas[0]?.severidade).toBeLessThan(1);
    expect(progresso.processo.vazao).toBeLessThan(85);
    expect(progresso.processo.vazao).toBeGreaterThan(80);
  });

  it('ao desativar uma falha, os efeitos recuam gradualmente até desaparecer', () => {
    const aplicada = simular(ativar(ESTADO_INICIAL, 'cavitacao', 'P-101'), 60);
    const removendo = definirFalha(aplicada, 'cavitacao', 'P-101', false);
    const emTransicao = simular(removendo, 5);
    expect(emTransicao.falhas[0]?.severidade).toBeLessThan(aplicada.falhas[0]?.severidade ?? 1);
    expect(emTransicao.processo.vazao).toBeGreaterThan(aplicada.processo.vazao);
    expect(emTransicao.processo.vazao).toBeLessThan(85);

    const recuperada = simular(removendo, 120);
    expect(recuperada.falhas).toHaveLength(0);
    expect(recuperada.processo.vazao).toBe(85);
  });

  it('normaliza a ordem das injeções e não duplica o efeito do mesmo alvo', () => {
    const falhas = [
      ['cavitacao', 'P-101'],
      ['filtro_obstruido', 'FL-110'],
      ['desgaste_rolamento', 'P-101'],
      ['vazamento', 'CIRCUITO-COMUM'],
      ['desalinhamento', 'P-101'],
    ] as const;
    const aplicarEmOrdem = (lista: readonly (readonly [TipoFalha, AlvoFalha])[]) =>
      lista.reduce((estado, [tipo, alvo]) => definirFalha(estado, tipo, alvo, true), ESTADO_INICIAL);
    const crescente = aplicarEmOrdem(falhas);
    const decrescente = aplicarEmOrdem([...falhas].reverse());

    expect(crescente.falhas).toEqual(decrescente.falhas);
    expect(simular(crescente, 60)).toEqual(simular(decrescente, 60));
    expect(ativar(ativar(ESTADO_INICIAL, 'cavitacao', 'P-101'), 'cavitacao', 'P-101').falhas).toHaveLength(1);
  });

  it('cavitação reduz pressão e vazão e eleva a vibração à medida que progride', () => {
    const aplicada = simular(ativar(ESTADO_INICIAL, 'cavitacao', 'P-101'), 60);
    expect(aplicada.falhas[0]?.severidade).toBeGreaterThan(0.98);
    expect(aplicada.processo.vazao).toBeLessThan(70);
    expect(aplicada.processo.pressaoSuccao).toBeLessThan(0.7);
    expect(aplicada.conjuntos[0].leituras.vibracao).toBeGreaterThan(5);
  });

  it('obstrução do filtro restringe a sucção comum e reduz a vazão', () => {
    const aplicada = simular(ativar(ESTADO_INICIAL, 'filtro_obstruido', 'FL-110'), 60);
    expect(aplicada.processo.vazao).toBeLessThan(80);
    expect(aplicada.processo.pressaoSuccao).toBeLessThan(0.1);
  });

  it('operação a seco reduz a vazão e combina com desgaste e desalinhamento', () => {
    let estado = ativar(ESTADO_INICIAL, 'operacao_seca', 'P-101');
    estado = ativar(estado, 'desgaste_rolamento', 'P-101');
    estado = ativar(estado, 'desalinhamento', 'P-101');
    const aplicada = simular(estado, 60);
    expect(aplicada.processo.vazao).toBeLessThan(1);
    expect(aplicada.conjuntos[0].leituras.vibracao).toBeGreaterThan(12);
    expect(aplicada.conjuntos[0].interno.temperaturaMotor).toBeGreaterThan(62);
    expect(aplicada.falhas).toHaveLength(3);
  });

  it('vazamento reduz o nível gradualmente, sem salto no instante da injeção', () => {
    const injetada = ativar(ESTADO_INICIAL, 'vazamento', 'CIRCUITO-COMUM');
    expect(injetada.processo.nivelReservatorio).toBe(70);
    const aplicada = simular(injetada, 60);
    expect(aplicada.processo.nivelReservatorio).toBeLessThan(67);
    expect(aplicada.processo.nivelReservatorio).toBeGreaterThan(65);
  });

  it('desalinhamento e desgaste elevam vibração e aquecem os mancais ao longo do tempo', () => {
    let estado = ativar(ESTADO_INICIAL, 'desalinhamento', 'P-101');
    estado = ativar(estado, 'desgaste_rolamento', 'P-101');
    const aplicada = simular(estado, 60);
    expect(aplicada.conjuntos[0].leituras.vibracao).toBeGreaterThan(8);
    expect(aplicada.conjuntos[0].interno.temperaturaMotor).toBeGreaterThan(68);
    expect(aplicada.conjuntos[0].estado).toBe('rodando');
  });

  it('desalinhamento severo pode atingir a proteção térmica só após aquecimento sustentado', () => {
    let estado = definirModo(ESTADO_INICIAL, 'manual');
    estado = ativar(estado, 'desalinhamento', 'P-101');
    estado = simular(estado, 30);
    expect(estado.conjuntos[0].estado).toBe('rodando');
    expect(estado.conjuntos[0].interno.temperaturaMotor).toBeLessThan(95);

    estado = simular(estado, 400);
    expect(estado.conjuntos[0].estado).toBe('em_falha');
    expect(estado.conjuntos[0].protecaoTermica.causas).toContain('desalinhamento');
  });

  it('uma falha mecânica na reserva não aquece o motor enquanto ele está parado', () => {
    const estado = simular(ativar(ESTADO_INICIAL, 'desalinhamento', 'P-102'), 60);
    expect(estado.conjuntos[1].interno.temperaturaMotor).toBe(30);
  });

  it('combina as sete falhas sem extrapolar limites físicos', () => {
    let estado = ESTADO_INICIAL;
    const falhas: Array<[TipoFalha, AlvoFalha]> = [
      ['cavitacao', 'P-101'],
      ['filtro_obstruido', 'FL-110'],
      ['operacao_seca', 'P-101'],
      ['desgaste_rolamento', 'P-101'],
      ['vazamento', 'CIRCUITO-COMUM'],
      ['sobrecarga_motor', 'P-101'],
      ['desalinhamento', 'P-101'],
    ];
    for (const [tipo, alvo] of falhas) estado = ativar(estado, tipo, alvo);
    estado = simular(estado, 600);

    expect(estado.processo.nivelReservatorio).toBeGreaterThanOrEqual(0);
    expect(estado.processo.nivelReservatorio).toBeLessThanOrEqual(100);
    for (const valor of [
      estado.processo.pressaoSuccao,
      estado.processo.pressaoDescarga,
      estado.processo.vazao,
      ...estado.conjuntos.flatMap((conjunto) => [
        conjunto.leituras.corrente,
        conjunto.leituras.vibracao,
        conjunto.leituras.temperatura,
        conjunto.interno.rotacao,
      ]),
    ]) {
      expect(valor).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('proteção térmica e transferência automática', () => {
  it('desarma a P-101 por sobrecarga e só transfere após o rotor chegar a zero', () => {
    let estado = ativar(ESTADO_INICIAL, 'sobrecarga_motor', 'P-101');
    let observouDesaceleração = false;
    for (let i = 0; i < 6000; i++) {
      estado = passo(estado, PASSO_S, SEM_RUIDO);
      if (estado.conjuntos[0].estado === 'em_falha' && estado.conjuntos[0].interno.rotacao > 0) {
        expect(estado.conjuntos[1].estado).toBe('parada');
        observouDesaceleração = true;
      }
      if (estado.conjuntos[1].estado === 'rodando') break;
    }

    expect(observouDesaceleração).toBe(true);
    expect(estado.conjuntos[0].protecaoTermica.atuada).toBe(true);
    expect(estado.conjuntos[0].interno.rotacao).toBe(0);
    expect(estado.conjuntos[1].estado).toBe('rodando');
    expect(estado.conjuntos[1].interno.rotacao).toBe(0);
  });

  it('no modo manual o desarme térmico não parte a reserva', () => {
    let estado = definirModo(ESTADO_INICIAL, 'manual');
    estado = ativar(estado, 'sobrecarga_motor', 'P-101');
    estado = simular(estado, 600);
    expect(estado.conjuntos[0].estado).toBe('em_falha');
    expect(estado.conjuntos[1].estado).toBe('parada');
    const partida = partirBomba(estado, 'P-101');
    expect(partida.aceito).toBe(false);
    if (!partida.aceito) expect(partida.bloqueio.motivo).toBe('bomba_em_falha');
  });

  it.each([
    ['filtro_obstruido', 'FL-110'],
    ['vazamento', 'CIRCUITO-COMUM'],
  ] as const)('não transfere com %s comprometendo o circuito compartilhado', (tipo, alvo) => {
    let estado = ativar(ESTADO_INICIAL, 'sobrecarga_motor', 'P-101');
    estado = ativar(estado, tipo, alvo);
    estado = simular(estado, 600);
    expect(estado.conjuntos[0].estado).toBe('em_falha');
    expect(estado.conjuntos[1].estado).toBe('parada');
    expect(motivoBloqueioTransferenciaAutomatica(estado)).toContain('circuito hidráulico compartilhado');
  });

  it('não transfere quando a reserva tem uma falha própria', () => {
    let estado = ativar(ESTADO_INICIAL, 'sobrecarga_motor', 'P-101');
    estado = ativar(estado, 'desalinhamento', 'P-102');
    estado = simular(estado, 600);
    expect(estado.conjuntos[0].estado).toBe('em_falha');
    expect(estado.conjuntos[1].estado).toBe('parada');
    expect(motivoBloqueioTransferenciaAutomatica(estado)).toContain('Não existe bomba disponível');
  });
});

describe('reset manual da proteção térmica', () => {
  it('exige remover a causa, rotor parado e temperatura abaixo do limite de rearme', () => {
    let estado = ativar(ESTADO_INICIAL, 'sobrecarga_motor', 'P-101');
    for (let i = 0; i < 6000 && estado.conjuntos[0].estado !== 'em_falha'; i++) {
      estado = passo(estado, PASSO_S, SEM_RUIDO);
    }
    expect(estado.conjuntos[0].estado).toBe('em_falha');
    expect(bloqueioReset(estado, 'P-101')?.motivo).toBe('causa_ativa');

    estado = definirFalha(estado, 'sobrecarga_motor', 'P-101', false);
    expect(bloqueioReset(estado, 'P-101')?.motivo).toBe('rotor_em_movimento');
    estado = simular(estado, 20);
    expect(bloqueioReset(estado, 'P-101')?.motivo).toBe('temperatura_alta');
    estado = simular(estado, 160);
    expect(bloqueioReset(estado, 'P-101')).toBeNull();

    const reset = resetarFalhaBomba(estado, 'P-101');
    expect(reset.aceito).toBe(true);
    if (!reset.aceito) return;
    expect(reset.estado.conjuntos[0].estado).toBe('parada');
    expect(reset.estado.conjuntos[0].protecaoTermica.atuada).toBe(false);
    expect(reset.estado.conjuntos[1].estado).toBe('rodando');
    const depoisDoReset = simular(reset.estado, 60);
    expect(depoisDoReset.conjuntos[0].estado).toBe('parada');
    expect(depoisDoReset.conjuntos[1].estado).toBe('rodando');
  });
});
