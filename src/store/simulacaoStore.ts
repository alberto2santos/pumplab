import { create } from 'zustand';
import { criarGeradorRuido, SEMENTE_RUIDO } from '../motor/aleatorio';
import * as comandos from '../motor/comandos';
import { avaliarAlarmes, reconhecerAlarme, reconciliarAlarmes } from '../motor/alarmes';
import { diagnosticar } from '../motor/diagnostico';
import { INFORMACOES_FALHAS } from '../motor/falhas';
import {
  criarOrdemServico as criarOrdemServicoPura,
  transicionarOrdemServico as transicionarOrdemServicoPura,
  type EntradaOrdemServico,
} from '../motor/ordensServico';
import { criarAmostraTendencia, manterJanelaTendencia } from '../motor/tendencias';
import { ESTADO_INICIAL } from '../motor/estadoInicial';
import { PASSO_S, passo } from '../motor/simulacao';
import type {
  AlarmeAtivo,
  AlarmeHistorico,
  AlvoFalha,
  AmostraTendencia,
  DiagnosticoExplicavel,
  EstadoPlanta,
  EventoOperacional,
  ModoOperacao,
  OrdemServico,
  OrigemOrdemServico,
  TagBomba,
  TipoEventoOperacional,
  TipoFalha,
} from '../tipos/industrial';

const PASSOS_POR_PUBLICACAO = 2;
const LIMITE_EVENTOS_SESSAO = 200;

export interface RetornoComando {
  bomba: TagBomba;
  acao: 'partir' | 'parar' | 'resetar' | 'transferencia_automatica';
  aceito: boolean;
  mensagem: string;
  motivo?: comandos.MotivoBloqueio;
  sequencia: number;
}

export interface RetornoOrdemServico {
  resultado: 'criada' | 'duplicada' | 'indisponivel';
  mensagem: string;
  ordem: OrdemServico | null;
}

interface EventoNovo {
  tipo: TipoEventoOperacional;
  descricao: string;
  equipamento?: string;
}

interface SimulacaoStore {
  planta: EstadoPlanta;
  ultimoRetorno: RetornoComando | null;
  alarmesAtivos: AlarmeAtivo[];
  historicoAlarmes: AlarmeHistorico[];
  eventos: EventoOperacional[];
  tendencias: AmostraTendencia[];
  diagnosticos: DiagnosticoExplicavel[];
  ordensServico: OrdemServico[];
  partirBomba: (tag: TagBomba) => void;
  pararBomba: (tag: TagBomba) => void;
  resetarFalhaBomba: (tag: TagBomba) => void;
  definirFalha: (tipo: TipoFalha, alvo: AlvoFalha, ativa: boolean) => void;
  solicitarAberturaValvula: (abertura: number) => void;
  definirModo: (modo: ModoOperacao) => void;
  reconhecerAlarme: (id: string) => void;
  criarOrdemServico: (origem: OrigemOrdemServico) => RetornoOrdemServico;
  avancarOrdemServico: (id: number, acao: 'iniciar' | 'concluir') => void;
  iniciarSimulacao: () => () => void;
}

function novoEvento(evento: EventoNovo, timestamp: number, id: number): EventoOperacional {
  return { ...evento, timestamp, id };
}

function limitarEventos(anteriores: EventoOperacional[], novos: EventoOperacional[]): EventoOperacional[] {
  return [...novos, ...anteriores].slice(0, LIMITE_EVENTOS_SESSAO);
}

