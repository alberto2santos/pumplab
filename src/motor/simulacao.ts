import type {
  ConjuntoMotobomba,
  EstadoEstacao,
  EstadoPlanta,
  SituacaoBomba,
} from '../tipos/industrial';
import { correnteMotor, pontoOperacao, temperaturaEquilibrio, vibracaoBomba } from './modeloBomba';
import { severidadeBomba, severidadeDaFalha, avancarFalhas } from './falhas';
import {
  AUMENTO_TEMPERATURA_CAVITACAO_C,
  AUMENTO_TEMPERATURA_DESALINHAMENTO_C,
  AUMENTO_TEMPERATURA_ROLAMENTO_C,
  AUMENTO_TEMPERATURA_SECO_C,
  AUMENTO_VIBRACAO_CAVITACAO,
  AUMENTO_VIBRACAO_DESALINHAMENTO,
  AUMENTO_VIBRACAO_FILTRO,
  AUMENTO_VIBRACAO_ROLAMENTO,
  AUMENTO_VIBRACAO_SECO,
  CONSTANTE_ACELERACAO_S,
  CONSTANTE_DESACELERACAO_S,
  CONSTANTE_TERMICA_S,
  FATOR_CORRENTE_SOBRECARGA,
  FATOR_RUIDO_CAVITACAO,
  FRACAO_VAZAO_REMANESCENTE_SECO,
  NIVEL_MINIMO_TRANSFERENCIA,
  PRESSAO_ESTATICA,
  PROCESSO_NORMAL,
  REDUCAO_VAZAO_CAVITACAO,
  RUIDO,
  TEMPERATURA_DESARME_C,
  VARIACAO_PRESSAO_NIVEL_BAR_POR_PORCENTO,
  VAZAMENTO_NIVEL_PORCENTO_S,
  QUEDA_ALTURA_CAVITACAO_BAR,
  QUEDA_PRESSAO_SUCCAO_CAVITACAO_BAR,
  VELOCIDADE_ATUADOR_PORCENTO_S,
} from './valoresReferencia';

// 10 Hz com passo fixo: o tempo simulado não depende de quanto o navegador atrasou o temporizador
export const PASSO_S = 0.1;

// sorteia um valor da normal padrão; nos testes entra um gerador com semente ou SEM_RUIDO
export type GeradorRuido = () => number;
export const SEM_RUIDO: GeradorRuido = () => 0;

// primeira ordem com a solução exata no passo: chega ao alvo sem nunca passar dele, qualquer que seja o dt
function aproximar(atual: number, alvo: number, constante: number, dt: number): number {
  return alvo + (atual - alvo) * Math.exp(-dt / constante);
}

function avancarRotor(rotacao: number, energizado: boolean, dt: number): number {
  const nova = energizado
    ? aproximar(rotacao, 1, CONSTANTE_ACELERACAO_S, dt)
    : aproximar(rotacao, 0, CONSTANTE_DESACELERACAO_S, dt);
  // abaixo de 0,01% da rotação o rotor está parado; evita arrastar números minúsculos para sempre
  return nova < 1e-4 ? 0 : nova;
}

// o atuador anda com velocidade limitada; não é inércia de primeira ordem, é curso por segundo
function moverAtuador(efetiva: number, solicitada: number, dt: number): number {
  const passoMaximo = VELOCIDADE_ATUADOR_PORCENTO_S * dt;
  if (Math.abs(solicitada - efetiva) <= passoMaximo) return solicitada;
  return efetiva + Math.sign(solicitada - efetiva) * passoMaximo;
}

function sortear(ruido: GeradorRuido): number {
  // limitado a 3 desvios para o ruído continuar leve mesmo num sorteio raro
  return Math.min(3, Math.max(-3, ruido()));
}

