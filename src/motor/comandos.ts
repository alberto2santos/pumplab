import type {
  AlvoFalha,
  ConjuntoMotobomba,
  EstadoBomba,
  EstadoPlanta,
  ModoOperacao,
  TagBomba,
  TipoFalha,
} from '../tipos/industrial';
import { alterarFalha } from './falhas';
import { TEMPERATURA_RESET_C } from './valoresReferencia';

export type MotivoBloqueio =
  | 'modo_automatico'
  | 'ja_rodando'
  | 'nao_rodando'
  | 'intertravamento'
  | 'bomba_em_falha'
  | 'sem_desarme_termico'
  | 'causa_ativa'
  | 'rotor_em_movimento'
  | 'temperatura_alta';

export interface Bloqueio {
  motivo: MotivoBloqueio;
  mensagem: string;
}

export type ResultadoComando = { aceito: true; estado: EstadoPlanta } | { aceito: false; bloqueio: Bloqueio };
export type ResultadoReset =
  | { aceito: true; estado: EstadoPlanta }
  | { aceito: false; bloqueio: Bloqueio };

function bloqueioPorModo(estado: EstadoPlanta, tag: TagBomba): Bloqueio | null {
  if (estado.modo !== 'automatico') return null;
  return {
    motivo: 'modo_automatico',
    mensagem: `Em automático, a partida e a parada das bombas ficam bloqueadas para o operador. Selecione o modo manual para operar a ${tag}.`,
  };
}

function conjuntoDe(estado: EstadoPlanta, tag: TagBomba): ConjuntoMotobomba {
  return tag === 'P-101' ? estado.conjuntos[0] : estado.conjuntos[1];
}

export function bloqueioPartida(estado: EstadoPlanta, tag: TagBomba): Bloqueio | null {
  const porModo = bloqueioPorModo(estado, tag);
  if (porModo) return porModo;

  if (conjuntoDe(estado, tag).estado === 'em_falha') {
    return {
      motivo: 'bomba_em_falha',
      mensagem: `A ${tag} está bloqueada pelo desarme térmico. Remova a causa e faça o reset manual após o resfriamento.`,
    };
  }

  if (conjuntoDe(estado, tag).estado === 'rodando') {
    return { motivo: 'ja_rodando', mensagem: `A ${tag} já está rodando.` };
  }

  // regra desta versão: uma bomba por vez, porque os valores de referência descrevem uma bomba só.
  // A outra bomba nunca é desligada por tabela; quem decide a troca é o operador.
  const outra = conjuntoDe(estado, tag === 'P-101' ? 'P-102' : 'P-101');
  if (outra.estado === 'rodando') {
    return {
      motivo: 'intertravamento',
      mensagem: `Intertravamento: só uma bomba pode rodar por vez. Pare a ${outra.bomba} antes de partir a ${tag}.`,
    };
  }

  // parada comandada não basta: enquanto o rotor da outra ainda gira, a troca espera ele chegar a rotação zero
  if (outra.interno.rotacao > 0) {
    return {
      motivo: 'intertravamento',
      mensagem: `Intertravamento: a ${outra.bomba} ainda está desacelerando. Aguarde a rotação chegar a zero para partir a ${tag}.`,
    };
  }

  return null;
}

export function bloqueioParada(estado: EstadoPlanta, tag: TagBomba): Bloqueio | null {
  const porModo = bloqueioPorModo(estado, tag);
  if (porModo) return porModo;

  if (conjuntoDe(estado, tag).estado === 'em_falha') {
    return { motivo: 'bomba_em_falha', mensagem: `A ${tag} já está desarmada e não pode receber comando de parada.` };
  }
  if (conjuntoDe(estado, tag).estado !== 'rodando') {
    return { motivo: 'nao_rodando', mensagem: `A ${tag} não está rodando.` };
  }

  return null;
}