export const useSimulacao = create<SimulacaoStore>()((set, get) => {
  let atual: EstadoPlanta = ESTADO_INICIAL;
  const ruido = criarGeradorRuido(SEMENTE_RUIDO);
  let passosAtePublicar = PASSOS_POR_PUBLICACAO;
  let tempoSimuladoS = 0;
  let proximoIdEvento = 1;
  let proximoIdOrdem = 1;
  let eventosPendentes: EventoNovo[] = [];

  function publicar(
    estadoNovo: EstadoPlanta,
    eventosNovos: EventoNovo[] = [],
    incluirAmostra = false,
    extra: Partial<SimulacaoStore> = {},
  ) {
    const agora = Date.now();
    const anterior = get();
    const tendencias = incluirAmostra
      ? manterJanelaTendencia(
          anterior.tendencias,
          criarAmostraTendencia(estadoNovo, tempoSimuladoS),
        )
      : anterior.tendencias;
    const reconciliacao = reconciliarAlarmes(
      anterior.alarmesAtivos,
      anterior.historicoAlarmes,
      avaliarAlarmes(estadoNovo),
      agora,
    );
    const eventosDeAlarme: EventoNovo[] = [
      ...reconciliacao.ativados.map((alarme) => ({
        tipo: 'alarme_ativado' as const,
        descricao: `Alarme ${alarme.prioridade}: ${alarme.descricao}`,
        equipamento: alarme.equipamento,
      })),
      ...reconciliacao.normalizados.map((alarme) => ({
        tipo: 'alarme_normalizado' as const,
        descricao: `Condição normalizada: ${alarme.descricao}`,
        equipamento: alarme.equipamento,
      })),
    ];
    const eventos = [...eventosNovos, ...eventosDeAlarme].map((evento) =>
      novoEvento(evento, agora, proximoIdEvento++),
    );
    const planta = { ...estadoNovo, alarmesAtivos: reconciliacao.ativos.length };
    atual = planta;
    set({
      planta,
      alarmesAtivos: reconciliacao.ativos,
      historicoAlarmes: reconciliacao.historico,
      tendencias,
      diagnosticos: diagnosticar(planta, tendencias),
      eventos: limitarEventos(anterior.eventos, eventos),
      ...extra,
    });
  }

  function registrarAcaoBomba(
    tag: TagBomba,
    acao: 'partir' | 'parar' | 'resetar',
    resultado: comandos.ResultadoComando | comandos.ResultadoReset,
    mensagemAceito: string,
  ) {
    const sequencia = (get().ultimoRetorno?.sequencia ?? 0) + 1;
    const evento: EventoNovo = {
      tipo: 'comando',
      equipamento: tag,
      descricao: resultado.aceito
        ? `${tag}: ${mensagemAceito}`
        : `${tag}: comando recusado. ${resultado.bloqueio.mensagem}`,
    };
    const retorno: RetornoComando = resultado.aceito
      ? { bomba: tag, acao, aceito: true, mensagem: mensagemAceito, sequencia }
      : {
          bomba: tag,
          acao,
          aceito: false,
          mensagem: resultado.bloqueio.mensagem,
          motivo: resultado.bloqueio.motivo,
          sequencia,
        };
    publicar(resultado.aceito ? resultado.estado : atual, [evento], false, { ultimoRetorno: retorno });
    passosAtePublicar = 1;
  }

  return {
    planta: atual,
    ultimoRetorno: null,
    alarmesAtivos: [],
    historicoAlarmes: [],
    eventos: [],
    tendencias: [],
    diagnosticos: [],
    ordensServico: [],

    partirBomba: (tag) =>
      registrarAcaoBomba(tag, 'partir', comandos.partirBomba(atual, tag), `${tag} rodando.`),
    pararBomba: (tag) =>
      registrarAcaoBomba(tag, 'parar', comandos.pararBomba(atual, tag), `${tag} parada.`),
    resetarFalhaBomba: (tag) =>
      registrarAcaoBomba(tag, 'resetar', comandos.resetarFalhaBomba(atual, tag), `Reset manual da ${tag} aceito.`),

    definirFalha: (tipo, alvo, ativa) => {
      const falhaExistente = atual.falhas.find((item) => item.tipo === tipo && item.alvo === alvo);
      if (falhaExistente?.ativa === ativa || (!falhaExistente && !ativa)) return;
      const info = INFORMACOES_FALHAS.find((item) => item.tipo === tipo);
      const estado = comandos.definirFalha(atual, tipo, alvo, ativa);
      publicar(
        estado,
        [{
          tipo: 'falha_injetada',
          equipamento: alvo,
          descricao: `${info?.nome ?? tipo} ${ativa ? 'injetada em' : 'retirada de'} ${alvo}.`,
        }],
      );
      passosAtePublicar = 1;
    },

    solicitarAberturaValvula: (abertura) => {
      const estado = comandos.solicitarAberturaValvula(atual, abertura);
      if (estado.aberturaSolicitada === atual.aberturaSolicitada) return;
      publicar(
        estado,
        [{
          tipo: 'ajuste_valvula',
          equipamento: 'FCV-120',
          descricao: `Abertura solicitada da FCV-120 ajustada para ${estado.aberturaSolicitada}%.`,
        }],
      );
      passosAtePublicar = 1;
    },

    definirModo: (modo) => {
      if (atual.modo === modo) return;
      publicar(comandos.definirModo(atual, modo), [{
        tipo: 'modo',
        descricao: `Modo de operação alterado para ${modo === 'automatico' ? 'Automático' : 'Manual'}.`,
      }], false, { ultimoRetorno: null });
      passosAtePublicar = 1;
    },

    reconhecerAlarme: (id) => {
      const ativos = get().alarmesAtivos;
      const alvo = ativos.find((item) => item.id === id);
      if (!alvo || alvo.reconhecidoEm !== null) return;
      const agora = Date.now();
      const novosAtivos = reconhecerAlarme(ativos, id, agora);
      const evento = novoEvento({
        tipo: 'alarme_reconhecido',
        equipamento: alvo.equipamento,
        descricao: `Alarme reconhecido: ${alvo.descricao}`,
      }, agora, proximoIdEvento++);
      set({ alarmesAtivos: novosAtivos, eventos: limitarEventos(get().eventos, [evento]) });
    },

    criarOrdemServico: (origem) => {
      const estado = get();
      let entrada: EntradaOrdemServico;
      if (origem.tipo === 'alarme') {
        const alarme = [...estado.alarmesAtivos, ...estado.historicoAlarmes].find(
          (item) => item.id === origem.id,
        );
        if (!alarme) {
          return {
            resultado: 'indisponivel',
            mensagem: 'A evidência selecionada não está mais disponível nesta sessão.',
            ordem: null,
          };
        }
        entrada = {
          origem,
          equipamento: alarme.equipamento,
          titulo: alarme.descricao,
          prioridade: alarme.prioridade,
          sintomas: [
            alarme.descricao,
            ...(alarme.leitura === undefined
              ? []
              : [`Leitura associada: ${alarme.leitura}${alarme.unidade ? ` ${alarme.unidade}` : ''}.`]),
            ...(alarme.limite === undefined ? [] : [`Limite do alarme: ${alarme.limite}.`]),
          ],
          verificacoes: [],
        };
      } else {
        const diagnostico = estado.diagnosticos.find((item) => item.id === origem.id);
        if (!diagnostico) {
          return {
            resultado: 'indisponivel',
            mensagem: 'A evidência selecionada não está mais disponível nesta sessão.',
            ordem: null,
          };
        }
        entrada = {
          origem,
          equipamento: diagnostico.equipamento,
          titulo: diagnostico.titulo,
          prioridade: diagnostico.prioridade,
          sintomas: diagnostico.sintomas,
          verificacoes: diagnostico.verificacoes,
        };
      }
      const agora = Date.now();
      const criacao = criarOrdemServicoPura(estado.ordensServico, entrada, agora, proximoIdOrdem);
      if (criacao.resultado === 'duplicada') {
        return {
          resultado: 'duplicada',
          mensagem: `OS-${String(criacao.ordem.id).padStart(4, '0')} já está aberta para esta evidência.`,
          ordem: criacao.ordem,
        };
      }

      proximoIdOrdem += 1;
      const evento = novoEvento({
        tipo: 'ordem_criada',
        equipamento: criacao.ordem.equipamento,
        descricao: `OS-${String(criacao.ordem.id).padStart(4, '0')} aberta: ${criacao.ordem.titulo}`,
      }, agora, proximoIdEvento++);
      set({
        ordensServico: [criacao.ordem, ...estado.ordensServico],
        eventos: limitarEventos(estado.eventos, [evento]),
      });
      return {
        resultado: 'criada',
        mensagem: `OS-${String(criacao.ordem.id).padStart(4, '0')} criada.`,
        ordem: criacao.ordem,
      };
    },

    avancarOrdemServico: (id, acao) => {
      const estado = get();
      const ordensServico = transicionarOrdemServicoPura(estado.ordensServico, id, acao, Date.now());
      const ordem = ordensServico.find((item) => item.id === id);
      if (!ordem) throw new RangeError(`Ordem de serviço ${id} não encontrada após a transição.`);
      const evento = novoEvento({
        tipo: acao === 'iniciar' ? 'ordem_iniciada' : 'ordem_concluida',
        equipamento: ordem.equipamento,
        descricao: `OS-${String(id).padStart(4, '0')} ${acao === 'iniciar' ? 'em execução' : 'concluída'}.`,
      }, ordem.atualizadaEm, proximoIdEvento++);
      set({
        ordensServico,
        eventos: limitarEventos(estado.eventos, [evento]),
      });
    },

    iniciarSimulacao: () => {
      const temporizador = setInterval(() => {
        if (document.hidden) return;

        const anterior = atual;
        atual = passo(atual, PASSO_S, ruido);
        tempoSimuladoS += PASSO_S;

        for (const [indice, conjunto] of atual.conjuntos.entries()) {
          const anteriorConjunto = anterior.conjuntos[indice];
          if (!anteriorConjunto.protecaoTermica.atuada && conjunto.protecaoTermica.atuada) {
            eventosPendentes.push({
              tipo: 'protecao',
              equipamento: conjunto.bomba,
              descricao: `Desarme térmico de ${conjunto.bomba}; o rotor iniciou a desaceleração.`,
            });
          }
        }

        const transferiuAutomaticamente =
          anterior.modo === 'automatico' &&
          anterior.conjuntos[1].estado !== 'rodando' &&
          atual.conjuntos[1].estado === 'rodando';
        let extra: Partial<SimulacaoStore> = {};
        if (transferiuAutomaticamente) {
          const sequencia = (get().ultimoRetorno?.sequencia ?? 0) + 1;
          const mensagem = 'Transferência automática: P-102 partiu após a rotação da P-101 chegar a zero.';
          eventosPendentes.push({
            tipo: 'transferencia',
            equipamento: 'P-102',
            descricao: mensagem,
          });
          extra = {
            ultimoRetorno: {
              bomba: 'P-102',
              acao: 'transferencia_automatica',
              aceito: true,
              mensagem,
              sequencia,
            },
          };
        }

        passosAtePublicar -= 1;
        if (passosAtePublicar <= 0 || transferiuAutomaticamente || eventosPendentes.length > 0) {
          publicar(atual, eventosPendentes, true, extra);
          eventosPendentes = [];
          passosAtePublicar = PASSOS_POR_PUBLICACAO;
        }
      }, PASSO_S * 1000);

      return () => clearInterval(temporizador);
    },
  };
});