// ruído proporcional ao valor: o que está em zero fica em zero, e nenhuma leitura sai negativa
function medir(valor: number, desvioRelativo: number, ruido: GeradorRuido): number {
  return Math.max(0, valor * (1 + desvioRelativo * sortear(ruido)));
}

/*
  Um passo da planta. As leituras são amostradas no início do passo, a partir do estado atual; depois as três
  inércias avançam dt: rotor de cada bomba, atuador da FCV-120 e temperatura de cada motor. Pressões, vazão,
  corrente e vibração não têm inércia própria: seguem o rotor e a válvula pelas relações de modeloBomba.ts.
*/
export function passo(estado: EstadoPlanta, dt: number, ruido: GeradorRuido): EstadoPlanta {
  const [p101, p102] = estado.conjuntos;
  const abertura = estado.processo.aberturaValvula;
  const nivelAnterior = estado.processo.nivelReservatorio;
  const falhas = estado.falhas;
  const obstrucaoFiltro = severidadeDaFalha(falhas, 'filtro_obstruido', 'FL-110');
  const vazamento = severidadeDaFalha(falhas, 'vazamento', 'CIRCUITO-COMUM');
  const nivel = Math.max(0, nivelAnterior - vazamento * VAZAMENTO_NIVEL_PORCENTO_S * dt);
  const pressaoEstatica =
    PRESSAO_ESTATICA + (nivelAnterior - PROCESSO_NORMAL.nivelReservatorio) * VARIACAO_PRESSAO_NIVEL_BAR_POR_PORCENTO;

  // a bomba mais rápida domina o coletor; a retenção da outra fecha e ela fica sem vazão
  const dominante = p101.interno.rotacao >= p102.interno.rotacao ? p101.bomba : p102.bomba;
  const pontoBase = pontoOperacao(
    Math.max(p101.interno.rotacao, p102.interno.rotacao),
    abertura / 100,
    obstrucaoFiltro,
    pressaoEstatica,
  );
  const cavitacao = severidadeBomba(falhas, 'cavitacao', dominante);
  const operacaoSeca = severidadeBomba(falhas, 'operacao_seca', dominante);
  const fatorRuidoHidraulico = 1 + FATOR_RUIDO_CAVITACAO * cavitacao;
  const vazaoFator =
    (1 - REDUCAO_VAZAO_CAVITACAO * cavitacao) *
    (1 - (1 - FRACAO_VAZAO_REMANESCENTE_SECO) * operacaoSeca);
  const pressaoSuccaoPonto = Math.max(
    0,
    pontoBase.pressaoSuccao -
      QUEDA_PRESSAO_SUCCAO_CAVITACAO_BAR * cavitacao -
      QUEDA_PRESSAO_SUCCAO_CAVITACAO_BAR * operacaoSeca,
  );
  const diferencialPonto = Math.max(
    0,
    pontoBase.diferencialBomba * (1 - operacaoSeca) - QUEDA_ALTURA_CAVITACAO_BAR * cavitacao,
  );
  const ponto = {
    ...pontoBase,
    vazao: pontoBase.vazao * vazaoFator,
    pressaoSuccao: pressaoSuccaoPonto,
    pressaoDescarga: pressaoSuccaoPonto + diferencialPonto,
    diferencialBomba: diferencialPonto,
  };

  // cada conjunto usa só o próprio estado interno: nenhuma variável é compartilhada entre M-101 e M-102
  const avancarConjunto = (c: ConjuntoMotobomba): ConjuntoMotobomba => {
    const energizado = c.estado === 'rodando' && !c.protecaoTermica.atuada;
    const vazao = c.bomba === dominante ? ponto.vazao : 0;
    const sobrecarga = severidadeBomba(falhas, 'sobrecarga_motor', c.bomba);
    const desgaste = severidadeBomba(falhas, 'desgaste_rolamento', c.bomba);
    const desalinhamento = severidadeBomba(falhas, 'desalinhamento', c.bomba);
    const cavitacaoBomba = severidadeBomba(falhas, 'cavitacao', c.bomba);
    const secoBomba = severidadeBomba(falhas, 'operacao_seca', c.bomba);
    const filtro = obstrucaoFiltro;
    const corrente = correnteMotor(
      energizado,
      c.interno.rotacao,
      vazao,
      1 + (FATOR_CORRENTE_SOBRECARGA - 1) * sobrecarga,
    );
    const temperaturaMotor = c.interno.temperaturaMotor;
    const vibracaoBase = vibracaoBomba(c.interno.rotacao, vazao);
    const fatorTermicoMecanico = c.interno.rotacao;
    const vibracaoFalhas =
      c.interno.rotacao *
      (AUMENTO_VIBRACAO_CAVITACAO * cavitacaoBomba +
        AUMENTO_VIBRACAO_SECO * secoBomba +
        AUMENTO_VIBRACAO_ROLAMENTO * desgaste +
        AUMENTO_VIBRACAO_DESALINHAMENTO * desalinhamento +
        (c.bomba === dominante ? AUMENTO_VIBRACAO_FILTRO * filtro : 0));
    const temperaturaAlvo =
      temperaturaEquilibrio(corrente) +
      fatorTermicoMecanico *
        (AUMENTO_TEMPERATURA_CAVITACAO_C * cavitacaoBomba +
          AUMENTO_TEMPERATURA_SECO_C * secoBomba +
          AUMENTO_TEMPERATURA_ROLAMENTO_C * desgaste +
          AUMENTO_TEMPERATURA_DESALINHAMENTO_C * desalinhamento);
    const temperaturaProxima = aproximar(temperaturaMotor, temperaturaAlvo, CONSTANTE_TERMICA_S, dt);
    const desarmeTermico = energizado && temperaturaProxima >= TEMPERATURA_DESARME_C;
    const causasDesarme = falhas
      .filter(
        (falha) =>
          (falha.ativa || falha.severidade > 0) &&
          (falha.alvo === c.bomba || falha.alvo === 'FL-110' || falha.alvo === 'CIRCUITO-COMUM'),
      )
      .map((falha) => falha.tipo)
      .sort();
    const correnteRuido = RUIDO.corrente;
    const vibracaoRuido = RUIDO.vibracao * (1 + FATOR_RUIDO_CAVITACAO * cavitacaoBomba);
    return {
      ...c,
      estado: desarmeTermico ? 'em_falha' : c.estado,
      protecaoTermica: desarmeTermico
        ? { atuada: true, causas: causasDesarme }
        : c.protecaoTermica,
      leituras: {
        corrente: medir(corrente, correnteRuido, ruido),
        vibracao: medir(vibracaoBase + vibracaoFalhas, vibracaoRuido, ruido),
        temperatura: Math.max(0, temperaturaMotor + RUIDO.temperaturaGrausC * sortear(ruido)),
      },
      interno: {
        rotacao: avancarRotor(c.interno.rotacao, energizado && !desarmeTermico, dt),
        // a corrente de partida também aquece: partidas seguidas somam calor
        temperaturaMotor: temperaturaProxima,
        vazao,
      },
    };
  };

  const proximo: EstadoPlanta = {
    ...estado,
    processo: {
      nivelReservatorio: nivel,
      pressaoSuccao: medir(ponto.pressaoSuccao, RUIDO.pressao * fatorRuidoHidraulico, ruido),
      pressaoDescarga: medir(ponto.pressaoDescarga, RUIDO.pressao * fatorRuidoHidraulico, ruido),
      vazao: medir(ponto.vazao, RUIDO.vazao * fatorRuidoHidraulico, ruido),
      // o posicionador não tem ruído: a efetiva é estado e leitura ao mesmo tempo
      aberturaValvula: moverAtuador(abertura, estado.aberturaSolicitada, dt),
    },
    conjuntos: [avancarConjunto(p101), avancarConjunto(p102)],
    falhas: avancarFalhas(falhas, dt),
  };

  if (podeTransferirAutomaticamente(proximo)) {
    return {
      ...proximo,
      conjuntos: [proximo.conjuntos[0], { ...proximo.conjuntos[1], estado: 'rodando' }],
    };
  }
  return proximo;
}

