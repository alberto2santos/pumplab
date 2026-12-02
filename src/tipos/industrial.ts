export type EstadoBomba = 'parada' | 'rodando' | 'em_falha';
// o que a bomba está fazendo de fato: o comando de parada já saiu, mas o rotor ainda gira até perder a inércia
export type SituacaoBomba = 'rodando' | 'desacelerando' | 'parada' | 'em_falha';
export type FuncaoBomba = 'principal' | 'reserva';
export type ModoOperacao = 'manual' | 'automatico';
export type EstadoEstacao = 'normal' | 'alarme' | 'falha' | 'parada';
export type TipoFalha =
  | 'cavitacao'
  | 'filtro_obstruido'
  | 'operacao_seca'
  | 'desgaste_rolamento'
  | 'vazamento'
  | 'sobrecarga_motor'
  | 'desalinhamento';

export type TagBomba = 'P-101' | 'P-102';
export type TagEquipamento = 'TK-100' | 'FCV-120' | TagBomba;
export type AlvoFalha = 'FL-110' | 'CIRCUITO-COMUM' | TagBomba;

export interface FalhaSimulada {
  tipo: TipoFalha;
  alvo: AlvoFalha;
  ativa: boolean;
  severidade: number; // fração de 0 a 1; sobe e desaparece gradualmente
}

export interface ProtecaoTermica {
  atuada: boolean;
  causas: TipoFalha[];
}

// o que os instrumentos mostram; pressões, vazão, corrente, vibração e temperatura já trazem o ruído de medição
export interface LeiturasProcesso {
  nivelReservatorio: number; // %
  pressaoSuccao: number; // bar
  pressaoDescarga: number; // bar
  vazao: number; // m³/h
  aberturaValvula: number; // % efetiva, a que a válvula de fato atingiu
}

export interface LeiturasConjunto {
  corrente: number; // A
  temperatura: number; // °C
  vibracao: number; // mm/s
}

// estado físico de cada conjunto, sem ruído; não é instrumento e não aparece como leitura
export interface EstadoInternoConjunto {
  rotacao: number; // fração da rotação nominal, de 0 a 1
  temperaturaMotor: number; // °C
  vazao: number; // m³/h que passa por esta bomba; não existe FT por bomba
}

export interface ConjuntoMotobomba {
  bomba: TagBomba;
  funcao: FuncaoBomba;
  estado: EstadoBomba;
  protecaoTermica: ProtecaoTermica;
  leituras: LeiturasConjunto;
  interno: EstadoInternoConjunto;
}

export interface EstadoPlanta {
  modo: ModoOperacao;
  aberturaSolicitada: number; // % pedida pelo operador; a efetiva fica em processo.aberturaValvula
  processo: LeiturasProcesso;
  conjuntos: [ConjuntoMotobomba, ConjuntoMotobomba];
  falhas: FalhaSimulada[];
  alarmesAtivos: number;
}

export type PrioridadeAlarme = 'aviso' | 'critico';

export interface CondicaoAlarme {
  id: string;
  prioridade: PrioridadeAlarme;
  equipamento: string;
  descricao: string;
  leitura?: number;
  unidade?: string;
  limite?: number;
}

export interface AlarmeAtivo extends CondicaoAlarme {
  ocorridoEm: number;
  reconhecidoEm: number | null;
}

export interface AlarmeHistorico extends AlarmeAtivo {
  normalizadoEm: number;
}

export interface DiagnosticoExplicavel {
  id: string;
  prioridade: PrioridadeAlarme;
  titulo: string;
  equipamento: string;
  sintomas: string[];
  causasPossiveis: string[];
  verificacoes: string[];
}

export type TipoEventoOperacional =
  | 'comando'
  | 'modo'
  | 'falha_injetada'
  | 'alarme_ativado'
  | 'alarme_normalizado'
  | 'alarme_reconhecido'
  | 'protecao'
  | 'transferencia'
  | 'ajuste_valvula'
  | 'ordem_criada'
  | 'ordem_iniciada'
  | 'ordem_concluida';

export interface EventoOperacional {
  id: number;
  timestamp: number;
  tipo: TipoEventoOperacional;
  descricao: string;
  equipamento?: string;
}

export type EstadoOrdemServico = 'aberta' | 'em_execucao' | 'concluida';
export type OrigemOrdemServico =
  | { tipo: 'alarme'; id: string }
  | { tipo: 'diagnostico'; id: string };

export interface OrdemServico {
  id: number;
  criadaEm: number;
  atualizadaEm: number;
  origem: OrigemOrdemServico;
  equipamento: string;
  titulo: string;
  prioridade: PrioridadeAlarme;
  sintomas: string[];
  verificacoes: string[];
  estado: EstadoOrdemServico;
}

export type TagTendencia =
  | 'FT-120'
  | 'PT-110'
  | 'PT-120'
  | 'LT-100'
  | 'IT-101'
  | 'TT-101'
  | 'VT-101'
  | 'IT-102'
  | 'TT-102'
  | 'VT-102';

export interface AmostraTendencia {
  tempoSimuladoS: number;
  leituras: Record<TagTendencia, number>;
}
