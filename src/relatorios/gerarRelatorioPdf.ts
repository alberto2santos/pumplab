import { jsPDF } from 'jspdf';
import { estadoGeral, situacaoBomba } from '../motor/simulacao';
import type {
  AlarmeAtivo,
  AlarmeHistorico,
  AmostraTendencia,
  DiagnosticoExplicavel,
  EstadoPlanta,
  EventoOperacional,
  OrdemServico,
  TagTendencia,
} from '../tipos/industrial';

export interface DadosRelatorioOperacional {
  geradoEm: number;
  planta: EstadoPlanta;
  alarmesAtivos: AlarmeAtivo[];
  historicoAlarmes: AlarmeHistorico[];
  eventos: EventoOperacional[];
  tendencias: AmostraTendencia[];
  diagnosticos: DiagnosticoExplicavel[];
  ordensServico: OrdemServico[];
}

const MARGEM = 16;
const LARGURA_CONTEUDO = 178;
const RODAPE_Y = 285;
const CORES = {
  texto: [32, 43, 41] as const,
  auxiliar: [89, 99, 94] as const,
  processo: [23, 107, 97] as const,
  terracota: [155, 78, 45] as const,
  falha: [182, 68, 55] as const,
  borda: [209, 209, 199] as const,
};

const NUMERO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatarData(timestamp: number): string {
  return DATA_HORA.format(timestamp);
}

function rotuloEstado(estado: string): string {
  if (estado === 'em_execucao') return 'Em execução';
  if (estado === 'concluida') return 'Concluída';
  if (estado === 'aberta') return 'Aberta';
  if (estado === 'normal') return 'Normal';
  if (estado === 'alarme') return 'Alarme';
  if (estado === 'falha') return 'Falha';
  if (estado === 'parada') return 'Parada';
  return estado;
}

