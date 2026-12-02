import type {
  EstadoOrdemServico,
  OrdemServico,
  OrigemOrdemServico,
  PrioridadeAlarme,
} from '../tipos/industrial';

export interface EntradaOrdemServico {
  origem: OrigemOrdemServico;
  equipamento: string;
  titulo: string;
  prioridade: PrioridadeAlarme;
  sintomas: string[];
  verificacoes: string[];
}

export type ResultadoCriacaoOrdemServico =
  | { resultado: 'criada'; ordem: OrdemServico }
  | { resultado: 'duplicada'; ordem: OrdemServico };

function mesmaOrigem(a: OrigemOrdemServico, b: OrigemOrdemServico): boolean {
  return a.tipo === b.tipo && a.id === b.id;
}

export function criarOrdemServico(
  anteriores: OrdemServico[],
  entrada: EntradaOrdemServico,
  agora: number,
  id: number,
): ResultadoCriacaoOrdemServico {
  const existente = anteriores.find(
    (ordem) => ordem.estado !== 'concluida' && mesmaOrigem(ordem.origem, entrada.origem),
  );
  if (existente) return { resultado: 'duplicada', ordem: existente };

  return {
    resultado: 'criada',
    ordem: {
      ...entrada,
      id,
      criadaEm: agora,
      atualizadaEm: agora,
      estado: 'aberta',
    },
  };
}

export function transicionarOrdemServico(
  ordens: OrdemServico[],
  id: number,
  acao: 'iniciar' | 'concluir',
  agora: number,
): OrdemServico[] {
  const ordem = ordens.find((item) => item.id === id);
  if (!ordem) throw new RangeError(`Ordem de serviço ${id} não encontrada.`);

  const transicoes: Record<EstadoOrdemServico, EstadoOrdemServico | null> = {
    aberta: 'em_execucao',
    em_execucao: 'concluida',
    concluida: null,
  };
  const esperado: EstadoOrdemServico = acao === 'iniciar' ? 'aberta' : 'em_execucao';
  const proximo = transicoes[ordem.estado];
  if (ordem.estado !== esperado || proximo === null) {
    throw new RangeError(`Não é possível ${acao} uma ordem no estado ${ordem.estado}.`);
  }

  return ordens.map((item) =>
    item.id === id ? { ...item, estado: proximo, atualizadaEm: agora } : item,
  );
}
