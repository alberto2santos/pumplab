import { useState } from 'react';
import { avaliarRespostaDesafio, CASOS_DESAFIO, type CasoDesafio } from '../motor/desafio';
import { useSimulacao } from '../store/simulacaoStore';
import type { EstadoOrdemServico, OrigemOrdemServico } from '../tipos/industrial';
import EstadoVazio from './ui/EstadoVazio';

function hora(timestamp: number): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(timestamp);
}

function rotuloEstado(estado: EstadoOrdemServico): string {
  if (estado === 'em_execucao') return 'Em execução';
  return estado === 'aberta' ? 'Aberta' : 'Concluída';
}

function lerOrigem(valor: string): OrigemOrdemServico | null {
  const separador = valor.indexOf(':');
  if (separador < 0) return null;
  const tipo = valor.slice(0, separador);
  const id = valor.slice(separador + 1);
  if (id.length === 0) return null;
  if (tipo === 'alarme' || tipo === 'diagnostico') return { tipo, id };
  return null;
}

function PainelOrdensServico() {
  const alarmesAtivos = useSimulacao((estado) => estado.alarmesAtivos);
  const historicoAlarmes = useSimulacao((estado) => estado.historicoAlarmes);
  const diagnosticos = useSimulacao((estado) => estado.diagnosticos);
  const ordensServico = useSimulacao((estado) => estado.ordensServico);
  const criarOrdemServico = useSimulacao((estado) => estado.criarOrdemServico);
  const avancarOrdemServico = useSimulacao((estado) => estado.avancarOrdemServico);
  const [origemSelecionada, setOrigemSelecionada] = useState('');
  const [retorno, setRetorno] = useState<{ mensagem: string; erro: boolean } | null>(null);

  const fontes = [
    ...alarmesAtivos.map((item) => ({
      valor: `alarme:${item.id}`,
      rotulo: `Alarme ativo · ${item.equipamento} · ${item.descricao}`,
    })),
    ...historicoAlarmes.map((item) => ({
      valor: `alarme:${item.id}`,
      rotulo: `Alarme normalizado · ${item.equipamento} · ${item.descricao}`,
    })),
    ...diagnosticos.map((item) => ({
      valor: `diagnostico:${item.id}`,
      rotulo: `Diagnóstico · ${item.equipamento} · ${item.titulo}`,
    })),
  ];

  function criar() {
    const origem = lerOrigem(origemSelecionada);
    if (!origem) {
      setRetorno({ mensagem: 'Selecione um alarme ou diagnóstico disponível.', erro: true });
      return;
    }
    const resultado = criarOrdemServico(origem);
    setRetorno({
      mensagem: resultado.mensagem,
      erro: resultado.resultado === 'indisponivel',
    });
  }

  return (
    <section aria-labelledby="titulo-ordens" className="min-w-0 border-t border-borda px-1 py-4">
      <p className="rotulo">MANUTENÇÃO / 01</p>
      <h3 id="titulo-ordens" className="mt-1 text-lg font-semibold text-texto">Ordens de serviço</h3>
      <p className="mt-1 min-h-10 text-[13px] leading-5 text-texto-2">
        Registre ocorrências a partir de alarmes ou diagnósticos disponíveis.
        <span className="ml-1 font-mono text-xs text-texto-3">{ordensServico.length} registradas nesta sessão.</span>
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="min-w-0">
          <span className="rotulo">Evidência para abrir uma OS</span>
          <select
            aria-label="Evidência para abrir uma OS"
            value={origemSelecionada}
            onChange={(evento) => {
              setOrigemSelecionada(evento.target.value);
              setRetorno(null);
            }}
            className="mt-1 min-h-10 w-full border border-borda-forte bg-superficie px-2 text-[13px] text-texto"
          >
            <option value="">Selecione alarme ou diagnóstico</option>
            {fontes.map((fonte, indice) => (
              <option key={`${fonte.valor}:${indice}`} value={fonte.valor}>{fonte.rotulo}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={!origemSelecionada}
          onClick={criar}
          className="mt-auto min-h-10 border border-acento px-4 text-[13px] font-semibold tracking-wide text-acento uppercase enabled:hover:bg-acento enabled:hover:text-superficie disabled:cursor-not-allowed disabled:border-borda disabled:text-texto-3"
        >
          Abrir ordem
        </button>
      </div>
      {fontes.length === 0 && (
        <p className="mt-2 text-[13px] text-texto-3">Nenhum alarme ou diagnóstico disponível para registrar.</p>
      )}
      {retorno && (
        <p role={retorno.erro ? 'alert' : 'status'} className={`mt-2 text-[13px] ${retorno.erro ? 'text-falha-texto' : 'text-processo'}`}>
          {retorno.mensagem}
        </p>
      )}

      {ordensServico.length === 0 ? (
        <div className="mt-4">
          <EstadoVazio titulo="Nenhuma ordem aberta" descricao="Registre uma ocorrência a partir de um alarme ou diagnóstico." />
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-borda">
          {ordensServico.map((ordem) => (
            <li key={ordem.id} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0 border-l-2 border-acento pl-3">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-mono text-xs font-semibold text-texto">OS-{String(ordem.id).padStart(4, '0')}</span>
                  <span className="font-mono text-xs uppercase text-texto-3">{rotuloEstado(ordem.estado)}</span>
                  <span className="font-mono text-xs text-texto-3">{ordem.equipamento}</span>
                  <time className="font-mono text-xs text-texto-3" dateTime={new Date(ordem.criadaEm).toISOString()}>
                    {hora(ordem.criadaEm)}
                  </time>
                </div>
                <h4 className="mt-1 text-sm font-semibold text-texto">{ordem.titulo}</h4>
                <p className="mt-1 text-xs text-texto-2">
                  Origem: {ordem.origem.tipo === 'alarme' ? 'alarme' : 'diagnóstico'} · prioridade {ordem.prioridade}
                </p>
                <ul className="mt-2 space-y-1 text-[13px] leading-5 text-texto-2">
                  {ordem.sintomas.map((sintoma, indice) => <li key={`sintoma:${indice}`}>Sinal: {sintoma}</li>)}
                  {ordem.verificacoes.map((verificacao) => <li key={verificacao}>Verificar: {verificacao}</li>)}
                </ul>
              </div>
              <div className="flex items-start sm:justify-end">
                {ordem.estado === 'aberta' && (
                  <button
                    type="button"
                    onClick={() => avancarOrdemServico(ordem.id, 'iniciar')}
                    className="min-h-10 border border-borda-forte px-3 text-[13px] font-semibold text-texto hover:border-acento"
                  >
                    Iniciar atendimento
                  </button>
                )}
                {ordem.estado === 'em_execucao' && (
                  <button
                    type="button"
                    onClick={() => avancarOrdemServico(ordem.id, 'concluir')}
                    className="min-h-10 border border-processo px-3 text-[13px] font-semibold text-processo hover:bg-processo hover:text-superficie"
                  >
                    Concluir OS
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PainelDesafio() {
  const [casoSelecionado, setCasoSelecionado] = useState('');
  const [casoAtivo, setCasoAtivo] = useState<CasoDesafio | null>(null);
  const [respostaSelecionada, setRespostaSelecionada] = useState('');
  const [dicasVisiveis, setDicasVisiveis] = useState(0);
  const [resultado, setResultado] = useState<boolean | null>(null);

  function abrirCaso() {
    const caso = CASOS_DESAFIO.find((item) => item.id === casoSelecionado);
    if (!caso) return;
    setCasoAtivo(caso);
    setRespostaSelecionada('');
    setDicasVisiveis(0);
    setResultado(null);
  }

  function avaliar() {
    if (!casoAtivo || !respostaSelecionada) return;
    const avaliacao = avaliarRespostaDesafio(casoAtivo.id, respostaSelecionada);
    setResultado(avaliacao.correta);
  }

  function reiniciarCaso() {
    setRespostaSelecionada('');
    setDicasVisiveis(0);
    setResultado(null);
  }

  return (
    <section aria-labelledby="titulo-desafio" className="min-w-0 border-t border-borda px-1 py-4">
      <p className="rotulo">TREINAMENTO / 02</p>
      <h3 id="titulo-desafio" className="mt-1 text-lg font-semibold text-texto">Desafio do Técnico</h3>
      <p className="mt-1 min-h-10 text-[13px] leading-5 text-texto-2">
        Casos guiados com evidências e dicas progressivas. O exercício é isolado: não injeta falhas nem altera a estação ativa.
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="min-w-0">
          <span className="rotulo">Caso de treinamento</span>
          <select
            aria-label="Caso de treinamento"
            value={casoSelecionado}
            onChange={(evento) => setCasoSelecionado(evento.target.value)}
            className="mt-1 min-h-10 w-full border border-borda-forte bg-superficie px-2 text-[13px] text-texto"
          >
            <option value="">Selecione um caso</option>
            {CASOS_DESAFIO.map((caso) => <option key={caso.id} value={caso.id}>{caso.titulo}</option>)}
          </select>
        </label>
        <button
          type="button"
          disabled={!casoSelecionado}
          onClick={abrirCaso}
          className="mt-auto min-h-10 border border-acento px-4 text-[13px] font-semibold tracking-wide text-acento uppercase enabled:hover:bg-acento enabled:hover:text-superficie disabled:cursor-not-allowed disabled:border-borda disabled:text-texto-3"
        >
          Abrir caso
        </button>
      </div>

      {casoAtivo ? (
        <div className="mt-4 border-l-2 border-processo pl-3">
          <h4 className="text-sm font-semibold text-texto">{casoAtivo.titulo}</h4>
          <p className="mt-1 text-[13px] leading-5 text-texto-2">{casoAtivo.objetivo}</p>
          <h5 className="mt-3 text-xs font-semibold tracking-wide text-texto uppercase">Evidências</h5>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[13px] leading-5 text-texto-2">
            {casoAtivo.evidencias.map((evidencia) => <li key={evidencia}>{evidencia}</li>)}
          </ul>

          <label className="mt-3 block">
            <span className="rotulo">Hipótese mais compatível</span>
            <select
              aria-label="Hipótese mais compatível"
              value={respostaSelecionada}
              onChange={(evento) => {
                setRespostaSelecionada(evento.target.value);
                setResultado(null);
              }}
              className="mt-1 min-h-10 w-full border border-borda-forte bg-superficie px-2 text-[13px] text-texto"
            >
              <option value="">Selecione uma hipótese</option>
              {casoAtivo.opcoes.map((opcao) => <option key={opcao.id} value={opcao.id}>{opcao.rotulo}</option>)}
            </select>
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!respostaSelecionada}
              onClick={avaliar}
              className="min-h-10 border border-acento px-3 text-[13px] font-semibold tracking-wide text-acento uppercase enabled:hover:bg-acento enabled:hover:text-superficie disabled:cursor-not-allowed disabled:border-borda disabled:text-texto-3"
            >
              Avaliar hipótese
            </button>
            {dicasVisiveis < casoAtivo.dicas.length && (
              <button
                type="button"
                onClick={() => setDicasVisiveis((atual) => atual + 1)}
                className="min-h-10 border border-borda-forte px-3 text-[13px] font-semibold text-texto-2 hover:border-acento"
              >
                Mostrar dica {dicasVisiveis + 1}
              </button>
            )}
            <button
              type="button"
              onClick={reiniciarCaso}
              className="min-h-10 border border-borda-forte px-3 text-[13px] font-semibold text-texto-2 hover:border-acento"
            >
              Reiniciar caso
            </button>
          </div>
          {dicasVisiveis > 0 && (
            <ol className="mt-3 list-decimal space-y-1 pl-4 text-[13px] leading-5 text-texto-2">
              {casoAtivo.dicas.slice(0, dicasVisiveis).map((dica) => <li key={dica}>{dica}</li>)}
            </ol>
          )}
          {resultado !== null && (
            <div role="status" className={`mt-3 border-l-2 pl-3 text-[13px] leading-5 ${resultado ? 'border-processo text-processo' : 'border-acento text-texto-2'}`}>
              <strong>{resultado ? 'Hipótese compatível.' : 'Revise as evidências.'}</strong>
              {resultado && <p className="mt-1 text-texto-2">{casoAtivo.explicacao}</p>}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4">
          <EstadoVazio titulo="Nenhum caso aberto" descricao="Escolha um exercício para começar a investigação." />
        </div>
      )}
    </section>
  );
}

function AcaoRelatorio() {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function baixarRelatorio() {
    setGerando(true);
    setErro(null);
    try {
      const estado = useSimulacao.getState();
      const { gerarRelatorioPdf } = await import('../relatorios/gerarRelatorioPdf');
      await gerarRelatorioPdf({
        geradoEm: Date.now(),
        planta: estado.planta,
        alarmesAtivos: estado.alarmesAtivos,
        historicoAlarmes: estado.historicoAlarmes,
        eventos: estado.eventos,
        tendencias: estado.tendencias,
        diagnosticos: estado.diagnosticos,
        ordensServico: estado.ordensServico,
      });
    } catch (causa) {
      const mensagem = causa instanceof Error ? causa.message : String(causa);
      setErro(`Não foi possível gerar o PDF: ${mensagem}`);
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={baixarRelatorio}
        disabled={gerando}
        className="min-h-10 border border-acento px-3 text-[13px] font-semibold tracking-wide text-acento uppercase hover:bg-acento hover:text-superficie disabled:cursor-wait disabled:opacity-60"
      >
        {gerando ? 'Gerando PDF…' : 'Baixar relatório PDF'}
      </button>
      <span role={erro ? 'alert' : 'status'} className="text-[13px] text-falha-texto">{erro}</span>
    </div>
  );
}

export default function Etapa6() {
  return (
    <section aria-labelledby="titulo-etapa6" className="mx-4 mb-8 border-t-2 border-borda-forte">
      <div className="flex flex-wrap items-end justify-between gap-4 py-4">
        <div>
          <p className="rotulo">MANUTENÇÃO / CAPACITAÇÃO</p>
          <h2 id="titulo-etapa6" className="mt-1 text-xl font-bold text-texto">Registros e treinamento</h2>
        </div>
        <AcaoRelatorio />
      </div>
      <div className="grid gap-x-8 gap-y-6 xl:grid-cols-2">
        <PainelOrdensServico />
        <PainelDesafio />
      </div>
    </section>
  );
}
