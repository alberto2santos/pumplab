import { describe, expect, it } from 'vitest';
import {
  criarOrdemServico,
  transicionarOrdemServico,
  type EntradaOrdemServico,
} from '../../src/motor/ordensServico';
import { avaliarRespostaDesafio, CASOS_DESAFIO } from '../../src/motor/desafio';
import { ESTADO_INICIAL } from '../../src/motor/estadoInicial';
import { criarDocumentoRelatorio } from '../../src/relatorios/gerarRelatorioPdf';

const entrada: EntradaOrdemServico = {
  origem: { tipo: 'diagnostico', id: 'cavitacao-provavel' },
  equipamento: 'P-101',
  titulo: 'Padrão compatível com cavitação',
  prioridade: 'aviso',
  sintomas: ['Sucção e vazão reduzidas.'],
  verificacoes: ['Verifique a alimentação hidráulica.'],
};

describe('ordens de serviço', () => {
  it('cria uma OS rastreável à evidência e evita duplicatas ainda abertas', () => {
    const criada = criarOrdemServico([], entrada, 100, 1);
    expect(criada.resultado).toBe('criada');
    if (criada.resultado !== 'criada') return;

    expect(criada.ordem.estado).toBe('aberta');
    expect(criada.ordem.origem).toEqual(entrada.origem);
    const duplicada = criarOrdemServico([criada.ordem], entrada, 200, 2);
    expect(duplicada).toEqual({ resultado: 'duplicada', ordem: criada.ordem });
  });

  it('permite apenas o fluxo aberta → em execução → concluída', () => {
    const criada = criarOrdemServico([], entrada, 100, 1);
    if (criada.resultado !== 'criada') return;

    const iniciada = transicionarOrdemServico([criada.ordem], 1, 'iniciar', 150);
    expect(iniciada[0]).toMatchObject({ estado: 'em_execucao', atualizadaEm: 150 });
    const concluida = transicionarOrdemServico(iniciada, 1, 'concluir', 200);
    expect(concluida[0]).toMatchObject({ estado: 'concluida', atualizadaEm: 200 });
    expect(() => transicionarOrdemServico(concluida, 1, 'iniciar', 250)).toThrow(RangeError);
    expect(() => transicionarOrdemServico([], 99, 'iniciar', 250)).toThrow(RangeError);
  });
});

describe('desafio guiado', () => {
  it('oferece casos com resposta determinística e preserva a incerteza mecânica', () => {
    expect(CASOS_DESAFIO.length).toBeGreaterThanOrEqual(4);
    expect(avaliarRespostaDesafio('succao', 'filtro_obstruido').correta).toBe(true);
    expect(avaliarRespostaDesafio('succao', 'vazamento').correta).toBe(false);
    expect(avaliarRespostaDesafio('vibracao', 'mecanica_indeterminada').correta).toBe(true);
    expect(() => avaliarRespostaDesafio('nao-existe', 'opcao')).toThrow(RangeError);
  });
});

describe('relatório da sessão', () => {
  it('gera um documento PDF sem depender de serviços externos', () => {
    const documento = criarDocumentoRelatorio({
      geradoEm: Date.UTC(2026, 0, 1, 8),
      planta: ESTADO_INICIAL,
      alarmesAtivos: [],
      historicoAlarmes: [],
      eventos: [],
      tendencias: [],
      diagnosticos: [],
      ordensServico: [],
    });
    const bytes = new Uint8Array(documento.output('arraybuffer'));

    expect(new TextDecoder().decode(bytes.subarray(0, 4))).toBe('%PDF');
  });
});