export function criarDocumentoRelatorio(dados: DadosRelatorioOperacional): jsPDF {
  const documento = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = 18;

  function novaPagina() {
    documento.addPage();
    y = 18;
  }

  function garantirEspaco(altura: number) {
    if (y + altura > RODAPE_Y - 5) novaPagina();
  }

  function texto(
    conteudo: string,
    opcoes: { tamanho?: number; negrito?: boolean; cor?: readonly [number, number, number]; recuo?: number } = {},
  ) {
    const tamanho = opcoes.tamanho ?? 9;
    const recuo = opcoes.recuo ?? 0;
    documento.setFont('helvetica', opcoes.negrito ? 'bold' : 'normal');
    documento.setFontSize(tamanho);
    documento.setTextColor(...(opcoes.cor ?? CORES.texto));
    const linhas = documento.splitTextToSize(conteudo, LARGURA_CONTEUDO - recuo);
    const altura = Math.max(4, linhas.length * (tamanho * 0.42));
    garantirEspaco(altura + 2);
    documento.text(linhas, MARGEM + recuo, y);
    y += altura + 2;
  }

  function secao(titulo: string) {
    garantirEspaco(12);
    y += 3;
    documento.setDrawColor(...CORES.borda);
    documento.setLineWidth(0.35);
    documento.line(MARGEM, y, MARGEM + LARGURA_CONTEUDO, y);
    y += 6;
    texto(titulo.toLocaleUpperCase('pt-BR'), { tamanho: 10, negrito: true, cor: CORES.processo });
  }

  texto('PumpLab · relatório operacional', { tamanho: 20, negrito: true });
  texto(`GERADO EM ${formatarData(dados.geradoEm)} · DADOS DESTA SESSÃO`, {
    tamanho: 8,
    negrito: true,
    cor: CORES.terracota,
  });
  texto(
    'SIMULAÇÃO DIDÁTICA. Valores ilustrativos, não validados para engenharia ou operação de uma instalação real.',
    { tamanho: 8, cor: CORES.auxiliar },
  );

  secao('Resumo operacional');
  texto(`Estado da estação: ${rotuloEstado(estadoGeral(dados.planta))}`);
  texto(`Modo: ${dados.planta.modo === 'automatico' ? 'Automático' : 'Manual'}`);
  for (const conjunto of dados.planta.conjuntos) {
    texto(
      `${conjunto.bomba} · ${rotuloEstado(situacaoBomba(conjunto))} · rotação ${NUMERO.format(conjunto.interno.rotacao * 100)}% · corrente ${NUMERO.format(conjunto.leituras.corrente)} A · temperatura ${NUMERO.format(conjunto.leituras.temperatura)} °C · vibração ${NUMERO.format(conjunto.leituras.vibracao)} mm/s`,
      { recuo: 2 },
    );
  }
  texto(
    `FT-120 ${NUMERO.format(dados.planta.processo.vazao)} m³/h · PT-110 ${NUMERO.format(dados.planta.processo.pressaoSuccao)} bar · PT-120 ${NUMERO.format(dados.planta.processo.pressaoDescarga)} bar · LT-100 ${NUMERO.format(dados.planta.processo.nivelReservatorio)}% · FCV-120 ${NUMERO.format(dados.planta.processo.aberturaValvula)}%`,
    { recuo: 2 },
  );

  secao(`Alarmes ativos (${dados.alarmesAtivos.length})`);
  if (dados.alarmesAtivos.length === 0) texto('Nenhum alarme ativo.');
  for (const alarme of dados.alarmesAtivos) {
    texto(
      `[${alarme.prioridade.toLocaleUpperCase('pt-BR')}] ${alarme.equipamento} · ${alarme.descricao} · ocorrido ${formatarData(alarme.ocorridoEm)}${alarme.reconhecidoEm === null ? '' : ` · reconhecido ${formatarData(alarme.reconhecidoEm)}`}`,
      { tamanho: 8, cor: alarme.prioridade === 'critico' ? CORES.falha : CORES.terracota, recuo: 2 },
    );
  }

  secao(`Alarmes normalizados (${dados.historicoAlarmes.length})`);
  if (dados.historicoAlarmes.length === 0) texto('Nenhum alarme normalizado nesta sessão.');
  for (const alarme of dados.historicoAlarmes) {
    texto(
      `${alarme.equipamento} · ${alarme.descricao} · ocorrido ${formatarData(alarme.ocorridoEm)} · normalizado ${formatarData(alarme.normalizadoEm)}${alarme.reconhecidoEm === null ? '' : ` · reconhecido ${formatarData(alarme.reconhecidoEm)}`}`,
      { tamanho: 8, recuo: 2 },
    );
  }

  secao(`Tendências (${dados.tendencias.length} amostras)`);
  if (dados.tendencias.length === 0) {
    texto('Nenhuma amostra registrada. Avance a simulação antes de gerar o relatório.');
  } else {
    const primeira = dados.tendencias[0];
    const ultima = dados.tendencias[dados.tendencias.length - 1];
    if (primeira && ultima) {
      texto(`Janela observada: ${NUMERO.format(ultima.tempoSimuladoS - primeira.tempoSimuladoS)} s.`);
      const tags = Object.keys(primeira.leituras) as TagTendencia[];
      for (const tag of tags) {
        const valores = dados.tendencias.map((amostra) => amostra.leituras[tag]);
        const minimo = Math.min(...valores);
        const maximo = Math.max(...valores);
        texto(
          `${tag} · início ${NUMERO.format(primeira.leituras[tag])} · atual ${NUMERO.format(ultima.leituras[tag])} · mínimo ${NUMERO.format(minimo)} · máximo ${NUMERO.format(maximo)}`,
          { tamanho: 8, recuo: 2 },
        );
      }
    }
  }

  secao(`Diagnósticos explicáveis (${dados.diagnosticos.length})`);
  if (dados.diagnosticos.length === 0) texto('Nenhum padrão de anomalia identificado pelas regras atuais.');
  for (const diagnostico of dados.diagnosticos) {
    texto(`${diagnostico.titulo} · ${diagnostico.equipamento} · prioridade ${diagnostico.prioridade}.`, {
      negrito: true,
      recuo: 2,
    });
    for (const sintoma of diagnostico.sintomas) texto(`Sintoma: ${sintoma}`, { tamanho: 8, recuo: 5 });
    for (const causa of diagnostico.causasPossiveis) texto(`Causa possível: ${causa}`, { tamanho: 8, recuo: 5 });
    for (const verificacao of diagnostico.verificacoes) texto(`Verificar: ${verificacao}`, { tamanho: 8, recuo: 5 });
  }

  secao(`Ordens de serviço (${dados.ordensServico.length})`);
  if (dados.ordensServico.length === 0) texto('Nenhuma ordem de serviço registrada nesta sessão.');
  for (const ordem of dados.ordensServico) {
    texto(
      `OS-${String(ordem.id).padStart(4, '0')} · ${rotuloEstado(ordem.estado)} · ${ordem.equipamento} · ${ordem.titulo}`,
      { negrito: true, recuo: 2 },
    );
    for (const sintoma of ordem.sintomas) texto(`Sinal: ${sintoma}`, { tamanho: 8, recuo: 5 });
    for (const verificacao of ordem.verificacoes) texto(`Verificar: ${verificacao}`, { tamanho: 8, recuo: 5 });
  }

  secao(`Eventos recentes (${dados.eventos.length})`);
  if (dados.eventos.length === 0) texto('Nenhum evento registrado nesta sessão.');
  for (const evento of [...dados.eventos].reverse()) {
    texto(
      `${formatarData(evento.timestamp)} · ${evento.equipamento ? `${evento.equipamento} · ` : ''}${evento.descricao}`,
      { tamanho: 8, recuo: 2 },
    );
  }

  const totalPaginas = documento.getNumberOfPages();
  for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {
    documento.setPage(pagina);
    documento.setDrawColor(...CORES.borda);
    documento.line(MARGEM, RODAPE_Y, MARGEM + LARGURA_CONTEUDO, RODAPE_Y);
    documento.setFont('helvetica', 'normal');
    documento.setFontSize(7);
    documento.setTextColor(...CORES.auxiliar);
    documento.text('PumpLab · relatório local · simulação didática', MARGEM, RODAPE_Y + 5);
    documento.text(`Página ${pagina} de ${totalPaginas}`, MARGEM + LARGURA_CONTEUDO, RODAPE_Y + 5, { align: 'right' });
  }

  return documento;
}

function nomeArquivoRelatorio(timestamp: number): string {
  const data = new Date(timestamp);
  return `pumplab-relatorio-${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}-${String(data.getHours()).padStart(2, '0')}${String(data.getMinutes()).padStart(2, '0')}.pdf`;
}

export function gerarRelatorioPdf(dados: DadosRelatorioOperacional): void {
  criarDocumentoRelatorio(dados).save(nomeArquivoRelatorio(dados.geradoEm));
}
