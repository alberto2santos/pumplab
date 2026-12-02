import type {
  AlarmeAtivo,
  AlarmeHistorico,
  CondicaoAlarme,
  EstadoPlanta,
  PrioridadeAlarme,
} from '../tipos/industrial';
import { INFORMACOES_FALHAS } from './falhas';
import {
  ALARME_ABERTURA_VALVULA_MIN_PORCENTO,
  ALARME_CORRENTE_MAX_A,
  ALARME_PRESSAO_SUCCAO_MIN_BAR,
  ALARME_TEMPERATURA_MAX_C,
  ALARME_VAZAO_MIN_M3_H,
  ALARME_VIBRACAO_MAX_MM_S,
  FRACAO_ROTACAO_REGIME_ALARME,
  NIVEL_MINIMO_TRANSFERENCIA,
  TEMPERATURA_DESARME_C,
} from './valoresReferencia';

const LIMITE_HISTORICO_ALARMES = 100;

function alarme(
  id: string,
  prioridade: PrioridadeAlarme,
  equipamento: string,
  descricao: string,
  leitura?: number,
  unidade?: string,
  limite?: number,
): CondicaoAlarme {
  return { id, prioridade, equipamento, descricao, leitura, unidade, limite };
}

export function avaliarAlarmes(estado: EstadoPlanta): CondicaoAlarme[] {
  const alarmes: CondicaoAlarme[] = [];

  for (const falha of estado.falhas) {
    if (!falha.ativa && falha.severidade <= 0) continue;
    const info = INFORMACOES_FALHAS.find((item) => item.tipo === falha.tipo);
    if (!info) continue;
    alarmes.push(
      alarme(
        `falha:${falha.tipo}:${falha.alvo}`,
        falha.tipo === 'operacao_seca' ? 'critico' : 'aviso',
        falha.alvo,
        `${info.nome} injetada em ${falha.alvo}; severidade ${Math.round(falha.severidade * 100)}%.`,
      ),
    );
  }

  for (const conjunto of estado.conjuntos) {
    const tag = conjunto.bomba;
    const emRegime = conjunto.interno.rotacao >= FRACAO_ROTACAO_REGIME_ALARME;
    if (conjunto.protecaoTermica.atuada) {
      alarmes.push(
        alarme(
          `protecao-termica:${tag}`,
          'critico',
          tag,
          `Proteção térmica atuada em ${tag}; partida bloqueada até remoção da causa e reset manual.`,
          conjunto.interno.temperaturaMotor,
          '°C',
          TEMPERATURA_DESARME_C,
        ),
      );
    }
    if (emRegime && conjunto.leituras.corrente >= ALARME_CORRENTE_MAX_A) {
      alarmes.push(
        alarme(
          `corrente-alta:${tag}`,
          'aviso',
          TAG_MOTOR(tag),
          `Corrente elevada no motor ${TAG_MOTOR(tag)}.`,
          conjunto.leituras.corrente,
          'A',
          ALARME_CORRENTE_MAX_A,
        ),
      );
    }
    if (emRegime && conjunto.leituras.temperatura >= ALARME_TEMPERATURA_MAX_C) {
      alarmes.push(
        alarme(
          `temperatura-alta:${tag}`,
          'aviso',
          tag,
          `Temperatura elevada no conjunto ${tag}.`,
          conjunto.leituras.temperatura,
          '°C',
          ALARME_TEMPERATURA_MAX_C,
        ),
      );
    }
    if (emRegime && conjunto.leituras.vibracao >= ALARME_VIBRACAO_MAX_MM_S) {
      alarmes.push(
        alarme(
          `vibracao-alta:${tag}`,
          'aviso',
          tag,
          `Vibração elevada no conjunto ${tag}.`,
          conjunto.leituras.vibracao,
          'mm/s',
          ALARME_VIBRACAO_MAX_MM_S,
        ),
      );
    }
  }

  const bombasEmRegime = estado.conjuntos.some(
    (item) => item.interno.rotacao >= FRACAO_ROTACAO_REGIME_ALARME,
  );
  const bombasEmMovimento = estado.conjuntos.some((item) => item.interno.rotacao > 0);
  if (bombasEmRegime && estado.processo.pressaoSuccao <= ALARME_PRESSAO_SUCCAO_MIN_BAR) {
    alarmes.push(
      alarme(
        'pressao-succao-baixa',
        'aviso',
        'PT-110',
        'Pressão de sucção baixa enquanto há bomba em movimento.',
        estado.processo.pressaoSuccao,
        'bar',
        ALARME_PRESSAO_SUCCAO_MIN_BAR,
      ),
    );
  }
  if (
    bombasEmRegime &&
    estado.processo.aberturaValvula > ALARME_ABERTURA_VALVULA_MIN_PORCENTO &&
    estado.processo.vazao <= ALARME_VAZAO_MIN_M3_H
  ) {
    alarmes.push(
      alarme(
        'vazao-baixa',
        'aviso',
        'FT-120',
        'Vazão abaixo do esperado com a válvula de descarga aberta.',
        estado.processo.vazao,
        'm³/h',
        ALARME_VAZAO_MIN_M3_H,
      ),
    );
  }
  if (bombasEmMovimento && estado.processo.aberturaValvula === 0) {
    alarmes.push(
      alarme(
        'vazao-nula-valvula-fechada',
        'aviso',
        'FCV-120',
        'Bomba em movimento com a válvula de descarga fechada; condição não recomendada.',
        estado.processo.vazao,
        'm³/h',
        0,
      ),
    );
  }
  if (estado.processo.nivelReservatorio < NIVEL_MINIMO_TRANSFERENCIA) {
    alarmes.push(
      alarme(
        'nivel-baixo',
        'aviso',
        'LT-100',
        'Nível baixo; a transferência automática para a reserva fica bloqueada.',
        estado.processo.nivelReservatorio,
        '%',
        NIVEL_MINIMO_TRANSFERENCIA,
      ),
    );
  }

  return alarmes.sort(
    (a, b) =>
      Number(b.prioridade === 'critico') - Number(a.prioridade === 'critico') ||
      a.id.localeCompare(b.id),
  );
}