function comBomba(estado: EstadoPlanta, tag: TagBomba, novoEstado: EstadoBomba): EstadoPlanta {
  const alterar = (c: ConjuntoMotobomba) => (c.bomba === tag ? { ...c, estado: novoEstado } : c);
  return { ...estado, conjuntos: [alterar(estado.conjuntos[0]), alterar(estado.conjuntos[1])] };
}

export function partirBomba(estado: EstadoPlanta, tag: TagBomba): ResultadoComando {
  const bloqueio = bloqueioPartida(estado, tag);
  if (bloqueio) return { aceito: false, bloqueio };
  return { aceito: true, estado: comBomba(estado, tag, 'rodando') };
}

export function pararBomba(estado: EstadoPlanta, tag: TagBomba): ResultadoComando {
  const bloqueio = bloqueioParada(estado, tag);
  if (bloqueio) return { aceito: false, bloqueio };
  return { aceito: true, estado: comBomba(estado, tag, 'parada') };
}

export function definirFalha(estado: EstadoPlanta, tipo: TipoFalha, alvo: AlvoFalha, ativa: boolean): EstadoPlanta {
  return { ...estado, falhas: alterarFalha(estado.falhas, tipo, alvo, ativa) };
}

export function bloqueioReset(estado: EstadoPlanta, tag: TagBomba): Bloqueio | null {
  const conjunto = conjuntoDe(estado, tag);
  if (!conjunto.protecaoTermica.atuada || conjunto.estado !== 'em_falha') {
    return { motivo: 'sem_desarme_termico', mensagem: `A ${tag} não tem desarme térmico para resetar.` };
  }
  if (
    conjunto.protecaoTermica.causas.some((tipo) =>
      estado.falhas.some(
        (falha) =>
          falha.tipo === tipo &&
          falha.ativa &&
          (falha.alvo === tag || falha.alvo === 'FL-110' || falha.alvo === 'CIRCUITO-COMUM'),
      ),
    )
  ) {
    return {
      motivo: 'causa_ativa',
      mensagem: `Remova a causa do desarme da ${tag} antes do reset manual.`,
    };
  }
  if (conjunto.interno.rotacao > 0) {
    return {
      motivo: 'rotor_em_movimento',
      mensagem: `A ${tag} ainda está desacelerando. Aguarde a rotação chegar a zero antes do reset.`,
    };
  }
  if (conjunto.interno.temperaturaMotor > TEMPERATURA_RESET_C) {
    return {
      motivo: 'temperatura_alta',
      mensagem: `A temperatura da ${tag} deve chegar a ${TEMPERATURA_RESET_C} °C ou menos antes do reset.`,
    };
  }
  return null;
}

export function resetarFalhaBomba(estado: EstadoPlanta, tag: TagBomba): ResultadoReset {
  const bloqueio = bloqueioReset(estado, tag);
  if (bloqueio) return { aceito: false, bloqueio };
  const limparProtecao = (conjunto: ConjuntoMotobomba): ConjuntoMotobomba =>
    conjunto.bomba === tag
      ? { ...conjunto, estado: 'parada', protecaoTermica: { atuada: false, causas: [] } }
      : conjunto;
  const conjuntos: EstadoPlanta['conjuntos'] = [
    limparProtecao(estado.conjuntos[0]),
    limparProtecao(estado.conjuntos[1]),
  ];
  return { aceito: true, estado: { ...estado, conjuntos } };
}

// a válvula é do operador nos dois modos; o modo de operação só vale para as bombas
export function solicitarAberturaValvula(estado: EstadoPlanta, abertura: number): EstadoPlanta {
  if (!Number.isFinite(abertura)) return estado;
  const limitada = Math.round(Math.min(100, Math.max(0, abertura)));
  return { ...estado, aberturaSolicitada: limitada };
}

export function definirModo(estado: EstadoPlanta, modo: ModoOperacao): EstadoPlanta {
  return { ...estado, modo };
}