/*
  Situação operacional do conjunto. Depois do comando de parada o motor já está desligado, mas o rotor segue
  girando pela inércia: isso é "desacelerando". Vira "parada" quando o próprio rotor simulado zera a rotação
  (o corte de 0,01% em avancarRotor), sem limiar novo. Falha tem precedência sobre qualquer outra situação.
*/
export function situacaoBomba(conjunto: ConjuntoMotobomba): SituacaoBomba {
  if (conjunto.estado === 'em_falha') return 'em_falha';
  if (conjunto.estado === 'rodando') return 'rodando';
  return conjunto.interno.rotacao > 0 ? 'desacelerando' : 'parada';
}

export function estadoGeral(estado: EstadoPlanta): EstadoEstacao {
  if (estado.conjuntos.some((c) => c.estado === 'em_falha')) return 'falha';
  if (
    estado.alarmesAtivos > 0 ||
    estado.falhas.some((falha) => falha.ativa || falha.severidade > 0)
  ) {
    return 'alarme';
  }
  return estado.conjuntos.some((c) => c.estado === 'rodando') ? 'normal' : 'parada';
}

export function motivoBloqueioTransferenciaAutomatica(estado: EstadoPlanta): string | null {
  if (estado.modo !== 'automatico' || estado.conjuntos[0].estado !== 'em_falha') return null;
  const [principal, reserva] = estado.conjuntos;
  if (principal.interno.rotacao > 0) return 'A transferência aguarda a rotação da P-101 chegar a zero.';
  if (reserva.estado === 'em_falha' || reserva.protecaoTermica.atuada) {
    return 'P-101 desarmada; a P-102 também está em falha. Não existe bomba disponível para assumir a operação.';
  }
  if (reserva.estado !== 'parada' || reserva.interno.rotacao > 0) {
    return 'P-101 desarmada; a P-102 ainda não está disponível. Não existe bomba parada para assumir a operação.';
  }
  if (
    estado.falhas.some(
      (falha) => falha.alvo === reserva.bomba && (falha.ativa || falha.severidade > 0),
    )
  ) {
    return 'P-101 desarmada; a reserva tem uma falha ativa ou em remoção. Não existe bomba disponível para assumir a operação.';
  }
  if (
    estado.falhas.some(
      (falha) =>
        (falha.tipo === 'filtro_obstruido' || falha.tipo === 'vazamento') &&
        (falha.ativa || falha.severidade > 0),
    )
  ) {
    return 'P-101 desarmada; transferência insegura: uma falha compromete o circuito hidráulico compartilhado.';
  }
  if (estado.processo.nivelReservatorio < NIVEL_MINIMO_TRANSFERENCIA) {
    return 'P-101 desarmada; nível do TK-100 insuficiente. Não existe bomba disponível para assumir a operação.';
  }
  return null;
}

export function podeTransferirAutomaticamente(estado: EstadoPlanta): boolean {
  return (
    estado.modo === 'automatico' &&
    estado.conjuntos[0].estado === 'em_falha' &&
    motivoBloqueioTransferenciaAutomatica(estado) === null
  );
}

/*
  Bomba energizada contra a FCV-120 fechada: vazão nula. Não é operação normal contínua: a energia vai toda para
  o líquido preso na carcaça, que aquece e pode vaporizar, danificando selos, rolamentos e rotor. O simulador
  mostra a condição, mas não modela o aquecimento do líquido.
*/
export function emVazaoNula(estado: EstadoPlanta): boolean {
  return estado.processo.aberturaValvula <= 0 && estado.conjuntos.some((c) => c.estado === 'rodando');
}
