import type { AlvoFalha, FalhaSimulada, TipoFalha } from '../tipos/industrial';
import {
  CONSTANTE_ATIVACAO_FALHA_S,
  CONSTANTE_REMOCAO_FALHA_S,
  LIMIAR_RESIDUAL_FALHA,
} from './valoresReferencia';

export interface InformacaoFalha {
  tipo: TipoFalha;
  nome: string;
  descricao: string;
  escopo: 'local' | 'compartilhado';
  equipamento: string;
  sintomas: string;
  efeitos: string;
  ativacao: string;
  remocao: string;
  alvo: 'bomba' | 'FL-110' | 'CIRCUITO-COMUM';
}

const ATIVACAO_LOCAL = `Ative o seletor de P-101 ou P-102. A severidade cresce gradualmente (constante de tempo: ${CONSTANTE_ATIVACAO_FALHA_S} s).`;
const ATIVACAO_COMPARTILHADA = `Ative o seletor do equipamento comum. A severidade cresce gradualmente (constante de tempo: ${CONSTANTE_ATIVACAO_FALHA_S} s).`;
const REMOCAO = `Desative o seletor. Os efeitos recuam gradualmente (constante de tempo: ${CONSTANTE_REMOCAO_FALHA_S} s); um desarme térmico continua travado até reset manual.`;

export const INFORMACOES_FALHAS: readonly InformacaoFalha[] = [
  {
    tipo: 'cavitacao',
    nome: 'Cavitação',
    descricao: 'Pressão de entrada insuficiente na bomba selecionada.',
    escopo: 'local',
    equipamento: 'Bomba selecionada e sua sucção local.',
    sintomas: 'PT-110, FT-120 e PT-120 caem; VT sobe e as leituras ficam mais instáveis.',
    efeitos: 'Reduz vazão e altura, baixa a pressão de sucção, eleva vibração e temperatura do conjunto.',
    ativacao: ATIVACAO_LOCAL,
    remocao: REMOCAO,
    alvo: 'bomba',
  },
  {
    tipo: 'filtro_obstruido',
    nome: 'Filtro obstruído',
    descricao: 'Restrição progressiva no filtro comum da sucção.',
    escopo: 'compartilhado',
    equipamento: 'FL-110 e sucção comum às duas bombas.',
    sintomas: 'Pressão de sucção e vazão caem; a bomba em operação pode vibrar mais.',
    efeitos: 'Acrescenta perda de carga na sucção e vibração à bomba dominante; bloqueia transferência automática.',
    ativacao: ATIVACAO_COMPARTILHADA,
    remocao: REMOCAO,
    alvo: 'FL-110',
  },
  {
    tipo: 'operacao_seca',
    nome: 'Operação a seco',
    descricao: 'A bomba selecionada perde o líquido/escorva em seu ramal local.',
    escopo: 'local',
    equipamento: 'Bomba selecionada e seu ramal de sucção.',
    sintomas: 'A vazão e a altura cedem; vibração e temperatura do conjunto aumentam.',
    efeitos: 'A vazão pode chegar a zero; vibração e temperatura aumentam. A proteção térmica continua atuante.',
    ativacao: ATIVACAO_LOCAL,
    remocao: REMOCAO,
    alvo: 'bomba',
  },
  {
    tipo: 'desgaste_rolamento',
    nome: 'Desgaste de rolamento',
    descricao: 'Perda gradual da condição mecânica do mancal.',
    escopo: 'local',
    equipamento: 'Rolamentos da bomba selecionada.',
    sintomas: 'VT e TT sobem gradualmente; a condição pode contribuir para desarme térmico.',
    efeitos: 'Acrescenta vibração e calor ao conjunto motor/mancais enquanto o rotor gira.',
    ativacao: ATIVACAO_LOCAL,
    remocao: REMOCAO,
    alvo: 'bomba',
  },
  {
    tipo: 'vazamento',
    nome: 'Vazamento',
    descricao: 'Perda de contenção no circuito de retorno compartilhado.',
    escopo: 'compartilhado',
    equipamento: 'CIRCUITO-COMUM; representado pela queda do nível no TK-100.',
    sintomas: 'LT-100 e a pressão estática de sucção caem; ambas as bombas perdem a mesma condição de alimentação.',
    efeitos: 'Reduz nível e pressão estática; bloqueia transferência automática enquanto a falha ou nível baixo persistir.',
    ativacao: ATIVACAO_COMPARTILHADA,
    remocao: REMOCAO,
    alvo: 'CIRCUITO-COMUM',
  },
  {
    tipo: 'sobrecarga_motor',
    nome: 'Sobrecarga do motor',
    descricao: 'Demanda elétrica acima do regime nominal no motor selecionado.',
    escopo: 'local',
    equipamento: 'Motor M-101 ou M-102 da bomba selecionada.',
    sintomas: 'IT sobe; TT cresce com atraso até a proteção térmica atuar se o limite for atingido.',
    efeitos: 'Eleva a corrente de regime e o aquecimento por perdas elétricas proporcionais a I².',
    ativacao: ATIVACAO_LOCAL,
    remocao: REMOCAO,
    alvo: 'bomba',
  },
  {
    tipo: 'desalinhamento',
    nome: 'Desalinhamento',
    descricao: 'Desalinhamento entre motor e eixo da bomba selecionada.',
    escopo: 'local',
    equipamento: 'Acoplamento e conjunto rotativo da bomba selecionada.',
    sintomas: 'VT e TT aumentam gradualmente; o aquecimento severo e sustentado pode causar desarme térmico.',
    efeitos: 'Acrescenta vibração e calor aos mancais; não provoca desligamento instantâneo.',
    ativacao: ATIVACAO_LOCAL,
    remocao: REMOCAO,
    alvo: 'bomba',
  },
];