function TAG_MOTOR(tag: 'P-101' | 'P-102'): string {
  return tag === 'P-101' ? 'M-101' : 'M-102';
}

export function reconciliarAlarmes(
  ativosAnteriores: AlarmeAtivo[],
  historicoAnterior: AlarmeHistorico[],
  condicoes: CondicaoAlarme[],
  agora: number,
): {
  ativos: AlarmeAtivo[];
  historico: AlarmeHistorico[];
  ativados: AlarmeAtivo[];
  normalizados: AlarmeHistorico[];
} {
  const anteriores = new Map(ativosAnteriores.map((item) => [item.id, item]));
  const idsAtuais = new Set(condicoes.map((item) => item.id));
  const ativos = condicoes.map((condicao) => {
    const anterior = anteriores.get(condicao.id);
    return {
      ...condicao,
      ocorridoEm: anterior?.ocorridoEm ?? agora,
      reconhecidoEm: anterior?.reconhecidoEm ?? null,
    };
  });
  const ativados = ativos.filter((item) => !anteriores.has(item.id));
  const normalizados = ativosAnteriores
    .filter((item) => !idsAtuais.has(item.id))
    .map((item) => ({ ...item, normalizadoEm: agora }));

  return {
    ativos,
    historico: [...normalizados, ...historicoAnterior].slice(0, LIMITE_HISTORICO_ALARMES),
    ativados,
    normalizados,
  };
}

export function reconhecerAlarme(ativos: AlarmeAtivo[], id: string, agora: number): AlarmeAtivo[] {
  return ativos.map((item) =>
    item.id === id && item.reconhecidoEm === null ? { ...item, reconhecidoEm: agora } : item,
  );
}