export function alvoValidoParaFalha(tipo: TipoFalha, alvo: AlvoFalha): boolean {
  if (tipo === 'filtro_obstruido') return alvo === 'FL-110';
  if (tipo === 'vazamento') return alvo === 'CIRCUITO-COMUM';
  return alvo === 'P-101' || alvo === 'P-102';
}

function compararFalhas(a: FalhaSimulada, b: FalhaSimulada): number {
  const tipo = a.tipo < b.tipo ? -1 : a.tipo > b.tipo ? 1 : 0;
  if (tipo !== 0) return tipo;
  return a.alvo < b.alvo ? -1 : a.alvo > b.alvo ? 1 : 0;
}

function ordenarFalhas(falhas: FalhaSimulada[]): FalhaSimulada[] {
  return [...falhas].sort(compararFalhas);
}

export function alterarFalha(
  falhas: FalhaSimulada[],
  tipo: TipoFalha,
  alvo: AlvoFalha,
  ativa: boolean,
): FalhaSimulada[] {
  if (!alvoValidoParaFalha(tipo, alvo)) {
    throw new RangeError(`Alvo ${alvo} inválido para a falha ${tipo}.`);
  }
  const existente = falhas.find((falha) => falha.tipo === tipo && falha.alvo === alvo);
  if (existente) {
    return ordenarFalhas(
      falhas.map((falha) =>
        falha.tipo === tipo && falha.alvo === alvo ? { ...falha, ativa } : falha,
      ),
    );
  }
  if (!ativa) return ordenarFalhas(falhas);
  return ordenarFalhas([...falhas, { tipo, alvo, ativa: true, severidade: 0 }]);
}

export function avancarFalhas(falhas: FalhaSimulada[], dt: number): FalhaSimulada[] {
  return ordenarFalhas(
    falhas
    .map((falha) => {
      const alvo = falha.ativa ? 1 : 0;
      const constante = falha.ativa ? CONSTANTE_ATIVACAO_FALHA_S : CONSTANTE_REMOCAO_FALHA_S;
      const severidade = alvo + (falha.severidade - alvo) * Math.exp(-dt / constante);
      return { ...falha, severidade };
    })
      .filter((falha) => falha.ativa || falha.severidade > LIMIAR_RESIDUAL_FALHA),
  );
}

export function severidadeDaFalha(
  falhas: FalhaSimulada[],
  tipo: TipoFalha,
  alvo: AlvoFalha,
): number {
  return falhas.find((falha) => falha.tipo === tipo && falha.alvo === alvo)?.severidade ?? 0;
}

export function severidadeBomba(falhas: FalhaSimulada[], tipo: TipoFalha, bomba: 'P-101' | 'P-102'): number {
  return severidadeDaFalha(falhas, tipo, bomba);
}
